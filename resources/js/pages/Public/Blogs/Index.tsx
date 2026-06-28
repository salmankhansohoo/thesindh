import { Head, usePage } from '@inertiajs/react';
import PublicLayout from '@/layouts/PublicLayout';
import { Badge } from '@/components/ui/badge';
import { Typography } from '@/components/Frontend/Typography';
import FontProvider from '@/components/Frontend/FontProvider';
import { getTranslation } from '@/utils/translation';
import { type SharedData } from '@/types';
import { BookOpen } from 'lucide-react';
import { format } from 'date-fns';
import AnimatedSection, { FadeIn } from '@/components/Frontend/AnimatedSection';
import { motion } from 'framer-motion';
import PublicContentList from '@/components/Public/PublicContentList';
import BlogListItem from '@/components/Public/items/BlogListItem';

interface BlogPost {
    id: number;
    title: string;
    slug: string;
    excerpt: string;
    content: string;
    featured_image?: string;
    published_at: string | null;
    created_at: string | null;
    updated_at: string | null;
    author: {
        name: string;
        avatar?: string;
    };
    category?: {
        name: string;
        slug: string;
    };
    tags?: Array<{
        id?: number;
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
    filters?: {
        search?: string;
        from?: string;
        to?: string;
        category?: string;
        tag?: string;

    };
}

export default function BlogsIndex({ posts, categories = [], selectedCategory, filters }: BlogsIndexProps) {
    const { translations } = usePage<SharedData>().props;
    const t = (key: string, fallback?: string) => getTranslation(translations?.frontend, key, fallback);

    const formatDate = (dateString: string) => {
        try {
            return format(new Date(dateString), 'MMMM d, yyyy');
        } catch {
            return dateString;
        }
    };
    console.log('BlogsIndex render with posts:', posts, 'categories:', categories.length, 'selectedCategory:', selectedCategory, 'filters:', filters);

    return (
        <FontProvider>
            <PublicLayout>
            <Head title={t('blogs.title', 'Blogs - The Sindh')} />

            {/* Hero Section — scale matches History / Culture landings */}
            <section
                className="relative overflow-hidden min-h-[min(85dvh,44rem)] flex items-center bg-fixed bg-cover bg-center"
                style={{ backgroundImage: "url('/images/sindh/culture/sufi-shrine.png')" }}
            >
                <div className="absolute inset-0 z-10 bg-jewel-gradient opacity-40 mix-blend-overlay" />
                <div className="absolute inset-0 z-10 bg-gradient-to-b from-[#000020]/90 via-[#000020]/45 to-[#000020]/85" />
                <div className="absolute inset-0 z-10 bg-[radial-gradient(circle_at_center,_transparent_0%,_#000020_100%)] opacity-50" />

                <div className="container mx-auto px-4 relative z-20 py-16 md:py-20">
                    <div className="max-w-4xl mx-auto text-center space-y-6 md:space-y-8">
                        <motion.div
                            className="mb-2"
                            initial={{ opacity: 0, y: -12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6 }}
                        >
                            <Badge className="bg-[#DAA520] text-[#000080] border-0 font-black px-6 py-2.5 md:px-8 md:py-3 rounded-lg shadow-2xl uppercase tracking-[0.25em] text-[10px] md:text-[11px]">
                                <BookOpen className="h-3.5 w-3.5 md:h-4 md:w-4 me-2 inline" />
                                <Typography variant="span" className="text-inherit font-inherit">
                                    {t('blogs.hero.badge', 'Journal')}
                                </Typography>
                            </Badge>
                        </motion.div>

                        <motion.div
                            className="space-y-5 md:space-y-6"
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.12, duration: 0.75 }}
                        >
                            <Typography variant="h1" className="text-white drop-shadow-2xl font-black">
                                {t('blogs.hero.title', 'Stories from Sindh')}
                            </Typography>
                            <Typography
                                variant="p"
                                className="text-[#F5F5DC]/90 max-w-2xl mx-auto text-base md:text-lg leading-relaxed font-medium"
                            >
                                {t(
                                    'blogs.hero.subtitle',
                                    'Long-form pieces on heritage, culture, places, and life along the Indus—written for readers worldwide.'
                                )}
                            </Typography>
                        </motion.div>
                    </div>
                </div>

                <div className="absolute bottom-8 md:bottom-12 left-1/2 -translate-x-1/2 z-20">
                    <motion.div
                        className="flex flex-col items-center gap-3"
                        animate={{ y: [0, 8, 0] }}
                        transition={{ repeat: Infinity, duration: 2 }}
                    >
                        <Typography variant="span" className="text-[#DAA520] text-[10px] md:text-xs font-black tracking-[0.35em] uppercase">
                            {t('blogs.hero.scroll_text', 'Browse articles')}
                        </Typography>
                        <div className="w-8 h-12 border-2 border-[#DAA520]/40 rounded-full flex justify-center p-2 bg-black/20 backdrop-blur-md">
                            <div className="w-1.5 h-3 bg-[#DAA520] rounded-full" />
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* Blog Posts Grid */}
            <section className="bg-gradient-to-br from-[#880808]/5 via-white to-[#000080]/5 py-24 relative overflow-hidden flex-1">
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#000080]/5 rounded-full blur-3xl -z-10 translate-x-1/3 -translate-y-1/3"></div>
                <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-[#DAA520]/5 rounded-full blur-3xl -z-10 -translate-x-1/3 translate-y-1/3"></div>
                
                <div className="container mx-auto px-4 relative z-10">
                    <PublicContentList<BlogPost>
                        items={posts}
                        routeName="public.blogs.index"
                        search={filters?.search || ''}
                        from={filters?.from || ''}
                        to={filters?.to || ''}
                        searchPlaceholder={t('blogs.search', 'Search stories…')}
                        categories={categories}
                        selectedCategory={selectedCategory || null}
                        labels={{
                            apply: t('common.filters.apply', 'Apply'),
                            all: t('common.filters.all', 'All'),
                            previous: t('common.pagination.previous', 'Previous'),
                            next: t('common.pagination.next', 'Next'),
                            clearSearch: t('common.filters.clear_search', 'Clear search'),
                            clearFilters: t('common.filters.clear_filters', 'Clear filters'),
                            from: t('common.filters.from', 'From'),
                            to: t('common.filters.to', 'To'),
                            tagsLabel: t('common.filters.tags', 'Tags'),
                        }}
                        emptyTitle={t('blogs.no_posts.title', 'No posts found')}
                        emptyMessage={t('blogs.no_posts.message', 'Check back later for new content')}
                        renderItem={(post, index) => (
                            <FadeIn key={post.id} delay={index * 0.1}>
                                <BlogListItem
                                    post={post}
                                    formatDate={formatDate}
                                    authorLabel={t('blogs.author_label', 'Author')}
                                    readingSuffix={t('blogs.reading_time_suffix', 'Min')}
                                    readMoreLabel={t('blogs.read_more', 'Read Story')}
                                />
                            </FadeIn>
                        )}
                        className="max-w-7xl mx-auto"
                    />
                </div>
            </section>
        </PublicLayout>
        </FontProvider>
    );
}
