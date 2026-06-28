import React from 'react';
import { motion } from 'framer-motion';
import { Link } from '@inertiajs/react';
import { Award, Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Typography } from '@/components/Frontend/Typography';
import { getTranslation } from '@/utils/translation';

interface HeritageProps {
    translations: any;
}

export const Heritage: React.FC<HeritageProps> = ({ translations }) => {
    return (
        <section className="container mx-auto px-4 py-32 bg-[#F5F5DC] relative overflow-hidden">
            <div className="max-w-7xl mx-auto">
                <div className="grid lg:grid-cols-2 gap-20 items-center">
                    <motion.div 
                        className="order-2 lg:order-1 space-y-8"
                        initial={{ opacity: 0, x: -50 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8 }}
                    >
                        <Badge variant="outline" className="border-[#880808]/30 text-[#880808] bg-[#880808]/5 tracking-[0.2em] font-black py-2 px-6 rounded-lg uppercase text-xs">
                            <Award className="h-4 w-4 me-2" />
                            <Typography variant="span" className="text-inherit font-inherit">
                                {getTranslation(translations?.frontend, 'home.heritage.badge', 'UNESCO World Heritage')}
                            </Typography>
                        </Badge>
                        <div className="space-y-4">
                            <Typography variant="h2" className="text-[#880808]">
                                {getTranslation(translations?.frontend, 'home.heritage.title', 'Ancient Civilization')}
                            </Typography>
                            <Typography variant="h3" className="text-[#DAA520] italic font-medium">
                                {getTranslation(translations?.frontend, 'home.heritage.subtitle_accent', 'A Cradle of Human Grace')}
                            </Typography>
                        </div>
                        <div className="space-y-6 text-[#000080]/70 font-medium max-w-xl">
                            <Typography variant="p" className="text-lg leading-relaxed">
                                {getTranslation(translations?.frontend, 'home.heritage.p1', 'Built around 2500 BCE, Mohenjo-daro was one of the largest cities of the ancient Indus Valley Civilization, showcasing remarkable urban planning and engineering.')}
                            </Typography>
                            <Typography variant="p" className="text-lg leading-relaxed">
                                {getTranslation(translations?.frontend, 'home.heritage.p2', 'The city featured grid-based streets, sophisticated drainage systems, the Great Bath, and standardized brick sizes - innovations that were centuries ahead of their time.')}
                            </Typography>
                        </div>
                        <div className="pt-4">
                            <Button
                                asChild
                                className="group h-11 min-h-0 rounded-md border border-[#DAA520]/45 bg-[#880808] px-5 text-sm font-semibold text-white shadow-md transition-colors hover:bg-[#a80a0a] hover:shadow-lg active:scale-[0.98] sm:px-6"
                            >
                                <Link href={route('public.history')} className="inline-flex items-center justify-center">
                                    <Typography variant="span" className="text-inherit font-inherit">
                                        {getTranslation(translations?.frontend, 'home.heritage.cta', 'Explore Ancient History')}
                                    </Typography>
                                    <Compass className="ms-2.5 h-4 w-4 shrink-0 text-[#DAA520] transition-transform duration-500 group-hover:rotate-45 rtl:rotate-180 rtl:group-hover:rotate-[225deg]" />
                                </Link>
                            </Button>
                        </div>
                    </motion.div>
                    
                    <motion.div 
                        className="order-1 lg:order-2"
                        initial={{ opacity: 0, x: 50 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8 }}
                    >
                        <div className="relative group">
                            <div className="absolute -inset-4 bg-gradient-to-br from-[#DAA520] via-[#880808] to-[#000080] rounded-[2.5rem] opacity-20 blur-2xl group-hover:opacity-40 transition-opacity duration-1000"></div>
                            <div className="relative rounded-[2rem] overflow-hidden shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5)] border-4 border-white/50 backdrop-blur-md">
                                <img
                                    src="/images/sindh/history/mohenjo-daro.png"
                                    alt="Mohenjo-daro Ruins"
                                    className="w-full aspect-[4/5] object-cover hover:scale-110 transition-transform duration-1000 saturate-[1.1]"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-[#000020]/80 via-transparent to-transparent opacity-60"></div>
                                <div className="absolute bottom-10 left-10 right-10">
                                    <Typography variant="p" className="text-white text-lg italic drop-shadow-md font-medium">
                                        {getTranslation(translations?.frontend, 'home.heritage.image_caption', '"Mound of the Dead" — Reimagined by 5,000 years of resilience.')}
                                    </Typography>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </div>
        </section>
    );
};

export default Heritage;
