import { Link } from '@inertiajs/react';
import { Image as ImageIcon } from 'lucide-react';
import { Typography } from '@/components/Frontend/Typography';
import { cn } from '@/lib/utils';

type TaxonomyItem = { id?: number; name: string; slug: string };

export type PublicListingCardItem = {
  id: number;
  title: string;
  excerpt?: string;
  featured_image?: string | null;
  categories?: TaxonomyItem[];
  tags?: TaxonomyItem[];
};

type AccentKey = 'history' | 'culture' | 'geography';

const ACCENT: Record<AccentKey, { bar: string; cat: string; tag: string; title: string; ring: string; glow: string }> = {
  history: {
    bar: 'from-[#7f1d1d] to-[#b91c1c]',
    cat: 'text-[#7f1d1d] bg-[#7f1d1d]/8 border-[#7f1d1d]/25',
    tag: 'text-[#7f1d1d]/60 bg-[#7f1d1d]/5 border-[#7f1d1d]/15',
    title: 'group-hover:text-[#7f1d1d]',
    ring: 'focus-visible:ring-[#7f1d1d]/30',
    glow: 'hover:shadow-[0_8px_30px_rgba(127,29,29,0.12)]',
  },
  culture: {
    bar: 'from-[#92700A] to-[#DAA520]',
    cat: 'text-amber-800 bg-amber-50 border-amber-200',
    tag: 'text-amber-700/60 bg-amber-50/60 border-amber-200/60',
    title: 'group-hover:text-amber-800',
    ring: 'focus-visible:ring-amber-400/30',
    glow: 'hover:shadow-[0_8px_30px_rgba(146,112,10,0.12)]',
  },
  geography: {
    bar: 'from-[#000060] to-[#1a1aaa]',
    cat: 'text-[#000080] bg-blue-50 border-blue-200',
    tag: 'text-[#000080]/60 bg-blue-50/60 border-blue-200/60',
    title: 'group-hover:text-[#000080]',
    ring: 'focus-visible:ring-[#000080]/25',
    glow: 'hover:shadow-[0_8px_30px_rgba(0,0,128,0.10)]',
  },
};

export default function PublicListingCard({
  href,
  item,
  columns,
  accent = 'history',
}: {
  href: string;
  item: PublicListingCardItem;
  columns: 3 | 4 | 5 | 6;
  accent?: AccentKey;
}) {
  const cfg = ACCENT[accent];

  return (
    <Link
      href={href}
      className={cn(
        'group relative block h-full rounded-2xl focus:outline-none focus-visible:ring-2',
        'z-0 hover:z-10 transition-transform duration-300 hover:-translate-y-1 hover:scale-[1.03]',
        cfg.ring,
      )}
    >
      <article
        className={cn(
          'relative flex flex-col overflow-hidden group-hover:overflow-visible rounded-2xl border border-slate-100 bg-white',
          'shadow-[0_2px_12px_rgba(0,0,0,0.06)] transition-all duration-300',
          'group-hover:rounded-b-none',
          cfg.glow,
        )}
      >
        {/* Accent top bar */}
        <div className={cn('h-[3px] w-full shrink-0 rounded-t-2xl bg-gradient-to-r', cfg.bar)} />

        {/* Image */}
        <div className="relative w-full overflow-hidden bg-slate-900 aspect-[16/9]">
          {item.featured_image ? (
            <img
              src={item.featured_image}
              alt={item.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950">
              <ImageIcon className="h-9 w-9 text-white/15" strokeWidth={1.5} />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent" />

          {/* Category overlay badge */}
          {item.categories?.length ? (
            <div className="absolute bottom-2.5 start-3 flex flex-wrap gap-1">
              {item.categories.slice(0, 2).map((c) => (
                <span
                  key={`c-${c.id ?? c.slug}`}
                  className="inline-flex items-center rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-700 shadow-sm backdrop-blur-sm border border-white/60"
                >
                  {c.name}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        {/* Content */}
        <div className="flex flex-1 flex-col gap-2 p-4">
          <Typography
            variant="h3"
            className={cn(
              'm-0 font-bold leading-snug tracking-tight text-slate-900 line-clamp-2 transition-colors duration-200',
              cfg.title,
              columns >= 6 ? 'text-[0.88rem]' : columns >= 5 ? 'text-[0.93rem]' : columns === 4 ? 'text-[1rem]' : 'text-[1.05rem]',
            )}
          >
            {item.title}
          </Typography>

          {item.tags?.length ? (
            <div className="mt-auto flex flex-wrap gap-1.5 pt-2 border-t border-slate-50">
              {item.tags.slice(0, 3).map((t) => (
                <span
                  key={`t-${t.id ?? t.slug}`}
                  className={cn(
                    'inline-flex items-center rounded border px-1.5 py-0.5 text-[10px]',
                    cfg.tag,
                  )}
                >
                  {t.name}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        {/* Excerpt panel — inside article, revealed when article overflows on hover */}
        {item.excerpt && (
          <div
            className={cn(
              'pointer-events-none absolute inset-x-[-1px] top-[calc(100%-1px)] z-10',
              'rounded-b-2xl border-x border-b border-slate-100 bg-white px-4 pb-4 pt-3',
              'opacity-0 shadow-[0_10px_28px_rgba(0,0,0,0.10)] transition-opacity duration-200',
              'group-hover:pointer-events-auto group-hover:opacity-100',
            )}
          >
            <p className={cn(
              'line-clamp-3 leading-relaxed text-slate-500',
              columns >= 5 ? 'text-[0.72rem]' : 'text-[0.78rem]',
            )}>
              {item.excerpt}
            </p>
          </div>
        )}
      </article>
    </Link>
  );
}

