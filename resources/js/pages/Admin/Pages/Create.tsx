import { useForm, Head, Link, usePage } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { FormEventHandler, useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { SearchableSelect, type SearchableSelectItem } from '@/components/ui/searchable-select';
import { useTranslation } from '@/contexts/LanguageContext';
import { motion } from 'framer-motion';

interface ContentBlockData {
    id?: number | null;
    type: string;
    content: string;
    order: number;
}

interface PageFormData {
    title: string;
    slug: string;
    status: 'draft' | 'published';
    content_blocks: ContentBlockData[];
    [key: string]: any;
}

interface CreatePageProps {
    auth: any;
    errors?: any;
    pageBuilderEnabled?: boolean;
}

const contentBlockTypeOptions: SearchableSelectItem[] = [
    { value: 'html', label: 'HTML' },
    { value: 'text', label: 'Text' },
];

const statusOptions: SearchableSelectItem[] = [
    { value: 'draft', label: 'Draft' },
    { value: 'published', label: 'Published' },
];

export default function CreatePage({ pageBuilderEnabled = false, ...props }: CreatePageProps) {
    const { t } = useTranslation();
    const { auth, errors: pagePropsErrors = {} } = usePage().props as unknown as CreatePageProps;
    
    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('dashboard', 'Dashboard'), href: route('admin.dashboard') },
        { title: t('pages', 'Pages'), href: route('admin.pages.index') },
        { title: t('create_page', 'Create Page'), href: route('admin.pages.create') },
    ];
    
    const [isSlugEditing, setIsSlugEditing] = useState(false);
    const [baseUrl, setBaseUrl] = useState('');
    const [clientErrors, setClientErrors] = useState<any>({});

    useEffect(() => {
        setBaseUrl(window.location.origin);
    }, []);

    const { data, setData, post, processing, errors } = useForm<PageFormData>({
        title: '',
        slug: '',
        status: 'draft',
        content_blocks: [{ type: 'html', content: '', order: 0 }],
    }) as any;

    const handleAddBlock = () => {
        setData('content_blocks', [
            ...data.content_blocks,
            { type: 'html', content: '', order: data.content_blocks.length },
        ]);
    };

    const handleRemoveBlock = (index: any) => {
        setData('content_blocks', data.content_blocks.filter((_: any, i: any) => i !== index));
    };

    const handleBlockChange = (index: any, field: keyof ContentBlockData, value: string | number) => {
        const updatedBlocks = data.content_blocks.map((block: any, i: any) =>
            i === index ? { ...block, [field]: value } : block
        );
        setData('content_blocks', updatedBlocks);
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

    const validate = () => {
        const errs: any = {};
        if (!data.title || data.title.trim() === '') {
            errs.title = t('title_required', 'Title is required.');
        }
        if (!data.status || (data.status !== 'draft' && data.status !== 'published')) {
            errs.status = t('status_required', 'Status is required.');
        }
        if (data.content_blocks && Array.isArray(data.content_blocks)) {
            data.content_blocks.forEach((block: any, idx: number) => {
                if (!block.type || block.type.trim() === '') {
                    errs[`content_blocks.${idx}.type`] = t('block_type_required', 'Block type is required.');
                }
                if (block.order === undefined || block.order === null || isNaN(block.order)) {
                    errs[`content_blocks.${idx}.order`] = t('block_order_required', 'Block order is required.');
                }
            });
        }
        return errs;
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        const errs = validate();
        setClientErrors(errs);
        if (Object.keys(errs).length > 0) return;
        post(route('admin.pages.store'));
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
            <Head title={t('create_page', 'Create Page')} />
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
                    <h2 className="text-2xl font-semibold mb-6 dark:text-white">{t('create_new_page', 'Create New Page')}</h2>
                    {pageBuilderEnabled && (
                        <div className="mb-4">
                            <Button variant="secondary" onClick={() => window.location.href = '/admin/pagebuilder/page/new'}>
                                Open Page Builder
                            </Button>
                        </div>
                    )}
                    <form onSubmit={submit}>
                        <div className="flex flex-col md:flex-row gap-6">
                            <div className="md:w-2/3 space-y-6">
                                <div>
                                    <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300">{t('title', 'Title')}</label>
                                    <Input type="text" id="title" value={data.title} onChange={e => setData('title', e.target.value)} className="mt-1 block w-full" />
                                    {(clientErrors.title || errors.title) && <p className="text-xs text-red-500 mt-1">{clientErrors.title || errors.title}</p>}
                                    {isSlugEditing ? (
                                        <div className="flex items-center mt-1">
                                            <span className="mr-1 text-xs text-gray-600 dark:text-gray-400">{t('permalink', 'Permalink')}:</span> <span className="text-xs text-gray-500 dark:text-gray-400 mr-1">{baseUrl}/</span>
                                            <Input
                                                type="text"
                                                value={data.slug}
                                                onChange={e => setData('slug', e.target.value)}
                                                onBlur={handleSlugEditBlur}
                                                onKeyDown={handleSlugKeyDown}
                                                className="h-7 text-xs px-2"
                                                autoFocus
                                                placeholder={t('enter_slug_here', 'enter-slug-here')}
                                            />
                                        </div>
                                    ) : (
                                        <div className="mt-1">
                                            <span className="mr-1 text-xs text-gray-600 dark:text-gray-400">{t('permalink', 'Permalink')}:</span>
                                            <button
                                                type="button"
                                                onClick={() => setIsSlugEditing(true)}
                                                className="text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 cursor-pointer focus:outline-none focus:underline"
                                            >
                                                {baseUrl}/<strong>{data.slug || t('auto_generated_or_click_to_edit', '(auto-generated or click to edit)')}</strong>
                                            </button>
                                        </div>
                                    )}
                                    {errors.slug && <p className="text-xs text-red-500 mt-1">{errors.slug}</p>}
                                </div>
                                <div className="space-y-4">
                                    <h3 className="text-lg font-medium text-gray-900 dark:text-white">{t('content_blocks', 'Content Blocks')}</h3>
                                    {data.content_blocks.map((block: any, index: any) => (
                                        <motion.div
                                            key={index}
                                            className="p-4 border border-gray-200 dark:border-neutral-700 rounded-md space-y-2"
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ duration: 0.3, delay: index * 0.08 }}
                                        >
                                            <div>
                                                <label htmlFor={`block_type_${index}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300">{t('block_type', 'Block Type')}</label>
                                                <SearchableSelect
                                                    options={contentBlockTypeOptions}
                                                    value={block.type}
                                                    onValueChange={(newValue) => handleBlockChange(index, 'type', newValue)}
                                                    placeholder={t('select_type', 'Select type...')}
                                                    triggerClassName="dark:bg-input dark:border-neutral-700"
                                                />
                                                {clientErrors[`content_blocks.${index}.type`] && <p className="text-xs text-red-500 mt-1">{clientErrors[`content_blocks.${index}.type`]}</p>}
                                            </div>
                                            <div>
                                                <label htmlFor={`block_content_${index}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300">{t('content', 'Content')}</label>
                                                <textarea id={`block_content_${index}`} value={block.content} onChange={e => handleBlockChange(index, 'content', e.target.value)} rows={5} className="mt-1 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md dark:bg-input dark:border-neutral-700 dark:text-white focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]" />
                                                {errors[`content_blocks.${index}.content` as keyof typeof errors] && <p className="text-xs text-red-500 mt-1">{errors[`content_blocks.${index}.content` as keyof typeof errors]}</p>}
                                            </div>
                                            <input type="hidden" value={block.order} onChange={e => handleBlockChange(index, 'order', parseInt(e.target.value, 10))} />
                                            {clientErrors[`content_blocks.${index}.order`] && <p className="text-xs text-red-500 mt-1">{clientErrors[`content_blocks.${index}.order`]}</p>}
                                            <Button type="button" variant="destructive" size="sm" onClick={() => handleRemoveBlock(index)}>{t('remove_block', 'Remove Block')}</Button>
                                        </motion.div>
                                    ))}
                                    <Button type="button" size="sm" onClick={handleAddBlock}>{t('add_content_block', 'Add Content Block')}</Button>
                                </div>
                                {errors.content_blocks && typeof errors.content_blocks === 'string' && <p className="text-xs text-red-500 mt-1">{errors.content_blocks}</p>}
                            </div>
                            <motion.div
                                className="md:w-1/3 space-y-6"
                                initial={{ opacity: 0, x: 30 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ duration: 0.5, delay: 0.2 }}
                            >
                                <div>
                                    <label htmlFor="status" className="block text-sm font-medium text-gray-700 dark:text-gray-300">{t('status', 'Status')}</label>
                                    <SearchableSelect
                                        options={statusOptions}
                                        value={data.status}
                                        onValueChange={(newValue) => setData('status', newValue as 'draft' | 'published')}
                                        placeholder={t('select_status', 'Select status...')}
                                        triggerClassName="dark:bg-input dark:border-neutral-700"
                                    />
                                    {(clientErrors.status || errors.status) && <p className="text-xs text-red-500 mt-1">{clientErrors.status || errors.status}</p>}
                                </div>
                                <div className="flex items-center justify-end space-x-2">
                                    <Button asChild variant="outline">
                                        <Link href={route('admin.pages.index')}>{t('cancel', 'Cancel')}</Link>
                                    </Button>
                                    <Button type="submit" disabled={processing}>{t('save_page', 'Save Page')}</Button>
                                </div>
                            </motion.div>
                        </div>
                    </form>
                </motion.div>
            </motion.div>
        </AppLayout>
    );
}
