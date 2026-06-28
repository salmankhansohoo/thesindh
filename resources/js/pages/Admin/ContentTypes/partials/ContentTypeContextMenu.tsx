import React from 'react';
import { createPortal } from 'react-dom';
import { Copy, Edit, Settings, Trash2, Download } from 'lucide-react';
import { cn } from '@/lib/utils';

const MENU_WIDTH = 192;
const MENU_ITEM_HEIGHT = 36;
const MENU_PADDING = 8;

interface ContentType {
  id: number | string;
  name: string;
  kind: 'collection' | 'single';
  api_id?: string;
  icon?: string;
  is_system?: boolean;
}

interface ContextMenuState {
  x: number;
  y: number;
  contentType: ContentType;
}

interface Props {
  menu: ContextMenuState | null;
  onClose: () => void;
  onEdit: (ct: ContentType) => void;
  onDuplicate: (ct: ContentType) => void;
  onConfigure: (ct: ContentType) => void;
  onExport?: (ct: ContentType) => void;
  onDelete: (ct: ContentType) => void;
  mode?: 'default' | 'config';
}

export function useContentTypeContextMenu() {
  const [menu, setMenu] = React.useState<ContextMenuState | null>(null);

  const openMenu = React.useCallback((e: React.MouseEvent, contentType: ContentType) => {
    e.preventDefault();
    e.stopPropagation();
    setMenu({ x: e.clientX, y: e.clientY, contentType });
  }, []);

  const closeMenu = React.useCallback(() => setMenu(null), []);

  return { menu, openMenu, closeMenu };
}

function getMenuPosition(x: number, y: number, itemCount: number) {
  const menuHeight = itemCount * MENU_ITEM_HEIGHT + MENU_PADDING;
  const maxLeft = window.innerWidth - MENU_WIDTH - 8;
  const maxTop = window.innerHeight - menuHeight - 8;

  return {
    left: Math.max(8, Math.min(x, maxLeft)),
    top: Math.max(8, Math.min(y, maxTop)),
  };
}

export default function ContentTypeContextMenu({
  menu,
  onClose,
  onEdit,
  onDuplicate,
  onConfigure,
  onExport,
  onDelete,
  mode = 'default',
}: Props) {
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!menu || !mounted) return null;

  const itemClass =
    'flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none hover:bg-accent hover:text-accent-foreground cursor-pointer whitespace-nowrap';

  const handleMenuAction = (
    e: React.MouseEvent,
    action: () => void,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    onClose();
    window.requestAnimationFrame(() => action());
  };

  const itemCount = mode === 'config'
    ? 1
    : 4 + (menu.contentType.is_system ? 0 : 2);

  const position = getMenuPosition(menu.x, menu.y, itemCount);

  return createPortal(
    <>
      <div className="fixed inset-0 z-[100]" onClick={onClose} onContextMenu={(e) => { e.preventDefault(); onClose(); }} />
      <div
        className="fixed z-[101] min-w-[12rem] overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-md animate-in fade-in-0 zoom-in-95"
        style={{ top: position.top, left: position.left }}
        role="menu"
      >
        {mode !== 'config' && (
          <>
            <button
              type="button"
              className={itemClass}
              role="menuitem"
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => handleMenuAction(e, () => onEdit(menu.contentType))}
            >
              <Edit className="h-4 w-4" />
              Edit
            </button>
            <button
              type="button"
              className={itemClass}
              role="menuitem"
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => handleMenuAction(e, () => onDuplicate(menu.contentType))}
            >
              <Copy className="h-4 w-4" />
              Duplicate
            </button>
            <button
              type="button"
              className={itemClass}
              role="menuitem"
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => handleMenuAction(e, () => onConfigure(menu.contentType))}
            >
              <Settings className="h-4 w-4" />
              Configure the view
            </button>
            <button
              type="button"
              className={itemClass}
              role="menuitem"
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => handleMenuAction(e, () => onExport?.(menu.contentType))}
            >
              <Download className="h-4 w-4" />
              Export JSON
            </button>
            {!menu.contentType.is_system && (
              <>
                <div className="my-1 h-px bg-border" />
                <button
                  type="button"
                  className={cn(itemClass, 'text-destructive hover:text-destructive')}
                  role="menuitem"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={(e) => handleMenuAction(e, () => onDelete(menu.contentType))}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </button>
              </>
            )}
          </>
        )}
        {mode === 'config' && (
          <button
            type="button"
            className={itemClass}
            role="menuitem"
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => handleMenuAction(e, () => onEdit(menu.contentType))}
          >
            <Edit className="h-4 w-4" />
            Select
          </button>
        )}
      </div>
    </>,
    document.body,
  );
}
