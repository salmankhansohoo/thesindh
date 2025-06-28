<?php

namespace Database\Seeders;

use App\Models\Font;
use App\Enums\FontFormat;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\File;

class FontSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $fontsPath = public_path('fonts');

        if (!File::exists($fontsPath)) {
            $this->command->warn('Fonts directory does not exist: ' . $fontsPath);
            return;
        }

        $fontFiles = File::files($fontsPath);
        $supportedExtensions = FontFormat::inputFormats(); // Use enum for supported extensions

        foreach ($fontFiles as $file) {
            $extension = strtolower($file->getExtension());

            if (!in_array($extension, $supportedExtensions)) {
                continue;
            }

            $filename = $file->getFilename();
            $nameWithoutExtension = pathinfo($filename, PATHINFO_FILENAME);

            // Clean up font name (remove common suffixes and format nicely)
            $fontName = $this->cleanFontName($nameWithoutExtension);

            // Check if font already exists
            if (Font::where('name', $fontName)->exists()) {
                $this->command->info("Font '{$fontName}' already exists, skipping...");
                continue;
            }

            // Detect if this is a Sindhi/RTL font
            $isSindhiFont = $this->isSindhiFont($fontName);
            $previewText = $isSindhiFont ? 'سنڌي ٻولي جو نمونو - هي سنڌي فانٽ جو امتحان آهي' : 'The quick brown fox jumps over the lazy dog';

            Font::create([
                'name' => $fontName,
                'display_name' => $fontName,
                'family_name' => $fontName,
                'type' => 'local', // Simple string as per migration
                'file_path' => 'fonts/' . $filename,
                'css_properties' => json_encode([
                    'font-family' => $fontName,
                    'font-weight' => $this->extractWeight($nameWithoutExtension),
                    'font-style' => $this->extractStyle($nameWithoutExtension),
                ]),
                'is_active' => true,
                'is_rtl' => $isSindhiFont,
                'language' => $isSindhiFont ? 'sindhi' : null,
                'text_direction' => $isSindhiFont ? 'rtl' : 'ltr',
                'preview_text' => $previewText,
                'sample_text_rtl' => $isSindhiFont ? 'سنڌي ٻولي جو نمونو - هي سنڌي فانٽ جو امتحان آهي' : null,
                'sort_order' => 0,
            ]);

            $this->command->info("Added font: {$fontName}");
        }

        $this->command->info('Font seeding completed!');
    }

    /**
     * Clean font name for display
     */
    private function cleanFontName(string $filename): string
    {
        // Remove common suffixes
        $suffixes = ['-Regular', '-Bold', '-Italic', '-Light', '-Medium', '_Regular', '_Bold', '_Italic'];
        $name = str_replace($suffixes, '', $filename);

        // Replace underscores and hyphens with spaces
        $name = str_replace(['_', '-'], ' ', $name);

        // Clean up multiple spaces
        $name = preg_replace('/\s+/', ' ', $name);

        return trim($name);
    }

    /**
     * Detect if font is a Sindhi/RTL font based on name patterns
     */
    private function isSindhiFont(string $fontName): bool
    {
        $sindhiKeywords = [
            'sindhi', 'sarem', 'mb', 'urdu', 'arabic', 'nastaliq',
            'naskh', 'thuluth', 'khat', 'calligraphy'
        ];

        $fontNameLower = strtolower($fontName);

        foreach ($sindhiKeywords as $keyword) {
            if (strpos($fontNameLower, $keyword) !== false) {
                return true;
            }
        }

        return false;
    }

    /**
     * Extract font weight from filename
     */
    private function extractWeight(string $filename): int
    {
        $filename = strtolower($filename);

        if (strpos($filename, 'thin') !== false || strpos($filename, '100') !== false) {
            return 100;
        }
        if (strpos($filename, 'light') !== false || strpos($filename, '300') !== false) {
            return 300;
        }
        if (strpos($filename, 'medium') !== false || strpos($filename, '500') !== false) {
            return 500;
        }
        if (strpos($filename, 'semibold') !== false || strpos($filename, '600') !== false) {
            return 600;
        }
        if (strpos($filename, 'bold') !== false || strpos($filename, '700') !== false) {
            return 700;
        }
        if (strpos($filename, 'extrabold') !== false || strpos($filename, '800') !== false) {
            return 800;
        }
        if (strpos($filename, 'black') !== false || strpos($filename, '900') !== false) {
            return 900;
        }

        return 400; // Regular/Normal
    }

    /**
     * Extract font style from filename
     */
    private function extractStyle(string $filename): string
    {
        $filename = strtolower($filename);

        if (strpos($filename, 'italic') !== false || strpos($filename, 'oblique') !== false) {
            return 'italic';
        }

        return 'normal';
    }
}
