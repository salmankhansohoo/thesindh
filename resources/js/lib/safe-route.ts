type RouteParams = Record<string, unknown> | string | number | undefined;

const ADMIN_CONTENT_TYPE_FALLBACKS: Record<string, (params?: RouteParams) => string> = {
    'admin.content-types.import': () => '/admin/content-types/import',
    'admin.content-types.export': (params) => `/admin/content-types/${resolveRouteParam(params)}/export`,
    'admin.content-types.duplicate': (params) => `/admin/content-types/${resolveRouteParam(params)}/duplicate`,
};

function resolveRouteParam(params?: RouteParams): string {
    if (typeof params === 'string' || typeof params === 'number') {
        return String(params);
    }

    if (params && typeof params === 'object' && 'id' in params) {
        return String(params.id);
    }

    throw new Error('Route parameter is required.');
}

/**
 * Resolve a named route, falling back to stable admin paths when Ziggy's
 * route list is stale (e.g. after deploy before route:clear / route:cache).
 */
export function safeRoute(name: string, params?: RouteParams, absolute?: boolean): string {
    try {
        return route(name, params as never, absolute);
    } catch {
        const fallback = ADMIN_CONTENT_TYPE_FALLBACKS[name];

        if (!fallback) {
            throw new Error(`Ziggy error: route '${name}' is not in the route list.`);
        }

        return fallback(params);
    }
}
