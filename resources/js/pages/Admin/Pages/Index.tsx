import { Link, usePage, Head, router } from '@inertiajs/react';
import { useState, useCallback } from 'react';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Button } from '@/components/ui/button'; // Import Button component
import { useTranslation } from '@/contexts/LanguageContext';
import TabbedTable from '@/components/TabbedTable';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';
import { Trash2, Check, Plus, Minus, RotateCcw, Edit, FileMinus, FileCheck, Columns, Copy, ExternalLink } from 'lucide-react';
import { motion } from 'framer-motion';

interface PageItem {
    id: number;
    title: string;
    slug: string;
    // Add other relevant fields if needed, e.g., status
    status?: 'draft' | 'published'; 
}

interface IndexPageProps {
    pages: {
        data: PageItem[];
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
    auth: any;
    errors: Record<string, string>;
    flash?: { success?: string; error?: string };
    pageBuilderEnabledPages: boolean;
    [key: string]: unknown;
}

export default function PagesIndex() {
    const { t } = useTranslation();
    const { pages, auth, pageBuilderEnabledPages, tabCounts, filters } = usePage().props as unknown as IndexPageProps;
    
    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('dashboard', 'Dashboard'), href: route('admin.dashboard') },
        { title: t('pages', 'Pages'), href: route('admin.pages.index') },
    ];

    const tabOptions = [
        { key: 'all', name: t('all', 'All'), count: tabCounts.all },
        { key: 'published', name: t('published', 'Published'), count: tabCounts.published },
        { key: 'draft', name: t('draft', 'Draft'), count: tabCounts.draft },
        { key: 'trash', name: t('trash', 'Trash'), count: tabCounts.trash },
    ];

    const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
    const [confirmBulkDeleteOpen, setConfirmBulkDeleteOpen] = useState(false);
    const [rowToDelete, setRowToDelete] = useState<any>(null);
    const [bulkIdsToDelete, setBulkIdsToDelete] = useState<number[]>([]);

    // Row actions
    const rowActions = (row: PageItem) => {
        const actions: any[] = [
            {
                label: t('preview', 'Preview'),
                icon: <ExternalLink className="h-4 w-4 mr-2 text-blue-600 group-hover:text-white" />, 
                onClick: () => {
                    // Generate frontend URL based on URL structure settings
                    const frontendUrl = `/${row.slug}?preview=true`;
                    window.open(frontendUrl, '_blank');
                },
                className: 'text-blue-600',
            },
            {
                label: t('edit', 'Edit'),
                icon: <Edit className="h-4 w-4 mr-2 group-hover:text-white" />, 
                asLink: route('admin.pages.edit', row.id),
            },
            {
                label: t('duplicate', 'Duplicate'),
                icon: <Copy className="h-4 w-4 mr-2 text-blue-600 group-hover:text-white" />, 
                onClick: () => {
                    router.post(route('admin.pages.duplicate', row.id), {}, {
                        preserveScroll: true,
                        onSuccess: () => router.reload({ only: ['pages'] })
                    });
                },
                className: 'text-blue-600',
            },
            ...(pageBuilderEnabledPages ? [{
                label: t('customize', 'Customize'),
                icon: <Columns className="h-4 w-4 mr-2 group-hover:text-white" />,
                asLink: `/admin/pagebuilder/page/${row.id}`,
            }] : []),
        ];
        if ((filters.tab === 'trash') || (row as any).deleted_at) {
            actions.length = 0;
            actions.push({
                label: t('restore', 'Restore'),
                icon: <RotateCcw className="h-4 w-4 mr-2 text-blue-600 group-hover:text-white" />, 
                className: 'text-blue-600',
                onClick: () => router.post(route('admin.pages.restore', row.id), { tab: filters.tab }, { preserveScroll: true }),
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
                onClick: () => router.post(route('admin.pages.publish', row.id), { tab: filters.tab }, { preserveScroll: true }),
            });
        }
        if (row.status === 'draft' || row.status === 'published') {
            actions.push({
                label: t('move_to_trash', 'Move to Trash'),
                icon: <Trash2 className="h-4 w-4 mr-2 text-red-600 group-hover:text-white" />, 
                className: 'text-red-600',
                onClick: () => router.post(route('admin.pages.bulk-action'), { ids: [row.id], action: 'delete', tab: filters.tab }, { preserveScroll: true }),
            });
        }
        if (row.status === 'published') {
            actions.push({
                label: t('move_to_draft', 'Move to Draft'),
                icon: <FileMinus className="h-4 w-4 mr-2 text-yellow-600 group-hover:text-white" />, 
                className: 'text-yellow-600',
                onClick: () => router.post(route('admin.pages.draft', { id: row.id }), { status: 'draft', tab: filters.tab }, { preserveScroll: true }),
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
                    onClick: (ids: number[]) => router.post(route('admin.pages.bulk-action'), { ids, action: 'restore', tab: filters.tab }, { preserveScroll: true }),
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
                    onClick: (ids: number[]) => router.post(route('admin.pages.bulk-action'), { ids, action: 'publish', tab: filters.tab }, { preserveScroll: true }),
                    className: 'text-green-600',
                },
                {
                    label: t('move_to_trash', 'Move to Trash'),
                    value: 'delete',
                    icon: <Trash2 className="h-4 w-4 mr-2 text-red-600 group-hover:text-white" />, 
                    onClick: (ids: number[]) => router.post(route('admin.pages.bulk-action'), { ids, action: 'delete', tab: filters.tab }, { preserveScroll: true }),
                    className: 'text-red-600',
                },
                {
                    label: t('duplicate', 'Duplicate'),
                    value: 'duplicate',
                    icon: <Copy className="h-4 w-4 mr-2 text-blue-600 group-hover:text-white" />, 
                    onClick: (ids: number[]) => router.post(route('admin.pages.bulk-action'), { ids, action: 'duplicate', tab: filters.tab }, { preserveScroll: true, onSuccess: () => router.reload({ only: ['pages'] }) }),
                    className: 'text-blue-600',
                },
            ];
        } else if (filters.tab === 'published') {
            return [
                {
                    label: t('move_to_draft', 'Move to Draft'),
                    value: 'draft',
                    icon: <FileMinus className="h-4 w-4 mr-2 text-yellow-600 group-hover:text-white" />, 
                    onClick: (ids: number[]) => router.post(route('admin.pages.bulk-action'), { ids, action: 'draft', tab: filters.tab }, { preserveScroll: true }),
                    className: 'text-yellow-600',
                },
                {
                    label: t('move_to_trash', 'Move to Trash'),
                    value: 'delete',
                    icon: <Trash2 className="h-4 w-4 mr-2 text-red-600 group-hover:text-white" />, 
                    onClick: (ids: number[]) => router.post(route('admin.pages.bulk-action'), { ids, action: 'delete', tab: filters.tab }, { preserveScroll: true }),
                    className: 'text-red-600',
                },
                {
                    label: t('duplicate', 'Duplicate'),
                    value: 'duplicate',
                    icon: <Copy className="h-4 w-4 mr-2 text-blue-600 group-hover:text-white" />, 
                    onClick: (ids: number[]) => router.post(route('admin.pages.bulk-action'), { ids, action: 'duplicate', tab: filters.tab }, { preserveScroll: true, onSuccess: () => router.reload({ only: ['pages'] }) }),
                    className: 'text-blue-600',
                },
            ];
        } else if (filters.tab === 'all') {
            return [
                {
                    label: t('move_to_draft', 'Move to Draft'),
                    value: 'draft',
                    icon: <FileMinus className="h-4 w-4 mr-2 text-yellow-600 group-hover:text-white" />, 
                    onClick: (ids: number[]) => router.post(route('admin.pages.bulk-action'), { ids, action: 'draft', tab: filters.tab }, { preserveScroll: true }),
                    className: 'text-yellow-600',
                },
                {
                    label: t('move_to_trash', 'Move to Trash'),
                    value: 'delete',
                    icon: <Trash2 className="h-4 w-4 mr-2 text-red-600 group-hover:text-white" />, 
                    onClick: (ids: number[]) => router.post(route('admin.pages.bulk-action'), { ids, action: 'delete', tab: filters.tab }, { preserveScroll: true }),
                    className: 'text-red-600',
                },
                {
                    label: t('duplicate', 'Duplicate'),
                    value: 'duplicate',
                    icon: <Copy className="h-4 w-4 mr-2 text-blue-600 group-hover:text-white" />, 
                    onClick: (ids: number[]) => router.post(route('admin.pages.bulk-action'), { ids, action: 'duplicate', tab: filters.tab }, { preserveScroll: true, onSuccess: () => router.reload({ only: ['pages'] }) }),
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
            router.delete(route('admin.pages.forceDelete', rowToDelete.id), { data: { tab: filters.tab }, preserveScroll: true });
            setConfirmDeleteOpen(false);
            setRowToDelete(null);
        }
    };
    const handleConfirmBulkDelete = () => {
        if (bulkIdsToDelete.length > 0) {
            router.post(route('admin.pages.bulk-action'), { ids: bulkIdsToDelete, action: 'delete_permanently', tab: filters.tab }, { preserveScroll: true });
            setConfirmBulkDeleteOpen(false);
            setBulkIdsToDelete([]);
        }
    };

    // Handlers for tab, search, and pagination (match ContentTypesIndex)
    const handleTabChange = (tab: string) => {
        router.get(route('admin.pages.index'), { ...filters, tab, page: 1 }, { preserveState: true, replace: true });
    };
    const handlePageChange = (page: number) => {
        router.get(route('admin.pages.index'), { ...filters, page }, { preserveState: true, replace: true });
    };
    const handlePerPageChange = (perPage: number) => {
        router.get(route('admin.pages.index'), { ...filters, per_page: perPage, page: 1 }, { preserveState: true, replace: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
            <Head title={t('pages', 'Pages')} />
            <motion.div 
                className="w-full mx-auto space-y-6"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                {/* Title, Description, and Create Button Row */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 px-2 pt-2 pb-0">
                    <div className="space-y-1">
                        <h1 className="text-2xl font-bold tracking-tight">{t('pages_list', 'Pages List')}</h1>
                        <p className="text-xs text-muted-foreground">Manage your website pages and content</p>
                    </div>
                    <Button asChild className="rounded-full shadow-lg cursor-pointer hover:shadow-xl transition-shadow">
                        <Link href={route('admin.pages.create')}>
                            <Plus className="h-4 w-4 mr-2" />
                            {t('create_new_page', 'Create New Page')}
                        </Link>
                    </Button>
                </div>
                <div className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
                    <TabbedTable
                        data={pages.data}
                        columns={[
                            {
                                label: t('title', 'Title'),
                                render: (row: PageItem) => <span className="font-medium text-sm">{row.title}</span>,
                            },
                            {
                                label: t('slug', 'Slug'),
                                render: (row: PageItem) => <span className="text-xs text-muted-foreground font-mono">{row.slug}</span>,
                            },
                            {
                                label: t('status', 'Status'),
                                render: (row: PageItem) => (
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
                        pagination={{
                            currentPage: pages.current_page,
                            lastPage: pages.last_page,
                            perPage: pages.per_page,
                            total: pages.total,
                            links: pages.links,
                        }}
                        onPageChange={handlePageChange}
                        onPerPageChange={handlePerPageChange}
                        bulkActions={bulkActions}
                        onDeleteRow={(row, onDone) => {
                            router.delete(route('admin.pages.destroy', row.id), {
                                preserveScroll: true,
                                onSuccess: onDone,
                                onFinish: onDone,
                            });
                        }}
                    />
                    {/* Row-level permanent delete confirmation dialog */}
                    <AlertDialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
                        <AlertDialogContent className="bg-white/95 dark:bg-neutral-900/95 backdrop-blur-sm rounded-2xl shadow-2xl">
                            <AlertDialogHeader>
                                <AlertDialogTitle className="text-lg">{t('confirm_permanent_delete', 'Confirm Permanent Delete')}</AlertDialogTitle>
                                <AlertDialogDescription className="text-sm">
                                    {t('are_you_sure_permanent_delete', 'Are you sure you want to permanently delete this page? This action cannot be undone.')}
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel onClick={() => setConfirmDeleteOpen(false)} className="rounded-full">{t('cancel', 'Cancel')}</AlertDialogCancel>
                                <AlertDialogAction className="bg-red-600 hover:bg-red-700 focus:ring-red-500 rounded-full shadow-lg" onClick={handleConfirmDelete}>
                                    {t('delete_permanently', 'Delete Permanently')}
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                    {/* Bulk permanent delete confirmation dialog */}
                    <AlertDialog open={confirmBulkDeleteOpen} onOpenChange={setConfirmBulkDeleteOpen}>
                        <AlertDialogContent className="bg-white/95 dark:bg-neutral-900/95 backdrop-blur-sm rounded-2xl shadow-2xl">
                            <AlertDialogHeader>
                                <AlertDialogTitle className="text-lg">{t('confirm_bulk_permanent_delete', 'Confirm Bulk Permanent Delete')}</AlertDialogTitle>
                                <AlertDialogDescription className="text-sm">
                                    {t('are_you_sure_bulk_permanent_delete', 'Are you sure you want to permanently delete the selected pages? This action cannot be undone.')}
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel onClick={() => setConfirmBulkDeleteOpen(false)} className="rounded-full">{t('cancel', 'Cancel')}</AlertDialogCancel>
                                <AlertDialogAction className="bg-red-600 hover:bg-red-700 focus:ring-red-500 rounded-full shadow-lg" onClick={handleConfirmBulkDelete}>
                                    {t('delete_permanently', 'Delete Permanently')}
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
            </motion.div>
        </AppLayout>
    );
}
