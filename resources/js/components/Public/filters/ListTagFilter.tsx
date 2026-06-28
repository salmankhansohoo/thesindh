import { Link } from '@inertiajs/react';
import { Typography } from '@/components/Frontend/Typography';
import { cn } from '@/lib/utils';

type Tag = {
  id: number;
  name: string;
  slug: string;
};

type Props = {
  tags: Tag[];
  selectedTag?: string | null;
  routeName: string;
  buildParams: (overrides?: Record<string, unknown>) => Record<string, unknown>;
  tagsLabel?: string;
  allLabel?: string;
};

export default function ListTagFilter({
  tags,
  selectedTag,
  routeName,
  buildParams,
  tagsLabel = 'Tags',
  allLabel = 'All',
}: Props) {
  if (!tags.length) return null;

  const pillBase =
    'inline-flex cursor-pointer items-center rounded-full border px-4 h-8 font-bold tracking-[0.08em] uppercase text-[11px] transition-all duration-200 select-none';
  const pillActive = 'border-transparent bg-[#880808] text-white shadow-sm';
  const pillIdle = 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50';

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Typography
        variant="h5"
        className="m-0 me-1 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500"
      >
        {tagsLabel}
      </Typography>
      <Link
        preserveScroll
        preserveState
        href={route(routeName, buildParams({ tag: undefined, page: 1 }))}
      >
        <span className={cn(pillBase, !selectedTag ? pillActive : pillIdle)}>{allLabel}</span>
      </Link>
      {tags.map((tag) => (
        <Link
          key={tag.id}
          preserveScroll
          preserveState
          href={route(routeName, buildParams({ tag: tag.slug, page: 1 }))}
        >
          <span className={cn(pillBase, selectedTag === tag.slug ? pillActive : pillIdle)}>
            {tag.name}
          </span>
        </Link>
      ))}
    </div>
  );
}
