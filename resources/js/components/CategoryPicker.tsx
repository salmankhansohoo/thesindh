"use client"

import * as React from "react"
import { MultiSelect, type MultiSelectItem } from "@/components/ui/multi-select"
import { buildTreeForSelect, flattenTreeToSearchableOptions, type HierarchicalSelectableItem } from "@/lib/hierarchicalSelectUtils"

interface Category {
  id: number;
  name: string;
  parent_id: number | null;
  [key: string]: any;
}

interface CategoryPickerProps {
  categories: Category[];
  selectedIds: number[];
  onChange: (ids: number[]) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function CategoryPicker({
  categories,
  selectedIds,
  onChange,
  placeholder = "Select categories...",
  disabled = false,
}: CategoryPickerProps) {
  const options: MultiSelectItem[] = React.useMemo(() => {
    const items: HierarchicalSelectableItem[] = categories.map(cat => ({
      id: cat.id,
      label: cat.name,
      parent_id: cat.parent_id,
    }));

    const tree = buildTreeForSelect(items);
    // We don't want the "No Parent" option from flattenTreeToSearchableOptions for a multi-select picker
    // so we'll filter it out or use our own flattening.
    const treeOptions = flattenTreeToSearchableOptions(tree, "");
    return treeOptions
      .filter(opt => opt.value !== "")
      .map(opt => ({
        value: opt.value,
        label: opt.label,
      }));
  }, [categories]);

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
