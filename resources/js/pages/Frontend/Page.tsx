import React from 'react';
import { Head, usePage } from '@inertiajs/react';
import { useLanguage } from '@/contexts/LanguageContext';
import type { Language } from '@/types';
import { type SharedData } from '@/types';
import LanguageSwitcher from '@/components/Frontend/LanguageSwitcher';
import FontProvider from '@/components/Frontend/FontProvider';
import PageBuilderRenderer from '@/components/PageBuilderRenderer';
import { getTranslation } from '@/utils/translation';
import { AnimatedSection, FadeIn } from '@/components/Frontend/AnimatedSection';

interface Page {
  id: number;
  title: string;
  slug: string;
  status: string;
  created_at: string;
  updated_at: string;
}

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
  page: Page;
  pageBuilderData?: any;
  url: string;
  isPreview?: boolean;
}

export default function PageView({ page, pageBuilderData, url, isPreview = false }: Props) {
  // Get frontend settings and language data from global page props
  const { frontendSettings, translations = {} } = usePage<SharedData>().props;
  const { languages: ctxLanguages = [], currentLanguage: ctxCurrentLanguage } = useLanguage();
  const languages = ctxLanguages as Language[];
  const currentLanguage = ctxCurrentLanguage as Language | undefined;
  
  // Get font settings with fallbacks
  const fonts = frontendSettings?.fonts;
  const languageFonts = fonts?.language;
  const bodyFont = languageFonts?.body_font_family || fonts?.body_font_family || 'Arial, sans-serif';
  const headingFont = languageFonts?.heading_font_family || fonts?.heading_font_family || fonts?.default_font_family || 'Arial, sans-serif';
  
  // Get appearance settings
  const appearance = frontendSettings?.appearance;
  const siteName = appearance?.site_name || 'My Site';
  
  // Get SEO settings
  const seo = frontendSettings?.seo;
  const metaTitle = page.title || seo?.default_meta_title || siteName;
  const metaDescription = seo?.default_meta_description || '';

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
        
        <div className={`min-h-screen bg-white dark:bg-gray-900 font-frontend ${currentLanguage ? `lang-${currentLanguage.code}` : ''}`} 
             dir={currentLanguage?.direction || 'ltr'} 
             style={{ fontFamily: bodyFont }}>
          {/* Header with Language Switcher */}
          <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-center justify-between py-4">
                <div className="flex items-center space-x-3">
                  <h1 className="text-xl font-bold text-gray-900 dark:text-white" style={{ fontFamily: headingFont }}>
                    {siteName}
                  </h1>
                </div>
                
                {/* Language Switcher */}
                {languages && languages.length > 0 && currentLanguage && (
                  <LanguageSwitcher
                    languages={languages}
                    currentLanguage={currentLanguage}
                    translations={translations}
                  />
                )}
              </div>
            </div>
          </header>

          {/* Preview Banner */}
          {isPreview && (
            <div className="bg-yellow-500 text-yellow-900 px-4 py-2 text-center font-medium">
              <span className="flex items-center justify-center">
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                {getTranslation(translations?.frontend, 'preview_mode', 'Preview Mode - This is a draft version')}
              </span>
            </div>
          )}
          
          <AnimatedSection className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12" parallax={30}>
            <article className="prose prose-lg dark:prose-invert max-w-none">
              <FadeIn direction="up" delay={0.05}>
                <header className="mb-8">
                <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4" style={{ fontFamily: headingFont }}>
                  {page.title}
                </h1>
                
                <div className="flex items-center text-sm text-gray-600 dark:text-gray-400 space-x-4">
                  <span>{getTranslation(translations?.frontend, 'published', 'Published')}: {new Date(page.created_at).toLocaleDateString()}</span>
                  <span>{getTranslation(translations?.frontend, 'last_updated', 'Last updated')}: {new Date(page.updated_at).toLocaleDateString()}</span>
                  {isPreview && (
                    <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium">
                      {getTranslation(translations?.frontend, 'draft', 'Draft')}
                    </span>
                  )}
                </div>
                </header>
              </FadeIn>
              {/* Page Builder Content */}
              <FadeIn direction="up" delay={0.1}>
              <PageBuilderRenderer 
                pageBuilderData={pageBuilderData}
                fallbackContent={
                  <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-lg mb-8">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4" style={{ fontFamily: headingFont }}>
                      {getTranslation(translations?.frontend, 'page_content', 'Page Content')}
                    </h2>
                    <p className="text-gray-600 dark:text-gray-400">
                      {getTranslation(translations?.frontend, 'page_content_description', 'This is a sample page content. In a real implementation, this would display the actual page content from your CMS, including any page builder elements, rich text content, or custom fields.')}
                    </p>
                  </div>
                }
              />
              </FadeIn>

              <FadeIn direction="up" delay={0.15}>
                <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-2" style={{ fontFamily: headingFont }}>
                  {getTranslation(translations?.frontend, 'page_information', 'Page Information')}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium text-gray-700 dark:text-gray-300">{getTranslation(translations?.frontend, 'page_id', 'Page ID')}:</span>
                    <span className="ml-2 text-gray-600 dark:text-gray-400">{page.id}</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700 dark:text-gray-300">{getTranslation(translations?.frontend, 'slug', 'Slug')}:</span>
                    <span className="ml-2 text-gray-600 dark:text-gray-400">{page.slug}</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700 dark:text-gray-300">{getTranslation(translations?.frontend, 'status', 'Status')}:</span>
                    <span className="ml-2 text-gray-600 dark:text-gray-400 capitalize">{page.status}</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700 dark:text-gray-300">{getTranslation(translations?.frontend, 'url', 'URL')}:</span>
                    <span className="ml-2 text-gray-600 dark:text-gray-400">{url}</span>
                  </div>
                </div>
                </div>
              </FadeIn>
            </article>
          </AnimatedSection>
        </div>
      </>
    </FontProvider>
  );
} 