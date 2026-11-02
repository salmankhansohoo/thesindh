import React, { useState, useEffect, useRef } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible';
import { Toggle } from '@/components/ui/toggle';
import { router } from '@inertiajs/react';
import MenuItemComponent from './MenuItem';
import { useConfirmDialog } from '@/components/confirm-dialog';
import { useTranslation } from '@/contexts/LanguageContext';

// Using a more comprehensive MenuItem type, assuming MenuItemComponent.tsx has the superset.
// This should align keyof MenuItem between the two files.
interface RelatedItem {
    id: number;
    slug: string;
    title?: string; // For Page/Post
    name?: string;  // For Category
    [key: string]: any;
}

type MenuItem = {
    id: number;
    label: string;
    slug?: string;
    url: string;
    order: number;
    target?: string;
    is_external?: boolean;
    item_id?: string | null; // ID of the related Page, Post, Category
    item_type?: string | null; // Type: 'page', 'post', 'category', 'custom'
    parent_id?: number | null;
    children?: MenuItem[];
    custom_classes?: string | null;
    custom_html_id?: string | null;
    // Fields for related items (e.g., from eager loading in Laravel)
    page_item?: RelatedItem | null;
    content_item?: RelatedItem | null;
    category_item?: RelatedItem | null;
};

type Menu = {
    id: number;
    name: string;
    slug: string;
    type: string;
    default: boolean;
    position?: string;
    items: MenuItem[];
};

const positions = [
    { value: 'header', label: 'Header' },
    { value: 'footer', label: 'Footer' },
];

// Helper function to get all descendant IDs of an item
const getAllDescendantIds = (itemId: number, items: Omit<MenuItem, 'children'>[]): number[] => {
    const descendants: number[] = [];
    const queue: number[] = [itemId];
    const visited: Set<number> = new Set();

    while (queue.length > 0) {
        const currentParentId = queue.shift()!;
        // If already visited and it's not the initial item, skip to avoid issues with re-parenting checks
        if (visited.has(currentParentId) && currentParentId !== itemId) continue;
        visited.add(currentParentId);

        const children = items.filter(i => i.parent_id === currentParentId);
        for (const child of children) {
            // Ensure we don't add the original item ID to its own descendants list if it's somehow a child of itself (should not happen)
            if (child.id !== itemId) {
                descendants.push(child.id);
                // Add to queue only if not visited to prevent infinite loops with circular dependencies (though ideally, data is hierarchical)
                if (!visited.has(child.id)) {
                    queue.push(child.id);
                }
            }
        }
    }
    return descendants;
};

// New DropIndicatorComponent
interface DropIndicatorProps {
    level: number;
    onDrop: () => void;
    onDragOverLogic: () => void;
    className?: string;
}

const DropIndicatorComponent: React.FC<DropIndicatorProps> = ({ level, onDrop, onDragOverLogic, className }) => {
    return (
        <li
            className={`h-9 flex items-center justify-center text-xs text-indigo-700 bg-indigo-100/30 rounded \
                        border-2 border-dashed border-indigo-500 \
                        my-1 transition-all duration-150 ease-in-out ${className || ''}`}
            style={{
                marginLeft: level > 0 ? `${level * 20}px` : '0', // Indentation based on level
                // Ensure it doesn't shrink unnecessarily if inside a flex container
                flexShrink: 0,
            }}
            onDragOver={e => {
                e.preventDefault();
                e.stopPropagation();
                onDragOverLogic();
            }}
            onDragLeave={e => {
                // Basic clear if mouse leaves the component.
                // More sophisticated logic might be needed if flickering occurs.
                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    // Consider if dragOverIndex should be cleared here by parent
                }
            }}
            onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onDrop();
            }}
        >
            {/* Optional: Text like "Drop here" */}
        </li>
    );
};


