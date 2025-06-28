import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Head, Link, useForm, router } from '@inertiajs/react';
import {
  Plus,
  Edit,
  Eye,
  Trash2,
  Database,
  FileText,
  Search,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Ellipsis,
  Undo2,
  Check,
  Minus,
  UserCircle,
} from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { motion, AnimatePresence } from 'framer-motion';
import { debounce } from 'lodash';
import { refreshContentTypeNavigation } from '@/services/contentTypeService';
import Pagination from '@/components/Pagination';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { AdvancedTable } from '@/components/AdvancedTable';

interface PaginatedContentTypes {
  data: ContentType[];
  links: {
    first: string;
    last: string;
    prev: string | null;
    next: string | null;
  };
  meta: {
    current_page: number;
    from: number;
    last_page: number;
    links: {
      url: string | null;
      label: string;
      active: boolean;
    }[];
    path: string;
    per_page: number;
    to: number;
    total: number;
  };
}

interface ContentType {
  id: number;
  name: string;
  api_id: string;
  singular_name: string;
  plural_name: string;
  kind: 'collection' | 'single';
  description?: string;
  is_translatable: boolean;
  is_published: boolean;
  entries_count: number;
  deleted_at: string | null;
  created_at: string;
  created_by?: { name: string };
  updated_at: string;
  updated_by?: { name: string };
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
    drafts: number;
    trash: number;
  };
  auth: any;
}

// AnimatedCheckbox copied from DynamicContent/Index.tsx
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

// Animated count-up hook
function useCountUp(target: number, duration = 800) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let start = 0;
    const step = Math.ceil(target / (duration / 16));
    if (target === 0) { setCount(0); return; }
    const interval = setInterval(() => {
      start += step;
      if (start >= target) {
        setCount(target);
        clearInterval(interval);
      } else {
        setCount(start);
      }
    }, 16);
    return () => clearInterval(interval);
  }, [target, duration]);
  return count;
}

