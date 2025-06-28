<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;
use App\Models\GlobalSetting;
use App\Models\ContentType;

class GeneralSettingsController extends Controller
{
    public function index(Request $request)
    {
        $this->authorize('view-settings');
        $enabledPages = GlobalSetting::getSetting('pagebuilder_enabled_pages', false);
        $enabledPosts = GlobalSetting::getSetting('pagebuilder_enabled_posts', false);
        $enabledContentTypes = GlobalSetting::getSetting('pagebuilder_enabled_contenttypes', false);
        return Inertia::render('Admin/Settings/General', [
            'pageBuilderEnabledPages' => (bool) $enabledPages,
            'pageBuilderEnabledPosts' => (bool) $enabledPosts,
            'pageBuilderEnabledContentTypes' => (bool) $enabledContentTypes
        ]);
    }

    public function updatePageBuilder(Request $request)
    {
        $this->authorize('edit-settings');
        $type = $request->input('type');
        $enabled = $request->boolean('enabled');
        $key = match($type) {
            'pages' => 'pagebuilder_enabled_pages',
            'posts' => 'pagebuilder_enabled_posts',
            'contenttypes' => 'pagebuilder_enabled_contenttypes',
            default => null,
        };
        if ($key) {
            GlobalSetting::setSetting($key, $enabled);
            return response()->json(['success' => true, 'type' => $type, 'enabled' => $enabled]);
        }
        return response()->json(['success' => false, 'message' => 'Invalid type'], 400);
    }

    public function contentTypePageBuilderSettings(Request $request)
    {
        $this->authorize('view-settings');
        $contentTypes = ContentType::orderBy('name')->get(['id', 'name', 'plural_name', 'pagebuilder_enabled']);
        return response()->json(['contentTypes' => $contentTypes]);
    }

    public function updateContentTypePageBuilder(Request $request, $id)
    {
        $this->authorize('edit-settings');
        $contentType = ContentType::findOrFail($id);
        $contentType->pagebuilder_enabled = $request->boolean('enabled');
        $contentType->save();
        return response()->json(['success' => true, 'id' => $id, 'enabled' => $contentType->pagebuilder_enabled]);
    }
} 