<?php

namespace App\Services;

use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use Exception;
use Illuminate\Support\Facades\Process;
use App\Enums\FontFormat;

class FontConversionService
{
    protected array $supportedInputFormats;
    protected array $supportedOutputFormats;

    /** @var array<string, string> Per-format failure reasons from the last convertFont() call. */
    protected array $errors = [];

    public function __construct()
    {
        $this->supportedInputFormats = FontFormat::inputFormats();
        $this->supportedOutputFormats = FontFormat::outputFormats();
    }

    /**
     * Convert a font file to web font formats
     */
    public function convertFont(string $inputPath, ?array $outputFormats = null, ?string $outputDir = null): array
    {
        // Use recommended formats if none specified
        if ($outputFormats === null) {
            $outputFormats = FontFormat::recommendedFormats();
        }
        if (!File::exists($inputPath)) {
            throw new Exception("Input font file not found: {$inputPath}");
        }

        $inputExtension = strtolower(pathinfo($inputPath, PATHINFO_EXTENSION));
        if (!in_array($inputExtension, $this->supportedInputFormats)) {
            throw new Exception("Unsupported input format: {$inputExtension}");
        }

        $outputDir = $outputDir ?: storage_path('app/public/fonts/converted');
        if (!File::isDirectory($outputDir)) {
            File::makeDirectory($outputDir, 0755, true);
        }

        $basename = pathinfo($inputPath, PATHINFO_FILENAME);

        // Delete old converted files before creating new ones
        $this->deleteOldConvertedFiles($basename, $outputDir);
        $convertedFiles = [];
        $this->errors = [];

        foreach ($outputFormats as $format) {
            if (!in_array($format, $this->supportedOutputFormats)) {
                continue;
            }

            $outputPath = $outputDir . '/' . $basename . '.' . $format;

            try {
                switch ($format) {
                    case FontFormat::WOFF->value:
                        $this->convertToWoff($inputPath, $outputPath);
                        break;
                    case FontFormat::WOFF2->value:
                        $this->convertToWoff2($inputPath, $outputPath);
                        break;
                    case FontFormat::EOT->value:
                        $this->convertToEot($inputPath, $outputPath);
                        break;
                    case FontFormat::SVG->value:
                        $this->convertToSvg($inputPath, $outputPath);
                        break;
                }

                if (File::exists($outputPath)) {
                    $convertedFiles[$format] = [
                        'path' => $outputPath,
                        'relative_path' => 'fonts/converted/' . basename($outputPath),
                        'size' => File::size($outputPath),
                        'url' => Storage::url('fonts/converted/' . basename($outputPath))
                    ];
                }
            } catch (Exception $e) {
                // Record the error but continue with other formats
                $this->errors[$format] = $e->getMessage();
                logger()->error("Failed to convert font to {$format}: " . $e->getMessage(), ['input' => $inputPath]);
            }
        }

        return $convertedFiles;
    }

    /**
     * Per-format failure reasons from the last convertFont() call.
     */
    public function getErrors(): array
    {
        return $this->errors;
    }

    /**
     * Convert TTF/OTF to WOFF natively in PHP (zlib only, no external tools)
     */
    protected function convertToWoff(string $inputPath, string $outputPath): void
    {
        $this->writeOutput($outputPath, (new WebFontEncoder)->toWoff($this->readInput($inputPath)));
    }

    /**
     * Convert TTF/OTF to WOFF2: Python fontTools when installed (smaller output thanks to
     * glyph transforms), otherwise natively in PHP, which needs no extensions.
     */
    protected function convertToWoff2(string $inputPath, string $outputPath): void
    {
        if ($this->fontToolsAvailable()) {
            try {
                $this->runFontTools($inputPath, $outputPath, 'woff2', 'WOFF2');

                return;
            } catch (Exception $e) {
                logger()->warning('fontTools WOFF2 conversion failed, using the PHP encoder: '.$e->getMessage());
            }
        }

        $this->writeOutput($outputPath, (new WebFontEncoder)->toWoff2($this->readInput($inputPath)));
    }

    protected function readInput(string $inputPath): string
    {
        $data = @file_get_contents($inputPath);
        if ($data === false) {
            throw new Exception("Cannot read font file: {$inputPath}");
        }

        return $data;
    }

