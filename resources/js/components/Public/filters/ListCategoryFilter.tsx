import { Link } from '@inertiajs/react';
import { cn } from '@/lib/utils';

type Category = {
  id: number;
  name: string;
  slug: string;
  count?: number;
};

type Props = {
  categories: Category[];
  selectedCategory?: string | null;
  routeName: string;
  buildParams: (overrides?: Record<string, unknown>) => Record<string, unknown>;
  allLabel?: string;
};

export default function ListCategoryFilter({
  categories,
  selectedCategory,
  routeName,
  buildParams,
  allLabel = 'All',
}: Props) {
  if (!categories.length) return null;

  const pillBase =
    'inline-flex cursor-pointer items-center rounded-full border px-4 h-8 font-bold tracking-[0.08em] uppercase text-[11px] transition-all duration-200 select-none';
  const pillActive = 'border-transparent bg-[#880808] text-white shadow-sm';
  const pillIdle = 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50';

  return (
    <div className="flex flex-wrap gap-2">
      <Link
        preserveScroll
        preserveState
        href={route(routeName, buildParams({ category: undefined, page: 1 }))}
      >
        <span className={cn(pillBase, !selectedCategory ? pillActive : pillIdle)}>{allLabel}</span>
      </Link>
      {categories.map((cat) => (
        <Link
          key={cat.id}
          preserveScroll
          preserveState
          href={route(routeName, buildParams({ category: cat.slug, page: 1 }))}
        >
          <span className={cn(pillBase, selectedCategory === cat.slug ? pillActive : pillIdle)}>
            {cat.name}
            {typeof cat.count === 'number' && (
              <span
                className={cn(
                  'ms-2 rounded-full px-1.5 py-0.5 text-[10px] font-semibold',
                  selectedCategory === cat.slug
                    ? 'bg-white/25 text-white'
                    : 'bg-slate-100 text-slate-500',
                )}
              >
                {cat.count}
              </span>
            )}
          </span>
        </Link>
      ))}
    </div>
  );
}
