import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Plus, Edit, Trash2, Eye, RotateCcw, ChevronDown, MoreVertical, Check, Pencil, Copy, Loader2, Search, Columns, FileMinus, FileCheck, Inbox, ExternalLink, FileText } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import ContentSidebarLayout from '@/layouts/content-sidebar-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { GlassButton } from '@/components/ui/glass-button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import Pagination from '@/components/Pagination';
import { Checkbox } from '@/components/ui/checkbox';
import { motion, AnimatePresence } from 'framer-motion';
import { debounce } from 'lodash';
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

import ContentTypeSidebar from './partials/sidebar';

interface ContentTypeData {
  id: number;
  name: string;
  api_id: string;
  singular_name: string;
  plural_name: string;
  kind: 'collection' | 'single';
  pagebuilder_enabled: boolean;
  frontend_slug?: string;
  is_frontend_enabled: boolean;
}

interface ContentManagerEntry {
  id: number;
  data: Record<string, unknown>;
  status: string;
  created_at: string;
  updated_at: string;
  created_by?: string;
  updated_by?: string;
  deleted_at?: string | null;
  created_by_name?: string;
  updated_by_name?: string;
  slug?: string;
}

interface TabCounts {
  all: number;
  active: number;
  drafts: number;
  trash: number;
}

interface Props {
  contentType: ContentTypeData;
  entries: ContentManagerEntry[];
  pagination: PaginationMeta;
  search: string;
  per_page?: number;
  tabCounts: TabCounts;
  contentTypes: any; // Add this for sidebar
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  auth: any;
}

// Replace Checkbox with animated version
const AnimatedCheckbox: React.FC<React.ComponentProps<typeof Checkbox>> = (props) => {
  return (
    <Checkbox
      {...props}
      className={props.className}
    >
      <AnimatePresence>
        {props.checked && (
          <motion.span
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="absolute inset-0 flex items-center justify-center"
          >
            <svg className="h-3.5 w-3.5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <motion.path
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.2 }}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={3}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </motion.span>
        )}
      </AnimatePresence>
    </Checkbox>
  );
};

// Local PaginationMeta type for table pagination
type PaginationMeta = {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  links: { url?: string | null; label: string; active: boolean }[];
};

// Local RowAction and BulkAction types matching TabbedTable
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

