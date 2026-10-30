"use client";

import * as React from "react";
import { Check, ChevronsUpDown, Smile, X } from "lucide-react";
import iconNames from "virtual:lucide-icon-names";
import DynamicLucideIcon from "@/components/DynamicLucideIcon";
import { kebabToPascal } from "@/lib/lucideIconUtils";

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

const INITIAL_ICON_LIMIT = 120;
// Cap rendered results so broad searches stay smooth; typing more narrows them.
const MAX_RESULTS = 240;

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
  const deferredSearchTerm = React.useDeferredValue(searchTerm);

  const matchingIconNames = React.useMemo(() => {
    const query = deferredSearchTerm.trim().toLowerCase().replace(/\s+/g, "-");
    if (!query) {
      return iconNames;
    }

    const compactQuery = query.replace(/-/g, "");
    return iconNames.filter((name) => name.includes(query) || name.replace(/-/g, "").includes(compactQuery));
  }, [deferredSearchTerm]);

  const visibleIconNames = matchingIconNames.slice(0, deferredSearchTerm.trim() ? MAX_RESULTS : INITIAL_ICON_LIMIT);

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
            {value ? (
              <DynamicLucideIcon name={value} fallback={Smile} className="h-4 w-4" />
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
      <PopoverContent
        className={cn("w-[min(32rem,calc(100vw-2rem))] min-w-[var(--radix-popover-trigger-width)] p-0", popoverClassName)}
        align="start"
      >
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
                  {matchingIconNames.length} of {iconNames.length} icons found
                  {matchingIconNames.length > MAX_RESULTS && ` — showing first ${MAX_RESULTS}, keep typing to narrow`}
                </span>
              ) : (
                <span>
                  Showing {INITIAL_ICON_LIMIT} of {iconNames.length} icons — search to find more
                </span>
              )}
            </div>
            <ScrollArea className="h-[min(24rem,55vh)] w-full min-w-0">
              {visibleIconNames.length === 0 && (
                <CommandEmpty>No icons found.</CommandEmpty>
              )}
              <div className="grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-1.5 p-2">
                {visibleIconNames.map((name) => {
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
                      <span className="mb-1 flex h-6 w-6 items-center justify-center">
                        <DynamicLucideIcon name={name} className="h-6 w-6" />
                      </span>
                      <span className="text-xs truncate w-full text-center">{pascalName}</span>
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
