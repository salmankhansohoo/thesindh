import MediaLibraryModal, { type MediaLibraryItem } from '@/components/Media/MediaLibraryModal';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/contexts/LanguageContext';
import { richTextToHtml } from '@/lib/rich-text';
import { cn } from '@/lib/utils';
import { TableKit } from '@tiptap/extension-table';
import { CharacterCount, Placeholder } from '@tiptap/extensions';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import axios from 'axios';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { BlockHandle } from './block-handle';
import { insertItems } from './insert-items';
import { Embed, FileAttachment, Gallery, ImageBlock } from './media-nodes';
import { useResearchDialogs } from './research-dialogs';
import { ArticleLink, Citation, Footnote } from './research-nodes';
import { SlashCommand, SlashMenu, type SlashMenuHandle, type SlashState } from './slash-menu';
import { articleHtml, BlockDirection, Callout, MoveBlocks, PullQuote } from './text-nodes';
import { EditorToolbar } from './toolbar';
import type { EditorServices } from './types';

export interface RichTextEditorProps {
    value: string;
    onChange: (value: string) => void;
    label?: string;
    required?: boolean;
    error?: string;
    placeholder?: string;
}

/**
 * The article editor (4.1, decision F3). Its value is HTML, cleaned again on the server
 * (App\Services\Content\RichText); older Markdown articles are converted when opened and saved as
 * HTML once edited.
 */
export default function RichTextEditor({ value, onChange, label, required = false, error, placeholder }: RichTextEditorProps) {
    const { t } = useTranslation();
    const id = useId();
    const lastValue = useRef(value);
    const frame = useRef<HTMLDivElement>(null);
    const slashMenu = useRef<SlashMenuHandle>(null);
    const [slash, setSlash] = useState<SlashState | null>(null);
    const [picking, setPicking] = useState(false);
    const resolvePick = useRef<((item: MediaLibraryItem | null) => void) | null>(null);

    // Read through a ref so the blocks always use the current language and callbacks.
    const latest = useRef({ t, onChange });
    latest.current = { t, onChange };

    const research = useResearchDialogs(t);
    const researchServices = research.services;
    const services = useMemo<EditorServices>(
        () => ({
            ...researchServices,
            t: (...args) => latest.current.t(...args),
            pickMedia: () =>
                new Promise((resolve) => {
                    resolvePick.current?.(null);
                    resolvePick.current = resolve;
                    setPicking(true);
                }),
        }),
        [researchServices],
    );
    const finishPick = (item: MediaLibraryItem | null) => {
        resolvePick.current?.(item);
        resolvePick.current = null;
        setPicking(false);
    };

    const editor = useEditor({
        extensions: [
            StarterKit.configure({
                heading: { levels: [2, 3, 4] },
                link: false,
            }),
            ArticleLink.configure({ openOnClick: false, autolink: true, defaultProtocol: 'https', HTMLAttributes: { target: null, rel: null } }),
            TableKit.configure({ table: { resizable: false } }),
            CharacterCount,
            Placeholder.configure({
                placeholder: () => placeholder || latest.current.t('admin.editor.placeholder', 'Write, or type / to add a heading, image, table…'),
            }),
            ImageBlock.configure({ services }),
            Gallery.configure({ services }),
            Embed.configure({ services }),
            FileAttachment,
            Callout,
            PullQuote,
            Footnote.configure({ services }),
            Citation.configure({ services }),
            MoveBlocks,
            BlockDirection,
            SlashCommand.configure({
                getItems: () => insertItems(services),
                onChange: setSlash,
                onKeyDown: (event) => slashMenu.current?.onKeyDown(event) ?? false,
            }),
        ],
        content: richTextToHtml(value),
        shouldRerenderOnTransaction: false,
        editorProps: {
            attributes: {
                id,
                class: 'article-body min-h-72 px-8 py-4 focus:outline-none',
                role: 'textbox',
                'aria-multiline': 'true',
                ...(label ? { 'aria-label': label } : {}),
            },
            handleDrop: (view, event, _slice, moved) => {
                const files = moved ? [] : imagesIn(event.dataTransfer);
                if (!files.length) return false;
                void upload(files, view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos);
                return true;
            },
            handlePaste: (_view, event) => {
                const files = event.clipboardData?.getData('text/html') ? [] : imagesIn(event.clipboardData);
                if (!files.length) return false;
                void upload(files);
                return true;
            },
        },
        onUpdate: ({ editor: current }) => {
            const html = articleHtml(current);
            lastValue.current = html;
            latest.current.onChange(html);
        },
    });

    /** Images dropped or pasted into the text go to the media library first. */
    async function upload(files: File[], at?: number) {
        for (const file of files) {
            const body = new FormData();
            body.append('file', file);
            try {
                const { data } = await axios.post('/api/media/upload', body, { headers: { Accept: 'application/json' } });
                const node = { type: 'imageBlock', attrs: { src: data.data.url, mediaId: data.data.id, alt: '' } };
                if (at === undefined) editor.chain().focus().insertContent(node).run();
                else editor.chain().focus().insertContentAt(at, node).run();
            } catch (reason) {
                const message = axios.isAxiosError(reason) ? reason.response?.data?.message : undefined;
                toast.error(message || latest.current.t('admin.editor.upload_failed', 'Could not upload :name.', { name: file.name }));
            }
        }
    }

    // The value changed outside the editor (another language tab, a restored revision).
    useEffect(() => {
        if (value !== lastValue.current) {
            lastValue.current = value;
            editor.commands.setContent(richTextToHtml(value), { emitUpdate: false });
        }
    }, [value, editor]);

    const items = useMemo(() => insertItems({ ...services, t }), [services, t]);

    return (
        <div className="space-y-2">
            {label && (
                <Label className="flex items-center gap-2 text-sm font-medium" onClick={() => editor.commands.focus()}>
                    {label}
                    {required && <Badge variant="destructive" className="text-xs">{t('admin.editor.required', 'Required')}</Badge>}
                </Label>
            )}
            <div className={cn('rounded-md border bg-background focus-within:ring-2 focus-within:ring-ring/50', error && 'border-destructive')}>
                <EditorToolbar editor={editor} items={items} services={services} t={t} />
                <div ref={frame} className="relative">
                    <EditorContent editor={editor} />
                    <BlockHandle editor={editor} container={frame} t={t} />
                </div>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <SlashMenu ref={slashMenu} state={slash} t={t} />
            {research.dialog}
            <MediaLibraryModal open={picking} onOpenChange={(open) => !open && finishPick(null)} onSelect={finishPick} />
        </div>
    );
}

function imagesIn(transfer: DataTransfer | null): File[] {
    return Array.from(transfer?.files ?? []).filter((file) => file.type.startsWith('image/'));
}
