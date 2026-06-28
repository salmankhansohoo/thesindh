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
import {
    MapPin,
    Mountain,
    Waves,
    Sun,
    CloudRain,
    Trees,
    Building2,
    Droplets,
    Wind,
    Thermometer,
    Compass,
    Landmark,
    Award,
    Globe,
} from 'lucide-react';
import AnimatedSection, { FadeIn } from '@/components/Frontend/AnimatedSection';
import { motion } from 'framer-motion';
import PublicContentList, { type ListItemBase, type Paginated } from '@/components/Public/PublicContentList';
import { cn } from '@/lib/utils';
import GeographyListItem from '@/components/Public/items/GeographyListItem';

type ListingItem = ListItemBase;

interface GeographyProps {
    geographyItems?: Paginated<ListingItem>;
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

export default function Geography({ geographyItems, filters, seo }: GeographyProps) {
    const { translations } = usePage<SharedData>().props;
    const t = (key: string, fallback?: string) => getTranslation(translations?.frontend, key, fallback);

    const geographicFeatures = [
        {
            icon: Droplets,
            title: t('geography.features.indus.title', 'Indus River'),
            description: t('geography.features.indus.desc', 'The lifeline of Sindh, one of the longest rivers in Asia, flowing through the entire province'),
            details: [
                t('geography.features.indus.details.1', 'Length: ~3,180 km (total)'),
                t('geography.features.indus.details.2', 'Supports agriculture and economy'),
                t('geography.features.indus.details.3', 'Rich delta ecosystem'),
                t('geography.features.indus.details.4', 'Historical significance in civilization')
            ],
            color: 'from-blue-500 to-cyan-500'
        },
        {
            icon: Mountain,
            title: t('geography.features.thar.title', 'Thar Desert'),
            description: t('geography.features.thar.desc', 'The Great Indian Desert extends into eastern Sindh, creating unique landscapes'),
            details: [
                t('geography.features.thar.details.1', 'Area: ~200,000 km² (total)'),
                t('geography.features.thar.details.2', 'Unique desert ecosystem'),
                t('geography.features.thar.details.3', 'Traditional desert communities'),
                t('geography.features.thar.details.4', 'Rich in minerals and resources')
            ],
            color: 'from-yellow-500 to-orange-500'
        },
        {
            icon: Waves,
            title: t('geography.features.coast.title', 'Arabian Sea Coast'),
            description: t('geography.features.coast.desc', 'Sindh has a long coastline along the Arabian Sea, home to major ports and beaches'),
            details: [
                t('geography.features.coast.details.1', 'Coastline: ~270 km'),
                t('geography.features.coast.details.2', 'Major ports: Karachi, Port Qasim'),
                t('geography.features.coast.details.3', 'Mangrove forests'),
                t('geography.features.coast.details.4', 'Rich marine biodiversity')
            ],
            color: 'from-teal-500 to-blue-500'
        },
        {
            icon: Trees,
            title: t('geography.features.plains.title', 'Fertile Plains'),
            description: t('geography.features.plains.desc', 'Vast agricultural plains irrigated by the Indus River system'),
            details: [
                t('geography.features.plains.details.1', 'Major agricultural region'),
                t('geography.features.plains.details.2', 'Extensive canal network'),
                t('geography.features.plains.details.3', 'Cotton, wheat, rice cultivation'),
                t('geography.features.plains.details.4', 'Food basket of Pakistan')
            ],
            color: 'from-green-500 to-emerald-500'
        }
    ];

    const majorCities = [
        {
            name: t('geography.cities.karachi.name', 'Karachi'),
            title: t('geography.cities.karachi.title', 'Provincial Capital'),
            description: t('geography.cities.karachi.desc', 'Pakistan\'s largest city and economic hub, home to over 20 million people'),
            population: '20M+',
            features: [
                t('geography.cities.karachi.features.1', 'Major seaport and financial center'),
                t('geography.cities.karachi.features.2', 'Industrial and commercial hub'),
                t('geography.cities.karachi.features.3', 'Diverse multicultural population')
            ]
        },
        {
            name: t('geography.cities.hyderabad.name', 'Hyderabad'),
            title: t('geography.cities.hyderabad.title', 'Second Largest City'),
            description: t('geography.cities.hyderabad.desc', 'Historic city known for education, culture, and traditional crafts'),
            population: '2M+',
            features: [
                t('geography.cities.hyderabad.features.1', 'Educational institutions'),
                t('geography.cities.hyderabad.features.2', 'Handicrafts and bangles'),
                t('geography.cities.hyderabad.features.3', 'Historical landmarks')
            ]
        },
        {
            name: t('geography.cities.sukkur.name', 'Sukkur'),
            title: t('geography.cities.sukkur.title', 'Northern Hub'),
            description: t('geography.cities.sukkur.desc', 'Important trading center with the famous Sukkur Barrage'),
            population: '600K+',
            features: [
                t('geography.cities.sukkur.features.1', 'Sukkur Barrage (Lansdowne Bridge)'),
                t('geography.cities.sukkur.features.2', 'Trade and commerce center'),
                t('geography.cities.sukkur.features.3', 'Strategic location')
            ]
        },
        {
            name: t('geography.cities.larkana.name', 'Larkana'),
            title: t('geography.cities.larkana.title', 'Historical Significance'),
            description: t('geography.cities.larkana.desc', 'Gateway to Mohenjo-daro, ancient civilization site'),
            population: '500K+',
            features: [
                t('geography.cities.larkana.features.1', 'Near Mohenjo-daro ruins'),
                t('geography.cities.larkana.features.2', 'Agricultural center'),
                t('geography.cities.larkana.features.3', 'Cultural heritage')
            ]
        }
    ];

    const climate = {
        summer: {
            temp: '35-45°C',
            description: t('geography.climate.summer', 'Hot and dry summers, especially in interior regions. Coastal areas are moderated by sea breeze.')
        },
        winter: {
            temp: '10-25°C',
            description: t('geography.climate.winter', 'Mild winters with pleasant weather. Occasional cold waves in northern districts.')
        },
        monsoon: {
            temp: '30-40°C',
            description: t('geography.climate.monsoon', 'Monsoon season from July to September brings rainfall, crucial for agriculture.')
        }
    };

    const naturalResources = [
        {
            title: t('geography.resources.agriculture.title', 'Agriculture'),
            description: t('geography.resources.agriculture.desc', 'Cotton, rice, wheat, sugarcane, and various fruits and vegetables')
        },
        {
            title: t('geography.resources.minerals.title', 'Minerals'),
            description: t('geography.resources.minerals.desc', 'Coal reserves in Thar Desert, limestone, and other minerals')
        },
        {
            title: t('geography.resources.marine.title', 'Marine Resources'),
            description: t('geography.resources.marine.desc', 'Rich fishing grounds and marine biodiversity along the coast')
        },
        {
            title: t('geography.resources.energy.title', 'Energy Potential'),
            description: t('geography.resources.energy.desc', 'Wind and solar energy potential, especially in coastal and desert areas')
        }
    ];

    return (
        <FontProvider>
            <PublicLayout seo={seo}>
            <section 
                className="relative overflow-hidden min-h-dvh flex items-center bg-fixed bg-cover bg-center" 
                style={{ backgroundImage: "url('/images/sindh/culture/ajrak-pattern.png')" }}
            >
                <div className="absolute inset-0 z-10 bg-jewel-gradient opacity-40 mix-blend-overlay"></div>
                <div className="absolute inset-0 z-10 bg-gradient-to-b from-[#000020]/90 via-[#000020]/40 to-[#000020]/80"></div>
                <div className="absolute inset-0 z-10 bg-[radial-gradient(circle_at_center,_transparent_0%,_#000020_100%)] opacity-60"></div>
                
                <div className="container mx-auto px-4 relative z-20">
                    <div className="max-w-5xl mx-auto text-center space-y-8 pt-20">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ type: "spring", stiffness: 100 }}
                        >
                            <Badge variant="outline" className="px-8 py-3 text-sm bg-[#DAA520] text-[#000080] border-transparent uppercase tracking-[0.3em] font-black rounded-lg shadow-2xl">
                                <Globe className="h-4 w-4 me-3 inline" />
                                <Typography variant="span" className="text-inherit font-inherit">
                                    {t('geography.hero.badge', 'The Sacred Delta & Desert')}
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
                                    {getTranslation(translations?.frontend, 'geography.hero.title', 'The Mehran Valley')}
                                </Typography>
                            </motion.div>
                             <Typography 
                                variant="p"
                                className="text-[#F5F5DC]/90 max-w-2xl mx-auto italic font-medium text-lg md:text-xl leading-relaxed"
                            >
                                {getTranslation(translations?.frontend, 'geography.hero.subtitle', 'A diverse landscape defined by the majestic Indus, the Thar desert, and the Arabian sea.')}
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
                            {t('geography.hero.scroll_text', 'Scroll to Map')}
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
                        <CardContent className="p-10 md:p-20 space-y-12 relative z-10">
                            <div className="grid md:grid-cols-3 gap-12">
                                <div className="text-center p-8 bg-white/50 backdrop-blur-sm rounded-[2rem] border border-[#000080]/10 hover:-translate-y-2 transition-all duration-500 shadow-xl group">
                                    <Typography variant="h3" className="text-4xl font-black text-[#000080] mb-2">140,914<Typography variant="span" className="text-2xl ms-1 text-[#DAA520] font-black">km²</Typography></Typography>
                                    <Typography variant="h5" className="text-[#000080]/40 font-black uppercase tracking-widest text-xs">{t('geography.stats.area', 'Total Sovereign Area')}</Typography>
                                </div>
                                <div className="text-center p-8 bg-jewel-gradient rounded-[2.5rem] border border-white/20 hover:-translate-y-2 transition-all duration-500 shadow-2xl group text-white">
                                    <Typography variant="h3" className="text-4xl font-black mb-4 tracking-tighter drop-shadow-2xl">55.6M<Typography variant="span" className="text-2xl ms-1 font-black">+</Typography></Typography>
                                    <Typography variant="h5" className="text-white/60 font-black uppercase tracking-widest text-xs">{t('geography.stats.population', 'Living Souls')}</Typography>
                                </div>
                                <div className="text-center p-8 bg-white/50 backdrop-blur-sm rounded-[2rem] border border-[#000080]/10 hover:-translate-y-2 transition-all duration-500 shadow-xl group">
                                    <Typography variant="h3" className="text-4xl font-black text-[#000080] mb-2">29</Typography>
                                    <Typography variant="h5" className="text-[#000080]/40 font-black uppercase tracking-widest text-xs">{t('geography.stats.districts', 'Ancient Districts')}</Typography>
                                </div>
                            </div>
                            
