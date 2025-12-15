import { ReactNode, useEffect, useState, createContext, useContext } from 'react';
import { usePage } from '@inertiajs/react';
import { LanguageProvider } from './LanguageContext';
import type { SharedData, Language } from '@/types';

interface InertiaLanguageProviderProps {
    children: ReactNode;
    initialProps?: SharedData;
}

// Fallback language data (moved outside component to avoid dependency issues)
const fallbackLanguage: Language = {
    id: 1,
    name: 'English',
    code: 'en',
    direction: 'ltr',
    is_active: true,
    is_default: true,
    is_rtl: false,
    is_admin_active: true,
    is_frontend_active: true,
    is_admin_default: false,
    is_frontend_default: false,
    sort_order: 0,
    css_class: 'lang-en',
    flag_display: '🇬🇧',
    native_name: 'English',
    locale: 'en',
    created_at: '',
    updated_at: '',
};

// Context to allow LanguageUpdater to update the provider
const LanguageUpdateContext = createContext<{
    updateLanguage: (language: Language | null) => void;
    updateLanguages: (languages: Language[]) => void;
    updateTranslations: (translations: Record<string, string>) => void;
} | null>(null);

// Component that uses usePage() - must be rendered inside the Inertia App component
// This is exported so it can be used in layouts or root components
export function LanguageUpdater({ children }: { children?: ReactNode }) {
    const { props } = usePage<SharedData>();
    const updateContext = useContext(LanguageUpdateContext);

    // Extract language data from Inertia props
    const currentLanguage = props.currentLanguage || fallbackLanguage;
    const languages = props.languages || [fallbackLanguage];
    const translations = props.translations || {};
    
    const combinedTranslations = translations.frontend 
        ? { ...translations.frontend, ...(translations.admin || {}) }
        : {};

    // Update language context when Inertia props change
    useEffect(() => {
        if (!updateContext) return;
        
        updateContext.updateLanguage(currentLanguage);
        updateContext.updateLanguages(languages);
        updateContext.updateTranslations(combinedTranslations);
        // updateContext is stable (created with useState setters), so we don't need it in deps
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentLanguage?.id, currentLanguage?.code, languages.length]);

    return <>{children}</>;
}

export function InertiaLanguageProvider({ children, initialProps }: InertiaLanguageProviderProps) {
    // Use initial props if provided (from setup function), otherwise use fallback
    const [currentLanguage, setCurrentLanguage] = useState<Language | null>(
        initialProps?.currentLanguage || fallbackLanguage
    );
    const [languages, setLanguages] = useState<Language[]>(
        initialProps?.languages || [fallbackLanguage]
    );
    const [translations, setTranslations] = useState<Record<string, string>>(() => {
        const initialTranslations = initialProps?.translations || {};
        return initialTranslations.frontend 
            ? { ...initialTranslations.frontend, ...(initialTranslations.admin || {}) }
            : {};
    });

    const updateContextValue = {
        updateLanguage: setCurrentLanguage,
        updateLanguages: setLanguages,
        updateTranslations: setTranslations,
    };

    return (
        <LanguageUpdateContext.Provider value={updateContextValue}>
            <LanguageProvider
                initialLanguage={currentLanguage}
                initialLanguages={languages}
                initialTranslations={translations}
            >
                {children}
            </LanguageProvider>
        </LanguageUpdateContext.Provider>
    );
}
