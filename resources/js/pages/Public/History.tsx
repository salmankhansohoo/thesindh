import { Head, Link, usePage } from '@inertiajs/react';
import PublicLayout from '@/layouts/PublicLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Typography } from '@/components/Frontend/Typography';
import FontProvider from '@/components/Frontend/FontProvider';
import { getTranslation } from '@/utils/translation';
import { type SharedData } from '@/types';
import { Calendar, Clock, MapPin, Users, Landmark, Book, Crown, Sword, Star, Scroll as ScrollIcon, Compass, Award } from 'lucide-react';
import AnimatedSection, { FadeIn } from '@/components/Frontend/AnimatedSection';
import { motion } from 'framer-motion';
import PublicContentList, { type ListItemBase, type Paginated } from '@/components/Public/PublicContentList';
import { cn } from '@/lib/utils';
import HistoryListItem from '@/components/Public/items/HistoryListItem';

type ListingItem = ListItemBase;

interface HistoryProps {
    historyItems?: Paginated<ListingItem>;
    filters?: {
        search?: string;
        from?: string;
        to?: string;
        category?: string;
        tag?: string;
        cols?: string | number;
    };
}

export default function History({ historyItems, filters }: HistoryProps) {
    const { translations } = usePage<SharedData>().props;

    const timeline = [
        {
            period: getTranslation(translations?.frontend, 'history.timeline.indus.period', '3300-1300 BCE'),
            title: getTranslation(translations?.frontend, 'history.timeline.indus.title', 'Indus Valley Civilization'),
            description: getTranslation(translations?.frontend, 'history.timeline.indus.desc', 'One of the world\'s oldest urban civilizations flourished in Sindh. Mohenjo-daro was a major city with advanced urban planning, drainage systems, and architecture.'),
            icon: Landmark,
            color: 'from-amber-500 to-orange-500'
        },
        {
            period: getTranslation(translations?.frontend, 'history.timeline.vedic.period', '1500-500 BCE'),
            title: getTranslation(translations?.frontend, 'history.timeline.vedic.title', 'Vedic Period'),
            description: getTranslation(translations?.frontend, 'history.timeline.vedic.desc', 'The region witnessed the composition of ancient Vedic texts and the development of early Hindu culture along the Sindhu (Indus) River.'),
            icon: Book,
            color: 'from-blue-500 to-cyan-500'
        },
        {
            period: getTranslation(translations?.frontend, 'history.timeline.achaemenid.period', '6th Century BCE'),
            title: getTranslation(translations?.frontend, 'history.timeline.achaemenid.title', 'Achaemenid Empire'),
            description: getTranslation(translations?.frontend, 'history.timeline.achaemenid.desc', 'Sindh became part of the Persian Achaemenid Empire under Darius I, connecting it to a vast ancient civilization.'),
            icon: Crown,
            color: 'from-purple-500 to-pink-500'
        },
        {
            period: getTranslation(translations?.frontend, 'history.timeline.alexander.period', '326 BCE'),
            title: getTranslation(translations?.frontend, 'history.timeline.alexander.title', 'Alexander\'s Invasion'),
            description: getTranslation(translations?.frontend, 'history.timeline.alexander.desc', 'Alexander the Great invaded the region, fighting the famous Battle of the Hydaspes before retreating through Sindh.'),
            icon: Sword,
            color: 'from-red-500 to-rose-500'
        },
        {
            period: getTranslation(translations?.frontend, 'history.timeline.umayyad.period', '711 CE'),
            title: getTranslation(translations?.frontend, 'history.timeline.umayyad.title', 'Arab Conquest'),
            description: getTranslation(translations?.frontend, 'history.timeline.umayyad.desc', 'Muhammad bin Qasim conquered Sindh, bringing Islam to the region and establishing Arab rule. This marked a significant turning point in Sindh\'s history.'),
            icon: Star,
            color: 'from-green-500 to-emerald-500'
        },
        {
            period: getTranslation(translations?.frontend, 'history.timeline.samma.period', '14th-16th Century'),
            title: getTranslation(translations?.frontend, 'history.timeline.samma.title', 'Samma Dynasty'),
            description: getTranslation(translations?.frontend, 'history.timeline.samma.desc', 'The Samma Dynasty ruled Sindh with their capital at Thatta, promoting Sindhi culture, literature, and architecture.'),
            icon: Crown,
            color: 'from-indigo-500 to-blue-500'
        },
        {
            period: getTranslation(translations?.frontend, 'history.timeline.mughal.period', '16th-18th Century'),
            title: getTranslation(translations?.frontend, 'history.timeline.mughal.title', 'Mughal Era'),
            description: getTranslation(translations?.frontend, 'history.timeline.mughal.desc', 'Sindh became part of the Mughal Empire, experiencing cultural flourishing and economic prosperity under Mughal rule.'),
            icon: Landmark,
            color: 'from-yellow-500 to-amber-500'
        },
        {
            period: getTranslation(translations?.frontend, 'history.timeline.british.period', '1843-1947'),
            title: getTranslation(translations?.frontend, 'history.timeline.british.title', 'British Colonial Period'),
            description: getTranslation(translations?.frontend, 'history.timeline.british.desc', 'After the Battle of Miani, Sindh came under British rule. This period saw modernization but also resistance movements.'),
            icon: Users,
            color: 'from-slate-500 to-gray-500'
        },
        {
            period: getTranslation(translations?.frontend, 'history.timeline.pakistan.period', '1947-Present'),
            title: getTranslation(translations?.frontend, 'history.timeline.pakistan.title', 'Part of Pakistan'),
            description: getTranslation(translations?.frontend, 'history.timeline.pakistan.desc', 'After partition, Sindh became a province of Pakistan. Karachi served as Pakistan\'s first capital, and Sindh continues to be economically vital.'),
            icon: MapPin,
            color: 'from-emerald-500 to-teal-500'
        }
    ];

    const historicalSites = [
        {
            name: getTranslation(translations?.frontend, 'history.sites.mohenjo.name', 'Mohenjo-daro'),
            description: getTranslation(translations?.frontend, 'history.sites.mohenjo.desc', 'UNESCO World Heritage Site, one of the largest settlements of the ancient Indus Valley Civilization'),
            period: getTranslation(translations?.frontend, 'history.sites.mohenjo.period', '2500 BCE'),
            location: getTranslation(translations?.frontend, 'history.sites.mohenjo.location', 'Larkana District')
        },
        {
            name: getTranslation(translations?.frontend, 'history.sites.makli.name', 'Makli Necropolis'),
            description: getTranslation(translations?.frontend, 'history.sites.makli.desc', 'One of the largest funerary sites in the world, UNESCO World Heritage Site'),
            period: getTranslation(translations?.frontend, 'history.sites.makli.period', '14th-18th Century'),
            location: getTranslation(translations?.frontend, 'history.sites.makli.location', 'Thatta')
        },
        {
            name: getTranslation(translations?.frontend, 'history.sites.ranikot.name', 'Ranikot Fort'),
            description: getTranslation(translations?.frontend, 'history.sites.ranikot.desc', 'The largest fort in the world, known as the "Great Wall of Sindh"'),
            period: getTranslation(translations?.frontend, 'history.sites.ranikot.period', '17th Century'),
            location: getTranslation(translations?.frontend, 'history.sites.ranikot.location', 'Jamshoro District')
        },
        {
            name: getTranslation(translations?.frontend, 'history.sites.chaukhandi.name', 'Chaukhandi Tombs'),
            description: getTranslation(translations?.frontend, 'history.sites.chaukhandi.desc', 'Remarkable sandstone tombs with intricate geometric patterns'),
            period: getTranslation(translations?.frontend, 'history.sites.chaukhandi.period', '15th-18th Century'),
            location: getTranslation(translations?.frontend, 'history.sites.chaukhandi.location', 'Karachi')
        }
    ];

    return (
        <FontProvider>
            <PublicLayout>
                <Head title={getTranslation(translations?.frontend, 'history.title', 'History of Sindh')} />

                <section
                    className="relative overflow-hidden min-h-dvh flex items-center bg-fixed bg-cover bg-center"
                    style={{ backgroundImage: "url('/images/sindh/history/mohenjo-daro.png')" }}
                >
                    <div className="absolute inset-0 z-10 bg-jewel-gradient opacity-40 mix-blend-overlay"></div>
                    <div className="absolute inset-0 z-10 bg-gradient-to-b from-[#000020]/90 via-[#000020]/40 to-[#000020]/80"></div>
                    <div className="absolute inset-0 z-10 bg-[radial-gradient(circle_at_center,_transparent_0%,_#000020_100%)] opacity-60"></div>

                    <div className="container mx-auto px-4 relative z-20">
                        <div className="max-w-5xl mx-auto text-center space-y-8 pt-20">
                            <motion.div 
                                className="mb-8"
                                initial={{ opacity: 0, y: -20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.8 }}
                            >
                                <Badge className="bg-[#DAA520] text-[#000080] border-0 font-black px-8 py-3 rounded-lg shadow-2xl uppercase tracking-[0.3em] text-[10px]">
                                    <Clock className="h-4 w-4 me-2 inline" />
                                    <Typography variant="span" className="text-inherit font-inherit">
                                        {getTranslation(translations?.frontend, 'history.hero.badge', '5,000 Year Legacy')}
                                    </Typography>
                                </Badge>
                            </motion.div>

                            <motion.div className="max-w-4xl mx-auto text-center space-y-8">
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ delay: 0.2, duration: 1 }}
                                >
                                    <Typography variant="h1" className="text-white drop-shadow-2xl">
                                        {getTranslation(translations?.frontend, 'history.hero.title', 'History of Sindh')}
                                    </Typography>
                                </motion.div>
                                <Typography 
                                    variant="p"
                                    className="text-[#F5F5DC]/90 max-w-2xl mx-auto italic text-lg md:text-xl leading-relaxed"
                                >
                                    {getTranslation(translations?.frontend, 'history.hero.subtitle', 'A sacred odyssey through the dawn of urban grace and the resilience of a thousand empires.')}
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
                                {getTranslation(translations?.frontend, 'history.hero.scroll_text', 'Scroll to Explore')}
                            </Typography>
                            <div className="w-8 h-14 border-2 border-[#DAA520]/40 rounded-full flex justify-center p-2 bg-black/20 backdrop-blur-md">
                                <motion.div className="w-1.5 h-3 bg-[#DAA520] rounded-full" />
                            </div>
                        </motion.div>
                    </div>
                </section>

                {/* Introduction */}
                <AnimatedSection className="container mx-auto px-4 py-24 relative z-20 -mt-20">
                    <div className="max-w-5xl mx-auto">
                        <Card className="border-0 shadow-2xl glass-premium rounded-[3rem] overflow-hidden relative">
                            <div className="absolute top-0 left-0 w-full h-2 bg-jewel-gradient"></div>
                            <CardContent className="p-10 md:p-20 space-y-8 relative z-10 text-center">
                                <Landmark className="h-16 w-16 text-[#DAA520] mx-auto mb-4 opacity-40" />
                                <motion.div className="max-w-6xl mx-auto text-center space-y-12">
                                    <div className="space-y-6">
                                        <Typography variant="h2" className="text-[#000080]">
                                            {getTranslation(translations?.frontend, 'history.intro.title', '5,000 Years of Grace')}
                                        </Typography>
                                        <Typography variant="h3" className="text-[#880808] italic font-medium leading-relaxed">
                                            {getTranslation(translations?.frontend, 'history.intro.p1', 'Sindh is one of the cradles of human civilization, home to the ancient Indus Valley Civilization that flourished over 5,000 years ago.')}
                                        </Typography>
                                        <Typography variant="p" className="text-[#000080]/70 max-w-4xl mx-auto italic">
                                            {getTranslation(translations?.frontend, 'history.intro.p2', 'From the sophisticated urban planning of Mohenjo-daro to the Islamic architecture of Thatta, from Persian influences to Mughal grandeur, Sindh\'s history is a testament to human achievement.')}
                                        </Typography>
                                    </div>
                                </motion.div>
                            </CardContent>
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[url('/images/sindh/culture/ajrak-pattern.png')] opacity-[0.03] pointer-events-none"></div>
                        </Card>
                    </div>
                </AnimatedSection>

                <section className="bg-[#F5F5DC] py-32 relative overflow-hidden">
                    <div className="container mx-auto px-4 relative z-10">
                        <AnimatedSection className="text-center mb-24 space-y-4">
                            <Badge variant="outline" className="border-[#000080]/30 text-[#000080] bg-[#000080]/5 tracking-[0.3em] font-black py-2 px-6 rounded-lg uppercase text-xs mb-8">
                                <ScrollIcon className="h-4 w-4 me-2 inline" />
                                <Typography variant="span" className="text-inherit font-inherit">
                                    {getTranslation(translations?.frontend, 'history.timeline.badge', 'Odyssey of Time')}
                                </Typography>
                            </Badge>
                            <Typography variant="h2" className="text-[#000080]">
                                {getTranslation(translations?.frontend, 'history.timeline.title', 'Historical Timeline')}
                            </Typography>
                            <Typography variant="p" className="text-xl text-[#000080]/60 max-w-4xl mx-auto leading-relaxed font-normal italic">
                                {getTranslation(translations?.frontend, 'history.timeline.subtitle', 'A chronological journey through the souls of a thousand eras.')}
                            </Typography>
                        </AnimatedSection>

                        <div className="max-w-5xl mx-auto space-y-20">
                            {timeline.map((event, index) => (
                                <FadeIn key={index} direction={index % 2 === 0 ? 'left' : 'right'} className="flex flex-col md:flex-row gap-12 relative group">
                                    <div className="md:w-64 shrink-0 flex flex-col items-center md:items-end md:pe-12 text-center md:text-end space-y-4 z-10">
                                        <div className="w-24 h-24 rounded-lg bg-jewel-gradient flex items-center justify-center text-white shadow-2xl group-hover:scale-110 group-hover:rotate-6 transition-all duration-700 ring-4 ring-white/50">
                                            <event.icon className="h-10 w-10" />
                                        </div>
                                        <div className="space-y-1">
                                            <Typography variant="p" className="text-[#DAA520] font-black">{event.period}</Typography>
                                            <Typography variant="h5" className="text-[#000080]/40 font-black text-xs uppercase tracking-[0.2em]">
                                                {getTranslation(translations?.frontend, 'history.timeline.era_label', 'Era Segment')}
                                            </Typography>
                                        </div>
                                    </div>

                                    <div className="flex-1">
                                        <Card className="border-0 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.1)] hover:shadow-[0_60px_100px_-20px_rgba(218,165,32,0.2)] transition-all duration-700 bg-white/95 backdrop-blur-md rounded-[2.5rem] overflow-hidden group-hover:-translate-y-2 relative">
                                            <div className="absolute top-0 left-0 w-2 h-full bg-jewel-gradient"></div>
                                            <CardContent className="p-6 space-y-6">
                                                <Typography variant="h3" className="text-4xl font-black text-[#000080] tracking-tight">{event.title}</Typography>
                                                <Typography variant="p" className="text-[#000080]/70 leading-relaxed">
                                                    {event.description}
                                                </Typography>
                                                {index === 0 && (
                                                    <div className="mt-8 rounded-3xl overflow-hidden shadow-2xl border-4 border-white/50">
                                                        <img
                                                            src="/images/sindh/history/indus-valley.png"
                                                            alt="Indus Valley Civilization"
                                                            className="w-full h-72 object-cover group-hover:scale-110 transition-transform duration-1000 saturate-[1.2]"
                                                        />
                                                    </div>
                                                )}
                                            </CardContent>
                                        </Card>
                                    </div>
                                </FadeIn>
                            ))}
                        </div>
                    </div>
                </section>

                {/* CMS History Items */}
                <section className="bg-gradient-to-br from-[#880808]/5 via-white to-[#000080]/5 py-24 relative overflow-hidden">
                    <div className="container mx-auto px-4 relative z-10">
                        <AnimatedSection className="text-center mb-16 space-y-4">
                            <Badge variant="outline" className="border-[#000080]/30 text-[#000080] bg-[#000080]/5 tracking-[0.25em] font-black py-2 px-6 rounded-lg uppercase text-xs">
                                <Book className="h-4 w-4 me-2 inline" />
                                <Typography variant="span" className="text-inherit font-inherit">
                                    {getTranslation(translations?.frontend, 'history.cms.badge', 'More from History')}
                                </Typography>
                            </Badge>
                            <Typography variant="h2" className="text-[#000080]">
                                {getTranslation(translations?.frontend, 'history.cms.title', 'Explore Historical Stories')}
                            </Typography>
                            <Typography variant="p" className="text-[#000080]/60 max-w-4xl mx-auto italic font-medium">
                                {getTranslation(translations?.frontend, 'history.cms.subtitle', 'Curated entries from the Sindh archive.')}
                            </Typography>
                        </AnimatedSection>

                        {historyItems ? (
                            <PublicContentList<ListingItem>
                                items={historyItems}
                                routeName="public.history"
                                search={filters?.search || ''}
                                from={filters?.from || ''}
                                to={filters?.to || ''}
                                showColumnsSelector
                                searchPlaceholder={getTranslation(translations?.frontend, 'history.cms.search', 'Search history…')}
                                labels={{
                                    apply: getTranslation(translations?.frontend, 'common.filters.apply', 'Apply'),
                                    all: getTranslation(translations?.frontend, 'common.filters.all', 'All'),
                                    previous: getTranslation(translations?.frontend, 'common.pagination.previous', 'Previous'),
                                    next: getTranslation(translations?.frontend, 'common.pagination.next', 'Next'),
                                    clearSearch: getTranslation(translations?.frontend, 'common.filters.clear_search', 'Clear search'),
                                    clearFilters: getTranslation(translations?.frontend, 'common.filters.clear_filters', 'Clear filters'),
                                    from: getTranslation(translations?.frontend, 'common.filters.from', 'From'),
                                    to: getTranslation(translations?.frontend, 'common.filters.to', 'To'),
                                    tagsLabel: getTranslation(translations?.frontend, 'common.filters.tags', 'Tags'),
                                    columnsLabel: getTranslation(translations?.frontend, 'common.filters.columns', 'Columns'),
                                }}
                                emptyTitle={getTranslation(translations?.frontend, 'history.cms.empty.title', 'No entries yet')}
                                emptyMessage={getTranslation(translations?.frontend, 'history.cms.empty.message', 'Please check back soon.')}
                                renderItem={(item, index, ctx) => (
                                    <FadeIn key={item.id} delay={index * 0.06}>
                                        <HistoryListItem item={item} columns={ctx.columns} />
                                    </FadeIn>
                                )}
                                className="max-w-7xl mx-auto"
                            />
                        ) : null}
                    </div>
                </section>

                <section className="container mx-auto px-4 py-32">
                    <AnimatedSection className="text-center mb-20 space-y-4">
                        <Badge variant="outline" className="border-[#880808]/30 text-[#880808] bg-[#880808]/5 tracking-[0.2em] font-bold py-2 px-6 rounded-lg uppercase text-xs">
                            <MapPin className="h-4 w-4 me-2 inline" />
                            <Typography variant="span" className="text-inherit font-inherit">
                                {getTranslation(translations?.frontend, 'history.sites.badge', 'Architecture of Ages')}
                            </Typography>
                        </Badge>
                        <Typography variant="h2" className="text-[#000080]">
                            {getTranslation(translations?.frontend, 'history.sites.title', 'Sacred Sites')}
                        </Typography>
                        <Typography variant="h3" className="text-2xl text-[#000080]/60 max-w-4xl mx-auto leading-relaxed font-medium italic">
                            {getTranslation(translations?.frontend, 'history.sites.subtitle', 'Echoes of Mohenjo-daro and the silent majesty of Ranikot.')}
                        </Typography>
                    </AnimatedSection>

                    <div className="grid md:grid-cols-2 gap-12 max-w-6xl mx-auto">
                        {historicalSites.map((site, index) => (
                            <FadeIn key={index} delay={index * 0.1}>
                                <Card className="group hover:-translate-y-3 hover:shadow-[0_50px_100px_-20px_rgba(0,0,128,0.2)] transition-all duration-700 border-0 glass-premium relative overflow-hidden rounded-[2.5rem] p-2">
                                    <div className="absolute top-0 left-0 w-full h-2 bg-jewel-gradient opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                                    <CardHeader className="pt-10 px-10 pb-6">
                                        <div className="flex justify-between items-center mb-4">
                                            <CardTitle className="text-3xl text-[#000080] group-hover:text-[#880808] transition-colors tracking-tight">{site.name}</CardTitle>
                                            <Badge className="bg-[#DAA520]/20 text-[#DAA520] border-0 font-black px-4 py-1 rounded-lg">{site.period}</Badge>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="px-10 pb-10 space-y-6">
                                        <Typography variant="p" className="text-[#000080]/70 leading-relaxed italic">
                                            "{site.description}"
                                        </Typography>
                                        <div className="flex items-center text-lg font-black text-[#880808] pt-4 border-t border-gray-100">
                                            <Compass className="h-6 w-6 me-3 animate-spin-slow" />
                                            <Typography variant="span" className="text-inherit font-inherit">
                                                {site.location}
                                            </Typography>
                                        </div>
                                    </CardContent>
                                    <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-[#DAA520]/10 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-1000 -z-0"></div>
                                </Card>
                            </FadeIn>
                        ))}
                    </div>
                </section>

                <section className="bg-jewel-gradient py-32 relative overflow-hidden">
                    <div className="absolute inset-0 opacity-20 pointer-events-none bg-fixed" style={{ backgroundImage: 'url("/images/sindh/culture/ajrak-pattern.png")', backgroundSize: 'cover' }}></div>
                    <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-[#DAA520] via-white to-[#DAA520]"></div>
                    <div className="container mx-auto px-4 relative z-10">
                        <div className="max-w-6xl mx-auto">
                            <Card className="border-0 bg-white/10 backdrop-blur-2xl overflow-hidden rounded-[3rem] text-white shadow-[0_60px_100px_-20px_rgba(0,0,0,0.5)] border border-white/20">
                                <CardHeader className="p-16 md:p-24 pb-10 text-center space-y-6">
                                    <Award className="h-20 w-20 text-[#DAA520] mx-auto mb-4 drop-shadow-2xl" />
                                    <CardTitle className="text-5xl md:text-8xl font-black text-white leading-tight tracking-tighter">
                                        {getTranslation(translations?.frontend, 'history.legacy.title', 'The Eternal Legacy')}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-16 md:p-24 pt-0 space-y-10 text-center">
                                    <Typography variant="h3" className="text-2xl md:text-3xl leading-relaxed text-white font-medium italic">
                                        {getTranslation(translations?.frontend, 'history.legacy.p1', 'Sindh\'s historical legacy is not just artifact and ruin; it is the living breath of tolerance and the unbroken rhythm of the Indus.')}
                                    </Typography>
                                    <div className="grid md:grid-cols-2 gap-12 pt-12 text-start">
                                        <div className="p-8 rounded-3xl bg-white/5 border border-white/10">
                                            <Typography variant="p" className="text-white/80 leading-relaxed">
                                                {getTranslation(translations?.frontend, 'history.legacy.p2', 'The region\'s tradition of religious tolerance has shaped its cultural identity into a sanctuary of pluralism.')}
                                            </Typography>
                                        </div>
                                        <div className="p-8 rounded-3xl bg-[#DAA520]/10 border border-[#DAA520]/20">
                                            <Typography variant="p" className="text-[#DAA520] leading-relaxed">
                                                {getTranslation(translations?.frontend, 'history.legacy.p3', 'Today, Sindh stands as a vibrant province where every stone whispers of a future rooted in five thousand years of grace.')}
                                            </Typography>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </section>
            </PublicLayout>
        </FontProvider>
    );
}
