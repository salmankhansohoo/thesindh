import { Head, Link } from '@inertiajs/react';
import PublicLayout from '@/layouts/PublicLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/contexts/LanguageContext';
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
    Tag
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
    reading_time?: number;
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
}

export default function BlogShow({ post, relatedPosts = [] }: BlogShowProps) {
    const { t } = useTranslation();

    const formatDate = (dateString: string) => {
        try {
            return format(new Date(dateString), 'MMMM d, yyyy');
        } catch {
            return dateString;
        }
    };

    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    const shareTitle = post.title;

    const shareLinks = {
        facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
        twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareTitle)}`,
        linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
        email: `mailto:?subject=${encodeURIComponent(shareTitle)}&body=${encodeURIComponent(shareUrl)}`
    };

    return (
        <PublicLayout>
            <Head title={`${post.title} - Jeay Sindh`}>
                <meta name="description" content={post.excerpt} />
                <meta property="og:title" content={post.title} />
                <meta property="og:description" content={post.excerpt} />
                {post.featured_image && (
                    <meta property="og:image" content={post.featured_image} />
                )}
            </Head>

            {/* Back Button */}
            <section className="border-b bg-muted/30">
                <div className="container mx-auto px-4 py-4">
                    <Link href={route('public.blogs.index')}>
                        <Button variant="ghost" size="sm">
                            <ArrowLeft className="h-4 w-4 me-2" />
                            {t('blogs.back_to_list', 'Back to Blogs')}
                        </Button>
                    </Link>
                </div>
            </section>

            {/* Article Content */}
            <article className="container mx-auto px-4 py-12">
                <div className="max-w-4xl mx-auto">
                    {/* Header */}
                    <header className="mb-12 space-y-6">
                        {/* Category */}
                        {post.category && (
                            <div>
                                <Link href={route('public.blogs.index', { category: post.category.slug })}>
                                    <Badge variant="default" className="text-base px-4 py-1.5">
                                        {post.category.name}
                                    </Badge>
                                </Link>
                            </div>
                        )}

                        {/* Title */}
                        <h1 className="text-4xl md:text-5xl font-bold leading-tight">
                            {post.title}
                        </h1>

                        {/* Meta Info */}
                        <div className="flex flex-wrap items-center gap-6 text-muted-foreground">
                            <div className="flex items-center">
                                {post.author.avatar ? (
                                    <img 
                                        src={post.author.avatar} 
                                        alt={post.author.name}
                                        className="w-10 h-10 rounded-full me-3"
                                    />
                                ) : (
                                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center me-3">
                                        <User className="h-5 w-5 text-primary" />
                                    </div>
                                )}
                                <span className="font-medium">{post.author.name}</span>
                            </div>

                            <div className="flex items-center">
                                <Calendar className="h-4 w-4 me-2" />
                                <time>{formatDate(post.published_at)}</time>
                            </div>

                            {post.reading_time && (
                                <div className="flex items-center">
                                    <Clock className="h-4 w-4 me-2" />
                                    <span>{post.reading_time} {t('blogs.min_read', 'min read')}</span>
                                </div>
                            )}
                        </div>

                        {/* Featured Image */}
                        {post.featured_image && (
                            <div className="aspect-video rounded-xl overflow-hidden">
                                <img 
                                    src={post.featured_image} 
                                    alt={post.title}
                                    className="w-full h-full object-cover"
                                />
                            </div>
                        )}
                    </header>

                    {/* Content */}
                    <div 
                        className="prose prose-lg max-w-none dark:prose-invert
                                   prose-headings:font-bold prose-headings:tracking-tight
                                   prose-p:leading-relaxed prose-p:text-lg
                                   prose-a:text-primary prose-a:no-underline hover:prose-a:underline
                                   prose-img:rounded-xl prose-img:shadow-lg
                                   prose-blockquote:border-l-primary prose-blockquote:bg-muted/50 prose-blockquote:py-1 prose-blockquote:px-6 prose-blockquote:rounded-r
                                   prose-code:bg-muted prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-sm"
                        dangerouslySetInnerHTML={{ __html: post.content }}
                    />

                    {/* Tags */}
                    {post.tags && post.tags.length > 0 && (
                        <div className="mt-12 pt-8 border-t">
                            <div className="flex flex-wrap items-center gap-2">
                                <Tag className="h-4 w-4 text-muted-foreground" />
                                {post.tags.map((tag) => (
                                    <Link 
                                        key={tag.slug} 
                                        href={route('public.blogs.index', { tag: tag.slug })}
                                    >
                                        <Badge variant="outline" className="cursor-pointer">
                                            {tag.name}
                                        </Badge>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Share Section */}
                    <Card className="mt-12">
                        <CardContent className="p-6">
                            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                                <div className="flex items-center">
                                    <Share2 className="h-5 w-5 me-3 text-muted-foreground" />
                                    <span className="font-semibold">{t('blogs.share', 'Share this article')}</span>
                                </div>
                                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                                    <a 
                                        href={shareLinks.facebook} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="p-2 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                                    >
                                        <Facebook className="h-5 w-5 text-blue-600" />
                                    </a>
                                    <a 
                                        href={shareLinks.twitter} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="p-2 hover:bg-sky-50 dark:hover:bg-sky-900/20 rounded-lg transition-colors"
                                    >
                                        <Twitter className="h-5 w-5 text-sky-500" />
                                    </a>
                                    <a 
                                        href={shareLinks.linkedin} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="p-2 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                                    >
                                        <Linkedin className="h-5 w-5 text-blue-700" />
                                    </a>
                                    <a 
                                        href={shareLinks.email}
                                        className="p-2 hover:bg-gray-50 dark:hover:bg-gray-900/20 rounded-lg transition-colors"
                                    >
                                        <Mail className="h-5 w-5 text-gray-600 dark:text-gray-400" />
                                    </a>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Author Bio */}
                    {post.author.bio && (
                        <Card className="mt-8">
                            <CardContent className="p-6">
                                <div className="flex items-start space-x-4 rtl:space-x-reverse">
                                    {post.author.avatar ? (
                                        <img 
                                            src={post.author.avatar} 
                                            alt={post.author.name}
                                            className="w-16 h-16 rounded-full"
                                        />
                                    ) : (
                                        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                                            <User className="h-8 w-8 text-primary" />
                                        </div>
                                    )}
                                    <div>
                                        <h3 className="font-bold text-lg mb-1">{post.author.name}</h3>
                                        <p className="text-muted-foreground">{post.author.bio}</p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </article>

            {/* Related Posts */}
            {relatedPosts.length > 0 && (
                <section className="bg-muted/30 py-20">
                    <div className="container mx-auto px-4">
                        <h2 className="text-3xl font-bold mb-8 text-center">
                            {t('blogs.related_posts', 'Related Articles')}
                        </h2>

                        <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
                            {relatedPosts.map((relatedPost) => (
                                <Card key={relatedPost.id} className="group hover:shadow-lg transition-all duration-300">
                                    {relatedPost.featured_image ? (
                                        <div className="aspect-video overflow-hidden rounded-t-lg">
                                            <img 
                                                src={relatedPost.featured_image} 
                                                alt={relatedPost.title}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                            />
                                        </div>
                                    ) : (
                                        <div className="aspect-video bg-gradient-to-br from-primary/20 to-secondary/20 rounded-t-lg"></div>
                                    )}
                                    <CardContent className="p-6 space-y-3">
                                        <h3 className="font-bold text-lg line-clamp-2 group-hover:text-primary transition-colors">
                                            <Link href={route('public.blogs.show', relatedPost.slug)}>
                                                {relatedPost.title}
                                            </Link>
                                        </h3>
                                        <p className="text-sm text-muted-foreground line-clamp-2">
                                            {relatedPost.excerpt}
                                        </p>
                                        <Link href={route('public.blogs.show', relatedPost.slug)}>
                                            <Button variant="ghost" size="sm" className="p-0">
                                                {t('blogs.read_more', 'Read More')} →
                                            </Button>
                                        </Link>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </div>
                </section>
            )}
        </PublicLayout>
    );
}
