import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, ChevronDown, X, Trash2, Undo2, MoreVertical } from 'lucide-react';
import Pagination from '@/components/Pagination';
import { Link } from '@inertiajs/react';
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
import Spinner from '@/components/ui/Spinner';

const AnimatedCheckbox: React.FC<React.ComponentProps<typeof Checkbox>> = (props) => (
  <Checkbox {...props} className={props.className}>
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

interface Column<RowType> {
  label: string;
  render: (row: RowType) => React.ReactNode;
  className?: string;
}

interface Tab {
  name: string;
  key: string;
  count: number;
}

export interface BulkAction {
  label: string;
  value: string;
  onClick?: (selectedIds: number[]) => void;
  className?: string;
  icon?: React.ReactNode;
}

export interface RowAction {
  label: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  asLink?: string;
  className?: string;
  disabled?: boolean;
}

interface PaginationProps {
  currentPage: number;
  lastPage: number;
  perPage: number;
  total: number;
  links: any;
}

interface TabbedTableProps<RowType = any> {
  data: RowType[];
  columns: Column<RowType>[];
  tabs?: Tab[];
  activeTab?: string;
  onTabChange?: (tabKey: string) => void;
  searchFields?: (keyof RowType)[];
  bulkActions?: BulkAction[];
  rowActions?: (row: RowType) => RowAction[];
  selectable?: boolean;
  loading?: boolean;
  pagination?: PaginationProps;
  onPageChange?: (page: number) => void;
  onPerPageChange?: (perPage: number) => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  createButton?: React.ReactNode;
  tabsHeading?: React.ReactNode;
  onDeleteRow?: (row: RowType, onDone: () => void) => void;
  deleteLabel?: string;
  getRowClassName?: (row: RowType) => string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
}

const TabbedTable = <RowType extends { id: number | string }>({
  data,
  columns,
  tabs,
  activeTab: externalActiveTab,
  onTabChange: externalOnTabChange,
  searchFields,
  bulkActions = [],
  rowActions,
  selectable = true,
  loading = false,
  pagination,
  onPageChange,
  onPerPageChange,
  title,
  description,
  createButton,
  tabsHeading,
  onDeleteRow,
  deleteLabel,
  getRowClassName,
  searchValue: externalSearchValue,
  onSearchChange: externalOnSearchChange,
}: TabbedTableProps<RowType>) => {
  // Internal state
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectedBulkAction, setSelectedBulkAction] = useState<string>('');
  const [localSearchValue, setLocalSearchValue] = useState<string>('');
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [rowToDelete, setRowToDelete] = useState<RowType | null>(null);
  const deleteActionLabel = deleteLabel || 'Delete';

  // Use external activeTab as source of truth if provided
  const isControlled = typeof externalActiveTab !== 'undefined' && externalActiveTab !== null;
  const [internalActiveTab, setInternalActiveTab] = useState<string>(tabs?.[0]?.key ?? '');
  const activeTab = isControlled ? externalActiveTab! : internalActiveTab;

  // Determine if using external search
  const useExternalSearch = typeof externalSearchValue !== 'undefined' && typeof externalOnSearchChange === 'function';
  const currentSearchValue = useExternalSearch ? externalSearchValue! : localSearchValue;
  const setCurrentSearchValue = useExternalSearch ? externalOnSearchChange! : setLocalSearchValue;

  // Debounced search effect (only for internal search)
  useEffect(() => {
    if (useExternalSearch) return;
    if (localSearchValue.length > 0) setIsSearching(true);
    const timer = setTimeout(() => setIsSearching(false), 400);
    return () => clearTimeout(timer);
  }, [localSearchValue, useExternalSearch]);

  // Filtering logic (only for internal search)
  let filteredData = data;
  if (!useExternalSearch) {
    // 1. Tab filtering (if tabs and activeTab)
    if (tabs && activeTab) {
      filteredData = filteredData.filter(row => {
        // Trash tab: show only deleted
        if (activeTab === 'trash') {
          return (row as any).deleted_at != null;
        }
        // All tab: show only not deleted
        if (activeTab === 'all') {
          return (row as any).deleted_at == null;
        }
        // Published/draft: show only not deleted and status matches
        if ((activeTab === 'published' || activeTab === 'draft') && 'status' in row) {
          return (row as any).status === activeTab && (row as any).deleted_at == null;
        }
        // Fallback: tabKey or status
        if ('tabKey' in row) return (row as any).tabKey === activeTab;
        if ('status' in row) return (row as any).status === activeTab || activeTab === 'all';
        return true;
      });
    }
    // 2. Search filtering
    if (localSearchValue.trim().length > 0) {
      const search = localSearchValue.trim().toLowerCase();
      filteredData = filteredData.filter(row => {
        const fields = searchFields || Object.keys(row);
        return fields.some(field => {
          const val = (row as any)[field];
          return typeof val === 'string' && val.toLowerCase().includes(search);
        });
      });
    }
  }
  // If using external search, filteredData is just data (server filtered)

  // Bulk actions handler (including duplication)
  const handleBulkAction = () => {
    if (!selectedBulkAction || selectedIds.length === 0) return;
    const action = bulkActions.find(a => a.value === selectedBulkAction);
    if (action && action.onClick) {
      action.onClick(selectedIds);
      setSelectedIds([]);
      setSelectedBulkAction('');
    } else if (selectedBulkAction === 'duplicate') {
      // Default duplication: just call rowActions duplicate if available
      selectedIds.forEach(id => {
        const row = filteredData.find(r => r.id === id);
        if (row && rowActions) {
          const actions = rowActions(row);
          const dup = actions?.find(a => a.label.toLowerCase().includes('duplicate'));
          if (dup && dup.onClick) dup.onClick();
        }
      });
      setSelectedIds([]);
      setSelectedBulkAction('');
    }
  };

  // Row action handler (including duplication)
  const handleRowAction = (action: RowAction, row: RowType) => {
    if (action.label === deleteActionLabel && onDeleteRow) {
      setRowToDelete(row);
      setDeleteDialogOpen(true);
    } else if (action.onClick) {
      action.onClick();
    }
  };

  // Selection logic
  const selectableRows = filteredData.filter((row: any) => !row.isSectionHeader);
  const allIds = selectableRows.map((row: any) => row.id);
  const isAllSelected = allIds.length > 0 && allIds.every(id => selectedIds.includes(id));
  const isIndeterminate = selectedIds.length > 0 && !isAllSelected;
  const handleSelectAll = (checked: boolean | 'indeterminate') => {
    setSelectedIds(checked ? allIds : []);
  };
  const handleSelectRow = (id: number, checked: boolean) => {
    setSelectedIds(
      checked ? [...selectedIds, id] : selectedIds.filter(selectedId => selectedId !== id)
    );
  };

  // Tab change handler
  const handleTabChange = (tabKey: string) => {
    if (!isControlled) setInternalActiveTab(tabKey);
    if (externalOnTabChange) externalOnTabChange(tabKey);
    setSelectedIds([]); // clear selection on tab change
  };

  // Check if we have any non-section-header rows
  const hasRegularRows = filteredData.some((row: any) => !row.isSectionHeader);

  // If tabs change, reset internal active tab if uncontrolled
  useEffect(() => {
    if (!isControlled && tabs && tabs.length > 0) {
      setInternalActiveTab(tabs[0].key);
    }
  }, [tabs]);

  return (
    <div className="w-full mx-auto space-y-6">
      {/* Header */}
      {(title || description || createButton) && (
        <div className={
          title || description
            ? "flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
            : "flex justify-end"
        }>
          {(title || description) && (
            <div>
              {title && <h1 className="text-2xl font-bold tracking-tight">{title}</h1>}
              {description && <p className="text-xs text-muted-foreground mt-1">{description}</p>}
            </div>
          )}
          {createButton && (
            <div className="flex items-center gap-2">
              {createButton}
            </div>
          )}
        </div>
      )}

      <Card className="py-0 overflow-hidden shadow-lg bg-white/90 dark:bg-neutral-900/90">
        <CardContent className="p-0">
          {/* Tabs and Actions Header */}
          <div className="flex flex-col gap-2 p-3 border-b bg-white/60 dark:bg-neutral-900/60 rounded-b-2xl shadow-sm">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              {/* Left side - Bulk actions and search */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 w-full sm:w-auto">
                {bulkActions.length > 0 && (
                  <div className="flex items-center gap-2">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm" disabled={selectedIds.length === 0} className="flex items-center gap-1 rounded-full shadow-sm cursor-pointer">
                          {selectedBulkAction
                            ? bulkActions.find(a => a.value === selectedBulkAction)?.label || 'Bulk Actions'
                            : 'Bulk Actions'}
                          <ChevronDown className="h-4 w-4 ml-2" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="rounded-xl shadow-lg cursor-pointer">
                        {bulkActions.map(action => (
                          <DropdownMenuItem key={action.value} onClick={() => setSelectedBulkAction(action.value)} className={action.className + ' flex items-center gap-2 cursor-pointer'}>
                            {action.icon}
                            {action.label}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <Button onClick={handleBulkAction} size="sm" disabled={!selectedBulkAction || selectedIds.length === 0} className="rounded-full shadow-sm cursor-pointer">
                      Apply
                    </Button>
                    {selectedIds.length > 0 && (
                      <span className="text-xs text-muted-foreground cursor-help">
                        {selectedIds.length} selected
                      </span>
                    )}
                  </div>
                )}
                <div className="relative w-full sm:w-auto cursor-text">
                  <Search className={`absolute left-3 top-2.5 h-4 w-4 transition-colors ${
                    isSearching ? 'text-primary' : 'text-muted-foreground'
                  }`} />
                  <Input
                    type="search"
                    placeholder="Search..."
                    className="pl-10 w-full sm:w-64 h-9 text-xs rounded-full bg-white/80 dark:bg-neutral-800/80 shadow-sm cursor-text"
                    value={currentSearchValue}
                    onChange={e => setCurrentSearchValue(e.target.value)}
                    disabled={false}
                    onKeyDown={(e) => {
                      // Prevent form submission on Enter
                      if (e.key === 'Enter') {
                        e.preventDefault();
                      }
                    }}
                    // Prevent focus loss during typing
                    onBlur={(e) => {
                      // Only blur if clicking outside the search area
                      if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                        // Allow normal blur behavior
                      }
                    }}
                  />
                  {isSearching ? (
                    <Spinner />
                  ) : (
                    currentSearchValue && (
                      <button
                        type="button"
                        onClick={() => setCurrentSearchValue('')}
                        className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 z-20"
                        aria-label="Clear search"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Right side - Tabs */}
              {tabs && tabs.length > 0 && (
                <div className="flex flex-wrap justify-center sm:justify-end gap-0 w-full sm:w-auto">
                  {tabs.map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => handleTabChange(tab.key)}
                      className={`relative px-4 py-2 text-sm font-semibold transition-all focus:outline-none cursor-pointer flex flex-col items-center ${
                        activeTab === tab.key
                          ? 'border-primary text-primary font-bold bg-transparent'
                          : 'border-transparent text-muted-foreground hover:text-primary bg-transparent'
                      }`}
                      style={{ minWidth: 80, background: 'transparent' }}
                      type="button"
                      aria-current={activeTab === tab.key ? 'page' : undefined}
                    >
                      <span className="block">
                        {tab.name}
                      </span>
                      <span className="block text-muted-foreground font-normal text-xs mt-1">
                        ({tab.count})
                      </span>
                      {activeTab === tab.key && (
                        <motion.div
                          layoutId="tab-underline-mobile"
                          className="absolute left-2 right-2 bottom-0 h-0.5 bg-primary rounded-full z-0"
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 4 }}
                          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                        />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            {/* Desktop Table */}
            <Table className="text-xs overflow-hidden shadow-lg bg-white/90 dark:bg-neutral-900/90 hidden sm:table" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
              <TableHeader>
                <TableRow className="bg-white/80 dark:bg-neutral-900/80">
                  {selectable && hasRegularRows && (
                    <TableHead className="w-[32px] py-2 px-3">
                      <AnimatedCheckbox
                        checked={isAllSelected || isIndeterminate}
                        onCheckedChange={handleSelectAll}
                        aria-label="Select all"
                      />
                    </TableHead>
                  )}
                  {columns.map((col, i) => (
                    <TableHead key={i} className={col.className + ' py-2 px-3'}>{col.label}</TableHead>
                  ))}
                  {rowActions && hasRegularRows && <TableHead className="text-right py-2 px-3">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredData.length > 0 ? (
                  <AnimatePresence mode="popLayout">
                    {filteredData.map((row: any, idx: number) => (
                      <motion.tr
                        key={row.id}
                        layout
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ 
                          type: "spring", 
                          stiffness: 300, 
                          damping: 30,
                          layout: { duration: 0.3 }
                        }}
                        data-state={selectedIds.includes(row.id) && 'selected'}
                        className={`transition-all group hover:shadow-xl hover:bg-primary/10 hover:scale-[1.01] even:bg-muted/10 cursor-default ${getRowClassName && getRowClassName(row)}`}
                      >
                        {selectable && !row.isSectionHeader && (
                          <TableCell className="py-2 px-3">
                            <AnimatedCheckbox
                              checked={selectedIds.includes(row.id)}
                              onCheckedChange={checked => handleSelectRow(row.id, !!checked)}
                              aria-label={`Select row ${row.id}`}
                            />
                          </TableCell>
                        )}
                        {row.isSectionHeader ? (
                          <TableCell 
                            colSpan={columns.length + (selectable && hasRegularRows ? 1 : 0) + (rowActions && hasRegularRows ? 1 : 0)} 
                            className="py-2 px-3"
                          >
                            {columns[0].render(row)}
                          </TableCell>
                        ) : (
                          columns.map((col, i) => (
                            <TableCell key={i} className={col.className + ' py-2 px-3'}>{col.render(row)}</TableCell>
                          ))
                        )}
                        {rowActions && !row.isSectionHeader && (
                          <TableCell className="text-right py-2 px-3">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" aria-label="Actions" className="rounded-full cursor-pointer">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="rounded-xl shadow-lg cursor-pointer">
                                {rowActions(row).map((action, i) => (
                                  action.asLink ? (
                                    <DropdownMenuItem asChild key={i} className={action.className + ' flex items-center gap-2 cursor-pointer'} disabled={action.disabled}>
                                      <Link href={action.asLink} onClick={e => action.onClick && (e.preventDefault(), action.onClick())} className="flex items-center gap-2">
                                        {action.icon} {action.label}
                                      </Link>
                                    </DropdownMenuItem>
                                  ) : (
                                    <DropdownMenuItem key={i} onClick={() => handleRowAction(action, row)} className={action.className + ' flex items-center gap-2 cursor-pointer'} disabled={action.disabled}>
                                      {action.icon} {action.label}
                                    </DropdownMenuItem>
                                  )
                                ))}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        )}
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                ) : (
                  <TableRow>
                    <TableCell colSpan={columns.length + (selectable && hasRegularRows ? 1 : 0) + (rowActions && hasRegularRows ? 1 : 0)} className="h-16 text-center text-xs">
                      {isSearching ? (
                        <div className="flex items-center justify-center gap-2">
                          <Spinner />
                          <span>Searching...</span>
                        </div>
                      ) : (
                        'No results found.'
                      )}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            {/* Mobile Card/List View */}
            <div className="sm:hidden flex flex-col gap-4">
              {filteredData.length > 0 ? (
                <AnimatePresence mode="popLayout">
                  {filteredData.map((row: any, idx: number) => (
                    <motion.div 
                      key={row.id} 
                      layout
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ 
                        type: "spring", 
                        stiffness: 300, 
                        damping: 30,
                        layout: { duration: 0.3 }
                      }}
                      className={`${row.isSectionHeader ? 'bg-transparent shadow-none' : 'bg-white/90 dark:bg-neutral-900/90 shadow rounded-xl'} p-4 flex flex-col gap-2 ${getRowClassName && getRowClassName(row)}`}
                    >
                      {row.isSectionHeader ? (
                        // Section header for mobile
                        <div className={`flex items-center gap-3 p-3 rounded-lg ${row.className} border border-muted-foreground/20`}>
                          {row.icon}
                          <div>
                            <h3 className="font-semibold text-sm">{row.title}</h3>
                            <p className="text-xs text-muted-foreground">{row.description}</p>
                          </div>
                        </div>
                      ) : (
                        // Regular content row for mobile
                        <>
                          {selectable && (
                            <div className="flex items-center mb-2">
                              <AnimatedCheckbox
                                checked={selectedIds.includes(row.id)}
                                onCheckedChange={checked => handleSelectRow(row.id, !!checked)}
                                aria-label={`Select row ${row.id}`}
                                className="mr-2"
                              />
                              <span className="text-xs text-muted-foreground">Select</span>
                            </div>
                          )}
                          <div className="grid grid-cols-2 gap-x-4 gap-y-2 w-full">
                            {columns.map((col, i) => (
                              <div key={i} className="flex flex-col min-w-0 break-words">
                                <span className="text-xs font-semibold text-muted-foreground mb-0.5 truncate" title={col.label}>{col.label}</span>
                                <span className="text-sm break-words whitespace-pre-line">
                                  {col.render(row)}
                                </span>
                              </div>
                            ))}
                          </div>
                          {rowActions && (
                            <div className="flex justify-end mt-2">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon" aria-label="Actions" className="rounded-full cursor-pointer">
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="rounded-xl shadow-lg cursor-pointer">
                                  {rowActions(row).map((action, i) => (
                                    action.asLink ? (
                                      <DropdownMenuItem asChild key={i} className={action.className + ' flex items-center gap-2 cursor-pointer'} disabled={action.disabled}>
                                        <Link href={action.asLink} onClick={e => action.onClick && (e.preventDefault(), action.onClick())} className="flex items-center gap-2">
                                          {action.icon} {action.label}
                                        </Link>
                                      </DropdownMenuItem>
                                    ) : (
                                      <DropdownMenuItem key={i} onClick={() => handleRowAction(action, row)} className={action.className + ' flex items-center gap-2 cursor-pointer'} disabled={action.disabled}>
                                        {action.icon} {action.label}
                                      </DropdownMenuItem>
                                    )
                                  ))}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          )}
                        </>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
              ) : (
                <div className="text-center text-xs text-muted-foreground py-8">
                  {isSearching ? (
                    <div className="flex items-center justify-center gap-2">
                      <Spinner />
                      <span>Searching...</span>
                    </div>
                  ) : (
                    'No results found.'
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Pagination */}
          {pagination && (
            <div className="border-t border-muted-foreground/10 bg-muted/30 rounded-b-2xl px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-x-6">
                <div className="text-sm text-muted-foreground">
                  {pagination.total === 0 ? (
                    `0 of 0 entries`
                  ) : (
                    `Showing ${(pagination.currentPage - 1) * pagination.perPage + (filteredData.length || 0)} of ${pagination.total}`
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium">Rows per page</p>
                  <Select value={String(pagination.perPage)} onValueChange={val => onPerPageChange && onPerPageChange(Number(val))}>
                    <SelectTrigger className="h-8 w-[70px] rounded-full cursor-pointer">
                      <SelectValue placeholder={`${pagination.perPage}`} />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl cursor-pointer">
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="25">25</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                      <SelectItem value="100">100</SelectItem>
                      <SelectItem value="500">500</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="text-sm font-medium">
                  Page {pagination.currentPage} of {pagination.lastPage}
                </div>
              </div>
              <div>
                <Pagination links={pagination.links} />
              </div>
            </div>
          )}

          {/* Delete Confirmation Dialog */}
          <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Confirm Delete</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete this item?
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-red-600 hover:bg-red-700 focus:ring-red-500"
                  onClick={() => {
                    if (rowToDelete && onDeleteRow) {
                      onDeleteRow(rowToDelete, () => {
                        setDeleteDialogOpen(false);
                        setRowToDelete(null);
                      });
                    }
                  }}
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    </div>
  );
};

export default TabbedTable; 