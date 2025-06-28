import type { SearchableSelectItem } from '@/components/ui/searchable-select';

/**
 * Represents a basic item structure required for hierarchical processing.
 * Ensure your data items are mapped to this structure before using the utility functions.
 * 'label' is used for display in the dropdown.
 * 'order' is used for sorting.
 */
export interface HierarchicalSelectableItem {
    id: number;
    label: string; // The property to be displayed in the select options
    parent_id: number | null;
    order?: number;
    [key: string]: any; // Allow other properties
}

/**
 * Represents a node in the hierarchical tree, extending the base item with level and children.
 */
export interface HierarchicalTreeNode<T extends HierarchicalSelectableItem> extends HierarchicalSelectableItem {
    level: number;
    children: HierarchicalTreeNode<T>[];
}

/**
 * Builds a tree structure from a flat list of items.
 * @param items - Array of items conforming to HierarchicalSelectableItem.
 * @param parentId - The ID of the parent to build the subtree for (null for root).
 * @param level - The current depth level in the tree.
 * @returns An array of tree nodes.
 */
export const buildTreeForSelect = <T extends HierarchicalSelectableItem>(
    items: T[],
    parentId: number | null = null,
    level = 0
): HierarchicalTreeNode<T>[] => {
    return items
        .filter(item => item.parent_id === parentId)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.label || '').localeCompare(b.label || ''))
        .map(item => ({
            ...item,
            level,
            children: buildTreeForSelect(items, item.id, level + 1),
        }));
};

/**
 * Flattens a tree structure into an array of SearchableSelectItem,
 * prefixing labels with '↳ ' for indentation.
 * @param nodes - Array of tree nodes.
 * @param noParentLabel - Label for the "no parent" or root option.
 * @returns An array of SearchableSelectItem suitable for the SearchableSelect component.
 */
export const flattenTreeToSearchableOptions = <T extends HierarchicalSelectableItem>(
    nodes: HierarchicalTreeNode<T>[],
    noParentLabel: string = "No Parent"
): SearchableSelectItem[] => {
    const tempOptions: SearchableSelectItem[] = [];

    function flatten(nodesToFlatten: HierarchicalTreeNode<T>[]) {
        for (const node of nodesToFlatten) {
            tempOptions.push({
                value: node.id.toString(),
                label: `${node.level > 0 ? '↳ '.repeat(node.level) : ''}${node.label}`,
            });
            if (node.children && node.children.length > 0) {
                flatten(node.children);
            }
        }
    }
    flatten(nodes);
    return [{ value: "", label: noParentLabel }, ...tempOptions];
};
