import React from 'react';
import { Plus, FileText, Ellipsis, RotateCcw, RotateCw, Trash2 } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { allLucideIconMap } from '@/lib/allLucideIcons';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Loader2 } from 'lucide-react';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';

interface ContentType {
  id: number | string;
  name: string;
  kind: 'collection' | 'single';
  icon?: string;
}

interface SidebarProps {
  contentTypes: any;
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
}: SidebarProps) {
  const [search, setSearch] = React.useState('');
  
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    if (onSearchChange) onSearchChange(e.target.value);
  };

  const handleSelect = (ct: ContentType) => {
    onSelect(ct);
  };
  
  // Handle both array and paginated object formats with null checks
  const contentTypesArray = Array.isArray(contentTypes) 
    ? contentTypes 
    : (contentTypes?.data || []);
  
  const filteredTypes = contentTypesArray.filter((ct: any) =>
    ct.name.toLowerCase().includes(search.toLowerCase())
  );
  const collectionTypes = filteredTypes.filter((ct: any) => ct.kind === 'collection');
  const singleTypes = filteredTypes.filter((ct: any) => ct.kind === 'single');

  const SidebarContent = () => (
    <div className="flex flex-col h-full gap-2 p-3 sm:p-4 overflow-y-auto">
      <div className="flex flex-col gap-2">
        {mode !== 'config' && onSave && (
          <div className="flex w-full items-center gap-2">
            <Button
              onClick={onSave}
              disabled={!unsaved || saving}
              className="flex-1"
              size="sm"
            >
              {saving ? (
                <>
                  <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                  <span className="hidden sm:inline">Saving...</span>
                  <span className="sm:hidden">Save</span>
                </>
              ) : (
                <>
                  <span className="hidden sm:inline">Save Changes</span>
                  <span className="sm:hidden">Save</span>
                </>
              )}
            </Button>
            
            {(onUndo || onRedo || onDiscard) && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="px-2">
                    <Ellipsis className="h-3 w-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  {onUndo && (
                    <div 
                      className={`flex items-center justify-between px-2 py-1.5 text-sm cursor-pointer rounded-sm transition-colors ${
                        canUndo 
                          ? 'hover:bg-accent hover:text-accent-foreground' 
                          : 'text-muted-foreground cursor-not-allowed'
                      }`}
                      onClick={canUndo ? onUndo : undefined}
                    >
                      <div className="flex items-center">
                        <RotateCcw className="h-4 w-4 mr-2" />
                        Undo
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-6 px-2 text-xs font-mono"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (canUndo) onUndo();
                        }}
                        disabled={!canUndo}
                      >
                        Ctrl+Z
                      </Button>
                    </div>
                  )}
                  {onRedo && (
                    <div 
                      className={`flex items-center justify-between px-2 py-1.5 text-sm cursor-pointer rounded-sm transition-colors ${
                        canRedo 
                          ? 'hover:bg-accent hover:text-accent-foreground' 
                          : 'text-muted-foreground cursor-not-allowed'
                      }`}
                      onClick={canRedo ? onRedo : undefined}
                    >
                      <div className="flex items-center">
                        <RotateCw className="h-4 w-4 mr-2" />
                        Redo
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-6 px-2 text-xs font-mono"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (canRedo) onRedo();
                        }}
                        disabled={!canRedo}
                      >
                        Ctrl+Shift+Z
                      </Button>
                    </div>
                  )}
                  {(onUndo || onRedo) && onDiscard && (
                    <DropdownMenuSeparator />
                  )}
                  {onDiscard && (
                    <DropdownMenuItem onClick={onDiscard} className="text-red-600">
                      <Trash2 className="h-4 w-4 mr-2" />
                      Discard Changes
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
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
          {/* Plus button removed */}
        </div>
        <ul>
          {collectionTypes.length === 0 && (
            <li className="text-muted-foreground text-xs px-2 py-1">No collection types</li>
          )}
          {collectionTypes.map((ct: ContentType) => (
            <li key={ct.id} className="mb-1">
              <button
                type="button"
                onClick={() => handleSelect(ct)}
                className={`flex items-center gap-2 px-2 sm:px-3 py-2 rounded-lg w-full text-left transition-colors font-medium text-sm
                  ${selectedType && selectedType.id === ct.id ? 'bg-primary/10 text-primary shadow' : 'hover:bg-muted/60'}`}
              >
                {ct.icon && allLucideIconMap[ct.icon] ? (
                  React.createElement(allLucideIconMap[ct.icon], { className: 'h-4 w-4 text-primary flex-shrink-0' })
                ) : (
                  <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                )}
                <span className="truncate">{ct.name}</span>
              </button>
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
          {/* Plus button removed */}
        </div>
        <ul>
          {singleTypes.length === 0 && (
            <li className="text-muted-foreground text-xs px-2 py-1">No single types</li>
          )}
          {singleTypes.map((ct: ContentType) => (
            <li key={ct.id} className="mb-1">
              <button
                type="button"
                onClick={() => handleSelect(ct)}
                className={`flex items-center gap-2 px-2 sm:px-3 py-2 rounded-lg w-full text-left transition-colors font-medium text-sm
                  ${selectedType && selectedType.id === ct.id ? 'bg-primary/10 text-primary shadow' : 'hover:bg-muted/60'}`}
              >
                {ct.icon && allLucideIconMap[ct.icon] ? (
                  React.createElement(allLucideIconMap[ct.icon], { className: 'h-4 w-4 text-primary flex-shrink-0' })
                ) : (
                  <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                )}
                <span className="truncate">{ct.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );

  return (
    <div className={cn('flex flex-col h-full gap-2 p-3 sm:p-4 overflow-y-auto', className)}>
      <SidebarContent />
    </div>
  );
} 