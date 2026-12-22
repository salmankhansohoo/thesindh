import { InputRule, mergeAttributes, Node, type Editor } from '@tiptap/core';
import Link from '@tiptap/extension-link';
import { NodeSelection } from '@tiptap/pm/state';
import type { EditorServices } from './types';

/*
 * Footnotes, citations and links to entries are stored as small markers. The server turns them into
 * numbered notes, a bibliography and current addresses when readers open the article
 * (App\Services\Content\ArticleRenderer). In the editor, CSS counters number the notes.
 */

interface ServiceOptions {
    services: EditorServices;
}

const attribute = (name: string, fallback: string | null = '') => ({
    default: fallback,
    parseHTML: (element: HTMLElement) => element.getAttribute(name) ?? fallback,
});

/** Shows a marker as a button that opens its dialog. */
function markerView(className: string, describe: (attrs: Record<string, string>) => { text: string; title: string }, open: (editor: Editor, pos: number) => void) {
    return ({ node, editor, getPos }: { node: { attrs: Record<string, string>; type: unknown }; editor: Editor; getPos: () => number | undefined }) => {
        const dom = document.createElement('button');
        dom.type = 'button';
        dom.className = className;
        dom.contentEditable = 'false';
        const show = (attrs: Record<string, string>) => {
            const { text, title } = describe(attrs);
            dom.textContent = text;
            dom.title = title;
            dom.setAttribute('aria-label', title);
        };
        show(node.attrs);
        dom.addEventListener('click', () => {
            const pos = getPos();
            if (pos !== undefined && editor.isEditable) open(editor, pos);
        });

        return {
            dom,
            update: (next: { attrs: Record<string, string>; type: unknown }) => {
                if (next.type !== node.type) return false;
                show(next.attrs);
                return true;
            },
            ignoreMutation: () => true,
        };
    };
}

/** Enter opens the selected marker, so notes and citations never need a mouse. */
function openSelected(name: string, open: (editor: Editor, pos: number) => void) {
    return ({ editor }: { editor: Editor }) => {
        const { selection } = editor.state;
        if (!(selection instanceof NodeSelection) || selection.node.type.name !== name) return false;
        open(editor, selection.from);
        return true;
    };
}

function editFootnote(services: EditorServices) {
    return async (editor: Editor, pos: number) => {
        const note = await services.editNote(editor.state.doc.nodeAt(pos)?.attrs.note ?? '');
        if (note === null || editor.state.doc.nodeAt(pos)?.type.name !== 'footnote') return;
        const chain = editor.chain().focus().setNodeSelection(pos);
        if (note) chain.updateAttributes('footnote', { note }).run();
        else chain.deleteSelection().run();
    };
}

export async function insertFootnote(editor: Editor, services: EditorServices): Promise<void> {
    const note = await services.editNote();
    if (note) editor.chain().focus().insertContent({ type: 'footnote', attrs: { note } }).run();
}

export const Footnote = Node.create<ServiceOptions>({
    name: 'footnote',
    group: 'inline',
    inline: true,
    atom: true,
    addAttributes: () => ({ note: { ...attribute('data-note'), renderHTML: ({ note }) => ({ 'data-note': note }) } }),
    parseHTML: () => [{ tag: 'a[data-type="footnote"]', priority: 100 }],
    renderHTML: ({ HTMLAttributes }) => ['a', mergeAttributes(HTMLAttributes, { 'data-type': 'footnote' })],
    addNodeView() {
        const { services } = this.options;
        return markerView('editor-footnote', ({ note }) => ({ text: '', title: `${services.t('admin.editor.insert.footnote', 'Footnote')}: ${note}` }), editFootnote(services)) as never;
    },
    addKeyboardShortcuts() {
        const { services } = this.options;
        return {
            Enter: openSelected('footnote', editFootnote(services)),
            'Mod-Alt-f': ({ editor }) => {
                void insertFootnote(editor, services);
                return true;
            },
        };
    },
    /** Typing [^text] followed by ] makes a footnote, as in Markdown. */
    addInputRules() {
        return [
            new InputRule({
                find: /\[\^([^\][]+)\]$/,
                handler: ({ range, match, chain }) => {
                    chain().insertContentAt(range, { type: this.name, attrs: { note: match[1].trim() } }).run();
                },
            }),
        ];
    },
});

function editCitation(services: EditorServices) {
    return async (editor: Editor, pos: number) => {
        const attrs = editor.state.doc.nodeAt(pos)?.attrs;
        const choice = await services.pickSource({ sourceId: Number(attrs?.sourceId), locator: attrs?.locator ?? '' });
        if (!choice || editor.state.doc.nodeAt(pos)?.type.name !== 'citation') return;
        editor.chain().focus().setNodeSelection(pos).updateAttributes('citation', { ...choice }).run();
    };
}

export async function insertCitation(editor: Editor, services: EditorServices): Promise<void> {
    const choice = await services.pickSource();
    if (choice) editor.chain().focus().insertContent({ type: 'citation', attrs: { ...choice } }).run();
}

export const Citation = Node.create<ServiceOptions>({
    name: 'citation',
    group: 'inline',
    inline: true,
    atom: true,
    addAttributes: () => ({
        sourceId: { ...attribute('data-source-id', null), renderHTML: ({ sourceId }) => ({ 'data-source-id': sourceId }) },
        locator: { ...attribute('data-locator'), renderHTML: ({ locator }) => (locator ? { 'data-locator': locator } : {}) },
        label: { default: '', parseHTML: (element) => element.textContent ?? '', rendered: false },
    }),
    parseHTML: () => [{ tag: 'a[data-type="citation"]', priority: 100 }],
    renderHTML: ({ node, HTMLAttributes }) => ['a', mergeAttributes(HTMLAttributes, { 'data-type': 'citation' }), node.attrs.label],
    addNodeView() {
        const { services } = this.options;
        return markerView(
            'editor-citation',
            ({ label, locator }) => ({ text: `(${label}${locator ? `, ${locator}` : ''})`, title: `${services.t('admin.editor.insert.citation', 'Citation')}: ${label}` }),
            editCitation(services),
        ) as never;
    },
    addKeyboardShortcuts() {
        return { Enter: openSelected('citation', editCitation(this.options.services)) };
    },
});

/** Links remember which entry they point to, so they keep working when its address changes. */
export const ArticleLink = Link.extend({
    inclusive: () => false, // words typed after a link are not part of it
    addAttributes() {
        return {
            ...this.parent?.(),
            entryType: { ...attribute('data-entry-type', null), renderHTML: ({ entryType }) => (entryType ? { 'data-entry-type': entryType } : {}) },
            entryId: { ...attribute('data-entry-id', null), renderHTML: ({ entryId }) => (entryId ? { 'data-entry-id': entryId } : {}) },
        };
    },
});

/** Links the selected words (or the link the cursor is in) to an entry; with neither, adds its title. */
export async function linkToEntry(editor: Editor, services: EditorServices): Promise<void> {
    const entry = await services.pickEntry();
    if (!entry) return;
    const attrs = { href: entry.url, entryType: entry.type, entryId: String(entry.id) };
    const chain = editor.chain().focus().extendMarkRange('link');
    if (editor.state.selection.empty && !editor.isActive('link')) chain.insertContent({ type: 'text', text: entry.title, marks: [{ type: 'link', attrs }] }).run();
    else chain.setMark('link', attrs).run();
}
