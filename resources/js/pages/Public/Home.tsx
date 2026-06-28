import { Head, usePage } from '@inertiajs/react';
import PublicLayout from '@/layouts/PublicLayout';
import FontProvider from '@/components/Frontend/FontProvider';
import { getTranslation } from '@/utils/translation';
import { type SharedData } from '@/types';

// Import modular components
import Hero from '@/components/Frontend/Home/Hero';
import WhySindh from '@/components/Frontend/Home/WhySindh';
import Stats from '@/components/Frontend/Home/Stats';
import Heritage from '@/components/Frontend/Home/Heritage';
import Traditions from '@/components/Frontend/Home/Traditions';
import DiscoverSindh from '@/components/Frontend/Home/DiscoverSindh';
import Highlights from '@/components/Frontend/Home/Highlights';
import CTA from '@/components/Frontend/Home/CTA';

interface HomeProps {
    featuredBlogs?: any[];
    stats?: {
        historicalSites: number;
        culturalFestivals: number;
        geographicalWonders?: number;
        articles?: number;
        languages: number;
        population: string;
    };
    recentContent?: {
        history: any[];
        culture: any[];
    };
}

export default function Home({ featuredBlogs = [], stats, recentContent }: HomeProps) {
    const { translations, currentLanguage } = usePage<SharedData>().props;

    const defaultStats = {
        historicalSites: stats?.historicalSites || 50,
        culturalFestivals: stats?.culturalFestivals || 25,
        geographicalWonders: stats?.geographicalWonders || 10,
        articles: stats?.articles || 100,
    };

    return (
        <FontProvider>
            <PublicLayout>
                <Head title={getTranslation(translations?.frontend, 'home.title', 'Home - Discover Sindh')} />

                {/* Hero Section */}
                <Hero translations={translations} />

                {/* Why Sindh Matters Section */}
                <WhySindh translations={translations} />

                {/* Numerical Facts Stats Section */}
                <Stats stats={defaultStats} translations={translations} currentLanguage={currentLanguage} />

                {/* Ancient Heritage (Mohenjo-daro) Section */}
                <Heritage translations={translations} />

                {/* Living Traditions (Ajrak & Topi) Section */}
                <Traditions translations={translations} />

                {/* Main Pillars Navigation Section */}
                <DiscoverSindh translations={translations} />

                {/* Featured Content Highlights Section */}
                <Highlights translations={translations} />

                {/* Final Call to Action Section */}
                <CTA translations={translations} />
            </PublicLayout>
        </FontProvider>
    );
}
