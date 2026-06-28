"use client"

import * as React from "react"
import { MultiSelect, type MultiSelectItem } from "@/components/ui/multi-select"

interface Tag {
  id: number;
  name: string;
}

interface TagPickerProps {
  tags: Tag[];
  selectedIds: number[];
  onChange: (ids: number[]) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function TagPicker({
  tags,
  selectedIds,
  onChange,
  placeholder = "Select tags...",
  disabled = false,
}: TagPickerProps) {
  const options: MultiSelectItem[] = React.useMemo(() => {
    return tags.map(tag => ({
      value: tag.id.toString(),
      label: tag.name,
    }));
  }, [tags]);

  const selectedValues = selectedIds.map(id => id.toString());

  const handleChange = (values: string[]) => {
    onChange(values.map(v => parseInt(v)));
  };

  return (
    <MultiSelect
      options={options}
      selected={selectedValues}
      onChange={handleChange}
      placeholder={placeholder}
      disabled={disabled}
    />
  );
}
