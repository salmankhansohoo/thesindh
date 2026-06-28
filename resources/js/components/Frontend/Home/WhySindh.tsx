import React from 'react';
import { motion } from 'framer-motion';
import { Landmark, Heart, Droplets, Building2 } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Typography } from '@/components/Frontend/Typography';
import { getTranslation } from '@/utils/translation';

interface WhySindhProps {
    translations: any;
}

export const WhySindh: React.FC<WhySindhProps> = ({ translations }) => {
    const whyItems = [
        {
            icon: Landmark,
            title: getTranslation(translations?.frontend, 'home.why.ancient.title', 'Ancient Marvel'),
            desc: getTranslation(translations?.frontend, 'home.why.ancient.desc', 'Home to Mohenjo-daro, one of the world\'s earliest major cities (2500 BCE) with advanced drainage systems and urban planning.'),
            accent: "#000080"
        },
        {
            icon: Heart,
            title: getTranslation(translations?.frontend, 'home.why.sufi.title', 'Sufi Heritage'),
            desc: getTranslation(translations?.frontend, 'home.why.sufi.desc', 'The land of Shah Abdul Latif Bhittai, where Sufi poetry and music promote messages of love, tolerance, and spiritual enlightenment.'),
            accent: "#880808"
        },
        {
            icon: Droplets,
            title: getTranslation(translations?.frontend, 'home.why.indus.title', 'River of Life'),
            desc: getTranslation(translations?.frontend, 'home.why.indus.desc', 'The mighty Indus River sustains civilizations for over 5,000 years and remains the agricultural lifeline of the region.'),
            accent: "#000080"
        },
        {
            icon: Building2,
            title: getTranslation(translations?.frontend, 'home.why.modern.title', 'Modern Hub'),
            desc: getTranslation(translations?.frontend, 'home.why.modern.desc', 'Karachi, the economic engine of Pakistan, serves as a bridge between ancient heritage and contemporary progress.'),
            accent: "#DAA520"
        }
    ];

    return (
        <section className="container mx-auto px-4 py-24 bg-[#F5F5DC] relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-[#DAA520]/5 rounded-full blur-3xl -z-10 translate-x-1/2 -translate-y-1/2"></div>
            
            <motion.div 
                className="max-w-5xl mx-auto mb-20 text-center"
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.7 }}
            >
                <Badge variant="outline" className="mb-6 px-6 py-2 border-[#000080]/20 text-[#000080]/60 uppercase tracking-[0.3em] text-md font-bold rounded-lg">
                    {getTranslation(translations?.frontend, 'home.why.badge', 'Legacy of Grace')}
                </Badge>
                <Typography variant="h2" className="text-4xl md:text-6xl font-bold mb-8 text-[#000080] tracking-tight">
                    {getTranslation(translations?.frontend, 'home.why.title', 'Why Sindh Matters')}
                </Typography>
                <Typography variant="lead" className="text-[#000080]/70 max-w-4xl mx-auto italic lowercase first-letter:uppercase">
                    {getTranslation(translations?.frontend, 'home.why.subtitle', 'A living testament to human journey—from ancient urban planning to modern cultural resilience.')}
                </Typography>
            </motion.div>

            <div className="grid md:grid-cols-2 gap-10">
                {whyItems.map((item, i) => (
                    <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.5, delay: i * 0.1 }}
                    >
                        <Card className="group hover:shadow-[0_40px_80px_-15px_rgba(0,0,128,0.12)] transition-all duration-700 border-0 bg-white/50 backdrop-blur-xl overflow-hidden rounded-[2.5rem] border border-white/30">
                            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-transparent via-[#DAA520] to-transparent transform scale-x-0 group-hover:scale-x-100 transition-transform duration-1000"></div>
                            <CardHeader className="p-10 pb-4">
                                <div className="w-20 h-20 rounded-lg bg-[#000080]/5 flex items-center justify-center mb-6 group-hover:rotate-6 group-hover:scale-110 transition-all duration-500 shadow-sm border border-[#000080]/10">
                                    <item.icon className="h-10 w-10" style={{ color: item.accent }} />
                                </div>
                                <Typography variant="h3" className="text-3xl font-bold leading-tight text-[#000080]">
                                    {item.title}
                                </Typography>
                            </CardHeader>
                            <CardContent className="px-10 pb-10">
                                <Typography variant="p" className="text-[#000080]/70 leading-relaxed text-lg font-medium">
                                    {item.desc}
                                </Typography>
                            </CardContent>
                        </Card>
                    </motion.div>
                ))}
            </div>
        </section>
    );
};

export default WhySindh;
