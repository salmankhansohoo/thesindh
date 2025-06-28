import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

interface Language {
    id: number;
    name: string;
    code: string;
    direction: 'ltr' | 'rtl';
    is_active: boolean;
    is_default: boolean;
    is_rtl: boolean;
    flag_icon?: string;
}

interface LanguageContextType {
    currentLanguage: Language | null;
    languages: Language[];
    direction: 'ltr' | 'rtl';
    isRtl: boolean;
    switchLanguage: (langCode: string) => Promise<void>;
    translate: (key: string, fallback?: string, replacements?: Record<string, string>) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

interface LanguageProviderProps {
    children: ReactNode;
    initialLanguage?: Language | null;
    initialLanguages?: Language[];
    initialTranslations?: Record<string, string>;
}

export function LanguageProvider({
    children,
    initialLanguage,
    initialLanguages = [],
    initialTranslations = {}
}: LanguageProviderProps) {
    const [currentLanguage, setCurrentLanguage] = useState<Language | null>(initialLanguage || null);
    const [languages, setLanguages] = useState<Language[]>(initialLanguages);
    const [direction, setDirection] = useState<'ltr' | 'rtl'>(initialLanguage?.direction || 'ltr');
    const [translations, setTranslations] = useState<Record<string, string>>(initialTranslations);

    console.log('LanguageProvider initialized with:', {
        currentLanguage,
        languages
    }, direction, translations)

    useEffect(() => {
        // Set initial language data if provided
        if (initialLanguage) {
            setCurrentLanguage(initialLanguage);
            setDirection(initialLanguage.direction || 'ltr');
        }

        if (initialLanguages.length > 0) {
            setLanguages(initialLanguages);
        }

        if (Object.keys(initialTranslations).length > 0) {
            setTranslations(initialTranslations);
        }
    }, [initialLanguage, initialLanguages, initialTranslations]);

    useEffect(() => {
        // Update document direction and lang attributes
        if (currentLanguage) {
            document.documentElement.setAttribute('dir', direction);
            document.documentElement.setAttribute('lang', currentLanguage.code);

            // Add language and direction classes to body
            document.body.className = document.body.className
                .replace(/\blang-\w+\b/g, '')
                .replace(/\b(ltr|rtl)\b/g, '')
                .trim();

            document.body.classList.add(`lang-${currentLanguage.code}`, direction);
        }
    }, [currentLanguage, direction]);

    const switchLanguage = async (langCode: string): Promise<void> => {
        try {
            // Add loading class
            document.body.classList.add('language-switching');

            const response = await fetch(`${window.location.pathname}?lang=${langCode}`, {
                method: 'GET',
                headers: {
                    'X-Requested-With': 'XMLHttpRequest',
                    'Accept': 'application/json',
                },
            });

            if (response.ok) {
                // Find the new language
                const newLanguage = languages.find(lang => lang.code === langCode);
                if (newLanguage) {
                    setCurrentLanguage(newLanguage);
                    setDirection(newLanguage.direction || 'ltr');
                }

                // Reload the page to get fresh translations
                window.location.reload();
            }
        } catch (error) {
            console.error('Failed to switch language:', error);
        } finally {
            // Remove loading class
            document.body.classList.remove('language-switching');
        }
    };

    const translate = (key: string, fallback?: string, replacements: Record<string, string> = {}): string => {
        let translation = translations[key] || fallback || key;

        // Replace placeholders
        Object.entries(replacements).forEach(([placeholder, value]) => {
            translation = translation.replace(`:${placeholder}`, value);
        });

        return translation;
    };

    const value: LanguageContextType = {
        currentLanguage,
        languages,
        direction,
        isRtl: direction === 'rtl',
        switchLanguage,
        translate,
    };

    return (
        <LanguageContext.Provider value={value}>
            {children}
        </LanguageContext.Provider>
    );
}

export function useLanguage(): LanguageContextType {
    const context = useContext(LanguageContext);
    if (context === undefined) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    return context;
}

// Hook for easy translation access
export function useTranslation() {
    const { translate } = useLanguage();
    return {
        t: translate,
        __: translate, // Laravel-style helper
    };
}
