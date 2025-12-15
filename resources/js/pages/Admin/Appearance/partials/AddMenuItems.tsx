import { useState, useMemo, useEffect } from 'react';
import {
    Collapsible,
    CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { router } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { motion, AnimatePresence, cubicBezier } from 'framer-motion';
import { SearchableSelect, type SearchableSelectItem } from '@/components/ui/searchable-select';
import { SquareCheckbox } from '@/components/ui/BetterCheckbox';
// Import utility functions and types
import { 
    buildTreeForSelect, 
    flattenTreeToSearchableOptions, 
    type HierarchicalSelectableItem 
} from '@/lib/hierarchicalSelectUtils'; // Adjust path if needed

type MenuItemForParentDropdown = {
    id: number;
    label: string; // This matches 'label' in HierarchicalSelectableItem
    parent_id: number | null;
    order?: number;
};

const targetOptions: SearchableSelectItem[] = [
    { value: '_self', label: 'Same Tab' },
    { value: '_blank', label: 'New Tab' },
    { value: '_parent', label: 'Parent Frame' },
    { value: '_top', label: 'Top Frame' },
];

// Animation variants for collapsible content
const contentVariants = {
    open: {
        opacity: 1,
        height: "auto",
        paddingTop: "0.5rem", // Corresponds to py-2
        paddingBottom: "0.5rem", // Corresponds to py-2
        transition: {
            duration: 0.3,
            ease: cubicBezier(0.04, 0.62, 0.23, 0.98)
        }
    },
    collapsed: {
        opacity: 0,
        height: 0,
        paddingTop: 0,
        paddingBottom: 0,
        transition: {
            duration: 0.3,
            ease: cubicBezier(0.04, 0.62, 0.23, 0.98)
        }
    }
};

export default function AddMenuItems({
    contentTypes,
    customLinks,
    categories,
    selectedMenu,
}: {
    contentTypes: any[];
    customLinks: { id: number; title: string }[];
    categories: { id: number; name: string }[];
    selectedMenu: { id: number; items: MenuItemForParentDropdown[] } | null;
}) {
    // State for custom link fields
    const [customUrl, setCustomUrl] = useState('');
    const [customLabel, setCustomLabel] = useState('');
    const [customTarget, setCustomTarget] = useState('_self');
    const [parentId, setParentId] = useState<string>('');
    const [error, setError] = useState('');
    const [isAddingItem, setIsAddingItem] = useState(false);
    const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]); // State for selected categories
    // State for selected entries per content type
    const [selectedEntryIds, setSelectedEntryIds] = useState<{ [contentTypeId: number]: number[] }>({});

    const [openSection, setOpenSection] = useState<string | null>(null);

    const collectionTypes = contentTypes.filter(ct => ct.kind === 'collection');
    const singleTypes = contentTypes.filter(ct => ct.kind === 'single');

    // Set the first collapse open by default (must be after collectionTypes/singleTypes are defined)
    useEffect(() => {
        if (collectionTypes.length > 0) {
            setOpenSection(collectionTypes[0].api_id);
        } else if (singleTypes.length > 0) {
            setOpenSection('single-types');
        }
    }, [collectionTypes.length, singleTypes.length]);

    const handleToggleSection = (section: string) => {
        setOpenSection(prevOpenSection => (prevOpenSection === section ? null : section));
    };

    function handleAddCustomLink(event?: React.FormEvent<HTMLFormElement>) {
        if (event) {
            event.preventDefault();
        }
        setError('');
        if (!selectedMenu || !selectedMenu.id) {
            setError('Please select a menu first.');
            return;
        }
        if (!customUrl || !customLabel) {
            setError('Both URL and Link Text are required.');
            return;
        }
        setIsAddingItem(true); // Start loading
        router.post(
            `/admin/menus/${selectedMenu.id}/items`,
            {
                type: 'custom',
                url: customUrl,
                label: customLabel,
                target: customTarget,
                parent_id: parentId ? parseInt(parentId, 10) : null, // Include parent_id
            },
            {
                preserveScroll: true,
                only: ['menus'], // Assuming 'menus' prop includes the updated items list
                onSuccess: () => {
                    setCustomUrl('');
                    setCustomLabel('');
                    setCustomTarget('_self');
                    setParentId(''); // Reset parentId
                    setError(''); // Clear error on success
                },
                onFinish: () => {
                    setIsAddingItem(false); // Stop loading regardless of success/failure
                },
            }
        );
    }

    // Add selected entries of a content type to menu
    const handleAddEntriesToMenu = async (contentType: any) => {
        setError('');
        if (!selectedMenu || !selectedMenu.id) {
            setError('Please select a menu first.');
            return;
        }
        const ids = selectedEntryIds[contentType.id] || [];
        if (ids.length === 0) {
            setError(`Please select at least one ${contentType.singular_name || 'entry'}.`);
            return;
        }
        setIsAddingItem(true);
        // Get current max order in menu
        const currentOrder = (selectedMenu.items?.length || 0);
        const entries = contentType.dynamic_contents.filter((entry: any) => ids.includes(entry.id));
        const labels = entries.map((entry: any) => entry.title || entry.name || `Entry #${entry.id}`);
        const slugs = entries.map((entry: any) => entry.slug || (entry.title || entry.name || `Entry #${entry.id}`).toLowerCase().replace(/\s+/g, '-'));
        const urls = entries.map((entry: any) => entry.url || `/${contentType.api_id}/${entry.slug || entry.id}`);
        const orders = entries.map((_: any, idx: number) => currentOrder + idx);
        const payload: any = {
            type: contentType.api_id,
            label: labels,
            slug: slugs,
            url: urls,
            order: orders,
            parent_id: parentId ? parseInt(parentId, 10) : null,
        };
        if (ids.length > 0) {
            payload.item_ids = ids;
        }
        await router.post(
            `/admin/menus/${selectedMenu.id}/items`,
            payload,
            {
                preserveScroll: true,
                only: ['menus'],
            }
        );
        setSelectedEntryIds(prev => ({ ...prev, [contentType.id]: [] }));
        setParentId('');
        setError('');
        setIsAddingItem(false);
    };

    const handleCategoryToggle = (categoryId: number) => {
        setSelectedCategoryIds(prevSelected =>
            prevSelected.includes(categoryId)
                ? prevSelected.filter(id => id !== categoryId)
                : [...prevSelected, categoryId]
        );
    };

    // Toggle entry selection for a content type
    const handleEntryToggle = (contentTypeId: number, entryId: number) => {
        setSelectedEntryIds(prev => {
            const prevIds = prev[contentTypeId] || [];
            return {
                ...prev,
                [contentTypeId]: prevIds.includes(entryId)
                    ? prevIds.filter(id => id !== entryId)
                    : [...prevIds, entryId],
            };
        });
    };

    const parentSelectOptions = useMemo(() => {
        if (!selectedMenu || !selectedMenu.items) return [{ value: "", label: "No Parent" }];
        
        const itemsForTree = selectedMenu.items as HierarchicalSelectableItem[];
        
        const tree = buildTreeForSelect(itemsForTree);
        return flattenTreeToSearchableOptions(tree, "No Parent");
    }, [selectedMenu]);

    return (
        <div className="relative h-full flex flex-col gap-2 text-sm">
            {/* Collection Content Types */}
            {collectionTypes.map(contentType => (
                <Collapsible key={contentType.id} open={openSection === contentType.api_id} onOpenChange={() => handleToggleSection(contentType.api_id)}>
                    <CollapsibleTrigger className="group w-full flex justify-between items-center text-left font-medium p-2 border rounded bg-gray-50 dark:bg-neutral-900 hover:bg-gray-100 dark:hover:bg-neutral-800 transition text-sm">
                        <span className="truncate">{contentType.plural_name || contentType.name}</span>
                        <ChevronRight className="h-3 w-3 transition-transform duration-200 group-data-[state=open]:rotate-90" />
                    </CollapsibleTrigger>
                    <AnimatePresence initial={false}>
                        {openSection === contentType.api_id && (
                            <motion.div
                                key={`${contentType.api_id}-content`}
                                initial="collapsed"
                                animate="open"
                                exit="collapsed"
                                variants={contentVariants}
                                className="overflow-y-auto pl-2 border border-t-0 rounded-b bg-white dark:bg-muted"
                            >
                                {contentType.dynamic_contents && contentType.dynamic_contents.length > 0 ? (
                                    <ul>
                                        {contentType.dynamic_contents.map((entry: any) => (
                                            <li key={entry.id} className="py-1 flex items-center space-x-2 p-1 hover:bg-accent rounded-md">
                                                <SquareCheckbox
                                                    id={`ct-${contentType.id}-entry-${entry.id}`}
                                                    checked={(selectedEntryIds[contentType.id] || []).includes(entry.id)}
                                                    onChange={() => handleEntryToggle(contentType.id, entry.id)}
                                                    aria-label={`Select ${entry.title || entry.name || 'entry'}`}
                                                />
                                                <label
                                                    htmlFor={`ct-${contentType.id}-entry-${entry.id}`}
                                                    className="text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex-1 cursor-pointer"
                                                >
                                                    {entry.title || entry.name || `Entry #${entry.id}`}
                                                </label>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <div className="text-sm text-muted-foreground py-1">No entries found.</div>
                                )}
                                <Button
                                    size="sm"
                                    className="mt-2"
                                    onClick={() => handleAddEntriesToMenu(contentType)}
                                    disabled={isAddingItem}
                                >
                                    Add Selected to Menu
                                </Button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </Collapsible>
            ))}

            {/* Single Content Types Section */}
            {singleTypes.length > 0 && (
                <Collapsible open={openSection === 'single-types'} onOpenChange={() => handleToggleSection('single-types')}>
                    <CollapsibleTrigger className="group w-full flex justify-between items-center text-left font-medium p-2 border rounded bg-gray-50 dark:bg-neutral-900 hover:bg-gray-100 dark:hover:bg-neutral-800 transition text-sm">
                        <span className="truncate">Single Pages</span>
                        <ChevronRight className="h-3 w-3 transition-transform duration-200 group-data-[state=open]:rotate-90" />
                    </CollapsibleTrigger>
                    <AnimatePresence initial={false}>
                        {openSection === 'single-types' && (
                            <motion.div
                                key="single-types-content"
                                initial="collapsed"
                                animate="open"
                                exit="collapsed"
                                variants={contentVariants}
                                className="overflow-y-auto pl-2 border border-t-0 rounded-b bg-white dark:bg-muted"
                            >
                                <ul>
                                    {singleTypes.map(contentType => (
                                        <li key={contentType.id} className="py-1 flex items-center space-x-2 p-1 hover:bg-accent rounded-md">
                                            <SquareCheckbox
                                                id={`ct-single-${contentType.id}`}
                                                checked={(selectedEntryIds[contentType.id] || []).includes(contentType.dynamic_contents?.[0]?.id)}
                                                onChange={() => handleEntryToggle(contentType.id, contentType.dynamic_contents?.[0]?.id)}
                                                aria-label={`Select ${contentType.singular_name || contentType.name}`}
                                            />
                                            <label
                                                htmlFor={`ct-single-${contentType.id}`}
                                                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex-1 cursor-pointer"
                                            >
                                                {contentType.singular_name || contentType.name}
                                            </label>
                                        </li>
                                    ))}
                                </ul>
                                <Button
                                    size="sm"
                                    className="mt-2"
                                    onClick={() => {
                                        // Add all selected single types
                                        singleTypes.forEach(contentType => {
                                            if ((selectedEntryIds[contentType.id] || []).includes(contentType.dynamic_contents?.[0]?.id)) {
                                                handleAddEntriesToMenu(contentType);
                                            }
                                        });
                                    }}
                                    disabled={isAddingItem}
                                >
                                    Add Selected Single Pages to Menu
                                </Button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </Collapsible>
            )}

            <Collapsible open={openSection === 'categories'} onOpenChange={() => handleToggleSection('categories')}>
                <CollapsibleTrigger className="group w-full flex justify-between items-center text-left font-medium p-2 border rounded bg-gray-50 dark:bg-neutral-900 hover:bg-gray-100 dark:hover:bg-neutral-800 transition text-sm">
                    <span className="truncate">Categories</span>
                    <ChevronRight className="h-3 w-3 transition-transform duration-200 group-data-[state=open]:rotate-90" />
                </CollapsibleTrigger>
                <AnimatePresence initial={false}>
                    {openSection === 'categories' && (
                        <motion.div
                            key="categories-content"
                            initial="collapsed"
                            animate="open"
                            exit="collapsed"
                            variants={contentVariants}
                            className="overflow-y-auto px-2 border border-t-0 rounded-b bg-white dark:bg-muted"
                        >
                            {categories.length > 0 ? (
                                <div className="space-y-2 py-2">
                                    <div className="max-h-40 overflow-y-auto space-y-1 pr-2">
                                        {categories.map(cat => (
                                            <div key={cat.id} className="flex items-center space-x-2 p-1 hover:bg-accent rounded-md">
                                                <SquareCheckbox
                                                    id={`cat-${cat.id}`}
                                                    checked={selectedCategoryIds.includes(cat.id)}
                                                    onChange={checked => handleCategoryToggle(cat.id)}
                                                    aria-label={`Select category ${cat.name}`}
                                                />
                                                <label
                                                    htmlFor={`cat-${cat.id}`}
                                                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex-1 cursor-pointer"
                                                >
                                                    {cat.name}
                                                </label>
                                            </div>
                                        ))}
                                    </div>
                                    {selectedMenu && selectedMenu.items && selectedMenu.items.length > 0 && (
                                        <SearchableSelect
                                            options={parentSelectOptions}
                                            value={parentId}
                                            onValueChange={setParentId}
                                            placeholder="Select parent (optional)..."
                                            triggerClassName="dark:bg-input dark:border-neutral-700"
                                        />
                                    )}
                                    <div className="flex justify-end pt-1">
                                        <Button type="button" size="sm" onClick={handleAddEntriesToMenu} disabled={isAddingItem || selectedCategoryIds.length === 0}>
                                            {isAddingItem && selectedCategoryIds.length > 0 && (
                                                <span className="animate-spin mr-2 inline-block w-4 h-4 border-2 border-t-transparent border-current rounded-full align-middle" />
                                            )}
                                            Add Selected to Menu
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-sm text-muted-foreground py-2 px-1">No categories found.</div>
                            )}
                            {error && openSection === 'categories' && <div className="text-xs text-red-500 py-1 px-1">{error}</div>}
                        </motion.div>
                    )}
                </AnimatePresence>
            </Collapsible>
            <Collapsible open={openSection === 'customLinks'} onOpenChange={() => handleToggleSection('customLinks')}>
                <CollapsibleTrigger className="group w-full flex justify-between items-center text-left font-medium p-2 border rounded bg-gray-50 dark:bg-neutral-900 hover:bg-gray-100 dark:hover:bg-neutral-800 transition text-sm">
                    <span className="truncate">Custom Links</span>
                    <ChevronRight className="h-3 w-3 transition-transform duration-200 group-data-[state=open]:rotate-90" />
                </CollapsibleTrigger>
                <AnimatePresence initial={false}>
                    {openSection === 'customLinks' && (
                        <motion.div
                            key="customlinks-content"
                            initial="collapsed"
                            animate="open"
                            exit="collapsed"
                            variants={contentVariants}
                            className="overflow-y-auto px-2 border border-t-0 rounded-b bg-white dark:bg-muted"
                        >
                            <form onSubmit={handleAddCustomLink}>
                                <div className="space-y-2">
                                    <Input
                                        placeholder="URL (https://...)"
                                        value={customUrl}
                                        onChange={e => setCustomUrl(e.target.value)}
                                        type="text"
                                    />
                                    <Input
                                        placeholder="Link Text"
                                        value={customLabel}
                                        onChange={e => setCustomLabel(e.target.value)}
                                    />
                                    <SearchableSelect
                                        options={targetOptions}
                                        value={customTarget}
                                        onValueChange={(newValue) => setCustomTarget(newValue)}
                                        placeholder="Select target..."
                                        triggerClassName="dark:bg-input dark:border-neutral-700"
                                    />

                                    {selectedMenu && selectedMenu.items && selectedMenu.items.length > 0 && (
                                        <SearchableSelect
                                            options={parentSelectOptions} // These options will have the '↳ ' prefix
                                            value={parentId}
                                            onValueChange={setParentId} // parentId is already a string
                                            placeholder="Select parent..."
                                            triggerClassName="dark:bg-input dark:border-neutral-700"
                                        />
                                    )}
                                    <div className="flex justify-end"> {/* Added for right alignment */}
                                        <Button type="submit" size="sm" disabled={isAddingItem}> {/* Changed size and removed w-full, added disabled state */}
                                            {isAddingItem && (
                                                <span className="animate-spin mr-2 inline-block w-4 h-4 border-2 border-t-transparent border-current rounded-full align-middle" />
                                            )}
                                            Add to Menu
                                        </Button>
                                    </div>
                                    {error && openSection === 'customLinks' && <div className="text-xs text-red-500">{error}</div>}
                                </div>
                            </form>
                        </motion.div>
                    )}
                </AnimatePresence>
            </Collapsible>
            {/* Display error if it's not specific to a section or if no section is open */}
            {error && (!openSection || !['customLinks', 'categories', 'single-types'].includes(openSection)) && (
                 <div className="text-xs text-red-500 py-1 px-1">{error}</div>
            )}
        </div>
    );
}
