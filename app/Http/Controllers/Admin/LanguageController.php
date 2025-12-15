<?php

namespace App\Http\Controllers\Admin;

use App\Enums\LanguageDisplayMode;
use App\Http\Controllers\Controller;
use App\Models\Language;
use App\Models\Font;
use App\Traits\HasPermissionChecking;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Redirect;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class LanguageController extends Controller
{
    use HasPermissionChecking;

    protected string $permissionResourceName = 'languages';

    /**
     * Display a listing of languages.
     */
    public function index(): Response
    {
        $languages = Language::withoutGlobalScope('ordered')
                           ->orderBy('sort_order')
                           ->orderBy('name')
                           ->get()
                           ->map(function ($language) {
                               return [
                                   'id' => $language->id,
                                   'name' => $language->name,
                                   'native_name' => $language->native_name,
                                   'code' => $language->code,
                                   'locale' => $language->locale,
                                   'flag_emoji' => $language->flag_emoji,
                                   'flag_icon' => $language->flag_icon,
                                   'is_rtl' => $language->is_rtl,
                                   'is_active' => $language->is_active,
                                   'is_default' => $language->is_default,
                                   'is_admin_active' => $language->is_admin_active,
                                   'is_frontend_active' => $language->is_frontend_active,
                                   'is_admin_default' => $language->is_admin_default,
                                   'is_frontend_default' => $language->is_frontend_default,
                                   'sort_order' => $language->sort_order,
                                   'direction' => $language->getDirection(),
                                   'css_class' => $language->getCssClass(),
                                   'flag_display' => $language->getFlagDisplay(),
                                   'created_at' => $language->created_at,
                                   'updated_at' => $language->updated_at,
                               ];
                           });

        // Get available fonts for the font settings modal
        $availableFonts = Font::where('is_active', true)
                            ->orderBy('display_name')
                            ->get()
                            ->map(function ($font) {
                                return [
                                    'id' => $font->id,
                                    'name' => $font->name,
                                    'display_name' => $font->display_name,
                                    'family_name' => $font->family_name,
                                    'type' => $font->type,
                                    'is_active' => $font->is_active,
                                ];
                            });

        return Inertia::render('Admin/Languages/Index', [
            'languages' => $languages,
            'availableFonts' => $availableFonts,
            'displayModes' => collect(LanguageDisplayMode::cases())->map(fn($mode) => [
                'value' => $mode->value,
                'label' => $mode->displayName(),
            ]),
        ]);
    }

    /**
     * Show the form for creating a new language.
     */
    public function create(): Response
    {
        return Inertia::render('Admin/Languages/Create', [
            'displayModes' => collect(LanguageDisplayMode::cases())->map(fn($mode) => [
                'value' => $mode->value,
                'label' => $mode->displayName(),
            ]),
        ]);
    }

    /**
     * Store a newly created language.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'native_name' => 'required|string|max:255',
            'code' => 'required|string|max:5|unique:languages,code',
            'locale' => 'required|string|max:10|unique:languages,locale',
            'flag_emoji' => 'nullable|string|max:10',
            'flag_icon' => 'nullable|string|max:255',
            'is_rtl' => 'boolean',
            'is_active' => 'boolean',
            'is_default' => 'boolean',
            'is_admin_active' => 'boolean',
            'is_frontend_active' => 'boolean',
            'is_admin_default' => 'boolean',
            'is_frontend_default' => 'boolean',
            'sort_order' => 'integer|min:0',
            'meta' => 'nullable|array',
        ]);

        $validated['created_by'] = Auth::id();
        $validated['updated_by'] = Auth::id();

        $language = Language::create($validated);

        return Redirect::route('admin.languages.index')
                      ->with('success', "Language '{$language->name}' created successfully.");
    }

    /**
     * Display the specified language.
     */
    public function show(Language $language): Response
    {
        return Inertia::render('Admin/Languages/Show', [
            'language' => [
                'id' => $language->id,
                'name' => $language->name,
                'native_name' => $language->native_name,
                'code' => $language->code,
                'locale' => $language->locale,
                'flag_emoji' => $language->flag_emoji,
                'flag_icon' => $language->flag_icon,
                'is_rtl' => $language->is_rtl,
                'is_active' => $language->is_active,
                'is_default' => $language->is_default,
                'is_admin_active' => $language->is_admin_active,
                'is_frontend_active' => $language->is_frontend_active,
                'is_admin_default' => $language->is_admin_default,
                'is_frontend_default' => $language->is_frontend_default,
                'sort_order' => $language->sort_order,
                'meta' => $language->meta,
                'direction' => $language->getDirection(),
                'css_class' => $language->getCssClass(),
                'flag_display' => $language->getFlagDisplay(),
                'created_at' => $language->created_at,
                'updated_at' => $language->updated_at,
                'created_by' => $language->createdBy,
                'updated_by' => $language->updatedBy,
            ],
            'stats' => [
                'total_translations' => $language->translatableContents()->count(),
                'models_with_translations' => $language->translatableContents()
                                                     ->select('translatable_type')
                                                     ->distinct()
                                                     ->count(),
            ],
        ]);
    }

    /**
     * Show the form for editing the specified language.
     */
    public function edit(Language $language): Response
    {
        return Inertia::render('Admin/Languages/Edit', [
            'language' => [
                'id' => $language->id,
                'name' => $language->name,
                'native_name' => $language->native_name,
                'code' => $language->code,
                'locale' => $language->locale,
                'flag_emoji' => $language->flag_emoji,
                'flag_icon' => $language->flag_icon,
                'is_rtl' => $language->is_rtl,
                'is_active' => $language->is_active,
                'is_default' => $language->is_default,
                'is_admin_active' => $language->is_admin_active,
                'is_frontend_active' => $language->is_frontend_active,
                'is_admin_default' => $language->is_admin_default,
                'is_frontend_default' => $language->is_frontend_default,
                'sort_order' => $language->sort_order,
                'meta' => $language->meta,
            ],
            'displayModes' => collect(LanguageDisplayMode::cases())->map(fn($mode) => [
                'value' => $mode->value,
                'label' => $mode->displayName(),
            ]),
        ]);
    }

    /**
     * Update the specified language.
     */
    public function update(Request $request, Language $language)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'native_name' => 'required|string|max:255',
            'code' => [
                'required',
                'string',
                'max:5',
                Rule::unique('languages', 'code')->ignore($language->id),
            ],
            'locale' => [
                'required',
                'string',
                'max:10',
                Rule::unique('languages', 'locale')->ignore($language->id),
            ],
            'flag_emoji' => 'nullable|string|max:10',
            'flag_icon' => 'nullable|string|max:255',
            'is_rtl' => 'boolean',
            'is_active' => 'boolean',
            'is_default' => 'boolean',
            'is_admin_active' => 'boolean',
            'is_frontend_active' => 'boolean',
            'is_admin_default' => 'boolean',
            'is_frontend_default' => 'boolean',
            'sort_order' => 'integer|min:0',
            'meta' => 'nullable|array',
        ]);

        $validated['updated_by'] = Auth::id();

        $language->update($validated);

        return Redirect::route('admin.languages.index')
                      ->with('success', "Language '{$language->name}' updated successfully.");
    }

    /**
     * Remove the specified language.
     */
    public function destroy(Language $language)
    {
        // Prevent deletion of default languages
        if ($language->is_default || $language->is_admin_default || $language->is_frontend_default) {
            return Redirect::back()
                          ->withErrors(['language' => 'Cannot delete a default language.']);
        }

        // Check if language has translations
        $translationsCount = $language->translatableContents()->count();
        if ($translationsCount > 0) {
            return Redirect::back()
                          ->withErrors(['language' => "Cannot delete language with {$translationsCount} existing translations."]);
        }

        $name = $language->name;
        $language->delete();

        return Redirect::route('admin.languages.index')
                      ->with('success', "Language '{$name}' deleted successfully.");
    }

    /**
     * Update sort order of languages.
     */
    public function updateOrder(Request $request)
    {
        $validated = $request->validate([
            'languages' => 'required|array',
            'languages.*.id' => 'required|exists:languages,id',
            'languages.*.sort_order' => 'required|integer|min:0',
        ]);

        foreach ($validated['languages'] as $languageData) {
            Language::where('id', $languageData['id'])
                   ->update(                   [
                       'sort_order' => $languageData['sort_order'],
                       'updated_by' => Auth::id(),
                   ]);
        }

        return response()->json(['success' => true]);
    }

    /**
     * Toggle language status (active/inactive).
     */
    public function toggle(Language $language)
    {
        // Prevent deactivating default language
        if ($language->is_default && $language->is_active) {
            return Redirect::back()
                          ->withErrors(['language' => 'Cannot deactivate the default language.']);
        }

        $language->update([
            'is_active' => !$language->is_active,
            'updated_by' => Auth::id(),
        ]);

        $status = $language->is_active ? 'activated' : 'deactivated';

        return Redirect::back()
                      ->with('success', "Language '{$language->name}' {$status} successfully.");
    }

    /**
     * Toggle language status (active/inactive) - alias for toggle method.
     * This method exists to match the route name convention.
     */
    public function toggleStatus(Language $language)
    {
        return $this->toggle($language);
    }

    /**
     * Set language as default.
     */
    public function setDefault(Language $language)
    {
        // Ensure language is active
        if (!$language->is_active) {
            return Redirect::back()
                          ->withErrors(['language' => 'Cannot set inactive language as default.']);
        }

        $language->update([
            'is_default' => true,
            'updated_by' => Auth::id(),
        ]);

        return Redirect::back()
                      ->with('success', "Language '{$language->name}' set as default successfully.");
    }

    /**
     * Set language as admin default.
     */
    public function setAdminDefault(Language $language)
    {
        // Ensure language is active for admin
        if (!$language->is_active || !$language->is_admin_active) {
            return Redirect::back()
                          ->withErrors(['language' => 'Cannot set inactive language as admin default. Language must be active and admin active.']);
        }

        // Clear other admin defaults
        Language::where('is_admin_default', true)->update([
            'is_admin_default' => false,
            'updated_by' => Auth::id(),
        ]);

        $language->update([
            'is_admin_default' => true,
            'updated_by' => Auth::id(),
        ]);

        return Redirect::back()
                      ->with('success', "Language '{$language->name}' set as admin default successfully.");
    }

    /**
     * Set language as frontend default.
     */
    public function setFrontendDefault(Language $language)
    {
        // Ensure language is active for frontend
        if (!$language->is_active || !$language->is_frontend_active) {
            return Redirect::back()
                          ->withErrors(['language' => 'Cannot set inactive language as frontend default. Language must be active and frontend active.']);
        }

        // Clear other frontend defaults
        Language::where('is_frontend_default', true)->update([
            'is_frontend_default' => false,
            'updated_by' => Auth::id(),
        ]);

        $language->update([
            'is_frontend_default' => true,
            'updated_by' => Auth::id(),
        ]);

        return Redirect::back()
                      ->with('success', "Language '{$language->name}' set as frontend default successfully.");
    }

    /**
     * Toggle language admin active status.
     */
    public function toggleAdminStatus(Language $language)
    {
        // Prevent deactivating admin default language
        if ($language->is_admin_default && $language->is_admin_active) {
            return Redirect::back()
                          ->withErrors(['language' => 'Cannot deactivate the admin default language.']);
        }

        $language->update([
            'is_admin_active' => !$language->is_admin_active,
            'updated_by' => Auth::id(),
        ]);

        $status = $language->is_admin_active ? 'activated' : 'deactivated';

        return Redirect::back()
                      ->with('success', "Language '{$language->name}' {$status} for admin successfully.");
    }

    /**
     * Toggle language frontend active status.
     */
    public function toggleFrontendStatus(Language $language)
    {
        // Prevent deactivating frontend default language
        if ($language->is_frontend_default && $language->is_frontend_active) {
            return Redirect::back()
                          ->withErrors(['language' => 'Cannot deactivate the frontend default language.']);
        }

        $language->update([
            'is_frontend_active' => !$language->is_frontend_active,
            'updated_by' => Auth::id(),
        ]);

        $status = $language->is_frontend_active ? 'activated' : 'deactivated';

        return Redirect::back()
                      ->with('success', "Language '{$language->name}' {$status} for frontend successfully.");
    }

    /**
     * Show language font settings page.
     */
    public function fontSettings()
    {
        $this->checkPermission(['view-languages', 'edit-languages']);

        $languages = Language::frontendActive()->orderBy('sort_order')->orderBy('name')->get();
        $fontService = new \App\Services\FontService();
        $availableFonts = $fontService->getActiveFontsList();

        return Inertia::render('Admin/Languages/FontSettings', [
            'languages' => $languages,
            'availableFonts' => $availableFonts,
        ]);
    }

    /**
     * Update language font settings.
     */
    public function updateFontSettings(Request $request, Language $language)
    {
        $this->checkPermission(['manage-languages']);

        $validated = $request->validate([
            'frontend_font_family' => 'nullable|string|max:255',
            'frontend_body_font_family' => 'nullable|string|max:255',
            'frontend_heading_font_family' => 'nullable|string|max:255',
        ]);

        $language->update([
            'frontend_font_family' => $validated['frontend_font_family'],
            'frontend_body_font_family' => $validated['frontend_body_font_family'],
            'frontend_heading_font_family' => $validated['frontend_heading_font_family'],
            'updated_by' => Auth::id(),
        ]);

        return Redirect::back()
                      ->with('success', "Font settings updated for '{$language->name}' successfully.");
    }
}
