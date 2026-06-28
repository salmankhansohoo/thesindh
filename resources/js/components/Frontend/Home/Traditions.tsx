import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Typography } from '@/components/Frontend/Typography';
import { Button } from '@/Components/Frontend/Button';
import { getTranslation } from '@/utils/translation';

interface TraditionsProps {
    translations: any;
}

export const Traditions: React.FC<TraditionsProps> = ({ translations }) => {
    return (
        <section className="py-20 relative overflow-hidden bg-[#F5F5DC]/50">
            {/* Background Ornament */}
            <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-[#DAA520]/5 rounded-full blur-[120px] -z-10 translate-x-1/2 -translate-y-1/2"></div>
            
            <div className="container mx-auto px-4 text-center">
                <motion.div 
                    className="max-w-4xl mx-auto mb-14 space-y-5 text-center"
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8 }}
                >
                    <Badge variant="outline" className="px-6 py-2 border-[#DAA520]/30 text-[#DAA520] bg-white backdrop-blur-md font-semibold tracking-[0.3em] uppercase rounded-lg shadow-sm text-md">
                        <Sparkles className="h-3.5 w-3.5 me-2 text-[#880808]" />
                        {getTranslation(translations?.frontend, 'home.traditions.badge', 'Sacred Craftsmanship')}
                    </Badge>
                    <Typography variant="h2" className="text-[#000080] tracking-tighter drop-shadow-sm">
                        {getTranslation(translations?.frontend, 'home.traditions.title', 'Living Traditions')}
                    </Typography>
                    <Typography variant="lead" className="max-w-3xl mx-auto text-[#000080]/70 italic font-medium">
                        {getTranslation(translations?.frontend, 'home.traditions.subtitle', "Sindh's identity is preserved in its crafts—proudly worn through millennia of history.")}
                    </Typography>
                </motion.div>

                <div className="grid md:grid-cols-2 gap-10 max-w-6xl mx-auto">
                    {/* Ajrak Card */}
                    <motion.div initial={{ opacity: 0, x: -40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ type: "spring", stiffness: 60, duration: 1 }}>
                        <Card className="overflow-hidden group hover:shadow-[0_40px_80px_-20px_rgba(136,8,8,0.2)] transition-all duration-700 border-0 bg-white shadow-xl rounded-[2rem] relative p-3">
                            <div className="aspect-[4/3] relative overflow-hidden rounded-[1.5rem] border border-gray-100">
                                <img
                                    src="/images/sindh/culture/ajrak-pattern.png"
                                    alt="Sindhi Ajrak Pattern"
                                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-[2000ms] saturate-[1.2]"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-[#880808]/60 via-transparent to-transparent opacity-80 group-hover:opacity-50 transition-opacity"></div>
                                <div className="absolute bottom-4 start-4">
                                    <Badge className="bg-white/10 backdrop-blur-md text-white border-white/20 font-semibold tracking-widest uppercase text-xs">Ancient Soul</Badge>
                                </div>
                            </div>
                            <CardHeader className="p-8 pb-3 text-start">
                                <Typography variant="h3" className="text-[#880808] tracking-tighter">
                                    {getTranslation(translations?.frontend, 'home.traditions.ajrak.title', 'The Sacred Ajrak')}
                                </Typography>
                            </CardHeader>
                            <CardContent className="px-8 pb-8 text-start">
                                <Typography variant="p" className="text-[#000080]/75 leading-relaxed mb-6 italic font-medium">
                                    {getTranslation(translations?.frontend, 'home.traditions.ajrak.desc', 'The Ajrak is a masterpiece of geometric precision—created through a 16-stage organic dyeing process that defines Sindhi pride.')}
                                </Typography>
                                <Button
                                    href={route('public.culture')}
                                    variant="link"
                                    icon={ArrowRight}
                                    iconPosition="right"
                                    className="text-[#880808] text-sm uppercase tracking-widest"
                                >
                                    {getTranslation(translations?.frontend, 'common.buttons.learn_more', 'Learn More')}
                                </Button>
                            </CardContent>
                        </Card>
                    </motion.div>

                    {/* Topi Card */}
                    <motion.div initial={{ opacity: 0, x: 40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ type: "spring", stiffness: 60, duration: 1, delay: 0.2 }}>
                        <Card className="overflow-hidden group hover:shadow-[0_40px_80px_-20px_rgba(0,0,128,0.2)] transition-all duration-700 border-0 bg-white shadow-xl rounded-[2rem] relative p-3">
                            <div className="aspect-[4/3] relative overflow-hidden rounded-[1.5rem] border border-gray-100">
                                <img
                                    src="/images/sindh/culture/sindhi-topi.png"
                                    alt="Sindhi Topi"
                                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-[2000ms] saturate-[1.2]"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-[#000080]/60 via-transparent to-transparent opacity-80 group-hover:opacity-50 transition-opacity"></div>
                                <div className="absolute bottom-4 start-4">
                                    <Badge className="bg-white/10 backdrop-blur-md text-white border-white/20 font-semibold tracking-widest uppercase text-xs">Hand-Crafted Crown</Badge>
                                </div>
                            </div>
                            <CardHeader className="p-8 pb-3 text-start">
                                <Typography variant="h3" className="text-[#000080] tracking-tighter">
                                    {getTranslation(translations?.frontend, 'home.traditions.topi.title', 'Sindhi Topi')}
                                </Typography>
                            </CardHeader>
                            <CardContent className="px-8 pb-8 text-start">
                                <Typography variant="p" className="text-[#000080]/75 leading-relaxed mb-6 italic font-medium">
                                    {getTranslation(translations?.frontend, 'home.traditions.topi.desc', 'Hand-embroidered with mirror work, the Sindhi Topi is an artistic crown worn with pride during cultural celebrations.')}
                                </Typography>
                                <Button
                                    href={route('public.culture')}
                                    variant="link"
                                    icon={ArrowRight}
                                    iconPosition="right"
                                    className="text-[#000080] font-semibold text-sm uppercase tracking-widest"
                                >
                                    {getTranslation(translations?.frontend, 'common.buttons.learn_more', 'Learn More')}
                                </Button>
                            </CardContent>
                        </Card>
                    </motion.div>
                </div>
            </div>
        </section>
    );
};

export default Traditions;
