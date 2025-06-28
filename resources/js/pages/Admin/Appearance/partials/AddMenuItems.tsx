import { useState, useMemo } from 'react';
import {
    Collapsible,
    CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { router } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { SearchableSelect, type SearchableSelectItem } from '@/components/ui/searchable-select';
import { Checkbox } from '@/components/ui/checkbox'; // Import Checkbox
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
            ease: [0.04, 0.62, 0.23, 0.98]
        }
    },
    collapsed: {
        opacity: 0,
        height: 0,
        paddingTop: 0,
        paddingBottom: 0,
        transition: {
            duration: 0.3,
            ease: [0.04, 0.62, 0.23, 0.98]
        }
    }
};

export default function AddMenuItems({
    pages,
    posts,
    customLinks,
    categories,
    selectedMenu,
}: {
    pages: { id: number; title: string }[];
    posts: { id: number; title: string }[];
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
    const [selectedPageIds, setSelectedPageIds] = useState<number[]>([]); // State for selected pages
    const [selectedPostIds, setSelectedPostIds] = useState<number[]>([]); // State for selected posts

    const [openSection, setOpenSection] = useState<string | null>('pages');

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

    const handleAddPagesToMenu = () => {
        setError('');
        if (!selectedMenu || !selectedMenu.id) {
            setError('Please select a menu first.');
            return;
        }
        if (selectedPageIds.length === 0) {
            setError('Please select at least one page.');
            return;
        }
        setIsAddingItem(true);
        router.post(
            `/admin/menus/${selectedMenu.id}/items`,
            {
                type: 'page',
                item_ids: selectedPageIds,
                parent_id: parentId ? parseInt(parentId, 10) : null,
            },
            {
                preserveScroll: true,
                only: ['menus'],
                onSuccess: () => {
                    setSelectedPageIds([]);
                    setParentId('');
                    setError('');
                },
                onFinish: () => {
                    setIsAddingItem(false);
                },
            }
        );
    };

    const handleAddPostsToMenu = () => {
        setError('');
        if (!selectedMenu || !selectedMenu.id) {
            setError('Please select a menu first.');
            return;
        }
        if (selectedPostIds.length === 0) {
            setError('Please select at least one post.');
            return;
        }
        setIsAddingItem(true);
        router.post(
            `/admin/menus/${selectedMenu.id}/items`,
            {
                type: 'post',
                item_ids: selectedPostIds,
                parent_id: parentId ? parseInt(parentId, 10) : null,
            },
            {
                preserveScroll: true,
                only: ['menus'],
                onSuccess: () => {
                    setSelectedPostIds([]);
                    setParentId('');
                    setError('');
                },
                onFinish: () => {
                    setIsAddingItem(false);
                },
            }
        );
    };

    const handleAddCategoriesToMenu = () => {
        setError('');
        if (!selectedMenu || !selectedMenu.id) {
            setError('Please select a menu first.');
            return;
        }
        if (selectedCategoryIds.length === 0) {
            setError('Please select at least one category.');
            return;
        }
        setIsAddingItem(true);
        router.post(
            `/admin/menus/${selectedMenu.id}/items`,
            {
                type: 'category', // Or a suitable type for multiple categories
                item_ids: selectedCategoryIds, // Send array of selected category IDs
                parent_id: parentId ? parseInt(parentId, 10) : null,
            },
            {
                preserveScroll: true,
                only: ['menus'],
                onSuccess: () => {
                    setSelectedCategoryIds([]); // Reset selected categories
                    setParentId(''); // Optionally reset parentId if it's shared across sections
                    setError('');
                },
                onFinish: () => {
                    setIsAddingItem(false);
                },
            }
        );
    };

    const handleCategoryToggle = (categoryId: number) => {
        setSelectedCategoryIds(prevSelected =>
            prevSelected.includes(categoryId)
                ? prevSelected.filter(id => id !== categoryId)
                : [...prevSelected, categoryId]
        );
    };

    const handlePageToggle = (pageId: number) => {
        setSelectedPageIds(prevSelected =>
            prevSelected.includes(pageId)
                ? prevSelected.filter(id => id !== pageId)
                : [...prevSelected, pageId]
        );
    };

    const handlePostToggle = (postId: number) => {
        setSelectedPostIds(prevSelected =>
            prevSelected.includes(postId)
                ? prevSelected.filter(id => id !== postId)
                : [...prevSelected, postId]
        );
    };

    const parentSelectOptions = useMemo(() => {
        if (!selectedMenu || !selectedMenu.items) return [{ value: "", label: "No Parent" }];
        
        const itemsForTree = selectedMenu.items as HierarchicalSelectableItem[];
        
        const tree = buildTreeForSelect(itemsForTree);
        return flattenTreeToSearchableOptions(tree, "No Parent");
    }, [selectedMenu]);

    return (
        <div className="w-full md:w-[30%] space-y-4 border rounded-md p-4 bg-background">
            <h2 className="font-semibold mb-2">Add Menu Items</h2>
            <Collapsible open={openSection === 'pages'} onOpenChange={() => handleToggleSection('pages')}>
                <CollapsibleTrigger className="group w-full flex justify-between items-center text-left font-medium p-3 border rounded-md">
                    Pages
                    <ChevronRight className="h-4 w-4 transition-transform duration-200 group-data-[state=open]:rotate-90" />
                </CollapsibleTrigger>
                <AnimatePresence initial={false}>
                    {openSection === 'pages' && (
                        <motion.div
                            key="pages-content"
                            initial="collapsed"
                            animate="open"
                            exit="collapsed"
                            variants={contentVariants}
                            className="overflow-hidden pl-4 border border-t-0 rounded-b-md"
                        >
                            {pages.length > 0 ? (
                                <ul>
                                    {pages.map(page => (
                                        <li key={page.id} className="py-1 flex items-center space-x-2 p-1 hover:bg-accent rounded-md">
                                            <Checkbox
                                                id={`page-${page.id}`}
                                                checked={selectedPageIds.includes(page.id)}
                                                onCheckedChange={() => handlePageToggle(page.id)}
                                            />
                                            <label
                                                htmlFor={`page-${page.id}`}
                                                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex-1 cursor-pointer"
                                            >
                                                {page.title}
                                            </label>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <div className="text-sm text-muted-foreground py-1">No pages found.</div>
                            )}
                            {pages.length > 0 && (
                                <div className="space-y-2 py-2 pr-3">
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
                                        <Button type="button" size="sm" onClick={handleAddPagesToMenu} disabled={isAddingItem || selectedPageIds.length === 0}>
                                            {isAddingItem && selectedPageIds.length > 0 && (
                                                <span className="animate-spin mr-2 inline-block w-4 h-4 border-2 border-t-transparent border-current rounded-full align-middle" />
                                            )}
                                            Add Selected to Menu
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </Collapsible>
            <Collapsible open={openSection === 'posts'} onOpenChange={() => handleToggleSection('posts')}>
                <CollapsibleTrigger className="group w-full flex justify-between items-center text-left font-medium p-3 border rounded-md">
                    Posts
                    <ChevronRight className="h-4 w-4 transition-transform duration-200 group-data-[state=open]:rotate-90" />
                </CollapsibleTrigger>
                <AnimatePresence initial={false}>
                    {openSection === 'posts' && (
                        <motion.div
                            key="posts-content"
                            initial="collapsed"
                            animate="open"
                            exit="collapsed"
                            variants={contentVariants}
                            className="overflow-hidden pl-4 border border-t-0 rounded-b-md"
                        >
                            {posts.length > 0 ? (
                                <ul>
                                    {posts.map(post => (
                                        <li key={post.id} className="py-1 flex items-center space-x-2 p-1 hover:bg-accent rounded-md">
                                            <Checkbox
                                                id={`post-${post.id}`}
                                                checked={selectedPostIds.includes(post.id)}
                                                onCheckedChange={() => handlePostToggle(post.id)}
                                            />
                                            <label
                                                htmlFor={`post-${post.id}`}
                                                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex-1 cursor-pointer"
                                            >
                                                {post.title}
                                            </label>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <div className="text-sm text-muted-foreground py-1">No posts found.</div>
                            )}
                             {posts.length > 0 && (
                                <div className="space-y-2 py-2 pr-3">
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
                                        <Button type="button" size="sm" onClick={handleAddPostsToMenu} disabled={isAddingItem || selectedPostIds.length === 0}>
                                            {isAddingItem && selectedPostIds.length > 0 && (
                                                <span className="animate-spin mr-2 inline-block w-4 h-4 border-2 border-t-transparent border-current rounded-full align-middle" />
                                            )}
                                            Add Selected to Menu
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </Collapsible>
            <Collapsible open={openSection === 'customLinks'} onOpenChange={() => handleToggleSection('customLinks')}>
                <CollapsibleTrigger className="group w-full flex justify-between items-center text-left font-medium p-3 border rounded-md">
                    Custom Links
                    <ChevronRight className="h-4 w-4 transition-transform duration-200 group-data-[state=open]:rotate-90" />
                </CollapsibleTrigger>
                <AnimatePresence initial={false}>
                    {openSection === 'customLinks' && (
                        <motion.div
                            key="customlinks-content"
                            initial="collapsed"
                            animate="open"
                            exit="collapsed"
                            variants={contentVariants}
                            className="overflow-hidden px-3 border border-t-0 rounded-b-md"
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
            <Collapsible open={openSection === 'categories'} onOpenChange={() => handleToggleSection('categories')}>
                <CollapsibleTrigger className="group w-full flex justify-between items-center text-left font-medium p-3 border rounded-md">
                    Categories
                    <ChevronRight className="h-4 w-4 transition-transform duration-200 group-data-[state=open]:rotate-90" />
                </CollapsibleTrigger>
                <AnimatePresence initial={false}>
                    {openSection === 'categories' && (
                        <motion.div
                            key="categories-content"
                            initial="collapsed"
                            animate="open"
                            exit="collapsed"
                            variants={contentVariants}
                            className="overflow-hidden px-3 border border-t-0 rounded-b-md"
                        >
                            {categories.length > 0 ? (
                                <div className="space-y-2 py-2">
                                    <div className="max-h-40 overflow-y-auto space-y-1 pr-2">
                                        {categories.map(cat => (
                                            <div key={cat.id} className="flex items-center space-x-2 p-1 hover:bg-accent rounded-md">
                                                <Checkbox
                                                    id={`cat-${cat.id}`}
                                                    checked={selectedCategoryIds.includes(cat.id)}
                                                    onCheckedChange={() => handleCategoryToggle(cat.id)}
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
                                        <Button type="button" size="sm" onClick={handleAddCategoriesToMenu} disabled={isAddingItem || selectedCategoryIds.length === 0}>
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
            {/* Display error if it's not specific to a section or if no section is open */}
            {error && (!openSection || !['customLinks', 'categories', 'pages', 'posts'].includes(openSection)) && (
                 <div className="text-xs text-red-500 py-1 px-1">{error}</div>
            )}
        </div>
    );
}