export default function MenuStructure({ selectedMenu }: { selectedMenu: Menu | null }) {
    const { t } = useTranslation();
    const { confirm: confirmDialog } = useConfirmDialog();
    const [menuName, setMenuName] = useState(selectedMenu?.name || '');
    const [isDefault, setIsDefault] = useState(selectedMenu?.default || false);
    const [position, setPosition] = useState(selectedMenu?.position || 'header');
    const [openItemId, setOpenItemId] = useState<number | null>(null);
    const [editStates, setEditStates] = useState<Record<number, Partial<MenuItem>>>({});
    const [savingItemId, setSavingItemId] = useState<number | null>(null);
    const [deletingItemId, setDeletingItemId] = useState<number | null>(null);
    const [draggedItemId, setDraggedItemId] = useState<number | null>(null);
    const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
    const [reparentTargetId, setReparentTargetId] = useState<number | null>(null);
    const [isDirty, setIsDirty] = useState(false);
    const [originalItemsSnapshotForDirtyCheck, setOriginalItemsSnapshotForDirtyCheck] = useState<string | null>(null);
    const prevMenuIdRef = useRef<number | null | undefined>(selectedMenu?.id);

    const getComparableSnapshot = (items: MenuItem[] | Omit<MenuItem, 'children'>[], currentEditStates?: Record<number, Partial<MenuItem>>): string | null => {
        if (!items || items.length === 0) return JSON.stringify([]);

        const itemsToSnapshot = items.map(originalItemInLoop => {
            const baseItem = items.find(i => i.id === originalItemInLoop.id) || originalItemInLoop;
            const editedItemFields = currentEditStates?.[baseItem.id] || {};

            return {
                id: baseItem.id,
                label: editedItemFields.label !== undefined ? editedItemFields.label : baseItem.label,
                slug: editedItemFields.slug !== undefined ? editedItemFields.slug : baseItem.slug,
                url: editedItemFields.url !== undefined ? editedItemFields.url : baseItem.url,
                order: editedItemFields.order !== undefined ? editedItemFields.order : baseItem.order ?? 0,
                target: editedItemFields.target !== undefined ? editedItemFields.target : baseItem.target,
                is_external: editedItemFields.is_external !== undefined ? editedItemFields.is_external : baseItem.is_external,
                item_id: editedItemFields.item_id !== undefined ? editedItemFields.item_id : baseItem.item_id,
                item_type: editedItemFields.item_type !== undefined ? editedItemFields.item_type : baseItem.item_type,
                parent_id: editedItemFields.parent_id !== undefined ? editedItemFields.parent_id : (baseItem.parent_id === undefined ? null : baseItem.parent_id),
                custom_classes: editedItemFields.custom_classes !== undefined ? editedItemFields.custom_classes : baseItem.custom_classes, // New field
                custom_html_id: editedItemFields.custom_html_id !== undefined ? editedItemFields.custom_html_id : baseItem.custom_html_id, // New field
            };
        });

        return JSON.stringify(itemsToSnapshot.sort((a, b) => a.id - b.id));
    };

    const isSpecificItemDirty = (itemId: number): boolean => {
        if (!selectedMenu) return false;
        const originalItem = selectedMenu.items.find(i => i.id === itemId);
        const currentEditState = editStates[itemId];

        if (!originalItem) return false;
        if (!currentEditState) return false;

        for (const key in currentEditState) {
            if (Object.prototype.hasOwnProperty.call(currentEditState, key)) {
                const k = key as keyof MenuItem;
                const originalValue = Object.prototype.hasOwnProperty.call(originalItem, k) ? originalItem[k] : undefined;
                const editedValue = currentEditState[k]; // Changed let to const

                const normalizedOriginalValue = originalValue === undefined ? null : originalValue;
                let normalizedEditedValue = editedValue === undefined ? null : editedValue;

                // If the field is parent_id and the edited value is an empty string, treat it as null for comparison.
                if (k === 'parent_id' && editedValue === '') {
                    normalizedEditedValue = null;
                }

                if (k === 'parent_id') {
                    if (normalizedOriginalValue === null && normalizedEditedValue === null) continue;
                }

                if (normalizedOriginalValue !== normalizedEditedValue) {
                    return true;
                }
            }
        }
        return false;
    };

    useEffect(() => {
        const currentMenuId = selectedMenu?.id;
        const previousMenuId = prevMenuIdRef.current;

        setMenuName(selectedMenu?.name || '');
        setIsDefault(selectedMenu?.default || false);
        setPosition(selectedMenu?.position || 'header');

        if (currentMenuId !== previousMenuId) {
            console.log("MenuStructure: Menu ID changed, resetting openItemId.");
            setOpenItemId(null);
        }

        const newEditStatesFromProps: Record<number, Partial<MenuItem>> = {}; // Explicitly typed
        if (selectedMenu?.items) {
            selectedMenu.items.forEach(item => {
                newEditStatesFromProps[item.id] = { ...item };
            });
        }
        setEditStates(newEditStatesFromProps);

        if (selectedMenu) {
            setOriginalItemsSnapshotForDirtyCheck(getComparableSnapshot(selectedMenu.items, newEditStatesFromProps));
        } else {
            setOriginalItemsSnapshotForDirtyCheck(null);
        }
        setIsDirty(false);

        prevMenuIdRef.current = currentMenuId;
    }, [selectedMenu]);

    useEffect(() => {
        if (!selectedMenu || !originalItemsSnapshotForDirtyCheck) {
            setIsDirty(false);
            return;
        }
        const currentOverallSnapshot = getComparableSnapshot(selectedMenu.items, editStates);
        if (currentOverallSnapshot !== originalItemsSnapshotForDirtyCheck) {
            console.log("MenuStructure: useEffect[editStates] - Changes detected, setting isDirty to true.");
            // console.log("Original snapshot:", originalItemsSnapshotForDirtyCheck);
            // console.log("Current snapshot:", currentOverallSnapshot);
            setIsDirty(true);
        } else {
            console.log("MenuStructure: useEffect[editStates] - No changes detected, setting isDirty to false.");
        }
    }, [editStates, selectedMenu, originalItemsSnapshotForDirtyCheck]);

    useEffect(() => {
        if (!selectedMenu) return;
        if (menuName === selectedMenu.name) return;
        const timeout = setTimeout(() => {
            router.put(
                `/admin/menus/${selectedMenu.id}/update-menu-fields`,
                { name: menuName },
                { preserveScroll: true, only: ['menus'] }
            );
        }, 500);
        return () => clearTimeout(timeout);
    }, [menuName, selectedMenu]);

    function handleDefaultChange(e: React.ChangeEvent<HTMLInputElement>) {
        if (!selectedMenu) return;
        if (!e.target.checked) return;
        router.put(
            `/admin/menus/${selectedMenu.id}/update-menu-fields`,
            { default: true },
            { preserveScroll: true, only: ['menus'] }
        );
        setIsDefault(true);
    }

    function handlePositionChange(value: string) {
        if (!selectedMenu) return;
        router.put(
            `/admin/menus/${selectedMenu.id}/update-menu-fields`,
            { position: value, default: true },
            { preserveScroll: true, only: ['menus'] }
        );
        setPosition(value);
        setIsDefault(true);
    }

    function handleItemToggle(itemId: number) {
        const currentlyOpen = openItemId === itemId;
        setOpenItemId(currentlyOpen ? null : itemId);

        if (!currentlyOpen && selectedMenu) {
            const itemDataFromProp = selectedMenu.items.find(i => i.id === itemId);
            if (itemDataFromProp) {
                setEditStates(prev => {
                    if (!prev[itemId]) {
                        return { ...prev, [itemId]: { ...itemDataFromProp } };
                    }
                    return prev;
                });
            }
        }
    }

    // Value type is set to `any` to match MenuItemComponent's onFieldChange prop type.
    function handleItemFieldChange(itemId: number, field: keyof MenuItem, value: any) {
        console.log(`MenuStructure: handleItemFieldChange - Item ID: ${itemId}, Field: ${String(field)}, Value:`, value);

        setEditStates(prevEditStates => {
            const originalItemData = selectedMenu?.items.find(i => i.id === itemId);
            const baseStateForItem = prevEditStates[itemId] || originalItemData || {}; // Changed let to const

            const updatedItemState = {
                ...baseStateForItem,
                [field]: value,
            };

            const newEditStates = {
                ...prevEditStates,
                [itemId]: updatedItemState
            };

            return newEditStates;
        });
    }

    function handleSaveItem(itemId: number) {
        const data = editStates[itemId];
        if (!data) return;
        setSavingItemId(itemId);

        const payload: Partial<MenuItem> = { ...data };

        // Refined parent_id handling for saving
        if (typeof payload.parent_id === 'string' && payload.parent_id === '') {
            payload.parent_id = null;
        } else if (payload.parent_id === undefined) {
            payload.parent_id = null;
        }

        router.put(
            `/admin/menus/items/${itemId}/update-fields`,
            payload,
            {
                preserveScroll: true,
                only: ['menus'],
                onSuccess: () => {
                },
                onFinish: () => {
                    setSavingItemId(null);
                }
            }
        );
    }

    async function handleDeleteItem(itemId: number) {
        if (!(await confirmDialog({ description: t('admin.dialogs.delete_menu_item', 'Delete this menu item?'), destructive: true }))) return;
        setDeletingItemId(itemId);
        router.delete(
            `/admin/menus/items/${itemId}`,
            {
                preserveScroll: true,
                only: ['menus'],
                onSuccess: () => {
                    setOpenItemId(null);
                },
                onFinish: () => {
                    setDeletingItemId(null);
                }
            }
        );
    }

    function handleDragStart(itemId: number) {
        setDraggedItemId(itemId);
    }

    function handleDragEnd() {
        setDraggedItemId(null);
        setDragOverIndex(null);
        setReparentTargetId(null);
    }

    const finalizeAndUpdateOrder = (itemsWithPotentialChanges: Omit<MenuItem, 'children'>[]) => {
        if (!selectedMenu) return;

        router.put(
            `/admin/menus/${selectedMenu.id}/items/update-sequence`,
            { items_order: itemsWithPotentialChanges },
            {
                preserveScroll: true,
                only: ['menus'],
                onFinish: () => {
                    setDraggedItemId(null);
                }
            }
        );
    };

    const applyStructuralChanges = (modifiedItems: Omit<MenuItem, 'children'>[]) => {
        if (!selectedMenu) return;

        // 1. Normalize orders for the entire list
        const parentGroups = new Map<number | null, Omit<MenuItem, 'children'>[]>();
        modifiedItems.forEach(item => {
            const parentId = item.parent_id === undefined ? null : item.parent_id;
            if (!parentGroups.has(parentId)) {
                parentGroups.set(parentId, []);
            }
            parentGroups.get(parentId)!.push({...item}); // Push a copy
        });

        const fullyNormalizedItems: Omit<MenuItem, 'children'>[] = [];
        parentGroups.forEach(groupItems => {
            groupItems.sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity));
            groupItems.forEach((item, index) => {
                item.order = index + 1; // Assign new sequential 1-based order
                fullyNormalizedItems.push(item);
            });
        });

        // 2. Update editStates with these structural changes, preserving other field edits
        setEditStates(prevEditStates => {
            const newEditStates = { ...prevEditStates };
            fullyNormalizedItems.forEach(normalizedItem => {
                const existingEditStateForThisItem = prevEditStates[normalizedItem.id] || {};
                const originalItemFromServer = selectedMenu.items.find(i => i.id === normalizedItem.id);

                newEditStates[normalizedItem.id] = {
                    ...(originalItemFromServer || {}), // Base with original data from server
                    ...existingEditStateForThisItem,    // Overlay any existing field edits
                    order: normalizedItem.order,        // Apply new structural order
                    parent_id: normalizedItem.parent_id === undefined ? null : normalizedItem.parent_id, // Apply new structural parent_id
                };
            });
            return newEditStates;
        });

        // 3. Send the structurally sound list to the backend
        finalizeAndUpdateOrder(fullyNormalizedItems);
    };

    function handleReparentItem(event: React.DragEvent, targetParentId: number) {
        event.stopPropagation();
        setDragOverIndex(null);

        if (draggedItemId === null || !selectedMenu || draggedItemId === targetParentId) {
            handleDragEnd();
            return;
        }

        const currentItems = selectedMenu.items.map(i => ({ ...i, parent_id: i.parent_id === undefined ? null : i.parent_id }));
        const draggedItemIndex = currentItems.findIndex(i => i.id === draggedItemId);

        if (draggedItemIndex === -1) {
            handleDragEnd();
            return;
        }

        const descendantIdsOfDragged = getAllDescendantIds(draggedItemId, currentItems);
        if (descendantIdsOfDragged.includes(targetParentId)) {
            console.warn("Cannot reparent item into its own descendant.");
            handleDragEnd();
            return;
        }

        const newItems = currentItems.map(i => ({ ...i }));
        const draggedItemInNewItems = newItems.find(i => i.id === draggedItemId)!;

        draggedItemInNewItems.parent_id = targetParentId;

        const maxOrderAmongNewSiblings = newItems
            .filter(i => i.parent_id === targetParentId && i.id !== draggedItemId)
            .reduce((max, item) => Math.max(max, item.order ?? 0), 0);
        draggedItemInNewItems.order = maxOrderAmongNewSiblings + 1;

        applyStructuralChanges(newItems);
        // handleDragEnd is called by the onDragEnd event of the li, or by finalizeAndUpdateOrder's onFinish for draggedItemId reset.
    }

    function handleDropAtIndex(dropIndex: number, targetLevelParentId: number | null = null) {
        setDragOverIndex(null);
        if (draggedItemId === null || !selectedMenu) {
            handleDragEnd();
            return;
        }

        const currentItems = selectedMenu.items.map(i => ({ ...i, parent_id: i.parent_id === undefined ? null : i.parent_id }));
        const originalDraggedItem = currentItems.find(i => i.id === draggedItemId);

        if (!originalDraggedItem) {
            handleDragEnd();
            return;
        }

        if (targetLevelParentId !== null) {
            const allDraggedItemAndDescendantIds = [draggedItemId, ...getAllDescendantIds(draggedItemId, currentItems)];
            if (allDraggedItemAndDescendantIds.includes(targetLevelParentId)) {
                console.warn("Cannot move item into its own descendant structure as parent.");
                handleDragEnd();
                return;
            }
        }

        const newItems = currentItems.map(i => ({ ...i }));
        const draggedItemInNewItems = newItems.find(i => i.id === draggedItemId)!;

        draggedItemInNewItems.parent_id = targetLevelParentId;

        const targetSiblings = newItems
            .filter(i => i.parent_id === targetLevelParentId && i.id !== draggedItemId)
            .sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity));

        let tempOrder;
        if (dropIndex === 0) {
            tempOrder = (targetSiblings[0]?.order ?? 1) - 0.5;
            if (tempOrder <= 0) tempOrder = 0.5;
        } else if (dropIndex > 0 && dropIndex <= targetSiblings.length) {
            const orderBefore = targetSiblings[dropIndex - 1].order ?? 0;
            const orderAfter = targetSiblings[dropIndex]?.order ?? (orderBefore + 1);
            tempOrder = (orderBefore + orderAfter) / 2;
        } else {
            tempOrder = (targetSiblings.length > 0 ? targetSiblings[targetSiblings.length - 1].order : 0) + 1;
        }

        // Check if there's an actual change in position or parentage
        // This check needs to compare with the original state of the dragged item, not its current state in `draggedItemInNewItems` before this assignment.
        if (tempOrder === originalDraggedItem.order && targetLevelParentId === originalDraggedItem.parent_id) {
             // console.log("Item dropped in the same logical position relative to its original state.");
             // No structural change needed, but still call handleDragEnd to clear drag states.
             handleDragEnd();
             return;
        }

        draggedItemInNewItems.order = tempOrder;
        applyStructuralChanges(newItems);
        // handleDragEnd is called by the onDragEnd event of the li, or by finalizeAndUpdateOrder's onFinish for draggedItemId reset.
    }

    const buildTree = (items: Omit<MenuItem, 'children'>[], parentId: number | null = null): MenuItem[] => {
        return items
            .filter(item => item.parent_id === parentId)
            .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
            .map(item => ({
                ...item,
                children: buildTree(items, item.id),
            }));
    };

    const renderMenuItemNodes = (nodes: MenuItem[], level: number) => {
        return (
            <ul className={`list-none p-0 ${level > 0 ? 'mt-1' : ''}`}> {/* Simplified UL styling */}
                {/* Drop indicator for the very start of the root list (level 0) */}
                {level === 0 && dragOverIndex === 0 && reparentTargetId === null && draggedItemId !== null && (
                    <DropIndicatorComponent
                        level={0}
                        onDrop={() => handleDropAtIndex(0, null)}
                        onDragOverLogic={() => {
                            setDragOverIndex(0);
                            setReparentTargetId(null);
                        }}
                    />
                )}

                {nodes.map((node) => {
                    const globalFlatIndex = selectedMenu?.items.findIndex(i => i.id === node.id) ?? -1;

                    return (
                        <React.Fragment key={node.id}>
                            {/* Drop Indicator BEFORE current node */}
                            {draggedItemId !== null &&
                                draggedItemId !== node.id &&
                                reparentTargetId === null &&
                                dragOverIndex === globalFlatIndex && (
                                    <DropIndicatorComponent
                                        level={level}
                                        onDrop={() => handleDropAtIndex(globalFlatIndex, node.parent_id)}
                                        onDragOverLogic={() => {
                                            setDragOverIndex(globalFlatIndex);
                                            setReparentTargetId(null);
                                        }}
                                    />
                                )}

                            <li
                                draggable
                                onDragStart={() => handleDragStart(node.id)}
                                onDragEnd={handleDragEnd}
                                onDragOver={e => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    if (!draggedItemId || !selectedMenu) return;

                                    if (draggedItemId === node.id) {
                                        setReparentTargetId(null);
                                        setDragOverIndex(null);
                                        return;
                                    }
                                    // Ensure currentFlatItems are correctly typed for getAllDescendantIds
                                    const currentFlatItems: Omit<MenuItem, 'children'>[] = selectedMenu.items.map(i => ({ ...i, parent_id: i.parent_id === undefined ? null : i.parent_id }));
                                    const descendantIdsOfDragged = getAllDescendantIds(draggedItemId, currentFlatItems);

                                    if (descendantIdsOfDragged.includes(node.id)) {
                                        setReparentTargetId(null);
                                        const rect = e.currentTarget.getBoundingClientRect();
                                        const isOverTopHalf = e.clientY < rect.top + rect.height / 2;
                                        setDragOverIndex(isOverTopHalf ? globalFlatIndex : globalFlatIndex + 1);
                                        return; // Added return here
                                    }

                                    const rect = e.currentTarget.getBoundingClientRect();
                                    const relativeY = e.clientY - rect.top;
                                    const itemHeight = rect.height;
                                    const deadZone = itemHeight * 0.3; // 30% top/bottom for "between"

                                    if (relativeY > deadZone && relativeY < itemHeight - deadZone) {
                                        setReparentTargetId(node.id);
                                        setDragOverIndex(null);
                                    } else {
                                        setReparentTargetId(null);
                                        setDragOverIndex(relativeY <= deadZone ? globalFlatIndex : globalFlatIndex + 1);
                                    }
                                }}
                                onDragLeave={e => {
                                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                                        // Avoid clearing reparentTargetId if moving to a drop indicator for this item
                                        // This needs careful handling to prevent flickering
                                    }
                                }}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();

                                    if (reparentTargetId === node.id && draggedItemId && draggedItemId !== node.id) {
                                        handleReparentItem(e, node.id);
                                    } else if (dragOverIndex !== null && draggedItemId) {
                                        // This case should ideally be handled by DropIndicatorComponent's onDrop.
                                        // If a drop occurs here and dragOverIndex is set, it implies
                                        // the user dropped on the item but in a "between" zone.
                                        // The parent for this drop is node.parent_id if dragOverIndex is globalFlatIndex,
                                        // or node.parent_id if dragOverIndex is globalFlatIndex + 1.
                                        const targetParentForDrop = selectedMenu?.items.find(i => i.id === node.id)?.parent_id ?? null;
                                        handleDropAtIndex(dragOverIndex, targetParentForDrop);
                                    }
                                    // handleDragEnd is on the source item
                                }}
                                className={`bg-white dark:bg-muted transition-all duration-150 ease-in-out group text-sm group-hover:shadow-md rounded \
                                    ${draggedItemId === node.id ? 'opacity-60 border-2 border-dashed border-sky-500' : 'border border-transparent'} \
                                    ${reparentTargetId === node.id && draggedItemId !== node.id ? 'ring-2 ring-indigo-500 ring-inset' : ''} \
                                `}
                                style={{
                                    marginLeft: level > 0 ? `${level * 20}px` : '0',
                                    cursor: draggedItemId === node.id ? 'grabbing' : 'grab',
                                    marginTop: '2px', marginBottom: '2px', // Consistent spacing
                                }}
                            >
                                <MenuItemComponent
                                    item={node}
                                    open={openItemId === node.id}
                                    editState={editStates[node.id] || {}}
                                    saving={savingItemId === node.id}
                                    deleting={deletingItemId === node.id}
                                    onToggle={handleItemToggle}
                                    onFieldChange={handleItemFieldChange}
                                    onSave={handleSaveItem}
                                    onDelete={handleDeleteItem}
                                    allItems={selectedMenu?.items.map(({ ...rest }) => ({ ...rest, parent_id: rest.parent_id === undefined ? null : rest.parent_id })) || []}
                                    isThisItemDirty={isSpecificItemDirty(node.id)}
                                    onCancelItemChanges={handleCancelItemChanges}
                                />
                            </li>

                            {node.children && node.children.length > 0 && renderMenuItemNodes(node.children, level + 1)}
                        </React.Fragment>
                    );
                })}
            </ul>
        );
    };

    const hierarchicalItems = selectedMenu ? buildTree(selectedMenu.items) : [];

    const handleCancelItemChanges = (itemId: number) => {
        if (!selectedMenu) return;
        const originalItem = selectedMenu.items.find(i => i.id === itemId);
        if (originalItem) {
            const newEditStates = {
                ...editStates,
                [itemId]: { ...originalItem }
            };
            setEditStates(newEditStates);
            // After resetting, re-evaluate overall dirty state based on the new editStates
            // This requires comparing against the original snapshot again.
            const currentOverallSnapshot = getComparableSnapshot(selectedMenu.items, newEditStates);
            if (currentOverallSnapshot !== originalItemsSnapshotForDirtyCheck) {
                setIsDirty(true);
            } else {
                setIsDirty(false);
            }
        }
    };

    const handleCancelAllChanges = () => {
        if (!selectedMenu) return;
        // Reset all edit states to their original values from selectedMenu.items
        const resetEditStates: Record<number, Partial<MenuItem>> = {};
        selectedMenu.items.forEach(item => {
            resetEditStates[item.id] = { ...item }; // Create a new object for each item
        });
        setEditStates(resetEditStates);
        // Since all changes are canceled, the form should no longer be dirty.
        // The originalItemsSnapshotForDirtyCheck remains the baseline.
        setIsDirty(false);
        // Optionally, if you want to force a re-fetch or specific UI update:
        // router.reload({ only: ['menus'], preserveScroll: true });
    };


    if (!selectedMenu) return null;

    return (
        <div className="w-full border rounded-md p-4 bg-background">
            {selectedMenu ? (
                <Card className="border">
                    <CardHeader>
                        <CardTitle className="flex justify-between items-center">
                            <Input
                                value={menuName}
                                onChange={e => setMenuName(e.target.value)}
                                className="mr-2"
                            />
                            {isDirty && (
                                <Button variant="outline" size="sm" onClick={handleCancelAllChanges}>
                                    Cancel Changes
                                </Button>
                            )}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <h2 className="font-semibold mb-2">Menu Items</h2>
                        {selectedMenu.items.length > 0 ? (
                            renderMenuItemNodes(hierarchicalItems, 0)
                        ) : (
                            <div className="text-sm text-muted-foreground">No items in this menu.</div>
                        )}
                        <div className="mt-8 pt-6 border-t">
                            <h3 className="font-semibold mb-4 text-base">Menu Settings</h3>
                            <div className="flex flex-col md:flex-row gap-4 items-center">
                                <div>
                                    <label className="block text-sm font-medium mb-1">Position</label>
                                    <Select value={position} onValueChange={handlePositionChange}>
                                        <SelectTrigger className="min-w-[120px]">
                                            <SelectValue placeholder="Select position" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {positions.map(pos => (
                                                <SelectItem key={pos.value} value={pos.value}>
                                                    {pos.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div>
                                    <label className="flex items-center gap-2 text-sm font-normal mt-6 md:mt-0">
                                        <input
                                            type="checkbox"
                                            checked={!!isDefault}
                                            onChange={handleDefaultChange}
                                            disabled={!!isDefault}
                                        />
                                        Default
                                    </label>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            ) : (
                <div>Select a menu to view its items.</div>
            )}
        </div>
    );
}
