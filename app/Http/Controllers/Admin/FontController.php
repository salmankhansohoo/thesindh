<?php

namespace App\Http\Controllers\Admin;

use App\Enums\FontFormat;
use App\Http\Controllers\Controller;
use App\Jobs\ConvertFontJob;
use App\Models\Font;
use App\Services\FontConversionService;
use App\Services\PurePHPFontConversionService;
use App\Traits\HasPermissionChecking;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;

class FontController extends Controller
{
    use HasPermissionChecking;

    protected string $permissionResourceName = 'fonts';

    public function index()
    {
        $this->checkPermission('view-fonts');

        $fonts = Font::with(['createdBy', 'updatedBy'])
            ->orderBy('sort_order')
            ->orderBy('display_name')
            ->get();

        // Get local fonts from public/fonts directory
        $localFontFiles = $this->scanLocalFonts();

        return Inertia::render('Admin/Fonts/Index', [
            'fonts' => $fonts,
            'localFontFiles' => $localFontFiles,
            'systemFonts' => Font::getSystemFonts(),
        ]);
    }

    public function create()
    {
        $this->checkPermission('upload-fonts');

        $localFontFiles = $this->scanLocalFonts();

        return Inertia::render('Admin/Fonts/Create', [
            'localFontFiles' => $localFontFiles,
        ]);
    }

    public function store(Request $request)
    {
        $this->checkPermission('upload-fonts');

        $validatedData = $request->validate([
            'name' => 'required|string|max:255',
            'display_name' => 'required|string|max:255',
            'family_name' => 'required|string|max:255',
            'type' => 'required|in:local,uploaded,web_font',
            'file_path' => ['nullable', 'string', 'max:255', 'not_regex:/\.\./', 'regex:/^[A-Za-z0-9 _\/.-]+\.(ttf|otf|woff2?|eot)$/i'],
            'url' => 'nullable|url',
            'font_file' => 'nullable|file|mimes:'.implode(',', FontFormat::allFormats()).'|max:5120', // 5MB max
            'font_files' => 'nullable|array',
            'css_properties' => 'nullable|array',
            'description' => 'nullable|string',
            'is_active' => 'boolean',
            'is_rtl' => 'boolean',
            'language' => 'nullable|string|max:50',
            'text_direction' => 'nullable|in:ltr,rtl,auto',
            'sort_order' => 'nullable|integer|min:0',
            'preview_text' => 'nullable|string|max:500',
            'sample_text_rtl' => 'nullable|string|max:500',
            'auto_convert_to_webfont' => 'boolean',
            'conversion_options' => 'nullable|array',
        ]);

        // Handle file upload for uploaded fonts
        if ($request->hasFile('font_file') && $validatedData['type'] === 'uploaded') {
            $file = $request->file('font_file');
            $filename = time().'_'.Str::slug($validatedData['name']).'.'.$file->getClientOriginalExtension();
            $path = $file->storeAs('fonts', $filename, 'public');
            $validatedData['file_path'] = $path;
        }

        // Set defaults
        $validatedData['created_by'] = Auth::id();
        $validatedData['sort_order'] = $validatedData['sort_order'] ?? 0;
        $validatedData['is_active'] = $validatedData['is_active'] ?? true;
        $validatedData['is_rtl'] = $validatedData['is_rtl'] ?? false;
        $validatedData['text_direction'] = $validatedData['text_direction'] ?? 'ltr';

        // Set appropriate preview text based on RTL setting
        if ($validatedData['is_rtl'] && empty($validatedData['preview_text'])) {
            $validatedData['preview_text'] = 'سنڌي ٻولي جو نمونو - هي سنڌي فانٽ جو امتحان آهي';
            $validatedData['sample_text_rtl'] = $validatedData['sample_text_rtl'] ?? 'سنڌي ٻولي جو نمونو - هي سنڌي فانٽ جو امتحان آهي';
        } else {
            $validatedData['preview_text'] = $validatedData['preview_text'] ?? 'The quick brown fox jumps over the lazy dog';
        }

        $font = Font::create($validatedData);

        // Handle font conversion if enabled
        if ($validatedData['auto_convert_to_webfont'] ?? false && $font->file_path && in_array($font->type, ['local', 'uploaded'])) {
            $useBackground = $validatedData['use_background_conversion'] ?? true;
            $usePurePHP = $validatedData['use_pure_php'] ?? false;

            if ($useBackground) {
                ConvertFontJob::dispatch($font, $validatedData['conversion_options'] ?? FontFormat::recommendedFormats(), Auth::id());
            } else {
                $this->handleFontConversion($font, $validatedData['conversion_options'] ?? FontFormat::recommendedFormats(), $usePurePHP);
            }
        }

        return redirect()->route('admin.fonts.index')->with('success', 'Font created successfully.');
    }

