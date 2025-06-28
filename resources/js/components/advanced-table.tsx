import React, { useState } from 'react';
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
  searchValue?: string;
  onSearchChange?: (value: string) => void;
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
}

const TabbedTable = <RowType extends { id: number }>({
  data,
  columns,
  searchValue,
  onSearchChange,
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
}: TabbedTableProps<RowType>) => {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkActionValue, setBulkActionValue] = useState<string>('');

  // Selection logic
  const allIds = data.map((row: any) => row.id);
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

  // Bulk action handler
  const handleBulkAction = () => {
    const action = bulkActions.find(a => a.value === bulkActionValue);
    if (action && action.onClick) {
      action.onClick(selectedIds);
      setSelectedIds([]);
      setBulkActionValue('');
    }
  };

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
          {createButton}
        </div>
      )}

      <Card className="border-none shadow-xl bg-white/80 dark:bg-neutral-900/80 rounded-2xl relative p-0">
        <CardContent className="p-0 relative">
          <AnimatePresence>
            {loading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-white/60 dark:bg-black/60 backdrop-blur-sm z-10 flex items-center justify-center rounded-2xl"
              >
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Desktop: Bulk/Search left */}
          <div className="hidden md:flex items-center justify-between gap-4 px-6 py-4 rounded-t-2xl bg-white/60 dark:bg-neutral-900/60 shadow-sm mb-2">
            <div className="flex items-center gap-3">
              {bulkActions.length > 0 && (
                <>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" disabled={selectedIds.length === 0} className="flex items-center gap-1 rounded-full shadow-sm cursor-pointer">
                        {bulkActionValue
                          ? bulkActions.find(a => a.value === bulkActionValue)?.label || 'Bulk Actions'
                          : 'Bulk Actions'}
                        <ChevronDown className="h-4 w-4 ml-2" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="rounded-xl shadow-lg cursor-pointer">
                      {bulkActions.map(action => (
                        <DropdownMenuItem key={action.value} onClick={() => setBulkActionValue(action.value)} className={action.className + ' flex items-center gap-2 cursor-pointer'}>
                          {action.icon}
                          {action.label}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Button onClick={handleBulkAction} size="sm" disabled={!bulkActionValue || selectedIds.length === 0} className="ml-1 rounded-full shadow-sm cursor-pointer">
                    Apply
                  </Button>
                  {selectedIds.length > 0 && (
                    <span className="text-xs text-muted-foreground ml-2 cursor-help">
                      {selectedIds.length} selected
                    </span>
                  )}
                </>
              )}
              {onSearchChange && (
                <div className="relative ml-4 cursor-text">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder="Search..."
                    className="pl-10 w-[220px] h-9 text-xs rounded-full bg-white/80 dark:bg-neutral-800/80 shadow-sm cursor-text"
                    value={searchValue || ''}
                    onChange={e => onSearchChange(e.target.value)}
                  />
                  {searchValue && (
                    <button
                      className="absolute right-3 top-2.5 text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                      onClick={() => onSearchChange('')}
                      tabIndex={-1}
                      type="button"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Mobile: Bulk/Search only */}
          <div className="md:hidden">
            <div className="flex flex-col gap-2 p-3 border-b bg-white/60 dark:bg-neutral-900/60 rounded-b-2xl shadow-sm">
              {bulkActions.length > 0 && (
                <>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" disabled={selectedIds.length === 0} className="flex items-center gap-1 rounded-full shadow-sm cursor-pointer">
                        {bulkActionValue
                          ? bulkActions.find(a => a.value === bulkActionValue)?.label || 'Bulk Actions'
                          : 'Bulk Actions'}
                        <ChevronDown className="h-4 w-4 ml-2" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="rounded-xl shadow-lg cursor-pointer">
                      {bulkActions.map(action => (
                        <DropdownMenuItem key={action.value} onClick={() => setBulkActionValue(action.value)} className={action.className + ' flex items-center gap-2 cursor-pointer'}>
                          {action.icon}
                          {action.label}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Button onClick={handleBulkAction} size="sm" disabled={!bulkActionValue || selectedIds.length === 0} className="ml-1 rounded-full shadow-sm cursor-pointer">
                    Apply
                  </Button>
                  {selectedIds.length > 0 && (
                    <span className="text-xs text-muted-foreground ml-2 cursor-help">
                      {selectedIds.length} selected
                    </span>
                  )}
                </>
              )}
              {onSearchChange && (
                <div className="relative w-full cursor-text">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder="Search..."
                    className="pl-10 w-full h-9 text-xs rounded-full bg-white/80 dark:bg-neutral-800/80 shadow-sm cursor-text"
                    value={searchValue || ''}
                    onChange={e => onSearchChange(e.target.value)}
                  />
                  {searchValue && (
                    <button
                      className="absolute right-3 top-2.5 text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                      onClick={() => onSearchChange('')}
                      tabIndex={-1}
                      type="button"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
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
                  {selectable && (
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
                  {rowActions && <TableHead className="text-right py-2 px-3">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.length > 0 ? (
                  data.map((row: any, idx: number) => (
                    <TableRow
                      key={row.id}
                      data-state={selectedIds.includes(row.id) && 'selected'}
                      className={`transition-all group hover:shadow-xl hover:bg-primary/10 hover:scale-[1.01] even:bg-muted/10 cursor-default`}
                    >
                      {selectable && (
                        <TableCell className="py-2 px-3">
                          <AnimatedCheckbox
                            checked={selectedIds.includes(row.id)}
                            onCheckedChange={checked => handleSelectRow(row.id, !!checked)}
                            aria-label={`Select row ${row.id}`}
                          />
                        </TableCell>
                      )}
                      {columns.map((col, i) => (
                        <TableCell key={i} className={col.className + ' py-2 px-3'}>{col.render(row)}</TableCell>
                      ))}
                      {rowActions && (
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
                                  <DropdownMenuItem key={i} onClick={action.onClick} className={action.className + ' flex items-center gap-2 cursor-pointer'} disabled={action.disabled}>
                                    {action.icon} {action.label}
                                  </DropdownMenuItem>
                                )
                              ))}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={columns.length + (selectable ? 1 : 0) + (rowActions ? 1 : 0)} className="h-16 text-center text-xs">
                      No results found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            {/* Mobile Card/List View */}
            <div className="sm:hidden flex flex-col gap-4">
              {data.length > 0 ? (
                data.map((row: any, idx: number) => (
                  <div key={row.id} className="bg-white/90 dark:bg-neutral-900/90 shadow rounded-xl p-4 flex flex-col gap-2">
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
                                <DropdownMenuItem key={i} onClick={action.onClick} className={action.className + ' flex items-center gap-2 cursor-pointer'} disabled={action.disabled}>
                                  {action.icon} {action.label}
                                </DropdownMenuItem>
                              )
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center text-xs text-muted-foreground py-8">No results found.</div>
              )}
            </div>
          </div>

          {/* Pagination */}
          {pagination && (
            <div className="border-t border-muted-foreground/10 bg-muted/30 rounded-b-2xl px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-x-6">
                <div className="text-sm text-muted-foreground">
                  {data.length > 0 ? (
                    `Showing ${(pagination.currentPage - 1) * pagination.perPage + data.length} of ${pagination.total}`
                  ) : (
                    `0 of ${pagination.total} entries`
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
        </CardContent>
      </Card>
    </div>
  );
};

export default TabbedTable; 