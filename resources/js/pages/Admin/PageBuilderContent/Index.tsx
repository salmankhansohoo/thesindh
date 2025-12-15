import React, { useState, useEffect, useRef } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Plus, Eye, Edit, Copy, FileCheck, FileMinus, Trash2, RotateCcw, Columns, Inbox } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import TabbedTable from '@/components/TabbedTable';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from '@/components/ui/alert-dialog';

interface ContentTypeData {
  id: number;
  name: string;
  api_id: string;
  singular_name: string;
  plural_name: string;
  kind: 'collection' | 'single';
  pagebuilder_enabled: boolean;
}

interface PageBuilderEntry {
  id: number;
  content_id: number;
  title: string;
  slug: string;
  content: Record<string, unknown>;
  settings: Record<string, unknown>;
  status: string;
  created_at: string;
  updated_at: string;
  created_by?: string;
  updated_by?: string;
  deleted_at?: string | null;
  created_by_name?: string;
  updated_by_name?: string;
}

interface TabCounts {
  all: number;
  active: number;
  drafts: number;
  trash: number;
}

interface Props {
  contentType: ContentTypeData;
  entries: PageBuilderEntry[];
  pagination: PaginationMeta;
  search: string;
  per_page?: number;
  tabCounts: TabCounts;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  auth: any;
}

const AnimatedCheckbox: React.FC<React.ComponentProps<typeof Checkbox>> = (props) => (
  <Checkbox {...props} className={props.className}>
    <div className="relative">
      {props.checked && (
        <div className="absolute inset-0 flex items-center justify-center">
          <svg className="h-3.5 w-3.5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        </div>
      )}
    </div>
  </Checkbox>
);

type PaginationMeta = {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  links: { url?: string | null; label: string; active: boolean }[];
};

type RowAction = {
  label: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  asLink?: string;
  className?: string;
  disabled?: boolean;
};

type BulkAction = {
  label: string;
  value: string;
  onClick?: (selectedIds: number[]) => void;
  className?: string;
  icon?: React.ReactNode;
};

