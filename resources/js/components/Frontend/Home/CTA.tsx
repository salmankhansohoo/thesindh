import React from 'react';
import { motion } from 'framer-motion';
import { Heart, Calendar, BookOpen } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Typography } from '@/components/Frontend/Typography';
import { Button } from '@/Components/Frontend/Button';
import { getTranslation } from '@/utils/translation';

interface CTAProps {
    translations: any;
}

export const CTA: React.FC<CTAProps> = ({ translations }) => {
    return (
        <section className="container mx-auto px-4 py-20">
            <motion.div
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            >
                <Card className="relative overflow-hidden border-0 bg-jewel-gradient rounded-[2.5rem] shadow-[0_60px_100px_-20px_rgba(0,0,128,0.5)] group">
                    <div className="absolute inset-0 opacity-20 bg-fixed" style={{ backgroundImage: 'url("/images/sindh/culture/ajrak-pattern.png")', backgroundSize: 'cover' }}></div>
                    <div className="absolute inset-0 bg-gradient-to-br from-[#000080]/80 via-transparent to-transparent"></div>

                    <CardContent className="p-12 md:p-20 text-center space-y-8 relative z-10">
                        <motion.div
                            initial={{ scale: 0.8, opacity: 0 }}
                            whileInView={{ scale: 1, opacity: 1 }}
                            transition={{ type: "spring", stiffness: 100 }}
                        >
                            <div className="w-20 h-20 rounded-lg bg-white/10 backdrop-blur-md flex items-center justify-center mx-auto mb-6 border border-white/20 shadow-2xl">
                                <Heart className="h-10 w-10 text-[#DAA520] animate-pulse" />
                            </div>
                        </motion.div>

                        <Typography variant="h2" className="text-white leading-tight tracking-tighter drop-shadow-2xl">
                            {getTranslation(translations?.frontend, 'home.cta.title', 'Begin Your Sacred Journey')}
                        </Typography>
                        <Typography variant="lead" className="text-[#F5F5DC]/80 max-w-3xl mx-auto font-medium italic">
                            {getTranslation(translations?.frontend, 'home.cta.subtitle', 'Dive into the soul of Sindh—where every stone tells a story of 5,000 years of grace.')}
                        </Typography>

                        <div className="flex flex-wrap gap-6 justify-center pt-4">
                            <Button
                                href={route('public.history')}
                                variant="secondary"
                                size="lg"
                                icon={Calendar}
                                iconPosition="left"
                            >
                                {getTranslation(translations?.frontend, 'common.buttons.explore_history', 'Explore History')}
                            </Button>
                            <Button
                                href={route('public.blogs.index')}
                                variant="outline"
                                size="lg"
                                icon={BookOpen}
                                iconPosition="left"
                                iconClassName="text-[#DAA520]"
                            >
                                {getTranslation(translations?.frontend, 'common.buttons.read_blogs', 'Read Blogs')}
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </motion.div>
        </section>
    );
};

export default CTA;
