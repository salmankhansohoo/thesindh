<?php

namespace App\Http\Middleware;

use App\Models\ContentType;
use App\Services\Access\AccessService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Content-manager URLs name a content type ({api_id} or {contentType}); people limited to some
 * types (module allocation) get 403 for the others, whatever the action.
 */
class EnsureContentTypeAllocated
{
    public function handle(Request $request, Closure $next): Response
    {
        $type = $request->route('contentType');
        $apiId = $request->route('api_id') ?? (is_string($type) ? $type : null);

        if (! $type instanceof ContentType && $apiId !== null) {
            $type = ContentType::where('api_id', $apiId)->first();
        }

        if ($type instanceof ContentType && $request->user()) {
            abort_unless(app(AccessService::class)->mayUseContentType($request->user(), $type), 403, 'This content type is not allocated to you.');
        }

        return $next($request);
    }
}
