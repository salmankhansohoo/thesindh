<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\GlobalSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Redirect;
use Inertia\Inertia;
use App\Traits\HasPermissionChecking;
use App\Services\FontService;

class GlobalSettingController extends Controller
{
    use HasPermissionChecking;

    protected string $permissionResourceName = 'settings';

    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $this->checkPermission(['view-settings']);
        $defaultStorageDisk = GlobalSetting::getSetting('default_storage_disk', config('filesystems.default'));
        $availableDisks = array_keys(config('filesystems.disks'));

        return Inertia::render('Admin/Settings/Index', [
            'defaultStorageDisk' => $defaultStorageDisk,
            'availableDisks' => $availableDisks,
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function updateDefaultStorageDisk(Request $request)
    {
        $this->checkPermission(['edit-settings']);
        $validated = $request->validate([
            'default_storage_disk' => 'required|string',
        ]);

        $newDisk = $validated['default_storage_disk'];

        if (!array_key_exists($newDisk, config('filesystems.disks'))) {
            return Redirect::back()->withErrors(['default_storage_disk' => 'Invalid storage disk selected.'])->withInput();
        }

        GlobalSetting::setSetting('default_storage_disk', $newDisk);

        return Redirect::back()->with('success', 'Default storage disk updated successfully.');
    }

    /**
     * Get the currently configured default storage disk.
     *
     * @return string
     */
    public static function getDefaultStorageDisk(): string
    {
        // This is a static method and cannot use the trait directly.
        // It's assumed to be called by authorized code or is a helper not needing direct route-based auth.
        return GlobalSetting::getSetting('default_storage_disk', config('filesystems.default'));
    }

    /**
     * Public font stylesheet (@font-face + per-language font variables).
     *
     * Requested as /fonts.css?v={version}; a matching version is safe to cache for a year
     * because any font change produces a new version and therefore a new URL.
     */
    public function getFontCss(Request $request, FontService $fonts)
    {
        $version = $fonts->version();
        $cacheControl = $request->query('v') === $version
            ? 'public, max-age=31536000, immutable'
            : 'public, max-age=300';

        return response($fonts->stylesheet(), 200, [
            'Content-Type' => 'text/css; charset=UTF-8',
            'Cache-Control' => $cacheControl,
        ]);
    }

    /**
     * Display URL structure settings
     */
    public function urlStructureSettings()
    {
        $this->checkPermission(['view-settings']);
        
        $urlService = new \App\Services\UrlStructureService();
        
        return Inertia::render('Admin/Settings/UrlStructure', [
            'currentSettings' => $urlService->getCurrentSettings(),
            'availablePatterns' => [
                'posts' => $urlService->getAvailablePatterns('posts'),
                'pages' => $urlService->getAvailablePatterns('pages'),
            ],
        ]);
    }

    /**
     * Update URL structure settings
     */
    public function updateUrlStructureSettings(Request $request)
    {
        $this->checkPermission(['edit-settings']);

        $validated = $request->validate([
            'url_structure_type' => 'required|string|in:slug,id,date_slug,date_id,month_slug,category_slug,custom',
            'post_url_structure' => 'required|string|max:255',
            'page_url_structure' => 'required|string|max:255',
            'date_format_for_urls' => 'required|string|in:Y/m/d,Y/m,Y',
            'custom_patterns' => 'nullable|array',
        ]);

        $urlService = new \App\Services\UrlStructureService();
        
        // Prepare settings data
        $settings = [
            'url_structure_type' => $validated['url_structure_type'],
            'post_url_structure' => $validated['post_url_structure'],
            'page_url_structure' => $validated['page_url_structure'],
            'date_format_for_urls' => $validated['date_format_for_urls'],
        ];

        // Handle custom patterns
        if (isset($validated['custom_patterns'])) {
            $currentPatterns = json_decode(
                GlobalSetting::getSetting('custom_url_patterns', '{}'), 
                true
            );
            
            // Merge with existing patterns
            $customPatterns = array_merge($currentPatterns, $validated['custom_patterns']);
            $settings['custom_url_patterns'] = json_encode($customPatterns);
        }

        $urlService->saveUrlStructureSettings($settings);

        return Redirect::back()->with('success', 'URL structure settings updated successfully.');
    }
}
