import { usePage } from '@inertiajs/react';
import { type SharedData } from '@/types';
import { useEffect } from 'react';

interface FontProviderProps {
    children: React.ReactNode;
}

export default function FontProvider({ children }: FontProviderProps) {
    const { currentLanguage, languages } = usePage<SharedData>().props;

    useEffect(() => {
        // Find the current language in the languages array to get font families
        const languageData = languages?.find(lang => lang.code === currentLanguage?.code);
        
        if (languageData) {
            const {
                frontend_font_family,
                frontend_body_font_family,
                frontend_heading_font_family
            } = languageData;

            // Set CSS custom properties for font families
            const root = document.documentElement;
            
            if (frontend_font_family) {
                root.style.setProperty('--frontend-font-family', `"${frontend_font_family}", sans-serif`);
            }
            
            if (frontend_body_font_family) {
                root.style.setProperty('--frontend-body-font-family', `"${frontend_body_font_family}", sans-serif`);
            }
            
            if (frontend_heading_font_family) {
                root.style.setProperty('--frontend-heading-font-family', `"${frontend_heading_font_family}", sans-serif`);
            }

            // Apply font family to body for general text
            if (frontend_body_font_family) {
                document.body.style.fontFamily = `"${frontend_body_font_family}", sans-serif`;
            }

            // Apply heading font family to all heading elements
            if (frontend_heading_font_family) {
                const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
                headings.forEach(heading => {
                    (heading as HTMLElement).style.fontFamily = `"${frontend_heading_font_family}", sans-serif`;
                });
            }
        }
    }, [currentLanguage, languages]);

    return <>{children}</>;
}
