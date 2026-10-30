import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen } from 'lucide-react';
import { Button } from '@/components/Frontend/Button';
import SectionHeading from '@/components/Frontend/SectionHeading';
import { getTranslation } from '@/utils/translation';

interface CTAProps {
    translations: any;
}

export const CTA: React.FC<CTAProps> = ({ translations }) => {
    const t = (key: string, fallback: string) => getTranslation(translations?.frontend, key, fallback);

    return (
        <section className="bg-background py-20 md:py-28">
            <div className="container mx-auto px-4 md:px-8">
                <motion.div
                    className="relative isolate overflow-hidden rounded-3xl bg-[#880808] px-6 py-16 text-center md:px-16 md:py-20"
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.5 }}
                >
                    <div aria-hidden className="ajrak-texture absolute inset-0 -z-10 opacity-[0.14] mix-blend-luminosity" />
                    <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-br from-[#880808]/40 via-[#6e0909]/70 to-[#0e0e45]/90" />

                    <SectionHeading
                        tone="dark"
                        align="center"
                        title={t('home.cta.title', 'Begin Your Sacred Journey')}
                        lead={t('home.cta.subtitle', 'Dive into the soul of Sindh—where every stone tells a story of 5,000 years of grace.')}
                    />

                    <div className="mt-10 flex flex-wrap justify-center gap-3">
                        <Button href={route('public.history')} variant="secondary" size="lg" icon={ArrowRight}>
                            {t('common.buttons.explore_history', 'Explore History')}
                        </Button>
                        <Button href={route('public.blogs.index')} variant="outline" size="lg" icon={BookOpen} iconPosition="left">
                            {t('common.buttons.read_blogs', 'Read Blogs')}
                        </Button>
                    </div>
                </motion.div>
            </div>
        </section>
    );
};

export default CTA;
