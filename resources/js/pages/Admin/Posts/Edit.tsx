import { useForm, usePage, Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { FormEventHandler, useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { SearchableSelect, type SearchableSelectItem } from '@/components/ui/searchable-select';
import { motion } from 'framer-motion';

interface ContentBlockData {
    id?: number | null;
    type: string;
    content: string;
    order: number;
}
interface Category { id: number; name: string; }
interface Tag { id: number; name: string; }

interface PostItem {
    id: number;
    title: string;
    slug: string;
    status: 'draft' | 'published';
    categories: Category[];
    tags: Tag[];
    content_blocks: ContentBlockData[];
    user_id: number;
}

interface EditPostProps {
    post: PostItem;
    categories: Category[];
    tags: Tag[];
    auth: any;
    errors: any;
}

const contentBlockTypeOptions: SearchableSelectItem[] = [
    { value: 'html', label: 'HTML' },
    { value: 'text', label: 'Text' },
];

const statusOptions: SearchableSelectItem[] = [
    { value: 'draft', label: 'Draft' },
    { value: 'published', label: 'Published' },
];

export default function EditPost() {
    const { post: postData, categories: allCategories, tags: allTags, auth } = usePage<EditPostProps>().props;
    const [isSlugEditing, setIsSlugEditing] = useState(false);
    const [baseUrl, setBaseUrl] = useState('');

    useEffect(() => {
        setBaseUrl(window.location.origin);
    }, []);

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: route('admin.dashboard') },
        { title: 'Posts', href: route('admin.posts.index') },
        { title: `Edit: ${postData.title}`, href: route('admin.posts.edit', postData.id) },
    ];
    
    const { data, setData, put, processing, errors } = useForm({
        title: postData.title || '',
        slug: postData.slug || '',
        status: postData.status || 'draft',
        category_ids: postData.categories?.map(c => c.id) || [],
        tag_ids: postData.tags?.map(t => t.id) || [],
        content_blocks: postData.content_blocks || [{ type: 'html', content: '', order: 0 }],
    });

    const handleAddBlock = () => {
        setData('content_blocks', [
            ...data.content_blocks,
            { id: null, type: 'html', content: '', order: data.content_blocks.length },
        ]);
    };

    const handleRemoveBlock = (index: number) => {
        setData('content_blocks', data.content_blocks.filter((_, i) => i !== index));
    };

    const handleBlockChange = (index: number, field: keyof ContentBlockData, value: string | number) => {
        const updatedBlocks = data.content_blocks.map((block, i) =>
            i === index ? { ...block, [field]: value } : block
        );
        setData('content_blocks', updatedBlocks);
    };

    const handleTagChange = (tagId: string | number) => {
        const newTagIds = data.tag_ids.includes(tagId)
            ? data.tag_ids.filter(id => id !== tagId)
            : [...data.tag_ids, tagId];
        setData('tag_ids', newTagIds);
    };

    const handleCategoryChange = (categoryId: string | number) => {
        const newCategoryIds = data.category_ids.includes(categoryId)
            ? data.category_ids.filter(id => id !== categoryId)
            : [...data.category_ids, categoryId];
        setData('category_ids', newCategoryIds);
    };

    const handleSlugEditBlur = () => {
        setIsSlugEditing(false);
    };

    const handleSlugKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            setIsSlugEditing(false);
        }
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        const payload = {
            ...data,
        };

        put(route('admin.posts.update', postData.id), payload as any);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs} user={auth.user}>
            <Head title={`Edit Post: ${postData.title}`} />
            <motion.div
                className="w-full"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                <motion.div
                    className="bg-white dark:bg-neutral-900 overflow-hidden shadow-sm sm:rounded-lg p-6"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                >
                    <h2 className="text-2xl font-semibold mb-6 dark:text-white">Edit Post: {postData.title}</h2>
                    <form onSubmit={submit}>
                        <div className="flex flex-col md:flex-row gap-6">
                            {/* Column 1: Main Content */}
                            <div className="md:w-2/3 space-y-6">
                                <div>
                                    <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Title</label>
                                    <Input type="text" id="title" value={data.title} onChange={e => setData('title', e.target.value)} className="mt-1 block w-full" />
                                    {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title}</p>}
                                
                                    {isSlugEditing ? (
                                        <div className="flex items-center">
                                            <span className="text-sm text-gray-500 dark:text-gray-400 mr-1">{baseUrl}/posts/</span>
                                            <Input
                                                type="text"
                                                value={data.slug}
                                                onChange={e => setData('slug', e.target.value)}
                                                onBlur={handleSlugEditBlur}
                                                onKeyDown={handleSlugKeyDown}
                                                className="h-8 text-sm"
                                                autoFocus
                                            />
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => setIsSlugEditing(true)}
                                            className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 cursor-pointer focus:outline-none focus:underline"
                                        >
                                            {baseUrl}/posts/<strong>{data.slug || '(click to edit slug)'}</strong>
                                        </button>
                                    )}
                                    {errors.slug && <p className="text-xs text-red-500 mt-1">{errors.slug}</p>}
                                </div>
                                
                                <div className="space-y-4">
                                    <h3 className="text-lg font-medium text-gray-900 dark:text-white">Content Blocks</h3>
                                    {data.content_blocks.map((block, index) => (
                                        <motion.div
                                            key={block.id || `new-${index}`}
                                            className="p-4 border border-gray-200 dark:border-neutral-700 rounded-md space-y-2"
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ duration: 0.3, delay: index * 0.08 }}
                                        >
                                            <input type="hidden" value={block.id || ''} />
                                            <div>
                                                <label htmlFor={`block_type_${index}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300">Block Type</label>
                                                <SearchableSelect
                                                    id={`block_type_${index}`}
                                                    options={contentBlockTypeOptions}
                                                    value={block.type}
                                                    onValueChange={(newValue) => handleBlockChange(index, 'type', newValue)}
                                                    placeholder="Select type..."
                                                    triggerClassName="dark:bg-input dark:border-neutral-700"
                                                />
                                            </div>
                                            <div>
                                                <label htmlFor={`block_content_${index}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300">Content</label>
                                                <textarea id={`block_content_${index}`} value={block.content} onChange={e => handleBlockChange(index, 'content', e.target.value)} rows={5} className="mt-1 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md dark:bg-input dark:border-neutral-700 dark:text-white focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]" />
                                                {errors[`content_blocks.${index}.content`] && <p className="text-xs text-red-500 mt-1">{errors[`content_blocks.${index}.content`]}</p>}
                                            </div>
                                            <input type="hidden" value={block.order} onChange={e => handleBlockChange(index, 'order', parseInt(e.target.value,10))} />
                                            <Button type="button" variant="destructive" size="sm" onClick={() => handleRemoveBlock(index)}>Remove Block</Button>
                                        </motion.div>
                                    ))}
                                    <Button type="button" size="sm" onClick={handleAddBlock}>Add Content Block</Button>
                                </div>
                                {errors.content_blocks && typeof errors.content_blocks === 'string' && <p className="text-xs text-red-500 mt-1">{errors.content_blocks}</p>}
                            </div>

                            {/* Column 2: Sidebar/Meta */}
                            <motion.div
                                className="md:w-1/3 space-y-6"
                                initial={{ opacity: 0, x: 30 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ duration: 0.5, delay: 0.2 }}
                            >
                                <div>
                                    <label htmlFor="status" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Status</label>
                                    <SearchableSelect
                                        id="status"
                                        options={statusOptions}
                                        value={data.status}
                                        onValueChange={(newValue) => setData('status', newValue as 'draft' | 'published')}
                                        placeholder="Select status..."
                                        triggerClassName="dark:bg-input dark:border-neutral-700"
                                    />
                                    {errors.status && <p className="text-xs text-red-500 mt-1">{errors.status}</p>}
                                </div>

                                <div className="flex items-center justify-end space-x-2">
                                    <Button asChild variant="outline">
                                        <Link href={route('admin.posts.index')}>Cancel</Link>
                                    </Button>
                                    <Button type="submit" disabled={processing}>Update Post</Button>
                                </div>
                                
                                {/* Categories Card */}
                                <div className="p-4 border border-gray-200 dark:border-neutral-700 rounded-md">
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Categories</label>
                                    <div className="space-y-2 max-h-60 overflow-y-auto">
                                        {allCategories.map(category => (
                                            <div key={category.id} className="flex items-center">
                                                <Checkbox
                                                    id={`category-${category.id}`}
                                                    checked={data.category_ids.includes(category.id)}
                                                    onCheckedChange={() => handleCategoryChange(category.id)}
                                                />
                                                <label htmlFor={`category-${category.id}`} className="ml-3 block text-sm text-gray-900 dark:text-gray-200">{category.name}</label>
                                            </div>
                                        ))}
                                    </div>
                                    {errors.category_ids && <p className="text-xs text-red-500 mt-1">{errors.category_ids}</p>}
                                </div>

                                {/* Tags Card */}
                                <div className="p-4 border border-gray-200 dark:border-neutral-700 rounded-md">
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Tags</label>
                                    <div className="space-y-2 max-h-60 overflow-y-auto">
                                        {allTags.map(tag => (
                                            <div key={tag.id} className="flex items-center">
                                                <Checkbox
                                                    id={`tag-${tag.id}`}
                                                    checked={data.tag_ids.includes(tag.id)}
                                                    onCheckedChange={() => handleTagChange(tag.id)}
                                                />
                                                <label htmlFor={`tag-${tag.id}`} className="ml-3 block text-sm text-gray-900 dark:text-gray-200">{tag.name}</label>
                                            </div>
                                        ))}
                                    </div>
                                    {errors.tags && <p className="text-xs text-red-500 mt-1">{errors.tags}</p>}
                                </div>
                            </motion.div>
                        </div>
                    </form>
                </motion.div>
            </motion.div>
        </AppLayout>
    );
}
