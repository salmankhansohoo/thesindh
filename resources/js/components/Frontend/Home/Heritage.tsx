import React from 'react';
import { motion } from 'framer-motion';
import { Compass } from 'lucide-react';
import { Typography } from '@/components/Frontend/Typography';
import { Button } from '@/components/Frontend/Button';
import SectionHeading from '@/components/Frontend/SectionHeading';
import { getTranslation } from '@/utils/translation';

interface HeritageProps {
    translations: any;
}

export const Heritage: React.FC<HeritageProps> = ({ translations }) => {
    const t = (key: string, fallback: string) => getTranslation(translations?.frontend, key, fallback);

    return (
        <section className="bg-[var(--surface-sand)] py-20 md:py-28">
            <div className="container mx-auto grid items-center gap-12 px-4 md:px-8 lg:grid-cols-12 lg:gap-16">
                <motion.figure
                    className="relative lg:col-span-6"
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.5 }}
                >
                    <div aria-hidden className="absolute -inset-3 -z-0 rounded-2xl border border-[var(--ink-gold)]/30 rtl:-scale-x-100" />
                    <img
                        src="/images/sindh/history/mohenjo-daro.webp"
                        alt={t('home.heritage.image_alt', 'The Great Bath and brick streets of Mohenjo-daro')}
                        width={1024}
                        height={1024}
                        loading="lazy"
                        decoding="async"
                        className="relative aspect-[4/5] w-full rounded-xl object-cover shadow-[0_30px_60px_-30px_rgb(18_18_74/0.55)] sm:aspect-[5/4] lg:aspect-[4/5]"
                    />
                    <figcaption className="relative mt-4 text-sm text-muted-foreground italic">
                        {t('home.heritage.image_caption', '"Mound of the Dead" — Reimagined by 5,000 years of resilience.')}
                    </figcaption>
                </motion.figure>

                <motion.div
                    className="space-y-8 lg:col-span-6"
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.5, delay: 0.08 }}
                >
                    <SectionHeading
                        eyebrow={t('home.heritage.badge', 'UNESCO World Heritage')}
                        title={t('home.heritage.title', 'Ancient Civilization')}
                    />
                    <Typography variant="h3" className="font-normal text-[var(--ink-gold)] italic">
                        {t('home.heritage.subtitle_accent', 'A Cradle of Human Grace')}
                    </Typography>
                    <div className="max-w-xl space-y-5 text-lg leading-relaxed text-foreground/85">
                        <Typography variant="p" className="text-lg leading-relaxed">
                            {t(
                                'home.heritage.p1',
                                'Built around 2500 BCE, Mohenjo-daro was one of the largest cities of the ancient Indus Valley Civilization, showcasing remarkable urban planning and engineering.',
                            )}
                        </Typography>
                        <Typography variant="p" className="text-lg leading-relaxed">
                            {t(
                                'home.heritage.p2',
                                'The city featured grid-based streets, sophisticated drainage systems, the Great Bath, and standardized brick sizes - innovations that were centuries ahead of their time.',
                            )}
                        </Typography>
                    </div>
                    <Button href={route('public.history')} icon={Compass}>
                        {t('home.heritage.cta', 'Explore Ancient History')}
                    </Button>
                </motion.div>
            </div>
        </section>
    );
};

export default Heritage;
