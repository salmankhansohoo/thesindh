import React, { useCallback, useEffect, useMemo, useState } from 'react';
import MarkdownIt from 'markdown-it';
import { Head, Link, usePage } from '@inertiajs/react';
import CommentSection from '@/components/Public/CommentSection';
import { useLanguage } from '@/contexts/LanguageContext';
import { type SharedData } from '@/types';
import FontProvider from '@/components/Frontend/FontProvider';
import PublicLayout from '@/layouts/PublicLayout';
import PageBuilderRenderer from '@/components/PageBuilderRenderer';
import { getTranslation } from '@/utils/translation';
import { AnimatedSection, FadeIn } from '@/components/Frontend/AnimatedSection';
import { ChevronLeft, ChevronRight, Facebook, Link2, Linkedin, Share2, Sparkles, Star, TrendingUp, Twitter } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

interface ContentManagerEntry {
  id: number;
  data: Record<string, unknown>;
  status: string;
  created_at: string;
  updated_at: string;
  created_by_name?: string;
  updated_by_name?: string;
  slug?: string;
  featured_image?: string;
  featuredimage?: string;
}

/** Fields never shown as labeled rows on the public article body */
const EXCLUDED_PUBLIC_BODY_KEYS = new Set([
  'title',
  'name',
  'heading',
  'subject',
  'slug',
  'featured_image',
  'featuredimage',
  'status',
  'category_ids',
  'tag_ids',
  'meta_title',
  'meta_description',
  'meta_keywords',
]);

const PRIMARY_PROSE_FIELD_KEYS = ['description', 'content', 'body', 'richtext', 'summary', 'excerpt', 'text'] as const;

function pickFeaturedImageUrl(data: Record<string, unknown>, entry: ContentManagerEntry): string | null {
  const entryRecord = entry as unknown as Record<string, unknown>;
  for (const k of ['featured_image', 'featuredimage'] as const) {
    const raw = data[k] ?? entryRecord[k];
    if (typeof raw !== 'string') {
      continue;
    }
    const url = raw.trim();
    if (url.length === 0) {
      continue;
    }
    if (/^https?:\/\//i.test(url) || url.startsWith('/') || url.startsWith('storage/')) {
      return url.startsWith('storage/') ? `/${url.replace(/^\/+/, '')}` : url;
    }
  }
  return null;
}

interface ContentType {
  id: number;
  name: string;
  api_id: string;
  singular_name: string;
  plural_name: string;
  kind: 'collection' | 'single';
  frontend_slug?: string;
}

export interface NeighborEntryLink {
  slug: string;
  title: string;
  url: string;
  /** Resolved for prev/next cards (featured image URL or null). */
  featured_image?: string | null;
}

export interface ArticleDiscoveryCard {
  slug: string;
  title: string;
  url: string;
  excerpt: string;
  featured_image: string | null;
}

export interface ArticleDiscovery {
  recent: ArticleDiscoveryCard[];
  popular: ArticleDiscoveryCard[];
  featured: ArticleDiscoveryCard[];
}

interface Props {
  contentType: ContentType;
  entry: ContentManagerEntry;
  url: string;
  isPreview?: boolean;
  pageBuilderData: any;
  neighborEntries?: {
    previous: NeighborEntryLink | null;
    next: NeighborEntryLink | null;
  };
  articleDiscovery?: ArticleDiscovery;
  /** When true, hide the site chat/comments widget on this page (admin + per-entry rules). */
  chatWidgetSuppressed?: boolean;
  allowComments?: boolean;
}

