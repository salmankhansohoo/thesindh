import React from 'react';
import { motion } from 'framer-motion';
import { Landmark, Heart, Droplets, Building2 } from 'lucide-react';
import { Typography } from '@/components/Frontend/Typography';
import SectionHeading from '@/components/Frontend/SectionHeading';
import { getTranslation, formatNumber } from '@/utils/translation';

interface WhySindhProps {
    translations: any;
    currentLanguage?: { code: string };
}

export const WhySindh: React.FC<WhySindhProps> = ({ translations, currentLanguage }) => {
    const t = (key: string, fallback: string) => getTranslation(translations?.frontend, key, fallback);

    const whyItems = [
        {
            icon: Landmark,
            title: t('home.why.ancient.title', 'Ancient Marvel'),
            desc: t('home.why.ancient.desc', "Home to Mohenjo-daro, one of the world's earliest major cities (2500 BCE) with advanced drainage systems and urban planning."),
        },
        {
            icon: Heart,
            title: t('home.why.sufi.title', 'Sufi Heritage'),
            desc: t('home.why.sufi.desc', 'The land of Shah Abdul Latif Bhittai, where Sufi poetry and music promote messages of love, tolerance, and spiritual enlightenment.'),
        },
        {
            icon: Droplets,
            title: t('home.why.indus.title', 'River of Life'),
            desc: t('home.why.indus.desc', 'The mighty Indus River sustains civilizations for over 5,000 years and remains the agricultural lifeline of the region.'),
        },
        {
            icon: Building2,
            title: t('home.why.modern.title', 'Modern Hub'),
            desc: t('home.why.modern.desc', 'Karachi, the economic engine of Pakistan, serves as a bridge between ancient heritage and contemporary progress.'),
        },
    ];

    return (
        <section className="bg-background py-20 md:py-28">
            <div className="container mx-auto grid gap-12 px-4 md:px-8 lg:grid-cols-12 lg:gap-16">
                <div className="lg:col-span-4">
                    <div className="lg:sticky lg:top-32">
                        <SectionHeading
                            eyebrow={t('home.why.badge', 'Legacy of Grace')}
                            title={t('home.why.title', 'Why Sindh Matters')}
                            lead={t('home.why.subtitle', 'A living testament to human journey—from ancient urban planning to modern cultural resilience.')}
                        />
                    </div>
                </div>

                <ol className="grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:col-span-8">
                    {whyItems.map((item, i) => (
                        <motion.li
                            key={item.title}
                            className="group space-y-4 border-t border-[var(--ink-heading)]/15 pt-6"
                            initial={{ opacity: 0, y: 16 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, amount: 0.3 }}
                            transition={{ duration: 0.45, delay: i * 0.06 }}
                        >
                            <div className="flex items-center justify-between">
                                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#880808]/8 text-[#880808] ring-1 ring-[#880808]/15">
                                    <item.icon className="h-5 w-5" aria-hidden />
                                </span>
                                <Typography variant="span" font="heading" aria-hidden className="text-3xl text-[var(--ink-heading)]/15">
                                    {formatNumber(String(i + 1).padStart(2, '0'), currentLanguage?.code || 'en')}
                                </Typography>
                            </div>
                            <Typography variant="h3" className="text-[var(--ink-heading)]">
                                {item.title}
                            </Typography>
                            <Typography variant="p" className="leading-relaxed text-muted-foreground">
                                {item.desc}
                            </Typography>
                        </motion.li>
                    ))}
                </ol>
            </div>
        </section>
    );
};

export default WhySindh;
