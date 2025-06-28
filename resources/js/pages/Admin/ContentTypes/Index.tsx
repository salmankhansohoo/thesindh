import React, { useCallback, useState, useEffect, useMemo } from 'react';
import { Head, router, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import TabbedTable from '@/components/TabbedTable.js';
import { Database, FileText, Edit, Eye, Trash2, Plus, Check, Minus, Ellipsis, ArrowUp, ArrowDown, RotateCcw, Copy, FileCheck } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CountUp } from '@/lib/CountUp';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';
import { Switch } from '@/components/ui/switch';
import { motion, AnimatePresence } from 'framer-motion';
import { allLucideIconMap } from '@/lib/allLucideIcons';

interface PaginatedContentTypes {
  data: any[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  links: any[];
}

interface Props {
  contentTypes: PaginatedContentTypes;
  filters: {
    search: string;
    tab: string;
    per_page: number;
  };
  tabCounts: {
    all: number;
    published: number;
    draft: number;
    trash: number;
    in_content_manager: number;
    outside_content_manager: number;
  };
  auth: any;
}

// Extracted StatBar component
const StatBar = React.memo(function StatBar({ tabCounts, contentTypes }: { tabCounts: any, contentTypes: any }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-6">
      <div className="bg-white/80 dark:bg-neutral-900/80 rounded-xl p-4 shadow-sm border border-muted-foreground/10">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-primary" />
          <span className="text-xs font-medium text-muted-foreground">Total</span>
        </div>
        <CountUp target={tabCounts.all} className="text-2xl font-bold" />
      </div>
      <div className="bg-white/80 dark:bg-neutral-900/80 rounded-xl p-4 shadow-sm border border-muted-foreground/10">
        <div className="flex items-center gap-2">
          <Check className="h-4 w-4 text-green-600" />
          <span className="text-xs font-medium text-muted-foreground">Published</span>
        </div>
        <CountUp target={tabCounts.published} className="text-2xl font-bold" />
      </div>
      <div className="bg-white/80 dark:bg-neutral-900/80 rounded-xl p-4 shadow-sm border border-muted-foreground/10">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-yellow-600" />
          <span className="text-xs font-medium text-muted-foreground">Draft</span>
        </div>
        <CountUp target={tabCounts.draft} className="text-2xl font-bold" />
      </div>
      <div className="bg-white/80 dark:bg-neutral-900/80 rounded-xl p-4 shadow-sm border border-muted-foreground/10">
        <div className="flex items-center gap-2">
          <Check className="h-4 w-4 text-green-600" />
          <span className="text-xs font-medium text-muted-foreground">In Content Manager</span>
        </div>
        <CountUp target={tabCounts.in_content_manager} className="text-2xl font-bold" />
      </div>
      <div className="bg-white/80 dark:bg-neutral-900/80 rounded-xl p-4 shadow-sm border border-muted-foreground/10">
        <div className="flex items-center gap-2">
          <Minus className="h-4 w-4 text-gray-500" />
          <span className="text-xs font-medium text-muted-foreground">Outside Content Manager</span>
        </div>
        <CountUp target={tabCounts.outside_content_manager} className="text-2xl font-bold" />
      </div>
      <div className="bg-white/80 dark:bg-neutral-900/80 rounded-xl p-4 shadow-sm border border-muted-foreground/10">
        <div className="flex items-center gap-2">
          <Trash2 className="h-4 w-4 text-red-600" />
          <span className="text-xs font-medium text-muted-foreground">Trash</span>
        </div>
        <CountUp target={tabCounts.trash} className="text-2xl font-bold" />
      </div>
    </div>
  );
});

