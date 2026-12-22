import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { isAllowedEmbed, parseEmbedUrl } from '@/lib/embeds';
import { mergeAttributes, Node, nodePasteRule } from '@tiptap/core';
import { NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react';
import { AlertTriangle, FileText, ImagePlus, Trash2 } from 'lucide-react';
import type { EditorServices } from './types';

interface ServiceOptions {
    services: EditorServices;
}

function servicesOf(props: NodeViewProps): EditorServices {
    return (props.extension.options as ServiceOptions).services;
}

/** Inputs inside a block keep their own keys, clipboard and focus. */
const keepEvents = {
    onKeyDown: (event: React.KeyboardEvent) => event.stopPropagation(),
    onPaste: (event: React.ClipboardEvent) => event.stopPropagation(),
    onMouseDown: (event: React.MouseEvent) => event.stopPropagation(),
};

function ImageView(props: NodeViewProps) {
    const { node, updateAttributes, deleteNode, editor } = props;
    const { t, pickMedia } = servicesOf(props);
    const { src, alt, caption, credit } = node.attrs as Record<string, string>;

    const replace = async () => {
        const item = await pickMedia();
        if (item?.mime_type.startsWith('image/')) {
            updateAttributes({ src: item.url, mediaId: item.id, alt: item.alt || alt });
        }
    };

    return (
        <NodeViewWrapper as="figure" data-type="image" className="rounded-md">
            <div data-drag-handle contentEditable={false}>
                <img src={src} alt={alt} draggable={false} />
            </div>
            {editor.isEditable && (
                <div className="mt-2 grid gap-2 rounded-md border bg-muted/40 p-3 font-sans text-sm" contentEditable={false} {...keepEvents}>
                    <label className="grid gap-1">
                        <span className="flex flex-wrap justify-between gap-x-3 text-xs font-medium">
                            {t('admin.editor.image_alt', 'Description for people who can’t see the image')}
                            {!alt?.trim() && (
                                <span className="flex items-center gap-1 text-amber-700 dark:text-amber-400">
                                    <AlertTriangle className="size-3.5" aria-hidden />
                                    {t('admin.editor.image_alt_missing', 'This image has no description yet.')}
                                </span>
                            )}
                        </span>
                        <Input value={alt ?? ''} dir="auto" onChange={(e) => updateAttributes({ alt: e.target.value })} />
                    </label>
                    <div className="grid gap-2 sm:grid-cols-2">
                        <label className="grid gap-1">
                            <span className="text-xs font-medium">{t('admin.editor.image_caption', 'Caption')}</span>
                            <Input value={caption ?? ''} dir="auto" onChange={(e) => updateAttributes({ caption: e.target.value })} />
                        </label>
                        <label className="grid gap-1">
                            <span className="text-xs font-medium">{t('admin.editor.image_credit', 'Credit')}</span>
                            <Input value={credit ?? ''} dir="auto" onChange={(e) => updateAttributes({ credit: e.target.value })} />
                        </label>
                    </div>
                    <div className="flex gap-2">
                        <Button type="button" size="sm" variant="outline" onClick={replace}>{t('admin.editor.image_replace', 'Replace')}</Button>
                        <Button type="button" size="sm" variant="ghost" onClick={deleteNode}>
                            <Trash2 className="size-4" aria-hidden /> {t('admin.editor.remove', 'Remove')}
                        </Button>
                    </div>
                </div>
            )}
        </NodeViewWrapper>
    );
}

const dataText = (element: Element, type: string) => element.querySelector(`[data-type="${type}"]`)?.textContent ?? '';

export const ImageBlock = Node.create<ServiceOptions>({
    name: 'imageBlock',
    group: 'block',
    atom: true,
    draggable: true,

    addAttributes() {
        return {
            src: { default: null, rendered: false },
            alt: { default: '', rendered: false },
            caption: { default: '', rendered: false },
            credit: { default: '', rendered: false },
            mediaId: { default: null, rendered: false },
        };
    },

    parseHTML() {
        const attrs = (img: Element | null, figure?: Element) => {
            const src = img?.getAttribute('src');
            if (!src) return false;
            const caption = figure && (dataText(figure, 'caption') || (figure.querySelector('[data-type="credit"]') ? '' : figure.querySelector('figcaption')?.textContent));
            return {
                src,
                alt: img?.getAttribute('alt') ?? '',
                caption: caption || img?.getAttribute('title') || '',
                credit: figure ? dataText(figure, 'credit') : '',
                mediaId: figure?.getAttribute('data-media-id') ?? null,
            };
        };
        return [
            { tag: 'figure', getAttrs: (figure) => attrs(figure.querySelector('img'), figure) },
            { tag: 'img[src]', getAttrs: (img) => attrs(img) }, // plain images, as in Markdown articles
        ];
    },

    renderHTML({ node }) {
        const { src, alt, caption, credit, mediaId } = node.attrs;
        const notes = [caption && ['span', { 'data-type': 'caption' }, caption], credit && ['span', { 'data-type': 'credit' }, credit]].filter(Boolean);
        return [
            'figure',
            { 'data-type': 'image', ...(mediaId ? { 'data-media-id': mediaId } : {}) },
            ['img', { src, alt: alt ?? '', loading: 'lazy' }],
            ...(notes.length ? [['figcaption', {}, ...notes]] : []),
        ] as never;
    },

    addNodeView() {
        return ReactNodeViewRenderer(ImageView);
    },
});

function GalleryView(props: NodeViewProps) {
    const { editor, getPos, node, deleteNode } = props;
    const { t, pickMedia } = servicesOf(props);

    const add = async () => {
        const item = await pickMedia();
        const pos = getPos();
        if (item?.mime_type.startsWith('image/') && pos !== undefined) {
            editor.commands.insertContentAt(pos + node.nodeSize - 1, { type: 'imageBlock', attrs: { src: item.url, alt: item.alt ?? '', mediaId: item.id } });
        }
    };

    return (
        <NodeViewWrapper className="my-4 rounded-md border border-dashed p-3">
            <div className="mb-2 flex items-center justify-between font-sans text-xs text-muted-foreground" contentEditable={false}>
                <span>{t('admin.editor.gallery', 'Gallery')}</span>
                <span className="flex gap-2">
                    <Button type="button" size="sm" variant="outline" onClick={add}>
                        <ImagePlus className="size-4" aria-hidden /> {t('admin.editor.gallery_add', 'Add image')}
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={deleteNode} aria-label={t('admin.editor.remove', 'Remove')}>
                        <Trash2 className="size-4" aria-hidden />
                    </Button>
                </span>
            </div>
            <NodeViewContent data-gallery-items="" />
        </NodeViewWrapper>
    );
}

export const Gallery = Node.create<ServiceOptions>({
    name: 'gallery',
    group: 'block',
    content: 'imageBlock+',
    isolating: true,
    draggable: true,
    parseHTML: () => [{ tag: 'div[data-type="gallery"]' }],
    renderHTML: ({ HTMLAttributes }) => ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'gallery' }), 0],
    addNodeView() {
        return ReactNodeViewRenderer(GalleryView);
    },
});

