import { isAllowedEmbed } from '@/lib/embeds';
import DOMPurify from 'dompurify';

let hooked = false;

/** Frames are kept only for the allowed video players (the server applies the same list on save). */
function allowKnownEmbeds(): void {
    if (hooked) return;
    hooked = true;
    DOMPurify.addHook('uponSanitizeElement', (node, data) => {
        if (data.tagName === 'iframe' && !isAllowedEmbed((node as Element).getAttribute('src') ?? '')) {
            node.parentNode?.removeChild(node);
        }
    });
}

/**
 * Clean CMS-authored HTML before it reaches dangerouslySetInnerHTML.
 *
 * Content is written by admin users and rendered for visitors (and for other admins in
 * previews), so scripts, inline event handlers and javascript: URLs are stripped.
 * DOMPurify needs a DOM, so during SSR nothing is emitted and the client fills it in.
 */
export function sanitizeHtml(html: string | null | undefined): string {
    if (!html) {
        return '';
    }

    if (typeof window === 'undefined') {
        return '';
    }

    allowKnownEmbeds();

    return DOMPurify.sanitize(html, { ADD_TAGS: ['iframe'], ADD_ATTR: ['target', 'allow', 'allowfullscreen', 'referrerpolicy'] });
}
