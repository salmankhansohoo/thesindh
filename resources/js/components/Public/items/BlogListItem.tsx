import { Link } from '@inertiajs/react';
import { Calendar, User, Clock, BookOpen, ArrowRight } from 'lucide-react';
import { Typography } from '@/components/Frontend/Typography';
import { cn } from '@/lib/utils';

type BlogPost = {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  featured_image?: string;
  published_at: string | null;
  created_at?: string | null;
  author: { name: string };
  category?: { name: string };
  tags?: Array<{ id?: number; name: string; slug: string }>;
  reading_time?: number;
};

export default function BlogListItem({
  post,
  readMoreLabel,
  authorLabel,
  readingSuffix,
  formatDate,
}: {
  post: BlogPost;
  readMoreLabel: string;
  authorLabel: string;
  readingSuffix: string;
  formatDate: (date: string) => string;
}) {
  const postUrl = route('public.blogs.show', post.slug);

  return (
    <div className="group relative z-0 hover:z-10 transition-transform duration-300 hover:-translate-y-1 hover:scale-[1.03]">
      <article className="relative flex flex-col overflow-hidden group-hover:overflow-visible rounded-2xl border border-slate-100 bg-white shadow-[0_2px_12px_rgba(0,0,0,0.06)] transition-all duration-300 group-hover:rounded-b-none group-hover:shadow-[0_8px_30px_rgba(127,29,29,0.12)]">
        {/* Accent bar */}
        <div className="h-[3px] w-full shrink-0 rounded-t-2xl bg-gradient-to-r from-[#7f1d1d] to-[#b91c1c]" />

        {/* Image */}
        <Link href={postUrl} className="relative block aspect-[16/9] overflow-hidden bg-slate-900">
          {post.featured_image ? (
            <img
              src={post.featured_image}
              alt={post.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950">
              <BookOpen className="h-10 w-10 text-white/15" strokeWidth={1.5} />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />

          {/* Date badge */}
          <div className="absolute bottom-3 start-3">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/60 bg-white/90 px-2.5 py-1.5 text-[10px] font-semibold text-slate-700 shadow-sm backdrop-blur-sm">
              <Calendar className="h-3 w-3 shrink-0" />
              {post.published_at ? formatDate(post.published_at) : (post.created_at ? formatDate(post.created_at) : '—')}
            </span>
          </div>
        </Link>

        {/* Content */}
        <div className="flex flex-1 flex-col gap-2.5 p-4">
          {post.category && (
            <span className="inline-flex w-fit items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-amber-800">
              {post.category.name}
            </span>
          )}

          <Link href={postUrl}>
            <Typography
              variant="h3"
              className="m-0 line-clamp-2 font-bold leading-snug tracking-tight text-slate-900 text-[1.05rem] transition-colors duration-200 group-hover:text-[#7f1d1d]"
            >
              {post.title}
            </Typography>
          </Link>

          {/* Footer */}
          <div className="mt-auto space-y-2.5 border-t border-slate-100 pt-3">
            <div className={cn('flex items-center justify-between text-[0.72rem] text-slate-500')}>
              <div className="flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 shrink-0" />
                <span className="font-semibold">
                  {authorLabel}: {post.author?.name}
                </span>
              </div>
              {post.reading_time ? (
                <div className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {post.reading_time} {readingSuffix}
                  </span>
                </div>
              ) : null}
            </div>

            <Link
              href={postUrl}
              className="inline-flex items-center gap-1.5 text-[0.72rem] font-bold uppercase tracking-[0.1em] text-[#7f1d1d] transition-colors hover:text-[#991b1b]"
            >
              {readMoreLabel}
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>

        {/* Excerpt panel — inside article, revealed when article overflows on hover */}
        {post.excerpt && (
          <div className="pointer-events-none absolute inset-x-[-1px] top-[calc(100%-1px)] z-10 rounded-b-2xl border-x border-b border-slate-100 bg-white px-4 pb-4 pt-3 opacity-0 shadow-[0_10px_28px_rgba(0,0,0,0.10)] transition-opacity duration-200 group-hover:pointer-events-auto group-hover:opacity-100">
            <p className="line-clamp-3 text-[0.78rem] leading-relaxed text-slate-500">
              {post.excerpt}
            </p>
          </div>
        )}
      </article>
    </div>
  );
}


