import React, { useState } from 'react'; // Import React
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { SearchableSelect, type SearchableSelectItem } from '@/components/ui/searchable-select'; // Keep type import
import {
    Trash2Icon,
    GripVerticalIcon,
    Edit3Icon, // Added for Edit action
    Link2Icon, // For 'custom' type
    FileTextIcon, // For 'page' type
    NewspaperIcon, // For 'post' type
    TagIcon, // For 'category' type
    HelpCircleIcon, // Fallback type icon
    TypeIcon // For 'Aa' text icon
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence, useDragControls, type PanInfo } from 'framer-motion'; // Import useDragControls and PanInfo
// Import utility functions and types
import {
    buildTreeForSelect,
    flattenTreeToSearchableOptions,
    type HierarchicalSelectableItem // Use this type
} from '@/lib/hierarchicalSelectUtils'; // Adjust path if needed

const targets: SearchableSelectItem[] = [
    { value: '_self', label: 'Same Tab' },
    { value: '_blank', label: 'New Tab' },
    { value: '_parent', label: 'Parent Frame' },
    { value: '_top', label: 'Top Frame' },
];

const itemTypeOptions = [
    { value: 'custom', label: 'Custom Link', icon: Link2Icon, iconBgClass: 'bg-blue-100 dark:bg-blue-900', iconColorClass: 'text-blue-600 dark:text-blue-400' },
    { value: 'page', label: 'Page', icon: FileTextIcon, iconBgClass: 'bg-green-100 dark:bg-green-900', iconColorClass: 'text-green-600 dark:text-green-400' },
    { value: 'post', label: 'Post', icon: NewspaperIcon, iconBgClass: 'bg-purple-100 dark:bg-purple-900', iconColorClass: 'text-purple-600 dark:text-purple-400' },
    { value: 'category', label: 'Category', icon: TagIcon, iconBgClass: 'bg-yellow-100 dark:bg-yellow-900', iconColorClass: 'text-yellow-600 dark:text-yellow-400' },
    // Example for a 'Text' type if you had one that uses TypeIcon (like 'Aa')
    // { value: 'text', label: 'Text', icon: TypeIcon, iconBgClass: 'bg-gray-100 dark:bg-gray-700', iconColorClass: 'text-gray-600 dark:text-gray-300' }
];

type HierarchicalItemForProcessing = {
    id: number;
    label: string;
    parent_id: number | null;
    order?: number;
};

type RelatedItem = {
    id: number;
    slug: string;
    title?: string; // For Page/Post
    name?: string;  // For Category
    [key: string]: any;
};

type MenuItem = {
    id: number;
    label: string;
    slug?: string;
    url: string;
    order: number;
    target?: string;
    is_external?: boolean;
    item_id?: string | null;
    item_type?: string | null;
    parent_id?: number | null;
    custom_classes?: string | null;
    custom_html_id?: string | null;
    // Add related item fields
    page_item?: RelatedItem | null;
    content_item?: RelatedItem | null;
    category_item?: RelatedItem | null;
};

