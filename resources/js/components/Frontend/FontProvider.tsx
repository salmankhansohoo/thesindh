import { usePage } from '@inertiajs/react';
import { useLanguage } from '@/contexts/LanguageContext';
import type { Language } from '@/types';
import { useEffect } from 'react';

interface FontProviderProps {
    children: React.ReactNode;
}

export default function FontProvider({ children }: FontProviderProps) {
    const { frontendSettings } = usePage<SharedData>().props;
    const { languages: ctxLanguages = [], currentLanguage: ctxCurrentLanguage } = useLanguage();
    const languages = ctxLanguages as Language[];
    const currentLanguage = ctxCurrentLanguage as Language | undefined;

    useEffect(() => {
        // Find the current language in the languages array to get font families
        const languageData = languages?.find(lang => lang.code === currentLanguage?.code);
        const root = document.documentElement;
        
        if (languageData) {
            const {
                frontend_font_family,
                frontend_body_font_family,
                frontend_heading_font_family,
                frontend_links_font_family,
                code: languageCode
            } = languageData as any;

            // Set language-specific CSS variables based on language code
            // For Sindhi (sd), set --font-sd
            if (languageCode === 'sd' && frontend_font_family) {
                root.style.setProperty('--font-sd', `"${frontend_font_family}", sans-serif`);
            }
            
            // For English (en), set --font-en if needed
            if (languageCode === 'en' && frontend_font_family) {
                root.style.setProperty('--font-en', `"${frontend_font_family}", sans-serif`);
            }
            
            // Set generic CSS custom properties for font families
            if (frontend_font_family) {
                root.style.setProperty('--frontend-font-family', `"${frontend_font_family}", sans-serif`);
            }
            
            if (frontend_body_font_family) {
                root.style.setProperty('--frontend-body-font-family', `"${frontend_body_font_family}", sans-serif`);
            }
            
            if (frontend_heading_font_family) {
                root.style.setProperty('--frontend-heading-font-family', `"${frontend_heading_font_family}", sans-serif`);
            }

            // Links & buttons font — use links-specific font if set, otherwise fall through to general
            if (frontend_links_font_family) {
                root.style.setProperty('--frontend-links-font-family', `"${frontend_links_font_family}", sans-serif`);
            } else if (frontend_font_family) {
                root.style.setProperty('--frontend-links-font-family', `"${frontend_font_family}", sans-serif`);
            }

            // Apply font family to body for general text
            if (frontend_body_font_family) {
                document.body.style.fontFamily = `"${frontend_body_font_family}", sans-serif`;
            }
        } else {
            // Reset to defaults if no language data found
            // This ensures clean state when switching languages
            root.style.removeProperty('--font-sd');
            root.style.removeProperty('--font-en');
            root.style.removeProperty('--frontend-font-family');
            root.style.removeProperty('--frontend-body-font-family');
            root.style.removeProperty('--frontend-heading-font-family');
            root.style.removeProperty('--frontend-links-font-family');
        }
    }, [currentLanguage, languages]);

    return <>{children}</>;
}