/** Fixed to viewport edges (large screens); optional cover image + layered overlays. */
export function FixedCornerArticleNav({
  side,
  link,
  label,
  headingFont,
}: {
  side: 'prev' | 'next';
  link: NeighborEntryLink;
  label: string;
  headingFont: string;
}) {
  const isPrev = side === 'prev';
  const img = link.featured_image?.trim() || null;

  return (
    <Link
      href={link.url}
      prefetch
      aria-label={`${label}: ${link.title}`}
      className={`group pointer-events-auto fixed top-1/2 z-40 hidden h-[min(70vh,540px)] w-[6.25rem] -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-white/10 shadow-none outline-none transition-[opacity,transform,box-shadow,border-color] duration-300 ease-out opacity-[0.18] hover:z-[45] hover:-translate-y-1/2 hover:scale-[1.02] hover:border-white/45 hover:opacity-100 hover:shadow-[0_18px_56px_rgba(136,8,8,0.28)] focus-visible:border-white/45 focus-visible:opacity-100 focus-visible:shadow-[0_18px_56px_rgba(136,8,8,0.28)] focus-visible:ring-2 focus-visible:ring-[#880808] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F5F5DC] lg:flex xl:w-[7.25rem] ${
        isPrev ? 'left-2 md:left-4 xl:left-6' : 'right-2 md:right-4 xl:right-6'
      }`}
    >
      {img ? (
        <span
          className="absolute inset-0 bg-cover bg-center transition duration-700 ease-out group-hover:scale-110"
          style={{ backgroundImage: `url(${img})` }}
          aria-hidden
        />
      ) : (
        <span
          className="absolute inset-0 bg-gradient-to-br from-[#4a0c0c] via-[#880808] to-[#1f0606]"
          aria-hidden
        />
      )}
      <span
        className="absolute inset-0 bg-gradient-to-b from-black/50 via-[#140404]/82 to-black/88"
        aria-hidden
      />
      <span className="absolute inset-0 bg-gradient-to-t from-[#880808]/35 via-transparent to-black/40" aria-hidden />
      <span className="absolute inset-0 ring-1 ring-inset ring-white/20" aria-hidden />

      <span className="relative z-10 flex h-full flex-col items-center justify-center gap-3 px-1 py-5 xl:gap-4 xl:py-7">
        <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/40 bg-white/18 text-white shadow-lg backdrop-blur-sm transition duration-300 group-hover:scale-110 group-hover:bg-white/28 xl:h-12 xl:w-12">
          {isPrev ? (
            <ChevronLeft className="h-6 w-6 xl:h-7 xl:w-7" strokeWidth={2.35} aria-hidden />
          ) : (
            <ChevronRight className="h-6 w-6 xl:h-7 xl:w-7" strokeWidth={2.35} aria-hidden />
          )}
        </span>
        <span
          className="select-none text-[0.58rem] font-bold uppercase leading-tight tracking-[0.24em] text-[#F5F5DC]/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] xl:text-[0.62rem]"
          style={{ writingMode: 'vertical-rl', fontFamily: headingFont }}
        >
          {label}
        </span>
        <span
          dir="auto"
          className="line-clamp-5 w-full px-0.5 text-center text-[0.68rem] font-semibold leading-snug text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] xl:line-clamp-6 xl:text-[0.76rem]"
          style={{ fontFamily: headingFont }}
        >
          {link.title}
        </span>
      </span>
    </Link>
  );
}

