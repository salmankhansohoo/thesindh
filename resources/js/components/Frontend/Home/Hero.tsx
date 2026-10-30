import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Typography } from '@/components/Frontend/Typography';
import { Button } from '@/components/Frontend/Button';
import PageHero from '@/components/Frontend/PageHero';
import { getTranslation } from '@/utils/translation';

interface HeroProps {
    translations: any;
}

export const Hero: React.FC<HeroProps> = ({ translations }) => {
    const t = (key: string, fallback: string) => getTranslation(translations?.frontend, key, fallback);

    const facts = [
        { value: t('home.hero.fact1_value', '3300 BCE'), label: t('home.hero.fact1_label', 'Indus Valley Civilization') },
        { value: t('home.hero.fact2_value', '1980'), label: t('home.hero.fact2_label', 'Mohenjo-daro joins UNESCO') },
        { value: t('home.hero.fact3_value', '1689'), label: t('home.hero.fact3_label', 'Birth of Shah Abdul Latif') },
    ];

    return (
        <PageHero
            size="home"
            image="/images/sindh/history/mohenjo-daro.webp"
            eyebrow={t('home.hero.badge', 'Cradle of Civilization Since 3300 BCE')}
            title={t('home.hero.title', 'The Land of Seven Rivers')}
            description={t(
                'home.hero.subtitle',
                'Sindh is a living museum of human grace—a journey through 5,000 years of civilization, from the majestic Indus to the heart of Sufi mysticism.',
            )}
        >
            <motion.div
                className="flex flex-wrap items-center gap-3 pt-3"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.5 }}
            >
                <Button href={route('public.history')} size="lg" icon={ArrowRight}>
                    {t('common.buttons.explore_history', 'Explore History')}
                </Button>
                <Button href={route('public.culture')} size="lg" variant="outline">
                    {t('common.buttons.discover_culture', 'Discover Culture')}
                </Button>
            </motion.div>

            <dl className="grid max-w-2xl grid-cols-3 gap-4 border-t border-white/15 pt-6 sm:gap-8">
                {facts.map((fact) => (
                    // dt must precede dd; flex-col-reverse shows the figure above its label.
                    <div key={fact.label} className="flex flex-col-reverse gap-1">
                        <Typography as="dt" variant="span" className="block text-xs leading-snug text-[#F6F1E4]/80 sm:text-sm">
                            {fact.label}
                        </Typography>
                        <Typography as="dd" variant="span" font="heading" className="block text-xl font-semibold text-[#DAA520] sm:text-2xl">
                            {fact.value}
                        </Typography>
                    </div>
                ))}
            </dl>
        </PageHero>
    );
};

export default Hero;