export default function ContentTypesIndex({
  contentTypes,
  filters,
  tabCounts,
  auth,
}: Props) {
  const breadcrumbs = [
    { title: 'Dashboard', href: route('admin.dashboard') },
    { title: 'Content Types', href: route('admin.content-types.index') },
  ];

  // Tabs
  const tabs = [
    { name: 'All', key: 'all', count: tabCounts.all },
    { name: 'Published', key: 'published', count: tabCounts.published },
    { name: 'Draft', key: 'draft', count: tabCounts.draft },
    { name: 'Trash', key: 'trash', count: tabCounts.trash },
  ];

  // Table columns
  const columns = [
    {
      label: 'Name',
      render: (row: any) => (
        <div className="font-medium max-w-xs truncate">
          <Link href={route('admin.content-types.edit', row.id)} className="hover:underline">
            {row.name}
          </Link>
          {row.description && (
            <p className="text-xs text-muted-foreground truncate max-w-xs">{row.description}</p>
          )}
          <div className="text-xs text-muted-foreground">ID: {row.id}</div>
        </div>
      ),
    },
    {
      label: 'Icon',
      render: (row: any) => {
        if (row.isSectionHeader) {
          return null; // Don't show icon for section headers
        }
        
        // Get the icon component from the map
        const IconComponent = row.icon && allLucideIconMap[row.icon] ? allLucideIconMap[row.icon] : FileText;
        const iconName = row.icon || 'Default';
        const hasCustomIcon = row.icon && allLucideIconMap[row.icon];
        
        return (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex items-center gap-2 cursor-help">
                  <div className={`w-8 h-8 flex items-center justify-center rounded-lg transition-colors ${
                    hasCustomIcon 
                      ? 'bg-primary/10 hover:bg-primary/20' 
                      : 'bg-muted hover:bg-muted/80'
                  }`}>
                    <IconComponent className={`h-4 w-4 ${
                      hasCustomIcon 
                        ? 'text-primary' 
                        : 'text-muted-foreground'
                    }`} />
                  </div>
                  <div className="text-xs text-muted-foreground max-w-20 truncate">
                    {iconName}
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p>Icon: {iconName}</p>
                {!hasCustomIcon && <p className="text-xs text-muted-foreground">Using default icon</p>}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        );
      },
    },
    {
      label: 'API ID',
      render: (row: any) => <code className="text-xs bg-muted px-2 py-1 rounded">{row.api_id}</code>,
    },
    {
      label: 'Kind',
      render: (row: any) => (
        <Badge variant={row.kind === 'collection' ? 'default' : 'secondary'} className="text-xs px-2 py-0.5">
          {row.kind === 'collection' ? <Database className="inline h-3 w-3 mr-1" /> : <FileText className="inline h-3 w-3 mr-1" />}
          {row.kind}
        </Badge>
      ),
    },
    {
      label: 'Order',
      render: (row: any) => {
        if (row.isSectionHeader) {
          return null; // Don't show order for section headers
        }
        
        // Find all items in the same visibility group and status
        const sameGroupItems = groupedContentTypes.filter(item => 
          !item.isSectionHeader && 
          item.show_in_content_manager === row.show_in_content_manager &&
          item.status === row.status
        );
        
        // Sort by order to get the correct sequence
        const sortedGroupItems = sameGroupItems.sort((a, b) => (a.order || 0) - (b.order || 0));
        
        // Find the position in the sorted group (1-based index)
        const sequenceNumber = sortedGroupItems.findIndex(item => item.id === row.id) + 1;
        const isFirst = sequenceNumber === 1;
        const isLast = sequenceNumber === sortedGroupItems.length;
        
        return (
          <motion.div 
            className="flex items-center gap-2"
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
          >
            <motion.span 
              className={`text-xs font-mono px-2 py-1 rounded ${
                orderUpdateSuccess === row.id 
                  ? 'bg-green-100 text-green-800 dark:bg-green-700 dark:text-green-100' 
                  : 'bg-muted'
              }`}
              animate={orderUpdateSuccess === row.id ? { scale: [1, 1.1, 1] } : {}}
              transition={{ duration: 0.3 }}
            >
              {sequenceNumber}
            </motion.span>
            <div className="flex flex-col gap-1">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => updateOrder(row.id, 'up')}
                      disabled={updatingOrder === row.id || isFirst}
                      className="p-1 hover:bg-muted rounded text-xs transition-colors duration-200 hover:text-primary disabled:opacity-50"
                    >
                      {updatingOrder === row.id ? (
                        <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-primary"></div>
                      ) : (
                        <ArrowUp className="h-3 w-3" />
                      )}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Move up</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => updateOrder(row.id, 'down')}
                      disabled={updatingOrder === row.id || isLast}
                      className="p-1 hover:bg-muted rounded text-xs transition-colors duration-200 hover:text-primary disabled:opacity-50"
                    >
                      {updatingOrder === row.id ? (
                        <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-primary"></div>
                      ) : (
                        <ArrowDown className="h-3 w-3" />
                      )}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Move down</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </motion.div>
        );
      },
    },
    {
      label: 'Visibility',
      render: (row: any) => (
        <div className="flex items-center gap-2">
          {row.show_in_content_manager ? (
            <Check className="h-4 w-4 text-green-600" />
          ) : (
            <Minus className="h-4 w-4 text-gray-500" />
          )}
          <Badge 
            variant={row.show_in_content_manager ? "default" : "secondary"}
            className={`text-xs ${
              row.show_in_content_manager 
                ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400' 
                : 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
            }`}
          >
            {row.show_in_content_manager ? 'In Content Manager' : 'Outside Content Manager'}
          </Badge>
        </div>
      ),
    },
    {
      label: 'Entries',
      render: (row: any) => (
        row.kind === 'collection' ? (
          <Link href={route('admin.dynamic-content.index', row.id)} className="text-blue-600 hover:underline text-xs">
            {row.entries_count} {row.entries_count === 1 ? 'entry' : 'entries'}
          </Link>
        ) : (
          <span className="text-muted-foreground">-</span>
        )
      ),
    },
    {
      label: 'Status',
      render: (row: any) => (
        row.status === 'published' ? (
          <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full shadow-sm transition-colors cursor-default bg-green-100/80 text-green-800 dark:bg-green-700/80 dark:text-green-100">
            Published
          </span>
        ) : row.status === 'draft' ? (
          <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full shadow-sm transition-colors cursor-default bg-yellow-100/80 text-yellow-800 dark:bg-yellow-600/80 dark:text-yellow-100">
            Draft
          </span>
        ) : row.status === 'archived' ? (
          <Badge variant="outline" className="flex items-center gap-1">
            <Minus className="h-3 w-3 mr-1 text-gray-600" />
            Archived
          </Badge>
        ) : row.status === 'trash' ? (
          <Badge variant="destructive" className="flex items-center gap-1">
            <Trash2 className="h-3 w-3 mr-1 text-red-600" />
            Trash
          </Badge>
        ) : null
      ),
    },
  ];

  // Row actions
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [confirmBulkDeleteOpen, setConfirmBulkDeleteOpen] = useState(false);
  const [rowToDelete, setRowToDelete] = useState<any>(null);
  const [bulkIdsToDelete, setBulkIdsToDelete] = useState<number[]>([]);
  const [updatingOrder, setUpdatingOrder] = useState<number | null>(null);
  const [orderUpdateSuccess, setOrderUpdateSuccess] = useState<number | null>(null);

  // Function to trigger sidebar refresh after status changes
  const triggerSidebarRefresh = useCallback(() => {
    window.dispatchEvent(new Event('contentTypeStatusChanged'));
  }, []);

  // Function to update content type order
  const updateOrder = useCallback((id: number, direction: 'up' | 'down') => {
    setUpdatingOrder(id);
    router.post(
      route('admin.content-types.update-order', id),
      { direction },
      { 
        preserveScroll: true,
        onSuccess: () => {
          triggerSidebarRefresh();
          setUpdatingOrder(null);
          setOrderUpdateSuccess(id);
          // Refresh the page data to show the new order
          router.reload({ only: ['contentTypes'] });
        },
        onError: () => {
          setUpdatingOrder(null);
        }
      }
    );
  }, [triggerSidebarRefresh]);

  // Function to get row className with highlight for reordering
  const getRowClassName = useCallback((row: any) => {
    // Special styling for section headers
    if (row.isSectionHeader) {
      return row.className;
    }
    
    let className = 'transition-all group hover:shadow-xl hover:bg-primary/10 hover:scale-[1.01] even:bg-muted/10 cursor-default';
    
    if (updatingOrder === row.id) {
      className += ' bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-500';
    } else if (orderUpdateSuccess === row.id) {
      className += ' bg-green-50 dark:bg-green-900/20 border-l-4 border-green-500';
    }
    
    return className;
  }, [updatingOrder, orderUpdateSuccess]);

  // Row actions
  const getRowActions = useCallback((row: any) => {
    if (row.isSectionHeader) {
      return [];
    }
    const actions: any[] = [];

    // Always allow View
    actions.push({
      label: 'View',
      icon: <Eye className="h-4 w-4" />,
      asLink: route('admin.content-types.show', row.id),
    });

    // Always allow Duplicate
    actions.push({
      label: 'Duplicate',
      icon: <Copy className="h-4 w-4 text-blue-600" />,
      onClick: () => {
        router.post(route('admin.content-types.duplicate', row.id), {}, {
          preserveScroll: true,
          onSuccess: () => router.reload({ only: ['contentTypes'] })
        });
      },
      className: 'text-blue-600',
    });

    // Always allow Edit (except trash)
    if (row.status !== 'trash') {
      actions.push({
        label: 'Edit',
        icon: <Edit className="h-4 w-4" />,
        asLink: route('admin.content-types.edit', row.id),
      });
    }

    // Status-specific actions
    if (row.status === 'draft') {
      actions.push({
        label: 'Publish',
        icon: <FileCheck className="h-4 w-4 text-green-600" />,
        onClick: () => {
          router.post(
            route('admin.content-types.update-status', row.id),
            { status: 'published' },
            { preserveScroll: true, onSuccess: () => triggerSidebarRefresh() }
          );
        },
        className: 'text-green-600',
      });
      // Visibility toggle
      actions.push({
        label: row.show_in_content_manager ? 'Hide from Content Manager' : 'Show in Content Manager',
        icon: row.show_in_content_manager ? <Minus className="h-4 w-4" /> : <Check className="h-4 w-4 text-green-600" />,
        onClick: () => {
          const action = row.show_in_content_manager ? 'hide_from_content_manager' : 'show_in_content_manager';
          router.post(route('admin.content-types.bulk-action'), {
            ids: [row.id],
            action: action
          }, { preserveScroll: true, onSuccess: () => triggerSidebarRefresh() });
        },
        className: row.show_in_content_manager ? 'text-orange-600' : 'text-green-600',
      });
      // Move to trash (soft delete)
      actions.push({
        label: 'Move to Trash',
        icon: <Trash2 className="h-4 w-4 text-red-600" />,
        onClick: () => {
          router.post(route('admin.content-types.bulk-action'), {
            ids: [row.id],
            action: 'delete'
          }, { preserveScroll: true, onSuccess: () => triggerSidebarRefresh() });
        },
        className: 'text-red-600',
      });
    } else if (row.status === 'published') {
      actions.push({
        label: 'Move to Draft',
        icon: <FileText className="h-4 w-4 text-yellow-600" />,
        onClick: () => {
          router.post(
            route('admin.content-types.update-status', row.id),
            { status: 'draft' },
            { preserveScroll: true, onSuccess: () => triggerSidebarRefresh() }
          );
        },
        className: 'text-yellow-600',
      });
      actions.push({
        label: 'Move to Trash',
        icon: <Trash2 className="h-4 w-4 text-red-600" />,
        onClick: () => {
          router.post(route('admin.content-types.bulk-action'), {
            ids: [row.id],
            action: 'delete'
          }, { preserveScroll: true, onSuccess: () => triggerSidebarRefresh() });
        },
        className: 'text-red-600',
      });
      // Visibility toggle
      actions.push({
        label: row.show_in_content_manager ? 'Hide from Content Manager' : 'Show in Content Manager',
        icon: row.show_in_content_manager ? <Minus className="h-4 w-4" /> : <Check className="h-4 w-4 text-green-600" />,
        onClick: () => {
          const action = row.show_in_content_manager ? 'hide_from_content_manager' : 'show_in_content_manager';
          router.post(route('admin.content-types.bulk-action'), {
            ids: [row.id],
            action: action
          }, { preserveScroll: true, onSuccess: () => triggerSidebarRefresh() });
        },
        className: row.show_in_content_manager ? 'text-orange-600' : 'text-green-600',
      });
    } else if (row.status === 'trash') {
      actions.push({
        label: 'Restore',
        icon: <RotateCcw className="h-4 w-4 text-blue-600" />,
        onClick: () => {
          router.post(route('admin.content-types.bulk-action'), { ids: [row.id], action: 'restore' }, { preserveScroll: true, onSuccess: () => triggerSidebarRefresh() });
        },
        className: 'text-blue-600',
      });
      actions.push({
        label: 'Delete Permanently',
        icon: <Trash2 className="h-4 w-4 text-red-600" />,
        onClick: () => {
          setRowToDelete(row);
          setConfirmDeleteOpen(true);
        },
        className: 'text-red-600',
      });
    }
    return actions;
  }, [triggerSidebarRefresh]);

  // Bulk actions
  const bulkActions = (() => {
    const baseActions = [
      {
        label: 'Show in Content Manager',
        value: 'show_in_content_manager',
        icon: <Check className="h-4 w-4 text-green-600" />,
        onClick: (ids: number[]) => {
          const actualIds = ids.filter(id => typeof id === 'number');
          router.post(route('admin.content-types.bulk-action'), { 
            ids: actualIds, 
            action: 'show_in_content_manager' 
          }, { preserveScroll: true, onSuccess: () => triggerSidebarRefresh() });
        },
        className: 'text-green-600',
      },
      {
        label: 'Hide from Content Manager',
        value: 'hide_from_content_manager',
        icon: <Minus className="h-4 w-4" />,
        onClick: (ids: number[]) => {
          const actualIds = ids.filter(id => typeof id === 'number');
          router.post(route('admin.content-types.bulk-action'), { 
            ids: actualIds, 
            action: 'hide_from_content_manager' 
          }, { preserveScroll: true, onSuccess: () => triggerSidebarRefresh() });
        },
        className: 'text-orange-600',
      },
      {
        label: 'Duplicate',
        value: 'duplicate',
        icon: <Copy className="h-4 w-4 text-blue-600" />,
        onClick: (ids: number[]) => {
          const actualIds = ids.filter(id => typeof id === 'number');
          router.post(route('admin.content-types.bulk-action'), { ids: actualIds, action: 'duplicate' }, { preserveScroll: true, onSuccess: () => router.reload({ only: ['contentTypes'] }) });
        },
        className: 'text-blue-600',
      },
    ];

    if (filters.tab === 'draft') {
      return [
        ...baseActions,
        {
          label: 'Move to Trash',
          value: 'delete',
          onClick: (ids: number[]) => {
            const actualIds = ids.filter(id => typeof id === 'number');
            router.post(route('admin.content-types.bulk-action'), { ids: actualIds, action: 'delete' }, { preserveScroll: true, onSuccess: () => triggerSidebarRefresh() });
          },
        },
        {
          label: 'Publish',
          value: 'publish',
          onClick: (ids: number[]) => {
            const actualIds = ids.filter(id => typeof id === 'number');
            router.post(route('admin.content-types.bulk-action'), { ids: actualIds, action: 'publish' }, { preserveScroll: true, onSuccess: () => triggerSidebarRefresh() });
          },
          className: 'text-green-600',
        },
      ];
    } else if (filters.tab === 'published') {
      return [
        ...baseActions,
        {
          label: 'Move to Draft',
          value: 'draft',
          onClick: (ids: number[]) => {
            const actualIds = ids.filter(id => typeof id === 'number');
            router.post(route('admin.content-types.bulk-action'), { ids: actualIds, action: 'draft' }, { preserveScroll: true, onSuccess: () => triggerSidebarRefresh() });
          },
          className: 'text-yellow-600',
        },
        {
          label: 'Move to Trash',
          value: 'delete',
          onClick: (ids: number[]) => {
            const actualIds = ids.filter(id => typeof id === 'number');
            router.post(route('admin.content-types.bulk-action'), { ids: actualIds, action: 'delete' }, { preserveScroll: true, onSuccess: () => triggerSidebarRefresh() });
          },
        },
      ];
    } else if (filters.tab === 'trash') {
      return [
        {
          label: 'Restore',
          value: 'restore',
          onClick: (ids: number[]) => {
            const actualIds = ids.filter(id => typeof id === 'number');
            router.post(route('admin.content-types.bulk-action'), { ids: actualIds, action: 'restore' }, { preserveScroll: true, onSuccess: () => triggerSidebarRefresh() });
          },
          className: 'text-blue-600',
        },
        {
          label: 'Publish',
          value: 'publish',
          onClick: (ids: number[]) => {
            const actualIds = ids.filter(id => typeof id === 'number');
            router.post(route('admin.content-types.bulk-action'), { ids: actualIds, action: 'publish' }, { preserveScroll: true, onSuccess: () => triggerSidebarRefresh() });
          },
          className: 'text-green-600',
        },
        {
          label: 'Delete Permanently',
          value: 'delete_permanently',
          onClick: (ids: number[]) => {
            const actualIds = ids.filter(id => typeof id === 'number');
            setBulkIdsToDelete(actualIds);
            setConfirmBulkDeleteOpen(true);
          },
          className: 'text-red-600',
        },
      ];
    } else {
      return [
        ...baseActions,
        {
          label: 'Move to Trash',
          value: 'delete',
          onClick: (ids: number[]) => {
            const actualIds = ids.filter(id => typeof id === 'number');
            router.post(route('admin.content-types.bulk-action'), { ids: actualIds, action: 'delete' }, { preserveScroll: true, onSuccess: () => triggerSidebarRefresh() });
          },
        },
      ];
    }
  })();

  // Handlers
  const handleTabChange = (tab: string) => {
    router.get(route('admin.content-types.index'), { ...filters, tab }, { preserveState: true, replace: true });
  };
  const handlePageChange = (page: number) => {
    router.get(route('admin.content-types.index'), { ...filters, page }, { preserveState: true, replace: true });
  };
  const handlePerPageChange = (perPage: number) => {
    router.get(route('admin.content-types.index'), { ...filters, per_page: perPage }, { preserveState: true, replace: true });
  };

  // Clear success state after delay
  useEffect(() => {
    if (orderUpdateSuccess !== null) {
      const timer = setTimeout(() => {
        setOrderUpdateSuccess(null);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [orderUpdateSuccess]);

  // Group content types by visibility for better organization
  const groupedContentTypes = useMemo(() => {
    if (filters.tab === 'all' || filters.tab === 'published' || filters.tab === 'draft') {
      const inContentManager = contentTypes.data.filter(ct => ct.show_in_content_manager);
      const outsideContentManager = contentTypes.data.filter(ct => !ct.show_in_content_manager);
      
      const grouped = [];
      
      if (inContentManager.length > 0) {
        grouped.push({
          id: 'section-in-content-manager',
          isSectionHeader: true,
          title: `In Content Manager (${inContentManager.length})`,
          description: 'These content types appear inside the Content Manager section in the sidebar',
          icon: <Check className="h-4 w-4 text-green-600" />,
          className: 'bg-green-50 dark:bg-green-900/10 border-l-4 border-green-500'
        });
        grouped.push(...inContentManager);
      }
      
      if (outsideContentManager.length > 0) {
        grouped.push({
          id: 'section-outside-content-manager',
          isSectionHeader: true,
          title: `Outside Content Manager (${outsideContentManager.length})`,
          description: 'These content types appear as top-level items in the sidebar',
          icon: <Minus className="h-4 w-4 text-gray-500" />,
          className: 'bg-gray-50 dark:bg-gray-900/10 border-l-4 border-gray-500'
        });
        grouped.push(...outsideContentManager);
      }
      
      return grouped;
    }
    
    return contentTypes.data;
  }, [contentTypes.data, filters.tab]);

  // Custom columns that handle section headers
  const customColumns = useMemo(() => {
    return columns.map((col, index) => ({
      ...col,
      render: (row: any) => {
        if (row.isSectionHeader) {
          // Only render the section header in the first column
          if (index === 0) {
            return (
              <div className={`flex items-center gap-3 p-3 rounded-lg ${row.className}`}>
                {row.icon}
                <div>
                  <h3 className="font-semibold text-sm">{row.title}</h3>
                  <p className="text-xs text-muted-foreground">{row.description}</p>
                </div>
              </div>
            );
          }
          // Return empty content for other columns
          return null;
        }
        return col.render(row);
      }
    }));
  }, [columns]);

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title="Content Types" />

      {/* Stat Bar */}
      <StatBar tabCounts={tabCounts} contentTypes={contentTypes} />

      <TabbedTable
        data={groupedContentTypes}
        columns={customColumns}
        tabs={tabs}
        activeTab={filters.tab}
        onTabChange={handleTabChange}
        bulkActions={bulkActions}
        rowActions={getRowActions}
        pagination={{
          currentPage: contentTypes.current_page,
          lastPage: contentTypes.last_page,
          perPage: contentTypes.per_page,
          total: contentTypes.total,
          links: contentTypes.links,
        }}
        onPageChange={handlePageChange}
        onPerPageChange={handlePerPageChange}
        title="Content Types"
        description="Manage your dynamic content structures and data models."
        createButton={<Link href={route('admin.content-types.create')}><Button size="sm"><Plus className="h-4 w-4 mr-2" />Create Content Type</Button></Link>}
        getRowClassName={getRowClassName}
      />

      {/* Row-level permanent delete confirmation dialog */}
      <AlertDialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Permanent Delete</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete this content type? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setConfirmDeleteOpen(false)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 focus:ring-red-500"
              onClick={() => {
                if (rowToDelete) {
                  router.delete(route('admin.content-types.forceDelete', rowToDelete.id), { preserveScroll: true });
                  setConfirmDeleteOpen(false);
                  setRowToDelete(null);
                }
              }}
            >
              Delete Permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk permanent delete confirmation dialog */}
      <AlertDialog open={confirmBulkDeleteOpen} onOpenChange={setConfirmBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Bulk Permanent Delete</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete the selected content types? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setConfirmBulkDeleteOpen(false)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 focus:ring-red-500"
              onClick={() => {
                if (bulkIdsToDelete.length > 0) {
                  router.post(route('admin.content-types.bulk-action'), { ids: bulkIdsToDelete, action: 'delete_permanently' }, { preserveScroll: true });
                  setConfirmBulkDeleteOpen(false);
                  setBulkIdsToDelete([]);
                }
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
