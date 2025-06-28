import { Link, usePage, Head, useForm } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { FormEventHandler, useEffect, useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { SearchableSelect, type SearchableSelectItem } from '@/components/ui/searchable-select';
import { Button } from '@/components/ui/button';
// Import utility functions and types
import {
    buildTreeForSelect,
    flattenTreeToSearchableOptions,
    type HierarchicalSelectableItem
} from '@/lib/hierarchicalSelectUtils'; // Adjust path if needed

interface Category {
    id: number;
    name: string;
    slug: string;
    parent_id: number | null;
    parent?: { name: string } | null;
    order: number;
    children?: Category[];
}

interface CategoryOption {
    id: number;
    name: string;
    parent_id?: number | null;
    order?: number; // Ensure order is part of this interface if allCategoriesForForm items have it
}

interface PageProps {
    categories: Category[];
    allCategoriesForForm: CategoryOption[];
    auth: any;
    errors: any;
    flash: { success?: string; error?: string };
    [key: string]: any;
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: route('admin.dashboard') },
    { title: 'Posts', href: route('admin.posts.index') },
    { title: 'Categories', href: route('admin.categories.index') },
];

const CategoryRow = ({ category, level = 0, onEdit }: { category: Category; level?: number; onEdit: (category: Category) => void }) => (
    <>
        <tr key={category.id}>
            <td style={{ paddingLeft: `${level * 20}px` }} className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-white">
                {level > 0 ? '↳ '.repeat(level) : ''}{category.name}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{category.slug}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{category.parent?.name || 'N/A'}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{category.order}</td>
            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                <button
                    onClick={() => onEdit(category)}
                    className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300"
                >
                    Edit
                </button>
            </td>
        </tr>
        {category.children && category.children.length > 0 && category.children.map(child => (
            <CategoryRow key={child.id} category={child} level={level + 1} onEdit={onEdit} />
        ))}
    </>
);

// getDescendantIdsFrontend can remain local if it's specific to Category structure with `children`
// or could be generalized if a common pattern emerges. For now, keeping it local.
const getDescendantIdsFrontend = (category: Category): number[] => {
    let ids: number[] = [];
    if (category.children && category.children.length > 0) {
        for (const child of category.children) {
            ids.push(child.id);
            ids = ids.concat(getDescendantIdsFrontend(child));
        }
    }
    return ids;
};

