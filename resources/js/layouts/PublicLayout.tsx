import { Link, usePage, Head } from '@inertiajs/react';
import { ReactNode } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { LanguageUpdater } from '@/contexts/InertiaLanguageProvider';
import FontProvider from '@/components/Frontend/FontProvider';
import Header from '@/components/Public/Header';
import Footer from '@/components/Public/Footer';
import ChatWidget from '@/components/Chat/ChatWidget';
import FloatingEditButton from '@/components/Staff/FloatingEditButton';
import type { SharedData } from '@/types';
import { Toaster } from 'sonner';

interface PublicLayoutProps {
    children: ReactNode;
    /** Per-page override: hide floating chat when true (still respects global chat setting). */
    chatWidgetSuppressed?: boolean;
    seo?: {
        title?: string;
        description?: string;
        image?: string;
        type?: string;
        keywords?: string;
        author?: string;
        published_at?: string;
    };
}

export default function PublicLayout({ children, seo: localSeo, chatWidgetSuppressed = false }: PublicLayoutProps) {
    const { currentLanguage: contextLanguage, direction: contextDirection } = useLanguage();
    const { translations, currentLanguage, frontendSettings, url } = usePage<SharedData>().props;
    const chatEnabled = frontendSettings?.chat_widget_enabled ?? true;
    
    // SEO Data logic
    const defaultSeo = frontendSettings?.seo;
    const siteName = frontendSettings?.appearance?.site_name || 'The Sindh';
    
    const seo = {
        title: localSeo?.title || defaultSeo?.default_meta_title || siteName,
        description: localSeo?.description || defaultSeo?.default_meta_description,
        keywords: localSeo?.keywords || defaultSeo?.default_meta_keywords,
        image: localSeo?.image || frontendSettings?.appearance?.site_logo,
        type: localSeo?.type || 'website',
        url: url,
    };

    // Use Inertia language if available, fallback to context
    const activeLanguage = currentLanguage || contextLanguage;
    const direction = activeLanguage?.is_rtl ? 'rtl' : 'ltr';

    return (
        <div
            className={`min-h-screen flex flex-col ${direction} ${activeLanguage ? `lang-${activeLanguage.code}` : ''} public-theme bg-[#EFEEDC] text-foreground`}
            dir={direction}
        >
            <Head>
                <title>{seo.title}</title>
                <meta name="description" content={seo.description} />
                {seo.keywords && <meta name="keywords" content={seo.keywords} />}
                
                {/* Open Graph / Facebook */}
                <meta property="og:type" content={seo.type} />
                <meta property="og:url" content={seo.url} />
                <meta property="og:title" content={seo.title} />
                <meta property="og:description" content={seo.description} />
                {seo.image && <meta property="og:image" content={seo.image} />}
                <meta property="og:site_name" content={siteName} />

                {/* Twitter */}
                <meta name="twitter:card" content="summary_large_image" />
                <meta name="twitter:url" content={seo.url} />
                <meta name="twitter:title" content={seo.title} />
                <meta name="twitter:description" content={seo.description} />
                {seo.image && <meta name="twitter:image" content={seo.image} />}

                {/* JSON-LD Structured Data */}
                {localSeo?.schema && (
                    <script type="application/ld+json">
                        {localSeo.schema}
                    </script>
                )}
            </Head>

            <LanguageUpdater />
            <FontProvider>
            <Header translations={translations} />

            {/* Main Content */}
            <main className="flex-1 bg-transparent">
                {children}
            </main>

            <Footer translations={translations} />
            
            {/* Staff Features */}
            <FloatingEditButton />
            
            {/* Chat / comments widget: global setting + optional per-page suppression (e.g. CMS content rules) */}
            {chatEnabled && !chatWidgetSuppressed && (
                <ChatWidget frontendTranslations={translations?.frontend as Record<string, unknown> | undefined} />
            )}

            <Toaster richColors position={direction === 'rtl' ? 'top-left' : 'top-right'} />
            </FontProvider>
        </div>
    );
}
