import { Link, usePage } from '@inertiajs/react';
import PublicLayout from '@/layouts/PublicLayout';
import { type PageSeoProps } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Typography } from '@/components/Frontend/Typography';
import FontProvider from '@/components/Frontend/FontProvider';
import { getTranslation } from '@/utils/translation';
import { type SharedData } from '@/types';
import { Music, Palette, Utensils, Heart, Theater, Shirt, Home, Sparkles, Compass, Award } from 'lucide-react';
import AnimatedSection, { FadeIn } from '@/components/Frontend/AnimatedSection';
import { motion } from 'framer-motion';
import PublicContentList, { type ListItemBase, type Paginated } from '@/components/Public/PublicContentList';
import { cn } from '@/lib/utils';
import CultureListItem from '@/components/Public/items/CultureListItem';

type ListingItem = ListItemBase;

interface CultureProps {
    cultureItems?: Paginated<ListingItem>;
    filters?: {
        search?: string;
        from?: string;
        to?: string;
        category?: string;
        tag?: string;
        cols?: string | number;
    };
    seo?: PageSeoProps;
}

export default function Culture({ cultureItems, filters, seo }: CultureProps) {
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

    const livingTraditions = [
        {
            icon: Music,
            title: t('culture.traditions.sufi.title', 'Sufi Mysticism'),
            description: t('culture.traditions.sufi.desc', 'The heartbeat of Sindh. A spiritual journey of love and tolerance through the soulful rhythms of Sufi music and the shrines of immortal saints.')
        },
        {
            icon: Heart,
            title: t('culture.traditions.hospitality.title', 'Legendary Hospitality'),
            description: t('culture.traditions.hospitality.desc', '"Mehman Nawazi" is not just a gesture; it is a sacred duty. In Sindh, every guest is a blessing, welcomed with open hearts and the finest traditions.')
        },
        {
            icon: Sparkles,
            title: t('culture.traditions.language.title', 'Classical Literature'),
            description: t('culture.traditions.language.desc', 'A thousands-year-old language with a script as beautiful as its poetry. Home to some of the world\'s most profound mystical literature.')
        },
        {
            icon: Award,
            title: t('culture.traditions.unity.title', 'Eternal Harmony'),
            description: t('culture.traditions.unity.desc', 'A cradle of civilization where diverse faiths and ethnicities have coexisted for millennia, bound by the shared love for the Indus.')
        }
    ];

    return (
        <FontProvider>
            <PublicLayout seo={seo}>
                <section 
                    className="relative overflow-hidden min-h-dvh flex items-center bg-fixed bg-cover bg-center" 
                    style={{ backgroundImage: "url('/images/sindh/homepage/cultural-celebration.png')" }}
                >
                    <div className="absolute inset-0 z-10 bg-gradient-to-br from-[#880808] via-[#a80a0a] to-[#5a0505] opacity-40 mix-blend-overlay"></div>
                    <div className="absolute inset-0 z-10 bg-gradient-to-b from-[#300000]/90 via-transparent to-[#300000]/80 opacity-100"></div>
                    <div className="absolute inset-0 z-10 bg-[radial-gradient(circle_at_center,_transparent_0%,_#300000_100%)] opacity-60"></div>

                    <div className="container mx-auto px-4 relative z-20">
                        <div className="max-w-5xl mx-auto text-center space-y-8 pt-20">
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ type: "spring", stiffness: 100 }}
                            >
                                <Badge variant="outline" className="px-8 py-3 text-sm bg-[#DAA520] text-[#880808] border-transparent uppercase tracking-[0.3em] font-black rounded-lg shadow-2xl">
                                    <Heart className="h-4 w-4 me-3 inline" />
                                    <Typography variant="span" className="text-inherit font-inherit">{t('culture.hero.badge', 'Sacred Cradle of Spirit')}</Typography>
                                </Badge>
                            </motion.div>

                            <motion.div className="max-w-4xl mx-auto text-center space-y-8">
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ delay: 0.2, duration: 1 }}
                                >
                                    <Typography variant="h1" className="text-white drop-shadow-2xl">
                                        {getTranslation(translations?.frontend, 'culture.hero.title', 'The Heart of Sindh')}
                                    </Typography>
                                </motion.div>
                                <Typography 
                                    variant="p"
                                    className="text-[#F5F5DC]/90 max-w-2xl mx-auto italic text-lg md:text-xl leading-relaxed"
                                >
                                    {getTranslation(translations?.frontend, 'culture.hero.subtitle', 'A vibrant tapestry of music, art, and mysticism that defines the soul of the Indus.')}
                                </Typography>
                            </motion.div>
                        </div>
                    </div>
                    
                    <div className="absolute bottom-12 left-1/2 -translate-x-1/2 z-20">
                        <motion.div 
                            className="flex flex-col items-center gap-4"
                            animate={{ y: [0, 10, 0] }}
                            transition={{ repeat: Infinity, duration: 2 }}
                        >
                            <Typography variant="span" className="text-[#DAA520] text-xs font-black tracking-[0.4em] uppercase">
                                {t('culture.hero.scroll_text', 'Experience the Soul')}
                            </Typography>
                            <div className="w-8 h-14 border-2 border-[#DAA520]/40 rounded-full flex justify-center p-2 bg-black/20 backdrop-blur-md">
                                <motion.div className="w-1.5 h-3 bg-[#DAA520] rounded-full" />
                            </div>
                        </motion.div>
                    </div>
                </section>

                <AnimatedSection className="container mx-auto px-4 py-24 relative z-20 -mt-20">
                    <div className="max-w-5xl mx-auto">
                        <Card className="border-0 shadow-2xl glass-premium rounded-[3rem] overflow-hidden relative">
                            <div className="absolute top-0 left-0 w-full h-2 bg-jewel-gradient"></div>
                            <CardContent className="p-10 md:p-20 space-y-8 relative z-10 text-center">
                                <Sparkles className="h-16 w-16 text-[#DAA520] mx-auto mb-4 opacity-40 animate-pulse" />
                                <motion.div className="max-w-6xl mx-auto text-center space-y-12">
                                    <div className="space-y-6">
                                        <Typography variant="h2" className="text-[#000080]">
                                            {getTranslation(translations?.frontend, 'culture.intro.title', 'Cradle of Mystic Grace')}
                                        </Typography>
                                        <Typography variant="h3" className="text-[#880808] italic font-medium">
                                            {getTranslation(translations?.frontend, 'culture.intro.p1', 'From the intricate patterns of Ajrak to the soulful melodies of the Shah Jo Risalo, Sindhi culture is a celebration of human identity.')}
                                        </Typography>
                                        <Typography variant="p" className="text-[#000080]/70 max-w-4xl mx-auto italic">
                                            {getTranslation(translations?.frontend, 'culture.intro.p2', 'At its core, Sindh is about peace, coexistence, and a deep spiritual connection with the land and the divine.')}
                                        </Typography>
                                    </div>
                                </motion.div>
                            </CardContent>
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[url('/images/sindh/culture/ajrak-pattern.png')] opacity-[0.03] pointer-events-none"></div>
                        </Card>
                    </div>
                </AnimatedSection>

                {/* CMS Culture Items */}
                <section className="bg-gradient-to-br from-[#000080]/5 via-white to-[#DAA520]/5 py-24 relative overflow-hidden">
                    <div className="container mx-auto px-4 relative z-10">
                        <AnimatedSection className="text-center mb-16 space-y-4">
                            <Badge variant="outline" className="border-[#000080]/30 text-[#000080] bg-[#000080]/5 tracking-[0.25em] font-black py-2 px-6 rounded-lg uppercase text-xs">
                                <Palette className="h-4 w-4 me-2 inline" />
                                <Typography variant="span" className="text-inherit font-inherit">
                                    {t('culture.cms.badge', 'More from Culture')}
                                </Typography>
                            </Badge>
                            <Typography variant="h2" className="text-[#000080]">
                                {t('culture.cms.title', 'Explore Cultural Entries')}
                            </Typography>
                            <Typography variant="p" className="text-[#000080]/60 max-w-4xl mx-auto italic font-medium">
                                {t('culture.cms.subtitle', 'Stories, notes, and highlights from Sindh’s living tradition.')}
                            </Typography>
                        </AnimatedSection>

                        {cultureItems ? (
                            <PublicContentList<ListingItem>
                                items={cultureItems}
                                routeName="public.culture"
                                search={filters?.search || ''}
                                from={filters?.from || ''}
                                to={filters?.to || ''}
                                showColumnsSelector
                                searchPlaceholder={t('culture.cms.search', 'Search culture…')}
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
                                    columnsLabel: t('common.filters.columns', 'Columns'),
                                }}
                                emptyTitle={t('culture.cms.empty.title', 'No entries yet')}
                                emptyMessage={t('culture.cms.empty.message', 'Please check back soon.')}
                                renderItem={(item, index, ctx) => (
                                    <FadeIn key={item.id} delay={index * 0.06}>
                                        <CultureListItem item={item} columns={ctx.columns} />
                                    </FadeIn>
                                )}
                                className="max-w-7xl mx-auto"
                            />
                        ) : null}
                    </div>
                </section>

                {/* Cultural Aspects */}
                <section className="bg-gradient-to-br from-[#000080]/5 via-white to-[#DAA520]/5 py-24 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-96 h-96 bg-[#880808]/5 rounded-full blur-3xl -z-10 translate-x-1/2 -translate-y-1/2"></div>
                    <div className="absolute bottom-0 left-0 w-96 h-96 bg-[#000080]/5 rounded-full blur-3xl -z-10 -translate-x-1/2 translate-y-1/2"></div>
                    
                    <div className="container mx-auto px-4 relative z-10">
                        <AnimatedSection className="text-center mb-24 space-y-4">
                            <Badge variant="outline" className="border-[#000080]/30 text-[#000080] bg-[#000080]/5 tracking-[0.2em] font-bold py-2 px-6 rounded-lg uppercase text-xs">
                                <Sparkles className="h-4 w-4 me-2 inline" />
                                <Typography variant="span" className="text-inherit font-inherit">{t('culture.aspects.badge', 'Heritage & Arts')}</Typography>
                            </Badge>
                            <h2 className="text-4xl md:text-6xl font-black text-[#000080] tracking-tight">
                                {t('culture.aspects.title', 'Cultural Aspects')}
                            </h2>
                            <Typography variant="p" className="max-w-4xl mx-auto text-[#000080]/60 italic font-medium">
                                {t('culture.aspects.subtitle', 'Explore the diverse elements that make Sindhi culture unique')}
                            </Typography>
                        </AnimatedSection>

                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-10">
                            {culturalAspects.map((aspect, index) => (
                                <FadeIn key={index} delay={index * 0.1}>
                                <Card className="group hover:-translate-y-3 transition-all duration-700 border-0 glass-premium overflow-hidden rounded-[2.5rem] relative">
                                    <div className="absolute top-0 left-0 w-full h-1.5 bg-jewel-gradient transform origin-left opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                                    {index === 5 && (
                                        <div className="aspect-video overflow-hidden relative">
                                            <div className="absolute inset-0 bg-[#000080]/40 group-hover:bg-transparent transition-colors z-10"></div>
                                            <img
                                                src="/images/sindh/culture/sufi-shrine.png"
                                                alt="Sufi Architecture"
                                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000 grayscale group-hover:grayscale-0"
                                            />
                                        </div>
                                    )}
                                    <CardHeader className="pt-10 px-10">
                                        <div className={`w-16 h-16 rounded-lg bg-jewel-gradient flex items-center justify-center mb-8 shadow-2xl group-hover:scale-110 group-hover:rotate-6 transition-all duration-700 ring-4 ring-white/10`}>
                                            <aspect.icon className="h-8 w-8 text-white" />
                                        </div>
                                        <Typography variant="h3" className="text-3xl font-black text-[#000080] mb-4">{aspect.title}</Typography>
                                    </CardHeader>
                                    <CardContent className="px-10 pb-10 space-y-6">
                                        <Typography variant="h4" className="text-[#000080]/70 leading-relaxed font-medium italic mb-8">
                                            {aspect.description}
                                        </Typography>
                                        <ul className="space-y-4 pt-6 border-t border-gray-100">
                                            {aspect.details.map((detail, idx) => (
                                                <li key={idx} className="flex items-start text-lg font-bold text-gray-700 group-hover:text-gray-900 transition-colors">
                                                    <Sparkles className="h-5 w-5 me-4 mt-1 text-[#DAA520] flex-shrink-0 opacity-40 group-hover:opacity-100 group-hover:animate-pulse" />
                                                    <Typography variant="span" className="leading-relaxed">{detail}</Typography>
                                                </li>
                                            ))}
                                        </ul>
                                    </CardContent>
                                    <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-[#DAA520]/5 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-1000 -z-0"></div>
                                </Card>
                                </FadeIn>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="container mx-auto px-4 py-32">
                    <AnimatedSection className="text-center mb-24 space-y-4">
                        <Badge variant="outline" className="border-[#000080]/30 text-[#000080] bg-[#000080]/5 tracking-[0.2em] font-bold py-2 px-6 rounded-lg uppercase text-xs">
                            <Sparkles className="h-4 w-4 me-2 inline" />
                            <Typography variant="span" className="text-inherit font-inherit">{t('culture.personalities.badge', 'Legends of the Indus')}</Typography>
                        </Badge>
                        <h2 className="text-5xl md:text-8xl font-black text-[#000080] leading-tight tracking-tighter">
                            {t('culture.personalities.title', 'Cultural Icons')}
                        </h2>
                        <h3 className="text-2xl text-[#000080]/60 max-w-4xl mx-auto leading-relaxed font-medium capitalize italic">
                            {t('culture.personalities.subtitle', 'Great souls whose whispers continue to echo through the landscape of Sindh.')}
                        </h3>
                    </AnimatedSection>

                    <div className="grid md:grid-cols-2 gap-12 max-w-6xl mx-auto">
                        {famousPersonalities.map((person, index) => (
                            <FadeIn key={index} direction={index % 2 === 0 ? 'left' : 'right'} delay={index * 0.1}>
                            <Card className="group hover:-translate-y-2 hover:shadow-[0_50px_100px_-20px_rgba(136,8,8,0.2)] transition-all duration-700 border-0 bg-white shadow-2xl rounded-[3rem] overflow-hidden relative p-2">
                                <div className="absolute top-0 left-0 w-2 h-full bg-jewel-gradient"></div>
                                <CardHeader className="pb-4 px-12 pt-12">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <CardTitle className="text-4xl font-serif text-[#000080] mb-4 group-hover:text-[#880808] transition-colors tracking-tight">{person.name}</CardTitle>
                                            <Badge className="bg-[#DAA520] text-[#000080] hover:bg-[#DAA520] border-0 font-black px-6 py-1.5 rounded-lg text-base shadow-xl">{person.period}</Badge>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="px-12 pb-12 space-y-6">
                                    <p className="font-black text-[#DAA520] text-xl uppercase tracking-widest">{person.title}</p>
                                    <h4 className="text-[#000080]/70 leading-relaxed text-xl italic">
                                        "{person.contribution}"
                                    </h4>
                                </CardContent>
                            </Card>
                            </FadeIn>
                        ))}
                    </div>
                </section>

                {/* Cultural Traditions */}
                <section className="bg-jewel-gradient py-32 relative overflow-hidden">
                    <div className="absolute inset-0 opacity-20 pointer-events-none bg-fixed" style={{ backgroundImage: 'url("/images/sindh/culture/ajrak-pattern.png")', backgroundSize: 'cover' }}></div>
                    <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-white/20 via-white to-white/20"></div>
                    
                    <div className="container mx-auto px-4 relative z-10">
                        <AnimatedSection className="text-center mb-24 space-y-4">
                            <Badge variant="outline" className="border-white/30 text-white bg-white/10 tracking-[0.2em] font-bold py-2 px-6 rounded-lg uppercase text-xs">
                                <Theater className="h-4 w-4 me-2 inline" />
                                {t('culture.traditions.badge', 'Continuum of Spirit')}
                            </Badge>
                            <h2 className="text-5xl md:text-8xl font-black font-serif text-white leading-tight tracking-tighter">
                                {t('culture.traditions.title', 'Living Traditions')}
                            </h2>
                            <h3 className="text-2xl text-white/70 max-w-4xl mx-auto leading-relaxed font-medium italic">
                                {t('culture.traditions.subtitle', 'Ancient echoes that breathe in the hearts of today\'s Sindh.')}
                            </h3>
                        </AnimatedSection>
                        
                        <div className="grid md:grid-cols-2 gap-12 max-w-6xl mx-auto">
                            {livingTraditions.map((tradition, index) => (
                                <FadeIn key={index} direction={index % 2 === 0 ? 'left' : 'right'} delay={index * 0.1}>
                                <Card className="group hover:-translate-y-2 transition-all duration-500 border border-white/15 bg-white/5 backdrop-blur-md overflow-hidden rounded-[3rem] relative shadow-[0_20px_45px_-20px_rgba(0,0,0,0.35)]">
                                    <div className="absolute top-0 left-0 w-full h-2 bg-[#DAA520] opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                                    <CardHeader className="p-12 pb-6">
                                        <div className="flex items-center gap-6 mb-4">
                                            <div className="w-16 h-16 rounded-lg bg-white/10 flex items-center justify-center text-[#F8EAD0] shadow-xl group-hover:scale-105 transition-transform duration-500">
                                                <tradition.icon className="h-8 w-8" />
                                            </div>
                                            <CardTitle className="text-3xl font-serif text-[#F8EAD0] group-hover:text-[#F8EAD0] transition-colors tracking-tight">{tradition.title}</CardTitle>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="px-12 pb-12">
                                        <h4 className="text-[#F8EAD0]/90 leading-relaxed">
                                            "{tradition.description}"
                                        </h4>
                                    </CardContent>
                                    <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-[#DAA520]/10 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-1000"></div>
                                </Card>
                                </FadeIn>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Cultural Symbols */}
                <section className="container mx-auto px-4 py-24">
                    <div className="max-w-5xl mx-auto">
                        <Card className="border-0 shadow-[0_20px_60px_-15px_rgba(0,0,128,0.1)] bg-white rounded-3xl overflow-hidden relative">
                            <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-[#880808] to-[#000080]"></div>
                            <CardHeader className="p-8 md:p-12 pb-6 border-b border-gray-100">
                                <CardTitle className="text-4xl md:text-5xl font-black font-serif text-[#000080]">
                                    {t('culture.symbols.title', 'Cultural Symbols')}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-8 md:p-12 space-y-16 relative z-10">
                                <div className="space-y-4 group">
                                    <div className="grid md:grid-cols-2 gap-10 items-center">
                                        <div>
                                            <h3 className="text-3xl font-black font-serif mb-6 text-[#880808] group-hover:text-[#DAA520] transition-colors">{t('culture.symbols.ajrak.title', 'Ajrak')}</h3>
                                            <h4 className="text-lg leading-relaxed text-[#000080]/70">
                                                {t('culture.symbols.ajrak.desc', 'The Ajrak is more than just fabric - it\'s a symbol of Sindhi identity, culture, and pride. This traditional block-printed shawl features geometric patterns in red and indigo colors, created through an intricate 16-stage dyeing process that has been perfected over centuries.')}
                                            </h4>
                                        </div>
                                        <div className="rounded-2xl overflow-hidden shadow-2xl relative">
                                            <div className="absolute inset-0 bg-[#000080]/20 group-hover:bg-transparent transition-colors z-10"></div>
                                            <img
                                                src="/images/sindh/culture/ajrak-pattern.png"
                                                alt="Sindhi Ajrak Pattern"
                                                className="w-full h-64 md:h-80 object-cover group-hover:scale-110 transition-transform duration-700"
                                            />
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-4 group">
                                    <div className="grid md:grid-cols-2 gap-10 items-center">
                                        <div className="md:order-2">
                                            <h3 className="text-3xl font-black font-serif mb-6 text-[#000080] group-hover:text-[#DAA520] transition-colors">{t('culture.symbols.topi.title', 'Sindhi Topi')}</h3>
                                            <h4 className="text-lg leading-relaxed text-[#000080]/70">
                                                {t('culture.symbols.topi.desc', 'The Sindhi Topi (cap) is an embroidered cap worn as a symbol of Sindhi culture. Made with intricate mirror work and colorful embroidery, it represents the artistic heritage of Sindh and is worn with pride during cultural celebrations.')}
                                            </h4>
                                        </div>
                                        <div className="rounded-2xl overflow-hidden shadow-2xl md:order-1 relative">
                                            <div className="absolute inset-0 bg-[#880808]/10 group-hover:bg-transparent transition-colors z-10"></div>
                                            <img
                                                src="/images/sindh/culture/sindhi-topi.png"
                                                alt="Sindhi Topi"
                                                className="w-full h-64 md:h-80 object-cover group-hover:scale-110 transition-transform duration-700"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                            <div className="absolute bottom-0 right-0 w-96 h-96 bg-[#000080]/5 rounded-full blur-3xl -z-0 translate-x-1/2 translate-y-1/2"></div>
                        </Card>
                    </div>
                </section>
            </PublicLayout>
        </FontProvider>
    );
}
