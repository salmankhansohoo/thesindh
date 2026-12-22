import { promptDialog } from '@/components/confirm-dialog';
import { parseEmbedUrl } from '@/lib/embeds';
import type { Editor } from '@tiptap/react';
import { BookMarked, Code2, FileText, Heading2, Heading3, Heading4, Image, Images, Info, Link2, List, ListOrdered, Minus, Quote, Superscript, Table, TextQuote, TriangleAlert, Video, type LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import { insertCitation, insertFootnote, linkToEntry } from './research-nodes';
import type { EditorServices } from './types';

export interface InsertItem {
    key: string;
    title: string;
    hint: string;
    icon: LucideIcon;
    /** English words that also find the item, whatever the interface language. */
    keywords: string;
    run: (editor: Editor) => void;
}

/** Everything the slash menu and the toolbar's Insert menu can add. */
export function insertItems(services: EditorServices): InsertItem[] {
    const { t, pickMedia } = services;
    const item = (key: string, title: string, hint: string, icon: LucideIcon, keywords: string, run: InsertItem['run']): InsertItem => ({
        key,
        title: t(`admin.editor.insert.${key}`, title),
        hint: t(`admin.editor.insert.${key}_hint`, hint),
        icon,
        keywords: `${key} ${title} ${keywords}`.toLowerCase(),
        run,
    });
    const wrongFile = () => toast.error(t('admin.editor.not_an_image', 'Choose an image file.'));

    return [
        item('heading2', 'Heading', 'Large section heading', Heading2, 'h2 title', (e) => e.chain().focus().setHeading({ level: 2 }).run()),
        item('heading3', 'Subheading', 'Smaller heading', Heading3, 'h3', (e) => e.chain().focus().setHeading({ level: 3 }).run()),
        item('heading4', 'Small heading', 'Heading inside a subsection', Heading4, 'h4', (e) => e.chain().focus().setHeading({ level: 4 }).run()),
        item('bullets', 'Bulleted list', 'A simple list', List, 'ul points', (e) => e.chain().focus().toggleBulletList().run()),
        item('numbers', 'Numbered list', 'Steps or a ranking', ListOrdered, 'ol ordered', (e) => e.chain().focus().toggleOrderedList().run()),
        item('quote', 'Quotation', 'Words from a person or source', Quote, 'blockquote', (e) => e.chain().focus().toggleBlockquote().run()),
        item('pullquote', 'Pull quote', 'A line from the article, set large', TextQuote, 'highlight', (e) => e.chain().focus().toggleWrap('pullQuote').run()),
        item('footnote', 'Footnote', 'A numbered note at the end', Superscript, 'note reference annotation', (e) => void insertFootnote(e, services)),
        item('citation', 'Citation', 'A book, article or other source', BookMarked, 'source bibliography reference cite', (e) => void insertCitation(e, services)),
        item('entry', 'Link to an entry', 'Another article on this site', Link2, 'internal link article', (e) => void linkToEntry(e, services)),
        item('image', 'Image', 'From the media library', Image, 'photo picture', async (e) => {
            const file = await pickMedia();
            if (!file) return;
            if (!file.mime_type.startsWith('image/')) return void wrongFile();
            e.chain().focus().insertContent({ type: 'imageBlock', attrs: { src: file.url, alt: file.alt ?? '', mediaId: file.id } }).run();
        }),
        item('gallery', 'Gallery', 'Several images together', Images, 'photos', async (e) => {
            const file = await pickMedia();
            if (!file) return;
            if (!file.mime_type.startsWith('image/')) return void wrongFile();
            e.chain().focus().insertContent({ type: 'gallery', content: [{ type: 'imageBlock', attrs: { src: file.url, alt: file.alt ?? '', mediaId: file.id } }] }).run();
        }),
        item('video', 'Video', 'YouTube, Vimeo or Facebook', Video, 'embed youtube vimeo facebook', async (e) => {
            const url = await promptDialog({
                title: t('admin.editor.insert.video', 'Video'),
                label: t('admin.editor.video_address', 'Video address'),
                placeholder: 'https://youtu.be/…',
            });
            if (!url) return;
            const embed = parseEmbedUrl(url);
            if (!embed) return void toast.error(t('admin.editor.video_unknown', 'Use a link to a YouTube, Vimeo or Facebook video.'));
            e.chain().focus().insertContent({ type: 'embed', attrs: embed }).run();
        }),
        item('file', 'File', 'A document readers can open', FileText, 'pdf download attachment', async (e) => {
            const file = await pickMedia();
            if (file) e.chain().focus().insertContent({ type: 'fileAttachment', attrs: { href: file.url, name: file.original_name || file.name, mediaId: file.id } }).run();
        }),
        item('table', 'Table', 'Rows and columns', Table, 'grid', (e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()),
        item('note', 'Note', 'Extra information in a box', Info, 'callout info', (e) => e.chain().focus().toggleWrap('callout', { variant: 'note' }).run()),
        item('warning', 'Warning', 'Something readers must know', TriangleAlert, 'callout caution', (e) => e.chain().focus().toggleWrap('callout', { variant: 'warning' }).run()),
        item('divider', 'Divider', 'A line between sections', Minus, 'hr rule', (e) => e.chain().focus().setHorizontalRule().run()),
        item('code', 'Code', 'Text shown exactly as typed', Code2, 'pre', (e) => e.chain().focus().toggleCodeBlock().run()),
    ];
}

export function filterItems(items: InsertItem[], query: string): InsertItem[] {
    const words = query.trim().toLowerCase();
    return words ? items.filter((entry) => entry.keywords.includes(words) || entry.title.toLowerCase().includes(words)) : items;
}
