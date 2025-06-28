import React from 'react';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Ellipsis } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// AnimatedCheckbox from previous code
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

interface Column<T> {
  label: string;
  accessor?: keyof T | string;
  render?: (row: T) => React.ReactNode;
  className?: string;
  width?: string | number;
}

interface RowAction<T> {
  label: string;
  icon: React.ReactNode;
  onClick?: (row: T) => void;
  asLink?: string | ((row: T) => string);
  className?: string;
  disabled?: boolean;
}

interface AdvancedTableProps<T> {
  columns: Column<T>[];
  data: T[];
  loading?: boolean;
  selectedIds?: (string | number)[];
  onSelectRow?: (id: string | number, checked: boolean) => void;
  onSelectAll?: (checked: boolean) => void;
  isAllSelected?: boolean;
  isIndeterminate?: boolean;
  rowActions?: (row: T) => RowAction<T>[];
  expandableRows?: (row: T) => React.ReactNode;
  expandedRows?: (string | number)[];
  onToggleExpand?: (id: string | number) => void;
  pagination?: React.ReactNode;
  mobileCard?: (row: T) => React.ReactNode;
  rowKey?: (row: T) => string | number;
}

export function AdvancedTable<T extends { id: string | number }>({
  columns,
  data,
  loading,
  selectedIds = [],
  onSelectRow,
  onSelectAll,
  isAllSelected,
  isIndeterminate,
  rowActions,
  expandableRows,
  expandedRows = [],
  onToggleExpand,
  pagination,
  mobileCard,
  rowKey = (row) => row.id,
}: AdvancedTableProps<T>) {
  return (
    <div className="relative w-full">
      {/* Loading overlay */}
      <AnimatePresence>
        {loading && (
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
      {/* Desktop Table */}
      <Table className="text-xs hidden sm:table" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
        <TableHeader>
          <TableRow className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-muted-foreground/10">
            <TableHead className="w-[32px] py-1.5 px-3">
              {onSelectAll && (
                <AnimatedCheckbox
                  checked={isAllSelected || isIndeterminate}
                  onCheckedChange={onSelectAll}
                  aria-label="Select all"
                />
              )}
            </TableHead>
            {columns.map((col, i) => (
              <TableHead key={i} className={col.className} style={col.width ? { width: col.width } : {}}>
                {col.label}
              </TableHead>
            ))}
            {rowActions && <TableHead className="text-right py-1.5 px-3">Actions</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.length > 0 ? (
            data.map((row, idx) => (
              <React.Fragment key={rowKey(row)}>
                <TableRow
                  data-state={selectedIds.includes(rowKey(row)) && 'selected'}
                  className={
                    'transition-shadow group even:bg-muted/10 hover:shadow-md hover:bg-primary/5' +
                    (expandedRows && expandedRows.includes(rowKey(row)) ? ' bg-primary/10' : '')
                  }
                >
                  <TableCell className="py-1.5 px-3">
                    {onSelectRow && (
                      <AnimatedCheckbox
                        checked={selectedIds.includes(rowKey(row))}
                        onCheckedChange={checked => onSelectRow(rowKey(row), !!checked)}
                        aria-label={`Select row`}
                      />
                    )}
                  </TableCell>
                  {columns.map((col, i) => (
                    <TableCell key={i} className={col.className}>
                      {col.render ? col.render(row) : (col.accessor ? (row as any)[col.accessor] : null)}
                    </TableCell>
                  ))}
                  {rowActions && (
                    <TableCell className="text-right py-1.5 px-3">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label="Actions">
                            <Ellipsis className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {rowActions(row).map((action, i) =>
                            action.asLink ? (
                              <DropdownMenuItem asChild key={i} className={action.className} disabled={action.disabled}>
                                <a href={typeof action.asLink === 'function' ? action.asLink(row) : action.asLink} onClick={e => action.onClick && (e.preventDefault(), action.onClick(row))}>
                                  {action.icon} {action.label}
                                </a>
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem key={i} onClick={() => action.onClick && action.onClick(row)} className={action.className} disabled={action.disabled}>
                                {action.icon} {action.label}
                              </DropdownMenuItem>
                            )
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  )}
                </TableRow>
                {expandableRows && expandedRows && expandedRows.includes(rowKey(row)) && (
                  <TableRow>
                    <TableCell colSpan={columns.length + 2} className="p-0 bg-muted/20">
                      {expandableRows(row)}
                    </TableCell>
                  </TableRow>
                )}
              </React.Fragment>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length + 2} className="h-16 text-center text-xs">
                No results found.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      {/* Mobile Card View */}
      {mobileCard && (
        <div className="sm:hidden">
          {data.length > 0 ? (
            data.map(row => mobileCard(row))
          ) : (
            <div className="h-16 text-center flex items-center justify-center text-xs">
              No results found.
            </div>
          )}
        </div>
      )}
      {/* Pagination Footer */}
      {pagination}
    </div>
  );
} 