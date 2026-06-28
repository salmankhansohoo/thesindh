import React from 'react';
import { Link, router, usePage } from '@inertiajs/react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Typography } from '@/components/Frontend/Typography';
import { cn } from '@/lib/utils';

import ListSearchInput from '@/components/Public/filters/ListSearchInput';
import ListDateRangeFilter from '@/components/Public/filters/ListDateRangeFilter';
import ListColumnsSelector from '@/components/Public/filters/ListColumnsSelector';
import ListCategoryFilter from '@/components/Public/filters/ListCategoryFilter';
import ListTagFilter from '@/components/Public/filters/ListTagFilter';

export type Paginated<T> = {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
};

type Category = {
  id: number;
  name: string;
  slug: string;
  count?: number;
};

type Tag = {
  id: number;
  name: string;
  slug: string;
  count?: number;
};

export type ListItemBase = {
  id: number;
  title: string;
  slug: string;
  excerpt?: string;
  featured_image?: string | null;
  published_at?: string | null;
  created_at?: string | null;
  categories?: Array<{ id?: number; name: string; slug: string }>;
  tags?: Array<{ id?: number; name: string; slug: string }>;
};

type Labels = {
  apply?: string;
  all?: string;
  previous?: string;
  next?: string;
  clearSearch?: string;
  clearFilters?: string;
  from?: string;
  to?: string;
  tagsLabel?: string;
  columnsLabel?: string;
};

type Props<TItem extends ListItemBase> = {
  items: Paginated<TItem>;
  routeName: string;
  extraParams?: Record<string, unknown>;
  search?: string;
  searchPlaceholder?: string;
  categories?: Category[];
  selectedCategory?: string | null;
  tags?: Tag[];
  selectedTag?: string | null;
  from?: string;
  to?: string;
  columns?: 3 | 4 | 5 | 6;
  showColumnsSelector?: boolean;
  labels?: Labels;
  emptyTitle: string;
  emptyMessage: string;
  renderItem: (item: TItem, index: number, ctx: { columns: 3 | 4 | 5 | 6 }) => React.ReactNode;
  className?: string;
  gridClassName?: string;
};

