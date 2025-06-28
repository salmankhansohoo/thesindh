<?php

namespace Database\Seeders;

use App\Models\Font;
use App\Enums\FontFormat;
use App\Enums\ConversionStatus;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\File;

class BhurgriFontPackSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $fontsPath = public_path('fonts/fonts-pack-bhurgri.com');

        if (!File::exists($fontsPath)) {
            $this->command->warn('Bhurgri fonts directory does not exist: ' . $fontsPath);
            $this->command->info('Please ensure fonts are placed in: public/fonts/fonts-pack-bhurgri.com/');
            return;
        }

        $fontFiles = File::files($fontsPath);
        $supportedExtensions = FontFormat::inputFormats(); // Use enum for supported extensions

        $seedCount = 0;
        $skipCount = 0;

        foreach ($fontFiles as $file) {
            $extension = strtolower($file->getExtension());

            if (!in_array($extension, $supportedExtensions)) {
                $this->command->warn("Skipping unsupported format: {$file->getFilename()}");
                continue;
            }

            $filename = $file->getFilename();
            $nameWithoutExtension = pathinfo($filename, PATHINFO_FILENAME);

            // Clean up font name (remove common suffixes and format nicely)
            $fontName = $this->cleanFontName($nameWithoutExtension);

            // Check if font already exists
            if (Font::where('name', $fontName)->exists()) {
                $this->command->info("Font '{$fontName}' already exists, skipping...");
                $skipCount++;
                continue;
            }

            // Detect if this is a Sindhi/RTL font
            $isSindhiFont = $this->isSindhiFont($fontName);
            $previewText = $isSindhiFont 
                ? 'سنڌي ٻولي جو نمونو - هي سنڌي فانٽ جو امتحان آهي' 
                : 'The quick brown fox jumps over the lazy dog';

            $fontWeight = $this->extractWeight($nameWithoutExtension);
            $fontStyle = $this->extractStyle($nameWithoutExtension);

            Font::create([
                'name' => $fontName,
                'display_name' => $fontName,
                'family_name' => $this->extractFamilyName($fontName),
                'type' => 'local', // Simple string as per migration
                'file_path' => 'fonts/fonts-pack-bhurgri.com/' . $filename,
                'css_properties' => [
                    'font-family' => $fontName,
                    'font-weight' => $fontWeight,
                    'font-style' => $fontStyle,
                ],
                'description' => $this->generateDescription($fontName, $isSindhiFont),
                'is_active' => true,
                'is_rtl' => $isSindhiFont,
                'language' => $isSindhiFont ? 'sindhi' : null,
                'text_direction' => $isSindhiFont ? 'rtl' : 'ltr',
                'preview_text' => $previewText,
                'sample_text_rtl' => $isSindhiFont 
                    ? 'سنڌي ٻولي جو نمونو - هي سنڌي فانٽ جو امتحان آهي' 
                    : null,
                'sort_order' => 0,
                'auto_convert_to_webfont' => true, // Enable auto-conversion for new fonts
                'conversion_options' => FontFormat::recommendedFormats(), // Use enum for conversion options
                'conversion_status' => ConversionStatus::IDLE->value, // Use enum for status
            ]);

            $this->command->info("✅ Added font: {$fontName} ({$extension})");
            $seedCount++;
        }

        $this->command->newLine();
        $this->command->info("🎉 Bhurgri Font Pack seeding completed!");
        $this->command->info("📊 Summary:");
        $this->command->info("   • {$seedCount} fonts added");
        $this->command->info("   • {$skipCount} fonts skipped (already exist)");
        
        if ($seedCount > 0) {
            $this->command->info("💡 You can now convert these fonts to web formats using the admin panel.");
        }
    }

    /**
     * Clean font name for display
     */
    private function cleanFontName(string $filename): string
    {
        // Remove common suffixes
        $suffixes = [
            '-Regular', '-Bold', '-Italic', '-Light', '-Medium', '-SemiBold', '-ExtraBold', '-Black',
            '_Regular', '_Bold', '_Italic', '_Light', '_Medium', '_SemiBold', '_ExtraBold', '_Black',
            'Regular', 'Bold', 'Italic', 'Light', 'Medium', 'SemiBold', 'ExtraBold', 'Black'
        ];
        
        $name = $filename;
        foreach ($suffixes as $suffix) {
            $name = preg_replace('/[-_]?' . preg_quote($suffix) . '$/i', '', $name);
        }

        // Replace underscores and hyphens with spaces
        $name = str_replace(['_', '-'], ' ', $name);

        // Clean up multiple spaces
        $name = preg_replace('/\s+/', ' ', $name);

        // Capitalize each word
        $name = ucwords(strtolower(trim($name)));

        return $name;
    }

    /**
     * Extract family name from font name
     */
    private function extractFamilyName(string $fontName): string
    {
        // Remove weight and style indicators to get base family name
        $weightStyles = ['Thin', 'Light', 'Regular', 'Medium', 'Semi Bold', 'Bold', 'Extra Bold', 'Black', 'Italic'];
        
        $familyName = $fontName;
        foreach ($weightStyles as $style) {
            $familyName = str_ireplace($style, '', $familyName);
        }
        
        return trim($familyName) ?: $fontName;
    }

    /**
     * Generate description for the font
     */
    private function generateDescription(string $fontName, bool $isSindhiFont): string
    {
        $source = "From Bhurgri.com Font Pack";
        
        if ($isSindhiFont) {
            return "{$fontName} - Sindhi/Urdu font. {$source}";
        }
        
        return "{$fontName} - {$source}";
    }

    /**
     * Detect if font is a Sindhi/RTL font based on name patterns
     */
    private function isSindhiFont(string $fontName): bool
    {
        $sindhiKeywords = [
            'sindhi', 'sarem', 'mb', 'urdu', 'arabic', 'nastaliq',
            'naskh', 'thuluth', 'khat', 'calligraphy', 'nafees',
            'pak', 'jameel', 'faiz', 'rehman', 'mehran', 'indus'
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
        if (strpos($filename, 'extralight') !== false || strpos($filename, 'ultra light') !== false || strpos($filename, '200') !== false) {
            return 200;
        }
        if (strpos($filename, 'light') !== false || strpos($filename, '300') !== false) {
            return 300;
        }
        if (strpos($filename, 'medium') !== false || strpos($filename, '500') !== false) {
            return 500;
        }
        if (strpos($filename, 'semibold') !== false || strpos($filename, 'semi bold') !== false || strpos($filename, '600') !== false) {
            return 600;
        }
        if (strpos($filename, 'bold') !== false || strpos($filename, '700') !== false) {
            return 700;
        }
        if (strpos($filename, 'extrabold') !== false || strpos($filename, 'extra bold') !== false || strpos($filename, '800') !== false) {
            return 800;
        }
        if (strpos($filename, 'black') !== false || strpos($filename, 'heavy') !== false || strpos($filename, '900') !== false) {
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