                            <div className="space-y-8 text-center max-w-4xl mx-auto pt-8">
                                <Typography variant="h3" className="text-2xl md:text-3xl leading-relaxed text-[#000080] font-black italic">
                                    {t('geography.overview.p1', 'Sindh is located in the southeastern part of Pakistan, bordered by Punjab and Balochistan provinces, with India to the east and the Arabian Sea to the south.')}
                                </Typography>
                                <div className="h-px w-40 bg-gradient-to-r from-transparent via-[#DAA520] to-transparent mx-auto"></div>
                                <Typography variant="h4" className="text-xl leading-relaxed text-[#000080]/70 font-black italic">
                                    {t('geography.overview.p2', 'The province is characterized by diverse geography - from the Indus River that flows through its heart, to the arid Thar Desert in the east.')}
                                </Typography>
                            </div>
                        </CardContent>
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[url('/images/sindh/culture/ajrak-pattern.png')] opacity-[0.03] pointer-events-none"></div>
                    </Card>
                </div>
            </AnimatedSection>

            {/* CMS Geography Items */}
            <section className="bg-gradient-to-br from-[#000080]/5 via-white to-[#DAA520]/5 py-24 relative overflow-hidden">
                <div className="container mx-auto px-4 relative z-10">
                    <AnimatedSection className="text-center mb-16 space-y-4">
                        <Badge variant="outline" className="border-[#000080]/30 text-[#000080] bg-[#000080]/5 tracking-[0.25em] font-black py-2 px-6 rounded-lg uppercase text-xs">
                            <MapPin className="h-4 w-4 me-2 inline" />
                            <Typography variant="span" className="text-inherit font-inherit">
                                {t('geography.cms.badge', 'More from Geography')}
                            </Typography>
                        </Badge>
                        <Typography variant="h2" className="text-[#000080]">
                            {t('geography.cms.title', 'Explore Places & Notes')}
                        </Typography>
                        <Typography variant="p" className="text-[#000080]/60 max-w-4xl mx-auto italic font-medium">
                            {t('geography.cms.subtitle', 'Entries curated from the Sindh atlas.')}
                        </Typography>
                    </AnimatedSection>

