import React from 'react';
import { motion } from 'framer-motion';
import { Link } from '@inertiajs/react';
import { Landmark, Heart, MapPin, BookOpen } from 'lucide-react';
import { Typography } from '@/components/Frontend/Typography';
import SectionHeading from '@/components/Frontend/SectionHeading';
import { getTranslation, formatNumber } from '@/utils/translation';

interface StatsProps {
    stats: {
        historicalSites: number;
        culturalFestivals: number;
        geographicalWonders: number;
        articles: number;
    };
    translations: any;
    currentLanguage?: { code: string };
}

export const Stats: React.FC<StatsProps> = ({ stats, translations, currentLanguage }) => {
    const langCode = currentLanguage?.code || 'en';
    const t = (key: string, fallback: string) => getTranslation(translations?.frontend, key, fallback);

    const achievements = [
        {
            icon: Landmark,
            title: t('home.achievements.history.title', 'History'),
            value: formatNumber(stats.historicalSites, langCode),
            description: t('home.achievements.history.desc', 'Heritage entries'),
            href: route('public.history'),
        },
        {
            icon: Heart,
            title: t('home.achievements.culture.title', 'Culture'),
            value: formatNumber(stats.culturalFestivals, langCode),
            description: t('home.achievements.culture.desc', 'Arts & traditions'),
            href: route('public.culture'),
        },
        {
            icon: MapPin,
            title: t('home.achievements.geography.title', 'Geography'),
            value: formatNumber(stats.geographicalWonders, langCode),
            description: t('home.achievements.geography.desc', 'Places & nature'),
            href: route('public.geography'),
        },
        {
            icon: BookOpen,
            title: t('home.achievements.articles.title', 'Blog'),
            value: formatNumber(stats.articles, langCode),
            description: t('home.achievements.articles.desc', 'Published articles'),
            href: route('public.blogs.index'),
        },
    ];

    return (
        <section className="relative isolate overflow-hidden bg-[#6e0909] py-20 md:py-24">
            <div aria-hidden className="ajrak-texture absolute inset-0 -z-10 opacity-[0.12] mix-blend-luminosity" />
            <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-br from-[#880808]/70 via-[#6e0909]/80 to-[#3a0505]/90" />

            <div className="container mx-auto px-4 md:px-8">
                <SectionHeading
                    tone="dark"
                    align="center"
                    title={t('home.achievements.title', 'Sindh at a Glance')}
                    lead={t('home.achievements.subtitle', 'Snapshot of published content across history, culture, geography, and the blog.')}
                />

                <ul className="mt-14 grid grid-cols-2 divide-white/15 lg:grid-cols-4 lg:divide-x rtl:lg:divide-x-reverse">
                    {achievements.map((item, index) => (
                        <motion.li
                            key={item.title}
                            initial={{ opacity: 0, y: 14 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, amount: 0.4 }}
                            transition={{ duration: 0.45, delay: index * 0.06 }}
                        >
                            <Link
                                href={item.href}
                                className="group flex h-full flex-col items-center gap-2 rounded-lg px-4 py-6 text-center transition-colors hover:bg-white/5"
                            >
                                <item.icon className="h-5 w-5 text-[#DAA520]" aria-hidden />
                                <Typography variant="span" font="heading" className="text-5xl font-semibold text-[#DAA520] tabular-nums md:text-6xl">
                                    {item.value}
                                </Typography>
                                <Typography variant="span" className="text-sm font-semibold tracking-[0.18em] text-white uppercase">
                                    {item.title}
                                </Typography>
                                <Typography variant="span" className="text-sm text-[#F6F1E4]/80">
                                    {item.description}
                                </Typography>
                            </Link>
                        </motion.li>
                    ))}
                </ul>
            </div>
        </section>
    );
};

export default Stats;
