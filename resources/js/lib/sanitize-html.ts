import DOMPurify from 'dompurify';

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

    return DOMPurify.sanitize(html, { ADD_ATTR: ['target'] });
}
