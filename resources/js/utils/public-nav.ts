/**
 * Match current Inertia URL to public nav hrefs (handles full URLs from Ziggy and /section + /section/slug).
 */
export function normalizePublicPath(path: string): string {
    const p = path.split('?')[0].split('#')[0];
    if (!p || p === '/') return '/';
    return p.replace(/\/$/, '') || '/';
}

export function hrefToPath(href: string): string {
    try {
        if (href.startsWith('http://') || href.startsWith('https://')) {
            return normalizePublicPath(new URL(href).pathname);
        }
    } catch {
        /* ignore */
    }
    return normalizePublicPath(href);
}

export function isPublicNavItemActive(currentPageUrl: string, itemHref: string): boolean {
    const cur = normalizePublicPath(currentPageUrl);
    const base = hrefToPath(itemHref);
    if (base === '/') {
        return cur === '/' || cur === '';
    }
    return cur === base || cur.startsWith(`${base}/`);
}
