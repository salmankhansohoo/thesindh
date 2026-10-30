import React from 'react';
import { motion } from 'framer-motion';
import { Link } from '@inertiajs/react';
import { ArrowUpRight, MapPin, Heart, Landmark } from 'lucide-react';
import { Typography } from '@/components/Frontend/Typography';
import SectionHeading from '@/components/Frontend/SectionHeading';
import { getTranslation } from '@/utils/translation';

interface DiscoverSindhProps {
    translations: any;
}

export const DiscoverSindh: React.FC<DiscoverSindhProps> = ({ translations }) => {
    const t = (key: string, fallback: string) => getTranslation(translations?.frontend, key, fallback);

    const pillars = [
        {
            icon: Landmark,
            title: t('home.features.history.title', 'Rich History'),
            description: t('home.features.history.desc', 'Explore thousands of years of civilization, from the Indus Valley to modern times'),
            href: route('public.history'),
        },
        {
            icon: Heart,
            title: t('home.features.culture.title', 'Vibrant Culture'),
            description: t('home.features.culture.desc', 'Experience the music, art, festivals, and traditions that define Sindhi identity'),
            href: route('public.culture'),
        },
        {
            icon: MapPin,
            title: t('home.features.geography.title', 'Diverse Geography'),
            description: t('home.features.geography.desc', 'From the mighty Indus River to the Thar Desert and Arabian Sea coastline'),
            href: route('public.geography'),
        },
    ];

    return (
        <section className="relative isolate overflow-hidden bg-[var(--surface-night)] py-20 md:py-28">
            <div aria-hidden className="ajrak-texture absolute inset-0 -z-10 opacity-[0.07]" />

            <div className="container mx-auto px-4 md:px-8">
                <SectionHeading
                    tone="dark"
                    eyebrow={t('home.features.badge', 'Explore Sindh')}
                    title={t('home.features.title', 'Discover Sindh')}
                    lead={t('home.features.subtitle', 'A journey through time, culture, and mystical landscapes.')}
                />

                <ul className="mt-14 grid gap-px overflow-hidden rounded-2xl bg-white/10 md:grid-cols-3">
                    {pillars.map((pillar, index) => (
                        <motion.li
                            key={pillar.title}
                            className="bg-[var(--surface-night)]"
                            initial={{ opacity: 0, y: 14 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, amount: 0.3 }}
                            transition={{ duration: 0.45, delay: index * 0.07 }}
                        >
                            <Link
                                href={pillar.href}
                                className="group flex h-full flex-col gap-6 p-8 transition-colors duration-300 hover:bg-white/[0.04] md:p-10"
                            >
                                <div className="flex items-center justify-between">
                                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#DAA520]/12 text-[#DAA520] ring-1 ring-[#DAA520]/30">
                                        <pillar.icon className="h-5 w-5" aria-hidden />
                                    </span>
                                    <ArrowUpRight
                                        className="h-5 w-5 text-white/40 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#DAA520] rtl:-scale-x-100"
                                        aria-hidden
                                    />
                                </div>
                                <div className="space-y-3">
                                    <Typography variant="h3" className="text-2xl text-white md:text-3xl">
                                        {pillar.title}
                                    </Typography>
                                    <Typography variant="p" className="leading-relaxed text-[#F6F1E4]/80">
                                        {pillar.description}
                                    </Typography>
                                </div>
                                <span className="mt-auto text-sm font-semibold tracking-[0.16em] text-[#DAA520] uppercase">
                                    {t('common.buttons.explore_section', 'Explore section')}
                                </span>
                            </Link>
                        </motion.li>
                    ))}
                </ul>
            </div>
        </section>
    );
};

export default DiscoverSindh;
