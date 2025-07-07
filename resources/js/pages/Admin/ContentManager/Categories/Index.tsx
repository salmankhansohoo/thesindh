import React from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Search, Edit, Trash2, ChevronRight, ChevronDown, X, Save, FolderOpen } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import InputError from '@/components/ui/InputError';
import { SearchableSelect, type SearchableSelectItem } from '@/components/ui/searchable-select';
import { motion } from 'framer-motion';
import { useTranslation } from '@/contexts/LanguageContext';
import { 
    buildTreeForSelect, 
    flattenTreeToSearchableOptions, 
    type HierarchicalSelectableItem 
} from '@/lib/hierarchicalSelectUtils';

interface Category {
    id: number;
    name: string;
    slug: string;
    description: string;
    parent_id: number | null;
    parent?: { name: string } | null;
    order: number;
    created_at: string;
    updated_at: string;
    children: Category[];
}

interface ContentType {
    id: number;
    name: string;
    api_id: string;
    singular_name: string;
    plural_name: string;
}

interface FlatCategory {
    id: number;
    name: string;
    slug: string;
    parent_id: number | null;
}

interface Props {
    contentType: ContentType;
    categories: Category[];
    flatCategories: FlatCategory[];
    errors?: any;
}

export default function CategoriesIndex({ contentType, categories, flatCategories, errors }: Props) {
    const { t } = useTranslation();
    const [searchTerm, setSearchTerm] = React.useState('');
    const [expandedCategories, setExpandedCategories] = React.useState<Set<number>>(new Set());
    const [isEditing, setIsEditing] = React.useState(false);
    const [editingCategoryId, setEditingCategoryId] = React.useState<number | null>(null);
    
    // Form state
    const [formData, setFormData] = React.useState({
        name: '',
        slug: '',
        description: '',
        parent_id: '',
        order: 0,
    });

    const breadcrumbs = [
        { title: t('dashboard', 'Dashboard'), href: route('admin.dashboard') },
        { title: contentType.plural_name, href: route('admin.content-manager.index', contentType.api_id) },
        { title: t('categories', 'Categories'), href: route('admin.content-manager.categories.index', contentType.api_id) },
    ];

    // Filter categories recursively
    const filterCategories = (cats: Category[], term: string): Category[] => {
        return cats.filter(category => {
            const matchesSearch = category.name.toLowerCase().includes(term.toLowerCase()) ||
                                 category.slug.toLowerCase().includes(term.toLowerCase());
            
            const childrenMatch = category.children.length > 0 ? 
                filterCategories(category.children, term).length > 0 : false;
            
            return matchesSearch || childrenMatch;
        }).map(category => ({
            ...category,
            children: filterCategories(category.children, term)
        }));
    };

    const filteredCategories = filterCategories(categories, searchTerm);

    const toggleExpanded = (categoryId: number) => {
        const newExpanded = new Set(expandedCategories);
        if (newExpanded.has(categoryId)) {
            newExpanded.delete(categoryId);
        } else {
            newExpanded.add(categoryId);
        }
        setExpandedCategories(newExpanded);
    };

    // Build hierarchical options for parent selection
    const buildParentOptions = (categories: FlatCategory[], parentId: number | null = null, level: number = 0, excludeId?: number): FlatCategory[] => {
        const options: FlatCategory[] = [];
        categories.forEach(category => {
            // Skip the category being edited to prevent circular references
            if (excludeId && category.id === excludeId) {
                return;
            }
            
            if (category.parent_id === parentId) {
                options.push({
                    ...category,
                    name: '—'.repeat(level) + ' ' + category.name
                });
                options.push(...buildParentOptions(categories, category.id, level + 1, excludeId));
            }
        });
        return options;
    };

    const parentOptions = buildParentOptions(flatCategories, null, 0, editingCategoryId || undefined);

    // Convert to SearchableSelect format
    const parentSelectOptions: SearchableSelectItem[] = React.useMemo(() => {
        const tagsForTree = parentOptions.map(category => ({
            id: category.id,
            label: category.name,
            parent_id: category.parent_id,
            order: 0,
        })) as HierarchicalSelectableItem[];

        const tree = buildTreeForSelect(tagsForTree);
        return flattenTreeToSearchableOptions(tree, t('no_parent', 'No Parent'));
    }, [parentOptions, t]);

    const handleNameChange = (name: string) => {
        const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
        setFormData(prev => ({
            ...prev,
            name,
            slug: slug
        }));
    };

    const startCreate = () => {
        setIsEditing(false);
        setEditingCategoryId(null);
        setFormData({
            name: '',
            slug: '',
            description: '',
            parent_id: '',
            order: 0,
        });
    };

    const startEdit = (category: Category) => {
        setIsEditing(true);
        setEditingCategoryId(category.id);
        setFormData({
            name: category.name,
            slug: category.slug,
            description: category.description || '',
            parent_id: category.parent_id ? String(category.parent_id) : '',
            order: category.order || 0,
        });
    };

    const cancelForm = () => {
        setIsEditing(false);
        setEditingCategoryId(null);
        setFormData({
            name: '',
            slug: '',
            description: '',
            parent_id: '',
            order: 0,
        });
    };

    const submitForm = (e: React.FormEvent) => {
        e.preventDefault();
        const submitData = {
            ...formData,
            parent_id: formData.parent_id || null,
            order: parseInt(formData.order.toString()) || 0,
        };

        if (isEditing && editingCategoryId) {
            router.put(route('admin.content-manager.categories.update', [contentType.api_id, editingCategoryId]), submitData, {
                onSuccess: () => {
                    cancelForm();
                }
            });
        } else {
            router.post(route('admin.content-manager.categories.store', contentType.api_id), submitData, {
                onSuccess: () => {
                    cancelForm();
                }
            });
        }
    };

    // Recursive component to render category rows
    const CategoryRow = ({ category, level = 0 }: { category: Category; level?: number }) => {
        return (
            <>
                <motion.tr 
                    key={category.id}
                    className="transition-all duration-200 hover:bg-primary/5 cursor-pointer"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ scale: 1.01 }}
                >
                    <td style={{ paddingLeft: `${level * 20}px` }} className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                        <div className="flex items-center gap-2">
                            {level > 0 ? '↳ '.repeat(level) : ''}{category.name}
                        </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                        <Badge variant="secondary">{category.slug}</Badge>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                        {category.parent?.name || t('no_parent', 'No Parent')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                        {category.order}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                        {format(new Date(category.created_at), 'MMM d, yyyy')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => startEdit(category)}
                            className="rounded-full p-2 hover:bg-primary/10 cursor-pointer"
                        >
                            <Edit className="h-4 w-4" />
                        </Button>
                    </td>
                </motion.tr>
                {category.children.map(child => (
                    <CategoryRow key={child.id} category={child} level={level + 1} />
                ))}
            </>
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Categories - ${contentType.plural_name}`} />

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
                        <FolderOpen className="h-6 w-6" />
                        <h1 className="text-xl font-bold tracking-tight">
                            Categories for {contentType.plural_name}
                        </h1>
                    </div>
                    <Badge variant="secondary" className="rounded-full px-3 py-1 text-sm shadow-sm">
                        {flatCategories.length} Categories
                    </Badge>
                </motion.div>

                <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Section 1: Create/Edit Category Form */}
                    <motion.div 
                        className="md:col-span-1"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.5, delay: 0.1 }}
                    >
                        <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-lg">
                                    {isEditing ? (
                                        <>
                                            <Edit className="h-5 w-5" />
                                            {t('edit_category', 'Edit Category')}
                                        </>
                                    ) : (
                                        <>
                                            <Plus className="h-5 w-5" />
                                            {t('add_new_category', 'Add New Category')}
                                        </>
                                    )}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <form onSubmit={submitForm} className="space-y-4">
                                    <div>
                                        <Label htmlFor="name">{t('name', 'Name')} *</Label>
                                        <Input
                                            id="name"
                                            value={formData.name}
                                            onChange={(e) => handleNameChange(e.target.value)}
                                            placeholder="e.g., Technology"
                                            className="mt-1 rounded-full"
                                            required
                                        />
                                        <InputError message={errors?.name} />
                                    </div>

                                    <div>
                                        <Label htmlFor="slug">{t('slug', 'Slug')}</Label>
                                        <Input
                                            id="slug"
                                            value={formData.slug}
                                            onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                                            placeholder="e.g., technology"
                                            className="mt-1 rounded-full"
                                        />
                                        <InputError message={errors?.slug} />
                                        <p className="text-xs text-muted-foreground mt-1">
                                            {t('slug_auto_generated', 'The slug will be auto-generated from the name if left empty')}
                                        </p>
                                    </div>

                                    <div>
                                        <Label htmlFor="parent">{t('parent_category', 'Parent Category')}</Label>
                                        <SearchableSelect
                                            value={formData.parent_id}
                                            onValueChange={(value) => setFormData({ ...formData, parent_id: value })}
                                            placeholder={t('select_parent_category', 'Select parent category...')}
                                            options={parentSelectOptions}
                                        />
                                        <InputError message={errors?.parent_id} />
                                    </div>

                                    <div>
                                        <Label htmlFor="order">{t('order', 'Display Order')}</Label>
                                        <Input
                                            id="order"
                                            type="number"
                                            value={formData.order}
                                            onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) || 0 })}
                                            placeholder="0"
                                            min="0"
                                            className="mt-1 rounded-full"
                                        />
                                        <InputError message={errors?.order} />
                                    </div>

                                    <div>
                                        <Label htmlFor="description">{t('description', 'Description')}</Label>
                                        <Textarea
                                            id="description"
                                            value={formData.description}
                                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                            placeholder={t('optional_description', 'Optional description for this category')}
                                            rows={3}
                                            className="mt-1 rounded-xl"
                                        />
                                        <InputError message={errors?.description} />
                                    </div>

                                    <div className="flex gap-2 pt-4">
                                        <Button 
                                            type="submit"
                                            className="flex-1 rounded-full px-4 py-2 text-sm font-semibold shadow-lg hover:shadow-xl transition-shadow"
                                        >
                                            <Save className="mr-2 h-4 w-4" />
                                            {isEditing ? t('save_changes', 'Save Changes') : t('create_category', 'Create Category')}
                                        </Button>
                                        {isEditing && (
                                            <Button 
                                                type="button" 
                                                variant="outline" 
                                                onClick={cancelForm}
                                                className="rounded-full px-4 py-2 text-sm font-semibold shadow-lg hover:shadow-xl transition-shadow"
                                            >
                                                <X className="h-4 w-4" />
                                            </Button>
                                        )}
                                    </div>
                                </form>
                            </CardContent>
                        </Card>
                    </motion.div>

                    {/* Section 2: Categories List */}
                    <motion.div 
                        className="md:col-span-2"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                    >
                        <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center justify-between">
                                    {t('all_categories', 'All Categories')}
                                    <div className="relative">
                                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                        <Input
                                            placeholder={t('search_categories', 'Search categories...')}
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            className="pl-10 rounded-full"
                                        />
                                    </div>
                                </CardTitle>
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
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                                    {t('created', 'Created')}
                                                </th>
                                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                                    {t('actions', 'Actions')}
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                                            {filteredCategories.length === 0 ? (
                                                <tr>
                                                    <td colSpan={6} className="text-center py-8">
                                                        <p className="text-muted-foreground">
                                                            {searchTerm ? t('no_categories_found_search', 'No categories found matching your search.') : t('no_categories_found', 'No categories found.')}
                                                        </p>
                                                        <Button onClick={startCreate} className="mt-4">
                                                            <Plus className="mr-2 h-4 w-4" />
                                                            {t('create_first_category', 'Create your first category')}
                                                        </Button>
                                                    </td>
                                                </tr>
                                            ) : (
                                                filteredCategories.map((category) => (
                                                    <CategoryRow key={category.id} category={category} />
                                                ))
                                            )}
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