<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Language;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Validator;
use Inertia\Inertia;
use Inertia\Response;

class LanguageFileController extends Controller
{
    /**
     * Display a listing of language files.
     */
    public function index(): Response
    {
        $languages = Language::where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        $languageFiles = [];

        foreach ($languages as $language) {
            $langPath = resource_path("lang/{$language->code}");
            $jsonPath = $this->jsonFilePath($language->code);

            $files = [];

            // Check for JSON file
            if (File::exists($jsonPath)) {
                $content = json_decode(File::get($jsonPath), true) ?? [];
                $files[] = [
                    'type' => 'json',
                    'name' => "{$language->code}.json",
                    'path' => $jsonPath,
                    'keys_count' => count($content),
                    'content' => $content,
                ];
            }

            // Check for PHP files in language directory
            if (File::exists($langPath) && File::isDirectory($langPath)) {
                $phpFiles = File::files($langPath);
                foreach ($phpFiles as $file) {
                    if ($file->getExtension() === 'php') {
                        $content = File::getRequire($file->getPathname());
                        $files[] = [
                            'type' => 'php',
                            'name' => $file->getFilename(),
                            'path' => $file->getPathname(),
                            'keys_count' => is_array($content) ? count($content, COUNT_RECURSIVE) : 0,
                            'content' => $content,
                        ];
                    }
                }
            }

            $languageFiles[] = [
                'language' => $language,
                'files' => $files,
            ];
        }

        return Inertia::render('Admin/LanguageFiles/Index', [
            'languageFiles' => $languageFiles,
            'languages' => $languages,
        ]);
    }

    /**
     * Show the form for creating a new language file.
     */
    public function create(Request $request): Response
    {
        $language = Language::findOrFail($request->get('language_id'));

        return Inertia::render('Admin/LanguageFiles/Create', [
            'language' => $language,
            'type' => $request->get('type', 'json'),
        ]);
    }

    /**
     * Store a newly created language file.
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'language_id' => 'required|exists:languages,id',
            'type' => 'required|in:json,php',
            'name' => 'required|string|max:255',
            'content' => 'required|array',
        ]);

        if ($validator->fails()) {
            return redirect()->back()->withErrors($validator)->withInput();
        }

        $language = Language::findOrFail($request->language_id);

        if ($request->type === 'json') {
            $filePath = $this->jsonFilePath($language->code);
            $content = json_encode($request->content, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
        } else {
            $filePath = $this->phpFilePath($language->code, $request->name, true);
            $content = "<?php\n\nreturn " . var_export($request->content, true) . ";\n";
        }

        File::put($filePath, $content);

        return redirect()->route('admin.language-files.index')
            ->with('success', "Language file created successfully for {$language->name}.");
    }

    /**
     * Show the form for editing a language file.
     */
    public function edit(Request $request): Response
    {
        $language = Language::where('code', $request->language)->firstOrFail();
        $type = $request->route('type');
        $filename = $request->route('filename');

        if ($type === 'json') {
            $filePath = $this->jsonFilePath($language->code);
        } else {
            $filePath = $this->phpFilePath($language->code, $filename);
        }

        if (!File::exists($filePath)) {
            abort(404, 'Language file not found.');
        }

        if ($type === 'json') {
            $content = json_decode(File::get($filePath), true) ?? [];
        } else {
            $content = File::getRequire($filePath);
        }

        return Inertia::render('Admin/LanguageFiles/Edit', [
            'language' => $language,
            'type' => $type,
            'filename' => $filename,
            'content' => $content,
            'filePath' => $filePath,
        ]);
    }