    public function show(Font $font)
    {
        $this->checkPermission('view-fonts');

        $font->load(['createdBy', 'updatedBy']);

        return Inertia::render('Admin/Fonts/Show', [
            'font' => $font,
        ]);
    }

    public function edit(Font $font)
    {
        $this->checkPermission('edit-fonts');

        $localFontFiles = $this->scanLocalFonts();

        return Inertia::render('Admin/Fonts/Edit', [
            'font' => $font,
            'localFontFiles' => $localFontFiles,
        ]);
    }

    public function update(Request $request, Font $font)
    {
        $this->checkPermission('edit-fonts');

        $validatedData = $request->validate([
            'name' => 'required|string|max:255',
            'display_name' => 'required|string|max:255',
            'family_name' => 'required|string|max:255',
            'type' => 'required|in:local,uploaded,web_font',
            'file_path' => ['nullable', 'string', 'max:255', 'not_regex:/\.\./', 'regex:/^[A-Za-z0-9 _\/.-]+\.(ttf|otf|woff2?|eot)$/i'],
            'url' => 'nullable|url',
            'font_file' => 'nullable|file|mimes:'.implode(',', FontFormat::allFormats()).'|max:5120',
            'font_files' => 'nullable|array',
            'css_properties' => 'nullable|array',
            'description' => 'nullable|string',
            'is_active' => 'boolean',
            'is_rtl' => 'boolean',
            'language' => 'nullable|string|max:50',
            'text_direction' => 'nullable|in:ltr,rtl,auto',
            'sort_order' => 'nullable|integer|min:0',
            'preview_text' => 'nullable|string|max:500',
            'sample_text_rtl' => 'nullable|string|max:500',
            'auto_convert_to_webfont' => 'boolean',
            'conversion_options' => 'nullable|array',
        ]);

        $shouldConvert = false;
        $originalFilePath = $font->file_path;

        // Handle file upload for uploaded fonts
        if ($request->hasFile('font_file') && $validatedData['type'] === 'uploaded') {
            // Delete old file if exists
            if ($font->file_path && $font->type === 'uploaded') {
                Storage::disk('public')->delete($font->file_path);
            }

            $file = $request->file('font_file');
            $filename = time().'_'.Str::slug($validatedData['name']).'.'.$file->getClientOriginalExtension();
            $path = $file->storeAs('fonts', $filename, 'public');
            $validatedData['file_path'] = $path;
            $shouldConvert = true; // New file uploaded
        }

        $validatedData['updated_by'] = Auth::id();

        $font->update($validatedData);

        // Handle font conversion if enabled and file changed or conversion options changed
        if (($validatedData['auto_convert_to_webfont'] ?? false) &&
            ($shouldConvert || $originalFilePath !== $font->file_path) &&
            $font->file_path &&
            in_array($font->type, ['local', 'uploaded'])) {
            $this->handleFontConversion($font, $validatedData['conversion_options'] ?? FontFormat::recommendedFormats());
        }

        return redirect()->route('admin.fonts.index')->with('success', 'Font updated successfully.');
    }

    public function destroy(Font $font)
    {
        $this->checkPermission('delete-fonts');

        // Delete uploaded file if exists
        if ($font->file_path && $font->type === 'uploaded') {
            Storage::disk('public')->delete($font->file_path);
        }

        $font->delete();

        return redirect()->route('admin.fonts.index')->with('success', 'Font deleted successfully.');
    }

    public function scanLocal()
    {
        $this->checkPermission('upload-fonts');

        $localFonts = $this->scanLocalFonts();
        $existingFonts = Font::where('type', 'local')->pluck('file_path')->toArray();

        $newFonts = [];
        foreach ($localFonts as $fontFile) {
            if (! in_array($fontFile, $existingFonts)) {
                $fontName = pathinfo($fontFile, PATHINFO_FILENAME);
                $fontName = str_replace(['-', '_'], ' ', $fontName);

                $newFonts[] = [
                    'name' => Str::slug($fontName),
                    'display_name' => $fontName,
                    'family_name' => $fontName,
                    'type' => 'local',
                    'file_path' => $fontFile,
                    'is_active' => true,
                    'sort_order' => 0,
                    'created_by' => Auth::id(),
                ];
            }
        }

        if (! empty($newFonts)) {
            Font::insert($newFonts);
            $count = count($newFonts);

            return redirect()->route('admin.fonts.index')
                ->with('success', "Scanned and added {$count} new local fonts.");
        }

        return redirect()->route('admin.fonts.index')
            ->with('info', 'No new local fonts found.');
    }

