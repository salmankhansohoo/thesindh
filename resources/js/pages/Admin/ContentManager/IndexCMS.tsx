import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Plus, Edit, Trash2, Eye, RotateCcw, ChevronDown, MoreVertical, Check, Pencil, Copy, Loader2, Search, Columns, FileMinus, FileCheck, Inbox, ExternalLink, FileText, List, Hash, Star, X, MessageCircle } from 'lucide-react';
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
import { toast } from 'sonner';
import { ModernToggle } from '@/components/ui/modern-toggle';
import { usePermissions } from '@/hooks/usePermissions';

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
  collection_settings?: {
    allow_comments: boolean;
  };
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
  category?: string;
  tag?: string;
  per_page?: number;
  tabCounts: TabCounts;
  contentTypes: any; // Add this for sidebar
  /** What the current user may do in this collection (checked again on the server). */
  abilities?: { create: boolean; publish: boolean; forceDelete: boolean };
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

export default function ContentManagerIndex({ contentType, entries, pagination, search, category, tag, per_page = 10, tabCounts, contentTypes, abilities, auth }: Props) {
  // Technical details (type kind, schema link) are for people who manage content types.
  const canManageTypes = usePermissions().hasPermission('manage-content-types');
  const canPublish = abilities?.publish ?? true;
  const canForceDelete = abilities?.forceDelete ?? true;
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
    category: category || '',
    tag: tag || '',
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

  const columns: any[] = [
    {
      label: 'Content',
      render: (row: any) => (
        <div className="group font-medium truncate max-w-xs relative py-1">
          <div className="font-semibold text-gray-900 dark:text-gray-100 truncate pr-8">{getDisplayValue(row)}</div>
          <div className="text-[10px] text-muted-foreground flex items-center mt-0.5">
            <span>ID: {row.id}</span>
            <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center ml-2">
              <span className="text-gray-300 dark:text-gray-600 mr-2">•</span>
              <Link 
                href={route('admin.content-manager.collection.edit', [contentType.api_id, row.id])} 
                className="text-primary hover:text-primary/80 hover:underline font-medium"
              >
                Edit
              </Link>
            </span>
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
      label: 'Featured',
      render: (row: any) => (
        <button
          disabled={!canPublish}
          onClick={(e) => {
            e.stopPropagation();
            router.patch(route('admin.content-manager.collection.toggle-featured', [contentType.api_id, row.id]), {}, { preserveScroll: true });
          }}
          className={`p-1.5 rounded-full transition-colors ${row.is_featured ? 'text-yellow-500 hover:text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20' : 'text-gray-300 hover:text-yellow-400 hover:bg-yellow-50 dark:hover:bg-yellow-900/20'}`}
          title={row.is_featured ? "Remove featured status" : "Mark as featured"}
        >
          <Star className={`h-5 w-5 ${row.is_featured ? 'fill-current' : ''}`} />
        </button>
      ),
    }
  ];

  if (contentType.supports_categories) {
    columns.push({
      label: 'Categories',
      render: (row: any) => (
        row.categories?.length > 0 ? (
          <div className="flex flex-wrap items-center">
            {row.categories.map((cat: any, i: number) => (
              <span key={cat.id}>
                <Link 
                  href={route('admin.content-manager.collection.index', { api_id: contentType.api_id, ...filters, category: cat.slug })}
                  preserveScroll
                  className="text-primary hover:text-primary/80 hover:underline text-sm transition-colors"
                >
                  {cat.name}
                </Link>
                {i < row.categories.length - 1 && <span className="text-muted-foreground mr-1">,</span>}
              </span>
            ))}
          </div>
        ) : <span className="text-muted-foreground text-sm">-</span>
      )
    });
  }

  if (contentType.supports_tags) {
    columns.push({
      label: 'Tags',
      render: (row: any) => (
        row.tags?.length > 0 ? (
          <div className="flex flex-wrap items-center">
            {row.tags.map((tag: any, i: number) => (
              <span key={tag.id}>
                <Link 
                  href={route('admin.content-manager.collection.index', { api_id: contentType.api_id, ...filters, tag: tag.slug })}
                  preserveScroll
                  className="text-primary hover:text-primary/80 hover:underline text-sm transition-colors"
                >
                  {tag.name}
                </Link>
                {i < row.tags.length - 1 && <span className="text-muted-foreground mr-1">,</span>}
              </span>
            ))}
          </div>
        ) : <span className="text-muted-foreground text-sm">-</span>
      )
    });
  }

  columns.push(
    {
      label: 'Created By',
      render: (row: any) => (
        <div className="text-sm">
          <div>
            {row.created_by ? (
              <Link href={route('admin.users.show', row.created_by)} className="text-primary hover:underline font-medium">
                {row.created_by_name || 'Unknown'}
              </Link>
            ) : (
              <span>Unknown</span>
            )}
          </div>
          <div className="text-xs text-muted-foreground">{new Date(row.created_at).toLocaleDateString()}</div>
        </div>
      ),
    }
  );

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
          toast.info('Preview is disabled for this content type. Enable frontend display in the content type settings to use preview.');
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
      // row.can comes from the server per entry; older responses without it keep the action.
      if (row.can?.update ?? true) actions.push({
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
      if (canPublish) actions.push({
        label: row.status === 'published' ? 'Draft' : 'Publish',
        icon: row.status === 'published'
          ? <FileMinus className="h-4 w-4 mr-2 text-yellow-600" />
          : <FileCheck className="h-4 w-4 mr-2 text-green-600" />, 
        onClick: () => router.patch(route('admin.content-manager.collection.toggle-published', [contentType.api_id, row.id]), {}, { preserveScroll: true }),
      });
      if (canPublish) actions.push({
        label: row.is_featured ? 'Unfeature' : 'Feature',
        icon: <Star className={`h-4 w-4 mr-2 ${row.is_featured ? 'text-yellow-500 fill-current' : 'text-gray-400'}`} />, 
        onClick: () => router.patch(route('admin.content-manager.collection.toggle-featured', [contentType.api_id, row.id]), {}, { preserveScroll: true }),
      });
      if (contentType.pagebuilder_enabled) {
        actions.push({
          label: 'Customize',
          icon: <Columns className="h-4 w-4 mr-2" />,
          asLink: `/admin/pagebuilder/content-manager/${contentType.api_id}/${row.id}`,
        });
      }
      if (row.can?.delete ?? true) actions.push({
        label: 'Move to Trash',
        icon: <Trash2 className="h-4 w-4 mr-2 text-red-600" />, 
        className: 'text-red-600',
        onClick: () => router.post(route('admin.content-manager.collection.bulk-action', contentType.api_id), { action: 'delete', entries: [row.id] }, { preserveScroll: true }),
      });
    }
    if (isTrashed && (row.can?.delete ?? true)) {
      actions.push({
        label: 'Restore',
        icon: <RotateCcw className="h-4 w-4 mr-2 text-blue-600" />, 
        onClick: () => router.post(route('admin.content-manager.collection.restore', [contentType.api_id, row.id]), { tab: filters.tab }, { preserveScroll: true }),
      });
      if (canForceDelete) actions.push({
        label: 'Delete Permanently',
        icon: <Trash2 className="h-4 w-4 mr-2 text-red-600" />, 
        onClick: () => router.delete(route('admin.content-manager.collection.destroy', [contentType.api_id, row.id]), { preserveScroll: true }),
        className: 'text-red-600',
      });
    }
    return actions;
  };

  // Bulk actions (show Delete Permanently only in Trash tab), limited to what the user may do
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
          label: 'Archive',
          value: 'archive',
          icon: <FileMinus className="h-4 w-4 mr-2 text-slate-500" />,
          onClick: (ids: number[]) => router.post(route('admin.content-manager.collection.bulk-action', contentType.api_id), { action: 'archive', entries: ids }, { preserveScroll: true }),
          className: 'text-slate-600',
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
  })().filter((action) => (canPublish || !['publish', 'draft', 'archive'].includes(action.value)) && (canForceDelete || action.value !== 'delete_permanently'));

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

  const handleQuickCreateDraft = useCallback(() => {
    router.post(
      route('admin.content-manager.collection.quick-create', contentType.api_id),
      {},
      {
        preserveScroll: true,
        onError: (errors) => {
          const msg =
            typeof errors.error === 'string'
              ? errors.error
              : 'Could not create a draft. Try the full create form or check required fields.';
          toast.error(msg);
        },
      },
    );
  }, [contentType.api_id]);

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
          <Button type="button" onClick={handleQuickCreateDraft}>
            <Plus className="h-4 w-4 mr-2" />
            Add {contentType.singular_name}
          </Button>
          <Button variant="outline" type="button" asChild>
            <Link href={route('admin.content-manager.collection.create', contentType.api_id)}>Full create form</Link>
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

  const handleClearFilter = (type: 'category' | 'tag') => {
    const newFilters = { ...filters, [type]: '' };
    setFilters(newFilters);
    // Remove empty parameters from URL
    const queryParams: any = { ...newFilters };
    if (!queryParams.category) delete queryParams.category;
    if (!queryParams.tag) delete queryParams.tag;
    if (!queryParams.search) delete queryParams.search;
    
    router.get(route('admin.content-manager.collection.index', contentType.api_id), queryParams, { preserveState: true, replace: true });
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
              Manage content for {contentType.name.toLowerCase()}{canManageTypes && ` (type: ${contentType.kind})`}
            </p>
          </div>
          
          {/* Action Buttons - Always in one row */}
          <div className="flex gap-2 shrink-0">
            {canManageTypes && (
              <Button variant="outline" asChild size="sm">
                <Link href={route('admin.content-types.show', contentType.id)}>
                  <span className="hidden sm:inline">View Content Type</span>
                  <span className="sm:hidden">Type</span>
                </Link>
              </Button>
            )}
            {filters.tab !== 'trash' && contentType.kind === 'collection' && (
              <>
                {contentType.supports_categories && (
                  <Button variant="outline" asChild size="sm" className="text-muted-foreground hover:text-indigo-600 transition-colors">
                    <Link href={route('admin.content-manager.categories.index', contentType.api_id)}>
                      <List className="h-4 w-4 mr-2" />
                      <span className="hidden sm:inline">Manage Categories</span>
                      <span className="sm:hidden">Cats</span>
                    </Link>
                  </Button>
                )}
                {contentType.supports_tags && (
                  <Button variant="outline" asChild size="sm" className="text-muted-foreground hover:text-teal-600 transition-colors">
                    <Link href={route('admin.content-manager.tags.index', contentType.api_id)}>
                      <Hash className="h-4 w-4 mr-2" />
                      <span className="hidden sm:inline">Manage Tags</span>
                      <span className="sm:hidden">Tags</span>
                    </Link>
                  </Button>
                )}
                <Button type="button" size="sm" onClick={handleQuickCreateDraft}>
                  <Plus className="h-4 w-4 mr-2" />
                  <span className="hidden sm:inline">Add {contentType.singular_name}</span>
                  <span className="sm:hidden">Add</span>
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-white/90 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/50">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3 min-w-0">
              <MessageCircle className="h-5 w-5 shrink-0 text-[#880808] dark:text-red-400 mt-0.5" aria-hidden />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Comments / chat on public pages</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-2xl leading-relaxed">
                  Collection default for the floating chat widget. When off, it stays hidden unless a single entry is set to “Show”. When on,
                  you can still hide it per entry with “Hide”.
                </p>
              </div>
            </div>
            <ModernToggle
              checked={contentType.collection_settings?.allow_comments ?? true}
              onCheckedChange={(allow_comments) => {
                router.patch(
                  route('admin.content-manager.collection.frontend-comments', contentType.api_id),
                  { allow_comments },
                  {
                    preserveScroll: true,
                    onSuccess: () => toast.success(allow_comments ? 'Comments enabled for this collection.' : 'Comments disabled for this collection.'),
                    onError: () => toast.error('Could not save setting'),
                  },
                );
              }}
            />
          </div>
        </div>

      {/* Active Filters */}
      {(filters.category || filters.tag) && (
        <div className="flex items-center gap-2 mt-4 mb-2">
          <span className="text-sm font-medium text-muted-foreground mr-1">Active Filters:</span>
          {filters.category && (
            <Badge variant="secondary" className="flex items-center gap-1.5 px-3 py-1">
              Category: <span className="font-bold">{filters.category}</span>
              <button 
                onClick={() => handleClearFilter('category')}
                className="ml-1 hover:text-foreground text-muted-foreground rounded-full hover:bg-muted p-0.5 transition-colors"
                title="Clear category filter"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          {filters.tag && (
            <Badge variant="secondary" className="flex items-center gap-1.5 px-3 py-1">
              Tag: <span className="font-bold">{filters.tag}</span>
              <button 
                onClick={() => handleClearFilter('tag')}
                className="ml-1 hover:text-foreground text-muted-foreground rounded-full hover:bg-muted p-0.5 transition-colors"
                title="Clear tag filter"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
        </div>
      )}

      {/* Content Table */}
      <div className="relative mt-4">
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
