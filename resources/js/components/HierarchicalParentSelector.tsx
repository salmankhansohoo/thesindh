import React from 'react';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'; // Import Shadcn UI Select components

export type HierarchicalItem = {
    id: number;
    label: string;
    parent_id: number | null;
    order?: number; // Optional for sorting within levels
    // Ensure any other properties used by buildTree or getDescendants are included
};

type DropdownOption = {
    value: string;
    label: string; // Will store the raw label
    level: number; // For potential styling, though not directly used by <option>
};

type HierarchicalParentSelectorProps = {
    allItems: HierarchicalItem[];
    value: string | number | null; // The current selected parent_id (null for initial, "" for "No Parent" selected)
    onChange: (value: string) => void; // Called with "" for "No Parent", or item ID string
    currentItemId?: number | null; // ID of the item being edited, to prevent self-parenting
    triggerClassName?: string; // Specific class for the trigger
    contentClassName?: string; // Specific class for the content
    placeholder?: string; // Placeholder for the trigger when no value is selected
    noParentLabel?: string; // Label for the "No Parent" option in the dropdown list
};

const NO_PARENT_SENTINEL = '%%NO_PARENT_VALUE%%'; // Unique value for the "No Parent" <SelectItem>

// Helper to get all descendant IDs of a given item
const getDescendantIds = (itemId: number, items: HierarchicalItem[]): number[] => {
    const descendants: number[] = [];
    const queue: number[] = [itemId];
    const visited: Set<number> = new Set();

    while (queue.length > 0) {
        const currentParentId = queue.shift()!;
        if (visited.has(currentParentId) && currentParentId !== itemId) continue;
        visited.add(currentParentId);

        const children = items.filter(i => i.parent_id === currentParentId);
        for (const child of children) {
            if (child.id !== itemId) {
                descendants.push(child.id);
                if (!visited.has(child.id)) {
                    queue.push(child.id);
                }
            }
        }
    }
    return descendants;
};

// Helper to build a tree structure from a flat list of items
const buildTree = (
    items: HierarchicalItem[],
    parentId: number | null = null,
    level = 0
): Array<HierarchicalItem & { level: number; children: Array<HierarchicalItem & { level: number; children: any[] }> }> => {
    return items
        .filter(item => item.parent_id === parentId)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.label || '').localeCompare(b.label || ''))
        .map(item => ({
            ...item,
            level,
            children: buildTree(items, item.id, level + 1),
        }));
};

// Helper to flatten the tree structure into options for the select dropdown
const flattenTreeToOptions = (
    nodes: Array<HierarchicalItem & { level: number; children: any[] }>
): DropdownOption[] => {
    let options: DropdownOption[] = [];
    for (const node of nodes) {
        options.push({
            value: node.id.toString(),
            label: node.label, // Store the raw label
            level: node.level,
        });
        if (node.children && node.children.length > 0) {
            options = options.concat(flattenTreeToOptions(node.children));
        }
    }
    return options;
};

const HierarchicalParentSelector: React.FC<HierarchicalParentSelectorProps> = ({
    allItems,
    value, // Parent's value: null (initial), "" (No Parent selected), "id" (item selected)
    onChange,
    currentItemId,
    triggerClassName = "w-full", // Default width for the trigger
    contentClassName,
    placeholder = "Select parent", // Default placeholder for the trigger
    noParentLabel = "No Parent" // Default label for the "No Parent" option
}) => {
    const selectableItems = currentItemId
        ? allItems.filter(i => i.id !== currentItemId && !getDescendantIds(currentItemId, allItems).includes(i.id))
        : allItems;

    const tree = buildTree(selectableItems);
    const options = flattenTreeToOptions(tree);

    let internalSelectValue: string | undefined;
    if (value === null) { // Initial state, nothing selected by user yet
        internalSelectValue = undefined;
    } else if (value === '') { // "No Parent" is explicitly selected
        internalSelectValue = NO_PARENT_SENTINEL;
    } else { // An actual item ID is selected
        internalSelectValue = String(value);
    }

    const handleValueChange = (selectedValueFromSelect: string) => {
        if (selectedValueFromSelect === NO_PARENT_SENTINEL) {
            onChange(""); // Notify parent that "No Parent" was chosen
        } else {
            onChange(selectedValueFromSelect); // Notify parent of the actual item ID
        }
    };

    return (
        <Select
            value={internalSelectValue}
            onValueChange={handleValueChange}
        >
            <SelectTrigger className={triggerClassName}>
                <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent className={contentClassName}>
                {/* This item represents the "No Parent" or placeholder option */}
                <SelectItem value={NO_PARENT_SENTINEL}>
                    {noParentLabel}
                </SelectItem>
                {options.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                        <span style={{ paddingLeft: `${option.level * 18}px` }}> {/* Adjust padding as needed */}
                            {option.level > 0 && <span className="mr-1">↳</span>} {/* Add arrow for child items */}
                            {option.label}
                        </span>
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
};

export default HierarchicalParentSelector;