    public function generateCss()
    {
        $this->checkPermission('view-fonts');

        $fonts = Font::active()->get();
        $css = "/* Auto-generated font CSS */\n\n";

        foreach ($fonts as $font) {
            $css .= $font->generateCssRule()."\n";
        }

        return response($css, 200, [
            'Content-Type' => 'text/css',
            'Cache-Control' => 'public, max-age=3600',
        ]);
    }

    public function updateOrder(Request $request)
    {
        $this->checkPermission('edit-fonts');

        $request->validate([
            'fonts' => 'required|array',
            'fonts.*.id' => 'required|exists:fonts,id',
            'fonts.*.sort_order' => 'required|integer|min:0',
        ]);

        foreach ($request->fonts as $fontData) {
            Font::where('id', $fontData['id'])->update([
                'sort_order' => $fontData['sort_order'],
                'updated_by' => Auth::id(),
            ]);
        }

        return response()->json(['message' => 'Font order updated successfully.']);
    }

    private function scanLocalFonts()
    {
        $fontDirectory = public_path('fonts');
        $supportedExtensions = FontFormat::allFormats();
        $fontFiles = [];

        if (File::isDirectory($fontDirectory)) {
            $files = File::files($fontDirectory);
            foreach ($files as $file) {
                $extension = strtolower($file->getExtension());
                if (in_array($extension, $supportedExtensions)) {
                    $fontFiles[] = $file->getFilename();
                }
            }
        }

        return $fontFiles;
    }

    private function handleFontConversion(Font $font, ?array $formats = null, bool $usePurePHP = false)
    {
        if ($formats === null) {
            $formats = FontFormat::recommendedFormats();
        }
        if ($usePurePHP) {
            $conversionService = new PurePHPFontConversionService;
        } else {
            $conversionService = new FontConversionService;
        }

        // Get the full path to the font file
        $inputPath = $font->type === 'local'
            ? public_path($font->file_path)
            : storage_path('app/public/'.$font->file_path);

        // Convert the font
        $convertedFiles = $conversionService->convertFont($inputPath, $formats);

        // Determine status based on successful conversions
        $hasConversions = ! empty($convertedFiles);
        $status = $hasConversions ? 'completed' : 'failed';
        $error = $hasConversions ? null : 'No files were converted successfully. Check server logs for details.';

        // Update font record with conversion data
        $font->update([
            'font_variants' => $formats,
            'converted_files' => $convertedFiles,
            'last_converted_at' => now(),
            'conversion_status' => $status,
            'conversion_error' => $error,
        ]);
    }

    public function convert(Font $font)
    {
        $this->checkPermission('edit-fonts');

        $formats = request('formats', FontFormat::recommendedFormats());
        $useBackground = request('background', true);
        $usePurePHP = request('pure_php', false);

        if (! is_array($formats)) {
            $formats = FontFormat::recommendedFormats();
        }

        try {
            if ($useBackground) {
                // Update status to queued immediately
                $font->update(['conversion_status' => 'queued']);

                // Dispatch background job
                ConvertFontJob::dispatch($font, $formats, Auth::id());

                return response()->json([
                    'message' => 'Font conversion started in background',
                    'status' => 'queued',
                    'font_id' => $font->id,
                ]);
            } else {
                // Immediate conversion
                $this->handleFontConversion($font, $formats, $usePurePHP);

                if (request()->ajax() || request()->wantsJson()) {
                    return response()->json([
                        'message' => 'Font conversion completed successfully!',
                        'status' => 'completed',
                        'font' => $font->fresh(['createdBy', 'updatedBy']),
                    ]);
                }

                return redirect()->back()->with('success', 'Font conversion completed successfully.');
            }
        } catch (\Exception $e) {
            Log::error('Font conversion failed for font ID '.$font->id.': '.$e->getMessage());

            if (request()->ajax() || request()->wantsJson() || $useBackground) {
                return response()->json([
                    'message' => 'Font conversion failed: '.$e->getMessage(),
                    'status' => 'failed',
                ], 422);
            } else {
                return redirect()->back()->with('error', 'Font conversion failed: '.$e->getMessage());
            }
        }
    }

