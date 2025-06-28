# Bhurgri Font Pack Seeder

This seeder imports fonts from the Bhurgri.com font pack located in `public/fonts/fonts-pack-bhurgri.com/`.

## Features

- ✅ Uses global `FontFormat` enum for file format handling
- ✅ Uses simple string constants for font types (as per database schema)
- ✅ Automatically detects Sindhi/RTL fonts based on name patterns
- ✅ Extracts font weight and style from filenames
- ✅ Sets up auto-conversion to web formats
- ✅ Provides detailed seeding summary
- ✅ Skips existing fonts to prevent duplicates
- ✅ Generates appropriate descriptions and preview text

## Usage

### Run the Bhurgri Font Pack Seeder Only

```bash
php artisan db:seed --class=BhurgriFontPackSeeder
```

### Run All Seeders (including Bhurgri pack)

First, uncomment the seeder in `DatabaseSeeder.php`, then:

```bash
php artisan db:seed
```

## Font Detection Logic

### Sindhi/RTL Font Detection
The seeder automatically detects Sindhi/RTL fonts based on these keywords:
- `sindhi`, `sarem`, `mb`, `urdu`, `arabic`, `nastaliq`
- `naskh`, `thuluth`, `khat`, `calligraphy`, `nafees`
- `pak`, `jameel`, `faiz`, `rehman`, `mehran`, `indus`

### Weight Detection
Extracts font weight from filename:
- `thin`, `100` → 100
- `extralight`, `200` → 200
- `light`, `300` → 300
- `regular`, `400` → 400 (default)
- `medium`, `500` → 500
- `semibold`, `600` → 600
- `bold`, `700` → 700
- `extrabold`, `800` → 800
- `black`, `heavy`, `900` → 900

### Style Detection
- `italic`, `oblique` → italic
- Default → normal

## Font Properties Set

Each font gets these properties:

- **Type**: `local` (simple string as per database schema)
- **File Path**: `fonts/fonts-pack-bhurgri.com/{filename}`
- **Auto Convert**: `true` (enables automatic web font conversion)
- **Conversion Options**: WOFF and WOFF2 formats (using `FontFormat` enum)
- **Conversion Status**: `idle` (using `ConversionStatus` enum)
- **RTL Support**: Auto-detected based on font name
- **Preview Text**: Sindhi or English based on font type

## Example Output

```
✅ Added font: MB Ahmed Soomro SK (ttf)
✅ Added font: MB Bhitai Sattar SK (ttf)
✅ Added font: MB Halai Shabir Kumbhar (ttf)
...

🎉 Bhurgri Font Pack seeding completed!
📊 Summary:
   • 28 fonts added
   • 0 fonts skipped (already exist)
💡 You can now convert these fonts to web formats using the admin panel.
```

## After Seeding

1. **View Fonts**: Visit the admin fonts page to see all imported fonts
2. **Convert Fonts**: Use the bulk convert feature to generate web formats
3. **Test Fonts**: Preview fonts with Sindhi and English text
4. **Activate Fonts**: All fonts are active by default

## File Structure

```
public/fonts/fonts-pack-bhurgri.com/
├── MB-Ahmed-Soomro-SK-2.0.ttf
├── MB-Bhitai-Sattar-SK-2.0.ttf
├── MB-Halai-Shabir-Kumbhar-2.0.ttf
└── ... (other font files)
```
