"use client"

import * as React from "react"
import { Check, ChevronsUpDown } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

export type SearchableSelectItem = {
  value: string
  label: string
  data?: any // Optional field to store original item data
}

interface SearchableSelectProps {
  options: SearchableSelectItem[]
  value?: string // The current selected value
  onValueChange: (value: string, item?: SearchableSelectItem) => void
  placeholder?: string
  searchPlaceholder?: string
  emptyStateMessage?: string
  triggerClassName?: string
  contentClassName?: string
  disabled?: boolean
}

export function SearchableSelect({
  options,
  value,
  onValueChange,
  placeholder = "Select an option...",
  searchPlaceholder = "Search options...",
  emptyStateMessage = "No option found.",
  triggerClassName,
  contentClassName,
  disabled = false,
}: SearchableSelectProps) {
  const [open, setOpen] = React.useState(false)
  const selectedOption = options.find(option => option.value === value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "w-full justify-between items-center text-left font-normal", // Ensure items-center, text-left, and reset font-weight if needed
            selectedOption ? "text-foreground" : "text-muted-foreground", 
            triggerClassName
          )}
          disabled={disabled}
        >
          <span className="flex-1 truncate min-w-0"> {/* Allow span to take space, truncate, and work with flex */}
            {selectedOption?.label ?? placeholder}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className={cn(
          "w-full p-0", // PopoverContent fills its wrapper, remove default padding
          contentClassName
        )}
        align="start"
        style={{
          // Ensure the PopoverContent itself also respects the trigger width,
          // this acts as a boundary for the `w-full` Command component inside.
          // This is particularly important if the popper wrapper becomes wider than the trigger.
          width: 'var(--radix-popover-trigger-width)',
        }}
      >
        <Command style={{ width: 'var(--radix-popover-trigger-width)' }}>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>{emptyStateMessage}</CommandEmpty>
            <CommandGroup className="p-0">
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  value={option.label}
                  onSelect={() => {
                    onValueChange(option.value === value ? "" : option.value, option)
                    setOpen(false)
                  }}
                  className="w-full px-1"
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4 shrink-0",
                      value === option.value ? "opacity-100" : "opacity-0"
                    )}
                  />
                  <span className="flex-1 truncate">{option.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
