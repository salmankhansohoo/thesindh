import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { useEditorState, type Editor } from '@tiptap/react';
import { Bold, ChevronDown, Italic, Link2, List, ListOrdered, Plus, Quote, Redo2, Strikethrough, Table, Underline, Undo2, type LucideIcon } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { InsertItem } from './insert-items';
import { linkToEntry } from './research-nodes';
import type { EditorServices, Translate } from './types';

interface Props {
    editor: Editor;
    items: InsertItem[];
    services: EditorServices;
    t: Translate;
}

function ToolButton({ icon: Icon, label, shortcut, active, disabled, onClick }: { icon: LucideIcon; label: string; shortcut?: string; active?: boolean; disabled?: boolean; onClick: () => void }) {
    return (
        <Button
            type="button"
            size="icon"
            variant="ghost"
            className={cn('size-8', active && 'bg-accent text-accent-foreground')}
            aria-label={label}
            aria-pressed={active}
            title={shortcut ? `${label} (${shortcut})` : label}
            disabled={disabled}
            onMouseDown={(event) => event.preventDefault()} // keep the text selection
            onClick={onClick}
        >
            <Icon className="size-4" aria-hidden />
        </Button>
    );
}

/** Adds https:// to a bare address; leaves site paths, anchors, mail and phone links alone. */
function normaliseUrl(value: string): string {
    const url = value.trim();
    return /^(https?:|mailto:|tel:|\/|#)/i.test(url) ? url : `https://${url}`;
}

function LinkControl({ editor, active, services, t }: { editor: Editor; active: boolean; services: EditorServices; t: Translate }) {
    const [open, setOpen] = useState(false);
    const [url, setUrl] = useState('');

    const toggle = (next: boolean) => {
        if (next) setUrl(editor.getAttributes('link').href ?? '');
        setOpen(next);
    };
    const save = (event: FormEvent) => {
        event.preventDefault();
        event.stopPropagation(); // the editor sits inside the entry's own form
        if (url === (editor.getAttributes('link').href ?? '')) return setOpen(false); // unchanged: a link to an entry stays one
        const chain = editor.chain().focus().extendMarkRange('link');
        if (!url.trim()) chain.unsetLink().run();
        else if (editor.state.selection.empty && !active) chain.insertContent({ type: 'text', text: url.trim(), marks: [{ type: 'link', attrs: { href: normaliseUrl(url) } }] }).run();
        else chain.setMark('link', { href: normaliseUrl(url), entryType: null, entryId: null }).run();
        setOpen(false);
    };

    return (
        <Popover open={open} onOpenChange={toggle}>
            <PopoverTrigger asChild>
                <Button type="button" size="icon" variant="ghost" className={cn('size-8', active && 'bg-accent text-accent-foreground')} aria-label={t('admin.editor.link', 'Link')} aria-pressed={active} title={t('admin.editor.link', 'Link')}>
                    <Link2 className="size-4" aria-hidden />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80" align="start">
                <form onSubmit={save} className="grid gap-2">
                    <Label htmlFor="editor-link">{t('admin.editor.link_address', 'Address')}</Label>
                    <Input id="editor-link" value={url} dir="ltr" autoFocus placeholder="https://" onChange={(event) => setUrl(event.target.value)} />
                    <Button type="button" size="sm" variant="outline" className="justify-self-start" onClick={() => { setOpen(false); void linkToEntry(editor, services); }}>
                        {t('admin.editor.insert.entry', 'Link to an entry')}
                    </Button>
                    <div className="flex justify-end gap-2">
                        {active && (
                            <Button type="button" size="sm" variant="ghost" onClick={() => { editor.chain().focus().extendMarkRange('link').unsetLink().run(); setOpen(false); }}>
                                {t('admin.editor.link_remove', 'Remove link')}
                            </Button>
                        )}
                        <Button type="submit" size="sm">{t('admin.editor.link_save', 'Save link')}</Button>
                    </div>
                </form>
            </PopoverContent>
        </Popover>
    );
}

function TableControl({ editor, t }: { editor: Editor; t: Translate }) {
    const actions: [string, string, () => void][] = [
        ['row_before', 'Add row above', () => editor.chain().focus().addRowBefore().run()],
        ['row_after', 'Add row below', () => editor.chain().focus().addRowAfter().run()],
        ['column_before', 'Add column before', () => editor.chain().focus().addColumnBefore().run()],
        ['column_after', 'Add column after', () => editor.chain().focus().addColumnAfter().run()],
        ['merge', 'Merge or split cells', () => editor.chain().focus().mergeOrSplit().run()],
        ['header', 'Header row on or off', () => editor.chain().focus().toggleHeaderRow().run()],
        ['delete_row', 'Delete row', () => editor.chain().focus().deleteRow().run()],
        ['delete_column', 'Delete column', () => editor.chain().focus().deleteColumn().run()],
        ['delete_table', 'Delete table', () => editor.chain().focus().deleteTable().run()],
    ];

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button type="button" size="sm" variant="outline" className="h-8">
                    <Table className="size-4" aria-hidden /> {t('admin.editor.table.menu', 'Table')} <ChevronDown className="size-3" aria-hidden />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
                {actions.map(([key, label, run]) => (
                    <div key={key}>
                        {key === 'delete_row' && <DropdownMenuSeparator />}
                        <DropdownMenuItem onSelect={run}>{t(`admin.editor.table.${key}`, label)}</DropdownMenuItem>
                    </div>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export function EditorToolbar({ editor, items, services, t }: Props) {
    const state = useEditorState({
        editor,
        selector: ({ editor: e }) => ({
            block: e.isActive('heading', { level: 2 }) ? 2 : e.isActive('heading', { level: 3 }) ? 3 : e.isActive('heading', { level: 4 }) ? 4 : 0,
            bold: e.isActive('bold'),
            italic: e.isActive('italic'),
            underline: e.isActive('underline'),
            strike: e.isActive('strike'),
            link: e.isActive('link'),
            bullets: e.isActive('bulletList'),
            numbers: e.isActive('orderedList'),
            quote: e.isActive('blockquote'),
            table: e.isActive('table'),
            canUndo: e.can().undo(),
            canRedo: e.can().redo(),
        }),
    });
    const styles: [number, string][] = [
        [0, t('admin.editor.paragraph', 'Text')],
        [2, t('admin.editor.insert.heading2', 'Heading')],
        [3, t('admin.editor.insert.heading3', 'Subheading')],
        [4, t('admin.editor.insert.heading4', 'Small heading')],
    ];

    return (
        <div role="toolbar" aria-label={t('admin.editor.toolbar', 'Formatting')} className="sticky top-0 z-20 flex flex-wrap items-center gap-0.5 rounded-t-md border-b bg-background p-1">
            <ToolButton icon={Undo2} label={t('admin.editor.undo', 'Undo')} shortcut="⌘Z" disabled={!state.canUndo} onClick={() => editor.chain().focus().undo().run()} />
            <ToolButton icon={Redo2} label={t('admin.editor.redo', 'Redo')} shortcut="⌘⇧Z" disabled={!state.canRedo} onClick={() => editor.chain().focus().redo().run()} />
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button type="button" size="sm" variant="ghost" className="h-8 min-w-28 justify-between" aria-label={t('admin.editor.style', 'Text style')}>
                        {styles.find(([level]) => level === state.block)?.[1]} <ChevronDown className="size-3" aria-hidden />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                    {styles.map(([level, label]) => (
                        <DropdownMenuItem
                            key={level}
                            onSelect={() => (level ? editor.chain().focus().setHeading({ level: level as 2 | 3 | 4 }).run() : editor.chain().focus().setParagraph().run())}
                        >
                            {label}
                        </DropdownMenuItem>
                    ))}
                </DropdownMenuContent>
            </DropdownMenu>
            <ToolButton icon={Bold} label={t('admin.editor.bold', 'Bold')} shortcut="⌘B" active={state.bold} onClick={() => editor.chain().focus().toggleBold().run()} />
            <ToolButton icon={Italic} label={t('admin.editor.italic', 'Italic')} shortcut="⌘I" active={state.italic} onClick={() => editor.chain().focus().toggleItalic().run()} />
            <ToolButton icon={Underline} label={t('admin.editor.underline', 'Underline')} shortcut="⌘U" active={state.underline} onClick={() => editor.chain().focus().toggleUnderline().run()} />
            <ToolButton icon={Strikethrough} label={t('admin.editor.strike', 'Strikethrough')} active={state.strike} onClick={() => editor.chain().focus().toggleStrike().run()} />
            <LinkControl editor={editor} active={state.link} services={services} t={t} />
            <ToolButton icon={List} label={t('admin.editor.insert.bullets', 'Bulleted list')} active={state.bullets} onClick={() => editor.chain().focus().toggleBulletList().run()} />
            <ToolButton icon={ListOrdered} label={t('admin.editor.insert.numbers', 'Numbered list')} active={state.numbers} onClick={() => editor.chain().focus().toggleOrderedList().run()} />
            <ToolButton icon={Quote} label={t('admin.editor.insert.quote', 'Quotation')} active={state.quote} onClick={() => editor.chain().focus().toggleBlockquote().run()} />
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button type="button" size="sm" variant="outline" className="h-8">
                        <Plus className="size-4" aria-hidden /> {t('admin.editor.insert_menu', 'Insert')}
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="max-h-80 overflow-y-auto">
                    {items.map((item) => (
                        <DropdownMenuItem key={item.key} onSelect={() => item.run(editor)}>
                            <item.icon aria-hidden /> {item.title}
                        </DropdownMenuItem>
                    ))}
                </DropdownMenuContent>
            </DropdownMenu>
            {state.table && <TableControl editor={editor} t={t} />}
        </div>
    );
}
