import providers from '../../data/embed-providers.json';

export type EmbedProvider = keyof typeof providers;

/** True when an iframe address is one of the video players the site allows (same list as the server). */
export function isAllowedEmbed(src: string): boolean {
    return Object.values(providers).some((provider) => src.startsWith(provider.src));
}

export function embedLabel(provider: string): string {
    return providers[provider as EmbedProvider]?.label ?? provider;
}

/** Turns a pasted YouTube, Vimeo or Facebook video address into its player address. */
export function parseEmbedUrl(input: string): { provider: EmbedProvider; src: string } | null {
    let url: URL;
    try {
        url = new URL(/^https?:\/\//i.test(input.trim()) ? input.trim() : `https://${input.trim()}`);
    } catch {
        return null;
    }
    const host = url.hostname.replace(/^(www|m)\./, '');

    if (['youtube.com', 'youtube-nocookie.com', 'youtu.be'].includes(host)) {
        const id = host === 'youtu.be' ? url.pathname.slice(1) : (url.searchParams.get('v') ?? url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1]);
        return id && /^[\w-]{6,20}$/.test(id) ? { provider: 'youtube', src: `${providers.youtube.src}${id}` } : null;
    }
    if (['vimeo.com', 'player.vimeo.com'].includes(host)) {
        const match = url.pathname.match(/(\d{5,})(?:\/([\da-f]+))?/);
        const hash = match?.[2] ?? url.searchParams.get('h');
        return match ? { provider: 'vimeo', src: `${providers.vimeo.src}${match[1]}${hash ? `?h=${hash}` : ''}` } : null;
    }
    if (['facebook.com', 'fb.watch'].includes(host)) {
        return url.pathname.length > 1 ? { provider: 'facebook', src: `${providers.facebook.src}href=${encodeURIComponent(url.toString())}` } : null;
    }

    return null;
}