export default function ContentManagerIndex({ contentType, entries, pagination, search, per_page = 10, tabCounts, contentTypes, auth }: Props) {
  const getInitialTab = () => {
    if (typeof window !== 'undefined') {
      const urlTab = new URLSearchParams(window.location.search).get('tab');
      if (urlTab) return urlTab;
    }
    return 'all';
  };

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [confirmBulkDeleteOpen, setConfirmBulkDeleteOpen] = useState(false);
  const [rowToDelete, setRowToDelete] = useState<any>(null);
  const [bulkIdsToDelete, setBulkIdsToDelete] = useState<number[]>([]);

  // Filters state
  const [filters, setFilters] = useState({
    search: search || '',
    tab: getInitialTab(),
    per_page: per_page || 10,
  });

  // Debounced search effect
  const isFirstLoad = useRef(true);
  useEffect(() => {
    if (isFirstLoad.current) {
      isFirstLoad.current = false;
      return;
    }
    const handler = setTimeout(() => {
      router.get(route('admin.content-manager.collection.index', contentType.api_id), { ...filters }, { preserveState: true, replace: true });
    }, 400);
    return () => clearTimeout(handler);
  }, [filters.search]);

  // Handle sidebar selection
  const handleSidebarSelect = (ct: any) => {
    // Route to different URLs based on content type kind
    if (ct.kind === 'collection') {
      router.get(`/admin/content-manager/collection/api::${ct.api_id}`, {}, { replace: true, preserveScroll: true });
    } else {
      router.get(`/admin/content-manager/single/api::${ct.api_id}`, {}, { replace: true, preserveScroll: true });
    }
  };

  // Tabs
  const tabs = [
    { name: 'All', key: 'all', count: tabCounts.all },
    { name: 'Published', key: 'published', count: tabCounts.active },
    { name: 'Draft', key: 'draft', count: tabCounts.drafts },
    { name: 'Trash', key: 'trash', count: tabCounts.trash },
  ];

  // Columns for dynamic content
  const columns = [
    {
      label: 'Content',
      render: (row: any) => (
        <div className="font-medium truncate max-w-xs">
          <div className="font-semibold">{getDisplayValue(row)}</div>
          <div className="text-xs text-muted-foreground">
            ID: {row.id} • Entry: {row.entry_id || 'N/A'}
          </div>
          {row.data && typeof row.data === 'object' && (
            <div className="text-xs text-muted-foreground mt-1">
              {Object.keys(row.data).slice(0, 3).map(key => (
                <span key={key} className="inline-block bg-gray-100 dark:bg-gray-800 rounded px-1 mr-1 mb-1">
                  {key}: {String(row.data[key]).substring(0, 20)}
                  {String(row.data[key]).length > 20 ? '...' : ''}
                </span>
              ))}
              {Object.keys(row.data).length > 3 && (
                <span className="text-xs text-muted-foreground">
                  +{Object.keys(row.data).length - 3} more fields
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

  // Accepts the whole entry, supports both entry.data and root-level fields
  const getDisplayValue = (entry: any): string => {
    const data = entry?.data || entry;
    const possibleTitleFields = ['title', 'name', 'heading', 'subject'];
    if (!data) return 'Untitled Entry';
    for (const field of possibleTitleFields) {
      if (data[field] && typeof data[field] === 'string') {
        return data[field] as string;
      }
    }
    for (const [, value] of Object.entries(data)) {
      if (typeof value === 'string' && value.length > 0) {
        return value;
      }
    }
    return 'Untitled Entry';
  };

  const breadcrumbs = [
    { title: 'Dashboard', href: route('admin.dashboard') },
    { title: 'Content Manager', href: route('admin.content-manager.index') },
    { title: contentType.name, href: route('admin.content-manager.collection.index', contentType.api_id) },
  ];

  // Map pagination prop to match TabbedTable expectations
  const paginationProps = {
    currentPage: pagination.current_page,
    lastPage: pagination.last_page,
    perPage: pagination.per_page,
    total: pagination.total,
    links: pagination.links,
  };

  // Row actions (define togglePublished inline)
  const rowActions = (row: any) => {
    const isTrashed = !!row.deleted_at;
    const actions: RowAction[] = [];
    
    // Add preview action for published content
    if (!isTrashed && contentType.is_frontend_enabled) {
      actions.push({
        label: 'Preview',
        icon: <ExternalLink className="h-4 w-4 mr-2 text-blue-600" />, 
        onClick: () => {
          // Use the admin preview route that maintains authentication
          const previewUrl = route('admin.content-manager.preview', [contentType.api_id, row.slug]);
          window.open(previewUrl, '_blank');
        },
        className: 'text-blue-600',
      });
      
      // Add public URL action
      actions.push({
        label: 'Public URL',
        icon: <ExternalLink className="h-4 w-4 mr-2 text-green-600" />, 
        onClick: () => {
          // Generate frontend URL
          const frontendSlug = contentType.frontend_slug || contentType.api_id;
          const entrySlug = row.slug || row.id;
          const publicUrl = `/${frontendSlug}/${entrySlug}`;
          window.open(publicUrl, '_blank');
        },
        className: 'text-green-600',
      });
    } else if (!isTrashed && !contentType.is_frontend_enabled) {
      // Show disabled preview option with tooltip
      actions.push({
        label: 'Preview (Disabled)',
        icon: <ExternalLink className="h-4 w-4 mr-2 text-gray-400" />, 
        onClick: () => {
          alert('Preview is disabled for this content type. Enable frontend display in the content type settings to use preview.');
        },
        className: 'text-gray-400 cursor-not-allowed',
        disabled: true,
      });
    }
    
    if (!isTrashed) {
      actions.push({
        label: 'View',
        icon: <Eye className="h-4 w-4 mr-2" />, 
        asLink: route('admin.content-manager.collection.show', [contentType.api_id, row.id]),
      });
      actions.push({
        label: 'Edit',
        icon: <Edit className="h-4 w-4 mr-2" />, 
        asLink: route('admin.content-manager.collection.edit', [contentType.api_id, row.id]),
      });
      actions.push({
        label: 'Duplicate',
        icon: <Copy className="h-4 w-4 mr-2 text-blue-600" />, 
        onClick: () => {
          router.post(route('admin.content-manager.collection.duplicate', [contentType.api_id, row.id]), {}, {
            preserveScroll: true,
            onSuccess: () => {
              router.get(route('admin.content-manager.collection.index', contentType.api_id), { ...filters });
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
        onClick: () => router.patch(route('admin.content-manager.collection.toggle-published', [contentType.api_id, row.id]), {}, { preserveScroll: true }),
      });
      if (contentType.pagebuilder_enabled) {
        actions.push({
          label: 'Customize',
          icon: <Columns className="h-4 w-4 mr-2" />,
          asLink: `/admin/pagebuilder/content-manager/${contentType.api_id}/${row.id}`,
        });
      }
      actions.push({
        label: 'Move to Trash',
        icon: <Trash2 className="h-4 w-4 mr-2 text-red-600" />, 
        className: 'text-red-600',
        onClick: () => router.post(route('admin.content-manager.collection.bulk-action', contentType.api_id), { action: 'delete', entries: [row.id] }, { preserveScroll: true }),
      });
    }
    if (isTrashed) {
      actions.push({
        label: 'Restore',
        icon: <RotateCcw className="h-4 w-4 mr-2 text-blue-600" />, 
        onClick: () => router.post(route('admin.content-manager.collection.restore', [contentType.api_id, row.id]), { tab: filters.tab }, { preserveScroll: true }),
      });
      actions.push({
        label: 'Delete Permanently',
        icon: <Trash2 className="h-4 w-4 mr-2 text-red-600" />, 
        onClick: () => router.delete(route('admin.content-manager.collection.destroy', [contentType.api_id, row.id]), { preserveScroll: true }),
        className: 'text-red-600',
      });
    }
    return actions;
  };

  // Bulk actions (show Delete Permanently only in Trash tab)
  const bulkActions = (() => {
    if (filters.tab === 'trash') {
      return [
        {
          label: 'Restore',
          value: 'restore',
          icon: <RotateCcw className="h-4 w-4 mr-2 text-blue-600" />, 
          onClick: (ids: number[]) => router.post(route('admin.content-manager.collection.bulk-action', contentType.api_id), { action: 'restore', entries: ids }, { preserveScroll: true }),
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
          onClick: (ids: number[]) => router.post(route('admin.content-manager.collection.bulk-action', contentType.api_id), { action: 'duplicate', entries: ids }, { preserveScroll: true }),
          className: 'text-blue-600',
        },
      ];
    } else {
      return [
        {
          label: 'Move to Trash',
          value: 'delete',
          icon: <Trash2 className="h-4 w-4 mr-2 text-red-600" />, 
          onClick: (ids: number[]) => router.post(route('admin.content-manager.collection.bulk-action', contentType.api_id), { action: 'delete', entries: ids }, { preserveScroll: true }),
        },
        {
          label: 'Publish',
          value: 'publish',
          icon: <FileCheck className="h-4 w-4 mr-2 text-green-600" />, 
          onClick: (ids: number[]) => router.post(route('admin.content-manager.collection.bulk-action', contentType.api_id), { action: 'publish', entries: ids }, { preserveScroll: true }),
          className: 'text-green-600',
        },
        {
          label: 'Draft',
          value: 'draft',
          icon: <FileMinus className="h-4 w-4 mr-2 text-yellow-600" />, 
          onClick: (ids: number[]) => router.post(route('admin.content-manager.collection.bulk-action', contentType.api_id), { action: 'draft', entries: ids }, { preserveScroll: true }),
          className: 'text-yellow-600',
        },
        {
          label: 'Duplicate',
          value: 'duplicate',
          icon: <Copy className="h-4 w-4 mr-2 text-blue-600" />, 
          onClick: (ids: number[]) => router.post(route('admin.content-manager.collection.bulk-action', contentType.api_id), { action: 'duplicate', entries: ids }, { preserveScroll: true }),
          className: 'text-blue-600',
        },
      ];
    }
  })();

  // Handlers
  const handleTabChange = (tab: string) => {
    setFilters(f => ({ ...f, tab }));
    router.get(route('admin.content-manager.collection.index', contentType.api_id), { ...filters, tab }, { preserveState: true, replace: true });
  };
  const handlePageChange = (page: number) => {
    router.get(route('admin.content-manager.collection.index', contentType.api_id), { ...filters, page }, { preserveState: true, replace: true });
  };
  const handlePerPageChange = (perPage: number) => {
    setFilters(f => ({ ...f, per_page: perPage }));
    router.get(route('admin.content-manager.collection.index', contentType.api_id), { ...filters, per_page: perPage }, { preserveState: true, replace: true });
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
            <Link href={route('admin.content-manager.collection.create', contentType.api_id)}>
              <Plus className="h-4 w-4 mr-2" />
              Add {contentType.singular_name}
            </Link>
          </Button>
        </div>
      )}
    </div>
  );

  // Add this handler inside the component:
  const handleConfirmBulkDelete = () => {
    router.post(
      route('admin.content-manager.collection.bulk-action', contentType.api_id),
      { action: 'delete_permanently', entries: bulkIdsToDelete },
      { preserveScroll: true }
    );
    setConfirmBulkDeleteOpen(false);
    setBulkIdsToDelete([]);
  };

  return (
    <ContentSidebarLayout
      sidebar={
        <ContentTypeSidebar
          contentTypes={contentTypes}
          selectedType={contentType}
          onSelect={handleSidebarSelect}
          onCreate={() => {}} // No create functionality in this view
        />
      }
      breadcrumbs={breadcrumbs}
      auth={auth}
      noPadding
    >
      <Head title={`${contentType.plural_name} - Content`} />
      
      {/* Header */}
      <div className="flex flex-col gap-4">
        {/* Title, Description and Stats Row */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-lg sm:text-xl lg:text-2xl font-bold">{contentType.plural_name}</h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Manage content for {contentType.name.toLowerCase()} (type: {contentType.kind})
            </p>
          </div>
          
          {/* Action Buttons - Always in one row */}
          <div className="flex gap-2 shrink-0">
            <Button variant="outline" asChild size="sm">
              <Link href={route('admin.content-types.show', contentType.id)}>
                <span className="hidden sm:inline">View Content Type</span>
                <span className="sm:hidden">Type</span>
              </Link>
            </Button>
            {filters.tab !== 'trash' && contentType.kind === 'collection' && (
              <>
                <Button asChild size="sm">
                  <Link href={route('admin.content-manager.collection.create', contentType.api_id)}>
                    <Plus className="h-4 w-4 mr-2" />
                    <span className="hidden sm:inline">Add {contentType.singular_name}</span>
                    <span className="sm:hidden">Add</span>
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Content Table */}
      <div className="relative">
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
      </div>

      {/* Confirmation Dialog */}
      <AlertDialog open={confirmBulkDeleteOpen} onOpenChange={setConfirmBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Permanently</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete the selected items? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setConfirmBulkDeleteOpen(false)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 focus:ring-red-500"
              onClick={handleConfirmBulkDelete}
            >
              Delete Permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ContentSidebarLayout>
  );
}
