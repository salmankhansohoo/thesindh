import * as React from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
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

export interface SimpleSelectOption {
  label: string;
  value: string;
}

export interface SimpleSelectProps {
  value?: string | null;
  onChange: (value: string | null) => void;
  options: SimpleSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  popoverClassName?: string;
  allowClear?: boolean;
}

export function SimpleSelect({
  value,
  onChange,
  options,
  placeholder = "Select...",
  disabled = false,
  className,
  popoverClassName,
  allowClear = false,
}: SimpleSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState("");

  const selectedOption = value ? options.find(opt => opt.value === value) : null;

  const filteredOptions = React.useMemo(() => {
    if (!searchTerm) return options;
    return options.filter(opt =>
      opt.label.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchTerm, options]);

  const handleSelect = (val: string) => {
    onChange(val);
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
          <span className="truncate">{selectedOption?.label || placeholder}</span>
          <div className="flex items-center">
            {allowClear && value && !disabled && (
              <X
                className="mr-2 h-4 w-4 text-muted-foreground hover:text-foreground cursor-pointer"
                onClick={handleClear}
              />
            )}
            <ChevronsUpDown className="ml-auto h-4 w-4 shrink-0 opacity-50" />
          </div>
        </Button>
      </PopoverTrigger>
      <PopoverContent className={cn("w-full min-w-0 p-0", popoverClassName)} align="start" style={{ width: 'var(--radix-popover-trigger-width)' }}>
        <Command style={{ width: '100%' }} shouldFilter={false}>
          <CommandInput
            placeholder="Search..."
            value={searchTerm}
            onValueChange={setSearchTerm}
            className="h-9"
          />
          <CommandList>
            {filteredOptions.length === 0 && (
              <CommandEmpty>No options found.</CommandEmpty>
            )}
            <CommandGroup>
              {filteredOptions.map(opt => (
                <CommandItem
                  key={opt.value}
                  value={opt.value}
                  onSelect={() => handleSelect(opt.value)}
                  className="w-full flex items-center justify-between gap-2 cursor-pointer px-3"
                >
                  <span className="truncate flex-1 text-left min-w-0">{opt.label}</span>
                  {value === opt.value && <Check className="h-4 w-4 text-primary ml-2 shrink-0" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export default SimpleSelect;