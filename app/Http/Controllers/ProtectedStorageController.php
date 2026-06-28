<?php

namespace App\Http\Controllers;

use App\Services\ProtectedStorageService;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ProtectedStorageController extends Controller
{
    public function __construct(
        protected ProtectedStorageService $storageSecurity,
    ) {}

    /**
     * Serve whitelisted public files (fonts, branding) or protected paths for authenticated users.
     */
    public function show(Request $request, string $path): StreamedResponse
    {
        $storagePath = $this->storageSecurity->normalizeStoragePath($path);

        if (! $this->storageSecurity->canAccess($request, $storagePath)) {
            abort(403, 'You do not have permission to access this file.');
        }

        return $this->storageSecurity->servePublicFile($storagePath);
    }
}
