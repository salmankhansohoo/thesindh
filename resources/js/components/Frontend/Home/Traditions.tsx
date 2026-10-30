import React from 'react';
import { motion } from 'framer-motion';
import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { Typography } from '@/components/Frontend/Typography';
import SectionHeading from '@/components/Frontend/SectionHeading';
import { getTranslation } from '@/utils/translation';

interface TraditionsProps {
    translations: any;
}

export const Traditions: React.FC<TraditionsProps> = ({ translations }) => {
    const t = (key: string, fallback: string) => getTranslation(translations?.frontend, key, fallback);

    const crafts = [
        {
            image: '/images/sindh/culture/ajrak-pattern-800.webp',
            alt: t('home.traditions.ajrak.alt', 'Block-printed Ajrak in crimson and indigo'),
            tag: t('home.traditions.ajrak.tag', 'Ancient Soul'),
            title: t('home.traditions.ajrak.title', 'The Sacred Ajrak'),
            desc: t(
                'home.traditions.ajrak.desc',
                'The Ajrak is a masterpiece of geometric precision—created through a 16-stage organic dyeing process that defines Sindhi pride.',
            ),
        },
        {
            image: '/images/sindh/culture/sindhi-topi-800.webp',
            alt: t('home.traditions.topi.alt', 'Embroidered Sindhi topi with mirror work'),
            tag: t('home.traditions.topi.tag', 'Hand-Crafted Crown'),
            title: t('home.traditions.topi.title', 'Sindhi Topi'),
            desc: t(
                'home.traditions.topi.desc',
                'Hand-embroidered with mirror work, the Sindhi Topi is an artistic crown worn with pride during cultural celebrations.',
            ),
        },
    ];

    return (
        <section className="bg-background py-20 md:py-28">
            <div className="container mx-auto px-4 md:px-8">
                <SectionHeading
                    align="center"
                    eyebrow={t('home.traditions.badge', 'Sacred Craftsmanship')}
                    title={t('home.traditions.title', 'Living Traditions')}
                    lead={t('home.traditions.subtitle', "Sindh's identity is preserved in its crafts—proudly worn through millennia of history.")}
                />

                <div className="mx-auto mt-14 grid max-w-6xl gap-8 md:grid-cols-2">
                    {crafts.map((craft, i) => (
                        <motion.article
                            key={craft.title}
                            className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-shadow duration-300 hover:shadow-[0_24px_48px_-24px_rgb(18_18_74/0.35)]"
                            initial={{ opacity: 0, y: 16 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, amount: 0.25 }}
                            transition={{ duration: 0.5, delay: i * 0.08 }}
                        >
                            <div className="relative aspect-[4/3] overflow-hidden">
                                <img
                                    src={craft.image}
                                    alt={craft.alt}
                                    loading="lazy"
                                    decoding="async"
                                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                                />
                                <span className="absolute start-4 top-4 rounded-full bg-[#0e0e45]/80 px-3 py-1 text-xs font-semibold tracking-wide text-[#F6F1E4] backdrop-blur-sm">
                                    {craft.tag}
                                </span>
                            </div>
                            <div className="flex flex-1 flex-col gap-3 p-6 md:p-8">
                                <Typography variant="h3" className="text-[var(--ink-heading)]">
                                    {craft.title}
                                </Typography>
                                <Typography variant="p" className="flex-1 leading-relaxed text-muted-foreground">
                                    {craft.desc}
                                </Typography>
                                <Link
                                    href={route('public.culture')}
                                    className="mt-2 inline-flex min-h-11 items-center gap-2 self-start font-medium text-[#880808] after:absolute after:inset-0 hover:underline"
                                >
                                    {t('common.buttons.learn_more', 'Learn More')}
                                    <span className="sr-only">: {craft.title}</span>
                                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" aria-hidden />
                                </Link>
                            </div>
                        </motion.article>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default Traditions;