                    {geographyItems ? (
                        <PublicContentList<ListingItem>
                            items={geographyItems}
                            routeName="public.geography"
                            search={filters?.search || ''}
                            from={filters?.from || ''}
                            to={filters?.to || ''}
                            showColumnsSelector
                            searchPlaceholder={t('geography.cms.search', 'Search geography…')}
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
                            emptyTitle={t('geography.cms.empty.title', 'No entries yet')}
                            emptyMessage={t('geography.cms.empty.message', 'Please check back soon.')}
                            renderItem={(item, index, ctx) => (
                                <FadeIn key={item.id} delay={index * 0.06}>
                                    <GeographyListItem item={item} columns={ctx.columns} />
                                </FadeIn>
                            )}
                            className="max-w-7xl mx-auto"
                        />
                    ) : null}
                </div>
            </section>

            {/* Geographic Features */}
            <section className="bg-gradient-to-br from-[#000080]/5 via-white to-[#DAA520]/5 py-24 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-96 h-96 bg-[#880808]/5 rounded-full blur-3xl -z-10 translate-x-1/2 -translate-y-1/2"></div>
                <div className="absolute bottom-0 left-0 w-96 h-96 bg-[#000080]/5 rounded-full blur-3xl -z-10 -translate-x-1/2 translate-y-1/2"></div>
                
