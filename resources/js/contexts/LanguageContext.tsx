import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { router } from '@inertiajs/react';
import { getTranslation } from '@/utils/translation';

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
                // Skip DOM updates on auth pages — they enforce their own lang/dir
                if (document.body.hasAttribute('data-auth-page')) return;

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
            // Do not override dir/lang on auth pages — they manage their own document attributes
            if (document.body.hasAttribute('data-auth-page')) return;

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
        if (langCode === currentLanguage?.code) {
            return;
        }
        try {
            document.body.classList.add('language-switching');

            const url = new URL(window.location.href);
            url.searchParams.set('lang', langCode);

            const response = await fetch(url.toString(), {
                method: 'GET',
                credentials: 'same-origin',
                headers: {
                    'X-Requested-With': 'XMLHttpRequest',
                    Accept: 'application/json',
                },
            });

            if (!response.ok) {
                throw new Error(`Language switch failed: ${response.status}`);
            }

            // Session locale is set in LanguageMiddleware; re-fetch this page via Inertia (no full document reload).
            // router.reload() omits preserveScroll in v2 types; visiting the same URL preserves scroll position.
            const path = `${window.location.pathname}${window.location.search}`;
            router.visit(path, {
                preserveScroll: true,
                replace: true,
                onFinish: () => {
                    document.body.classList.remove('language-switching');
                },
            });
        } catch (error) {
            console.error('Failed to switch language:', error);
            document.body.classList.remove('language-switching');
        }
    };

    const translate = (key: string, fallback?: string, replacements: Record<string, string> = {}): string => {
        let translation = getTranslation(
            translations as Record<string, unknown>,
            key,
            fallback || key,
        );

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