    /**
     * Get conversion status for a font
     */
    public function conversionStatus(Font $font)
    {
        $this->checkPermission('view-fonts');

        // Get status from cache (set by background job)
        $status = \Cache::get("font_conversion_status_{$font->id}");

        if (! $status) {
            // Check font record for status
            $status = [
                'font_id' => $font->id,
                'status' => $font->conversion_status ?? 'idle',
                'message' => $font->conversion_error ?? 'No conversion in progress',
                'converted_files' => $font->converted_files ?? [],
                'timestamp' => $font->last_converted_at?->toISOString() ?? now()->toISOString(),
            ];
        }

        return response()->json($status);
    }

    /**
     * Get conversion capabilities
     */
    public function conversionCapabilities()
    {
        $this->checkPermission('view-fonts');

        $pythonService = new FontConversionService;
        $phpService = new PurePHPFontConversionService;

        $pythonCapabilities = $pythonService->checkConversionCapabilities();
        $phpCapabilities = $phpService->checkCapabilities();

        return response()->json([
            'python_available' => $pythonCapabilities['python3'] ?? false,
            'fonttools_available' => $pythonCapabilities['fonttools'] ?? false,
            'brotli_available' => $phpCapabilities['brotli'] ?? false,
            'php_font_lib_available' => $phpCapabilities['php_font_lib'] ?? false,
            'woff2_compress_available' => $pythonCapabilities['woff2_compress'] ?? false,
            'supported_input_formats' => FontFormat::inputFormats(),
            'supported_output_formats' => FontFormat::outputFormats(),
            'recommended_formats' => FontFormat::recommendedFormats(),
            'python' => [
                'available' => $pythonCapabilities['python3'] ?? false,
                'capabilities' => $pythonCapabilities,
                'options' => $pythonService->getConversionOptions(),
                'supported_formats' => FontFormat::outputFormats(),
            ],
            'php' => [
                'available' => $phpCapabilities['php_font_lib'] ?? false,
                'capabilities' => $phpCapabilities,
                'options' => $phpService->getConversionOptions(),
                'supported_formats' => FontFormat::outputFormats(),
            ],
            'recommended' => ($phpCapabilities['php_font_lib'] ?? false) ? 'php' : 'python',
        ]);
    }

    /**
     * Bulk convert multiple fonts
     */
    public function bulkConvert(Request $request)
    {
        $this->checkPermission('edit-fonts');

        $request->validate([
            'font_ids' => 'required|array|min:1',
            'formats' => 'array',
            'formats.*' => 'in:'.implode(',', FontFormat::allFormats()),
            'background' => 'boolean',
            'pure_php' => 'boolean',
        ]);

        $fontIds = $request->input('font_ids');
        $formats = $request->input('formats', FontFormat::recommendedFormats());
        $useBackground = $request->input('background', false); // Default to immediate
        $usePurePHP = $request->input('pure_php', false);

        $fonts = Font::whereIn('id', $fontIds)->get();
        $results = [];
        $alreadyProcessing = 0;
        $errors = [];

        foreach ($fonts as $font) {
            try {
                // Check if font is already being processed
                if (in_array($font->conversion_status, ['processing', 'queued'])) {
                    $alreadyProcessing++;

                    continue;
                }

                if ($useBackground) {
                    $font->update(['conversion_status' => 'queued']);
                    ConvertFontJob::dispatch($font, $formats, Auth::id());
                    $results[] = [
                        'font_id' => $font->id,
                        'name' => $font->name,
                        'status' => 'queued',
                        'message' => 'Queued for background conversion',
                    ];
                } else {
                    $this->handleFontConversion($font, $formats, $usePurePHP);
                    $results[] = [
                        'font_id' => $font->id,
                        'name' => $font->name,
                        'status' => 'completed',
                        'message' => 'Conversion completed successfully',
                    ];
                }
            } catch (\Exception $e) {
                $errors[] = [
                    'font_id' => $font->id,
                    'name' => $font->name,
                    'error' => $e->getMessage(),
                ];
                $results[] = [
                    'font_id' => $font->id,
                    'name' => $font->name,
                    'status' => 'failed',
                    'message' => $e->getMessage(),
                ];
            }
        }

        return response()->json([
            'message' => 'Bulk conversion completed',
            'total' => count($fontIds),
            'queued' => count($results) - $alreadyProcessing - count($errors),
            'completed' => count(array_filter($results, fn ($r) => $r['status'] === 'completed')),
            'already_processing' => $alreadyProcessing,
            'errors' => $errors,
            'results' => $results,
        ]);
    }
}
