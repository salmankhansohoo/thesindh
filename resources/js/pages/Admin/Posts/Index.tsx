import { Link, usePage, Head, router } from '@inertiajs/react';
import { useState, useCallback, useRef, useEffect } from 'react';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type User } from '@/types';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/contexts/LanguageContext';
import TabbedTable from '@/components/TabbedTable';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';
import { Trash2, Check, Plus, Minus, RotateCcw, Edit, FileMinus, FileCheck, Columns, Copy, ExternalLink } from 'lucide-react';
import { motion } from 'framer-motion';
import { debounce } from 'lodash';

interface Category {
    id: number;
    name: string;
    slug?: string; // Added slug for linking
}
interface Tag {
    id: number;
    name: string;
    slug?: string; // Added slug for linking
}
interface PostItem {
    id: number;
    title: string;
    slug: string;
    categories?: Category[];
    tags?: Tag[];
    status?: 'draft' | 'published'; // Added status field
    deleted_at?: string | null;
}

interface IndexPageProps {
    posts: {
        data: PostItem[];
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
        links: any;
    };
    tabCounts: {
        all: number;
        published: number;
        draft: number;
        trash: number;
    };
    filters: {
        search: string;
        tab: string;
        per_page: number;
    };
    auth: { user: User };
    errors: Record<string, string>;
    flash?: { success?: string; error?: string };
    pageBuilderEnabledPosts: boolean;
    [key: string]: unknown;
}