export default function PublicContentList<TItem extends ListItemBase>({
  items,
  routeName,
  extraParams,
  search,
  searchPlaceholder = 'Search…',
  categories,
  selectedCategory,
  tags,
  selectedTag,
  from,
  to,
  columns,
  showColumnsSelector = false,
  labels,
  emptyTitle,
  emptyMessage,
  renderItem,
  className,
  gridClassName,
}: Props<TItem>) {
  const page = usePage();
  const [q, setQ] = React.useState(search ?? '');
  const [fromDate, setFromDate] = React.useState<Date | null>(from ? new Date(from) : null);
  const [toDate, setToDate] = React.useState<Date | null>(to ? new Date(to) : null);
  const didMountRef = React.useRef(false);

  React.useEffect(() => setQ(search ?? ''), [search]);
  React.useEffect(() => setFromDate(from ? new Date(from) : null), [from]);
  React.useEffect(() => setToDate(to ? new Date(to) : null), [to]);

  const urlCols = React.useMemo(() => {
    if (typeof window === 'undefined') return undefined;
    const url = (page as any)?.url ?? window.location.href;
    const qs = String(url).includes('?') ? String(url).split('?')[1] : window.location.search.replace(/^\?/, '');
    const raw = new URLSearchParams(qs).get('cols');
    const n = raw ? Number(raw) : NaN;
    return [3, 4, 5, 6].includes(n) ? (n as 3 | 4 | 5 | 6) : undefined;
  }, [(page as any)?.url]);

  const effectiveColumns: 3 | 4 | 5 | 6 = columns ?? urlCols ?? 3;
  const displayColumns = Math.min(effectiveColumns, Math.max(items.data.length, 1)) as 1 | 2 | 3 | 4 | 5 | 6;

  const formatYmd = (d: Date) => {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const buildParams = React.useCallback(
    (overrides: Record<string, unknown> = {}): Record<string, unknown> => {
      const params: Record<string, unknown> = { ...(extraParams || {}) };
      if (selectedCategory) params.category = selectedCategory;
      if (selectedTag) params.tag = selectedTag;
      if (q.trim()) params.search = q.trim();
      if (fromDate) params.from = formatYmd(fromDate);
      if (toDate) params.to = formatYmd(toDate);
      if (effectiveColumns) params.cols = effectiveColumns;
      Object.entries(overrides).forEach(([k, v]) => {
        if (v === undefined) delete params[k];
        else params[k] = v;
      });
      return params;
    },
    [extraParams, selectedCategory, selectedTag, q, fromDate, toDate, effectiveColumns],
  );

  const navigate = React.useCallback(
    (params: Record<string, unknown>) => {
      router.get(route(routeName, params), {}, { preserveScroll: true, preserveState: true, replace: true });
    },
    [routeName],
  );

  React.useEffect(() => {
    if (!didMountRef.current) { didMountRef.current = true; return; }
    const t = window.setTimeout(() => {
      const params: Record<string, unknown> = { ...(extraParams || {}) };
      if (selectedCategory) params.category = selectedCategory;
      if (selectedTag) params.tag = selectedTag;
      if (effectiveColumns) params.cols = effectiveColumns;
      if (q.trim()) params.search = q.trim();
      if (fromDate) params.from = formatYmd(fromDate);
      if (toDate) params.to = formatYmd(toDate);
      params.page = 1;
      navigate(params);
    }, 450);
    return () => window.clearTimeout(t);
  }, [q, fromDate, toDate]); // eslint-disable-line react-hooks/exhaustive-deps

  const baseParams = React.useMemo(() => {
    const p: Record<string, unknown> = { ...(extraParams || {}) };
    if (selectedCategory) p.category = selectedCategory;
    if (selectedTag) p.tag = selectedTag;
    if (from) p.from = from;
    if (to) p.to = to;
    if (effectiveColumns) p.cols = effectiveColumns;
    if (search && search.trim()) p.search = search.trim();
    return p;
  }, [extraParams, selectedCategory, selectedTag, from, to, effectiveColumns, search]);

  const hasActiveFilters = Boolean(
    (search && search.trim()) || q.trim() || selectedCategory || selectedTag || from || to || fromDate || toDate,
  );

  return (
    <div className={cn('space-y-7', className)}>
      {/* ── Filters ── */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:gap-3">
          {showColumnsSelector && (
            <ListColumnsSelector
              value={effectiveColumns}
              onChange={(c) => navigate(buildParams({ cols: c, page: 1 }))}
              label={labels?.columnsLabel ?? 'Columns'}
            />
          )}

          <ListSearchInput
            value={q}
            onChange={setQ}
            placeholder={searchPlaceholder}
            clearLabel={labels?.clearSearch ?? 'Clear search'}
            className="w-full lg:w-[320px]"
          />

          {(typeof from !== 'undefined' || typeof to !== 'undefined') && (
            <ListDateRangeFilter
              fromDate={fromDate}
              toDate={toDate}
              onFromChange={setFromDate}
              onToChange={setToDate}
              fromLabel={labels?.from ?? 'From'}
              toLabel={labels?.to ?? 'To'}
            />
          )}

          {hasActiveFilters && (
            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-xl border-slate-200 bg-white shadow-sm hover:bg-slate-50"
              onClick={() => {
                setQ('');
                setFromDate(null);
                setToDate(null);
                navigate({ ...(extraParams || {}), cols: effectiveColumns, page: 1 });
              }}
            >
              {labels?.clearFilters ?? 'Clear filters'}
            </Button>
          )}
        </div>

        {categories && categories.length > 0 && (
          <ListCategoryFilter
            categories={categories}
            selectedCategory={selectedCategory}
            routeName={routeName}
            buildParams={buildParams}
            allLabel={labels?.all ?? 'All'}
          />
        )}

        {tags && tags.length > 0 && (
          <ListTagFilter
            tags={tags}
            selectedTag={selectedTag}
            routeName={routeName}
            buildParams={buildParams}
            tagsLabel={labels?.tagsLabel ?? 'Tags'}
            allLabel={labels?.all ?? 'All'}
          />
        )}
      </div>

      {/* ── List ── */}
      {items.data.length === 0 ? (
        <Card className="mx-auto max-w-xl rounded-3xl border-0 bg-white/80 py-16 text-center shadow-xl backdrop-blur-md">
          <CardContent className="space-y-4 p-12">
            <Typography variant="h3" className="text-3xl font-black text-[#000080]">
              {emptyTitle}
            </Typography>
            <Typography variant="h4" className="text-lg text-[#000080]/60">
              {emptyMessage}
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <div
          className={cn(
            'mx-auto grid w-full items-start gap-4 sm:gap-5',
            displayColumns === 1 && 'max-w-[360px] grid-cols-1 justify-items-stretch',
            displayColumns === 2 && 'max-w-[760px] grid-cols-1 sm:grid-cols-2',
            displayColumns === 3 && 'sm:grid-cols-2 lg:grid-cols-3',
            displayColumns === 4 && 'sm:grid-cols-2 lg:grid-cols-4',
            displayColumns === 5 && 'sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5',
            displayColumns === 6 && 'sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6',
            gridClassName,
          )}
        >
          {items.data.map((item, idx) => renderItem(item, idx, { columns: effectiveColumns }))}
        </div>
      )}

      {/* ── Pagination ── */}
      <div className="flex items-center justify-center space-x-2 pt-4 rtl:space-x-reverse">
        {items.current_page > 1 ? (
          <Link preserveScroll preserveState href={route(routeName, { ...baseParams, page: items.current_page - 1 })}>
            <Button variant="outline" className="h-9 rounded-lg border-slate-200 px-4 font-semibold text-slate-700 transition-all hover:bg-slate-50">
              {labels?.previous ?? 'Previous'}
            </Button>
          </Link>
        ) : (
          <Button variant="outline" disabled className="h-9 rounded-lg border-slate-200 px-4 font-semibold text-slate-400">
            {labels?.previous ?? 'Previous'}
          </Button>
        )}

        <div className="mx-3 flex items-center space-x-2 rtl:space-x-reverse">
          {Array.from({ length: Math.max(items.last_page, 1) }, (_, i) => i + 1)
            .filter((p) => p === 1 || p === items.last_page || (p >= items.current_page - 1 && p <= items.current_page + 1))
            .map((p, index, array) => (
              <span key={p} className="flex items-center">
                {index > 0 && array[index - 1] !== p - 1 && (
                  <span className="px-3 font-black text-[#000080]/40">...</span>
                )}
                {items.last_page > 1 ? (
                  <Link preserveScroll preserveState href={route(routeName, { ...baseParams, page: p })}>
                    <Button
                      variant={p === items.current_page ? 'default' : 'outline'}
                      className={cn(
                        'h-10 w-10 rounded-lg p-0 text-sm font-semibold transition-all duration-200',
                        p === items.current_page
                          ? 'border-transparent bg-[#880808] text-white'
                          : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-700',
                      )}
                    >
                      {p}
                    </Button>
                  </Link>
                ) : (
                  <Button
                    variant="default"
                    disabled
                    className="h-10 w-10 rounded-lg border-transparent bg-[#880808] p-0 text-sm font-semibold text-white opacity-70"
                  >
                    {p}
                  </Button>
                )}
              </span>
            ))}
        </div>

        {items.current_page < items.last_page ? (
          <Link preserveScroll preserveState href={route(routeName, { ...baseParams, page: items.current_page + 1 })}>
            <Button variant="outline" className="h-9 rounded-lg border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-all hover:bg-slate-50">
              {labels?.next ?? 'Next'}
            </Button>
          </Link>
        ) : (
          <Button variant="outline" disabled className="h-9 rounded-lg border-slate-200 bg-white px-4 text-sm font-semibold text-slate-400 opacity-70">
            {labels?.next ?? 'Next'}
          </Button>
        )}
      </div>
    </div>
  );
}
