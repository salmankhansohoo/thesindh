import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    MDXEditor,
    type MDXEditorMethods,
    codeBlockPlugin,
    codeMirrorPlugin,
    headingsPlugin,
    imagePlugin,
    linkDialogPlugin,
    linkPlugin,
    listsPlugin,
    markdownShortcutPlugin,
    quotePlugin,
    tablePlugin,
    thematicBreakPlugin,
    toolbarPlugin,
} from '@mdxeditor/editor';
import '@mdxeditor/editor/style.css';

import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import MediaLibraryModal, { type MediaLibraryItem } from '@/components/Media/MediaLibraryModal';
import { MdxEditorMediaImageDialog } from '@/components/MdxEditorMediaImageDialog';
import MdxEditorToolbar from '@/components/MdxEditorToolbar';
import { ImagePlus } from 'lucide-react';
import axios from 'axios';

export interface MdxRichTextEditorProps {
    value: string;
    onChange: (value: string) => void;
    label?: string;
    required?: boolean;
    error?: string;
    placeholder?: string;
    showHelperText?: boolean;
}

function csrfToken(): string {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

function escapeMdLabel(raw: string): string {
    return raw.replace(/[\[\]\(\)]/g, '').trim() || 'media';
}

function markdownForMedia(item: MediaLibraryItem): string {
    const label = escapeMdLabel(item.alt || item.original_name || item.name);
    if (item.mime_type.startsWith('image/')) {
        return `\n\n![${label}](${item.url})\n\n`;
    }
    return `\n\n[${label}](${item.url})\n\n`;
}

const codeBlockLanguages: Record<string, string> = {
    '': 'Plain',
    js: 'JavaScript',
    ts: 'TypeScript',
    php: 'PHP',
    html: 'HTML',
    css: 'CSS',
    json: 'JSON',
    md: 'Markdown',
    sql: 'SQL',
};

export default function MdxRichTextEditor({
    value,
    onChange,
    label,
    required = false,
    error,
    placeholder = 'Write content…',
}: MdxRichTextEditorProps) {
    const editorRef = useRef<MDXEditorMethods>(null);
    const lastEmitted = useRef(value);
    const [mediaOpen, setMediaOpen] = useState(false);

    useEffect(() => {
        lastEmitted.current = value;
    }, []);

    useEffect(() => {
        if (value !== lastEmitted.current) {
            editorRef.current?.setMarkdown(value);
            lastEmitted.current = value;
        }
    }, [value]);

    const handleImageUpload = useCallback(async (image: File) => {
        const fd = new FormData();
        fd.append('file', image);
        const { data } = await axios.post<{
            success: boolean;
            data?: { url: string };
            message?: string;
        }>('/api/media/upload', fd, {
            headers: {
                Accept: 'application/json',
                'Content-Type': 'multipart/form-data',
                'X-CSRF-TOKEN': csrfToken(),
            },
            withCredentials: true,
        });
        if (!data.success || !data.data?.url) {
            throw new Error(data.message || 'Upload failed');
        }
        return data.data.url;
    }, []);

    const handleEditorChange = useCallback((markdown: string) => {
        lastEmitted.current = markdown;
        onChange(markdown);
    }, [onChange]);

    const insertFromLibrary = (item: MediaLibraryItem) => {
        editorRef.current?.insertMarkdown(markdownForMedia(item));
    };

    const plugins = useMemo(
        () => [
            toolbarPlugin({ toolbarContents: () => <MdxEditorToolbar /> }),
            listsPlugin(),
            quotePlugin(),
            headingsPlugin(),
            linkPlugin(),
            linkDialogPlugin({ showLinkTitleField: true }),
            imagePlugin({
                imageUploadHandler: handleImageUpload,
                ImageDialog: MdxEditorMediaImageDialog,
            }),
            tablePlugin(),
            thematicBreakPlugin(),
            codeBlockPlugin({ defaultCodeBlockLanguage: '' }),
            codeMirrorPlugin({
                codeBlockLanguages,
                autoLoadLanguageSupport: false,
            }),
            markdownShortcutPlugin(),
        ],
        [handleImageUpload],
    );

    return (
        <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-h-8">
                    {label ? (
                        <Label className="flex items-center gap-2">
                            {label}
                            {required && (
                                <Badge variant="destructive" className="text-xs">
                                    Required
                                </Badge>
                            )}
                        </Label>
                    ) : (
                        required && (
                            <Badge variant="destructive" className="text-xs">
                                Required
                            </Badge>
                        )
                    )}
                </div>
                <Button type="button" variant="outline" size="sm" className="gap-1.5 shrink-0" onClick={() => setMediaOpen(true)}>
                    <ImagePlus className="h-4 w-4" />
                    Media library
                </Button>
            </div>

            <div className={`mdx-editor-root min-h-[360px] border border-border rounded-md bg-background${error ? ' ring-2 ring-red-500 ring-offset-2' : ''}`}>
                <MDXEditor
                    ref={editorRef}
                    markdown={value}
                    onChange={handleEditorChange}
                    plugins={plugins}
                    placeholder={placeholder}
                    contentEditableClassName="max-w-none min-h-[320px] px-3 py-2 text-sm leading-relaxed outline-none"
                    className="mdx-editor-root"
                />
            </div>

            {error && <p className="text-sm text-red-500">{error}</p>}

            <MediaLibraryModal open={mediaOpen} onOpenChange={setMediaOpen} onSelect={insertFromLibrary} />
        </div>
    );
}
