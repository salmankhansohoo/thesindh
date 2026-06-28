import React from 'react';
import { motion } from 'framer-motion';
import { Landmark, Heart, MapPin, BookOpen } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Typography } from '@/components/Frontend/Typography';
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
    
    const achievements = [
        {
            icon: Landmark,
            title: getTranslation(translations?.frontend, 'home.achievements.history.title', 'History'),
            value: formatNumber(stats.historicalSites, langCode),
            description: getTranslation(translations?.frontend, 'home.achievements.history.desc', 'Heritage entries'),
            glowColor: 'rgba(218,165,32,0.4)',
        },
        {
            icon: Heart,
            title: getTranslation(translations?.frontend, 'home.achievements.culture.title', 'Culture'),
            value: formatNumber(stats.culturalFestivals, langCode),
            description: getTranslation(translations?.frontend, 'home.achievements.culture.desc', 'Arts & traditions'),
            glowColor: 'rgba(136,8,8,0.4)',
        },
        {
            icon: MapPin,
            title: getTranslation(translations?.frontend, 'home.achievements.geography.title', 'Geography'),
            value: formatNumber(stats.geographicalWonders, langCode),
            description: getTranslation(translations?.frontend, 'home.achievements.geography.desc', 'Places & nature'),
            glowColor: 'rgba(0,0,128,0.4)',
        },
        {
            icon: BookOpen,
            title: getTranslation(translations?.frontend, 'home.achievements.articles.title', 'Blog'),
            value: formatNumber(stats.articles, langCode),
            description: getTranslation(translations?.frontend, 'home.achievements.articles.desc', 'Published articles'),
            glowColor: 'rgba(218,165,32,0.4)',
        },
    ];

    return (
        <section className="bg-jewel-gradient py-16 md:py-24 relative overflow-hidden">
            {/* Intensity Layer */}
            <div className="absolute inset-0 bg-black/30 mix-blend-overlay pointer-events-none"></div>
            
            <div className="absolute inset-0 opacity-15 pointer-events-none" style={{ backgroundImage: 'url("/images/sindh/culture/ajrak-pattern.png")', backgroundSize: 'cover' }}></div>
            
            <div className="container mx-auto px-4 relative z-10 text-center">
                <motion.div
                    className="mb-12 md:mb-16 space-y-3 md:space-y-4"
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8 }}
                >
                    <Typography
                        variant="h2"
                        className="text-2xl sm:text-3xl md:text-4xl font-bold text-white tracking-tight drop-shadow-lg brightness-125"
                    >
                        {getTranslation(translations?.frontend, 'home.achievements.title', 'Sindh at a Glance')}
                    </Typography>
                    <Typography
                        variant="lead"
                        className="text-[#F5F5DC]/90 max-w-2xl mx-auto text-sm sm:text-base md:text-lg leading-relaxed drop-shadow-sm font-normal not-italic"
                    >
                        {getTranslation(
                            translations?.frontend,
                            'home.achievements.subtitle',
                            'Snapshot of published content across history, culture, geography, and the blog.',
                        )}
                    </Typography>
                </motion.div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 md:gap-6 max-w-6xl mx-auto">
                    {achievements.map((achievement, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 50 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, amount: 0.2 }}
                            transition={{ duration: 0.7, delay: index * 0.15 }}
                        >
                            <Card className="text-center group hover:bg-white/5 transition-all duration-500 border-0 frosted-glass relative overflow-hidden ring-1 ring-white/10 rounded-2xl md:rounded-3xl p-1">
                                {/* Glowing Core */}
                                <div
                                    className="absolute inset-0 opacity-0 group-hover:opacity-40 transition-opacity duration-700"
                                    style={{
                                        background: `radial-gradient(circle at 50% 50%, ${achievement.glowColor} 0%, transparent 70%)`,
                                    }}
                                />

                                <CardContent className="p-6 sm:p-7 md:p-8 space-y-4 md:space-y-5 relative z-10">
                                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-white/5 flex items-center justify-center mx-auto group-hover:bg-[#DAA520]/20 transition-all duration-500 border border-white/15 group-hover:scale-105 group-hover:rotate-3">
                                        <achievement.icon className="h-7 w-7 sm:h-8 sm:w-8 text-[#DAA520] drop-shadow-[0_0_10px_rgba(218,165,32,0.5)]" />
                                    </div>
                                    <div className="space-y-2 md:space-y-2.5">
                                        <div className="text-3xl sm:text-4xl md:text-5xl font-extrabold tabular-nums tracking-tight drop-shadow-lg transition-colors duration-500 text-white group-hover:text-[#DAA520] font-serif">
                                            {achievement.value}
                                        </div>
                                        <div className="space-y-1.5">
                                            <Typography
                                                variant="h3"
                                                className="font-semibold text-sm sm:text-base text-white tracking-wide uppercase brightness-125 leading-snug"
                                            >
                                                {achievement.title}
                                            </Typography>
                                            <Typography
                                                variant="p"
                                                className="text-[11px] sm:text-xs md:text-sm text-[#F5F5DC]/80 font-medium leading-snug tracking-normal normal-case"
                                            >
                                                {achievement.description}
                                            </Typography>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default Stats;
