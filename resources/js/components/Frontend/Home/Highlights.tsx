import React from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Typography } from '@/components/Frontend/Typography';
import { getTranslation } from '@/utils/translation';

interface HighlightsProps {
    translations: any;
}

export const Highlights: React.FC<HighlightsProps> = ({ translations }) => {
    const highlights = [
        {
            title: getTranslation(translations?.frontend, 'home.highlights.mohenjo.title', 'Mohenjo-daro'),
            description: getTranslation(translations?.frontend, 'home.highlights.mohenjo.desc', 'UNESCO World Heritage Site - Ancient Indus Valley Civilization'),
            image: '/images/sindh/history/mohenjo-daro.png',
            tag: getTranslation(translations?.frontend, 'home.tags.historical', 'Historical')
        },
        {
            title: getTranslation(translations?.frontend, 'home.highlights.indus.title', 'Indus Valley Civilization'),
            description: getTranslation(translations?.frontend, 'home.highlights.indus.desc', 'Cradle of ancient civilization along the mighty Indus River'),
            image: '/images/sindh/history/indus-valley.png',
            tag: getTranslation(translations?.frontend, 'home.tags.historical', 'Historical')
        },
        {
            title: getTranslation(translations?.frontend, 'home.highlights.culture.title', 'Sindhi Culture'),
            description: getTranslation(translations?.frontend, 'home.highlights.culture.desc', 'Rich traditions, Sufi music, and vibrant festivals'),
            image: '/images/sindh/homepage/cultural-celebration.png',
            tag: getTranslation(translations?.frontend, 'home.tags.cultural', 'Cultural')
        }
    ];

    return (
        <section className="bg-muted/30 py-32 overflow-hidden">
            <div className="container mx-auto px-4 text-center">
                <motion.div 
                    className="max-w-4xl mx-auto mb-16 space-y-4"
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                >
                    <Typography variant="h2" className="text-4xl md:text-5xl font-bold mb-4">
                        {getTranslation(translations?.frontend, 'home.highlights.title', 'Featured Highlights')}
                    </Typography>
                    <Typography variant="lead" className="text-muted-foreground italic font-medium">
                        {getTranslation(translations?.frontend, 'home.highlights.subtitle', 'From ancient wonders to living traditions')}
                    </Typography>
                </motion.div>

                <div className="grid md:grid-cols-3 gap-8 mt-12">
                    {highlights.map((highlight, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, amount: 0.2 }}
                            transition={{ duration: 0.55, delay: index * 0.1 }}
                        >
                            <Card className="overflow-hidden group hover:shadow-2xl transition-all duration-700 border-0 rounded-[2rem] bg-white shadow-xl py-0">
                                <div className="aspect-video relative overflow-hidden bg-muted">
                                    <img
                                        src={highlight.image}
                                        alt={highlight.title}
                                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                                    <div className="absolute top-4 start-4">
                                        <Badge variant="secondary" className="bg-[#DAA520] text-white backdrop-blur-md border-0 rounded-lg">{highlight.tag}</Badge>
                                    </div>
                                </div>
                                <CardContent className="p-8 space-y-4 text-start">
                                    <Typography variant="h3" className="text-2xl font-bold tracking-tight">{highlight.title}</Typography>
                                    <Typography variant="p" className="text-muted-foreground leading-relaxed italic">{highlight.description}</Typography>
                                </CardContent>
                            </Card>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default Highlights;
