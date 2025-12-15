import { useState, useEffect } from 'react';
import { router } from '@inertiajs/react';
import { type Language } from '@/types';

interface UseLanguageOptions {
  languages: Language[];
  defaultLanguage?: Language;
  persistLanguage?: boolean;
  autoDetect?: boolean;
}

interface LanguageContext {
  currentLanguage: Language;
  availableLanguages: Language[];
  isRTL: boolean;
  changeLanguage: (language: Language | string) => void;
  getTranslation: (key: string, fallback?: string) => string;
  formatDate: (date: Date | string, options?: Intl.DateTimeFormatOptions) => string;
  formatNumber: (number: number, options?: Intl.NumberFormatOptions) => string;
  getCurrency: () => string;
  getDateFormat: () => string;
  getTimeFormat: () => string;
}

export function useLanguage(options: UseLanguageOptions): LanguageContext {
  const { 
    languages, 
    defaultLanguage, 
    persistLanguage = true, 
    autoDetect = true 
  } = options;

  const activeLanguages = languages.filter(lang => lang.is_active);
  const defaultLang = defaultLanguage || languages.find(lang => lang.is_default) || activeLanguages[0];

  const [currentLanguage, setCurrentLanguage] = useState<Language>(defaultLang);

  useEffect(() => {
    let detectedLanguage = defaultLang;

    // Try to get language from URL parameter
    const urlParams = new URLSearchParams(window.location.search);
    const langParam = urlParams.get('lang');
    
    if (langParam) {
      const urlLanguage = activeLanguages.find(lang => lang.code === langParam);
      if (urlLanguage) {
        detectedLanguage = urlLanguage;
      }
    } 
    // Try to get from localStorage if persistence is enabled
    else if (persistLanguage) {
      const savedLang = localStorage.getItem('selected_language');
      if (savedLang) {
        const savedLanguage = activeLanguages.find(lang => lang.code === savedLang);
        if (savedLanguage) {
          detectedLanguage = savedLanguage;
        }
      }
    }
    // Auto-detect from browser if enabled
    else if (autoDetect) {
      const browserLang = navigator.language.split('-')[0];
      const browserLanguage = activeLanguages.find(lang => lang.code === browserLang);
      if (browserLanguage) {
        detectedLanguage = browserLanguage;
      }
    }

    setCurrentLanguage(detectedLanguage);

    // Update document direction
    document.documentElement.dir = detectedLanguage.is_rtl ? 'rtl' : 'ltr';
    document.documentElement.lang = detectedLanguage.code;

    // Save to localStorage if persistence is enabled
    if (persistLanguage) {
      localStorage.setItem('selected_language', detectedLanguage.code);
    }
  }, [languages, defaultLang, persistLanguage, autoDetect]);

  const changeLanguage = (language: Language | string) => {
    const targetLanguage = typeof language === 'string' 
      ? activeLanguages.find(lang => lang.code === language)
      : language;

    if (!targetLanguage || targetLanguage.code === currentLanguage.code) {
      return;
    }

    setCurrentLanguage(targetLanguage);

    // Update document direction and language
    document.documentElement.dir = targetLanguage.is_rtl ? 'rtl' : 'ltr';
    document.documentElement.lang = targetLanguage.code;

    // Save to localStorage if persistence is enabled
    if (persistLanguage) {
      localStorage.setItem('selected_language', targetLanguage.code);
    }

    // Update URL parameter and reload if needed
    const url = new URL(window.location.href);
    url.searchParams.set('lang', targetLanguage.code);
    
    router.get(url.toString(), {}, {
      preserveState: false,
      preserveScroll: true,
    });
  };

  const getTranslation = (key: string, fallback?: string): string => {
    // This would integrate with your translation system
    // For now, return the fallback or key
    return fallback || key;
  };

  const formatDate = (date: Date | string, options?: Intl.DateTimeFormatOptions): string => {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const locale = currentLanguage.locale || currentLanguage.code;
    
    const defaultOptions: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    };

    // Use custom date format from language metadata if available
    if (currentLanguage.metadata?.date_format) {
      // This would need to be converted from the stored format to Intl options
      // For now, use the provided options or defaults
    }

    return new Intl.DateTimeFormat(locale, { ...defaultOptions, ...options }).format(dateObj);
  };

  const formatNumber = (number: number, options?: Intl.NumberFormatOptions): string => {
    const locale = currentLanguage.locale || currentLanguage.code;
    return new Intl.NumberFormat(locale, options).format(number);
  };

  const getCurrency = (): string => {
    return currentLanguage.metadata?.currency || 'USD';
  };

  const getDateFormat = (): string => {
    return currentLanguage.metadata?.date_format || 'MM/DD/YYYY';
  };

  const getTimeFormat = (): string => {
    return currentLanguage.metadata?.time_format || 'HH:mm';
  };

  return {
    currentLanguage,
    availableLanguages: activeLanguages,
    isRTL: currentLanguage.is_rtl,
    changeLanguage,
    getTranslation,
    formatDate,
    formatNumber,
    getCurrency,
    getDateFormat,
    getTimeFormat,
  };
}

// Hook for RTL-aware styling
export function useRTL() {
  const [isRTL, setIsRTL] = useState(false);

  useEffect(() => {
    const checkRTL = () => {
      const dir = document.documentElement.dir;
      setIsRTL(dir === 'rtl');
    };

    checkRTL();

    // Watch for changes
    const observer = new MutationObserver(checkRTL);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['dir'],
    });

    return () => observer.disconnect();
  }, []);

  const getRTLClass = (ltrClass: string, rtlClass: string): string => {
    return isRTL ? rtlClass : ltrClass;
  };

  const getRTLStyle = (ltrStyle: React.CSSProperties, rtlStyle: React.CSSProperties): React.CSSProperties => {
    return isRTL ? rtlStyle : ltrStyle;
  };

  return {
    isRTL,
    getRTLClass,
    getRTLStyle,
  };
}