function DiscoverySection({
  sectionId,
  title,
  subtitle,
  items,
  icon: Icon,
  headingFont,
}: {
  sectionId: string;
  title: string;
  subtitle: string;
  items: ArticleDiscoveryCard[];
  icon: React.ComponentType<{ className?: string }>;
  headingFont: string;
}) {
  if (items.length === 0) return null;

  const headingId = `discovery-${sectionId}`;

  return (
    <section className="not-prose mt-14 first:mt-6" aria-labelledby={headingId}>
      <div className="mb-6 flex flex-wrap items-end gap-3 border-b border-stone-400/25 pb-4">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#880808]/10 text-[#880808]">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={headingId} className="text-xl font-bold text-[#880808] md:text-2xl" style={{ fontFamily: headingFont }}>
            {title}
          </h2>
          <p className="mt-0.5 text-sm text-stone-600">{subtitle}</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <Link
            key={`${item.url}-${item.slug}`}
            href={item.url}
            prefetch
            className="group flex overflow-hidden rounded-2xl border border-stone-300/50 bg-white/80 shadow-sm transition duration-300 hover:border-[#880808]/35 hover:shadow-md"
          >
            <div className="relative h-28 w-28 shrink-0 bg-stone-200/80 sm:h-auto sm:min-h-[7.5rem] sm:w-32">
              {item.featured_image ? (
                <img src={item.featured_image} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" decoding="async" />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#880808]/12 to-stone-200/60">
                  <Icon className="h-8 w-8 text-[#880808]/35" aria-hidden />
                </div>
              )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-center p-4">
              <span dir="auto" className="line-clamp-2 font-semibold text-[#880808] group-hover:underline" style={{ fontFamily: headingFont }}>
                {item.title}
              </span>
              {item.excerpt ? <p className="mt-1 line-clamp-2 text-sm text-stone-600">{item.excerpt}</p> : null}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Space below fixed public header (py-8 + h-20 bar + py-8 ≈ 9rem). */
const PUBLIC_PAGE_TOP_OFFSET = 'pt-36 md:pt-40';

export default function ContentManagerView({
  contentType,
  entry,
  url,
  isPreview = false,
  pageBuilderData,
  neighborEntries = { previous: null, next: null },
  articleDiscovery = { recent: [], popular: [], featured: [] },
  chatWidgetSuppressed = false,
  allowComments = false,
}: Props) {
  const { frontendSettings, translations = {}, currentLanguage: pageLanguage } = usePage<SharedData>().props;
  const { currentLanguage: ctxCurrentLanguage } = useLanguage();
  const currentLanguage = pageLanguage ?? ctxCurrentLanguage;
  const pageDirection = currentLanguage?.is_rtl ? 'rtl' : 'ltr';

  const getDisplayValue = (entry: ContentManagerEntry): string => {
    const raw = entry?.data;
    const data =
      typeof raw === 'string'
        ? (JSON.parse(raw) as Record<string, unknown>)
        : raw && typeof raw === 'object'
          ? (raw as Record<string, unknown>)
          : {};

    if (!data || typeof data !== 'object') return 'Untitled Entry';

    const possibleTitleFields = ['title', 'name', 'heading', 'subject'];
    for (const field of possibleTitleFields) {
      if (data[field] && typeof data[field] === 'string') {
        return data[field] as string;
      }
    }

    for (const [, value] of Object.entries(data)) {
      if (typeof value === 'string' && value.length > 0) {
        return value;
      }
    }
    return 'Untitled Entry';
  };

  const fonts = frontendSettings?.fonts;
  const languageFonts = fonts?.language;
  const bodyFont = languageFonts?.body_font_family || fonts?.body_font_family || 'Arial, sans-serif';
  const headingFont = languageFonts?.heading_font_family || fonts?.heading_font_family || fonts?.default_font_family || 'Arial, sans-serif';

  const appearance = frontendSettings?.appearance;
  const siteName = appearance?.site_name || 'My Site';

  const seoSettings = frontendSettings?.seo;
  const pageHeading = getDisplayValue(entry);
  const metaTitle =
    pageHeading === 'Untitled Entry'
      ? (seoSettings?.default_meta_title || siteName)
      : `${pageHeading} | ${siteName}`;
  const metaDescription = seoSettings?.default_meta_description || '';

  const parsedData =
    typeof entry.data === 'string'
      ? (() => {
          try {
            return JSON.parse(entry.data) as Record<string, unknown>;
          } catch {
            return {} as Record<string, unknown>;
          }
        })()
      : (entry.data as Record<string, unknown>) || {};

  const looksLikeHtml = (s: string): boolean => /<[a-z][\s\S]*>/i.test(s);

  /** MDX/Markdown from the CMS (`MdxRichTextEditor`); `html: false` avoids XSS from raw tags in source. */
  const markdownIt = useMemo(
    () =>
      new MarkdownIt({
        html: false,
        linkify: true,
        typographer: true,
        breaks: true,
      }),
    [],
  );

  const featuredImageUrl = pickFeaturedImageUrl(parsedData, entry);

  const shareUrl = url;
  const shareTitle = pageHeading;
  const encodedUrl = useMemo(() => encodeURIComponent(shareUrl), [shareUrl]);
  const encodedTitle = useMemo(() => encodeURIComponent(shareTitle), [shareTitle]);
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    setCanNativeShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
  }, []);

  const handleNativeShare = useCallback(async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: shareTitle, url: shareUrl, text: shareTitle });
      }
    } catch {
      /* user cancelled or error */
    }
  }, [shareTitle, shareUrl]);

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success(
        getTranslation(translations?.frontend, 'dynamic_content.link_copied', 'Link copied'),
      );
    } catch {
      toast.error(getTranslation(translations?.frontend, 'dynamic_content.copy_link', 'Copy link'));
    }
  }, [shareUrl, translations?.frontend]);

  const renderFallbackBody = (): React.ReactNode => {
    const blocks: React.ReactNode[] = [];
    const used = new Set<string>();

    const pushProse = (key: string, value: string) => {
      used.add(key);
      blocks.push(
        <div key={key} className="prose prose-stone max-w-none dark:prose-invert prose-p:text-stone-800 prose-headings:text-[#880808]">
          {looksLikeHtml(value) ? (
            <div dangerouslySetInnerHTML={{ __html: value }} />
          ) : (
            <div dangerouslySetInnerHTML={{ __html: markdownIt.render(value) }} />
          )}
        </div>,
      );
    };

    for (const key of PRIMARY_PROSE_FIELD_KEYS) {
      if (!Object.prototype.hasOwnProperty.call(parsedData, key)) {
        continue;
      }
      const value = parsedData[key];
      if (typeof value !== 'string' || value.trim() === '') {
        continue;
      }
      pushProse(key, value);
    }

    if (blocks.length === 0) {
      for (const [key, value] of Object.entries(parsedData)) {
        if (EXCLUDED_PUBLIC_BODY_KEYS.has(key) || used.has(key)) {
          continue;
        }
        if (typeof value !== 'string' || value.trim() === '') {
          continue;
        }
        pushProse(key, value);
        break;
      }
    }

    if (blocks.length === 0 && !featuredImageUrl) {
      return (
        <p className="text-stone-600">
          {getTranslation(
            translations?.frontend,
            'content_description',
            'Content will appear here when added in the CMS.',
          )}
        </p>
      );
    }

    return blocks;
  };

  const showArticleNeighbors =
    contentType.kind === 'collection' && (neighborEntries.previous || neighborEntries.next);
  const showDiscoveryRails = contentType.kind === 'collection';
  const hasDiscoveryItems =
    articleDiscovery.featured.length > 0 ||
    articleDiscovery.recent.length > 0 ||
    articleDiscovery.popular.length > 0;

  return (
    <FontProvider>
      <PublicLayout
        seo={{
          title: metaTitle,
          description: metaDescription,
        }}
        chatWidgetSuppressed={chatWidgetSuppressed}
      >
        <Head>
          {seoSettings?.google_analytics_id && (
            <script async src={`https://www.googletagmanager.com/gtag/js?id=${seoSettings.google_analytics_id}`} />
          )}
          {seoSettings?.google_analytics_id && (
            <script
              dangerouslySetInnerHTML={{
                __html: `
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${seoSettings.google_analytics_id}');
              `,
              }}
            />
          )}
          {seoSettings?.facebook_pixel_id && (
            <script
              dangerouslySetInnerHTML={{
                __html: `
                !function(f,b,e,v,n,t,s)
                {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
                n.callMethod.apply(n,arguments):n.queue.push(arguments)};
                if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
                n.queue=[];t=b.createElement(e);t.async=!0;
                t.src=v;s=b.getElementsByTagName(e)[0];
                s.parentNode.insertBefore(t,s)}(window, document,'script',
                'https://connect.facebook.net/en_US/fbevents.js');
                fbq('init', '${seoSettings.facebook_pixel_id}');
                fbq('track', 'PageView');
              `,
              }}
            />
          )}
        </Head>

        <div
          dir={pageDirection}
          className={`font-frontend bg-[#F5F5DC] ${PUBLIC_PAGE_TOP_OFFSET} ${currentLanguage ? `lang-${currentLanguage.code}` : ''}`}
          style={{ fontFamily: bodyFont }}
        >
          {isPreview && (
            <div className="bg-amber-400 text-amber-950 px-4 py-2 text-center text-sm font-medium">
              <span className="inline-flex items-center justify-center gap-2">
                <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                  />
                </svg>
                {getTranslation(translations?.frontend, 'preview_mode', 'Preview Mode - This is a draft version')}
              </span>
            </div>
          )}

          <div className="mx-auto w-full max-w-[90rem] px-2 pb-20 sm:px-4">
            <AnimatedSection
              className={`mx-auto`}
              parallax={20}
            >
              <article className="prose prose-lg max-w-none prose-headings:font-bold prose-headings:text-[#880808] prose-p:text-stone-800 prose-a:text-[#880808] prose-strong:text-stone-900">
              <FadeIn direction="up" delay={0.05}>
                <header className="not-prose mb-8 md:mb-10">
                  <h1
                    className="text-start text-3xl font-bold tracking-tight text-[#880808] md:text-4xl lg:text-5xl"
                    style={{ fontFamily: headingFont }}
                  >
                    {/* span dir=auto: correct bidi for Latin inside RTL pages; h1 stays text-start = logical start */}
                    <span dir="auto">{getDisplayValue(entry)}</span>
                  </h1>

                  <div
                    className="not-prose mt-5 flex flex-col gap-3 border-t border-stone-400/20 pt-5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-2"
                    aria-label={getTranslation(translations?.frontend, 'dynamic_content.share', 'Share')}
                  >
                    <p
                      className="text-sm font-semibold uppercase tracking-wide text-stone-600 sm:shrink-0"
                      style={{ fontFamily: headingFont }}
                    >
                      {getTranslation(translations?.frontend, 'dynamic_content.share', 'Share')}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      {canNativeShare ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="gap-2 border-stone-300 bg-stone-100/50 text-stone-800 hover:bg-stone-200/80"
                          onClick={handleNativeShare}
                        >
                          <Share2 className="h-4 w-4 shrink-0" aria-hidden />
                          {getTranslation(translations?.frontend, 'dynamic_content.share_native', 'Share')}
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="gap-2 border-stone-300 bg-stone-100/50 text-stone-800 hover:bg-stone-200/80"
                        asChild
                      >
                        <a
                          href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Facebook"
                        >
                          <Facebook className="h-4 w-4 shrink-0" aria-hidden />
                          Facebook
                        </a>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="gap-2 border-stone-300 bg-stone-100/50 text-stone-800 hover:bg-stone-200/80"
                        asChild
                      >
                        <a
                          href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="X (Twitter)"
                        >
                          <Twitter className="h-4 w-4 shrink-0" aria-hidden />
                          X
                        </a>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="gap-2 border-stone-300 bg-stone-100/50 text-stone-800 hover:bg-stone-200/80"
                        asChild
                      >
                        <a
                          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="LinkedIn"
                        >
                          <Linkedin className="h-4 w-4 shrink-0" aria-hidden />
                          LinkedIn
                        </a>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="gap-2 border-stone-300 bg-stone-100/50 text-stone-800 hover:bg-stone-200/80"
                        asChild
                      >
                        <a
                          href={`https://wa.me/?text=${encodeURIComponent(`${shareTitle} ${shareUrl}`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="WhatsApp"
                        >
                          WhatsApp
                        </a>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="gap-2 border-stone-300 bg-stone-100/50 text-stone-800 hover:bg-stone-200/80"
                        onClick={handleCopyLink}
                      >
                        <Link2 className="h-4 w-4 shrink-0" aria-hidden />
                        {getTranslation(translations?.frontend, 'dynamic_content.copy_link', 'Copy link')}
                      </Button>
                    </div>
                  </div>

                  {showArticleNeighbors ? (
                    <nav
                      className="not-prose mt-4 flex flex-col gap-2 sm:flex-row sm:items-stretch sm:justify-between sm:gap-3 lg:hidden"
                      aria-label={getTranslation(translations?.frontend, 'dynamic_content.article_nav', 'More in this section')}
                    >
                      {neighborEntries.previous ? (
                        <Link
                          href={neighborEntries.previous.url}
                          prefetch
                          className="flex min-h-[4rem] flex-1 items-center gap-3 rounded-2xl border border-stone-300/60 bg-white/70 px-4 py-3 text-stone-800 shadow-sm backdrop-blur-sm transition hover:border-[#880808]/45 hover:shadow-md"
                        >
                          <ChevronLeft className="h-6 w-6 shrink-0 text-[#880808]" aria-hidden />
                          <span className="min-w-0 text-start">
                            <span className="text-[0.65rem] font-bold uppercase tracking-wider text-stone-500">
                              {getTranslation(translations?.frontend, 'dynamic_content.previous', 'Previous')}
                            </span>
                            <span dir="auto" className="mt-0.5 line-clamp-2 block text-sm font-semibold text-[#880808]">
                              {neighborEntries.previous.title}
                            </span>
                          </span>
                        </Link>
                      ) : (
                        <span className="hidden min-h-[4rem] flex-1 sm:block" aria-hidden />
                      )}
                      {neighborEntries.next ? (
                        <Link
                          href={neighborEntries.next.url}
                          prefetch
                          className="flex min-h-[4rem] flex-1 items-center justify-end gap-3 rounded-2xl border border-stone-300/60 bg-white/70 px-4 py-3 text-end text-stone-800 shadow-sm backdrop-blur-sm transition hover:border-[#880808]/45 hover:shadow-md sm:text-end"
                        >
                          <span className="min-w-0 text-end">
                            <span className="text-[0.65rem] font-bold uppercase tracking-wider text-stone-500">
                              {getTranslation(translations?.frontend, 'dynamic_content.next', 'Next')}
                            </span>
                            <span dir="auto" className="mt-0.5 line-clamp-2 block text-sm font-semibold text-[#880808]">
                              {neighborEntries.next.title}
                            </span>
                          </span>
                          <ChevronRight className="h-6 w-6 shrink-0 text-[#880808]" aria-hidden />
                        </Link>
                      ) : null}
                    </nav>
                  ) : null}

                  {isPreview && (
                    <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-stone-600">
                      <span>
                        {getTranslation(translations?.frontend, 'published', 'Published')}:{' '}
                        {new Date(entry.created_at).toLocaleDateString()}
                      </span>
                      <span>
                        {getTranslation(translations?.frontend, 'last_updated', 'Last updated')}:{' '}
                        {new Date(entry.updated_at).toLocaleDateString()}
                      </span>
                      <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                        {getTranslation(translations?.frontend, 'draft', 'Draft')}
                      </span>
                    </div>
                  )}
                </header>
              </FadeIn>

              <FadeIn direction="up" delay={0.1}>
                <PageBuilderRenderer
                  pageBuilderData={pageBuilderData}
                  fallbackContent={
                    <div className="not-prose space-y-8 text-stone-800">
                      {featuredImageUrl ? (
                        <figure className="not-prose overflow-hidden rounded-xl">
                          <img
                            src={featuredImageUrl}
                            alt=""
                            className="max-h-[min(85vh,720px)] w-full object-cover"
                            loading="lazy"
                            decoding="async"
                          />
                        </figure>
                      ) : null}
                      {renderFallbackBody()}
                    </div>
                  }
                />
              </FadeIn>

              {contentType.kind === 'collection' && allowComments ? (
                <FadeIn direction="up" delay={0.13}>
                  <div className="not-prose mt-14">
                    <CommentSection
                      contentTypeId={contentType.id}
                      entryId={entry.id}
                      allowComments={allowComments}
                    />
                  </div>
                </FadeIn>
              ) : null}

              {showDiscoveryRails && hasDiscoveryItems ? (
                <FadeIn direction="up" delay={0.14}>
                  <DiscoverySection
                    sectionId="featured"
                    title={getTranslation(translations?.frontend, 'dynamic_content.featured_title', 'Featured')}
                    subtitle={getTranslation(
                      translations?.frontend,
                      'dynamic_content.featured_sub',
                      'Editor picks and highlights',
                    )}
                    items={articleDiscovery.featured}
                    icon={Star}
                    headingFont={headingFont}
                  />
                  <DiscoverySection
                    sectionId="recent"
                    title={getTranslation(translations?.frontend, 'dynamic_content.recent_title', 'Recent')}
                    subtitle={getTranslation(
                      translations?.frontend,
                      'dynamic_content.recent_sub',
                      'Newly published in this section',
                    )}
                    items={articleDiscovery.recent}
                    icon={Sparkles}
                    headingFont={headingFont}
                  />
                  <DiscoverySection
                    sectionId="popular"
                    title={getTranslation(translations?.frontend, 'dynamic_content.popular_title', 'Most visited')}
                    subtitle={getTranslation(
                      translations?.frontend,
                      'dynamic_content.popular_sub',
                      'What readers open the most',
                    )}
                    items={articleDiscovery.popular}
                    icon={TrendingUp}
                    headingFont={headingFont}
                  />
                </FadeIn>
              ) : null}

              {isPreview && (
                <>
                  <FadeIn direction="up" delay={0.15}>
                    <div className="not-prose mt-10 rounded-lg border border-violet-200 bg-violet-50 p-4 text-sm dark:border-violet-800 dark:bg-violet-950/30">
                      <h3 className="mb-2 text-lg font-semibold text-violet-900 dark:text-violet-100" style={{ fontFamily: headingFont }}>
                        {contentType.singular_name} {getTranslation(translations?.frontend, 'information', 'Information')}
                      </h3>
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        <div>
                          <span className="font-medium text-stone-700 dark:text-stone-300">
                            {contentType.singular_name} {getTranslation(translations?.frontend, 'id', 'ID')}:
                          </span>
                          <span className="ms-2 text-stone-600 dark:text-stone-400">{entry.id}</span>
                        </div>
                        <div>
                          <span className="font-medium text-stone-700 dark:text-stone-300">
                            {getTranslation(translations?.frontend, 'slug', 'Slug')}:
                          </span>
                          <span className="ms-2 text-stone-600 dark:text-stone-400">{entry.slug || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="font-medium text-stone-700 dark:text-stone-300">
                            {getTranslation(translations?.frontend, 'status', 'Status')}:
                          </span>
                          <span className="ms-2 capitalize text-stone-600 dark:text-stone-400">{entry.status}</span>
                        </div>
                        <div>
                          <span className="font-medium text-stone-700 dark:text-stone-300">
                            {getTranslation(translations?.frontend, 'url', 'URL')}:
                          </span>
                          <span className="ms-2 break-all text-stone-600 dark:text-stone-400">{url}</span>
                        </div>
                      </div>
                    </div>
                  </FadeIn>

                  {Object.keys(parsedData).length > 0 && (
                    <FadeIn direction="up" delay={0.2}>
                      <div className="not-prose mt-8 rounded-lg border border-stone-200 bg-white/90 p-6 shadow-sm">
                        <h3 className="mb-4 text-lg font-semibold text-[#880808]" style={{ fontFamily: headingFont }}>
                          {getTranslation(translations?.frontend, 'entry_data', 'Entry Data')}
                        </h3>
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          {Object.entries(parsedData).map(([key, value]) => (
                            <div key={key} className="rounded-md border border-stone-100 bg-stone-50/80 p-3">
                              <span className="text-sm font-medium text-stone-700">{key}:</span>
                              <div className="mt-1 text-sm text-stone-600 break-words">
                                {typeof value === 'string' ? value : JSON.stringify(value)}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </FadeIn>
                  )}
                </>
              )}
              </article>
            </AnimatedSection>
          </div>

          {showDiscoveryRails && neighborEntries.previous ? (
            <FixedCornerArticleNav
              side="prev"
              link={neighborEntries.previous}
              label={getTranslation(translations?.frontend, 'dynamic_content.previous', 'Previous')}
              headingFont={headingFont}
            />
          ) : null}
          {showDiscoveryRails && neighborEntries.next ? (
            <FixedCornerArticleNav
              side="next"
              link={neighborEntries.next}
              label={getTranslation(translations?.frontend, 'dynamic_content.next', 'Next')}
              headingFont={headingFont}
            />
          ) : null}
        </div>
      </PublicLayout>
    </FontProvider>
  );
}