export default function CategoriesIndex() {
    const { categories: displayCategories, allCategoriesForForm, auth, errors: pageErrors, flash } = usePage<PageProps>().props;

    const [editingCategory, setEditingCategory] = useState<Category | null>(null);

    const { data, setData, post, put, processing, errors: formErrors, reset, recentlySuccessful, clearErrors } = useForm({
        id: null as number | null,
        name: '',
        slug: '',
        parent_id: '' as string | number,
        order: 0,
    });

    useEffect(() => {
        if (recentlySuccessful && !editingCategory) {
            reset();
        }
        if (recentlySuccessful && editingCategory) {
            setEditingCategory(null);
            reset();
        }
    }, [recentlySuccessful, reset, editingCategory]);

    const handleEdit = (category: Category) => {
        setEditingCategory(category);
        setData({
            id: category.id,
            name: category.name,
            slug: category.slug,
            parent_id: category.parent_id || '',
            order: category.order,
        });
        clearErrors();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleCancelEdit = () => {
        setEditingCategory(null);
        reset();
        clearErrors();
    };

    const submitForm: FormEventHandler = (e) => {
        e.preventDefault();
        if (editingCategory) {
            put(route('admin.categories.update', editingCategory.id), {
                preserveScroll: true,
            });
        } else {
            post(route('admin.categories.store'), {
                preserveScroll: true,
            });
        }
    };

    const parentCategoryOptions: SearchableSelectItem[] = useMemo(() => {
        let availableCategoriesForDropdown = allCategoriesForForm;

        if (editingCategory) {
            const descendantIds = getDescendantIdsFrontend(editingCategory);
            const idsToExclude = [editingCategory.id, ...descendantIds];
            availableCategoriesForDropdown = allCategoriesForForm.filter(
                (cat) => !idsToExclude.includes(cat.id)
            );
        }

        // Map CategoryOption to HierarchicalSelectableItem
        const categoriesForTree = availableCategoriesForDropdown.map(cat => ({
            id: cat.id,
            label: cat.name, // Map 'name' to 'label' for the utility function
            parent_id: cat.parent_id !== undefined ? cat.parent_id : null,
            order: cat.order !== undefined ? cat.order : 0,
        })) as HierarchicalSelectableItem[];

        const tree = buildTreeForSelect(categoriesForTree);
        return flattenTreeToSearchableOptions(tree, "None");

    }, [allCategoriesForForm, editingCategory]);

    return (
        <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
            <Head title="Categories" />
            <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-1">
                    <div className="bg-white dark:bg-neutral-900 overflow-hidden shadow-sm sm:rounded-lg">
                        <div className="p-6 bg-white dark:bg-neutral-900 border-b border-gray-200 dark:border-neutral-700">
                            <h2 className="text-xl font-semibold mb-4 dark:text-white">
                                {editingCategory ? `Edit Category: ${editingCategory.name}` : 'Add New Category'}
                            </h2>
                            {flash && flash.success && !Object.keys(formErrors).length && (
                                <div className="mb-4 p-3 bg-green-100 text-green-700 dark:bg-green-700 dark:text-green-100 rounded">
                                    {flash.success}
                                </div>
                            )}
                            <form onSubmit={submitForm} className="space-y-4">
                                <div>
                                    <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Name</label>
                                    <Input
                                        type="text" id="name" value={data.name}
                                        onChange={e => setData('name', e.target.value)}
                                        className="mt-1 block w-full" required
                                    />
                                    {formErrors.name && <p className="text-xs text-red-500 dark:text-red-400 mt-1">{formErrors.name}</p>}
                                </div>
                                <div>
                                    <label htmlFor="slug" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Slug (optional)</label>
                                    <Input
                                        type="text" id="slug" value={data.slug}
                                        onChange={e => setData('slug', e.target.value)}
                                        className="mt-1 block w-full"
                                    />
                                    {formErrors.slug && <p className="text-xs text-red-500 dark:text-red-400 mt-1">{formErrors.slug}</p>}
                                </div>
                                <div>
                                    <label htmlFor="parent_id" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Parent Category</label>
                                    <SearchableSelect
                                        value={data.parent_id ? data.parent_id.toString() : ""}
                                        onValueChange={(value) => setData('parent_id', value ? parseInt(value) : '')}
                                        options={parentCategoryOptions}
                                        placeholder="Select parent..."
                                        triggerClassName="dark:bg-[#23272f] dark:border-neutral-600"
                                    />
                                    {formErrors.parent_id && <p className="text-xs text-red-500 dark:text-red-400 mt-1">{formErrors.parent_id}</p>}
                                </div>
                                <div>
                                    <label htmlFor="order" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Order</label>
                                    <Input
                                        type="number" id="order" value={data.order}
                                        onChange={e => setData('order', parseInt(e.target.value) || 0)}
                                        className="mt-1 block w-full"
                                    />
                                    {formErrors.order && <p className="text-xs text-red-500 dark:text-red-400 mt-1">{formErrors.order}</p>}
                                </div>
                                <div className="flex space-x-2">
                                    <Button type="submit" disabled={processing} className="flex-grow">
                                        {processing ? (editingCategory ? 'Updating...' : 'Saving...') : (editingCategory ? 'Update Category' : 'Save Category')}
                                    </Button>
                                    {editingCategory && (
                                        <Button type="button" variant="outline" onClick={handleCancelEdit}>
                                            Cancel
                                        </Button>
                                    )}
                                </div>
                            </form>
                        </div>
                    </div>
                </div>

                <div className="md:col-span-2">
                    <div className="bg-white dark:bg-neutral-900 overflow-hidden shadow-sm sm:rounded-lg">
                        <div className="p-6 bg-white dark:bg-neutral-900 border-b border-gray-200 dark:border-neutral-700">
                            <h2 className="text-xl font-semibold mb-4 dark:text-white">Categories List</h2>
                            {displayCategories.length === 0 ? (
                                <p className="dark:text-gray-400">No categories found.</p>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="min-w-full divide-y divide-gray-200 dark:divide-neutral-700">
                                        <thead className="bg-gray-50 dark:bg-neutral-800">
                                            <tr>
                                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Name</th>
                                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Slug</th>
                                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Parent</th>
                                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Order</th>
                                                <th scope="col" className="relative px-6 py-3"><span className="sr-only">Edit</span></th>
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white dark:bg-neutral-900 divide-y divide-gray-200 dark:divide-neutral-700">
                                            {displayCategories.map((category: Category) => (
                                                <CategoryRow key={category.id} category={category} onEdit={handleEdit} />
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
