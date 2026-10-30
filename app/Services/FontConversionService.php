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
                // Log the error but continue with other formats
                logger()->error("Failed to convert font to {$format}: " . $e->getMessage());
            }
        }

        return $convertedFiles;
    }

    /**
     * Convert TTF/OTF to WOFF using Python fonttools (if available)
     */
    protected function convertToWoff(string $inputPath, string $outputPath): void
    {
        $this->runFontTools($inputPath, $outputPath, 'woff', 'WOFF');
    }

    /**
     * Convert TTF/OTF to WOFF2 using Python fonttools
     */
    protected function convertToWoff2(string $inputPath, string $outputPath): void
    {
        $this->runFontTools($inputPath, $outputPath, 'woff2', 'WOFF2');
    }

    /**
     * Run Python fonttools with the paths passed as argv (never interpolated into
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
