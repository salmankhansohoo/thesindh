import { Head, Link, usePage } from '@inertiajs/react';
import PublicLayout from '@/layouts/PublicLayout';
import FontProvider from '@/components/Frontend/FontProvider';
import { type SharedData } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Typography } from '@/components/Frontend/Typography';
import { useTranslation } from '@/contexts/LanguageContext';
import CommentSection from '@/components/Public/CommentSection';
import AnimatedSection, { FadeIn } from '@/components/Frontend/AnimatedSection';
import { FixedCornerArticleNav, type NeighborEntryLink } from '@/pages/Frontend/DynamicContent';
import {
    Calendar,
    User,
    Clock,
    ArrowLeft,
    Share2,
    Facebook,
    Twitter,
    Linkedin,
    Mail,
    Tag,
    BookOpen,
    ArrowRight,
    MessageSquare,
} from 'lucide-react';
import { format } from 'date-fns';

interface BlogPost {
    id: number;
    title: string;
    slug: string;
    content: string;
    excerpt: string;
    featured_image?: string;
    published_at: string;
    reading_time?: number;
    author: {
        name: string;
        avatar?: string;
        bio?: string;
    };
    category?: {
        name: string;
        slug: string;
    };
    tags?: Array<{
        name: string;
        slug: string;
    }>;
}

interface RelatedPost {
    id: number;
    title: string;
    slug: string;
    excerpt: string;
    featured_image?: string;
}

interface BlogShowProps {
    post: BlogPost;
    relatedPosts?: RelatedPost[];
    contentTypeId: number;
    allowComments?: boolean;
    neighborEntries?: {
        previous: NeighborEntryLink | null;
        next: NeighborEntryLink | null;
    };
}

