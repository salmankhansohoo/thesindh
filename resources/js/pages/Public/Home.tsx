import { Head, Link, usePage } from '@inertiajs/react';
import PublicLayout from '@/layouts/PublicLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import FontProvider from '@/components/Frontend/FontProvider';
import { getTranslation } from '@/utils/translation';
import { type SharedData } from '@/types';
import {
    MapPin,
    Users,
    Landmark,
    Music,
    BookOpen,
    Calendar,
    ArrowRight,
    Globe,
    Heart,
    Sparkles,
    Award,
    Scroll,
    Building2,
    Droplets
} from 'lucide-react';

interface HomeProps {
    featuredBlogs?: any[];
    stats?: {
        historicalSites: number;
        culturalFestivals: number;
        languages: number;
        population: string;
    };
}

export default function Home({ featuredBlogs = [], stats }: HomeProps) {
    const { translations, currentLanguage, frontendSettings } = usePage<SharedData>().props;

    const defaultStats = stats || {
        historicalSites: 50,
        culturalFestivals: 25,
        languages: 5,
        population: '55.6M'
    };

    const features = [
        {
            icon: Landmark,
            title: getTranslation(translations?.frontend, 'home.features.history.title', 'Rich History'),
            description: getTranslation(translations?.frontend, 'home.features.history.desc', 'Explore thousands of years of civilization, from the Indus Valley to modern times'),
            href: route('public.history'),
            color: 'from-blue-500 to-cyan-500'
        },
        {
            icon: Music,
            title: getTranslation(translations?.frontend, 'home.features.culture.title', 'Vibrant Culture'),
            description: getTranslation(translations?.frontend, 'home.features.culture.desc', 'Experience the music, art, festivals, and traditions that define Sindhi identity'),
            href: route('public.culture'),
            color: 'from-purple-500 to-pink-500'
        },
        {
            icon: MapPin,
            title: getTranslation(translations?.frontend, 'home.features.geography.title', 'Diverse Geography'),
            description: getTranslation(translations?.frontend, 'home.features.geography.desc', 'From the mighty Indus River to the Thar Desert and Arabian Sea coastline'),
            href: route('public.geography'),
            color: 'from-green-500 to-emerald-500'
        }
    ];

    const highlights = [
        {
            title: getTranslation(translations?.frontend, 'home.highlights.mohenjo.title', 'Mohenjo-daro'),
            description: getTranslation(translations?.frontend, 'home.highlights.mohenjo.desc', 'UNESCO World Heritage Site - Ancient Indus Valley Civilization'),
            image: '/images/sindh/history/mohenjo-daro.png',
            tag: getTranslation(translations?.frontend, 'home.tags.historical', 'Historical')
        },
        {
            title: getTranslation(translations?.frontend, 'home.highlights.indus.title', 'Indus Valley Civilization'),
            description: getTranslation(translations?.frontend, 'home.highlights.indus.desc', 'Cradle of ancient civilization along the mighty Indus River'),
            image: '/images/sindh/history/indus-valley.png',
            tag: getTranslation(translations?.frontend, 'home.tags.historical', 'Historical')
        },
        {
            title: getTranslation(translations?.frontend, 'home.highlights.culture.title', 'Sindhi Culture'),
            description: getTranslation(translations?.frontend, 'home.highlights.culture.desc', 'Rich traditions, Sufi music, and vibrant festivals'),
            image: '/images/sindh/homepage/cultural-celebration.png',
            tag: getTranslation(translations?.frontend, 'home.tags.cultural', 'Cultural')
        }
    ];

    const achievements = [
        {
            icon: Award,
            title: getTranslation(translations?.frontend, 'home.achievements.unesco.title', 'UNESCO Heritage Sites'),
            value: '2',
            description: getTranslation(translations?.frontend, 'home.achievements.unesco.desc', 'Mohenjo-daro & Makli Necropolis')
        },
        {
            icon: Calendar,
            title: getTranslation(translations?.frontend, 'home.achievements.history.title', 'Years of Civilization'),
            value: '5000+',
            description: getTranslation(translations?.frontend, 'home.achievements.history.desc', 'Indus Valley to Present')
        },
        {
            icon: Users,
            title: getTranslation(translations?.frontend, 'home.achievements.population.title', 'Population'),
            value: '55.6M',
            description: getTranslation(translations?.frontend, 'home.achievements.population.desc', 'Diverse & Vibrant')
        },
        {
            icon: Droplets,
            title: getTranslation(translations?.frontend, 'home.achievements.indus.title', 'Indus River'),
            value: '3,180km',
            description: getTranslation(translations?.frontend, 'home.achievements.indus.desc', 'Lifeline of Sindh')
        }
    ];

    return (
        <FontProvider>
            <PublicLayout>
                <Head title={getTranslation(translations?.frontend, 'home.title', 'Home - Discover Sindh')} />

                {/* Hero Section with Full Background Image */}
                <section className="relative overflow-hidden min-h-[85vh] flex items-center">
                    {/* Background Image */}
                    <div className="absolute inset-0 z-0">
                        <img
                            src="/images/sindh/history/mohenjo-daro.png"
                            alt="Ancient Sindh - Mohenjo-daro"
                            className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/50 to-background"></div>
                    </div>

                    {/* Hero Content */}
                    <div className="container mx-auto px-4 py-20 md:py-32 relative z-10">
                        <div className="max-w-4xl mx-auto text-center space-y-8">
                            <Badge variant="secondary" className="px-6 py-2 text-base bg-primary/90 text-primary-foreground border-0">
                                <Sparkles className="h-4 w-4 me-2 inline" />
                                {getTranslation(translations?.frontend, 'home.hero.badge', 'Cradle of Civilization Since 3300 BCE')}
                            </Badge>

                            <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold leading-tight text-white">
                                {getTranslation(translations?.frontend, 'home.hero.title', 'Welcome to Sindh')}
                            </h1>

                            <p className="text-xl md:text-2xl text-gray-200 leading-relaxed max-w-3xl mx-auto">
                                {getTranslation(translations?.frontend, 'home.hero.subtitle', 'Discover the ancient land where the Indus Valley Civilization flourished, where Sufi saints spread their message of love, and where rich traditions continue to thrive.')}
                            </p>

                            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-6">
                                <Link href={route('public.history')}>
                                    <Button size="lg" className="text-lg px-10 py-6 group">
                                        {getTranslation(translations?.frontend, 'common.buttons.explore_history')}
                                        <ArrowRight className="ms-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                                    </Button>
                                </Link>
                                <Link href={route('public.culture')}>
                                    <Button size="lg" variant="outline" className="text-lg px-10 py-6 bg-white/10 border-white/30 text-white hover:bg-white/20">
                                        <Heart className="me-2 h-5 w-5" />
                                        {getTranslation(translations?.frontend, 'common.buttons.discover_culture', 'Discover Culture')}
                                    </Button>
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* Scroll Indicator */}
                    <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 animate-bounce">
                        <div className="w-6 h-10 border-2 border-white/40 rounded-full p-1">
                            <div className="w-1.5 h-3 bg-white/60 rounded-full mx-auto"></div>
                        </div>
                    </div>
                </section>

                {/* Why Sindh Matters */}
                <section className="container mx-auto px-4 py-20">
                    <div className="max-w-5xl mx-auto">
                        <div className="text-center mb-16">
                            <Badge variant="outline" className="mb-4">
                                <Scroll className="h-3 w-3 me-2" />
                                {getTranslation(translations?.frontend, 'home.why.badge', 'Historical Significance')}
                            </Badge>
                            <h2 className="text-4xl md:text-5xl font-bold mb-6">
                                {getTranslation(translations?.frontend, 'home.why.title', 'Why Sindh Matters')}
                            </h2>
                            <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                                {getTranslation(translations?.frontend, 'home.why.subtitle', 'Sindh is not just a province - it\'s a living testament to human civilization\'s journey from ancient urban planning to modern cultural diversity.')}
                            </p>
                        </div>

                        <div className="grid md:grid-cols-2 gap-8">
                            <Card className="group hover:shadow-xl transition-all duration-300">
                                <CardHeader>
                                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center mb-4">
                                        <Landmark className="h-6 w-6 text-white" />
                                    </div>
                                    <CardTitle className="text-2xl">
                                        {getTranslation(translations?.frontend, 'home.why.ancient.title', 'Ancient Marvel')}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <p className="text-muted-foreground leading-relaxed">
                                        {getTranslation(translations?.frontend, 'home.why.ancient.desc', 'Home to Mohenjo-daro, one of the world\'s earliest major cities (2500 BCE) with advanced drainage systems, planned streets, and public baths that rival modern engineering.')}
                                    </p>
                                </CardContent>
                            </Card>

                            <Card className="group hover:shadow-xl transition-all duration-300">
                                <CardHeader>
                                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center mb-4">
                                        <Heart className="h-6 w-6 text-white" />
                                    </div>
                                    <CardTitle className="text-2xl">
                                        {getTranslation(translations?.frontend, 'home.why.sufi.title', 'Sufi Heritage')}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <p className="text-muted-foreground leading-relaxed">
                                        {getTranslation(translations?.frontend, 'home.why.sufi.desc', 'The land of Shah Abdul Latif Bhittai and Sachal Sarmast, where Sufi poetry and music have flourished for centuries, promoting messages of love, tolerance, and spiritual enlightenment.')}
                                    </p>
                                </CardContent>
                            </Card>

                            <Card className="group hover:shadow-xl transition-all duration-300">
                                <CardHeader>
                                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center mb-4">
                                        <Droplets className="h-6 w-6 text-white" />
                                    </div>
                                    <CardTitle className="text-2xl">
                                        {getTranslation(translations?.frontend, 'home.why.indus.title', 'River of Life')}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <p className="text-muted-foreground leading-relaxed">
                                        {getTranslation(translations?.frontend, 'home.why.indus.desc', 'The mighty Indus River, which gives Sindh its name (from Sanskrit "Sindhu"), has sustained civilizations for over 5,000 years and remains the agricultural lifeline of the region.')}
                                    </p>
                                </CardContent>
                            </Card>

                            <Card className="group hover:shadow-xl transition-all duration-300">
                                <CardHeader>
                                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center mb-4">
                                        <Building2 className="h-6 w-6 text-white" />
                                    </div>
                                    <CardTitle className="text-2xl">
                                        {getTranslation(translations?.frontend, 'home.why.modern.title', 'Modern Hub')}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <p className="text-muted-foreground leading-relaxed">
                                        {getTranslation(translations?.frontend, 'home.why.modern.desc', 'Karachi, Pakistan\'s largest city and economic engine, serves as a bridge between ancient heritage and contemporary progress, hosting diverse communities and industries.')}
                                    </p>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </section>

                {/* Key Achievements Stats */}
                <section className="bg-gradient-to-br from-primary/10 via-background to-secondary/10 py-20">
                    <div className="container mx-auto px-4">
                        <div className="text-center mb-12">
                            <h2 className="text-3xl md:text-4xl font-bold mb-4">
                                {getTranslation(translations?.frontend, 'home.achievements.title', 'Sindh at a Glance')}
                            </h2>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-6xl mx-auto">
                            {achievements.map((achievement, index) => (
                                <Card key={index} className="text-center hover:shadow-lg transition-all duration-300">
                                    <CardContent className="p-6 space-y-3">
                                        <div className={`w-14 h-14 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center mx-auto`}>
                                            <achievement.icon className="h-7 w-7 text-primary-foreground" />
                                        </div>
                                        <div className="text-4xl font-bold text-primary">
                                            {achievement.value}
                                        </div>
                                        <div className="font-semibold text-sm">
                                            {achievement.title}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            {achievement.description}
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Ancient Heritage Section */}
                <section className="container mx-auto px-4 py-20">
                    <div className="max-w-6xl mx-auto">
                        <div className="grid md:grid-cols-2 gap-12 items-center">
                            <div className="order-2 md:order-1">
                                <Badge variant="outline" className="mb-4">
                                    <Award className="h-3 w-3 me-2" />
                                    {getTranslation(translations?.frontend, 'home.heritage.badge', 'UNESCO World Heritage')}
                                </Badge>
                                <h2 className="text-4xl md:text-5xl font-bold mb-6">
                                    {getTranslation(translations?.frontend, 'home.heritage.title', 'The Ancient City of Mohenjo-daro')}
                                </h2>
                                <div className="space-y-4 text-lg text-muted-foreground">
                                    <p>
                                        {getTranslation(translations?.frontend, 'home.heritage.p1', 'Built around 2500 BCE, Mohenjo-daro was one of the largest cities of the ancient Indus Valley Civilization, showcasing remarkable urban planning and engineering.')}
                                    </p>
                                    <p>
                                        {getTranslation(translations?.frontend, 'home.heritage.p2', 'The city featured grid-based streets, sophisticated drainage systems, the Great Bath, and standardized brick sizes - innovations that were centuries ahead of their time.')}
                                    </p>
                                    <p>
                                        {getTranslation(translations?.frontend, 'home.heritage.p3', 'Today, Mohenjo-daro stands as a testament to human ingenuity and remains one of Pakistan\'s most significant archaeological treasures.')}
                                    </p>
                                </div>
                                <Link href={route('public.history')}>
                                    <Button size="lg" className="mt-6 group">
                                        {getTranslation(translations?.frontend, 'home.heritage.cta', 'Explore Full History')}
                                        <ArrowRight className="ms-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                                    </Button>
                                </Link>
                            </div>
                            <div className="order-1 md:order-2">
                                <div className="rounded-2xl overflow-hidden shadow-2xl">
                                    <img
                                        src="/images/sindh/history/mohenjo-daro.png"
                                        alt="Mohenjo-daro Ruins"
                                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Living Traditions - Ajrak & Topi */}
                <section className="bg-muted/30 py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-6xl mx-auto">
                            <div className="text-center mb-16">
                                <Badge variant="outline" className="mb-4">
                                    <Heart className="h-3 w-3 me-2" />
                                    {getTranslation(translations?.frontend, 'home.traditions.badge', 'Cultural Symbols')}
                                </Badge>
                                <h2 className="text-4xl md:text-5xl font-bold mb-6">
                                    {getTranslation(translations?.frontend, 'home.traditions.title', 'Living Traditions')}
                                </h2>
                                <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
                                    {getTranslation(translations?.frontend, 'home.traditions.subtitle', 'Sindh\'s cultural identity is beautifully preserved in its traditional crafts, proudly worn during celebrations and cultural events.')}
                                </p>
                            </div>

                            <div className="grid md:grid-cols-2 gap-8">
                                <Card className="overflow-hidden hover:shadow-xl transition-all duration-300">
                                    <div className="aspect-square">
                                        <img
                                            src="/images/sindh/culture/ajrak-pattern.png"
                                            alt="Sindhi Ajrak Pattern"
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                    <CardHeader>
                                        <CardTitle className="text-2xl">
                                            {getTranslation(translations?.frontend, 'home.traditions.ajrak.title', 'Ajrak - The Pride of Sindh')}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <p className="text-muted-foreground leading-relaxed mb-4">
                                            {getTranslation(translations?.frontend, 'home.traditions.ajrak.desc', 'The Ajrak is a traditional block-printed shawl featuring intricate geometric patterns in deep indigo and crimson. Created through a 16-stage dyeing process passed down through generations.')}
                                        </p>
                                        <Link href={route('public.culture')}>
                                            <Button variant="ghost" className="group p-0">
                                                {getTranslation(translations?.frontend, 'common.buttons.learn_more')}
                                                <ArrowRight className="ms-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                                            </Button>
                                        </Link>
                                    </CardContent>
                                </Card>

                                <Card className="overflow-hidden hover:shadow-xl transition-all duration-300">
                                    <div className="aspect-square">
                                        <img
                                            src="/images/sindh/culture/sindhi-topi.png"
                                            alt="Sindhi Topi"
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                    <CardHeader>
                                        <CardTitle className="text-2xl">
                                            {getTranslation(translations?.frontend, 'home.traditions.topi.title', 'Sindhi Topi - Cultural Symbol')}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <p className="text-muted-foreground leading-relaxed mb-4">
                                            {getTranslation(translations?.frontend, 'home.traditions.topi.desc', 'The Sindhi Topi is an embroidered cap featuring colorful mirror work and intricate patterns. Worn with pride during Sindhi Culture Day and special occasions, it represents the artistic heritage of Sindh.')}
                                        </p>
                                        <Link href={route('public.culture')}>
                                            <Button variant="ghost" className="group p-0">
                                                {getTranslation(translations?.frontend, 'common.buttons.learn_more')}
                                                <ArrowRight className="ms-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                                            </Button>
                                        </Link>
                                    </CardContent>
                                </Card>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Discover More - Three Pillars */}
                <section className="container mx-auto px-4 py-20">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl md:text-4xl font-bold mb-4">
                            {getTranslation(translations?.frontend, 'home.features.title', 'Discover Sindh')}
                        </h2>
                        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                            {getTranslation(translations?.frontend, 'home.features.subtitle', 'Journey through time, culture, and landscapes')}
                        </p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-8">
                        {features.map((feature, index) => (
                            <Card key={index} className="group hover:shadow-lg transition-all duration-300 border-2 hover:border-primary/50">
                                <CardContent className="p-6 space-y-4">
                                    <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center group-hover:scale-110 transition-transform`}>
                                        <feature.icon className="h-7 w-7 text-white" />
                                    </div>
                                    <h3 className="text-xl font-bold">{feature.title}</h3>
                                    <p className="text-muted-foreground leading-relaxed">
                                        {feature.description}
                                    </p>
                                    <Link href={feature.href}>
                                        <Button variant="ghost" className="group/btn p-0 h-auto">
                                            {getTranslation(translations?.frontend, 'common.buttons.learn_more')}
                                            <ArrowRight className="ms-2 h-4 w-4 group-hover/btn:translate-x-1 transition-transform" />
                                        </Button>
                                    </Link>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </section>

                {/* Featured Highlights */}
                <section className="bg-muted/30 py-20">
                    <div className="container mx-auto px-4">
                        <div className="text-center mb-12">
                            <h2 className="text-3xl md:text-4xl font-bold mb-4">
                                {getTranslation(translations?.frontend, 'home.highlights.title', 'Featured Highlights')}
                            </h2>
                            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                                {getTranslation(translations?.frontend, 'home.highlights.subtitle', 'From ancient wonders to living traditions')}
                            </p>
                        </div>

                        <div className="grid md:grid-cols-3 gap-8">
                            {highlights.map((highlight, index) => (
                                <Card key={index} className="overflow-hidden group hover:shadow-xl transition-all duration-300">
                                    <div className="aspect-video relative overflow-hidden bg-muted">
                                        <img
                                            src={highlight.image}
                                            alt={highlight.title}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                                        <div className="absolute top-4 start-4">
                                            <Badge variant="secondary">{highlight.tag}</Badge>
                                        </div>
                                    </div>
                                    <CardContent className="p-6 space-y-3">
                                        <h3 className="text-xl font-bold">{highlight.title}</h3>
                                        <p className="text-muted-foreground">{highlight.description}</p>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </div>
                </section>

                {/* CTA Section */}
                <section className="container mx-auto px-4 py-20">
                    <Card className="relative overflow-hidden border-2">
                        <div className="absolute inset-0 opacity-10">
                            <img
                                src="/images/sindh/culture/sufi-shrine.png"
                                alt="Sufi Shrine"
                                className="w-full h-full object-cover"
                            />
                        </div>
                        <CardContent className="p-12 text-center space-y-6 relative">
                            <Heart className="h-12 w-12 text-primary mx-auto" />
                            <h2 className="text-3xl md:text-4xl font-bold">
                                {getTranslation(translations?.frontend, 'home.cta.title', 'Begin Your Journey Through Sindh')}
                            </h2>
                            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                                {getTranslation(translations?.frontend, 'home.cta.subtitle', 'Dive deeper into the rich heritage, culture, and stories that have shaped Sindh over millennia')}
                            </p>
                            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
                                <Link href={route('public.history')}>
                                    <Button size="lg" className="px-8">
                                        <Calendar className="me-2 h-5 w-5" />
                                        {getTranslation(translations?.frontend, 'common.buttons.explore_history')}
                                    </Button>
                                </Link>
                                <Link href={route('public.culture')}>
                                    <Button size="lg" variant="outline" className="px-8">
                                        <Globe className="me-2 h-5 w-5" />
                                        {getTranslation(translations?.frontend, 'common.buttons.discover_culture')}
                                    </Button>
                                </Link>
                                <Link href={route('public.blogs.index')}>
                                    <Button size="lg" variant="outline" className="px-8">
                                        <BookOpen className="me-2 h-5 w-5" />
                                        {getTranslation(translations?.frontend, 'common.buttons.read_blogs')}
                                    </Button>
                                </Link>
                            </div>
                        </CardContent>
                    </Card>
                </section>
            </PublicLayout>
        </FontProvider>
    );
}
