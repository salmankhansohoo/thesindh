import { Head, Link, usePage } from '@inertiajs/react';
import PublicLayout from '@/layouts/PublicLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import FontProvider from '@/components/Frontend/FontProvider';
import { getTranslation } from '@/utils/translation';
import { type SharedData } from '@/types';
import { Calendar, User, ArrowRight, BookOpen, Clock } from 'lucide-react';
import { format } from 'date-fns';

interface BlogPost {
    id: number;
    title: string;
    slug: string;
    excerpt: string;
    content: string;
    featured_image?: string;
    published_at: string;
    author: {
        name: string;
        avatar?: string;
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

interface BlogsIndexProps {
    posts: {
        data: BlogPost[];
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
    };
    categories?: Array<{
        id: number;
        name: string;
        slug: string;
        count: number;
    }>;
    selectedCategory?: string;
}

export default function BlogsIndex({ posts, categories = [], selectedCategory }: BlogsIndexProps) {
    const { translations } = usePage<SharedData>().props;
    const t = (key: string, fallback?: string) => getTranslation(translations?.frontend, key, fallback);

    const formatDate = (dateString: string) => {
        try {
            return format(new Date(dateString), 'MMMM d, yyyy');
        } catch {
            return dateString;
        }
    };

    return (
        <FontProvider>
            <PublicLayout>
            <Head title={t('blogs.title', 'Blogs - Jeay Sindh')} />

            {/* Hero Section */}
            <section className="relative overflow-hidden bg-gradient-to-br from-primary/10 via-background to-secondary/10">
                <div className="container mx-auto px-4 py-20">
                    <div className="max-w-4xl mx-auto text-center space-y-6">
                        <Badge variant="secondary" className="px-4 py-1.5">
                            <BookOpen className="h-3 w-3 me-2 inline" />
                            {t('blogs.hero.badge', 'Stories & Insights')}
                        </Badge>
                        
                        <h1 className="text-4xl md:text-6xl font-bold leading-tight">
                            {t('blogs.hero.title', 'Our Blogs')}
                        </h1>
                        
                        <p className="text-xl text-muted-foreground leading-relaxed">
                            {t('blogs.hero.subtitle', 'Explore articles, stories, and insights about Sindh\'s rich heritage, culture, and contemporary issues.')}
                        </p>
                    </div>
                </div>
            </section>

            {/* Categories Filter */}
            {categories.length > 0 && (
                <section className="border-b bg-muted/30">
                    <div className="container mx-auto px-4 py-6">
                        <div className="flex flex-wrap gap-2 justify-center">
                            <Link href={route('public.blogs.index')}>
                                <Badge 
                                    variant={!selectedCategory ? "default" : "outline"}
                                    className="cursor-pointer px-4 py-2"
                                >
                                    {t('blogs.categories.all', 'All')}
                                </Badge>
                            </Link>
                            {categories.map((category) => (
                                <Link 
                                    key={category.id} 
                                    href={route('public.blogs.index', { category: category.slug })}
                                >
                                    <Badge 
                                        variant={selectedCategory === category.slug ? "default" : "outline"}
                                        className="cursor-pointer px-4 py-2"
                                    >
                                        {category.name} ({category.count})
                                    </Badge>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* Blog Posts Grid */}
            <section className="container mx-auto px-4 py-20">
                {posts.data.length === 0 ? (
                    <div className="text-center py-20">
                        <BookOpen className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                        <h3 className="text-2xl font-bold mb-2">
                            {t('blogs.no_posts.title', 'No posts found')}
                        </h3>
                        <p className="text-muted-foreground">
                            {t('blogs.no_posts.message', 'Check back later for new content')}
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {posts.data.map((post) => (
                                <Card key={post.id} className="group hover:shadow-xl transition-all duration-300 flex flex-col">
                                    {/* Featured Image */}
                                    {post.featured_image ? (
                                        <div className="aspect-video overflow-hidden rounded-t-lg">
                                            <img 
                                                src={post.featured_image} 
                                                alt={post.title}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                            />
                                        </div>
                                    ) : (
                                        <div className="aspect-video bg-gradient-to-br from-primary/20 to-secondary/20 rounded-t-lg flex items-center justify-center">
                                            <BookOpen className="h-12 w-12 text-primary/40" />
                                        </div>
                                    )}

                                    <CardHeader className="flex-1">
                                        {/* Category Badge */}
                                        {post.category && (
                                            <Badge variant="secondary" className="w-fit mb-3">
                                                {post.category.name}
                                            </Badge>
                                        )}

                                        {/* Title */}
                                        <CardTitle className="text-xl leading-tight group-hover:text-primary transition-colors">
                                            <Link href={route('public.blogs.show', post.slug)}>
                                                {post.title}
                                            </Link>
                                        </CardTitle>
                                    </CardHeader>

                                    <CardContent className="space-y-4">
                                        {/* Excerpt */}
                                        <p className="text-muted-foreground line-clamp-3">
                                            {post.excerpt}
                                        </p>

                                        {/* Meta Info */}
                                        <div className="flex items-center justify-between text-sm text-muted-foreground pt-4 border-t">
                                            <div className="flex items-center space-x-4 rtl:space-x-reverse">
                                                <div className="flex items-center">
                                                    <User className="h-4 w-4 me-1" />
                                                    <span>{post.author.name}</span>
                                                </div>
                                                {post.reading_time && (
                                                    <div className="flex items-center">
                                                        <Clock className="h-4 w-4 me-1" />
                                                        <span>{post.reading_time} {t('blogs.min_read', 'min')}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-center text-sm text-muted-foreground">
                                            <Calendar className="h-4 w-4 me-1" />
                                            <time>{formatDate(post.published_at)}</time>
                                        </div>

                                        {/* Read More Button */}
                                        <Link href={route('public.blogs.show', post.slug)}>
                                            <Button variant="ghost" className="w-full group/btn">
                                                {t('blogs.read_more', 'Read More')}
                                                <ArrowRight className="ms-2 h-4 w-4 group-hover/btn:translate-x-1 transition-transform" />
                                            </Button>
                                        </Link>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>

                        {/* Pagination */}
                        {posts.last_page > 1 && (
                            <div className="flex justify-center items-center space-x-2 rtl:space-x-reverse mt-12">
                                {posts.current_page > 1 && (
                                    <Link href={route('public.blogs.index', { page: posts.current_page - 1, ...(selectedCategory && { category: selectedCategory }) })}>
                                        <Button variant="outline">
                                            {t('pagination.previous', 'Previous')}
                                        </Button>
                                    </Link>
                                )}

                                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                                    {Array.from({ length: posts.last_page }, (_, i) => i + 1)
                                        .filter(page => {
                                            return page === 1 || 
                                                   page === posts.last_page || 
                                                   (page >= posts.current_page - 1 && page <= posts.current_page + 1);
                                        })
                                        .map((page, index, array) => (
                                            <span key={page}>
                                                {index > 0 && array[index - 1] !== page - 1 && (
                                                    <span className="px-2">...</span>
                                                )}
                                                <Link href={route('public.blogs.index', { page, ...(selectedCategory && { category: selectedCategory }) })}>
                                                    <Button
                                                        variant={page === posts.current_page ? "default" : "outline"}
                                                        size="sm"
                                                    >
                                                        {page}
                                                    </Button>
                                                </Link>
                                            </span>
                                        ))}
                                </div>

                                {posts.current_page < posts.last_page && (
                                    <Link href={route('public.blogs.index', { page: posts.current_page + 1, ...(selectedCategory && { category: selectedCategory }) })}>
                                        <Button variant="outline">
                                            {t('pagination.next', 'Next')}
                                        </Button>
                                    </Link>
                                )}
                            </div>
                        )}
                    </>
                )}
            </section>
        </PublicLayout>
        </FontProvider>
    );
}
