import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { NodeSelection } from '@tiptap/pm/state';
import type { Editor } from '@tiptap/react';
import { ArrowDown, ArrowUp, Copy, GripVertical, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { moveBlock } from './text-nodes';
import type { Translate } from './types';

interface Props {
    editor: Editor;
    /** The positioned element around the editor; the handle sits in its start margin. */
    container: RefObject<HTMLDivElement | null>;
    t: Translate;
}

/** A grip beside the block under the pointer: drag it to move the block, or click it for actions. */
export function BlockHandle({ editor, container, t }: Props) {
    const [block, setBlock] = useState<{ pos: number; top: number } | null>(null);
    const [open, setOpen] = useState(false);
    const openRef = useRef(false);
    openRef.current = open;

    useEffect(() => {
        const box = container.current;
        if (!box) return;

        const onMove = (event: MouseEvent) => {
            if (openRef.current) return;
            const root = editor.view.dom;
            // The outermost block whose height covers the pointer, so the margin counts too.
            const element = Array.from(root.children).find((child) => {
                const rect = child.getBoundingClientRect();
                return event.clientY >= rect.top && event.clientY <= rect.bottom;
            });
            if (!element) return;
            const pos = editor.state.doc.resolve(editor.view.posAtDOM(element, 0));
            const start = pos.depth > 0 ? pos.before(1) : pos.pos;
            setBlock({ pos: start, top: element.getBoundingClientRect().top - box.getBoundingClientRect().top });
        };
        const onLeave = () => !openRef.current && setBlock(null);

        box.addEventListener('mousemove', onMove);
        box.addEventListener('mouseleave', onLeave);
        return () => {
            box.removeEventListener('mousemove', onMove);
            box.removeEventListener('mouseleave', onLeave);
        };
    }, [editor, container]);

    const node = block && editor.state.doc.nodeAt(block.pos);
    if (!block || !node) return null;

    const run = (action: () => void) => () => {
        action();
        setBlock(null);
    };

    return (
        <DropdownMenu open={open} onOpenChange={setOpen}>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    draggable
                    aria-label={t('admin.editor.block_actions', 'Move or change this block')}
                    className="absolute start-1 z-10 cursor-grab rounded p-0.5 text-muted-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                    style={{ top: block.top + 2 }}
                    onDragStart={(event) => {
                        const { view } = editor;
                        const selection = NodeSelection.create(view.state.doc, block.pos);
                        view.dispatch(view.state.tr.setSelection(selection));
                        const slice = selection.content();
                        event.dataTransfer.effectAllowed = 'move';
                        event.dataTransfer.setData('text/html', view.serializeForClipboard(slice).dom.innerHTML);
                        view.dragging = { slice, move: true };
                    }}
                >
                    <GripVertical className="size-4" aria-hidden />
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
                <DropdownMenuItem onSelect={run(() => moveBlock(editor, block.pos, -1))}>
                    <ArrowUp aria-hidden /> {t('admin.editor.move_up', 'Move up')} <kbd className="ms-auto text-xs opacity-60">Alt ↑</kbd>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={run(() => moveBlock(editor, block.pos, 1))}>
                    <ArrowDown aria-hidden /> {t('admin.editor.move_down', 'Move down')} <kbd className="ms-auto text-xs opacity-60">Alt ↓</kbd>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={run(() => editor.commands.insertContentAt(block.pos + node.nodeSize, node.toJSON()))}>
                    <Copy aria-hidden /> {t('admin.editor.duplicate', 'Duplicate')}
                </DropdownMenuItem>
                <DropdownMenuItem variant="destructive" onSelect={run(() => editor.commands.deleteRange({ from: block.pos, to: block.pos + node.nodeSize }))}>
                    <Trash2 aria-hidden /> {t('admin.editor.remove', 'Remove')}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
