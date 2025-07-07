import React from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Search, Edit, Trash2, ChevronRight, ChevronDown, X, Save, Tag as TagIcon } from 'lucide-react';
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

interface Tag {
    id: number;
    name: string;
    slug: string;
    description: string;
    parent_id: number | null;
    parent?: { name: string } | null;
    order: number;
    created_at: string;
    updated_at: string;
    children: Tag[];
}

interface ContentType {
    id: number;
    name: string;
    api_id: string;
    singular_name: string;
    plural_name: string;
}

interface FlatTag {
    id: number;
    name: string;
    slug: string;
    parent_id: number | null;
}

interface Props {
    contentType: ContentType;
    tags: Tag[];
    flatTags: FlatTag[];
    errors?: any;
}

export default function TagsIndex({ contentType, tags, flatTags, errors }: Props) {
    const { t } = useTranslation();
    const [searchTerm, setSearchTerm] = React.useState('');
    const [expandedTags, setExpandedTags] = React.useState<Set<number>>(new Set());
    const [isEditing, setIsEditing] = React.useState(false);
    const [editingTagId, setEditingTagId] = React.useState<number | null>(null);
    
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
        { title: t('tags', 'Tags'), href: route('admin.content-manager.tags.index', contentType.api_id) },
    ];

    // Filter tags recursively
    const filterTags = (tagList: Tag[], term: string): Tag[] => {
        return tagList.filter(tag => {
            const matchesSearch = tag.name.toLowerCase().includes(term.toLowerCase()) ||
                                 tag.slug.toLowerCase().includes(term.toLowerCase());
            
            const childrenMatch = tag.children.length > 0 ? 
                filterTags(tag.children, term).length > 0 : false;
            
            return matchesSearch || childrenMatch;
        }).map(tag => ({
            ...tag,
            children: filterTags(tag.children, term)
        }));
    };

    const filteredTags = filterTags(tags, searchTerm);

    const toggleExpanded = (tagId: number) => {
        const newExpanded = new Set(expandedTags);
        if (newExpanded.has(tagId)) {
            newExpanded.delete(tagId);
        } else {
            newExpanded.add(tagId);
        }
        setExpandedTags(newExpanded);
    };

    // Build hierarchical options for parent selection
    const buildParentOptions = (tags: FlatTag[], parentId: number | null = null, level: number = 0, excludeId?: number): FlatTag[] => {
        const options: FlatTag[] = [];
        tags.forEach(tag => {
            // Skip the tag being edited to prevent circular references
            if (excludeId && tag.id === excludeId) {
                return;
            }
            
            if (tag.parent_id === parentId) {
                options.push({
                    ...tag,
                    name: '—'.repeat(level) + ' ' + tag.name
                });
                options.push(...buildParentOptions(tags, tag.id, level + 1, excludeId));
            }
        });
        return options;
    };

    const parentOptions = buildParentOptions(flatTags, null, 0, editingTagId || undefined);

    // Convert to SearchableSelect format
    const parentSelectOptions: SearchableSelectItem[] = React.useMemo(() => {
        const tagsForTree = parentOptions.map(tag => ({
            id: tag.id,
            label: tag.name,
            parent_id: tag.parent_id,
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
        setEditingTagId(null);
        setFormData({
            name: '',
            slug: '',
            description: '',
            parent_id: '',
            order: 0,
        });
    };

    const startEdit = (tag: Tag) => {
        setIsEditing(true);
        setEditingTagId(tag.id);
        setFormData({
            name: tag.name,
            slug: tag.slug,
            description: tag.description || '',
            parent_id: tag.parent_id ? String(tag.parent_id) : '',
            order: tag.order || 0,
        });
    };

    const cancelForm = () => {
        setIsEditing(false);
        setEditingTagId(null);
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

        if (isEditing && editingTagId) {
            router.put(route('admin.content-manager.tags.update', [contentType.api_id, editingTagId]), submitData, {
                onSuccess: () => {
                    cancelForm();
                }
            });
        } else {
            router.post(route('admin.content-manager.tags.store', contentType.api_id), submitData, {
                onSuccess: () => {
                    cancelForm();
                }
            });
        }
    };

    // Recursive component to render tag rows
    const TagRow = ({ tag, level = 0 }: { tag: Tag; level?: number }) => {
        return (
            <>
                <motion.tr 
                    key={tag.id}
                    className="transition-all duration-200 hover:bg-primary/5 cursor-pointer"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ scale: 1.01 }}
                >
                    <td style={{ paddingLeft: `${level * 20}px` }} className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                        <div className="flex items-center gap-2">
                            {level > 0 ? '↳ '.repeat(level) : ''}{tag.name}
                        </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                        <Badge variant="secondary">{tag.slug}</Badge>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                        {tag.parent?.name || t('no_parent', 'No Parent')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                        {tag.order}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                        {format(new Date(tag.created_at), 'MMM d, yyyy')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => startEdit(tag)}
                            className="rounded-full p-2 hover:bg-primary/10 cursor-pointer"
                        >
                            <Edit className="h-4 w-4" />
                        </Button>
                    </td>
                </motion.tr>
                {tag.children.map(child => (
                    <TagRow key={child.id} tag={child} level={level + 1} />
                ))}
            </>
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Tags - ${contentType.plural_name}`} />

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
                        <h1 className="text-xl font-bold tracking-tight">
                            Tags for {contentType.plural_name}
                        </h1>
                    </div>
                    <Badge variant="secondary" className="rounded-full px-3 py-1 text-sm shadow-sm">
                        {flatTags.length} Tags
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
                                    {isEditing ? (
                                        <>
                                            <Edit className="h-5 w-5" />
                                            {t('edit_tag', 'Edit Tag')}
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
                                        <Label htmlFor="parent">{t('parent_tag', 'Parent Tag')}</Label>
                                        <SearchableSelect
                                            value={formData.parent_id}
                                            onValueChange={(value) => setFormData({ ...formData, parent_id: value })}
                                            placeholder={t('select_parent_tag', 'Select parent tag...')}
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
                                            placeholder={t('optional_description', 'Optional description for this tag')}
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
                                            {isEditing ? t('save_changes', 'Save Changes') : t('create_tag', 'Create Tag')}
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

                    {/* Section 2: Tags List */}
                    <motion.div 
                        className="md:col-span-2"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                    >
                        <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center justify-between">
                                    {t('all_tags', 'All Tags')}
                                    <div className="relative">
                                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                        <Input
                                            placeholder={t('search_tags', 'Search tags...')}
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
                                            {filteredTags.length === 0 ? (
                                                <tr>
                                                    <td colSpan={6} className="text-center py-8">
                                                        <p className="text-muted-foreground">
                                                            {searchTerm ? t('no_tags_found_search', 'No tags found matching your search.') : t('no_tags_found', 'No tags found.')}
                                                        </p>
                                                        <Button onClick={startCreate} className="mt-4">
                                                            <Plus className="mr-2 h-4 w-4" />
                                                            {t('create_first_tag', 'Create your first tag')}
                                                        </Button>
                                                    </td>
                                                </tr>
                                            ) : (
                                                filteredTags.map((tag) => (
                                                    <TagRow key={tag.id} tag={tag} />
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