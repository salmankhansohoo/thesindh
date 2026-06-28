import React from 'react';
import { Plus, FileText, Ellipsis, RotateCcw, RotateCw, Trash2, Upload } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import DynamicLucideIcon from '@/components/DynamicLucideIcon';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import ContentTypeContextMenu, { useContentTypeContextMenu } from './ContentTypeContextMenu';


interface ContentType {
  id: number | string;
  name: string;
  kind: 'collection' | 'single';
  api_id?: string;
  icon?: string;
  is_system?: boolean;
}

interface SidebarProps {
  contentTypes: ContentType[];
  selectedType: ContentType | null;
  onSelect: (ct: ContentType) => void;
  onCreate: (kind: 'collection' | 'single') => void;
  className?: string;
  onSave?: () => void;
  unsaved?: boolean;
  onSearchChange?: (value: string) => void;
  saving?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onDiscard?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  mode?: 'default' | 'config';
  onEdit?: (ct: ContentType) => void;
  onDuplicate?: (ct: ContentType) => void;
  onConfigure?: (ct: ContentType) => void;
  onExport?: (ct: ContentType) => void;
  onDelete?: (ct: ContentType) => void;
  onImport?: () => void;
}

export default function ContentTypeSidebar({
  contentTypes,
  selectedType,
  onSelect,
  onCreate,
  className = '',
  onSave,
  unsaved,
  onSearchChange,
  saving,
  onUndo,
  onRedo,
  onDiscard,
  canUndo,
  canRedo,
  mode = 'default',
  onEdit,
  onDuplicate,
  onConfigure,
  onDelete,
  onExport,
  onImport,
}: SidebarProps) {
  const [search, setSearch] = React.useState('');
  const { menu, openMenu, closeMenu } = useContentTypeContextMenu();

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    if (onSearchChange) onSearchChange(e.target.value);
  };

  const handleSelect = (ct: ContentType) => {
    onSelect(ct);
  };

  const filteredTypes = contentTypes.filter((ct: any) =>
    ct.name.toLowerCase().includes(search.toLowerCase())
  );
  const collectionTypes = filteredTypes.filter((ct) => ct.kind === 'collection');
  const singleTypes = filteredTypes.filter((ct) => ct.kind === 'single');

  const renderTypeButton = (ct: ContentType) => (
    <button
      type="button"
      onClick={() => handleSelect(ct)}
      onContextMenu={(e) => openMenu(e, ct)}
      className={`flex items-center gap-2 px-2 sm:px-3 py-2 rounded-lg w-full text-left transition-colors font-medium text-sm
        ${selectedType && selectedType.id === ct.id ? 'bg-primary/10 text-primary shadow' : 'hover:bg-muted/60'}`}
    >
      {ct.icon ? (
        <DynamicLucideIcon name={ct.icon} fallback={FileText} className="h-4 w-4 text-primary flex-shrink-0" />
      ) : (
        <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
      )}
      <span className="truncate">{ct.name}</span>
    </button>
  );

  const SidebarContent = () => (
    <div className="flex flex-col h-full gap-2 sticky top-0 z-10 bg-white dark:bg-neutral-900 overflow-y-auto">
      <div className="flex flex-col gap-2">
        {mode !== 'config' && (
          <div className="flex w-full items-center gap-2">
            <Button
              variant={unsaved ? "default" : "outline"}
              className={cn(
                "flex-1 flex items-center justify-center transition-all duration-300",
                unsaved && !saving && "shadow-[0_0_15px_rgba(var(--primary),0.3)] ring-1 ring-primary/50 bg-primary hover:bg-primary/90"
              )}
              onClick={onSave}
              disabled={!unsaved || saving}
            >
              {saving ? (
                <>
                  <Loader2 className="animate-spin h-4 w-4 mr-2" />
                  <span className="hidden sm:inline">Saving...</span>
                  <span className="sm:hidden">Save</span>
                </>
              ) : (
                <>
                  {unsaved && <div className="absolute top-0 right-0 h-2 w-2 rounded-full bg-red-500 -mt-1 -mr-1 animate-pulse" />}
                  <span className="hidden sm:inline">Save</span>
                  <span className="sm:hidden">Save</span>
                </>
              )}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="px-2 py-2" aria-label="More actions">
                  <Ellipsis className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div onClick={onUndo} className={`flex items-center justify-between px-2 py-1.5 text-sm cursor-pointer rounded-sm transition-colors ${!unsaved || !canUndo ? 'opacity-50 cursor-not-allowed' : 'hover:bg-accent'}`}>
                  <div className="flex items-center gap-2">
                    <RotateCcw className="h-4 w-4" />
                    <span>Undo</span>
                  </div>
                  <Button variant="ghost" size="sm" className="h-6 px-2 text-xs font-mono bg-muted/50 hover:bg-muted">
                    Ctrl+Z
                  </Button>
                </div>
                <div onClick={onRedo} className={`flex items-center justify-between px-2 py-1.5 text-sm cursor-pointer rounded-sm transition-colors ${!unsaved || !canRedo ? 'opacity-50 cursor-not-allowed' : 'hover:bg-accent'}`}>
                  <div className="flex items-center gap-2">
                    <RotateCw className="h-4 w-4" />
                    <span>Redo</span>
                  </div>
                  <Button variant="ghost" size="sm" className="h-6 px-2 text-xs font-mono bg-muted/50 hover:bg-muted">
                    Ctrl+Y
                  </Button>
                </div>
                <DropdownMenuSeparator />
                <div
                  onClick={onImport}
                  className="flex items-center gap-2 px-2 py-1.5 text-sm cursor-pointer rounded-sm transition-colors hover:bg-accent"
                >
                  <Upload className="h-4 w-4" />
                  <span>Import JSON</span>
                </div>
                <div onClick={onDiscard} className={`flex items-center justify-between px-2 py-1.5 text-sm cursor-pointer rounded-sm transition-colors text-red-600 ${!unsaved ? 'opacity-50 cursor-not-allowed' : 'hover:bg-accent'}`}>
                  <div className="flex items-center gap-2">
                    <Trash2 className="h-4 w-4" />
                    <span>Discard All Changes</span>
                  </div>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>
      {/* Search Field */}
      <div className="mb-4 sm:mb-6">
        <input
          type="text"
          className="w-full px-3 py-2 rounded border border-muted-foreground/20 bg-muted/10 focus:outline-none focus:ring-2 focus:ring-primary text-sm"
          placeholder="Search..."
          value={search}
          onChange={handleSearchChange}
        />
      </div>
      {/* CMS Dynamic Blocks Section */}
      <div className="mb-6 sm:mb-8">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">CMS Dynamic Blocks</h2>
          {mode !== 'config' && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button type="button" className="p-1 rounded hover:bg-primary/10 transition-colors" onClick={() => onCreate('collection')}>
                    <Plus className="h-4 w-4 text-primary" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>Add Collection Type</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
        <ul>
          {collectionTypes.length === 0 && (
            <li className="text-muted-foreground text-xs px-2 py-1">No collection types</li>
          )}
          {collectionTypes.map((ct) => (
            <li key={ct.id} className="mb-1">
              {renderTypeButton(ct)}
            </li>
          ))}
        </ul>
      </div>
      {/* Divider */}
      <div className="border-t border-muted-foreground/10 my-3 sm:my-4" />
      {/* Single Pages Section */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Single Pages</h2>
          {mode !== 'config' && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button type="button" className="p-1 rounded hover:bg-primary/10 transition-colors" onClick={() => onCreate('single')}>
                    <Plus className="h-4 w-4 text-primary" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>Add Single Type</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
        <ul>
          {singleTypes.length === 0 && (
            <li className="text-muted-foreground text-xs px-2 py-1">No single types</li>
          )}
          {singleTypes.map((ct) => (
            <li key={ct.id} className="mb-1">
              {renderTypeButton(ct)}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );

  return (
    <div className={cn('flex flex-col h-full gap-2 p-3 sm:p-4 overflow-y-auto', className)}>
      <SidebarContent />
      <ContentTypeContextMenu
        menu={menu}
        onClose={closeMenu}
        onEdit={(ct) => onEdit?.(ct)}
        onDuplicate={(ct) => onDuplicate?.(ct)}
        onConfigure={(ct) => onConfigure?.(ct)}
        onExport={(ct) => onExport?.(ct)}
        onDelete={(ct) => onDelete?.(ct)}
        mode={mode}
      />
    </div>
  );
} 