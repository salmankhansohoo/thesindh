"use client";

import * as React from "react";
import { Check, ChevronsUpDown, Smile, X } from "lucide-react";
import { DynamicIcon, iconNames } from "lucide-react/dynamic";
import { kebabToPascal, resolveLucideIconName } from "@/lib/lucideIconUtils";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";

const INITIAL_ICON_LIMIT = 96;

export interface IconPickerProps {
  value?: string | null;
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

  const resolvedValue = React.useMemo(() => resolveLucideIconName(value), [value]);

  const filteredIconNames = React.useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) {
      return iconNames.slice(0, INITIAL_ICON_LIMIT);
    }

    return iconNames.filter((name) => {
      const pascal = kebabToPascal(name).toLowerCase();
      return name.includes(query) || pascal.includes(query);
    });
  }, [searchTerm]);

  const handleSelect = (iconKebab: string) => {
    onChange(kebabToPascal(iconKebab));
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
            {resolvedValue ? (
              <DynamicIcon name={resolvedValue} fallback={Smile} className="h-4 w-4" />
            ) : (
              <Smile className="h-4 w-4 opacity-50" />
            )}
            <span className="truncate">
              {value || placeholder}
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
            <div className="px-3 py-2 text-xs text-muted-foreground border-b">
              {searchTerm ? (
                <span>
                  {filteredIconNames.length} of {iconNames.length} icons found
                </span>
              ) : (
                <span>
                  Showing {INITIAL_ICON_LIMIT} of {iconNames.length} icons — search to find more
                </span>
              )}
            </div>
            <ScrollArea className="h-64 w-full min-w-0">
              {filteredIconNames.length === 0 && (
                <CommandEmpty>No icons found.</CommandEmpty>
              )}
              <div className="grid grid-cols-6 gap-2 p-2">
                {filteredIconNames.map((name) => {
                  const pascalName = kebabToPascal(name);
                  const isSelected = value === pascalName || value === name;

                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => handleSelect(name)}
                      className={cn(
                        "flex flex-col items-center justify-center rounded-md border border-transparent p-2 hover:bg-accent focus:outline-none focus:ring-2 focus:ring-primary relative transition-colors",
                        isSelected && "bg-primary text-primary-foreground border-primary"
                      )}
                      title={pascalName}
                    >
                      <DynamicIcon name={name} fallback={Smile} className="h-6 w-6 mb-1" />
                      <span className="text-xs truncate w-14">{pascalName}</span>
                      {isSelected && <Check className="h-4 w-4 text-primary absolute top-1 right-1" />}
                    </button>
                  );
                })}
              </div>
            </ScrollArea>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
