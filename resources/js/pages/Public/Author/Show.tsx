import { Head, Link, usePage } from '@inertiajs/react';
import PublicLayout from '@/layouts/PublicLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Typography } from '@/components/Frontend/Typography';
import FontProvider from '@/components/Frontend/FontProvider';
import { getTranslation } from '@/utils/translation';
import { type SharedData } from '@/types';
import { Calendar, User, BookOpen, Clock, ChevronRight, Twitter, Facebook, Mail } from 'lucide-react';
import { format } from 'date-fns';
import { FadeIn } from '@/components/Frontend/AnimatedSection';
import { motion } from 'framer-motion';

interface BlogPost {
    id: number;
    title: string;
    slug: string;
    excerpt: string;
    featured_image?: string;
    published_at: string;
}

interface AuthorShowProps {
    author: {
        name: string;
        bio: string;
        avatar?: string;
    };
    posts: {
        data: BlogPost[];
        current_page: number;
        last_page: number;
        total: number;
    };
    seo: any;
}

export default function AuthorShow({ author, posts, seo }: AuthorShowProps) {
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
            <PublicLayout seo={seo}>
                {/* Author Hero Section */}
                <section className="relative pt-32 pb-20 overflow-hidden bg-[#000020]">
                    <div className="absolute inset-0 z-0 bg-jewel-gradient opacity-10"></div>
                    <div className="container mx-auto px-4 relative z-10">
                        <div className="max-w-4xl mx-auto">
                            <motion.div 
                                className="flex flex-col md:flex-row items-center gap-12 text-center md:text-start"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.8 }}
                            >
                                <div className="relative group">
                                    <div className="absolute inset-0 bg-jewel-gradient rounded-[3rem] blur-2xl opacity-40 group-hover:opacity-60 transition-opacity"></div>
                                    <div className="w-48 h-48 md:w-56 md:h-56 rounded-[3rem] bg-white p-2 relative z-10 overflow-hidden shadow-2xl border border-white/20">
                                        {author.avatar ? (
                                            <img src={author.avatar} alt={author.name} className="w-full h-full object-cover rounded-[2.5rem]" />
                                        ) : (
                                            <div className="w-full h-full bg-jewel-gradient flex items-center justify-center rounded-[2.5rem]">
                                                <User className="h-24 w-24 text-white/30" />
                                            </div>
                                        )}
                                    </div>
                                    <div className="absolute -bottom-4 -right-4 z-20">
                                        <Badge className="bg-[#DAA520] text-[#000080] border-0 font-black px-6 py-2 rounded-lg shadow-xl uppercase tracking-widest text-xs">
                                            {t('author.reporter_badge', 'Reporter')}
                                        </Badge>
                                    </div>
                                </div>

                                <div className="space-y-6 flex-1">
                                    <div className="space-y-2">
                                        <Typography 
                                            variant="h1" 
                                            className="text-5xl md:text-7xl font-black text-white tracking-tighter"
                                        >
                                            {author.name}
                                        </Typography>
                                        <div className="h-1.5 w-24 bg-jewel-gradient rounded-full mx-auto md:mx-0"></div>
                                    </div>
                                    <Typography 
                                        variant="h2" 
                                        className="text-xl md:text-2xl text-[#F5F5DC]/80 font-medium leading-relaxed italic"
                                    >
                                        "{author.bio}"
                                    </Typography>
                                    
                                    <div className="flex items-center justify-center md:justify-start gap-4">
                                        <Button variant="outline" className="rounded-lg w-12 h-12 p-0 border-white/10 bg-white/5 text-white hover:bg-white hover:text-[#000020] transition-all duration-500">
                                            <Twitter className="h-5 w-5" />
                                        </Button>
                                        <Button variant="outline" className="rounded-lg w-12 h-12 p-0 border-white/10 bg-white/5 text-white hover:bg-white hover:text-[#000020] transition-all duration-500">
                                            <Facebook className="h-5 w-5" />
                                        </Button>
                                        <Button variant="outline" className="rounded-lg w-12 h-12 p-0 border-white/10 bg-white/5 text-white hover:bg-white hover:text-[#000020] transition-all duration-500">
                                            <Mail className="h-5 w-5" />
                                        </Button>
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    </div>
                </section>

                {/* Author's Articles Section */}
                <section className="bg-gradient-to-br from-[#880808]/5 via-white to-[#000080]/5 py-24 relative overflow-hidden min-h-screen">
                    <div className="container mx-auto px-4 relative z-10">
                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-16 max-w-7xl mx-auto">
                            <div className="space-y-4">
                                <Badge variant="outline" className="text-[#880808] border-[#880808]/20 font-black uppercase tracking-[0.3em] text-[10px] px-6 py-2 rounded-lg">
                                    <Typography variant="span" className="text-inherit font-inherit">{t('author.archive_badge', 'Archive')}</Typography>
                                </Badge>
                                <Typography variant="h2" className="text-4xl md:text-5xl font-black text-[#000080] tracking-tighter">
                                    {t('author.latest_stories', 'Latest Stories')} <span className="text-[#000080]/20 ml-2">({posts.total})</span>
                                </Typography>
                            </div>
                        </div>

                        {posts.data.length === 0 ? (
                            <Card className="max-w-xl mx-auto border-0 shadow-xl bg-white/80 backdrop-blur-md text-center py-20 rounded-3xl">
                                <CardContent className="flex flex-col items-center justify-center p-8 space-y-6">
                                    <BookOpen className="h-16 w-16 text-[#880808]/20" />
                                    <Typography variant="h3" className="text-2xl font-black text-[#000080]">{t('author.no_stories', 'No stories published yet')}</Typography>
                                </CardContent>
                            </Card>
                        ) : (
                            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-12 max-w-7xl mx-auto">
                                {posts.data.map((post, index) => (
                                    <FadeIn key={post.id} delay={index * 0.1}>
                                        <Card className="group hover:-translate-y-3 hover:shadow-[0_50px_100px_-20px_rgba(0,0,128,0.2)] transition-all duration-700 flex flex-col border-0 glass-premium rounded-[2.5rem] overflow-hidden relative">
                                            <Link href={route('public.blogs.show', post.slug)} className="block relative aspect-[16/10] overflow-hidden bg-[#000080]/5">
                                                <div className="absolute inset-0 bg-[#000080]/20 mix-blend-multiply opacity-40 group-hover:opacity-0 transition-opacity z-10"></div>
                                                {post.featured_image ? (
                                                    <img src={post.featured_image} alt={post.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" />
                                                ) : (
                                                    <div className="w-full h-full bg-jewel-gradient flex items-center justify-center">
                                                        <BookOpen className="h-16 w-16 text-white/20" />
                                                    </div>
                                                )}
                                                <div className="absolute top-6 right-6 z-20">
                                                    <Badge className="bg-white/90 backdrop-blur-md text-[#000080] border-0 font-black tracking-widest text-[10px] uppercase px-4 py-2 rounded-lg shadow-xl">
                                                        {formatDate(post.published_at)}
                                                    </Badge>
                                                </div>
                                            </Link>

                                            <CardHeader className="flex-1 pt-8 px-10 relative z-10">
                                                <Typography variant="h3" className="text-3xl font-black leading-tight text-[#000080] group-hover:text-[#880808] transition-colors line-clamp-2 tracking-tighter">
                                                    <Link href={route('public.blogs.show', post.slug)}>{post.title}</Link>
                                                </Typography>
                                            </CardHeader>

                                            <CardContent className="px-10 pb-10 space-y-8 relative z-10">
                                                <Typography variant="p" className="text-[#000080]/70 line-clamp-3 text-lg leading-relaxed italic font-medium">"{post.excerpt}"</Typography>
                                                
                                                <Link href={route('public.blogs.show', post.slug)} className="group/btn relative w-full py-4 text-center rounded-lg bg-[#000080]/5 text-[#000080] font-black uppercase tracking-[0.3em] text-xs hover:bg-jewel-gradient hover:text-white transition-all duration-700 overflow-hidden shadow-sm hover:shadow-2xl">
                                                    <Typography variant="span" className="relative z-10 flex items-center justify-center gap-3">
                                                        {t('blogs.read_more', 'Read Story')} <ChevronRight className="h-4 w-4 group-hover/btn:translate-x-2 transition-transform" />
                                                    </Typography>
                                                </Link>
                                            </CardContent>
                                        </Card>
                                    </FadeIn>
                                ))}
                            </div>
                        )}

                        {/* Pagination */}
                        {posts.last_page > 1 && (
                            <div className="flex justify-center items-center space-x-2 rtl:space-x-reverse mt-20">
                                {Array.from({ length: posts.last_page }, (_, i) => i + 1).map(page => (
                                    <Link key={page} href={route('public.author.show', { slug: author.name.toLowerCase().replace(/ /g, '-'), page })}>
                                        <Button
                                            variant={page === posts.current_page ? "default" : "outline"}
                                            className={`w-14 h-14 p-0 rounded-lg font-black transition-all duration-500 text-lg shadow-xl ${page === posts.current_page ? 'bg-jewel-gradient border-transparent text-white scale-110' : 'bg-white border-gray-100 text-[#000080]/40 hover:border-[#DAA520] hover:text-[#DAA520]'}`}
                                        >
                                            {page}
                                        </Button>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                </section>
            </PublicLayout>
        </FontProvider>
    );
}
