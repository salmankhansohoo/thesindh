<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;
use App\Models\GlobalSetting;
use App\Models\ContentType;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Str;

class GeneralSettingsController extends Controller
{
    public function index(Request $request)
    {
        $this->authorize('view-settings');
        $enabledPages = GlobalSetting::getSetting('pagebuilder_enabled_pages', false);
        $enabledPosts = GlobalSetting::getSetting('pagebuilder_enabled_posts', false);
        $enabledContentTypes = GlobalSetting::getSetting('pagebuilder_enabled_contenttypes', false);
        $comingSoonEnabled = GlobalSetting::getSetting('coming_soon_enabled', false);
        $comingSoonTitle = GlobalSetting::getSetting('coming_soon_title', 'Coming Soon');
        $comingSoonMessage = GlobalSetting::getSetting('coming_soon_message', 'We are working hard to launch soon. Stay tuned!');
        $comingSoonExpiryEnabled = filter_var(GlobalSetting::getSetting('coming_soon_expiry_enabled', false), FILTER_VALIDATE_BOOLEAN);
        $comingSoonExpiryDate = GlobalSetting::getSetting('coming_soon_expiry_date', null);
        $chatWidgetEnabled = GlobalSetting::getSetting('chat_widget_enabled', true);
        $chatWidgetShowOnComingSoon = GlobalSetting::getSetting('chat_widget_show_on_coming_soon', true);
        $comingSoonPasswordEnabled = filter_var(GlobalSetting::getSetting('coming_soon_password_enabled', false), FILTER_VALIDATE_BOOLEAN);
        $comingSoonPasswordExpiry = GlobalSetting::getSetting('coming_soon_password_expiry', '24h');
        $comingSoonPasswordEncrypted = GlobalSetting::getSetting('coming_soon_password_hash', null);
        $comingSoonPasswordCurrent = null;
        if ($comingSoonPasswordEncrypted) {
            try {
                $comingSoonPasswordCurrent = Crypt::decryptString($comingSoonPasswordEncrypted);
            } catch (\Exception $e) {
                $comingSoonPasswordCurrent = null;
            }
        }
        return Inertia::render('Admin/Settings/General', [
            'pageBuilderEnabledPages' => (bool) $enabledPages,
            'pageBuilderEnabledPosts' => (bool) $enabledPosts,
            'pageBuilderEnabledContentTypes' => (bool) $enabledContentTypes,
            'comingSoonEnabled' => (bool) $comingSoonEnabled,
            'comingSoonTitle' => $comingSoonTitle,
            'comingSoonMessage' => $comingSoonMessage,
            'comingSoonExpiryEnabled' => (bool) $comingSoonExpiryEnabled,
            'comingSoonExpiryDate' => $comingSoonExpiryDate,
            'chatWidgetEnabled' => (bool) $chatWidgetEnabled,
            'chatWidgetShowOnComingSoon' => (bool) $chatWidgetShowOnComingSoon,
            'comingSoonPasswordEnabled' => $comingSoonPasswordEnabled,
            'comingSoonPasswordExpiry' => $comingSoonPasswordExpiry,
            'comingSoonPasswordSet' => !empty($comingSoonPasswordEncrypted),
            'comingSoonPasswordCurrent' => $comingSoonPasswordCurrent,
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

    public function updateComingSoon(Request $request)
    {
        $this->authorize('edit-settings');

        $validated = $request->validate([
            'enabled' => 'required|boolean',
            'title' => 'nullable|string|max:100',
            'message' => 'nullable|string|max:500',
            'expiry_enabled' => 'nullable|boolean',
            'expiry_date' => 'nullable|date',
        ]);

        GlobalSetting::setSetting('coming_soon_enabled', $validated['enabled']);
        if (array_key_exists('title', $validated)) {
            GlobalSetting::setSetting('coming_soon_title', $validated['title'] ?? 'Coming Soon');
        }
        if (array_key_exists('message', $validated)) {
            GlobalSetting::setSetting('coming_soon_message', $validated['message'] ?? 'We are working hard to launch soon. Stay tuned!');
        }

        // Expiry settings
        if (array_key_exists('expiry_enabled', $validated)) {
            GlobalSetting::setSetting('coming_soon_expiry_enabled', $validated['expiry_enabled']);
        }

        if ($request->has('expiry_date')) {
            // allow clearing expiry by sending null/empty
            $expiry = $validated['expiry_date'] ?? null;
            GlobalSetting::setSetting('coming_soon_expiry_date', $expiry);
        }

        return response()->json(['success' => true]);
    }

    public function updateComingSoonPassword(Request $request)
    {
        $this->authorize('edit-settings');

        $validated = $request->validate([
            'password_enabled' => 'required|boolean',
            'password'         => 'nullable|string|min:4|max:100',
            'password_expiry'  => 'nullable|string|in:24h,3d,1w,1m',
        ]);

        GlobalSetting::setSetting('coming_soon_password_enabled', $validated['password_enabled']);

        if (!empty($validated['password'])) {
            GlobalSetting::setSetting('coming_soon_password_hash', Crypt::encryptString($validated['password']));
            // Invalidate all existing access cookies by changing the token
            GlobalSetting::setSetting('coming_soon_access_token', Str::random(40));
        }

        if (!empty($validated['password_expiry'])) {
            GlobalSetting::setSetting('coming_soon_password_expiry', $validated['password_expiry']);
        }

        return response()->json(['success' => true]);
    }

    public function updateChatWidget(Request $request)
    {
        $this->authorize('edit-settings');

        $validated = $request->validate([
            'enabled' => 'required|boolean',
            'show_on_coming_soon' => 'nullable|boolean',
        ]);

        GlobalSetting::setSetting('chat_widget_enabled', $validated['enabled']);
        if (array_key_exists('show_on_coming_soon', $validated)) {
            GlobalSetting::setSetting('chat_widget_show_on_coming_soon', $validated['show_on_coming_soon']);
        }

        return response()->json(['success' => true]);
    }
} 