export default function ContentTypesIndex({
  contentTypes,
  filters,
  tabCounts,
  auth,
}: Props) {
  const [localSearch, setLocalSearch] = useState(filters.search || '');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; item: ContentType | null }>({
    open: false,
    item: null,
  });
  const [restoreDialog, setRestoreDialog] = useState<{ open: boolean; item: ContentType | null }>({
    open: false,
    item: null,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [bulkAction, setBulkAction] = useState<string>('');
  const [expandedRows, setExpandedRows] = useState<number[]>([]);

  const { processing } = useForm();
  const activeTab = filters.tab || 'all';

  const toggleRowExpansion = (id: number) => {
    setExpandedRows(current =>
      current.includes(id)
        ? current.filter(rowId => rowId !== id)
        : [...current, id]
    );
  };

  const debouncedSearch = useCallback(
    debounce((value: string) => {
      setIsLoading(true);
      router.get(
        route('admin.content-types.index'),
        { search: value, tab: activeTab, per_page: filters.per_page },
        { preserveState: true, replace: true, onFinish: () => setIsLoading(false) }
      );
    }, 300),
    [activeTab, filters.per_page]
  );

  useEffect(() => {
    debouncedSearch(localSearch);
    return () => debouncedSearch.cancel();
  }, [localSearch, debouncedSearch]);

  useEffect(() => {
    const handleStart = () => setIsLoading(true);
    const handleFinish = () => setIsLoading(false);
    router.on('start', handleStart);
    router.on('finish', handleFinish);
    return () => {
      router.on('start', handleStart);
      router.on('finish', handleFinish);
    };
  }, []);

  const handleSelectAll = (checked: boolean | 'indeterminate') => {
    setSelectedIds(checked ? contentTypes.data.map(item => item.id) : []);
  };

  const handleSelectRow = (id: number, checked: boolean) => {
    setSelectedIds(
      checked ? [...selectedIds, id] : selectedIds.filter(selectedId => selectedId !== id)
    );
  };

  const isAllSelected = contentTypes.data.length > 0 && selectedIds.length === contentTypes.data.length;
  const isIndeterminate = selectedIds.length > 0 && !isAllSelected;

  const handleDelete = (item: ContentType) => setDeleteDialog({ open: true, item });
  const handleRestore = (item: ContentType) => setRestoreDialog({ open: true, item });

  const confirmDelete = () => {
    if (deleteDialog.item) {
      router.delete(route('admin.content-types.destroy', deleteDialog.item.id), {
        preserveScroll: true,
        onSuccess: () => {
          setDeleteDialog({ open: false, item: null });
          setSelectedIds([]);
          refreshContentTypeNavigation();
        },
      });
    }
  };

  const confirmRestore = () => {
    if (restoreDialog.item) {
      router.post(route('admin.content-types.restore', restoreDialog.item.id), {}, {
        preserveScroll: true,
        onSuccess: () => {
          setRestoreDialog({ open: false, item: null });
          setSelectedIds([]);
        },
      });
    }
  };

  const handleBulkAction = () => {
    if (!bulkAction || selectedIds.length === 0) return;
    router.post(
      route('admin.content-types.bulk-action'),
      { ids: selectedIds, action: bulkAction },
      {
        preserveScroll: true,
        onSuccess: () => {
          setSelectedIds([]);
          setBulkAction('');
          refreshContentTypeNavigation();
        },
      }
    );
  };

  const changeTab = (tab: string) => {
    if (tab === activeTab) return;
    router.get(
      route('admin.content-types.index'),
      { search: localSearch, tab: tab, per_page: filters.per_page },
      { preserveState: true, replace: true }
    );
  };

  const tabs = useMemo(() => [
    { name: 'All', key: 'all', count: tabCounts.all },
    { name: 'Published', key: 'published', count: tabCounts.published },
    { name: 'Drafts', key: 'drafts', count: tabCounts.drafts },
    { name: 'Trash', key: 'trash', count: tabCounts.trash },
  ], [tabCounts]);

  const breadcrumbs = [
    { title: 'Dashboard', href: route('admin.dashboard') },
    { title: 'Content Types', href: route('admin.content-types.index') },
  ];

  const getPageLinks = () => {
    const { current_page, last_page, links } = contentTypes.meta || {};
    if (!links) return [];
    
    const allLinks = links.slice(1, -1);
    
    if (!last_page || last_page <= 7) return allLinks;
    
    let pageLinks = [];
    if (current_page <= 4) {
      pageLinks = [...allLinks.slice(0, 5), {label: '...', url: null, active: false}, allLinks[allLinks.length - 1]];
    } else if (current_page > last_page - 4) {
      pageLinks = [allLinks[0], {label: '...', url: null, active: false}, ...allLinks.slice(last_page - 5)];
    } else {
      pageLinks = [
        allLinks[0],
        {label: '...', url: null, active: false},
        ...allLinks.slice(current_page - 2, current_page + 1),
        {label: '...', url: null, active: false},
        allLinks[allLinks.length - 1]
      ];
    }
    return pageLinks;
  }
  
  const paginationLinks = getPageLinks();

  // Define columns for AdvancedTable
  const columns = [
    {
      label: 'Name',
      render: (contentType: ContentType) => (
        <div className="font-medium max-w-xs truncate">
          <Link href={route('admin.content-types.edit', contentType.id)} className="hover:underline">
            {contentType.name}
          </Link>
          {contentType.description && (
            <p className="text-xs text-muted-foreground truncate max-w-xs">{contentType.description}</p>
          )}
          <div className="text-xs text-muted-foreground">ID: {contentType.id}</div>
        </div>
      ),
      className: 'py-1.5 px-3 max-w-xs truncate',
    },
    {
      label: 'API ID',
      render: (contentType: ContentType) => (
        <code className="text-xs bg-muted px-2 py-1 rounded">{contentType.api_id}</code>
      ),
      className: 'py-1.5 px-3',
    },
    {
      label: 'Kind',
      render: (contentType: ContentType) => (
        <Badge variant={contentType.kind === 'collection' ? 'default' : 'secondary'} className="text-xs px-2 py-0.5">
          {contentType.kind === 'collection' ? <Database className="inline h-3 w-3 mr-1" /> : <FileText className="inline h-3 w-3 mr-1" />}
          {contentType.kind}
        </Badge>
      ),
      className: 'py-1.5 px-3',
    },
    {
      label: 'Entries',
      render: (contentType: ContentType) => (
        contentType.kind === 'collection' ? (
          <Link
            href={route('admin.dynamic-content.index', contentType.id)}
            className="text-blue-600 hover:underline text-xs"
          >
            {contentType.entries_count} {contentType.entries_count === 1 ? 'entry' : 'entries'}
          </Link>
        ) : (
          <span className="text-muted-foreground">-</span>
        )
      ),
      className: 'py-1.5 px-3',
    },
    {
      label: 'Status',
      render: (contentType: ContentType) => (
        <Badge variant={contentType.is_published ? 'default' : 'secondary'} className="text-xs px-2 py-0.5 flex items-center gap-1">
          {contentType.is_published ? <Check className="h-3 w-3 mr-1 text-green-600" /> : <Minus className="h-3 w-3 mr-1 text-yellow-600" />}
          {contentType.is_published ? 'Published' : 'Draft'}
        </Badge>
      ),
      className: 'py-1.5 px-3',
    },
  ];

  // Row actions for AdvancedTable
  const getRowActions = (contentType: ContentType) => [
    {
      label: 'Edit',
      icon: <Edit className="mr-2 h-4 w-4" />,
      asLink: route('admin.content-types.edit', contentType.id),
    },
    {
      label: 'View Details',
      icon: <Eye className="mr-2 h-4 w-4" />,
      asLink: route('admin.content-types.show', contentType.id),
    },
    ...(contentType.kind === 'collection' ? [{
      label: 'View Entries',
      icon: <Database className="mr-2 h-4 w-4" />,
      asLink: route('admin.dynamic-content.index', contentType.id),
    }] : []),
    { label: '', icon: <DropdownMenuSeparator />, disabled: true },
    {
      label: activeTab === 'trash' ? 'Delete Permanently' : 'Delete',
      icon: <Trash2 className="mr-2 h-4 w-4" />,
      onClick: () => handleDelete(contentType),
      className: 'text-red-600',
    },
  ];

  // Expandable row for mobile (optional for desktop)
  const expandableRows = (contentType: ContentType) => (
    <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[10px] pt-1 border-t mt-1">
      <div>
        <p className="text-muted-foreground font-medium">Singular Name</p>
        <p>{contentType.singular_name}</p>
      </div>
      <div>
        <p className="text-muted-foreground font-medium">Plural Name</p>
        <p>{contentType.plural_name}</p>
      </div>
      <div>
        <p className="text-muted-foreground font-medium">Translatable</p>
        <p>{contentType.is_translatable ? 'Yes' : 'No'}</p>
      </div>
      <div>
        <p className="text-muted-foreground font-medium">Created By</p>
        <div className="flex items-center gap-1">
          {contentType.created_by?.name ? (
            <span className="inline-flex items-center gap-1"><UserCircle className="h-4 w-4 text-muted-foreground" /> {contentType.created_by.name}</span>
          ) : 'N/A'}
        </div>
      </div>
      <div>
        <p className="text-muted-foreground font-medium">Created</p>
        <p>{new Date(contentType.created_at).toLocaleDateString()}</p>
      </div>
      <div>
        <p className="text-muted-foreground font-medium">Updated By</p>
        <div className="flex items-center gap-1">
          {contentType.updated_by?.name ? (
            <span className="inline-flex items-center gap-1"><UserCircle className="h-4 w-4 text-muted-foreground" /> {contentType.updated_by.name}</span>
          ) : 'N/A'}
        </div>
      </div>
      <div>
        <p className="text-muted-foreground font-medium">Updated</p>
        <p>{new Date(contentType.updated_at).toLocaleDateString()}</p>
      </div>
    </div>
  );

  // Mobile card view for AdvancedTable
  const mobileCard = (contentType: ContentType) => {
    const isTrashed = !!contentType.deleted_at;
    return (
      <div key={contentType.id} className={`p-3 border-b border-muted-foreground/10 ${isTrashed ? 'opacity-60' : ''}`}>
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-2">
            <AnimatedCheckbox
              checked={selectedIds.includes(contentType.id)}
              onCheckedChange={checked => handleSelectRow(contentType.id, !!checked)}
              aria-label={`Select ${contentType.name}`}
              className="mt-1"
            />
            <div>
              <Link href={route('admin.content-types.edit', contentType.id)} className="font-medium hover:underline text-xs">
                {contentType.name}
              </Link>
              {contentType.description && (
                <p className="text-xs text-muted-foreground truncate max-w-[160px]">
                  {contentType.description}
                </p>
              )}
              <div className="text-xs text-muted-foreground">ID: {contentType.id}</div>
              <div className="flex items-center gap-2 mt-1">
                <code className="text-[10px] bg-muted px-1.5 py-0.5 rounded">{contentType.api_id}</code>
                <Badge variant={contentType.kind === 'collection' ? 'default' : 'secondary'} className="text-[10px] px-1.5 py-0.5">
                  {contentType.kind}
                </Badge>
              </div>
            </div>
          </div>
          {/* Row actions dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <span className="sr-only">Open menu</span>
                <Ellipsis className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {getRowActions(contentType).map((action, i) =>
                action.asLink ? (
                  <DropdownMenuItem asChild key={i} className={action.className} disabled={action.disabled}>
                    <a href={typeof action.asLink === 'function' ? action.asLink(contentType) : action.asLink} onClick={e => action.onClick && (e.preventDefault(), action.onClick(contentType))}>
                      {action.icon} {action.label}
                    </a>
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem key={i} onClick={() => action.onClick && action.onClick(contentType)} className={action.className} disabled={action.disabled}>
                    {action.icon} {action.label}
                  </DropdownMenuItem>
                )
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Badge variant={contentType.is_published ? 'default' : 'secondary'} className="text-[10px] px-1.5 py-0.5">
              {contentType.is_published ? 'Published' : 'Draft'}
            </Badge>
            {contentType.kind === 'collection' && (
              <Link
                href={route('admin.dynamic-content.index', contentType.id)}
                className="text-[10px] text-blue-600 hover:underline"
              >
                {contentType.entries_count} {contentType.entries_count === 1 ? 'entry' : 'entries'}
              </Link>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => toggleRowExpansion(contentType.id)}
            className="text-xs"
          >
            Details
            <ChevronDown className={`h-4 w-4 ml-1 transition-transform ${expandedRows.includes(contentType.id) ? 'rotate-180' : ''}`} />
          </Button>
        </div>
        <AnimatePresence>
          {expandedRows.includes(contentType.id) && (
            <motion.div
              initial={{ height: 0, opacity: 0, marginTop: 0 }}
              animate={{ height: 'auto', opacity: 1, marginTop: '0.5rem' }}
              exit={{ height: 0, opacity: 0, marginTop: 0 }}
              className="overflow-hidden"
            >
              {expandableRows(contentType)}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  // Animated count-up values for stat bar
  const totalTypesCount = useCountUp(tabCounts.all);
  const collectionsCount = useCountUp(contentTypes.data.filter(ct => ct.kind === 'collection').length);
  const singleTypesCount = useCountUp(contentTypes.data.filter(ct => ct.kind === 'single').length);
  const totalEntriesCount = useCountUp(contentTypes.data.reduce((sum, ct) => sum + ct.entries_count, 0));

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title="Content Types" />

      <div className="w-full mx-auto space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Content Types</h1>
            <p className="text-xs text-muted-foreground mt-1">
              Manage your dynamic content structures and data models.
            </p>
          </div>
          <Link href={route('admin.content-types.create')}>
            <Button size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Create Content Type
            </Button>
          </Link>
        </div>

        {/* Advanced Stat Bar */}
        <TooltipProvider>
          <div className="flex flex-row flex-wrap gap-4 py-2 px-1">
            <div className="backdrop-blur bg-white/60 dark:bg-neutral-800/60 rounded-full px-5 py-2 flex flex-col items-start shadow-sm border border-muted-foreground/10 min-w-[110px]">
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-xs text-muted-foreground flex items-center gap-1 cursor-help"><Database className="h-4 w-4" /> Total Types</span>
                </TooltipTrigger>
                <TooltipContent>All content types in the system</TooltipContent>
              </Tooltip>
              <span className="text-lg font-bold tabular-nums">{totalTypesCount}</span>
            </div>
            <div className="backdrop-blur bg-white/60 dark:bg-neutral-800/60 rounded-full px-5 py-2 flex flex-col items-start shadow-sm border border-muted-foreground/10 min-w-[110px]">
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-xs text-muted-foreground flex items-center gap-1 cursor-help"><FileText className="h-4 w-4" /> Collections</span>
                </TooltipTrigger>
                <TooltipContent>Types that manage multiple entries</TooltipContent>
              </Tooltip>
              <span className="text-lg font-bold tabular-nums">{collectionsCount}</span>
            </div>
            <div className="backdrop-blur bg-white/60 dark:bg-neutral-800/60 rounded-full px-5 py-2 flex flex-col items-start shadow-sm border border-muted-foreground/10 min-w-[110px]">
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-xs text-muted-foreground flex items-center gap-1 cursor-help"><FileText className="h-4 w-4" /> Single Types</span>
                </TooltipTrigger>
                <TooltipContent>Types that manage a single entry</TooltipContent>
              </Tooltip>
              <span className="text-lg font-bold tabular-nums">{singleTypesCount}</span>
            </div>
            <div className="backdrop-blur bg-white/60 dark:bg-neutral-800/60 rounded-full px-5 py-2 flex flex-col items-start shadow-sm border border-muted-foreground/10 min-w-[110px]">
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-xs text-muted-foreground flex items-center gap-1 cursor-help"><Database className="h-4 w-4" /> Total Entries</span>
                </TooltipTrigger>
                <TooltipContent>Sum of all entries in all content types</TooltipContent>
              </Tooltip>
              <span className="text-lg font-bold tabular-nums">{totalEntriesCount}</span>
            </div>
          </div>
        </TooltipProvider>

        <Card className="border border-muted-foreground/10 bg-white dark:bg-neutral-900 p-0 rounded-md relative">
          <CardContent className="p-0 relative">
            <AnimatePresence>
              {isLoading && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-white/50 dark:bg-black/50 backdrop-blur-sm z-10 flex items-center justify-center rounded-md"
                >
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
                </motion.div>
              )}
            </AnimatePresence>
            <div className="border-b">
              {/* Desktop View: Bulk Actions, Search, and Tabs */}
              <div className="hidden md:flex flex-row items-center justify-between gap-2 px-3 py-2 border-b border-muted-foreground/10">
                <div className="flex items-center gap-2">
                    <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm" disabled={selectedIds.length === 0} className="flex items-center gap-1">
                        {bulkAction ? {
                            'delete': 'Move to Trash',
                            'restore': 'Restore',
                            'delete_permanently': 'Delete Permanently'
                        }[bulkAction] || 'Bulk Actions' : 'Bulk Actions'}
                        <ChevronDown className="h-4 w-4 ml-2" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                        {activeTab !== 'trash' ? (
                        <DropdownMenuItem onClick={() => setBulkAction('delete')}>
                            <Trash2 className="mr-2 h-4 w-4" /> Move to Trash
                        </DropdownMenuItem>
                        ) : (
                        <>
                            <DropdownMenuItem onClick={() => setBulkAction('restore')}>
                            <Undo2 className="mr-2 h-4 w-4" /> Restore
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setBulkAction('delete_permanently')} className="text-red-600">
                            <Trash2 className="mr-2 h-4 w-4" /> Delete Permanently
                            </DropdownMenuItem>
                        </>
                        )}
                    </DropdownMenuContent>
                    </DropdownMenu>
                    <Button onClick={handleBulkAction} size="sm" disabled={!bulkAction || selectedIds.length === 0} className="ml-1">
                    Apply
                    </Button>
                    {selectedIds.length > 0 && (
                    <span className="text-xs text-muted-foreground ml-2">
                        {selectedIds.length} selected
                    </span>
                    )}
                    <div className="relative ml-4">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                        type="search"
                        placeholder="Search content types..."
                        className="pl-8 w-[200px] lg:w-[250px] h-8 text-xs"
                        value={localSearch}
                        onChange={e => setLocalSearch(e.target.value)}
                        />
                    </div>
                </div>
                <div className="flex items-center shrink-0">
                    {tabs.map((tab) => (
                        <button
                            key={tab.key}
                            onClick={() => changeTab(tab.key)}
                            className={`px-3 py-1 text-xs relative ${
                            activeTab === tab.key
                                ? 'font-semibold text-primary'
                                : 'text-muted-foreground hover:text-primary'
                            }`}
                        >
                            {tab.name} <span className="ml-1 text-muted-foreground">({tab.count})</span>
                            {activeTab === tab.key && (
                              <motion.div
                                layoutId="tab-indicator-desktop"
                                className="absolute left-0 right-0 bottom-0 h-0.5 bg-primary rounded"
                                initial={{ opacity: 0, y: 4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 4 }}
                                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                              />
                            )}
                        </button>
                    ))}
                </div>
              </div>

              {/* Mobile View: Tabs, Bulk Actions, and Search */}
              <div className="md:hidden">
                {/* Tabs */}
                <div className="grid grid-cols-4 w-full border-b">
                    {tabs.map((tab) => (
                    <button
                        key={tab.key}
                        onClick={() => changeTab(tab.key)}
                        className={`px-2 py-1 text-xs relative text-center flex flex-col items-center ${
                        activeTab === tab.key
                            ? 'font-semibold text-primary'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <span className="mb-1">{tab.name}</span>
                        <span className="text-[10px] text-muted-foreground">({tab.count})</span>
                        {activeTab === tab.key && (
                          <motion.div
                            layoutId="tab-indicator-mobile"
                            className="absolute left-0 right-0 bottom-0 h-0.5 bg-primary rounded"
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 4 }}
                            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                          />
                        )}
                    </button>
                    ))}
                </div>

                {/* Bulk Actions and Search */}
                <div className="flex flex-col gap-2 p-3 border-b">
                    <div className="flex items-center gap-2">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" size="sm" disabled={selectedIds.length === 0} className="flex items-center gap-1">
                                {bulkAction ? {
                                    'delete': 'Move to Trash',
                                    'restore': 'Restore',
                                    'delete_permanently': 'Delete Permanently'
                                }[bulkAction] || 'Bulk Actions' : 'Bulk Actions'}
                                <ChevronDown className="h-4 w-4 ml-2" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                                {activeTab !== 'trash' ? (
                                <DropdownMenuItem onClick={() => setBulkAction('delete')}>
                                    <Trash2 className="mr-2 h-4 w-4" /> Move to Trash
                                </DropdownMenuItem>
                                ) : (
                                <>
                                    <DropdownMenuItem onClick={() => setBulkAction('restore')}>
                                    <Undo2 className="mr-2 h-4 w-4" /> Restore
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setBulkAction('delete_permanently')} className="text-red-600">
                                    <Trash2 className="mr-2 h-4 w-4" /> Delete Permanently
                                    </DropdownMenuItem>
                                </>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                        <Button onClick={handleBulkAction} size="sm" disabled={!bulkAction || selectedIds.length === 0} className="ml-1">
                            Apply
                        </Button>
                        {selectedIds.length > 0 && (
                            <span className="text-xs text-muted-foreground ml-2">
                                {selectedIds.length} selected
                            </span>
                        )}
                    </div>
                    <div className="relative w-full">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="search"
                            placeholder="Search content types..."
                            className="pl-8 w-full h-8 text-xs"
                            value={localSearch}
                            onChange={e => setLocalSearch(e.target.value)}
                        />
                    </div>
                </div>
              </div>
            </div>

            {/* Desktop Table */}
            <Table className="text-xs hidden sm:table" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
              <TableHeader>
                <TableRow className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-muted-foreground/10">
                  <TableHead className="w-[32px] py-1.5 px-3">
                    <AnimatedCheckbox
                      checked={isAllSelected || isIndeterminate}
                      onCheckedChange={handleSelectAll}
                      aria-label="Select all"
                    >
                        {isIndeterminate && <Minus />}
                    </AnimatedCheckbox>
                  </TableHead>
                  <TableHead className="py-1.5 px-3">Name</TableHead>
                  <TableHead className="py-1.5 px-3">API ID</TableHead>
                  <TableHead className="py-1.5 px-3">Kind</TableHead>
                  <TableHead className="py-1.5 px-3">Entries</TableHead>
                  <TableHead className="py-1.5 px-3">Status</TableHead>
                  <TableHead className="text-right py-1.5 px-3">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {contentTypes.data.length > 0 ? (
                  contentTypes.data.map(contentType => (
                    <TableRow key={contentType.id} data-state={selectedIds.includes(contentType.id) && 'selected'}
                      className="transition-shadow group even:bg-muted/10 hover:shadow-md hover:bg-primary/5">
                      <TableCell className="py-1.5 px-3">
                        <AnimatedCheckbox
                          checked={selectedIds.includes(contentType.id)}
                          onCheckedChange={checked => handleSelectRow(contentType.id, !!checked)}
                          aria-label={`Select ${contentType.name}`}
                        />
                      </TableCell>
                      <TableCell className="font-medium py-1.5 px-3 max-w-xs truncate">
                        <Link href={route('admin.content-types.edit', contentType.id)} className="hover:underline">
                            {contentType.name}
                        </Link>
                        {contentType.description && (
                          <p className="text-xs text-muted-foreground truncate max-w-xs">
                            {contentType.description}
                          </p>
                        )}
                        <div className="text-xs text-muted-foreground">ID: {contentType.id}</div>
                      </TableCell>
                      <TableCell className="py-1.5 px-3">
                        <code className="text-xs bg-muted px-2 py-1 rounded">{contentType.api_id}</code>
                      </TableCell>
                      <TableCell className="py-1.5 px-3">
                        <Badge variant={contentType.kind === 'collection' ? 'default' : 'secondary'} className="text-xs px-2 py-0.5">
                          {contentType.kind === 'collection' ? <Database className="inline h-3 w-3 mr-1" /> : <FileText className="inline h-3 w-3 mr-1" />}
                          {contentType.kind}
                        </Badge>
                      </TableCell>
                      <TableCell className="py-1.5 px-3">
                        {contentType.kind === 'collection' ? (
                          <Link
                            href={route('admin.dynamic-content.index', contentType.id)}
                            className="text-blue-600 hover:underline text-xs"
                          >
                            {contentType.entries_count} {contentType.entries_count === 1 ? 'entry' : 'entries'}
                          </Link>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="py-1.5 px-3">
                        <Badge variant={contentType.is_published ? 'default' : 'secondary'} className="text-xs px-2 py-0.5 flex items-center gap-1">
                          {contentType.is_published ? <Check className="h-3 w-3 mr-1 text-green-600" /> : <Minus className="h-3 w-3 mr-1 text-yellow-600" />}
                          {contentType.is_published ? 'Published' : 'Draft'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right py-1.5 px-3">
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon" aria-label="Actions">
                                    <Ellipsis className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem asChild>
                                    <Link href={route('admin.content-types.edit', contentType.id)}>
                                      <Edit className="mr-2 h-4 w-4" /> Edit
                                    </Link>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem asChild>
                                    <Link href={route('admin.content-types.show', contentType.id)}>
                                      <Eye className="mr-2 h-4 w-4" /> View Details
                                    </Link>
                                  </DropdownMenuItem>
                                  {contentType.kind === 'collection' && (
                                    <DropdownMenuItem asChild>
                                      <Link href={route('admin.dynamic-content.index', contentType.id)}>
                                        <Database className="mr-2 h-4 w-4" /> View Entries
                                      </Link>
                                    </DropdownMenuItem>
                                  )}
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem onClick={() => handleDelete(contentType)} className="text-red-600">
                                    <Trash2 className="mr-2 h-4 w-4" /> Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TooltipTrigger>
                            <TooltipContent>Actions</TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="h-16 text-center text-xs">
                      No content types found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            {/* Mobile Card View */}
            <div className="sm:hidden">
                {contentTypes.data.length > 0 ? (
                    contentTypes.data.map(contentType => {
                        const isTrashed = !!contentType.deleted_at;
                        return (
                            <div key={contentType.id} className={`p-3 border-b border-muted-foreground/10 ${isTrashed ? 'opacity-60' : ''}`}>
                                <div className="flex items-start justify-between">
                                    <div className="flex items-start gap-2">
                                        <AnimatedCheckbox
                                            checked={selectedIds.includes(contentType.id)}
                                            onCheckedChange={checked => handleSelectRow(contentType.id, !!checked)}
                                            aria-label={`Select ${contentType.name}`}
                                            className="mt-1"
                                        />
                                        <div>
                                            <Link href={route('admin.content-types.edit', contentType.id)} className="font-medium hover:underline text-xs">
                                                {contentType.name}
                                            </Link>
                                            {contentType.description && (
                                                <p className="text-xs text-muted-foreground truncate max-w-[160px]">
                                                    {contentType.description}
                                                </p>
                                            )}
                                            <div className="text-xs text-muted-foreground">ID: {contentType.id}</div>
                                            <div className="flex items-center gap-2 mt-1">
                                                <code className="text-[10px] bg-muted px-1.5 py-0.5 rounded">{contentType.api_id}</code>
                                                <Badge variant={contentType.kind === 'collection' ? 'default' : 'secondary'} className="text-[10px] px-1.5 py-0.5">
                                                    {contentType.kind}
                                                </Badge>
                                            </div>
                                        </div>
                                    </div>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon">
                                                <span className="sr-only">Open menu</span>
                                                <Ellipsis className="h-4 w-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            {activeTab !== 'trash' ? (
                                                <>
                                                    <DropdownMenuItem asChild>
                                                        <Link href={route('admin.content-types.edit', contentType.id)}>
                                                            <Edit className="mr-2 h-4 w-4" /> Edit
                                                        </Link>
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem asChild>
                                                        <Link href={route('admin.content-types.show', contentType.id)}>
                                                            <Eye className="mr-2 h-4 w-4" /> View Details
                                                        </Link>
                                                    </DropdownMenuItem>
                                                    {contentType.kind === 'collection' && (
                                                        <DropdownMenuItem asChild>
                                                            <Link href={route('admin.dynamic-content.index', contentType.id)}>
                                                                <Database className="mr-2 h-4 w-4" /> View Entries
                                                            </Link>
                                                        </DropdownMenuItem>
                                                    )}
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem onClick={() => handleDelete(contentType)} className="text-red-600">
                                                        <Trash2 className="mr-2 h-4 w-4" /> Move to Trash
                                                    </DropdownMenuItem>
                                                </>
                                            ) : (
                                                <>
                                                    <DropdownMenuItem onClick={() => handleRestore(contentType)}>
                                                        <Undo2 className="mr-2 h-4 w-4" /> Restore
                                                    </DropdownMenuItem>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem onClick={() => handleDelete(contentType)} className="text-red-600">
                                                        <Trash2 className="mr-2 h-4 w-4" /> Delete Permanently
                                                    </DropdownMenuItem>
                                                </>
                                            )}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                                <div className="mt-2 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <Badge variant={contentType.is_published ? 'default' : 'secondary'} className="text-[10px] px-1.5 py-0.5">
                                            {contentType.is_published ? 'Published' : 'Draft'}
                                        </Badge>
                                        {contentType.kind === 'collection' && (
                                            <Link
                                                href={route('admin.dynamic-content.index', contentType.id)}
                                                className="text-[10px] text-blue-600 hover:underline"
                                            >
                                                {contentType.entries_count} {contentType.entries_count === 1 ? 'entry' : 'entries'}
                                            </Link>
                                        )}
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => toggleRowExpansion(contentType.id)}
                                        className="text-xs"
                                    >
                                        Details
                                        <ChevronDown className={`h-4 w-4 ml-1 transition-transform ${expandedRows.includes(contentType.id) ? 'rotate-180' : ''}`} />
                                    </Button>
                                </div>
                                <AnimatePresence>
                                {expandedRows.includes(contentType.id) && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0, marginTop: 0 }}
                                        animate={{ height: 'auto', opacity: 1, marginTop: '0.5rem' }}
                                        exit={{ height: 0, opacity: 0, marginTop: 0 }}
                                        className="overflow-hidden"
                                    >
                                        <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[10px] pt-1 border-t mt-1">
                                            <div>
                                                <p className="text-muted-foreground font-medium">Singular Name</p>
                                                <p>{contentType.singular_name}</p>
                                            </div>
                                            <div>
                                                <p className="text-muted-foreground font-medium">Plural Name</p>
                                                <p>{contentType.plural_name}</p>
                                            </div>
                                            <div>
                                                <p className="text-muted-foreground font-medium">Translatable</p>
                                                <p>{contentType.is_translatable ? 'Yes' : 'No'}</p>
                                            </div>
                                            <div>
                                                <p className="text-muted-foreground font-medium">Created By</p>
                                                <div className="flex items-center gap-1">
                                                  {contentType.created_by?.name ? (
                                                    <span className="inline-flex items-center gap-1"><UserCircle className="h-4 w-4 text-muted-foreground" /> {contentType.created_by.name}</span>
                                                  ) : 'N/A'}
                                                </div>
                                            </div>
                                            <div>
                                                <p className="text-muted-foreground font-medium">Created</p>
                                                <p>{new Date(contentType.created_at).toLocaleDateString()}</p>
                                            </div>
                                            <div>
                                                <p className="text-muted-foreground font-medium">Updated By</p>
                                                <div className="flex items-center gap-1">
                                                  {contentType.updated_by?.name ? (
                                                    <span className="inline-flex items-center gap-1"><UserCircle className="h-4 w-4 text-muted-foreground" /> {contentType.updated_by.name}</span>
                                                  ) : 'N/A'}
                                                </div>
                                            </div>
                                            <div>
                                                <p className="text-muted-foreground font-medium">Updated</p>
                                                <p>{new Date(contentType.updated_at).toLocaleDateString()}</p>
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                                </AnimatePresence>
                            </div>
                        );
                    })
                ) : (
                    <div className="h-16 text-center flex items-center justify-center text-xs">
                        No content types found.
                    </div>
                )}
            </div>
            
            {/* Table Footer with Pagination */}
            {contentTypes.meta ? (
              <div className="border-t border-muted-foreground/10 bg-muted/30">
                {/* Mobile Footer */}
                <div className="sm:hidden px-4 py-3">
                  {/* Row 1: Showing and Page Info */}
                  <div className="flex items-center justify-between text-sm">
                    <div className="text-muted-foreground">
                      {contentTypes.data.length > 0 ? (
                        `Showing ${(contentTypes.meta.current_page - 1) * contentTypes.meta.per_page + 1}–${(contentTypes.meta.current_page - 1) * contentTypes.meta.per_page + contentTypes.data.length} of ${contentTypes.meta.total}`
                      ) : (
                        `0 of ${contentTypes.meta.total} entries`
                      )}
                    </div>
                    <div className="font-medium">
                      Page {contentTypes.meta.current_page} of {contentTypes.meta.last_page}
                    </div>
                  </div>

                  {/* Row 2: Centered Controls */}
                  <div className="mt-4 flex flex-col items-center gap-4">
                    {/* Rows per page dropdown */}
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">Rows per page</p>
                      <Select value={String(filters.per_page)} onValueChange={val => {
                        router.get(route('admin.content-types.index'), { per_page: val, tab: activeTab, search: localSearch }, { preserveState: true, replace: true });
                      }}>
                        <SelectTrigger className="h-8 w-[70px]">
                          <SelectValue placeholder={`${filters.per_page}`} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="10">10</SelectItem>
                          <SelectItem value="25">25</SelectItem>
                          <SelectItem value="50">50</SelectItem>
                          <SelectItem value="100">100</SelectItem>
                          <SelectItem value="500">500</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {/* Pagination */}
                    <div className="transform scale-90">
                      <Pagination links={contentTypes.meta.links} />
                    </div>
                  </div>
                </div>

                {/* Desktop Footer */}
                <div className="hidden sm:flex items-center justify-between px-4 py-3">
                  <div className="flex items-center gap-x-6">
                    <div className="text-sm text-muted-foreground">
                      {contentTypes.data.length > 0 ? (
                        `Showing ${(contentTypes.meta.current_page - 1) * contentTypes.meta.per_page + contentTypes.data.length} of ${contentTypes.meta.total}`
                      ) : (
                        `0 of ${contentTypes.meta.total} entries`
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">Rows per page</p>
                      <Select value={String(filters.per_page)} onValueChange={val => {
                        router.get(route('admin.content-types.index'), { per_page: val, tab: activeTab, search: localSearch }, { preserveState: true, replace: true });
                      }}>
                        <SelectTrigger className="h-8 w-[70px]">
                          <SelectValue placeholder={`${filters.per_page}`} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="10">10</SelectItem>
                          <SelectItem value="25">25</SelectItem>
                          <SelectItem value="50">50</SelectItem>
                          <SelectItem value="100">100</SelectItem>
                          <SelectItem value="500">500</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="text-sm font-medium">
                      Page {contentTypes.meta.current_page} of {contentTypes.meta.last_page}
                    </div>
                  </div>
                  <div>
                    <Pagination links={contentTypes.meta.links} />
                  </div>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <AlertDialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {activeTab === 'trash' ? 'Delete Permanently' : 'Are you absolutely sure?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {activeTab === 'trash'
                ? `This action will permanently delete "${deleteDialog.item?.name}". This will also delete all associated entries and cannot be undone.`
                : `This action will move "${deleteDialog.item?.name}" to the trash.`
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={processing}
              className="bg-red-600 hover:bg-red-700"
            >
              {processing ? 'Deleting...' : activeTab === 'trash' ? 'Delete Permanently' : 'Confirm'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={restoreDialog.open} onOpenChange={(open) => setRestoreDialog({ ...restoreDialog, open })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restore Content Type</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to restore "{restoreDialog.item?.name}"?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmRestore} disabled={processing}>
              {processing ? 'Restoring...' : 'Restore'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
}
