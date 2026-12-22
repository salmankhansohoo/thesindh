import { Extension, mergeAttributes, Node, type Editor } from '@tiptap/core';
import { NodeSelection, Plugin, TextSelection } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

export const CALLOUT_VARIANTS = ['note', 'warning'] as const;

/** A boxed note or warning. */
export const Callout = Node.create({
    name: 'callout',
    group: 'block',
    content: 'block+',
    defining: true,
    addAttributes() {
        return {
            variant: {
                default: 'note',
                parseHTML: (element) => element.getAttribute('data-variant') ?? 'note',
                renderHTML: ({ variant }) => ({ 'data-variant': variant }),
            },
        };
    },
    parseHTML: () => [{ tag: 'aside[data-type="callout"]' }],
    renderHTML: ({ HTMLAttributes }) => ['aside', mergeAttributes(HTMLAttributes, { 'data-type': 'callout' }), 0],
});

/** A sentence from the article, set large. */
export const PullQuote = Node.create({
    name: 'pullQuote',
    group: 'block',
    content: 'paragraph+',
    defining: true,
    parseHTML: () => [{ tag: 'aside[data-type="pullquote"]' }],
    renderHTML: ({ HTMLAttributes }) => ['aside', mergeAttributes(HTMLAttributes, { 'data-type': 'pullquote' }), 0],
});

/** Position of the outermost block the cursor is in. */
export function currentBlockPos(editor: Editor): number | null {
    const { selection } = editor.state;
    if (selection instanceof NodeSelection && selection.$from.depth === 0) return selection.from;

    return selection.$from.depth > 0 ? selection.$from.before(1) : null;
}

/** Swap an outermost block with the one above (-1) or below (1). */
export function moveBlock(editor: Editor, pos: number, direction: -1 | 1): boolean {
    const { state, view } = editor;
    const node = state.doc.nodeAt(pos);
    const index = state.doc.resolve(pos).index(0);
    const target = index + direction;
    if (!node || target < 0 || target >= state.doc.childCount) return false;

    const neighbour = state.doc.child(target);
    const insertAt = direction === -1 ? pos - neighbour.nodeSize : pos + neighbour.nodeSize;
    const offset = state.selection.from - pos;
    const tr = state.tr.delete(pos, pos + node.nodeSize).insert(insertAt, node);
    const cursor = Math.min(insertAt + Math.max(offset, 0), tr.doc.content.size);
    tr.setSelection(node.isAtom ? NodeSelection.create(tr.doc, insertAt) : TextSelection.near(tr.doc.resolve(cursor)));
    view.dispatch(tr.scrollIntoView());

    return true;
}

/** Alt+Up and Alt+Down move the current block, so reordering never needs a mouse. */
export const MoveBlocks = Extension.create({
    name: 'moveBlocks',
    addKeyboardShortcuts() {
        const move = (direction: -1 | 1) => () => {
            const pos = currentBlockPos(this.editor);
            return pos !== null && moveBlock(this.editor, pos, direction);
        };
        return { 'Alt-ArrowUp': move(-1), 'Alt-ArrowDown': move(1) };
    },
});

/**
 * Each outermost block takes its direction from its own first words, and everything inside follows.
 * (With dir="auto" on every element, browsers skip the inner ones when working out a list's or
 * quotation's direction, so Sindhi bullets end up on the left.)
 */
export const BlockDirection = Extension.create({
    name: 'blockDirection',
    addProseMirrorPlugins() {
        return [
            new Plugin({
                props: {
                    decorations: ({ doc }) => {
                        const blocks: Decoration[] = [];
                        doc.forEach((node, pos) => blocks.push(Decoration.node(pos, pos + node.nodeSize, { dir: 'auto' })));
                        return DecorationSet.create(doc, blocks);
                    },
                },
            }),
        ];
    },
});

/** The editor's HTML as it is stored: directions on the outermost blocks, no empty last line. */
export function articleHtml(editor: Editor): string {
    if (editor.isEmpty) return '';

    const template = document.createElement('template');
    template.innerHTML = editor.getHTML();
    const blocks = template.content;
    while (blocks.lastElementChild?.tagName === 'P' && !blocks.lastElementChild.hasChildNodes()) blocks.lastElementChild.remove();
    Array.from(blocks.children).forEach((block) => block.setAttribute('dir', 'auto'));

    return template.innerHTML;
}
