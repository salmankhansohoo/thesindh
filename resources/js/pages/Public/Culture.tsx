import { Head, usePage } from '@inertiajs/react';
import PublicLayout from '@/layouts/PublicLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import FontProvider from '@/components/Frontend/FontProvider';
import { getTranslation } from '@/utils/translation';
import { type SharedData } from '@/types';
import { Music, Palette, Utensils, Heart, Theater, Shirt, Home, Sparkles } from 'lucide-react';

export default function Culture() {
    const { translations } = usePage<SharedData>().props;
    const t = (key: string, fallback?: string) => getTranslation(translations?.frontend, key, fallback);

    const culturalAspects = [
        {
            icon: Music,
            title: t('culture.aspects.music.title', 'Music & Poetry'),
            description: t('culture.aspects.music.desc', 'Sufi music, folk songs, and classical poetry form the soul of Sindhi culture'),
            details: [
                t('culture.aspects.music.details.1', 'Sufi Kalam and Qawwali traditions'),
                t('culture.aspects.music.details.2', 'Shah Abdul Latif Bhittai\'s poetry'),
                t('culture.aspects.music.details.3', 'Traditional folk instruments like Yaktaro, Borindo'),
                t('culture.aspects.music.details.4', 'Famous poets: Sachal Sarmast, Shah Karim')
            ],
            color: 'from-purple-500 to-pink-500'
        },
        {
            icon: Palette,
            title: t('culture.aspects.crafts.title', 'Arts & Crafts'),
            description: t('culture.aspects.crafts.desc', 'Intricate handicrafts, textiles, and artistic traditions passed through generations'),
            details: [
                t('culture.aspects.crafts.details.1', 'Ajrak - traditional block-printed fabric'),
                t('culture.aspects.crafts.details.2', 'Sindhi embroidery and mirror work'),
                t('culture.aspects.crafts.details.3', 'Blue pottery and ceramic tiles'),
                t('culture.aspects.crafts.details.4', 'Wood carving and lacquer work')
            ],
            color: 'from-blue-500 to-cyan-500'
        },
        {
            icon: Theater,
            title: t('culture.aspects.festivals.title', 'Festivals & Celebrations'),
            description: t('culture.aspects.festivals.desc', 'Vibrant festivals that bring communities together in celebration'),
            details: [
                t('culture.aspects.festivals.details.1', 'Urs celebrations at Sufi shrines'),
                t('culture.aspects.festivals.details.2', 'Sindhi Culture Day (December)'),
                t('culture.aspects.festivals.details.3', 'Traditional harvest festivals'),
                t('culture.aspects.festivals.details.4', 'Religious festivals: Eid, Diwali, Holi')
            ],
            color: 'from-orange-500 to-red-500'
        },
        {
            icon: Utensils,
            title: t('culture.aspects.cuisine.title', 'Cuisine'),
            description: t('culture.aspects.cuisine.desc', 'Rich culinary traditions blending flavors from various cultures'),
            details: [
                t('culture.aspects.cuisine.details.1', 'Sindhi Biryani and Pulao'),
                t('culture.aspects.cuisine.details.2', 'Sai Bhaji (spinach and vegetables)'),
                t('culture.aspects.cuisine.details.3', 'Sindhi Curry and Kadhi'),
                t('culture.aspects.cuisine.details.4', 'Traditional sweets: Mithai, Falooda')
            ],
            color: 'from-green-500 to-emerald-500'
        },
        {
            icon: Shirt,
            title: t('culture.aspects.dress.title', 'Traditional Dress'),
            description: t('culture.aspects.dress.desc', 'Distinctive clothing that reflects Sindhi identity and heritage'),
            details: [
                t('culture.aspects.dress.details.1', 'Ajrak and Sindhi Topi (cap)'),
                t('culture.aspects.dress.details.2', 'Shalwar Kameez with embroidery'),
                t('culture.aspects.dress.details.3', 'Churidar pajamas and Sindhi shoes'),
                t('culture.aspects.dress.details.4', 'Traditional jewelry and accessories')
            ],
            color: 'from-indigo-500 to-purple-500'
        },
        {
            icon: Home,
            title: t('culture.aspects.architecture.title', 'Architecture'),
            description: t('culture.aspects.architecture.desc', 'Distinctive architectural styles reflecting centuries of cultural evolution'),
            details: [
                t('culture.aspects.architecture.details.1', 'Mughal-influenced mosques'),
                t('culture.aspects.architecture.details.2', 'Traditional Sindhi houses with courtyards'),
                t('culture.aspects.architecture.details.3', 'Sufi shrines with distinctive domes'),
                t('culture.aspects.architecture.details.4', 'Modern fusion architecture in cities')
            ],
            color: 'from-yellow-500 to-orange-500'
        }
    ];

    const famousPersonalities = [
        {
            name: t('culture.personalities.bhittai.name', 'Shah Abdul Latif Bhittai'),
            title: t('culture.personalities.bhittai.title', 'Sufi Poet & Philosopher'),
            contribution: t('culture.personalities.bhittai.contrib', 'Author of Shah Jo Risalo, spiritual guide, and cultural icon'),
            period: '1689-1752'
        },
        {
            name: t('culture.personalities.sachal.name', 'Sachal Sarmast'),
            title: t('culture.personalities.sachal.title', 'Sufi Poet'),
            contribution: t('culture.personalities.sachal.contrib', 'Mystical poetry in Sindhi, Urdu, Persian, and Punjabi'),
            period: '1739-1826'
        },
        {
            name: t('culture.personalities.shaikh.name', 'Shaikh Ayaz'),
            title: t('culture.personalities.shaikh.title', 'Modern Poet'),
            contribution: t('culture.personalities.shaikh.contrib', 'Revolutionary poetry and promotion of Sindhi literature'),
            period: '1923-1997'
        },
        {
            name: t('culture.personalities.allan.name', 'Allan Faqir'),
            title: t('culture.personalities.allan.title', 'Folk Singer'),
            contribution: t('culture.personalities.allan.contrib', 'Legendary voice of Sindhi folk music'),
            period: '1932-2000'
        }
    ];

    const traditions = [
        {
            title: t('culture.traditions.sufi.title', 'Sufi Tradition'),
            description: t('culture.traditions.sufi.desc', 'Deep-rooted Sufi mysticism shapes Sindhi spiritual life, with numerous shrines serving as centers of devotion and cultural gathering.')
        },
        {
            title: t('culture.traditions.hospitality.title', 'Hospitality'),
            description: t('culture.traditions.hospitality.desc', 'Sindhi hospitality is legendary, with guests treated with utmost respect and warmth, embodying "Mehman Nawazi" (guest honor).')
        },
        {
            title: t('culture.traditions.language.title', 'Language Heritage'),
            description: t('culture.traditions.language.desc', 'Sindhi language has ancient roots with its own script, rich literary tradition, and status as one of Pakistan\'s provincial languages.')
        },
        {
            title: t('culture.traditions.unity.title', 'Unity in Diversity'),
            description: t('culture.traditions.unity.desc', 'Sindh exemplifies peaceful coexistence of multiple religions, ethnic groups, and communities living in harmony.')
        }
    ];

    return (
        <FontProvider>
            <PublicLayout>
                <Head title={t('culture.title', 'Culture of Sindh')} />

                {/* Hero Section */}
                <section className="relative overflow-hidden bg-gradient-to-br from-primary/10 via-background to-secondary/10">
                    <div className="absolute inset-0 opacity-20">
                        <img
                            src="/images/sindh/homepage/cultural-celebration.png"
                            alt="Sindhi Culture"
                            className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-b from-background/80 via-background/60 to-background"></div>
                    </div>
                    <div className="container mx-auto px-4 py-20 md:py-28 relative z-10">
                        <div className="max-w-4xl mx-auto text-center space-y-6">
                            <Badge variant="secondary" className="px-4 py-1.5">
                                <Heart className="h-3 w-3 me-2 inline" />
                                {t('culture.hero.badge', 'Rich Cultural Heritage')}
                            </Badge>

                            <h1 className="text-4xl md:text-6xl font-bold leading-tight">
                                {t('culture.hero.title', 'Culture of Sindh')}
                            </h1>

                            <p className="text-xl text-muted-foreground leading-relaxed">
                                {t('culture.hero.subtitle', 'Experience the vibrant traditions, music, art, and customs that define Sindhi culture. From Sufi poetry to colorful festivals, discover what makes Sindh unique.')}
                            </p>
                        </div>
                    </div>
                </section>

                {/* Introduction */}
                <section className="container mx-auto px-4 py-16">
                    <div className="max-w-4xl mx-auto">
                        <Card>
                            <CardContent className="p-8 md:p-12 space-y-6">
                                <p className="text-lg leading-relaxed">
                                    {t('culture.intro.p1', 'Sindhi culture is a beautiful tapestry woven with threads of ancient traditions, spiritual mysticism, artistic excellence, and warm hospitality. It represents centuries of cultural evolution and the confluence of various civilizations.')}
                                </p>
                                <p className="text-lg leading-relaxed">
                                    {t('culture.intro.p2', 'The culture is deeply influenced by Sufism, with its emphasis on love, tolerance, and spiritual enlightenment. This is reflected in the poetry, music, and daily life of the Sindhi people.')}
                                </p>
                                <p className="text-lg leading-relaxed">
                                    {t('culture.intro.p3', 'From the iconic Ajrak to soul-stirring Sufi kalam, from mouth-watering cuisine to vibrant festivals, Sindhi culture celebrates life in all its colors and forms.')}
                                </p>
                            </CardContent>
                        </Card>
                    </div>
                </section>

                {/* Cultural Aspects */}
                <section className="bg-muted/30 py-20">
                    <div className="container mx-auto px-4">
                        <div className="text-center mb-16">
                            <h2 className="text-3xl md:text-4xl font-bold mb-4">
                                {t('culture.aspects.title', 'Cultural Aspects')}
                            </h2>
                            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                                {t('culture.aspects.subtitle', 'Explore the diverse elements that make Sindhi culture unique')}
                            </p>
                        </div>

                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {culturalAspects.map((aspect, index) => (
                                <Card key={index} className="group hover:shadow-lg transition-all duration-300 overflow-hidden">
                                    {index === 5 && (
                                        <div className="aspect-video overflow-hidden">
                                            <img
                                                src="/images/sindh/culture/sufi-shrine.png"
                                                alt="Sufi Architecture"
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                            />
                                        </div>
                                    )}
                                    <CardHeader>
                                        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${aspect.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                                            <aspect.icon className="h-6 w-6 text-white" />
                                        </div>
                                        <CardTitle className="text-xl">{aspect.title}</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <p className="text-muted-foreground">{aspect.description}</p>
                                        <ul className="space-y-2">
                                            {aspect.details.map((detail, idx) => (
                                                <li key={idx} className="flex items-start text-sm">
                                                    <Sparkles className="h-4 w-4 me-2 mt-0.5 text-primary flex-shrink-0" />
                                                    <span>{detail}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Famous Personalities */}
                <section className="container mx-auto px-4 py-20">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl md:text-4xl font-bold mb-4">
                            {t('culture.personalities.title', 'Cultural Icons')}
                        </h2>
                        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                            {t('culture.personalities.subtitle', 'Great personalities who shaped Sindhi culture')}
                        </p>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto">
                        {famousPersonalities.map((person, index) => (
                            <Card key={index} className="hover:shadow-lg transition-all duration-300">
                                <CardHeader>
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <CardTitle className="text-xl mb-1">{person.name}</CardTitle>
                                            <Badge variant="secondary">{person.period}</Badge>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-2">
                                    <p className="font-semibold text-primary">{person.title}</p>
                                    <p className="text-muted-foreground leading-relaxed">
                                        {person.contribution}
                                    </p>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </section>

                {/* Cultural Traditions */}
                <section className="bg-gradient-to-br from-primary/10 via-background to-secondary/10 py-20">
                    <div className="container mx-auto px-4">
                        <div className="text-center mb-12">
                            <h2 className="text-3xl md:text-4xl font-bold mb-4">
                                {t('culture.traditions.title', 'Living Traditions')}
                            </h2>
                            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                                {t('culture.traditions.subtitle', 'Traditions that continue to thrive in modern Sindh')}
                            </p>
                        </div>

                        <div className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto">
                            {traditions.map((tradition, index) => (
                                <Card key={index} className="hover:shadow-lg transition-all duration-300">
                                    <CardHeader>
                                        <CardTitle className="text-xl">{tradition.title}</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <p className="text-muted-foreground leading-relaxed">
                                            {tradition.description}
                                        </p>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Cultural Symbols */}
                <section className="container mx-auto px-4 py-20">
                    <div className="max-w-4xl mx-auto">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-3xl">
                                    {t('culture.symbols.title', 'Cultural Symbols')}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="space-y-4">
                                    <div className="grid md:grid-cols-2 gap-6">
                                        <div>
                                            <h3 className="text-xl font-bold mb-3">{t('culture.symbols.ajrak.title', 'Ajrak')}</h3>
                                            <p className="text-lg leading-relaxed">
                                                {t('culture.symbols.ajrak.desc', 'The Ajrak is more than just fabric - it\'s a symbol of Sindhi identity, culture, and pride. This traditional block-printed shawl features geometric patterns in red and indigo colors, created through an intricate 16-stage dyeing process that has been perfected over centuries.')}
                                            </p>
                                        </div>
                                        <div className="rounded-lg overflow-hidden">
                                            <img
                                                src="/images/sindh/culture/ajrak-pattern.png"
                                                alt="Sindhi Ajrak Pattern"
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-4">
                                    <div className="grid md:grid-cols-2 gap-6">
                                        <div className="md:order-2">
                                            <h3 className="text-xl font-bold mb-3">{t('culture.symbols.topi.title', 'Sindhi Topi')}</h3>
                                            <p className="text-lg leading-relaxed">
                                                {t('culture.symbols.topi.desc', 'The Sindhi Topi (cap) is an embroidered cap worn as a symbol of Sindhi culture. Made with intricate mirror work and colorful embroidery, it represents the artistic heritage of Sindh and is worn with pride during cultural celebrations.')}
                                            </p>
                                        </div>
                                        <div className="rounded-lg overflow-hidden md:order-1">
                                            <img
                                                src="/images/sindh/culture/sindhi-topi.png"
                                                alt="Sindhi Topi"
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </section>
            </PublicLayout>
        </FontProvider>
    );
}
