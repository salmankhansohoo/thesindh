import React from 'react';
import { type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import LanguageSwitcher from '@/components/Frontend/LanguageSwitcher';
import FontProvider from '@/components/Frontend/FontProvider';
import { getTranslation } from '@/utils/translation';
import { motion } from 'framer-motion';
import { 
    Layout, 
    FileText, 
    Palette, 
    Globe, 
    Users, 
    Settings, 
    ArrowRight, 
    Sparkles,
    Grid3X3,
    Layers,
    Zap,
    Shield,
    BarChart3,
    Smartphone,
    Monitor,
    Tablet
} from 'lucide-react';

interface FrontendSettings {
  fonts: {
    default_font_family: string;
    body_font_family: string;
    heading_font_family: string;
    language?: {
      default_font_family: string;
      body_font_family: string;
      heading_font_family: string;
    };
  };
  appearance: {
    site_name: string;
    site_description: string;
    site_logo: string;
    site_favicon: string;
    primary_color: string;
    secondary_color: string;
    accent_color: string;
    dark_mode_enabled: boolean;
    auto_dark_mode: boolean;
  };
  seo: {
    default_meta_title: string;
    default_meta_description: string;
    default_meta_keywords: string;
    google_analytics_id: string;
    facebook_pixel_id: string;
  };
}

interface Props {
  // frontendSettings is now available globally through usePage
}

export default function Welcome({}: Props) {
    const { auth, languages = [], currentLanguage, translations = {}, frontendSettings } = usePage<SharedData>().props;
    
    // Get font settings with fallbacks
    const fonts = frontendSettings?.fonts;
    const languageFonts = fonts?.language;
    const bodyFont = languageFonts?.body_font_family || fonts?.body_font_family || 'Arial, sans-serif';
    const headingFont = languageFonts?.heading_font_family || fonts?.heading_font_family || fonts?.default_font_family || 'Arial, sans-serif';
    
    // Get appearance settings
    const appearance = frontendSettings?.appearance;
    const siteName = appearance?.site_name || 'My Site';
    const siteDescription = appearance?.site_description || 'Welcome to our website';
    const primaryColor = appearance?.primary_color || '#3B82F6';
    
    // Get SEO settings
    const seo = frontendSettings?.seo;
    const metaTitle = seo?.default_meta_title || siteName;
    const metaDescription = seo?.default_meta_description || siteDescription;

    const features = [
        {
            icon: <Grid3X3 className="h-6 w-6" />,
            title: getTranslation(translations?.frontend, 'welcome.visual_page_builder', 'Visual Page Builder'),
            description: getTranslation(translations?.frontend, 'welcome.visual_page_builder_desc', 'Drag & drop interface with real-time preview and advanced components'),
            color: 'from-blue-500 to-cyan-500'
        },
        {
            icon: <Layers className="h-6 w-6" />,
            title: getTranslation(translations?.frontend, 'welcome.content_management', 'Content Management'),
            description: getTranslation(translations?.frontend, 'welcome.content_management_desc', 'Organize and manage all your content with powerful tools'),
            color: 'from-purple-500 to-pink-500'
        },
        {
            icon: <Globe className="h-6 w-6" />,
            title: getTranslation(translations?.frontend, 'welcome.multi_language', 'Multi-Language Support'),
            description: getTranslation(translations?.frontend, 'welcome.multi_language_desc', 'Create content in multiple languages with RTL support'),
            color: 'from-green-500 to-emerald-500'
        },
        {
            icon: <Palette className="h-6 w-6" />,
            title: getTranslation(translations?.frontend, 'welcome.theme_customization', 'Theme Customization'),
            description: getTranslation(translations?.frontend, 'welcome.theme_customization_desc', 'Customize colors, fonts, and layouts with ease'),
            color: 'from-orange-500 to-red-500'
        },
        {
            icon: <Zap className="h-6 w-6" />,
            title: getTranslation(translations?.frontend, 'welcome.performance', 'High Performance'),
            description: getTranslation(translations?.frontend, 'welcome.performance_desc', 'Optimized for speed with caching and CDN support'),
            color: 'from-yellow-500 to-orange-500'
        },
        {
            icon: <Shield className="h-6 w-6" />,
            title: getTranslation(translations?.frontend, 'welcome.security', 'Enterprise Security'),
            description: getTranslation(translations?.frontend, 'welcome.security_desc', 'Advanced security features and role-based access control'),
            color: 'from-indigo-500 to-purple-500'
        }
    ];

    const stats = [
        { label: getTranslation(translations?.frontend, 'welcome.pages_created', 'Pages Created'), value: '1,234' },
        { label: getTranslation(translations?.frontend, 'welcome.active_users', 'Active Users'), value: '5,678' },
        { label: getTranslation(translations?.frontend, 'welcome.languages_supported', 'Languages'), value: languages.length },
        { label: getTranslation(translations?.frontend, 'welcome.uptime', 'Uptime'), value: '99.9%' }
    ];

    return (
        <FontProvider>
            <>
                <Head title={metaTitle}>
                    <meta name="description" content={metaDescription} />
                    {seo?.google_analytics_id && (
                        <script async src={`https://www.googletagmanager.com/gtag/js?id=${seo.google_analytics_id}`}></script>
                    )}
                    {seo?.google_analytics_id && (
                        <script dangerouslySetInnerHTML={{
                            __html: `
                                window.dataLayer = window.dataLayer || [];
                                function gtag(){dataLayer.push(arguments);}
                                gtag('js', new Date());
                                gtag('config', '${seo.google_analytics_id}');
                            `
                        }} />
                    )}
                    {seo?.facebook_pixel_id && (
                        <script dangerouslySetInnerHTML={{
                            __html: `
                                !function(f,b,e,v,n,t,s)
                                {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
                                n.callMethod.apply(n,arguments):n.queue.push(arguments)};
                                if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
                                n.queue=[];t=b.createElement(e);t.async=!0;
                                t.src=v;s=b.getElementsByTagName(e)[0];
                                s.parentNode.insertBefore(t,s)}(window, document,'script',
                                'https://connect.facebook.net/en_US/fbevents.js');
                                fbq('init', '${seo.facebook_pixel_id}');
                                fbq('track', 'PageView');
                            `
                        }} />
                    )}
                </Head>
                <div className={`min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 font-frontend ${currentLanguage ? `lang-${currentLanguage.code}` : ''}`} dir={currentLanguage?.direction || 'ltr'} style={{ fontFamily: bodyFont }}>
                    {/* Header */}
                    <header className="relative z-10">
                        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                            <div className="flex items-center justify-between py-6">
                                {/* Logo */}
                                <motion.div
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ duration: 0.6 }}
                                    className="flex items-center space-x-3"
                                >
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 shadow-lg">
                                        <Layout className="h-6 w-6 text-white" />
                                    </div>
                                    <div>
                                        <h1 className="text-xl font-bold text-gray-900 dark:text-white" style={{ fontFamily: headingFont }}>
                                            {siteName}
                                        </h1>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                            {siteDescription}
                                        </p>
                                    </div>
                                </motion.div>

                                {/* Navigation */}
                                <div className="flex items-center space-x-4">
                                    {/* Language Switcher */}
                                    {languages && languages.length > 0 && currentLanguage && (
                                        <LanguageSwitcher
                                            languages={languages}
                                            currentLanguage={currentLanguage}
                                            translations={translations}
                                        />
                                    )}

                                    {/* Auth Links */}
                                    <div className="flex items-center space-x-3">
                                        {auth?.user ? (
                                            <Link
                                                href={route('admin.dashboard')}
                                                className="inline-flex items-center rounded-full bg-white/80 px-4 py-2 text-sm font-medium text-gray-700 shadow-lg backdrop-blur-sm transition-all hover:bg-white hover:shadow-xl dark:bg-gray-800/80 dark:text-gray-200 dark:hover:bg-gray-800"
                                            >
                                                <BarChart3 className="mr-2 h-4 w-4" />
                                                {getTranslation(translations?.frontend, 'dashboard', 'Dashboard')}
                                            </Link>
                                        ) : (
                                            <>
                                                <Link
                                                    href={route('login')}
                                                    className="inline-flex items-center rounded-full px-4 py-2 text-sm font-medium text-gray-700 transition-all hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
                                                >
                                                    {getTranslation(translations?.frontend, 'admin.user.login', 'Log in')}
                                                </Link>
                                                <Link
                                                    href={route('register')}
                                                    className="inline-flex items-center rounded-full bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2 text-sm font-medium text-white shadow-lg transition-all hover:shadow-xl"
                                                >
                                                    {getTranslation(translations?.frontend, 'admin.user.register', 'Get Started')}
                                                </Link>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </header>

                    {/* Hero Section */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 lg:py-20"
                    >
                        <div className="text-center">
                            <motion.div
                                initial={{ scale: 0.8, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ duration: 0.8, delay: 0.4 }}
                                className="mx-auto mb-8 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-r from-blue-600 to-purple-600 shadow-2xl"
                            >
                                <Sparkles className="h-10 w-10 text-white" />
                            </motion.div>
                            
                            <h1 className="mb-6 text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl lg:text-6xl dark:text-white" style={{ fontFamily: headingFont }}>
                                {getTranslation(translations?.frontend, 'welcome.hero_title', 'Build Amazing Websites')}
                                <span className="block bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                                    {getTranslation(translations?.frontend, 'welcome.hero_subtitle', 'With Visual Page Builder')}
                                </span>
                            </h1>
                            
                            <p className="mx-auto mb-8 max-w-2xl text-lg text-gray-600 dark:text-gray-300">
                                {getTranslation(translations?.frontend, 'welcome.hero_description', 'Create stunning websites with our advanced visual page builder. No coding required, just drag, drop, and publish.')}
                            </p>
                            
                            <div className="flex flex-col items-center justify-center space-y-4 sm:flex-row sm:space-x-4 sm:space-y-0">
                                <Link
                                    href={auth?.user ? route('admin.dashboard') : route('register')}
                                    className="inline-flex items-center rounded-full bg-gradient-to-r from-blue-600 to-purple-600 px-8 py-4 text-lg font-semibold text-white shadow-xl transition-all hover:shadow-2xl hover:scale-105"
                                >
                                    {getTranslation(translations?.frontend, 'welcome.start_building', 'Start Building')}
                                    <ArrowRight className="ml-2 h-5 w-5" />
                                </Link>
                                <button className="inline-flex items-center rounded-full border-2 border-gray-300 bg-white/80 px-8 py-4 text-lg font-semibold text-gray-700 backdrop-blur-sm transition-all hover:border-gray-400 hover:bg-white dark:border-gray-600 dark:bg-gray-800/80 dark:text-gray-200 dark:hover:border-gray-500 dark:hover:bg-gray-800">
                                    {getTranslation(translations?.frontend, 'welcome.watch_demo', 'Watch Demo')}
                                </button>
                            </div>
                        </div>
                    </motion.div>

                    {/* Stats Section */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.6 }}
                        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12"
                    >
                        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
                            {stats.map((stat, index) => (
                                <motion.div
                                    key={stat.label}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.6, delay: 0.8 + index * 0.1 }}
                                    className="text-center"
                                >
                                    <div className="text-3xl font-bold text-gray-900 dark:text-white">{stat.value}</div>
                                    <div className="text-sm text-gray-600 dark:text-gray-400">{stat.label}</div>
                                </motion.div>
                            ))}
                        </div>
                    </motion.div>

                    {/* Features Section */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.8 }}
                        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12"
                    >
                        <div className="text-center mb-12">
                            <h2 className="text-3xl font-bold text-gray-900 dark:text-white sm:text-4xl" style={{ fontFamily: headingFont }}>
                                {getTranslation(translations?.frontend, 'welcome.features_title', 'Powerful Features')}
                            </h2>
                            <p className="mt-4 text-lg text-gray-600 dark:text-gray-300">
                                {getTranslation(translations?.frontend, 'welcome.features_subtitle', 'Everything you need to create amazing content')}
                            </p>
                        </div>
                        
                        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
                            {features.map((feature, index) => (
                                <motion.div
                                    key={feature.title}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.6, delay: 1 + index * 0.1 }}
                                    className="group relative overflow-hidden rounded-2xl bg-white/80 p-8 shadow-xl backdrop-blur-sm transition-all hover:shadow-2xl hover:scale-105 dark:bg-gray-800/80"
                                >
                                    <div className={`mb-6 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-r ${feature.color} shadow-lg`}>
                                        {feature.icon}
                                    </div>
                                    <h3 className="mb-4 text-xl font-semibold text-gray-900 dark:text-white">
                                        {feature.title}
                                    </h3>
                                    <p className="text-gray-600 dark:text-gray-300">
                                        {feature.description}
                                    </p>
                                </motion.div>
                            ))}
                        </div>
                    </motion.div>

                    {/* Page Builder Preview */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 1.2 }}
                        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12"
                    >
                        <div className="rounded-2xl bg-white/80 p-8 shadow-2xl backdrop-blur-sm dark:bg-gray-800/80">
                            <div className="text-center mb-8">
                                <h2 className="text-3xl font-bold text-gray-900 dark:text-white" style={{ fontFamily: headingFont }}>
                                    {getTranslation(translations?.frontend, 'welcome.page_builder_title', 'Visual Page Builder')}
                                </h2>
                                <p className="mt-4 text-lg text-gray-600 dark:text-gray-300">
                                    {getTranslation(translations?.frontend, 'welcome.page_builder_desc', 'See how easy it is to create beautiful pages')}
                                </p>
                            </div>
                            
                            <div className="relative mx-auto max-w-4xl">
                                {/* Mock Page Builder Interface */}
                                <div className="rounded-xl border-2 border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900">
                                    {/* Toolbar */}
                                    <div className="mb-4 flex items-center justify-between rounded-lg bg-white p-3 shadow-sm dark:bg-gray-800">
                                        <div className="flex items-center space-x-2">
                                            <div className="h-3 w-3 rounded-full bg-red-500"></div>
                                            <div className="h-3 w-3 rounded-full bg-yellow-500"></div>
                                            <div className="h-3 w-3 rounded-full bg-green-500"></div>
                                        </div>
                                        <div className="text-sm text-gray-500 dark:text-gray-400">
                                            {getTranslation(translations?.frontend, 'welcome.page_builder_label', 'Page Builder')}
                                        </div>
                                    </div>
                                    
                                    {/* Canvas */}
                                    <div className="grid grid-cols-12 gap-4">
                                        {/* Sidebar */}
                                        <div className="col-span-3 rounded-lg bg-white p-4 shadow-sm dark:bg-gray-800">
                                            <div className="space-y-3">
                                                <div className="h-8 rounded bg-blue-100 dark:bg-blue-900"></div>
                                                <div className="h-8 rounded bg-green-100 dark:bg-green-900"></div>
                                                <div className="h-8 rounded bg-purple-100 dark:bg-purple-900"></div>
                                                <div className="h-8 rounded bg-orange-100 dark:bg-orange-900"></div>
                                            </div>
                                        </div>
                                        
                                        {/* Main Canvas */}
                                        <div className="col-span-9 rounded-lg bg-white p-6 shadow-sm dark:bg-gray-800">
                                            <div className="space-y-4">
                                                <div className="h-12 rounded-lg bg-gradient-to-r from-blue-500 to-purple-500"></div>
                                                <div className="grid grid-cols-2 gap-4">
                                                    <div className="h-20 rounded bg-gray-200 dark:bg-gray-700"></div>
                                                    <div className="h-20 rounded bg-gray-200 dark:bg-gray-700"></div>
                                                </div>
                                                <div className="h-16 rounded bg-gray-200 dark:bg-gray-700"></div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>

                    {/* Responsive Design Preview */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 1.4 }}
                        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12"
                    >
                        <div className="text-center mb-8">
                            <h2 className="text-3xl font-bold text-gray-900 dark:text-white" style={{ fontFamily: headingFont }}>
                                {getTranslation(translations?.frontend, 'welcome.responsive_title', 'Responsive Design')}
                            </h2>
                            <p className="mt-4 text-lg text-gray-600 dark:text-gray-300">
                                {getTranslation(translations?.frontend, 'welcome.responsive_desc', 'Perfect on all devices')}
                            </p>
                        </div>
                        
                        <div className="flex items-center justify-center space-x-8">
                            <motion.div
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ duration: 0.6, delay: 1.6 }}
                                className="text-center"
                            >
                                <div className="mx-auto mb-4 h-16 w-8 rounded-lg border-2 border-gray-300 bg-white p-1 dark:border-gray-600 dark:bg-gray-800">
                                    <div className="h-full w-full rounded bg-gradient-to-b from-blue-500 to-purple-500"></div>
                                </div>
                                <Smartphone className="mx-auto h-8 w-8 text-gray-400" />
                                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">Mobile</p>
                            </motion.div>
                            
                            <motion.div
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ duration: 0.6, delay: 1.7 }}
                                className="text-center"
                            >
                                <div className="mx-auto mb-4 h-12 w-16 rounded-lg border-2 border-gray-300 bg-white p-1 dark:border-gray-600 dark:bg-gray-800">
                                    <div className="h-full w-full rounded bg-gradient-to-b from-blue-500 to-purple-500"></div>
                                </div>
                                <Tablet className="mx-auto h-8 w-8 text-gray-400" />
                                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">Tablet</p>
                            </motion.div>
                            
                            <motion.div
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ duration: 0.6, delay: 1.8 }}
                                className="text-center"
                            >
                                <div className="mx-auto mb-4 h-10 w-20 rounded-lg border-2 border-gray-300 bg-white p-1 dark:border-gray-600 dark:bg-gray-800">
                                    <div className="h-full w-full rounded bg-gradient-to-b from-blue-500 to-purple-500"></div>
                                </div>
                                <Monitor className="mx-auto h-8 w-8 text-gray-400" />
                                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">Desktop</p>
                            </motion.div>
                        </div>
                    </motion.div>

                    {/* CTA Section */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 1.6 }}
                        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12"
                    >
                        <div className="rounded-2xl bg-gradient-to-r from-blue-600 to-purple-600 p-8 text-center text-white shadow-2xl">
                            <h2 className="mb-4 text-3xl font-bold" style={{ fontFamily: headingFont }}>
                                {getTranslation(translations?.frontend, 'welcome.cta_title', 'Ready to Get Started?')}
                            </h2>
                            <p className="mb-8 text-lg opacity-90">
                                {getTranslation(translations?.frontend, 'welcome.cta_desc', 'Join thousands of creators building amazing websites')}
                            </p>
                            <Link
                                href={auth?.user ? route('admin.dashboard') : route('register')}
                                className="inline-flex items-center rounded-full bg-white px-8 py-4 text-lg font-semibold text-blue-600 shadow-xl transition-all hover:shadow-2xl hover:scale-105"
                            >
                                {getTranslation(translations?.frontend, 'welcome.start_now', 'Start Building Now')}
                                <ArrowRight className="ml-2 h-5 w-5" />
                            </Link>
                        </div>
                    </motion.div>

                    {/* Footer */}
                    <footer className="border-t border-gray-200 bg-white/80 py-8 backdrop-blur-sm dark:border-gray-700 dark:bg-gray-800/80">
                        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                            <div className="text-center text-sm text-gray-600 dark:text-gray-400">
                                <p>
                                    {getTranslation(translations?.frontend, 'welcome.footer_text', '© 2024 ContentFlow. All rights reserved.')}
                                </p>
                            </div>
                        </div>
                    </footer>
                </div>
            </>
        </FontProvider>
    );
}