export default function BlogShow({ post, relatedPosts = [], contentTypeId, allowComments = false, neighborEntries = { previous: null, next: null } }: BlogShowProps) {
    const { t } = useTranslation();
    const { frontendSettings } = usePage<SharedData>().props;

    const fonts = frontendSettings?.fonts;
    const languageFonts = fonts?.language;
    const bodyFont = languageFonts?.body_font_family || fonts?.body_font_family || undefined;
    const headingFont = languageFonts?.heading_font_family || fonts?.heading_font_family || fonts?.default_font_family || undefined;

    const formatDate = (dateString: string) => {
        try {
            return format(new Date(dateString), 'MMMM d, yyyy');
        } catch {
            return dateString;
        }
    };

    const shareUrl   = typeof window !== 'undefined' ? window.location.href : '';
    const shareTitle = post.title;

    const shareLinks = [
        { icon: Facebook, href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,                                       label: 'Facebook' },
        { icon: Twitter,  href: `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareTitle)}`,        label: 'Twitter'  },
        { icon: Linkedin, href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,                                label: 'LinkedIn' },
        { icon: Mail,     href: `mailto:?subject=${encodeURIComponent(shareTitle)}&body=${encodeURIComponent(shareUrl)}`,                             label: 'Email'    },
    ];

    return (
        <FontProvider>
        <PublicLayout>
            <Head title={`${post.title} - ${t('site.name', 'The Sindh')}`}>
                <meta name="description" content={post.excerpt} />
                <meta property="og:title"       content={post.title} />
                <meta property="og:description" content={post.excerpt} />
                {post.featured_image && (
                    <meta property="og:image" content={post.featured_image} />
                )}
            </Head>

            <article className="min-h-screen" style={{ fontFamily: bodyFont }}>

                {/* ── Hero ─────────────────────────────────────────────── */}
                <header className="relative w-full min-h-[75vh] flex flex-col justify-end pb-12 pt-32">
                    {post.featured_image ? (
                        <>
                            <div
                                className="absolute inset-0 z-0 bg-cover bg-center bg-fixed"
                                style={{ backgroundImage: `url(${post.featured_image})` }}
                            />
                            <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#000020] via-[#000020]/65 to-[#000020]/20" />
                        </>
                    ) : (
                        <div className="absolute inset-0 z-0 bg-jewel-gradient">
                            <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'url("/images/sindh/culture/ajrak-pattern.png")', backgroundSize: 'cover' }} />
                            <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#000020] via-transparent to-transparent" />
                        </div>
                    )}

                    <div className="container mx-auto px-4 relative z-20">
                        <AnimatedSection>
                            {post.category && (
                                <Link href={route('public.blogs.index', { category: post.category.slug })}>
                                    <Badge className="mb-4 bg-[#DAA520] hover:bg-[#DAA520]/90 text-[#000080] font-black text-xs tracking-[0.3em] uppercase px-5 py-2 border-0 shadow-xl rounded-lg">
                                        {post.category.name}
                                    </Badge>
                                </Link>
                            )}

                            {/* ── Title row ── */}
                            <div className="flex flex-wrap items-end justify-between gap-4 mb-0">
                                <Typography
                                    variant="h1"
                                    className="text-4xl md:text-5xl lg:text-6xl font-black text-white leading-[1.05] tracking-tighter drop-shadow-2xl flex-1 min-w-0"
                                    style={{ fontFamily: headingFont }}
                                >
                                    {post.title}
                                </Typography>

                                <Link
                                    href={route('public.blogs.index')}
                                    className="inline-flex items-center shrink-0 text-white/80 hover:text-white bg-white/10 backdrop-blur-sm px-4 py-2 rounded-lg border border-white/20 hover:bg-white/20 transition-all group"
                                >
                                    <ArrowLeft className="h-4 w-4 me-2 rtl:rotate-180 group-hover:-translate-x-1 rtl:group-hover:translate-x-1 transition-transform" />
                                    <span className="text-sm font-medium">{t('blogs.back_to_list', 'Back to Posts')}</span>
                                </Link>
                            </div>

                            {/* ── Meta row ── */}
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-white/80 border-t border-white/10 mt-6 pt-5">
                                <Link
                                    href={route('public.author.show', post.author.name.toLowerCase().replace(/ /g, '-'))}
                                    className="flex items-center gap-2 hover:opacity-80 transition-opacity"
                                >
                                    {post.author.avatar ? (
                                        <img src={post.author.avatar} alt={post.author.name} className="w-6 h-6 rounded-full border border-[#DAA520]/50 object-cover" />
                                    ) : (
                                        <User className="h-4 w-4 text-[#DAA520] shrink-0" />
                                    )}
                                    <span className="text-sm font-semibold text-white">{post.author.name}</span>
                                </Link>

                                <span className="text-white/30">·</span>

                                <div className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4 text-[#DAA520] shrink-0" />
                                    <span className="text-sm font-semibold text-white">{formatDate(post.published_at)}</span>
                                </div>

                                {post.reading_time && (
                                    <>
                                        <span className="text-white/30">·</span>
                                        <div className="flex items-center gap-2">
                                            <Clock className="h-4 w-4 text-[#DAA520] shrink-0" />
                                            <span className="text-sm font-semibold text-white">{post.reading_time} {t('blogs.reading_time_suffix', 'min read')}</span>
                                        </div>
                                    </>
                                )}
                            </div>
                        </AnimatedSection>
                    </div>
                </header>

                {/* ── Article Body ─────────────────────────────────────── */}
                <div className="bg-[#FAFAF5]">
                    <div className="container mx-auto px-4 py-16 max-w-4xl">

                        {/* Excerpt lede */}
                        {post.excerpt && (
                            <p className="text-xl md:text-2xl text-[#000080]/65 font-medium italic leading-relaxed mb-12 pb-12 border-b border-[#000080]/10">
                                {post.excerpt}
                            </p>
                        )}

                        {/* Article prose */}
                        <Typography
                            variant="div"
                            font="body"
                            className="prose prose-xl max-w-none text-[#1a1a2e]/80
                                       prose-headings:font-black prose-headings:text-[#000080] prose-headings:tracking-tight
                                       prose-p:leading-[1.9] prose-p:font-medium
                                       prose-strong:text-[#000080] prose-strong:font-black
                                       prose-a:text-[#880808] prose-a:font-semibold prose-a:no-underline hover:prose-a:underline
                                       prose-img:rounded-2xl prose-img:shadow-xl
                                       prose-blockquote:border-s-4 prose-blockquote:border-[#DAA520] prose-blockquote:bg-[#DAA520]/5 prose-blockquote:py-4 prose-blockquote:px-8 prose-blockquote:text-[#000080] prose-blockquote:italic prose-blockquote:text-xl
                                       prose-code:bg-[#000080]/5 prose-code:text-[#880808] prose-code:px-2 prose-code:py-1 prose-code:rounded
                                       prose-ul:marker:text-[#DAA520] prose-ol:marker:text-[#000080] prose-ol:marker:font-bold"
                            dangerouslySetInnerHTML={{ __html: post.content }}
                        />

                        {/* Tags */}
                        {post.tags && post.tags.length > 0 && (
                            <div className="mt-12 pt-8 border-t border-[#000080]/10 flex flex-wrap items-center gap-3">
                                <Tag className="h-4 w-4 text-[#DAA520] shrink-0" />
                                {post.tags.map(tag => (
                                    <Link key={tag.slug} href={route('public.blogs.index', { tag: tag.slug })}>
                                        <Badge className="bg-[#000080]/8 text-[#000080] hover:bg-[#000080] hover:text-white border border-[#000080]/15 transition-colors px-4 py-1.5 text-sm cursor-pointer">
                                            {tag.name}
                                        </Badge>
                                    </Link>
                                ))}
                            </div>
                        )}

                        {/* Share bar */}
                        <div className="mt-12 bg-jewel-gradient rounded-2xl p-8 flex flex-col sm:flex-row items-center justify-between gap-6 relative overflow-hidden shadow-xl">
                            <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                                    <Share2 className="h-5 w-5 text-white" />
                                </div>
                                <Typography variant="h3" className="font-black text-2xl text-white tracking-tight m-0">
                                    {t('blogs.share_title', 'Share this article')}
                                </Typography>
                            </div>
                            <div className="flex items-center gap-3">
                                {shareLinks.map(s => (
                                    <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label}
                                        className="w-12 h-12 flex items-center justify-center bg-white/15 text-white rounded-xl hover:bg-white/30 hover:-translate-y-1 transition-all duration-300">
                                        <s.icon className="h-5 w-5" />
                                    </a>
                                ))}
                            </div>
                        </div>

                        {/* Author bio */}
                        {post.author.bio && (
                            <div className="mt-10 rounded-2xl border border-[#000080]/10 bg-white shadow-sm p-8 flex flex-col sm:flex-row gap-6 items-center sm:items-start">
                                <Link href={route('public.author.show', post.author.name.toLowerCase().replace(/ /g, '-'))} className="shrink-0 hover:opacity-90 transition-opacity">
                                    {post.author.avatar ? (
                                        <img src={post.author.avatar} alt={post.author.name} className="w-24 h-24 rounded-2xl border-4 border-white shadow-lg object-cover" />
                                    ) : (
                                        <div className="w-24 h-24 rounded-2xl bg-jewel-gradient flex items-center justify-center shadow-lg">
                                            <User className="h-10 w-10 text-white/60" />
                                        </div>
                                    )}
                                </Link>
                                <div className="space-y-2 text-center sm:text-start">
                                    <Badge className="bg-[#DAA520] text-[#000080] border-0 font-bold tracking-widest uppercase text-[10px] px-3 py-1">
                                        {t('blogs.author_bio_label', 'Article Author')}
                                    </Badge>
                                    <p className="text-2xl font-black text-[#000080] tracking-tight">{post.author.name}</p>
                                    <p className="text-[#000080]/60 leading-relaxed italic">"{post.author.bio}"</p>
                                </div>
                            </div>
                        )}

                        {allowComments ? (
                            <div className="mt-16 pt-12 border-t border-[#000080]/10">
                                <CommentSection
                                    contentTypeId={contentTypeId}
                                    entryId={post.id}
                                    allowComments={allowComments}
                                />
                            </div>
                        ) : null}
                    </div>
                </div>

                {/* ── Related Posts ─────────────────────────────────────── */}
                {relatedPosts.length > 0 && (
                    <div className="bg-white py-20 border-t border-[#000080]/8">
                        <div className="container mx-auto px-4">
                            <div className="text-center mb-12">
                                <Badge variant="outline" className="mb-4 text-[#880808] border-[#880808]/30 bg-[#880808]/5 uppercase tracking-widest text-xs py-1.5 px-4 rounded-lg">
                                    <BookOpen className="h-3 w-3 me-2 inline" />
                                    {t('blogs.keep_reading', 'Keep Reading')}
                                </Badge>
                                <Typography variant="h2" className="text-3xl font-black text-[#000080]">
                                    {t('blogs.related_posts', 'Related Articles')}
                                </Typography>
                            </div>

                            <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
                                {relatedPosts.map((rp, index) => (
                                    <FadeIn key={rp.id} delay={index * 0.1}>
                                        <Link href={route('public.blogs.show', rp.slug)} className="group block h-full">
                                            <div className="rounded-2xl border border-[#000080]/8 overflow-hidden hover:-translate-y-2 hover:shadow-xl transition-all duration-500 h-full flex flex-col bg-white">
                                                <div className="aspect-[16/9] overflow-hidden bg-[#000080]/5">
                                                    {rp.featured_image ? (
                                                        <img src={rp.featured_image} alt={rp.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center bg-jewel-gradient">
                                                            <BookOpen className="h-10 w-10 text-white/30" />
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="p-6 flex-1 flex flex-col gap-3">
                                                    <h3 className="text-lg font-black text-[#000080] group-hover:text-[#880808] transition-colors leading-tight line-clamp-2">
                                                        {rp.title}
                                                    </h3>
                                                    {rp.excerpt && (
                                                        <p className="text-[#000080]/55 text-sm line-clamp-2 leading-relaxed flex-1">{rp.excerpt}</p>
                                                    )}
                                                    <span className="flex items-center text-xs font-black uppercase tracking-widest text-[#DAA520] mt-2">
                                                        {t('blogs.read_more', 'Read More')}
                                                        <ArrowRight className="ms-2 h-3 w-3 group-hover:translate-x-1 transition-transform" />
                                                    </span>
                                                </div>
                                            </div>
                                        </Link>
                                    </FadeIn>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </article>

            {neighborEntries.previous && (
                <FixedCornerArticleNav
                    side="prev"
                    link={neighborEntries.previous}
                    label={t('blogs.previous', 'Previous')}
                    headingFont={headingFont ?? ''}
                />
            )}
            {neighborEntries.next && (
                <FixedCornerArticleNav
                    side="next"
                    link={neighborEntries.next}
                    label={t('blogs.next', 'Next')}
                    headingFont={headingFont ?? ''}
                />
            )}
        </PublicLayout>
        </FontProvider>
    );
}