    /**
     * Update the specified language file.
     */
    public function update(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'language' => 'required|string',
            'type' => 'required|in:json,php',
            'filename' => 'required_if:type,php|string',
            'content' => 'required|array',
        ]);

        if ($validator->fails()) {
            return redirect()->back()->withErrors($validator)->withInput();
        }

        $language = Language::where('code', $request->language)->firstOrFail();

        if ($request->type === 'json') {
            $filePath = $this->jsonFilePath($language->code);
            $content = json_encode($request->content, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
        } else {
            $filePath = $this->phpFilePath($language->code, $request->filename);
            $content = "<?php\n\nreturn " . var_export($request->content, true) . ";\n";
        }

        File::put($filePath, $content);

        return redirect()->route('admin.language-files.index')
            ->with('success', "Language file updated successfully for {$language->name}.");
    }

    /**
     * Remove the specified language file.
     */
    public function destroy(Request $request)
    {
        $language = Language::where('code', $request->language)->firstOrFail();
        $type = $request->route('type');
        $filename = $request->route('filename');

        if ($type === 'json') {
            $filePath = $this->jsonFilePath($language->code);
        } else {
            $filePath = $this->phpFilePath($language->code, $filename);
        }

        if (File::exists($filePath)) {
            File::delete($filePath);
        }

        return redirect()->route('admin.language-files.index')
            ->with('success', "Language file deleted successfully for {$language->name}.");
    }

    /**
     * Sync translation keys across all languages.
     */
    public function syncKeys(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'source_language' => 'required|string',
            'target_languages' => 'required|array',
            'target_languages.*' => 'string',
            'type' => 'required|in:json,php',
            'filename' => 'required_if:type,php|string',
        ]);

        if ($validator->fails()) {
            return redirect()->back()->withErrors($validator)->withInput();
        }

        $sourceLanguage = Language::where('code', $request->source_language)->firstOrFail();

        // Get source content
        if ($request->type === 'json') {
            $sourceFilePath = $this->jsonFilePath($sourceLanguage->code);
        } else {
            $sourceFilePath = $this->phpFilePath($sourceLanguage->code, $request->filename);
        }

        if (!File::exists($sourceFilePath)) {
            return redirect()->back()->withErrors(['error' => 'Source language file not found.']);
        }

        if ($request->type === 'json') {
            $sourceContent = json_decode(File::get($sourceFilePath), true) ?? [];
        } else {
            $sourceContent = File::getRequire($sourceFilePath);
        }

        $syncedCount = 0;

        foreach ($request->target_languages as $targetLangCode) {
            $targetLanguage = Language::where('code', $targetLangCode)->first();
            if (!$targetLanguage) continue;

            if ($request->type === 'json') {
                $targetFilePath = $this->jsonFilePath($targetLanguage->code);
                $targetContent = File::exists($targetFilePath)
                    ? (json_decode(File::get($targetFilePath), true) ?? [])
                    : [];
            } else {
                $targetFilePath = $this->phpFilePath($targetLanguage->code, $request->filename, true);
                $targetContent = File::exists($targetFilePath)
                    ? File::getRequire($targetFilePath)
                    : [];
            }

            // Merge keys from source, keeping existing translations
            $mergedContent = $this->mergeTranslationKeys($sourceContent, $targetContent);

            if ($request->type === 'json') {
                $content = json_encode($mergedContent, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
            } else {
                $content = "<?php\n\nreturn " . var_export($mergedContent, true) . ";\n";
            }

            File::put($targetFilePath, $content);
            $syncedCount++;
        }

        return redirect()->route('admin.language-files.index')
            ->with('success', "Synced translation keys across {$syncedCount} language files.");
    }

    /**
     * Resolve a language's JSON file, rejecting codes that could escape lang/.
     */
    private function jsonFilePath(string $code): string
    {
        $this->assertSafeLanguageCode($code);

        return resource_path("lang/{$code}.json");
    }

    /**
     * Resolve a PHP language file inside resources/lang/{code}/.
     *
     * Only plain names like "messages" or "messages.php" are accepted, so a
     * request can never point File::getRequire() or File::put() outside lang/.
     */
    private function phpFilePath(string $code, ?string $filename, bool $createDirectory = false): string
    {
        $this->assertSafeLanguageCode($code);

        $filename = (string) $filename;
        if (! str_ends_with($filename, '.php')) {
            $filename .= '.php';
        }

        abort_unless(preg_match('/^[A-Za-z0-9_-]+\.php$/', $filename) === 1, 422, 'Invalid language file name.');

        $directory = resource_path("lang/{$code}");
        if ($createDirectory && ! File::exists($directory)) {
            File::makeDirectory($directory, 0755, true);
        }

        return "{$directory}/{$filename}";
    }

    private function assertSafeLanguageCode(string $code): void
    {
        abort_unless(preg_match('/^[A-Za-z0-9_-]+$/', $code) === 1, 422, 'Invalid language code.');
    }

    /**
     * Merge translation keys recursively.
     */
    private function mergeTranslationKeys(array $source, array $target): array
    {
        foreach ($source as $key => $value) {
            if (is_array($value)) {
                $target[$key] = $this->mergeTranslationKeys($value, $target[$key] ?? []);
            } else {
                // Only add key if it doesn't exist in target
                if (!array_key_exists($key, $target)) {
                    $target[$key] = $value;
                }
            }
        }

        return $target;
    }
}
