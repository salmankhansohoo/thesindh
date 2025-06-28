import { usePage, Head, useForm } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type User } from '@/types';
import { FormEventHandler, useEffect, useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { SearchableSelect, type SearchableSelectItem } from '@/components/ui/searchable-select';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/contexts/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { motion } from 'framer-motion';
import { Tag as TagIcon, Plus, Edit, X } from 'lucide-react';
// Import utility functions and types
import { 
    buildTreeForSelect, 
    flattenTreeToSearchableOptions, 
    type HierarchicalSelectableItem 
} from '@/lib/hierarchicalSelectUtils'; // Adjust path if needed

interface Tag {
    id: number;
    name: string;
    slug: string;
    parent_id: number | null;
    parent?: { name: string } | null;
    order: number;
    children?: Tag[];
}

interface TagOption {
    id: number;
    name: string;
    parent_id?: number | null;
    order?: number;
}

interface PageProps {
    tags: Tag[];
    allTagsForForm: TagOption[];
    auth: { user: User };
    errors: Record<string, string>;
    flash: { success?: string; error?: string };
    [key: string]: unknown;
}

export default function TagsIndex() {
    const { t } = useTranslation();
    const { tags: displayTags, allTagsForForm, auth, flash } = usePage<PageProps>().props;
    
    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('dashboard', 'Dashboard'), href: route('admin.dashboard') },
        { title: t('posts', 'Posts'), href: route('admin.posts.index') },
        { title: t('tags', 'Tags'), href: route('admin.tags.index') },
    ];

    // Recursive component to render tag rows
    const TagRow = ({ tag, level = 0, onEdit }: { tag: Tag; level?: number, onEdit: (tag: Tag) => void }) => (
        <>
            <motion.tr 
                key={tag.id}
                className="transition-all duration-200 hover:bg-primary/5 cursor-pointer"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ scale: 1.01 }}
            >
                <td style={{ paddingLeft: `${level * 20}px` }} className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                    {level > 0 ? '↳ '.repeat(level) : ''}{tag.name}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">{tag.slug}</td>
                <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">{tag.parent?.name || t('not_available', 'N/A')}</td>
                <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">{tag.order}</td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => onEdit(tag)}
                        className="rounded-full p-2 hover:bg-primary/10 cursor-pointer"
                    >
                        <Edit className="h-4 w-4" />
                    </Button>
                </td>
            </motion.tr>
            {tag.children && tag.children.map(child => (
                <TagRow key={child.id} tag={child} level={level + 1} onEdit={onEdit} />
            ))}
        </>
    );

    // getDescendantIdsFrontend can remain local if it's specific to Tag structure with `children`
    const getDescendantIdsFrontend = (tag: Tag): number[] => {
        let ids: number[] = [];
        if (tag.children && tag.children.length > 0) {
            for (const child of tag.children) {
                ids.push(child.id);
                ids = ids.concat(getDescendantIdsFrontend(child));
            }
        }
        return ids;
    };

    const [editingTag, setEditingTag] = useState<Tag | null>(null);

    const { data, setData, post, put, processing, errors: formErrors, reset, recentlySuccessful, clearErrors } = useForm({
        id: null as number | null,
        name: '',
        slug: '',
        parent_id: '' as string | number,
        order: 0,
    });

    useEffect(() => {
        if (recentlySuccessful && !editingTag) {
            reset();
        }
        if (recentlySuccessful && editingTag) {
            setEditingTag(null);
            reset();
        }
    }, [recentlySuccessful, reset, editingTag]);

    const handleEdit = (tag: Tag) => {
        setEditingTag(tag);
        setData({
            id: tag.id,
            name: tag.name,
            slug: tag.slug,
            parent_id: tag.parent_id || '',
            order: tag.order,
        });
        clearErrors();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    
    const handleCancelEdit = () => {
        setEditingTag(null);
        reset();
        clearErrors();
    };

    const submitForm: FormEventHandler = (e) => {
        e.preventDefault();
        if (editingTag) {
            put(route('admin.tags.update', editingTag.id), {
                preserveScroll: true,
            });
        } else {
            post(route('admin.tags.store'), {
                preserveScroll: true,
            });
        }
    };

    const parentTagOptions: SearchableSelectItem[] = useMemo(() => {
        let availableTagsForDropdown = allTagsForForm;

        if (editingTag) {
            const descendantIds = getDescendantIdsFrontend(editingTag);
            const idsToExclude = [editingTag.id, ...descendantIds];
            availableTagsForDropdown = allTagsForForm.filter(
                (tag) => !idsToExclude.includes(tag.id)
            );
        }

        // Map TagOption to HierarchicalSelectableItem
        const tagsForTree = availableTagsForDropdown.map(tag => ({
            id: tag.id,
            label: tag.name, // Map 'name' to 'label' for the utility function
            parent_id: tag.parent_id !== undefined ? tag.parent_id : null,
            order: tag.order !== undefined ? tag.order : 0,
        })) as HierarchicalSelectableItem[];

        const tree = buildTreeForSelect(tagsForTree);
        return flattenTreeToSearchableOptions(tree, t('none', 'None'));

    }, [allTagsForForm, editingTag, getDescendantIdsFrontend, t]);
    
    return (
        <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
            <Head title={t('tags', 'Tags')} />
            
            <motion.div 
                className="w-full mx-auto space-y-6"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                {/* Header */}
                <motion.div 
                    className="flex items-center justify-between sticky top-0 z-20 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md py-4 px-2 rounded-b-2xl shadow-md mb-2"
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                >
                    <div className="flex items-center gap-2">
                        <TagIcon className="h-6 w-6" />
                        <h1 className="text-2xl font-bold tracking-tight">Tag Management</h1>
                    </div>
                    <Badge variant="secondary" className="rounded-full px-3 py-1 text-sm shadow-sm">
                        {displayTags.length} Tags
                    </Badge>
                </motion.div>

                <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Section 1: Create/Edit Tag Form */}
                    <motion.div 
                        className="md:col-span-1"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.5, delay: 0.1 }}
                    >
                        <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-lg">
                                    {editingTag ? (
                                        <>
                                            <Edit className="h-5 w-5" />
                                            {t('edit_tag_with_name', 'Edit Tag: {{name}}', { name: editingTag.name })}
                                        </>
                                    ) : (
                                        <>
                                            <Plus className="h-5 w-5" />
                                            {t('add_new_tag', 'Add New Tag')}
                                        </>
                                    )}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {flash && flash.success && !Object.keys(formErrors).length && (
                                    <motion.div 
                                        className="mb-4 p-3 bg-green-100 text-green-700 dark:bg-green-700 dark:text-green-100 rounded-xl"
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        transition={{ duration: 0.3 }}
                                    >
                                        {flash.success}
                                    </motion.div>
                                )}
                                <form onSubmit={submitForm} className="space-y-4">
                                    <div>
                                        <label htmlFor="tag_name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">{t('name', 'Name')}</label>
                                        <Input 
                                            type="text" id="tag_name" value={data.name} 
                                            onChange={e => setData('name', e.target.value)} 
                                            className="mt-1 block w-full rounded-full cursor-text" required
                                        />
                                        {formErrors.name && <p className="text-xs text-red-500 dark:text-red-400 mt-1">{formErrors.name}</p>}
                                    </div>
                                    <div>
                                        <label htmlFor="tag_slug" className="block text-sm font-medium text-gray-700 dark:text-gray-300">{t('slug_optional', 'Slug (optional)')}</label>
                                        <Input 
                                            type="text" id="tag_slug" value={data.slug} 
                                            onChange={e => setData('slug', e.target.value)} 
                                            className="mt-1 block w-full rounded-full cursor-text" 
                                        />
                                        {formErrors.slug && <p className="text-xs text-red-500 dark:text-red-400 mt-1">{formErrors.slug}</p>}
                                    </div>
                                    <div>
                                        <label htmlFor="tag_parent" className="block text-sm font-medium text-gray-700 dark:text-gray-300">{t('parent_tag', 'Parent Tag')}</label>
                                        <SearchableSelect
                                            id="tag_parent"
                                            value={String(data.parent_id)}
                                            onValueChange={(value) => setData('parent_id', value)}
                                            placeholder={t('select_parent_tag', 'Select parent tag...')}
                                            options={parentTagOptions}
                                            className="mt-1 rounded-full cursor-pointer"
                                        />
                                        {formErrors.parent_id && <p className="text-xs text-red-500 dark:text-red-400 mt-1">{formErrors.parent_id}</p>}
                                    </div>
                                    <div>
                                        <label htmlFor="tag_order" className="block text-sm font-medium text-gray-700 dark:text-gray-300">{t('order', 'Order')}</label>
                                        <Input 
                                            type="number" id="tag_order" value={data.order} 
                                            onChange={e => setData('order', parseInt(e.target.value) || 0)} 
                                            className="mt-1 block w-full rounded-full cursor-text" 
                                        />
                                        {formErrors.order && <p className="text-xs text-red-500 dark:text-red-400 mt-1">{formErrors.order}</p>}
                                    </div>
                                    <div className="flex gap-2 pt-4">
                                        <Button 
                                            type="submit" 
                                            disabled={processing}
                                            className="flex-1 rounded-full px-4 py-2 text-sm font-semibold shadow-lg hover:shadow-xl transition-shadow cursor-pointer"
                                        >
                                            {processing ? t('saving', 'Saving...') : (editingTag ? t('update', 'Update') : t('create', 'Create'))}
                                        </Button>
                                        {editingTag && (
                                            <Button 
                                                type="button" 
                                                variant="outline" 
                                                onClick={handleCancelEdit}
                                                className="rounded-full px-4 py-2 text-sm font-semibold shadow-lg hover:shadow-xl transition-shadow cursor-pointer"
                                            >
                                                <X className="h-4 w-4" />
                                            </Button>
                                        )}
                                    </div>
                                </form>
                            </CardContent>
                        </Card>
                    </motion.div>

                    {/* Section 2: Tags List */}
                    <motion.div 
                        className="md:col-span-2"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                    >
                        <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
                            <CardHeader>
                                <CardTitle className="text-lg">All Tags</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="overflow-x-auto">
                                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                        <thead className="bg-gray-50 dark:bg-gray-800">
                                            <tr>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                                    {t('name', 'Name')}
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                                    {t('slug', 'Slug')}
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                                    {t('parent', 'Parent')}
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                                    {t('order', 'Order')}
                                                </th>
                                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                                    {t('actions', 'Actions')}
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                                            {displayTags.map(tag => (
                                                <TagRow key={tag.id} tag={tag} onEdit={handleEdit} />
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>
                </div>
            </motion.div>
        </AppLayout>
    );
}