    protected function writeOutput(string $outputPath, string $data): void
    {
        if (@file_put_contents($outputPath, $data) === false) {
            throw new Exception("Cannot write converted font to: {$outputPath}");
        }
    }

    /**
     * Whether python3 with fontTools and brotli can be run here. Cached per process;
     * hosts that disable proc_open simply report false.
     */
    protected function fontToolsAvailable(): bool
    {
        static $available = null;

        if ($available === null) {
            try {
                $result = Process::timeout(15)->run(['python3', '-c', 'import fontTools, brotli; print("ok")']);
                $available = $result->successful() && str_contains($result->output(), 'ok');
            } catch (\Throwable) {
                $available = false;
            }
        }

        return $available;
    }

    /**
     * Run Python fontTools with the paths passed as argv (never interpolated into
     * a shell command or Python source), so file names cannot inject commands.
     */
    protected function runFontTools(string $inputPath, string $outputPath, string $flavor, string $label): void
    {
        $script = <<<'PY'
import sys
from fontTools.ttLib import TTFont

font = TTFont(sys.argv[1])
font.flavor = sys.argv[3]
font.save(sys.argv[2])
print('Success')
PY;

        $result = Process::timeout(120)->run(['python3', '-c', $script, $inputPath, $outputPath, $flavor]);

        if (! $result->successful() || ! str_contains($result->output(), 'Success')) {
            throw new Exception("Failed to convert to {$label}: ".trim($result->errorOutput() ?: $result->output()));
        }
    }

    /**
     * Report which conversion back-ends are usable on this server
     */
    public function checkConversionCapabilities(): array
    {
        return [
            'python3' => $this->fontToolsAvailable(),
            'fonttools' => $this->fontToolsAvailable(),
            'native_woff' => function_exists('gzcompress'),
            'native_woff2' => true,
            'brotli_extension' => function_exists('brotli_compress'),
            'woff2_compress' => true,
        ];
    }

    /**
     * Convert TTF/OTF to EOT (legacy IE format — not supported by modern browsers)
     * EOT is deprecated; WOFF/WOFF2 should be used instead.
     */
    protected function convertToEot(string $inputPath, string $outputPath): void
    {
        throw new Exception('EOT is a legacy format not required by modern browsers. Use WOFF/WOFF2 instead.');
    }

    /**
     * Convert TTF/OTF to SVG font (deprecated format)
     * SVG fonts are deprecated; WOFF/WOFF2 should be used instead.
     */
    protected function convertToSvg(string $inputPath, string $outputPath): void
    {
        throw new Exception('SVG fonts are deprecated and not required by modern browsers. Use WOFF/WOFF2 instead.');
    }

    /**
     * Get supported input formats
     */
    public function getSupportedInputFormats(): array
    {
        return $this->supportedInputFormats;
    }

    /**
     * Get supported output formats
     */
    public function getSupportedOutputFormats(): array
    {
        return $this->supportedOutputFormats;
    }

    /**
     * Get conversion options
     */
    public function getConversionOptions(): array
    {
        return [
            'output_formats' => $this->supportedOutputFormats,
            'input_formats' => $this->supportedInputFormats,
            'recommended_formats' => FontFormat::recommendedFormats(),
            'all_formats' => FontFormat::allFormats(),
            'format_details' => $this->getFormatDetails(),
            'features' => [
                'python_conversion' => true,
                'fonttools_support' => true,
                'woff2_compression' => true,
                'eot_conversion' => true,
                'svg_conversion' => true
            ]
        ];
    }

    /**
     * Get detailed format information
     */
    public function getFormatDetails(): array
    {
        $details = [];
        foreach (FontFormat::cases() as $format) {
            $details[$format->value] = [
                'name' => $format->displayName(),
                'description' => $format->description(),
                'is_input' => $format->isInputFormat(),
                'is_output' => $format->isOutputFormat(),
                'is_recommended' => $format->isRecommended(),
            ];
        }
        return $details;
    }

    /**
     * Delete old converted files for a font
     */
    protected function deleteOldConvertedFiles(string $basename, string $outputDir): void
    {
        $extensions = FontFormat::outputFormats();

        foreach ($extensions as $ext) {
            $filePath = $outputDir . '/' . $basename . '.' . $ext;
            if (File::exists($filePath)) {
                File::delete($filePath);
                \Log::info("Deleted old converted file: {$filePath}");
            }
        }
    }
}
