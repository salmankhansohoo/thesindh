<?php

namespace App\Http\Controllers;

use App\Models\Media;
use App\Services\ProtectedStorageService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PublicMediaController extends Controller
{
    public function __construct(
        protected ProtectedStorageService $storageSecurity,
    ) {}

    public function show(Request $request, string $path): StreamedResponse
    {
        $storagePath = $this->storageSecurity->normalizeStoragePath('media/'.ltrim($path, '/'));

        if (! $this->storageSecurity->canAccessMedia($request, $storagePath)) {
            abort(403, 'You do not have permission to access this file.');
        }

        return $this->storageSecurity->servePublicFile($storagePath);
    }

    public function redirectFromStorage(string $path): RedirectResponse
    {
        return redirect(Media::publicUrl('media/'.ltrim($path, '/')), 301);
    }
}
