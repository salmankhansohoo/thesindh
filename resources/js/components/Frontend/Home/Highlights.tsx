import React from 'react';
import { motion } from 'framer-motion';
import { Typography } from '@/components/Frontend/Typography';
import SectionHeading from '@/components/Frontend/SectionHeading';
import { getTranslation } from '@/utils/translation';
import { cn } from '@/lib/utils';

interface HighlightsProps {
    translations: any;
}

export const Highlights: React.FC<HighlightsProps> = ({ translations }) => {
    const t = (key: string, fallback: string) => getTranslation(translations?.frontend, key, fallback);

    const highlights = [
        {
            title: t('home.highlights.mohenjo.title', 'Mohenjo-daro'),
            description: t('home.highlights.mohenjo.desc', 'UNESCO World Heritage Site - Ancient Indus Valley Civilization'),
            image: '/images/sindh/history/mohenjo-daro.webp',
            tag: t('home.tags.historical', 'Historical'),
        },
        {
            title: t('home.highlights.indus.title', 'Indus Valley Civilization'),
            description: t('home.highlights.indus.desc', 'Cradle of ancient civilization along the mighty Indus River'),
            image: '/images/sindh/history/indus-valley-800.webp',
            tag: t('home.tags.historical', 'Historical'),
        },
        {
            title: t('home.highlights.culture.title', 'Sindhi Culture'),
            description: t('home.highlights.culture.desc', 'Rich traditions, Sufi music, and vibrant festivals'),
            image: '/images/sindh/homepage/cultural-celebration-800.webp',
            tag: t('home.tags.cultural', 'Cultural'),
        },
    ];

    return (
        <section className="bg-[var(--surface-sand)] py-20 md:py-28">
            <div className="container mx-auto px-4 md:px-8">
                <SectionHeading
                    eyebrow={t('home.highlights.badge', 'Featured')}
                    title={t('home.highlights.title', 'Featured Highlights')}
                    lead={t('home.highlights.subtitle', 'From ancient wonders to living traditions')}
                />

                {/* Lead story spans two rows on large screens */}
                <div className="mt-12 grid gap-6 lg:grid-cols-2 lg:grid-rows-2">
                    {highlights.map((item, index) => (
                        <motion.article
                            key={item.title}
                            className={cn(
                                'group relative isolate flex min-h-[18rem] items-end overflow-hidden rounded-2xl bg-[var(--surface-night)]',
                                index === 0 && 'lg:row-span-2 lg:min-h-[36rem]',
                            )}
                            initial={{ opacity: 0, y: 16 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, amount: 0.25 }}
                            transition={{ duration: 0.5, delay: index * 0.07 }}
                        >
                            <img
                                src={item.image}
                                alt=""
                                aria-hidden
                                loading="lazy"
                                decoding="async"
                                className="absolute inset-0 -z-20 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                            />
                            <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-[#07072a]/95 via-[#07072a]/45 to-transparent" />
                            <div className="space-y-2 p-6 md:p-8">
                                <span className="inline-block rounded-full bg-[#DAA520] px-3 py-1 text-xs font-semibold text-[#1f1500]">{item.tag}</span>
                                <Typography variant="h3" className={cn('text-white', index === 0 && 'md:text-4xl')}>
                                    {item.title}
                                </Typography>
                                <Typography variant="p" className="max-w-lg leading-relaxed text-[#F6F1E4]/85">
                                    {item.description}
                                </Typography>
                            </div>
                        </motion.article>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default Highlights;
