import { usePage, Head } from '@inertiajs/react';
import { lazy, ReactNode, Suspense, useMemo } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useLightThemeLock } from '@/hooks/use-appearance';
import { LanguageUpdater } from '@/contexts/InertiaLanguageProvider';
import Header from '@/components/Public/Header';
import Footer from '@/components/Public/Footer';
import FloatingEditButton from '@/components/Staff/FloatingEditButton';
import type { PageSeoProps, SharedData } from '@/types';
import { Toaster } from 'sonner';
import { MotionConfig } from 'framer-motion';

// Loaded only when chat is switched on, so pages without chat don't download it (or axios).
const ChatWidget = lazy(() => import('@/components/Chat/ChatWidget'));

interface PublicLayoutProps {
    children: ReactNode;
    /** Per-page override: hide floating chat when true (still respects global chat setting). */
    chatWidgetSuppressed?: boolean;
    seo?: PageSeoProps;
}

function absoluteUrl(path: string | undefined, fallback: string): string {
    if (!path) return fallback;
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    if (typeof window !== 'undefined') {
        return `${window.location.origin}${path.startsWith('/') ? path : `/${path}`}`;
    }
    return path;
}

export default function PublicLayout({ children, seo: localSeo, chatWidgetSuppressed = false }: PublicLayoutProps) {
    useLightThemeLock();
    const { currentLanguage: contextLanguage, direction: contextDirection } = useLanguage();
    const { translations, currentLanguage, frontendSettings, url, languages } = usePage<SharedData>().props;
    const chatEnabled = frontendSettings?.chat_widget_enabled ?? true;

    const defaultSeo = frontendSettings?.seo;
    const siteName = frontendSettings?.appearance?.site_name || 'The Sindh';
    const pageUrl = localSeo?.url || url;

    const seo = useMemo(() => ({
        title: localSeo?.title || defaultSeo?.default_meta_title || siteName,
        description: localSeo?.description || defaultSeo?.default_meta_description || '',
        keywords: localSeo?.keywords || defaultSeo?.default_meta_keywords,
        image: absoluteUrl(localSeo?.image || frontendSettings?.appearance?.site_logo, ''),
        type: localSeo?.type || 'website',
        url: pageUrl,
        author: localSeo?.author,
        published_at: localSeo?.published_at,
        modified_at: localSeo?.modified_at,
        robots: localSeo?.robots,
    }), [localSeo, defaultSeo, siteName, pageUrl, frontendSettings?.appearance?.site_logo]);

    const activeLanguage = currentLanguage || contextLanguage;
    const direction = activeLanguage?.is_rtl ? 'rtl' : 'ltr';
    const locale = activeLanguage?.locale || activeLanguage?.code || 'en';

    const frontendLanguages = (languages ?? []).filter((l) => l.is_frontend_active);

    const gaId = defaultSeo?.google_analytics_id;
    const pixelId = defaultSeo?.facebook_pixel_id;

    return (
        <div
            className={`min-h-screen flex flex-col ${direction} ${activeLanguage ? `lang-${activeLanguage.code}` : ''} public-theme bg-background text-foreground antialiased`}
            dir={direction}
        >
            <Head>
                <title>{seo.title}</title>
                {seo.description && <meta name="description" content={seo.description} />}
                {seo.keywords && <meta name="keywords" content={seo.keywords} />}
                {seo.robots && <meta name="robots" content={seo.robots} />}
                <link rel="canonical" href={seo.url} />

                {/* hreflang for multilingual Sindh content */}
                {frontendLanguages.map((lang) => (
                    <link
                        key={lang.code}
                        rel="alternate"
                        hrefLang={lang.locale || lang.code}
                        href={`${seo.url}${seo.url.includes('?') ? '&' : '?'}lang=${lang.code}`}
                    />
                ))}
                <link rel="alternate" hrefLang="x-default" href={seo.url} />

                <meta property="og:locale" content={locale.replace('-', '_')} />
                <meta property="og:type" content={seo.type} />
                <meta property="og:url" content={seo.url} />
                <meta property="og:title" content={seo.title} />
                {seo.description && <meta property="og:description" content={seo.description} />}
                {seo.image && <meta property="og:image" content={seo.image} />}
                <meta property="og:site_name" content={siteName} />

                {seo.type === 'article' && seo.published_at && (
                    <meta property="article:published_time" content={seo.published_at} />
                )}
                {seo.type === 'article' && seo.modified_at && (
                    <meta property="article:modified_time" content={seo.modified_at} />
                )}
                {seo.type === 'article' && seo.author && (
                    <meta property="article:author" content={seo.author} />
                )}

                <meta name="twitter:card" content="summary_large_image" />
                <meta name="twitter:url" content={seo.url} />
                <meta name="twitter:title" content={seo.title} />
                {seo.description && <meta name="twitter:description" content={seo.description} />}
                {seo.image && <meta name="twitter:image" content={seo.image} />}

                {localSeo?.schema && (
                    <script type="application/ld+json">{localSeo.schema}</script>
                )}

                {gaId && <script async src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} />}
                {gaId && (
                    <script>
                        {`
                            window.dataLayer = window.dataLayer || [];
                            function gtag(){dataLayer.push(arguments);}
                            gtag('js', new Date());
                            gtag('config', '${gaId}');
                        `}
                    </script>
                )}
                {pixelId && (
                    <script>
                        {`
                            !function(f,b,e,v,n,t,s)
                            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
                            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
                            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
                            n.queue=[];t=b.createElement(e);t.async=!0;
                            t.src=v;s=b.getElementsByTagName(e)[0];
                            s.parentNode.insertBefore(t,s)}(window, document,'script',
                            'https://connect.facebook.net/en_US/fbevents.js');
                            fbq('init', '${pixelId}');
                            fbq('track', 'PageView');
                        `}
                    </script>
                )}
            </Head>

            <LanguageUpdater />
            <MotionConfig reducedMotion="user">
            <Header translations={translations} />

            <main id="main-content" tabIndex={-1} className="flex-1 bg-transparent focus:outline-none">
                {children}
            </main>

            <Footer translations={translations} />

            <FloatingEditButton />

            {chatEnabled && !chatWidgetSuppressed && (
                <Suspense fallback={null}>
                    <ChatWidget frontendTranslations={translations?.frontend as Record<string, unknown> | undefined} />
                </Suspense>
            )}

            <Toaster richColors position={direction === 'rtl' ? 'top-left' : 'top-right'} />
            </MotionConfig>
        </div>
    );
}