function EmbedView(props: NodeViewProps) {
    const { t } = servicesOf(props);
    return (
        <NodeViewWrapper className="rounded-md">
            <div data-type="embed" contentEditable={false}>
                {/* The cover keeps clicks for selecting the block instead of playing the video. */}
                <iframe src={props.node.attrs.src} title={props.node.attrs.title} loading="lazy" className="pointer-events-none" />
            </div>
            {props.editor.isEditable && (
                <div className="mt-2 flex items-end gap-2 rounded-md border bg-muted/40 p-3 font-sans text-sm" contentEditable={false} {...keepEvents}>
                    <label className="grid flex-1 gap-1">
                        <span className="text-xs font-medium">{t('admin.editor.embed_title', 'What the video shows')}</span>
                        <Input value={props.node.attrs.title ?? ''} dir="auto" onChange={(e) => props.updateAttributes({ title: e.target.value })} />
                    </label>
                    <Button type="button" size="sm" variant="ghost" onClick={props.deleteNode}>
                        <Trash2 className="size-4" aria-hidden /> {t('admin.editor.remove', 'Remove')}
                    </Button>
                </div>
            )}
        </NodeViewWrapper>
    );
}

export const Embed = Node.create<ServiceOptions>({
    name: 'embed',
    group: 'block',
    atom: true,
    draggable: true,
    addAttributes() {
        return { src: { default: null, rendered: false }, provider: { default: null, rendered: false }, title: { default: '', rendered: false } };
    },
    parseHTML: () => [
        {
            tag: 'div[data-type="embed"]',
            getAttrs: (element) => {
                const frame = element.querySelector('iframe');
                const src = frame?.getAttribute('src') ?? '';
                return isAllowedEmbed(src) ? { src, provider: element.getAttribute('data-provider'), title: frame?.getAttribute('title') ?? '' } : false;
            },
        },
    ],
    renderHTML({ node }) {
        const { src, provider, title } = node.attrs;
        return [
            'div',
            { 'data-type': 'embed', 'data-provider': provider },
            ['iframe', { src, title: title || provider, loading: 'lazy', allow: 'fullscreen; picture-in-picture; encrypted-media', allowfullscreen: 'true', referrerpolicy: 'strict-origin-when-cross-origin' }],
        ];
    },
    addNodeView() {
        return ReactNodeViewRenderer(EmbedView);
    },
    // A video address pasted on its own becomes the video.
    addPasteRules() {
        return [
            nodePasteRule({
                find: /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com|youtu\.be|vimeo\.com|fb\.watch|facebook\.com)\/\S+$/g,
                type: this.type,
                getAttributes: (match) => parseEmbedUrl(match[0]) ?? false,
            }),
        ];
    },
});

function FileView({ node }: NodeViewProps) {
    return (
        <NodeViewWrapper data-type="file" data-drag-handle="">
            <span className="inline-flex items-center gap-2" contentEditable={false}>
                <FileText className="size-4 shrink-0" aria-hidden /> <span dir="auto">{node.attrs.name}</span>
            </span>
        </NodeViewWrapper>
    );
}

export const FileAttachment = Node.create({
    name: 'fileAttachment',
    group: 'block',
    atom: true,
    draggable: true,
    addAttributes() {
        return { href: { default: null, rendered: false }, name: { default: '', rendered: false }, mediaId: { default: null, rendered: false } };
    },
    parseHTML: () => [
        {
            tag: 'div[data-type="file"]',
            getAttrs: (element) => {
                const link = element.querySelector('a');
                return link?.getAttribute('href') ? { href: link.getAttribute('href'), name: link.textContent ?? '', mediaId: element.getAttribute('data-media-id') } : false;
            },
        },
    ],
    renderHTML: ({ node }) => [
        'div',
        { 'data-type': 'file', ...(node.attrs.mediaId ? { 'data-media-id': node.attrs.mediaId } : {}) },
        ['a', { href: node.attrs.href }, node.attrs.name],
    ],
    addNodeView() {
        return ReactNodeViewRenderer(FileView);
    },
});