export default function PostsIndex() {
    const { t } = useTranslation();
    const { posts, auth, pageBuilderEnabledPosts, tabCounts, filters } = usePage().props as unknown as IndexPageProps;
    
    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('dashboard', 'Dashboard'), href: route('admin.dashboard') },
        { title: t('posts', 'Posts'), href: route('admin.posts.index') },
    ];

    const tabOptions = [
        { key: 'all', name: t('all', 'All'), count: tabCounts?.all ?? 0 },
        { key: 'published', name: t('published', 'Published'), count: tabCounts?.published ?? 0 },
        { key: 'draft', name: t('draft', 'Draft'), count: tabCounts?.draft ?? 0 },
        { key: 'trash', name: t('trash', 'Trash'), count: tabCounts?.trash ?? 0 },
    ];

    const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
    const [confirmBulkDeleteOpen, setConfirmBulkDeleteOpen] = useState(false);
    const [rowToDelete, setRowToDelete] = useState<any>(null);
    const [bulkIdsToDelete, setBulkIdsToDelete] = useState<number[]>([]);

    // Search state (controlled)
    const [search, setSearch] = useState(filters.search || '');

    // Debounced search handler
    const handleSearchChange = useCallback(
        debounce((value: string) => {
            router.get(route('admin.posts.index'), { ...filters, search: value, tab: filters.tab, page: 1 }, { preserveState: true, replace: true });
        }, 400),
        [filters, router]
    );

    // Keep local search in sync with filters.search (e.g. on navigation)
    useEffect(() => {
        setSearch(filters.search || '');
    }, [filters.search]);

    // Row actions
    const rowActions = (row: PostItem) => {
        const actions: any[] = [
            {
                label: t('preview', 'Preview'),
                icon: <ExternalLink className="h-4 w-4 mr-2 text-blue-600 group-hover:text-white" />, 
                onClick: () => {
                    // Generate frontend URL based on URL structure settings
                    const frontendUrl = `/blog/${row.slug}?preview=true`;
                    window.open(frontendUrl, '_blank');
                },
                className: 'text-blue-600',
            },
            {
                label: t('edit', 'Edit'),
                icon: <Edit className="h-4 w-4 mr-2 group-hover:text-white" />, 
                asLink: route('admin.posts.edit', row.id),
            },
            {
                label: t('duplicate', 'Duplicate'),
                icon: <Copy className="h-4 w-4 mr-2 text-blue-600 group-hover:text-white" />, 
                onClick: () => {
                    router.post(route('admin.posts.duplicate', row.id), {}, {
                        preserveScroll: true,
                        onSuccess: () => router.reload({ only: ['posts'] })
                    });
                },
                className: 'text-blue-600',
            },
            ...(pageBuilderEnabledPosts ? [{
                label: t('customize', 'Customize'),
                icon: <Columns className="h-4 w-4 mr-2" />,
                asLink: `/admin/pagebuilder/post/${row.id}`,
            }] : []),
        ];
        if ((filters.tab === 'trash') || row.deleted_at) {
            actions.length = 0;
            actions.push({
                label: t('restore', 'Restore'),
                icon: <RotateCcw className="h-4 w-4 mr-2 text-blue-600 group-hover:text-white" />, 
                className: 'text-blue-600',
                onClick: () => router.patch(route('admin.posts.restore', row.id), { tab: filters.tab }, { preserveScroll: true }),
            });
            actions.push({
                label: t('delete_permanently', 'Delete Permanently'),
                icon: <Trash2 className="h-4 w-4 mr-2 text-red-600 group-hover:text-white" />, 
                className: 'text-red-600',
                onClick: () => { setRowToDelete(row); setConfirmDeleteOpen(true); },
            });
            return actions;
        }
        if (row.status === 'draft') {
            actions.push({
                label: t('publish', 'Publish'),
                icon: <FileCheck className="h-4 w-4 mr-2 text-green-600 group-hover:text-white" />, 
                className: 'text-green-600',
                onClick: () => router.post(route('admin.posts.publish', row.id), { status: 'published', tab: filters.tab }, { preserveScroll: true }),
            });
        }
        if (row.status === 'draft' || row.status === 'published') {
            actions.push({
                label: t('move_to_trash', 'Move to Trash'),
                icon: <Trash2 className="h-4 w-4 mr-2 text-red-600 group-hover:text-white" />, 
                className: 'text-red-600',
                onClick: () => router.post(route('admin.posts.bulk-action'), { ids: [row.id], action: 'delete', tab: filters.tab }, { preserveScroll: true }),
            });
        }
        if (row.status === 'published') {
            actions.push({
                label: t('move_to_draft', 'Move to Draft'),
                icon: <FileMinus className="h-4 w-4 mr-2 text-yellow-600 group-hover:text-white" />, 
                className: 'text-yellow-600',
                onClick: () => router.post(route('admin.posts.update-status', row.id), { status: 'draft', tab: filters.tab }, { preserveScroll: true }),
            });
        }
        return actions;
    };

    // Bulk actions
    const bulkActions = (() => {
        if (filters.tab === 'trash') {
            return [
                {
                    label: t('restore', 'Restore'),
                    value: 'restore',
                    icon: <RotateCcw className="h-4 w-4 mr-2 text-blue-600 group-hover:text-white" />, 
                    onClick: (ids: number[]) => router.post(route('admin.posts.bulk-action'), { ids, action: 'restore', tab: filters.tab }, { preserveScroll: true }),
                    className: 'text-blue-600',
                },
                {
                    label: t('delete_permanently', 'Delete Permanently'),
                    value: 'delete_permanently',
                    icon: <Trash2 className="h-4 w-4 mr-2 text-red-600 group-hover:text-white" />, 
                    onClick: (ids: number[]) => { setBulkIdsToDelete(ids); setConfirmBulkDeleteOpen(true); },
                    className: 'text-red-600',
                },
            ];
        } else if (filters.tab === 'draft') {
            return [
                {
                    label: t('publish', 'Publish'),
                    value: 'publish',
                    icon: <FileCheck className="h-4 w-4 mr-2 text-green-600 group-hover:text-white" />, 
                    onClick: (ids: number[]) => router.post(route('admin.posts.bulk-action'), { ids, action: 'publish', tab: filters.tab }, { preserveScroll: true }),
                    className: 'text-green-600',
                },
                {
                    label: t('move_to_trash', 'Move to Trash'),
                    value: 'delete',
                    icon: <Trash2 className="h-4 w-4 mr-2 text-red-600 group-hover:text-white" />, 
                    onClick: (ids: number[]) => router.post(route('admin.posts.bulk-action'), { ids, action: 'delete', tab: filters.tab }, { preserveScroll: true }),
                    className: 'text-red-600',
                },
                {
                    label: t('duplicate', 'Duplicate'),
                    value: 'duplicate',
                    icon: <Copy className="h-4 w-4 mr-2 text-blue-600 group-hover:text-white" />, 
                    onClick: (ids: number[]) => router.post(route('admin.posts.bulk-action'), { ids, action: 'duplicate', tab: filters.tab }, { preserveScroll: true, onSuccess: () => router.reload({ only: ['posts'] }) }),
                    className: 'text-blue-600',
                },
            ];
        } else if (filters.tab === 'published') {
            return [
                {
                    label: t('move_to_draft', 'Move to Draft'),
                    value: 'draft',
                    icon: <FileMinus className="h-4 w-4 mr-2 text-yellow-600 group-hover:text-white" />, 
                    onClick: (ids: number[]) => router.post(route('admin.posts.bulk-action'), { ids, action: 'draft', tab: filters.tab }, { preserveScroll: true }),
                    className: 'text-yellow-600',
                },
                {
                    label: t('move_to_trash', 'Move to Trash'),
                    value: 'delete',
                    icon: <Trash2 className="h-4 w-4 mr-2 text-red-600 group-hover:text-white" />, 
                    onClick: (ids: number[]) => router.post(route('admin.posts.bulk-action'), { ids, action: 'delete', tab: filters.tab }, { preserveScroll: true }),
                    className: 'text-red-600',
                },
                {
                    label: t('duplicate', 'Duplicate'),
                    value: 'duplicate',
                    icon: <Copy className="h-4 w-4 mr-2 text-blue-600 group-hover:text-white" />, 
                    onClick: (ids: number[]) => router.post(route('admin.posts.bulk-action'), { ids, action: 'duplicate', tab: filters.tab }, { preserveScroll: true, onSuccess: () => router.reload({ only: ['posts'] }) }),
                    className: 'text-blue-600',
                },
            ];
        } else if (filters.tab === 'all') {
            return [
                {
                    label: t('move_to_draft', 'Move to Draft'),
                    value: 'draft',
                    icon: <FileMinus className="h-4 w-4 mr-2 text-yellow-600 group-hover:text-white" />, 
                    onClick: (ids: number[]) => router.post(route('admin.posts.bulk-action'), { ids, action: 'draft', tab: filters.tab }, { preserveScroll: true }),
                    className: 'text-yellow-600',
                },
                {
                    label: t('move_to_trash', 'Move to Trash'),
                    value: 'delete',
                    icon: <Trash2 className="h-4 w-4 mr-2 text-red-600 group-hover:text-white" />, 
                    onClick: (ids: number[]) => router.post(route('admin.posts.bulk-action'), { ids, action: 'delete', tab: filters.tab }, { preserveScroll: true }),
                    className: 'text-red-600',
                },
                {
                    label: t('duplicate', 'Duplicate'),
                    value: 'duplicate',
                    icon: <Copy className="h-4 w-4 mr-2 text-blue-600 group-hover:text-white" />, 
                    onClick: (ids: number[]) => router.post(route('admin.posts.bulk-action'), { ids, action: 'duplicate', tab: filters.tab }, { preserveScroll: true, onSuccess: () => router.reload({ only: ['posts'] }) }),
                    className: 'text-blue-600',
                },
            ];
        } else {
            return [];
        }
    })();

    // Confirmation dialog handlers
    const handleConfirmDelete = () => {
        if (rowToDelete) {
            router.delete(route('admin.posts.forceDelete', rowToDelete.id), { data: { tab: filters.tab }, preserveScroll: true });
            setConfirmDeleteOpen(false);
            setRowToDelete(null);
        }
    };
    const handleConfirmBulkDelete = () => {
        if (bulkIdsToDelete.length > 0) {
            router.post(route('admin.posts.bulk-action'), { ids: bulkIdsToDelete, action: 'delete_permanently', tab: filters.tab }, { preserveScroll: true });
            setConfirmBulkDeleteOpen(false);
            setBulkIdsToDelete([]);
        }
    };

    // Handlers for tab, search, and pagination
    const handleTabChange = (tab: string) => {
        router.get(route('admin.posts.index'), { ...filters, tab, page: 1 }, { preserveState: true, replace: true });
    };
    const handlePageChange = (page: number) => {
        router.get(route('admin.posts.index'), { ...filters, page }, { preserveState: true, replace: true });
    };
    const handlePerPageChange = (perPage: number) => {
        router.get(route('admin.posts.index'), { ...filters, per_page: perPage, page: 1 }, { preserveState: true, replace: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
            <Head title={t('posts', 'Posts')} />
            <motion.div 
                className="w-full mx-auto space-y-6"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                {/* Title, Description, and Create Button Row */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 px-2 pt-2 pb-0">
                    <div className="space-y-1">
                        <h1 className="text-2xl font-bold tracking-tight">{t('posts_list', 'Posts List')}</h1>
                        <p className="text-xs text-muted-foreground">Manage your blog posts and content</p>
                    </div>
                    <Button asChild className="rounded-full shadow-lg cursor-pointer hover:shadow-xl transition-shadow">
                        <Link href={route('admin.posts.create')}>
                            <Plus className="h-4 w-4 mr-2" />
                            {t('create_new_post', 'Create New Post')}
                        </Link>
                    </Button>
                </div>
                <div className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
                    <TabbedTable
                        data={posts.data}
                        columns={[
                            {
                                label: t('title', 'Title'),
                                render: (row: PostItem) => <span className="font-medium text-sm">{row.title}</span>,
                            },
                            {
                                label: t('slug', 'Slug'),
                                render: (row: PostItem) => <span className="text-xs text-muted-foreground font-mono">{row.slug}</span>,
                            },
                            {
                                label: t('categories', 'Categories'),
                                render: (row: PostItem) => (
                                    <div className="flex flex-wrap gap-1">
                                        {row.categories && row.categories.length > 0 ? (
                                            row.categories.map(cat => (
                                                <Link 
                                                    key={cat.id} 
                                                    href={route('admin.categories.show', cat.id)}
                                                    className="px-2 py-0.5 text-xs bg-blue-100/80 text-blue-800 rounded-full hover:bg-blue-200/80 dark:bg-blue-700/80 dark:text-blue-100 dark:hover:bg-blue-600/80 transition-colors cursor-pointer shadow-sm"
                                                >
                                                    {cat.name}
                                                </Link>
                                            ))
                                        ) : (
                                            <span className="text-xs text-muted-foreground">{t('not_available', 'N/A')}</span>
                                        )}
                                    </div>
                                ),
                            },
                            {
                                label: t('tags', 'Tags'),
                                render: (row: PostItem) => (
                                    <div className="flex flex-wrap gap-1">
                                        {row.tags && row.tags.length > 0 ? (
                                            row.tags.map(tag => (
                                                <Link 
                                                    key={tag.id} 
                                                    href={route('admin.tags.show', tag.id)}
                                                    className="px-2 py-0.5 text-xs bg-gray-100/80 text-gray-800 rounded-full hover:bg-gray-200/80 dark:bg-gray-700/80 dark:text-gray-100 dark:hover:bg-gray-600/80 transition-colors cursor-pointer shadow-sm"
                                                >
                                                    {tag.name}
                                                </Link>
                                            ))
                                        ) : (
                                            <span className="text-xs text-muted-foreground">{t('not_available', 'N/A')}</span>
                                        )}
                                    </div>
                                ),
                            },
                            {
                                label: t('status', 'Status'),
                                render: (row: PostItem) => (
                                    <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full shadow-sm transition-colors cursor-default ${
                                        row.status === 'published'
                                            ? 'bg-green-100/80 text-green-800 dark:bg-green-700/80 dark:text-green-100'
                                            : 'bg-yellow-100/80 text-yellow-800 dark:bg-yellow-600/80 dark:text-yellow-100'
                                    }`}>
                                        {row.status ? t(row.status.toLowerCase(), row.status.charAt(0).toUpperCase() + row.status.slice(1)) : t('not_available', 'N/A')}
                                    </span>
                                ),
                            },
                        ]}
                        rowActions={rowActions}
                        tabs={tabOptions}
                        activeTab={filters.tab}
                        onTabChange={handleTabChange}
                        bulkActions={bulkActions}
                        pagination={{
                            currentPage: posts.current_page,
                            lastPage: posts.last_page,
                            perPage: posts.per_page,
                            total: posts.total,
                            links: posts.links,
                        }}
                        onPageChange={handlePageChange}
                        onPerPageChange={handlePerPageChange}
                        selectable={true}
                        searchValue={search}
                        onSearchChange={handleSearchChange}
                    />
                </div>
            </motion.div>
            {/* Single delete confirmation dialog */}
            <AlertDialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
                <AlertDialogContent className="bg-white/95 dark:bg-neutral-900/95 backdrop-blur-sm rounded-2xl shadow-2xl">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-lg">{t('confirm_delete_permanently', 'Delete Permanently?')}</AlertDialogTitle>
                        <AlertDialogDescription className="text-sm">
                            {t('delete_permanently_warning', 'This action cannot be undone. This will permanently delete the post.')}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-full">{t('cancel', 'Cancel')}</AlertDialogCancel>
                        <AlertDialogAction onClick={handleConfirmDelete} className="bg-red-600 hover:bg-red-700 rounded-full shadow-lg">
                            {t('delete_permanently', 'Delete Permanently')}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            {/* Bulk delete confirmation dialog */}
            <AlertDialog open={confirmBulkDeleteOpen} onOpenChange={setConfirmBulkDeleteOpen}>
                <AlertDialogContent className="bg-white/95 dark:bg-neutral-900/95 backdrop-blur-sm rounded-2xl shadow-2xl">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-lg">{t('confirm_bulk_delete_permanently', 'Delete Selected Permanently?')}</AlertDialogTitle>
                        <AlertDialogDescription className="text-sm">
                            {t('bulk_delete_permanently_warning', 'This action cannot be undone. This will permanently delete the selected posts.')}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-full">{t('cancel', 'Cancel')}</AlertDialogCancel>
                        <AlertDialogAction onClick={handleConfirmBulkDelete} className="bg-red-600 hover:bg-red-700 rounded-full shadow-lg">
                            {t('delete_permanently', 'Delete Permanently')}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </AppLayout>
    );
}
