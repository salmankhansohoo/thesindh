import MarkdownIt from 'markdown-it';

let markdown: MarkdownIt | undefined;

/** Rich text is HTML since the new editor; older articles are Markdown. */
export function looksLikeHtml(value: string): boolean {
    return /<\/?(p|h[1-6]|ul|ol|li|blockquote|figure|img|div|section|aside|table|pre|hr|br|a|strong|b|em|i|u|s|span|sup|sub|iframe|code)\b[^>]*>/i.test(value);
}

/** A rich text value as HTML. Raw tags inside Markdown are shown as text, never run. */
export function richTextToHtml(value: string | null | undefined): string {
    if (!value) return '';
    if (looksLikeHtml(value)) return value;

    markdown ??= new MarkdownIt({ html: false, linkify: true, typographer: true, breaks: true });

    return markdown
        .render(value)
        .replace(/<(\/?)h1>/g, '<$1h2>') // the page title is the only h1
        .replace(/<p>(<img [^>]*>)<\/p>/g, '$1');
}

/** Words in any script (Sindhi, Urdu and Arabic included). */
export function countWords(text: string): number {
    return text.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’_-]*/gu)?.length ?? 0;
}
