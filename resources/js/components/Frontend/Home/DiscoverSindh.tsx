import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, MapPin, Heart, Landmark } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Typography } from '@/components/Frontend/Typography';
import { Button } from '@/Components/Frontend/Button';
import { getTranslation } from '@/utils/translation';

interface DiscoverSindhProps {
    translations: any;
}

export const DiscoverSindh: React.FC<DiscoverSindhProps> = ({ translations }) => {
    const features = [
        {
            icon: Landmark,
            title: getTranslation(translations?.frontend, 'home.features.history.title', 'Rich History'),
            description: getTranslation(translations?.frontend, 'home.features.history.desc', 'Explore thousands of years of civilization, from the Indus Valley to modern times'),
            href: route('public.history'),
            color: 'from-[#000080] via-[#1e1e9c] to-[#2e1065]',
            textColor: 'text-[#000080]',
        },
        {
            icon: Heart,
            title: getTranslation(translations?.frontend, 'home.features.culture.title', 'Vibrant Culture'),
            description: getTranslation(translations?.frontend, 'home.features.culture.desc', 'Experience the music, art, festivals, and traditions that define Sindhi identity'),
            href: route('public.culture'),
            color: 'from-[#880808] via-[#a80a0a] to-[#880808]/80',
            textColor: 'text-[#880808]',
        },
        {
            icon: MapPin,
            title: getTranslation(translations?.frontend, 'home.features.geography.title', 'Diverse Geography'),
            description: getTranslation(translations?.frontend, 'home.features.geography.desc', 'From the mighty Indus River to the Thar Desert and Arabian Sea coastline'),
            href: route('public.geography'),
            color: 'from-[#DAA520] via-[#f5cc00] to-[#DAA520]/80',
            textColor: 'text-[#DAA520]',
        }
    ];

    return (
        <section className="container mx-auto px-4 py-20 relative">
            <motion.div 
                className="max-w-4xl mx-auto space-y-5 mb-14 text-center"
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
            >
                <Badge variant="outline" className="px-6 py-2 border-[#000080]/20 text-[#000080] font-semibold uppercase tracking-widest text-xs rounded-lg">
                    {getTranslation(translations?.frontend, 'home.features.badge', 'Explore Sindh')}
                </Badge>
                <Typography variant="h2" className="text-[#000080] leading-tight tracking-tighter">
                    {getTranslation(translations?.frontend, 'home.features.title', 'Discover Sindh')}
                </Typography>
                <Typography variant="lead" className="max-w-3xl mx-auto text-[#000080]/60 italic font-medium">
                    {getTranslation(translations?.frontend, 'home.features.subtitle', 'A journey through time, culture, and mystical landscapes.')}
                </Typography>
            </motion.div>

            <div className="grid md:grid-cols-3 gap-6">
                {features.map((feature, index) => (
                    <motion.div
                        key={index}
                        initial={{ opacity: 0, scale: 0.95 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ type: "spring", stiffness: 100, delay: index * 0.1 }}
                    >
                        <Card className="h-full border border-gray-100/50 hover:border-transparent hover:shadow-[0_30px_60px_-15px_rgba(0,0,0,0.12)] transition-all duration-500 overflow-hidden rounded-[2rem] bg-white relative p-2">
                            <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${feature.color} transform origin-left opacity-0 group-hover:opacity-100 transition-opacity duration-500`}></div>
                            <CardContent className="p-8 space-y-5 relative z-10">
                                <div className={`w-16 h-16 rounded-lg bg-gradient-to-br ${feature.color} flex items-center justify-center shadow-lg border border-white/20 group-hover:rotate-6 group-hover:scale-110 transition-all duration-500`}>
                                    <feature.icon className="h-8 w-8 text-white" />
                                </div>
                                <div className="space-y-3">
                                    <Typography variant="h3" className="text-gray-900 tracking-tight">
                                        {feature.title}
                                    </Typography>
                                    <Typography variant="p" className="text-gray-600 leading-relaxed italic font-medium">
                                        {feature.description}
                                    </Typography>
                                </div>
                                <Button
                                    href={feature.href}
                                    variant="link"
                                    icon={ArrowRight}
                                    iconPosition="right"
                                    className={`${feature.textColor} font-semibold text-sm uppercase tracking-widest mt-2`}
                                >
                                    {getTranslation(translations?.frontend, 'common.buttons.learn_more', 'Explore Section')}
                                </Button>
                            </CardContent>
                        </Card>
                    </motion.div>
                ))}
            </div>
        </section>
    );
};

export default DiscoverSindh;
