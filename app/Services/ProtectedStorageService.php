<?php

namespace App\Services;

use App\Models\MediaSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Symfony\Component\Mime\MimeTypes;

class ProtectedStorageService
{
    public function isMediaProtectionEnabled(): bool
    {
        if (MediaSetting::hasProtectMediaStorageSetting()) {
            return MediaSetting::isMediaStorageProtected();
        }

        return (bool) config('protected_storage.protect_media', true);
    }

    public function normalizeStoragePath(string $path): string
    {
        $path = ltrim(str_replace('\\', '/', $path), '/');

        if (str_contains($path, '..')) {
            abort(404);
        }

        return $path;
    }

    public function isPublicPath(string $path): bool
    {
        $path = $this->normalizeStoragePath($path);

        foreach (config('protected_storage.public_prefixes', []) as $prefix) {
            if (str_starts_with($path, $prefix)) {
                return true;
            }
        }

        return false;
    }

    public function isProtectedPath(string $path): bool
    {
        $path = $this->normalizeStoragePath($path);

        foreach (config('protected_storage.protected_prefixes', []) as $prefix) {
            if (str_starts_with($path, $prefix)) {
                return true;
            }
        }

        return false;
    }

    public function canAccess(Request $request, string $path): bool
    {
        $path = $this->normalizeStoragePath($path);

        if ($this->isPublicPath($path)) {
            return true;
        }

        if (str_starts_with($path, 'media/')) {
            return $this->canAccessMedia($request, $path);
        }

        if ($this->isProtectedPath($path)) {
            return $this->canAccessAuthenticatedStorage($request, $path);
        }

        // Deny unknown paths by default.
        return false;
    }

    public function canAccessMedia(Request $request, string $path): bool
    {
        if (! $this->isMediaProtectionEnabled()) {
            return true;
        }

        if ($request->hasValidSignature()) {
            return true;
        }

        return $this->canAccessAuthenticatedStorage($request, $path);
    }

    public function canAccessAuthenticatedStorage(Request $request, string $path): bool
    {
        $path = $this->normalizeStoragePath($path);
        $user = $request->user();

        if (! $user) {
            return false;
        }

        if ($user->can('view-media')) {
            return true;
        }

        if ($user->can('view-personalisation') && str_starts_with($path, 'personalisation/')) {
            return true;
        }

        return $user->can('view-settings') || $user->can('manage-settings');
    }

    public function servePublicFile(string $path): StreamedResponse
    {
        $path = $this->normalizeStoragePath($path);

        if (! Storage::disk('public')->exists($path)) {
            abort(404);
        }

        $extension = strtolower(pathinfo($path, PATHINFO_EXTENSION));

        // The type comes from the stored extension, never from sniffing the contents,
        // so a page disguised as an image is still served as an image.
        $contentType = MimeTypes::getDefault()->getMimeTypes($extension)[0] ?? null;
        $headers = [
            'Content-Type' => $contentType ?? 'application/octet-stream',
            'X-Content-Type-Options' => 'nosniff',
        ];

        // Uploads are served from the app's own origin, so anything a browser could run
        // as a document (SVG, HTML, XML) must never execute script in the admin's session.
        if (in_array($extension, ['svg', 'svgz', 'xml', 'xhtml', 'xht'], true)) {
            $headers['Content-Security-Policy'] = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox";
        }

        // Font files change rarely; let browsers keep them for a week instead of revalidating per page.
        if (in_array($extension, ['woff2', 'woff', 'ttf', 'otf'], true)) {
            $headers['Cache-Control'] = 'public, max-age=604800';
        }

        $disposition = $contentType === null || in_array($extension, ['html', 'htm', 'xhtml', 'xht', 'js', 'mjs', 'php', 'phtml'], true)
            ? 'attachment'
            : 'inline';

        return Storage::disk('public')->response($path, null, $headers, $disposition);
    }

    public function signedUrlDays(): int
    {
        return max(1, (int) config('protected_storage.signed_url_days', 30));
    }
}