export default function PageBuilderContentIndex({ contentType, entries, pagination, search, per_page = 10, tabCounts, auth }: Props) {
  const getInitialTab = () => {
    // Default to 'all' if there are entries, otherwise 'draft' for empty content types
    if (tabCounts.all > 0) return 'all';
    if (tabCounts.active > 0) return 'published';
    if (tabCounts.drafts > 0) return 'draft';
    return 'all';
  };

  // Filters state
  const [filters, setFilters] = useState({
    search: search || '',
    tab: getInitialTab(),
    per_page: per_page || 10,
  });
  const [bulkIdsToDelete, setBulkIdsToDelete] = useState<number[]>([]);
  const [confirmBulkDeleteOpen, setConfirmBulkDeleteOpen] = useState(false);

  // Debounced search effect
  const isFirstLoad = useRef(true);
  useEffect(() => {
    if (isFirstLoad.current) {
      isFirstLoad.current = false;
      return;
    }
    const handler = setTimeout(() => {
      router.get(route('admin.pagebuilder-content.index', contentType.id), { ...filters }, { preserveState: true, replace: true });
    }, 400);
    return () => clearTimeout(handler);
  }, [filters.search]);

  // Tabs
  const tabs = [
    { name: 'All', key: 'all', count: tabCounts.all },
    { name: 'Published', key: 'published', count: tabCounts.active },
    { name: 'Draft', key: 'draft', count: tabCounts.drafts },
    { name: 'Trash', key: 'trash', count: tabCounts.trash },
  ];

  // Columns for page builder content
  const columns = [
    {
      label: 'Content',
      render: (row: any) => (
        <div className="font-medium truncate max-w-xs">
          <div className="font-semibold">{row.title || 'Untitled'}</div>
          <div className="text-xs text-muted-foreground">
            ID: {row.content_id} • Slug: {row.slug}
          </div>
          {row.content && typeof row.content === 'object' && (
            <div className="text-xs text-muted-foreground mt-1">
              {Object.keys(row.content).slice(0, 3).map(key => (
                <span key={key} className="inline-block bg-gray-100 dark:bg-gray-800 rounded px-1 mr-1 mb-1">
                  {key}: {String(row.content[key]).substring(0, 20)}
                  {String(row.content[key]).length > 20 ? '...' : ''}
                </span>
              ))}
              {Object.keys(row.content).length > 3 && (
                <span className="text-xs text-muted-foreground">
                  +{Object.keys(row.content).length - 3} more fields
                </span>
              )}
            </div>
          )}
        </div>
      ),
    },
    {
      label: 'Status',
      render: (row: any) => (
        row.deleted_at ? (
          <Badge variant="destructive">Trashed</Badge>
        ) : (
          row.status === 'published' ? (
            <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full shadow-sm transition-colors cursor-default bg-green-100/80 text-green-800 dark:bg-green-700/80 dark:text-green-100">
              Published
            </span>
          ) : (
            <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full shadow-sm transition-colors cursor-default bg-yellow-100/80 text-yellow-800 dark:bg-yellow-600/80 dark:text-yellow-100">
              Draft
            </span>
          )
        )
      ),
    },
    {
      label: 'Created By',
      render: (row: any) => (
        <div className="text-sm">
          <div>{row.created_by_name || 'Unknown'}</div>
          <div className="text-xs text-muted-foreground">{new Date(row.created_at).toLocaleDateString()}</div>
        </div>
      ),
    },
    {
      label: 'Updated',
      render: (row: any) => (
        <div className="text-sm">
          <div>{row.updated_by_name || 'Unknown'}</div>
          <div className="text-xs text-muted-foreground">{new Date(row.updated_at).toLocaleDateString()}</div>
        </div>
      ),
    },
  ];

  // Accepts the whole entry, supports both entry.content and root-level fields
  const getDisplayValue = (entry: any): string => {
    const content = entry?.content || entry;
    const possibleTitleFields = ['title', 'name', 'heading', 'subject'];
    if (!content) return 'Untitled Entry';
    for (const field of possibleTitleFields) {
      if (content[field] && typeof content[field] === 'string') {
        return content[field] as string;
      }
    }
    for (const [, value] of Object.entries(content)) {
      if (typeof value === 'string' && value.length > 0) {
        return value;
      }
    }
    return 'Untitled Entry';
  };

  const breadcrumbs = [
    { title: 'Dashboard', href: route('admin.dashboard') },
    { title: 'Content Types', href: route('admin.content-types.index') },
    { title: contentType.name, href: route('admin.content-types.show', contentType.id) },
    { title: 'Page Builder Content', href: route('admin.pagebuilder-content.index', contentType.id) },
  ];

  // Map pagination prop to match TabbedTable expectations
  const paginationProps = {
    currentPage: pagination.current_page,
    lastPage: pagination.last_page,
    perPage: pagination.per_page,
    total: pagination.total,
    links: pagination.links,
  };

  // Row actions
  const rowActions = (row: any) => {
    const isTrashed = !!row.deleted_at;
    const actions: RowAction[] = [];
    if (!isTrashed) {
      actions.push({
        label: 'View',
        icon: <Eye className="h-4 w-4 mr-2" />, 
        asLink: route('admin.pagebuilder-content.show', [contentType.id, row.content_id]),
      });
      actions.push({
        label: 'Edit',
        icon: <Edit className="h-4 w-4 mr-2" />, 
        asLink: route('admin.pagebuilder-content.edit', [contentType.id, row.content_id]),
      });
      actions.push({
        label: 'Duplicate',
        icon: <Copy className="h-4 w-4 mr-2 text-blue-600" />, 
        onClick: () => {
          router.post(route('admin.pagebuilder-content.duplicate', [contentType.id, row.content_id]), {}, {
            preserveScroll: true,
            onSuccess: () => {
              router.get(route('admin.pagebuilder-content.index', contentType.id), { ...filters });
            }
          });
        },
        className: 'text-blue-600',
      });
      actions.push({
        label: row.status === 'published' ? 'Draft' : 'Publish',
        icon: row.status === 'published'
          ? <FileMinus className="h-4 w-4 mr-2 text-yellow-600" />
          : <FileCheck className="h-4 w-4 mr-2 text-green-600" />, 
        onClick: () => router.patch(route('admin.pagebuilder-content.togglePublished', [contentType.id, row.content_id]), {}, { preserveScroll: true }),
      });
      actions.push({
        label: 'Customize',
        icon: <Columns className="h-4 w-4 mr-2" />,
        asLink: `/admin/pagebuilder/content-manager/${contentType.api_id}/${row.content_id}`,
      });
      actions.push({
        label: 'Move to Trash',
        icon: <Trash2 className="h-4 w-4 mr-2 text-red-600" />, 
        className: 'text-red-600',
        onClick: () => router.post(route('admin.pagebuilder-content.bulkAction', contentType.id), { action: 'delete', entries: [row.content_id] }, { preserveScroll: true }),
      });
    }
    if (isTrashed) {
      actions.push({
        label: 'Restore',
        icon: <RotateCcw className="h-4 w-4 mr-2 text-blue-600" />, 
        onClick: () => router.post(route('admin.pagebuilder-content.restore', [contentType.id, row.content_id]), { tab: filters.tab }, { preserveScroll: true }),
      });
      actions.push({
        label: 'Delete Permanently',
        icon: <Trash2 className="h-4 w-4 mr-2 text-red-600" />, 
        onClick: () => router.delete(route('admin.pagebuilder-content.destroy', [contentType.id, row.content_id]), { preserveScroll: true }),
        className: 'text-red-600',
      });
    }
    return actions;
  };

  // Bulk actions
  const bulkActions = (() => {
    if (filters.tab === 'trash') {
      return [
        {
          label: 'Restore',
          value: 'restore',
          icon: <RotateCcw className="h-4 w-4 mr-2 text-blue-600" />, 
          onClick: (ids: number[]) => router.post(route('admin.pagebuilder-content.bulkAction', contentType.id), { action: 'restore', entries: ids }, { preserveScroll: true }),
          className: 'text-blue-600',
        },
        {
          label: 'Delete Permanently',
          value: 'delete_permanently',
          icon: <Trash2 className="h-4 w-4 mr-2 text-red-600" />, 
          onClick: (ids: number[]) => {
            setBulkIdsToDelete(ids);
            setConfirmBulkDeleteOpen(true);
          },
          className: 'text-red-600',
        },
        {
          label: 'Duplicate',
          value: 'duplicate',
          icon: <Copy className="h-4 w-4 mr-2 text-blue-600" />, 
          onClick: (ids: number[]) => router.post(route('admin.pagebuilder-content.bulkAction', contentType.id), { action: 'duplicate', entries: ids }, { preserveScroll: true }),
          className: 'text-blue-600',
        },
      ];
    } else {
      return [
        {
          label: 'Move to Trash',
          value: 'delete',
          icon: <Trash2 className="h-4 w-4 mr-2 text-red-600" />, 
          onClick: (ids: number[]) => router.post(route('admin.pagebuilder-content.bulkAction', contentType.id), { action: 'delete', entries: ids }, { preserveScroll: true }),
        },
        {
          label: 'Publish',
          value: 'publish',
          icon: <FileCheck className="h-4 w-4 mr-2 text-green-600" />, 
          onClick: (ids: number[]) => router.post(route('admin.pagebuilder-content.bulkAction', contentType.id), { action: 'publish', entries: ids }, { preserveScroll: true }),
          className: 'text-green-600',
        },
        {
          label: 'Draft',
          value: 'draft',
          icon: <FileMinus className="h-4 w-4 mr-2 text-yellow-600" />, 
          onClick: (ids: number[]) => router.post(route('admin.pagebuilder-content.bulkAction', contentType.id), { action: 'draft', entries: ids }, { preserveScroll: true }),
          className: 'text-yellow-600',
        },
        {
          label: 'Duplicate',
          value: 'duplicate',
          icon: <Copy className="h-4 w-4 mr-2 text-blue-600" />, 
          onClick: (ids: number[]) => router.post(route('admin.pagebuilder-content.bulkAction', contentType.id), { action: 'duplicate', entries: ids }, { preserveScroll: true }),
          className: 'text-blue-600',
        },
      ];
    }
  })();

  // Handlers
  const handleTabChange = (tab: string) => {
    setFilters(f => ({ ...f, tab }));
    router.get(route('admin.pagebuilder-content.index', contentType.id), { ...filters, tab }, { preserveState: true, replace: true });
  };
  const handlePageChange = (page: number) => {
    router.get(route('admin.pagebuilder-content.index', contentType.id), { ...filters, page }, { preserveState: true, replace: true });
  };
  const handlePerPageChange = (perPage: number) => {
    setFilters(f => ({ ...f, per_page: perPage }));
    router.get(route('admin.pagebuilder-content.index', contentType.id), { ...filters, per_page: perPage }, { preserveState: true, replace: true });
  };
  const handleSearchChange = (value: string) => {
    setFilters(f => ({ ...f, search: value }));
  };

  // Custom empty state component
  const EmptyState = () => (
    <div className="text-center py-12">
      <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-6">
        <Inbox className="h-12 w-12 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-semibold mb-2">No {contentType.plural_name.toLowerCase()} found</h3>
      <p className="text-muted-foreground mb-6 max-w-md mx-auto">
        {filters.tab === 'trash' 
          ? `No ${contentType.plural_name.toLowerCase()} in trash. Deleted items will appear here.`
          : `Get started by creating your first ${contentType.singular_name.toLowerCase()}.`
        }
      </p>
      {filters.tab !== 'trash' && contentType.kind === 'collection' && (
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button asChild>
            <Link href={route('admin.pagebuilder-content.create', contentType.id)}>
              <Plus className="h-4 w-4 mr-2" />
              Add {contentType.singular_name}
            </Link>
          </Button>
          <Button variant="secondary" asChild>
            <Link href={`/admin/pagebuilder/content-manager/${contentType.api_id}/create`}>
              <Columns className="h-4 w-4 mr-2" />
              Create with Page Builder
            </Link>
          </Button>
        </div>
      )}
    </div>
  );

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title={`${contentType.plural_name} - Page Builder Content`} />

      <div className="space-y-4">
        {/* Header */}
        <div className="flex flex-col gap-4">
          {/* Title, Description and Stats Row */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold">{contentType.plural_name} - Page Builder</h1>
              <p className="text-xs text-muted-foreground mt-1">
                Manage page builder content for {contentType.name.toLowerCase()} (type: {contentType.kind})
              </p>
            </div>
            
            {/* Action Buttons - Always in one row */}
            <div className="flex gap-2 shrink-0">
              <Button variant="outline" asChild size="sm">
                <Link href={route('admin.content-types.show', contentType.id)}>
                  View Content Type
                </Link>
              </Button>
              {filters.tab !== 'trash' && contentType.kind === 'collection' && (
                <>
                  <Button asChild size="sm">
                    <Link href={route('admin.pagebuilder-content.create', contentType.id)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add {contentType.singular_name}
                    </Link>
                  </Button>
                  <Button variant="secondary" asChild size="sm">
                    <Link href={`/admin/pagebuilder/content-manager/${contentType.api_id}/create`}>
                      <Columns className="h-4 w-4 mr-2" />
                      Create with Page Builder
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Content Table */}
        <div className="border border-muted-foreground/10 bg-white dark:bg-neutral-900 p-0 rounded-md relative">
          {/* Show empty state if no entries */}
          {entries.length === 0 ? (
            <EmptyState />
          ) : (
            /* Desktop Table */
            <TabbedTable
              data={entries}
              columns={columns}
              tabs={tabs}
              activeTab={filters.tab}
              onTabChange={handleTabChange}
              bulkActions={bulkActions}
              rowActions={rowActions}
              pagination={paginationProps}
              onPageChange={handlePageChange}
              onPerPageChange={handlePerPageChange}
              searchValue={filters.search}
              onSearchChange={handleSearchChange}
            />
          )}
        </div>
      </div>

      {/* Bulk Delete Confirmation Dialog */}
      <AlertDialog open={confirmBulkDeleteOpen} onOpenChange={setConfirmBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Permanently</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete {bulkIdsToDelete.length} selected {contentType.plural_name.toLowerCase()}? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 focus:ring-red-500"
              onClick={() => {
                router.post(route('admin.pagebuilder-content.bulkAction', contentType.id), { action: 'delete_permanently', entries: bulkIdsToDelete }, { preserveScroll: true });
                setConfirmBulkDeleteOpen(false);
                setBulkIdsToDelete([]);
              }}
            >
              Delete Permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
} 