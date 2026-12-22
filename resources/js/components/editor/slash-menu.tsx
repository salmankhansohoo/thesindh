import { cn } from '@/lib/utils';
import { Extension, type Editor } from '@tiptap/core';
import { Suggestion, type SuggestionKeyDownProps, type SuggestionProps } from '@tiptap/suggestion';
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { createPortal } from 'react-dom';
import { filterItems, type InsertItem } from './insert-items';
import type { Translate } from './types';

export interface SlashState {
    items: InsertItem[];
    rect: DOMRect | null;
    choose: (item: InsertItem) => void;
}

interface SlashOptions {
    getItems: () => InsertItem[];
    onChange: (state: SlashState | null) => void;
    onKeyDown: (event: KeyboardEvent) => boolean;
}

/** Typing "/" opens the insert menu at the cursor. */
export const SlashCommand = Extension.create<SlashOptions>({
    name: 'slashCommand',

    addProseMirrorPlugins() {
        const { getItems, onChange, onKeyDown } = this.options;
        const show = (props: SuggestionProps<InsertItem, InsertItem>) =>
            onChange(props.items.length ? { items: props.items, rect: props.clientRect?.() ?? null, choose: props.command } : null);

        return [
            Suggestion<InsertItem, InsertItem>({
                editor: this.editor,
                char: '/',
                allow: ({ editor }) => !editor.isActive('codeBlock'),
                items: ({ query }) => filterItems(getItems(), query),
                command: ({ editor, range, props }) => {
                    editor.chain().focus().deleteRange(range).run();
                    props.run(editor as Editor as never);
                },
                render: () => ({
                    onStart: show,
                    onUpdate: show,
                    onKeyDown: ({ event }: SuggestionKeyDownProps) => onKeyDown(event),
                    onExit: () => onChange(null),
                }),
            }),
        ];
    },
});

export interface SlashMenuHandle {
    onKeyDown: (event: KeyboardEvent) => boolean;
}

const HEIGHT = 320;

export function SlashMenu({ state, ref, t }: { state: SlashState | null; ref: Ref<SlashMenuHandle>; t: Translate }) {
    const [active, setActive] = useState(0);
    const listRef = useRef<HTMLDivElement>(null);
    const items = state?.items ?? [];

    useEffect(() => setActive(0), [state?.items]);
    useEffect(() => {
        listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
    }, [active]);

    useImperativeHandle(ref, () => ({
        onKeyDown: (event) => {
            if (!state) return false;
            if (event.key === 'ArrowDown') setActive((active + 1) % items.length);
            else if (event.key === 'ArrowUp') setActive((active - 1 + items.length) % items.length);
            else if (event.key === 'Enter' || event.key === 'Tab') state.choose(items[active] ?? items[0]);
            else return false;
            return true;
        },
    }));

    if (!state?.rect) return null;

    const { rect } = state;
    const above = rect.bottom + HEIGHT > window.innerHeight && rect.top > HEIGHT;
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - 296));

    return createPortal(
        <div
            ref={listRef}
            role="listbox"
            aria-label={t('admin.editor.insert_menu', 'Insert')}
            className="fixed z-50 w-72 overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-lg"
            style={{ left, maxHeight: HEIGHT, ...(above ? { bottom: window.innerHeight - rect.top + 6 } : { top: rect.bottom + 6 }) }}
        >
            {items.map((item, index) => (
                <button
                    key={item.key}
                    type="button"
                    role="option"
                    aria-selected={index === active}
                    onMouseEnter={() => setActive(index)}
                    onMouseDown={(event) => {
                        event.preventDefault();
                        state.choose(item);
                    }}
                    className={cn('flex w-full items-center gap-3 rounded-sm px-2 py-1.5 text-start text-sm', index === active && 'bg-accent text-accent-foreground')}
                >
                    <item.icon className="size-4 shrink-0" aria-hidden />
                    <span className="min-w-0">
                        <span className="block font-medium">{item.title}</span>
                        <span className="block truncate text-xs text-muted-foreground">{item.hint}</span>
                    </span>
                </button>
            ))}
        </div>,
        document.body,
    );
}
