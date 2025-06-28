import React, { createContext, useContext, useEffect, useState } from 'react';
import { type Language } from '@/types';

interface LanguageContextType {
  currentLanguage: Language;
  availableLanguages: Language[];
  isRTL: boolean;
  changeLanguage: (language: Language | string) => void;
  formatDate: (date: Date | string, options?: Intl.DateTimeFormatOptions) => string;
  formatNumber: (number: number, options?: Intl.NumberFormatOptions) => string;
  getCurrency: () => string;
  getDateFormat: () => string;
  getTimeFormat: () => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

interface LanguageProviderProps {
  children: React.ReactNode;
  languages: Language[];
  initialLanguage?: Language;
  persistLanguage?: boolean;
  autoDetect?: boolean;
}

export function LanguageProvider({
  children,
  languages,
  initialLanguage,
  persistLanguage = true,
  autoDetect = true,
}: LanguageProviderProps) {
  const activeLanguages = languages.filter(lang => lang.is_active);
  const defaultLanguage = initialLanguage || languages.find(lang => lang.is_default) || activeLanguages[0];

  const [currentLanguage, setCurrentLanguage] = useState<Language>(defaultLanguage);

  useEffect(() => {
    let detectedLanguage = defaultLanguage;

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
    updateDocumentLanguage(detectedLanguage);

    // Save to localStorage if persistence is enabled
    if (persistLanguage) {
      localStorage.setItem('selected_language', detectedLanguage.code);
    }
  }, [languages, defaultLanguage, persistLanguage, autoDetect]);

  const updateDocumentLanguage = (language: Language) => {
    // Update document direction and language
    document.documentElement.dir = language.is_rtl ? 'rtl' : 'ltr';
    document.documentElement.lang = language.code;

    // Add language-specific classes to body for CSS targeting
    const body = document.body;
    body.classList.remove(...Array.from(body.classList).filter(cls => cls.startsWith('lang-')));
    body.classList.add(`lang-${language.code}`);
    
    if (language.is_rtl) {
      body.classList.add('rtl');
      body.classList.remove('ltr');
    } else {
      body.classList.add('ltr');
      body.classList.remove('rtl');
    }

    // Update CSS custom properties for RTL support
    const root = document.documentElement;
    root.style.setProperty('--direction', language.is_rtl ? 'rtl' : 'ltr');
    root.style.setProperty('--text-align-start', language.is_rtl ? 'right' : 'left');
    root.style.setProperty('--text-align-end', language.is_rtl ? 'left' : 'right');
    root.style.setProperty('--margin-start', language.is_rtl ? 'margin-right' : 'margin-left');
    root.style.setProperty('--margin-end', language.is_rtl ? 'margin-left' : 'margin-right');
    root.style.setProperty('--padding-start', language.is_rtl ? 'padding-right' : 'padding-left');
    root.style.setProperty('--padding-end', language.is_rtl ? 'padding-left' : 'padding-right');
  };

  const changeLanguage = (language: Language | string) => {
    const targetLanguage = typeof language === 'string' 
      ? activeLanguages.find(lang => lang.code === language)
      : language;

    if (!targetLanguage || targetLanguage.code === currentLanguage.code) {
      return;
    }

    setCurrentLanguage(targetLanguage);
    updateDocumentLanguage(targetLanguage);

    // Save to localStorage if persistence is enabled
    if (persistLanguage) {
      localStorage.setItem('selected_language', targetLanguage.code);
    }

    // Dispatch custom event for other components to listen
    window.dispatchEvent(new CustomEvent('languageChanged', { 
      detail: { 
        language: targetLanguage,
        previousLanguage: currentLanguage 
      } 
    }));
  };

  const formatDate = (date: Date | string, options?: Intl.DateTimeFormatOptions): string => {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const locale = currentLanguage.locale || currentLanguage.code;
    
    const defaultOptions: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    };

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

  const contextValue: LanguageContextType = {
    currentLanguage,
    availableLanguages: activeLanguages,
    isRTL: currentLanguage.is_rtl,
    changeLanguage,
    formatDate,
    formatNumber,
    getCurrency,
    getDateFormat,
    getTimeFormat,
  };

  return (
    <LanguageContext.Provider value={contextValue}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguageContext(): LanguageContextType {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguageContext must be used within a LanguageProvider');
  }
  return context;
}

// Higher-order component for wrapping components with language context
export function withLanguage<P extends object>(
  Component: React.ComponentType<P>
): React.ComponentType<P & { languages?: Language[] }> {
  return function LanguageWrappedComponent({ languages = [], ...props }: P & { languages?: Language[] }) {
    if (languages.length === 0) {
      // If no languages provided, just render the component without language context
      return <Component {...(props as P)} />;
    }

    return (
      <LanguageProvider languages={languages}>
        <Component {...(props as P)} />
      </LanguageProvider>
    );
  };
}
