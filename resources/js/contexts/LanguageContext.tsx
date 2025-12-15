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
    const [direction, setDirection] = useState<'ltr' | 'rtl'>(initialLanguage?.is_rtl ? 'rtl' : 'ltr');
    const [translations, setTranslations] = useState<Record<string, string>>(initialTranslations);

    console.log('LanguageProvider initialized with:', {
        currentLanguage,
        languages
    }, direction, translations)

    useEffect(() => {
        // Set initial language data if provided
        if (initialLanguage) {
            setCurrentLanguage(initialLanguage);
            setDirection(initialLanguage.is_rtl ? 'rtl' : 'ltr');
        }

        if (initialLanguages.length > 0) {
            setLanguages(initialLanguages);
        }

        if (Object.keys(initialTranslations).length > 0) {
            setTranslations(initialTranslations);
        }
    }, [initialLanguage, initialLanguages, initialTranslations]);

    useEffect(() => {
        // Always update HTML attributes when language changes
        if (currentLanguage) {
            const expectedDir = currentLanguage.is_rtl ? 'rtl' : 'ltr';
            const expectedLang = currentLanguage.code;

            // Update HTML element attributes - always set to ensure correctness
            // Use requestAnimationFrame to ensure DOM is ready
            requestAnimationFrame(() => {
                if (document.documentElement.getAttribute('dir') !== expectedDir) {
                    document.documentElement.setAttribute('dir', expectedDir);
                }
                if (document.documentElement.getAttribute('lang') !== expectedLang) {
                    document.documentElement.setAttribute('lang', expectedLang);
                }

                // Update body classes - preserve other classes
                const bodyClasses = document.body.className
                    .split(/\s+/)
                    .filter(cls => !cls.startsWith('lang-') && cls !== 'ltr' && cls !== 'rtl')
                    .join(' ')
                    .trim();

                const newBodyClass = `${bodyClasses} lang-${expectedLang} ${expectedDir}`.trim();
                if (document.body.className !== newBodyClass) {
                    document.body.className = newBodyClass;
                }
            });

            // Also set direction state to match
            if (direction !== expectedDir) {
                setDirection(expectedDir);
            }
        }
    }, [currentLanguage, direction]);

    // Add a MutationObserver to prevent HTML attributes from being reset
    useEffect(() => {
        if (!currentLanguage) return;

        const expectedDir = currentLanguage.is_rtl ? 'rtl' : 'ltr';
        const expectedLang = currentLanguage.code;

        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'attributes' && mutation.target === document.documentElement) {
                    if (mutation.attributeName === 'dir') {
                        const currentDir = document.documentElement.getAttribute('dir');
                        if (currentDir !== expectedDir) {
                            // Restore correct direction
                            document.documentElement.setAttribute('dir', expectedDir);
                        }
                    }
                    if (mutation.attributeName === 'lang') {
                        const currentLang = document.documentElement.getAttribute('lang');
                        if (currentLang !== expectedLang) {
                            // Restore correct language
                            document.documentElement.setAttribute('lang', expectedLang);
                        }
                    }
                }
            });
        });

        observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['dir', 'lang'],
        });

        return () => observer.disconnect();
    }, [currentLanguage]);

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
                    setDirection(newLanguage.is_rtl ? 'rtl' : 'ltr');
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

        // If translation is an object, return the fallback or key instead
        if (typeof translation !== 'string') {
            translation = fallback || key;
        }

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