type MenuItemProps = {
    item: MenuItem; // Use the updated MenuItem type
    open: boolean;
    editState: Partial<MenuItem>;
    saving: boolean;
    deleting: boolean;
    onToggle: (itemId: number) => void;
    onFieldChange: (itemId: number, field: keyof MenuItem, value: any) => void;
    onSave: (itemId: number) => void;
    onDelete: (itemId: number) => void;
    allItems: HierarchicalItemForProcessing[];
    // level prop removed as it's not used for styling in this new layout
    isThisItemDirty: boolean;
    onCancelItemChanges: (itemId: number) => void;
    onActualDragStart?: (itemId: number) => void; // New prop for drag start
    onActualDragEnd?: (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => void; // Updated prop for drag end
};

// Slugify utility function
function slugify(text: string): string {
    if (!text) return '';
    return text
        .toString()
        .toLowerCase()
        .trim()
        .replace(/\s+/g, '-') // Replace spaces with -
        .replace(/[^\w-]+/g, '') // Remove all non-word chars
        .replace(/--+/g, '-'); // Replace multiple - with single -
}

const getDescendantIds = (itemId: number, items: HierarchicalItemForProcessing[]): number[] => {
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

const contentVariants = {
    open: {
        opacity: 1,
        height: "auto",
        paddingTop: "1rem", // Corresponds to p-4 (py-4)
        paddingBottom: "1rem", // Corresponds to p-4 (py-4)
        transition: {
            duration: 0.3,
            ease: [0.04, 0.62, 0.23, 0.98] // Smooth easing
        }
    },
    collapsed: {
        opacity: 0,
        height: 0,
        paddingTop: 0,
        paddingBottom: 0,
        transition: {
            duration: 0.3,
            ease: [0.04, 0.62, 0.23, 0.98] // Smooth easing
        }
    }
};

export default function MenuItemComponent({
    item,
    open,
    editState,
    saving,
    deleting,
    onToggle,
    onFieldChange,
    onSave,
    onDelete,
    allItems,
    // level, // Removed level
    isThisItemDirty,
    onCancelItemChanges,
    onActualDragStart,
    onActualDragEnd,
}: MenuItemProps) {
    const dragControls = useDragControls();

    const handleLocalFieldChange = (field: keyof MenuItem, value: any) => {
        // Log the attempt to change the field
        console.log(`MenuItemComponent (${item.id}): handleLocalFieldChange - field: ${String(field)}, value:`, value);

        onFieldChange(item.id, field, value); // Call the parent's handler

        if (field === 'label') {
            const newSlug = slugify(value as string);
            // Log current editState.slug before potentially changing it
            console.log(`MenuItemComponent (${item.id}): Current editState.slug: '${editState.slug}', New generated slug: '${newSlug}'`);
            if (newSlug !== (editState.slug || '') || !editState.slug) {
                console.log(`MenuItemComponent (${item.id}): Calling onFieldChange to update slug to: '${newSlug}'`);
                onFieldChange(item.id, 'slug', newSlug);
            }
        }
    };

    const parentSelectOptions = React.useMemo(() => {
        if (!allItems) return [{ value: "", label: "No Parent" }];
        const unselectableIds = [item.id, ...getDescendantIds(item.id, allItems)];

        // Filter items and ensure they conform to HierarchicalSelectableItem
        // HierarchicalItemForProcessing is already compatible.
        const filteredItems = allItems
            .filter(i => !unselectableIds.includes(i.id))
            .map(i => ({ // Explicit mapping to ensure structure matches HierarchicalSelectableItem
                id: i.id,
                label: i.label,
                parent_id: i.parent_id,
                order: i.order,
            })) as HierarchicalSelectableItem[];

        const tree = buildTreeForSelect(filteredItems);
        return flattenTreeToSearchableOptions(tree, "No Parent");
    }, [allItems, item.id]);

    const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
    const effectiveItemType = editState.item_type ?? item.item_type;
    const isEffectivelyCustom = effectiveItemType === 'custom';
    let relativeOriginalPath = '';
    if (item.item_type === 'page' && item.page_item) {
        relativeOriginalPath = `/${item.page_item.slug}`;
    } else if (item.item_type === 'post' && item.content_item) {
        relativeOriginalPath = `/posts/${item.content_item.slug}`;
    } else if (item.item_type === 'category' && item.category_item) {
        relativeOriginalPath = `/categories/${item.category_item.slug}`;
    }

    const absoluteOriginalPath = relativeOriginalPath.startsWith('/')
        ? `${baseUrl}${relativeOriginalPath}`
        : relativeOriginalPath; // If not starting with /, it might be a fragment or already absolute (less likely for derived paths)

    // URL for the trigger display
    // For non-custom items, show the relative path (slug) in the trigger.
    // For custom items, show the stored/edited URL.
    const urlForTrigger = isEffectivelyCustom
        ? (editState.url ?? item.url ?? '(No URL)')
        : (relativeOriginalPath || '(No URL)'); // Changed from absoluteOriginalPath to relativeOriginalPath

    // --- Logic for URL field in content (input or link) ---
    const isContentUrlEditable = isEffectivelyCustom;

    const storedOrEditedUrl = editState.url !== undefined ? editState.url : item.url;

    // Determine what to display as the main link/text for the content URL section
    // For non-custom, display the absolute derived path.
    const contentDisplayUrlText = isContentUrlEditable
        ? (storedOrEditedUrl ?? '')
        : (absoluteOriginalPath || '(No URL derived)');

    // Determine the actual href for the link.
    // This will be the absolute path for non-custom items, or the stored/edited URL for custom.
    let contentLinkHref = storedOrEditedUrl ?? ''; // Default to stored/edited for custom
    if (!isContentUrlEditable) { // For non-custom items
        contentLinkHref = absoluteOriginalPath; // Use the fully formed absolute path
    } else { // For custom items, ensure it's a full URL if relative
        if (contentLinkHref && contentLinkHref.startsWith('/') && !contentLinkHref.startsWith('//')) {
            contentLinkHref = `${baseUrl}${contentLinkHref}`;
        }
    }
    // If contentLinkHref is empty or just a fragment, it will behave as such.

    const showStoredUrlNote = !isContentUrlEditable &&
                              relativeOriginalPath &&
                              storedOrEditedUrl &&
                              storedOrEditedUrl !== relativeOriginalPath && // Compare with relative to see if it's an override
                              storedOrEditedUrl !== '#' &&
                              storedOrEditedUrl !== '';

    let storedUrlNoteText = '';
    if (showStoredUrlNote && storedOrEditedUrl) {
        storedUrlNoteText = storedOrEditedUrl; // Start with the raw stored URL
        if (storedUrlNoteText.startsWith('/') && !storedUrlNoteText.startsWith('//')) {
            storedUrlNoteText = `${baseUrl}${storedUrlNoteText}`;
        }
        // If it's already absolute (http/https) or a fragment (#), it will be used as is.
    }

    const currentTypeOption = itemTypeOptions.find(opt => opt.value === effectiveItemType);
    const ItemTypeIconComponent = currentTypeOption?.icon || HelpCircleIcon;
    const itemTypeLabel = currentTypeOption?.label || effectiveItemType || 'Item';
    const iconBgClass = currentTypeOption?.iconBgClass || 'bg-gray-100 dark:bg-gray-700';
    const iconColorClass = currentTypeOption?.iconColorClass || 'text-gray-600 dark:text-gray-300';


    return (
        <>
            <motion.div
                layout // Enables smooth animation when item position changes in a list
                drag="y" // Allow vertical dragging
                dragListener={false} // Disable dragging on the entire component, only via handle
                dragControls={dragControls}
                onDragStart={() => {
                    if (onActualDragStart) {
                        onActualDragStart(item.id);
                    }
                }}
                onDragEnd={(event, info) => {
                    if (onActualDragEnd) {
                        onActualDragEnd(event, info);
                    }
                }}
                whileDrag={{
                    scale: 1.02, // Slightly larger scale for better visual feedback
                    boxShadow: "0px 5px 15px rgba(0,0,0,0.1)", // Softer shadow
                    zIndex: 10 // Ensure dragged item is on top
                }}
                className="flex items-center w-full px-3 py-2 border-b dark:border-neutral-700 bg-white dark:bg-muted"
            >
                <span
                    onPointerDown={(e) => {
                        e.stopPropagation(); // Prevent any parent handlers
                        dragControls.start(e);
                    }}
                    className="cursor-grab touch-none p-1 mr-2 text-muted-foreground hover:text-foreground"
                    aria-label="Drag to reorder menu item"
                >
                    <GripVerticalIcon className="h-5 w-5" />
                </span>

                <span className={cn("p-1.5 rounded mr-2", iconBgClass)}>
                    <ItemTypeIconComponent className={cn("h-4 w-4", iconColorClass)} />
                </span>

                <span className="flex-1 font-medium text-sm text-foreground truncate" title={editState.label !== undefined ? editState.label : item.label}>
                    {editState.label !== undefined ? editState.label : item.label}
                </span>

                <span className="ml-2 text-xs text-muted-foreground hidden md:inline whitespace-nowrap">
                    {itemTypeLabel}
                </span>

                {/* Action Buttons - always visible */}
                <div className="flex items-center ml-auto space-x-1 pl-2">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-blue-600 dark:hover:text-blue-400"
                        onClick={(e) => {
                            e.stopPropagation();
                            onToggle(item.id); // Toggles the collapsible content
                        }}
                        aria-label="Edit menu item"
                    >
                        <Edit3Icon className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive dark:hover:text-destructive"
                        onClick={(e) => {
                            e.stopPropagation();
                            onDelete(item.id);
                        }}
                        disabled={deleting}
                        aria-label="Delete menu item"
                    >
                        {deleting ? (
                            <span className="animate-spin inline-block w-4 h-4 border-2 border-t-transparent border-current rounded-full" />
                        ) : (
                            <Trash2Icon className="h-4 w-4" />
                        )}
                    </Button>
                </div>
            </motion.div>

            <AnimatePresence initial={false}>
                {open && (
                    <motion.div
                        key="content"
                        initial="collapsed"
                        animate="open"
                        exit="collapsed"
                        variants={contentVariants}
                        className="overflow-hidden bg-muted/50 dark:bg-muted/30 rounded-b border-b dark:border-neutral-700 px-4" // Keep bottom border consistent
                    >
                        <div> {/* Content of the form */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-medium">Label</label>
                                    <Input
                                        value={editState.label ?? ''}
                                        onChange={e => handleLocalFieldChange('label', e.target.value)}
                                        className="w-full border border-input bg-background dark:bg-[#23272f] dark:border-neutral-600"
                                    />
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-medium">URL</label>
                                    {isContentUrlEditable ? (
                                        <Input
                                            value={storedOrEditedUrl ?? ''}
                                            onChange={e => handleLocalFieldChange('url', e.target.value)}
                                            className="w-full border border-input bg-background dark:bg-[#23272f] dark:border-neutral-600"
                                            placeholder="Enter URL"
                                        />
                                    ) : (
                                        <div className="h-10 px-3 py-2 w-full text-sm border border-input bg-background dark:bg-[#23272f] dark:border-neutral-600 rounded-md flex items-center">
                                            {contentDisplayUrlText ? (
                                                <a
                                                    href={contentLinkHref}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-blue-600 dark:text-blue-400 hover:underline truncate"
                                                    title={contentLinkHref}
                                                >
                                                    {contentDisplayUrlText}
                                                </a>
                                            ) : (
                                                <span className="text-muted-foreground italic">No URL (derived from item)</span>
                                            )}
                                        </div>
                                    )}
                                    {showStoredUrlNote && (
                                        <p className="text-xs text-muted-foreground mt-1">
                                            Stored URL: <a href={storedUrlNoteText} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">{storedUrlNoteText}</a>
                                        </p>
                                    )}
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-medium">Order</label>
                                    <Input
                                        type="number"
                                        value={editState.order ?? 0}
                                        onChange={e => handleLocalFieldChange('order', Number(e.target.value))}
                                        className="w-full border border-input bg-background dark:bg-[#23272f] dark:border-neutral-600"
                                    />
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-medium">Target</label>
                                    <SearchableSelect
                                        options={targets}
                                        value={editState.target ?? '_self'}
                                        onValueChange={newValue => handleLocalFieldChange('target', newValue)}
                                        placeholder="Select target..."
                                        triggerClassName="dark:bg-[#23272f] dark:border-neutral-600"
                                    />
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-medium">Is External</label>
                                    <ToggleGroup
                                        type="single"
                                        value={editState.is_external ? "yes" : "no"}
                                        onValueChange={(value) => {
                                            if (value) { // value can be "yes", "no", or empty string if deselected (though single type shouldn't allow empty)
                                                handleLocalFieldChange('is_external', value === "yes");
                                            }
                                        }}
                                        className="flex"
                                    >
                                        <ToggleGroupItem
                                            value="yes"
                                            aria-label="Toggle external: Yes"
                                            className="h-8 px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                                        >
                                            Yes
                                        </ToggleGroupItem>
                                        <ToggleGroupItem
                                            value="no"
                                            aria-label="Toggle external: No"
                                            className="h-8 px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                                        >
                                            No
                                        </ToggleGroupItem>
                                    </ToggleGroup>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-medium">Slug</label>
                                    <Input
                                        value={editState.slug ?? ''}
                                        onChange={e => handleLocalFieldChange('slug', e.target.value)}
                                        className="w-full border border-input bg-background dark:bg-[#23272f] dark:border-neutral-600"
                                    />
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-medium">Parent</label>
                                    <SearchableSelect
                                        options={parentSelectOptions}
                                        value={editState.parent_id ? String(editState.parent_id) : ""}
                                        onValueChange={val => handleLocalFieldChange('parent_id', val === "" ? null : Number(val))}
                                        placeholder="Select parent..."
                                        triggerClassName="dark:bg-[#23272f] dark:border-neutral-600"
                                    />
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-medium">Custom Classes</label>
                                    <Input
                                        type="text"
                                        value={editState.custom_classes ?? ''}
                                        onChange={e => handleLocalFieldChange('custom_classes', e.target.value === '' ? null : e.target.value)}
                                        className="w-full border border-input bg-background dark:bg-[#23272f] dark:border-neutral-600"
                                        placeholder="e.g. class-one class-two"
                                    />
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-medium">Custom HTML ID</label>
                                    <Input
                                        type="text"
                                        value={editState.custom_html_id ?? ''}
                                        onChange={e => handleLocalFieldChange('custom_html_id', e.target.value === '' ? null : e.target.value)}
                                        className="w-full border border-input bg-background dark:bg-[#23272f] dark:border-neutral-600"
                                        placeholder="e.g. my-unique-id"
                                    />
                                </div>
                            </div>
                            <div className="flex gap-2 mt-4">
                                <Button
                                    size="sm"
                                    onClick={() => onSave(item.id)}
                                    disabled={saving}
                                >
                                    {saving && (
                                        <span className="animate-spin mr-2 inline-block w-4 h-4 border-2 border-t-transparent border-current rounded-full align-middle" />
                                    )}
                                    Save
                                </Button>
                                <Button
                                    size="sm"
                                    variant="destructive"
                                    onClick={() => onDelete(item.id)}
                                    disabled={deleting}
                                >
                                    {deleting && (
                                        <span className="animate-spin mr-2 inline-block w-4 h-4 border-2 border-t-transparent border-current rounded-full align-middle" />
                                    )}
                                    Delete
                                </Button>
                                {isThisItemDirty && (
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => onCancelItemChanges(item.id)}
                                        disabled={saving || deleting}
                                    >
                                        Cancel
                                    </Button>
                                )}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
