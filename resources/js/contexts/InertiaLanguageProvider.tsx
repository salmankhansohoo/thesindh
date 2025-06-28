import { ReactNode, useEffect, useState } from 'react';
import { LanguageProvider } from './LanguageContext';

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

interface InertiaLanguageProviderProps {
    children: ReactNode;
}

// Define the Inertia page structure
interface InertiaPage {
    props: {
        currentLanguage?: Language;
        languages?: Language[];
        translations?: Record<string, string>;
    };
}

declare global {
    interface Window {
        page?: InertiaPage;
    }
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
};

export function InertiaLanguageProvider({ children }: InertiaLanguageProviderProps) {
    const [languageData, setLanguageData] = useState({
        currentLanguage: fallbackLanguage,
        languages: [fallbackLanguage],
        translations: {},
    });

    useEffect(() => {
        // Try to get language data from Inertia page object
        if (typeof window !== 'undefined' && window.page?.props) {
            const props = window.page.props;

            setLanguageData({
                currentLanguage: props.currentLanguage || fallbackLanguage,
                languages: props.languages || [fallbackLanguage],
                translations: props.translations || {},
            });
        }
    }, []);

    return (
        <LanguageProvider
            initialLanguage={languageData.currentLanguage}
            initialLanguages={languageData.languages}
            initialTranslations={languageData.translations}
        >
            {children}
        </LanguageProvider>
    );
}
