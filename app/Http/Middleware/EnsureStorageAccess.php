<?php

namespace App\Http\Middleware;

use App\Services\ProtectedStorageService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureStorageAccess
{
    public function __construct(
        protected ProtectedStorageService $storageSecurity,
    ) {}

    /**
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next, ?string $storagePathPrefix = null): Response
    {
        $path = $request->route('path') ?? '';
        $storagePath = $storagePathPrefix
            ? rtrim($storagePathPrefix, '/').'/'.ltrim($path, '/')
            : $path;

        if (! $this->storageSecurity->canAccess($request, $storagePath)) {
            abort(403, 'You do not have permission to access this file.');
        }

        return $next($request);
    }
}
