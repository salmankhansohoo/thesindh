<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\MediaSetting;
use Illuminate\Http\Request;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class MediaSettingsController extends Controller
{
    /**
     * Display the media settings.
     */
    public function index(): Response
    {
        $uploadSettings = MediaSetting::getUploadSettings();
        $optimizationSettings = MediaSetting::getOptimizationSettings();

        return Inertia::render('Admin/Settings/MediaSettings', [
            'uploadSettings' => $uploadSettings,
            'optimizationSettings' => $optimizationSettings,
            'allSettings' => MediaSetting::all()->groupBy('group'),
        ]);
    }

    /**
     * Update the media settings.
     */
    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'responsive_friendly_upload' => 'boolean',
            'size_optimization' => 'boolean',
            'auto_orientation' => 'boolean',
            'max_file_size' => 'integer|min:1|max:100',
            'allowed_file_types' => 'array',
            'allowed_file_types.*' => 'string',
            'image_quality' => 'integer|min:1|max:100',
            'generate_thumbnails' => 'boolean',
            'thumbnail_sizes' => 'array',
        ]);

        foreach ($validated as $key => $value) {
            MediaSetting::set($key, $value);
        }

        return redirect()->back()->with('success', 'Media settings updated successfully.');
    }

    /**
     * Reset media settings to defaults.
     */
    public function reset(): RedirectResponse
    {
        $defaultSettings = [
            'responsive_friendly_upload' => true,
            'size_optimization' => true,
            'auto_orientation' => true,
            'max_file_size' => 10,
            'allowed_file_types' => ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'pdf', 'doc', 'docx', 'mp4', 'mp3'],
            'image_quality' => 85,
            'generate_thumbnails' => true,
            'thumbnail_sizes' => [
                'small' => ['width' => 150, 'height' => 150],
                'medium' => ['width' => 300, 'height' => 300],
                'large' => ['width' => 800, 'height' => 600],
            ],
        ];

        foreach ($defaultSettings as $key => $value) {
            MediaSetting::set($key, $value);
        }

        return redirect()->back()->with('success', 'Media settings reset to defaults.');
    }
}