                <div className="container mx-auto px-4 relative z-10">
                    <AnimatedSection className="text-center mb-24 space-y-4">
                        <Badge variant="outline" className="border-[#000080]/30 text-[#000080] bg-[#000080]/5 tracking-[0.3em] font-black py-2 px-6 rounded-lg uppercase text-xs">
                            <Mountain className="h-4 w-4 me-2 inline" />
                            <Typography variant="span" className="text-inherit font-inherit">
                                {t('geography.features.badge', 'Terra Firma')}
                            </Typography>
                        </Badge>
                        <Typography variant="h2" className="text-[#000080]">
                            {t('geography.features.title', 'Geographic Features')}
                        </Typography>
                        <Typography variant="h3" className="text-2xl text-[#000080]/60 max-w-4xl mx-auto leading-relaxed font-medium capitalize italic">
                            {t('geography.features.subtitle', 'Natural landmarks that define Sindh\'s landscape')}
                        </Typography>
                    </AnimatedSection>
                    <div className="grid md:grid-cols-2 gap-12 max-w-6xl mx-auto">
                        {geographicFeatures.map((feature, index) => (
                            <FadeIn key={index} delay={index * 0.1}>
                            <Card className="group hover:-translate-y-3 hover:shadow-[0_50px_100px_-20px_rgba(0,0,128,0.2)] transition-all duration-700 border-0 glass-premium overflow-hidden rounded-[2.5rem] relative p-2">
                                <div className="absolute top-0 left-0 w-full h-2 bg-jewel-gradient opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                                <CardHeader className={`px-10 pt-10 pb-6 rounded-t-3xl border-b border-gray-100 group-hover:bg-[#000080]/5 transition-colors duration-700`}>
                                    <div className={`w-16 h-16 rounded-lg bg-jewel-gradient flex items-center justify-center mb-8 shadow-2xl group-hover:scale-110 group-hover:rotate-6 transition-all duration-700 ring-4 ring-white/10`}>
                                        <feature.icon className="h-8 w-8 text-white" />
                                    </div>
                                    <Typography variant="h3" className="text-3xl font-black text-[#000080] group-hover:text-[#880808] transition-colors tracking-tight">{feature.title}</Typography>
                                </CardHeader>
                                <CardContent className="px-10 pb-10 space-y-6">
                                    <Typography variant="h4" className="text-[#000080]/70 leading-relaxed">{feature.description}</Typography>
                                    <ul className="space-y-4 pt-6 border-t border-gray-100">
                                        {feature.details.map((detail, idx) => (
                                            <li key={idx} className="flex items-start text-lg font-bold text-gray-700 group-hover:text-gray-900 transition-colors">
                                                <Compass className="h-5 w-5 me-4 mt-1 text-[#DAA520] flex-shrink-0 opacity-40 group-hover:opacity-100 group-hover:animate-pulse" />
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

            {/* Climate */}
            <section className="bg-jewel-gradient py-24 relative overflow-hidden">
                <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'url("/images/sindh/culture/ajrak-pattern.png")', backgroundSize: 'cover' }}></div>
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#DAA520] to-transparent opacity-50"></div>
                <div className="container mx-auto px-4 relative z-10">
                    <AnimatedSection className="text-center mb-24 space-y-4">
                        <Badge variant="outline" className="border-white/30 text-white bg-white/5 tracking-[0.3em] font-black py-2 px-6 rounded-lg uppercase text-xs">
                            <Sun className="h-4 w-4 me-2 inline" />
                            <Typography variant="span" className="text-inherit font-inherit">
                                {t('geography.climate.badge', 'Atmospheric Soul')}
                            </Typography>
                        </Badge>
                        <Typography variant="h2" className="text-5xl md:text-8xl font-black text-white leading-tight tracking-tighter drop-shadow-2xl">
                            {t('geography.climate.title', 'Climate')}
                        </Typography>
                        <Typography variant="h3" className="text-2xl text-white/70 max-w-4xl mx-auto leading-relaxed font-medium italic">
                            {t('geography.climate.subtitle', 'Sindh experiences a hot desert climate with seasonal variations')}
                        </Typography>
                    </AnimatedSection>

                    <div className="grid md:grid-cols-3 gap-12 max-w-6xl mx-auto">
                        <FadeIn delay={0.1}>
                        <Card className="group hover:-translate-y-3 transition-all duration-700 border-0 glass-premium overflow-hidden rounded-[3rem] relative h-full">
                            <div className="absolute top-0 left-0 w-full h-2 bg-jewel-gradient opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                            <CardHeader className="px-12 pt-12 pb-6">
                                <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-[#880808] to-[#DAA520] flex items-center justify-center mb-8 shadow-2xl group-hover:rotate-180 transition-transform duration-1000">
                                    <Sun className="h-8 w-8 text-white" />
                                </div>
                                <CardTitle className="text-3xl text-[#DAA520] group-hover:text-white transition-colors tracking-tight">{t('geography.climate.summer_title', 'Summer')}</CardTitle>
                                <div className="mt-4 inline-block"><Badge className="bg-[#DAA520] text-[#000080] border-0 text-lg font-black px-6 py-1.5 rounded-lg shadow-xl">{climate.summer.temp}</Badge></div>
                            </CardHeader>
                            <CardContent className="px-12 pb-12">
                                <Typography variant="h4" className="text-white/80 leading-relaxed text-xl italic group-hover:text-white transition-colors">{climate.summer.description}</Typography>
                            </CardContent>
                            <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-[#DAA520]/10 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-1000"></div>
                        </Card>
                        </FadeIn>

                        <FadeIn delay={0.2}>
                        <Card className="group hover:-translate-y-3 transition-all duration-700 border-0 glass-premium overflow-hidden rounded-[3rem] relative h-full">
                            <div className="absolute top-0 left-0 w-full h-2 bg-jewel-gradient opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                            <CardHeader className="px-12 pt-12 pb-6">
                                <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-[#4A90E2] to-[#000080] flex items-center justify-center mb-8 shadow-2xl group-hover:scale-110 transition-transform duration-500">
                                    <Thermometer className="h-8 w-8 text-white" />
                                </div>
                                <CardTitle className="text-3xl text-[#DAA520] group-hover:text-white transition-colors tracking-tight">{t('geography.climate.winter_title', 'Winter')}</CardTitle>
                                <div className="mt-4 inline-block"><Badge className="bg-white/20 text-white backdrop-blur-md border-0 text-lg font-black px-6 py-1.5 rounded-lg shadow-xl">{climate.winter.temp}</Badge></div>
                            </CardHeader>
                            <CardContent className="px-12 pb-12">
                                <Typography variant="h4" className="text-white/80 leading-relaxed text-xl italic group-hover:text-white transition-colors">{climate.winter.description}</Typography>
                            </CardContent>
                            <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-white/5 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-1000"></div>
                        </Card>
                        </FadeIn>

                        <FadeIn delay={0.3}>
                        <Card className="group hover:-translate-y-3 transition-all duration-700 border-0 glass-premium overflow-hidden rounded-[3rem] relative h-full">
                            <div className="absolute top-0 left-0 w-full h-2 bg-jewel-gradient opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                            <CardHeader className="px-12 pt-12 pb-6">
                                <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-[#3b7a57] to-[#005a80] flex items-center justify-center mb-8 shadow-2xl group-hover:-translate-y-2 transition-transform duration-500">
                                    <CloudRain className="h-8 w-8 text-white" />
                                </div>
                                <CardTitle className="text-3xl text-[#DAA520] group-hover:text-white transition-colors tracking-tight">{t('geography.climate.monsoon_title', 'Monsoon')}</CardTitle>
                                <div className="mt-4 inline-block"><Badge className="bg-[#DAA520]/40 text-white border-0 text-lg font-black px-6 py-1.5 rounded-lg shadow-xl">{climate.monsoon.temp}</Badge></div>
                            </CardHeader>
                            <CardContent className="px-12 pb-12">
                                <Typography variant="h4" className="text-white/80 leading-relaxed text-xl italic group-hover:text-white transition-colors">{climate.monsoon.description}</Typography>
                            </CardContent>
                            <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-[#DAA520]/10 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-1000"></div>
                        </Card>
                        </FadeIn>
                    </div>
                </div>
                <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-[#DAA520] via-[#880808] to-[#DAA520]"></div>
            </section>

            {/* Major Cities */}
            <section className="bg-gradient-to-br from-[#880808]/5 via-white to-[#DAA520]/5 py-24 relative overflow-hidden">
                <div className="absolute top-1/2 left-0 w-96 h-96 bg-[#000080]/5 rounded-full blur-3xl -z-10 -translate-x-1/2 -translate-y-1/2"></div>
                <div className="absolute top-1/2 right-0 w-96 h-96 bg-[#880808]/5 rounded-full blur-3xl -z-10 translate-x-1/2 -translate-y-1/2"></div>
                
                <div className="container mx-auto px-4 relative z-10">
                    <AnimatedSection className="text-center mb-24 space-y-4">
                        <Badge variant="outline" className="border-[#000080]/30 text-[#000080] bg-[#000080]/5 tracking-[0.3em] font-black py-2 px-6 rounded-lg uppercase text-xs">
                            <Building2 className="h-4 w-4 me-2 inline" />
                            <Typography variant="span" className="text-inherit font-inherit">
                                {t('geography.cities.badge', 'Urban Centers')}
                            </Typography>
                        </Badge>
                        <Typography variant="h2" className="text-[#000080]">
                            {t('geography.cities.title', 'Major Cities')}
                        </Typography>
                        <Typography variant="h3" className="text-2xl text-[#000080]/60 max-w-4xl mx-auto leading-relaxed font-medium capitalize italic">
                            {t('geography.cities.subtitle', 'Urban centers driving Sindh\'s growth and development')}
                        </Typography>
                    </AnimatedSection>

                    <div className="grid md:grid-cols-2 gap-12 max-w-6xl mx-auto">
                        {majorCities.map((city, index) => (
                            <FadeIn key={index} direction={index % 2 === 0 ? 'left' : 'right'} delay={index * 0.1}>
                            <Card className="group hover:-translate-y-2 hover:shadow-[0_50px_100px_-20px_rgba(136,8,8,0.2)] transition-all duration-700 border-0 bg-white shadow-2xl rounded-[3rem] overflow-hidden relative p-2">
                                <div className="absolute top-0 start-0 w-2 h-full bg-jewel-gradient"></div>
                                <CardHeader className="pb-6 px-12 pt-12">
                                    <div className="flex justify-between items-start mb-4 border-b border-gray-100 pb-6">
                                        <div>
                                            <Typography variant="h3" className="text-4xl font-black text-[#000080] mb-3 group-hover:text-[#880808] transition-colors tracking-tight">{city.name}</Typography>
                                            <Typography variant="h5" className="font-black text-[#DAA520] text-sm uppercase tracking-[0.2em]">{city.title}</Typography>
                                        </div>
                                        <Badge className="bg-jewel-gradient text-white border-0 font-black text-xl px-6 py-2.5 rounded-lg shadow-xl flex items-center gap-3">
                                            <Building2 className="h-5 w-5" />
                                            {city.population}
                                        </Badge>
                                    </div>
                                </CardHeader>
                                <CardContent className="px-12 pb-12 pt-2 space-y-8">
                                    <Typography variant="h4" className="text-[#000080]/70 leading-relaxed text-xl font-black italic">"{city.description}"</Typography>
                                    <div className="grid gap-4 pt-4">
                                        {city.features.map((feature, idx) => (
                                            <div key={idx} className="flex items-center text-lg font-bold text-gray-700 group-hover:text-gray-900 transition-colors">
                                                <Compass className="h-5 w-5 me-4 text-[#DAA520] opacity-40 group-hover:opacity-100 group-hover:animate-pulse" />
                                                <span className="leading-relaxed">{feature}</span>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                            </FadeIn>
                        ))}
                    </div>
                </div>
            </section>

            <section className="container mx-auto px-4 py-32">
                <div className="max-w-6xl mx-auto">
                    <AnimatedSection>
                        <Card className="border-0 shadow-[0_80px_160px_-40px_rgba(0,0,128,0.2)] bg-white rounded-[4rem] overflow-hidden relative border border-gray-100">
                            <div className="absolute top-0 start-0 w-2 h-full bg-jewel-gradient"></div>
                            <div className="absolute bottom-0 right-0 w-96 h-96 bg-[#DAA520]/10 rounded-full blur-3xl -z-0 translate-x-1/2 translate-y-1/2"></div>
                            <CardHeader className="p-16 md:p-24 pb-10 border-b border-gray-50 relative z-10">
                                <div className="text-center space-y-6">
                                    <Badge variant="outline" className="border-[#DAA520]/30 text-[#DAA520] bg-[#DAA520]/5 tracking-[0.3em] font-black py-3 px-8 rounded-lg uppercase text-xs">
                                        <Award className="h-5 w-5 me-3 inline" />
                                        {t('geography.resources.badge', 'Earth\'s Bounty')}
                                    </Badge>
                                    <Typography variant="h2" className="text-[#000080]">
                                        {t('geography.resources.title', 'Natural Resources')}
                                    </Typography>
                                    <h3 className="text-2xl text-[#000080]/60 max-w-4xl mx-auto leading-relaxed font-medium italic">
                                        {t('geography.resources.subtitle', 'Abundant resources supporting the economy')}
                                    </h3>
                                </div>
                            </CardHeader>
                            <CardContent className="p-16 md:p-24 pt-16 relative z-10">
                                <div className="grid md:grid-cols-2 gap-12">
                                    {naturalResources.map((resource, index) => (
                                        <FadeIn
                                            key={index}
                                            delay={index * 0.1}
                                            className={cn(
                                                'group p-10 rounded-[2.5rem] border border-gray-100/60 shadow-sm',
                                                'bg-gradient-to-br from-white/90 via-white/70 to-[#EFEEDC]/60',
                                                'hover:-translate-y-1 hover:border-[#DAA520]/30',
                                                'hover:shadow-[0_35px_80px_-45px_rgba(0,0,128,0.35)]',
                                                'hover:from-white hover:via-[#EFEEDC]/70 hover:to-[#DAA520]/15',
                                                'transition-all duration-500 ease-out',
                                            )}
                                        >
                                            <h3 className="text-3xl font-serif text-[#880808] mb-6 flex items-center tracking-tight transition-colors duration-500 ease-out group-hover:text-[#000080]">
                                                <div className="w-3 h-3 rounded-full bg-[#DAA520] me-6 group-hover:scale-125 transition-transform duration-500 ease-out"></div>
                                                {resource.title}
                                            </h3>
                                            <h4 className="text-[#000080]/70 leading-relaxed ps-9 border-s-2 border-[#DAA520]/10 transition-colors duration-500 ease-out group-hover:text-[#000080]/80 group-hover:border-[#DAA520]/40">
                                                {resource.description}
                                            </h4>
                                        </FadeIn>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    </AnimatedSection>
                </div>
            </section>
        </PublicLayout>
        </FontProvider>
    );
}
