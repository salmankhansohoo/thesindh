import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Heart, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Typography } from '@/components/Frontend/Typography';
import { Button } from '@/Components/Frontend/Button';
import { getTranslation } from '@/utils/translation';

interface HeroProps {
    translations: any;
}

export const Hero: React.FC<HeroProps> = ({ translations }) => {
    return (
        <section
            className="relative overflow-hidden min-h-screen flex items-center bg-fixed bg-cover bg-center"
            style={{ backgroundImage: "url('/images/sindh/history/mohenjo-daro.png')" }}
        >
            {/* Jewel Gradient Overlay for premium feel */}
            <div className="absolute inset-0 z-10 bg-[#000020] opacity-40 mix-blend-multiply"></div>
            <div className="absolute inset-0 z-10 bg-gradient-to-b from-transparent via-[#000020]/20 to-[#000080]/90 opacity-100"></div>

            {/* Hero Content */}
            <div className="container mx-auto px-4 py-16 relative z-20">
                <div className="max-w-5xl mx-auto text-center space-y-6">
                    {/* Floating Branding Emblem */}
                    <motion.div
                        className="flex justify-center mb-4"
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 1.2, ease: "easeOut" }}
                    >
                        <div className="relative group animate-float">
                            <div className="absolute inset-0 bg-[#DAA520] blur-3xl opacity-20 group-hover:opacity-40 transition-opacity rounded-full"></div>
                            <img
                                src="/Sindh_Tourism_Logo_Assam_artist-10-1200x621.png"
                                alt="Sindh Calligraphy"
                                className="h-24 md:h-32 object-contain filter drop-shadow-[0_0_30px_rgba(218,165,32,0.3)] transition-transform duration-700"
                            />
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.3 }}
                    >
                        <Badge variant="secondary" className="px-6 py-2 text-xs bg-[#880808]/90 text-white backdrop-blur-md border border-white/20 uppercase tracking-[0.4em] font-black rounded-lg shadow-[0_10px_30px_rgba(136,8,8,0.4)]">
                            <Sparkles className="h-3.5 w-3.5 me-2.5 inline text-[#DAA520]" />
                            {getTranslation(translations?.frontend, 'home.hero.badge', 'Cradle of Civilization Since 3300 BCE')}
                        </Badge>
                    </motion.div>

                    <Typography
                        variant="h1"
                        className="text-white drop-shadow-[0_10px_10px_rgba(0,0,0,0.8)] text-4xl md:text-5xl lg:text-6xl font-bold tracking-tighter leading-[0.95]"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.5, duration: 1.2, type: "spring", stiffness: 40 }}
                    >
                        {getTranslation(translations?.frontend, 'home.hero.title', 'The Land of Seven Rivers')}
                    </Typography>

                    <Typography
                        variant="p"
                        className="text-[#F5F5DC]/95 max-w-4xl mx-auto md:text-lg px-8 py-10 leading-relaxed md:leading-loose"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.8, duration: 1.5 }}
                    >
                        {getTranslation(translations?.frontend, 'home.hero.subtitle', 'Sindh is a living museum of human grace—a journey through 5,000 years of civilization, from the majestic Indus to the heart of Sufi mysticism.')}
                    </Typography>

                    <motion.div
                        className="flex flex-wrap gap-3 sm:gap-4 justify-center items-center pt-6"
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 1, duration: 1 }}
                    >
                        <Button
                            href={route('public.history')}
                            size="md"
                            className="h-11 min-h-0 rounded-md px-5 sm:px-6 py-0 text-sm font-semibold shadow-md"
                            icon={ArrowRight}
                            iconPosition="right"
                            iconClassName="h-4 w-4 shrink-0"
                        >
                            {getTranslation(translations?.frontend, 'common.buttons.explore_history', 'Explore History')}
                        </Button>
                        <Button
                            href={route('public.culture')}
                            size="md"
                            variant="outline"
                            className="h-11 min-h-0 rounded-md px-5 sm:px-6 py-0 text-sm font-semibold shadow-md"
                            icon={Heart}
                            iconPosition="left"
                            iconClassName="h-4 w-4 shrink-0 text-[#DAA520]"
                        >
                            {getTranslation(translations?.frontend, 'common.buttons.discover_culture', 'Discover Culture')}
                        </Button>
                    </motion.div>
                </div>
            </div>

            {/* Scroll Indicator */}
            <div className="absolute bottom-12 left-1/2 -translate-x-1/2 z-20 animate-bounce">
                <div className="w-8 h-14 border-2 border-[#DAA520]/60 rounded-full p-1.5 shadow-[0_0_20px_rgba(218,165,32,0.5)] bg-black/20 backdrop-blur-md">
                    <div className="w-2 h-4 bg-[#DAA520] rounded-full mx-auto animate-pulse"></div>
                </div>
            </div>

            {/* Bottom Glow */}
            <div className="absolute bottom-0 left-0 w-full h-64 bg-gradient-to-t from-[#000080] to-transparent z-10 opacity-60"></div>
        </section>
    );
};

export default Hero;
