"use client";

import * as React from "react";
import { Check, ChevronsUpDown, Smile, X } from "lucide-react";
import { allLucideIcons, allLucideIconMap } from "@/lib/allLucideIcons";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";

export interface IconPickerProps {
  value?: string | null; // Name of the selected Lucide icon
  onChange: (iconName: string | null) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  popoverClassName?: string;
  allowClear?: boolean;
}

export function IconPicker({
  value,
  onChange,
  placeholder = "Select an icon...",
  disabled = false,
  className,
  popoverClassName,
  allowClear = false,
}: IconPickerProps) {
  const [open, setOpen] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState("");

  // Filter icons based on search term
  const filteredIcons = React.useMemo(() => {
    if (!searchTerm) return allLucideIcons;
    return allLucideIcons.filter(icon =>
      icon.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchTerm]);

  // Find the selected icon component
  const SelectedIconComponent = React.useMemo(() => {
    if (!value) return null;
    
    // Try to find the icon by exact name match
    const iconEntry = allLucideIcons.find(icon => icon.name === value);
    if (iconEntry) return iconEntry.IconComponent;
    
    // If not found, try to find by case-insensitive match
    const iconEntryCaseInsensitive = allLucideIcons.find(icon => 
      icon.name.toLowerCase() === value.toLowerCase()
    );
    if (iconEntryCaseInsensitive) return iconEntryCaseInsensitive.IconComponent;
    
    // If still not found, try to find by partial match
    const iconEntryPartial = allLucideIcons.find(icon => 
      icon.name.toLowerCase().includes(value.toLowerCase()) ||
      value.toLowerCase().includes(icon.name.toLowerCase())
    );
    if (iconEntryPartial) return iconEntryPartial.IconComponent;
    
    console.warn(`Icon "${value}" not found in available icons`);
    return null;
  }, [value]);

  const DefaultIconComponent = Smile; // Fallback icon

  const handleSelect = (iconName: string) => {
    onChange(iconName);
    setOpen(false);
    setSearchTerm("");
  };

  const handleClear = React.useCallback((e: React.MouseEvent<HTMLButtonElement | SVGElement>) => {
    e.stopPropagation();
    onChange(null);
    setSearchTerm("");
  }, [onChange]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn("w-full justify-between text-sm pl-3", className, !value && "text-muted-foreground")}
          disabled={disabled}
        >
          <div className="flex items-center gap-2">
            {SelectedIconComponent ? (
              <SelectedIconComponent className="h-4 w-4" />
            ) : (
              <DefaultIconComponent className="h-4 w-4 opacity-50" />
            )}
            <span className="truncate">
              {value || placeholder}
              {value && !SelectedIconComponent && (
                <span className="text-xs text-red-500 ml-1">(not found)</span>
              )}
            </span>
          </div>
          <div className="flex items-center">
             {allowClear && value && !disabled && (
              <X
                className="mr-2 h-4 w-4 text-muted-foreground hover:text-foreground"
                onClick={handleClear}
              />
            )}
            <ChevronsUpDown className="ml-auto h-4 w-4 shrink-0 opacity-50" />
          </div>
        </Button>
      </PopoverTrigger>
      <PopoverContent className={cn("w-full min-w-0 p-0", popoverClassName)} align="start" style={{ width: 'var(--radix-popover-trigger-width)' }}>
        <Command shouldFilter={false} style={{ width: '100%' }}>
          <CommandInput
            placeholder="Search icons..."
            value={searchTerm}
            onValueChange={setSearchTerm}
            className="h-9"
          />
          <CommandList>
            {/* Search count display */}
            <div className="px-3 py-2 text-xs text-muted-foreground border-b">
              {searchTerm ? (
                <span>
                  {filteredIcons.length} of {allLucideIcons.length} icons found
                </span>
              ) : (
                <span>
                  {allLucideIcons.length} icons available
                </span>
              )}
            </div>
            <ScrollArea className="h-64 w-full min-w-0">
              {filteredIcons.length === 0 && (
                <CommandEmpty>No icons found.</CommandEmpty>
              )}
              {/* Grid view for icons */}
              <div className="grid grid-cols-6 gap-2 p-2">
                {filteredIcons.map(({ name, IconComponent }) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => handleSelect(name)}
                    className={cn(
                      "flex flex-col items-center justify-center rounded-md border border-transparent p-2 hover:bg-accent focus:outline-none focus:ring-2 focus:ring-primary relative transition-colors",
                      value === name && "bg-primary text-primary-foreground border-primary"
                    )}
                    title={name}
                  >
                    <IconComponent className="h-6 w-6 mb-1" />
                    <span className="text-xs truncate w-14">{name}</span>
                    {value === name && <Check className="h-4 w-4 text-primary absolute top-1 right-1" />}
                  </button>
                ))}
              </div>
            </ScrollArea>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
