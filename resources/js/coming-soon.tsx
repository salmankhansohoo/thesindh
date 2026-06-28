import React from 'react';
import { createRoot } from 'react-dom/client';
import ComingSoon from '@/components/ComingSoon/ComingSoon';
import '../css/app.css';

document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('coming-soon-root');
    if (!container) return;

    // Helpers to decode JSON stored as base64 to keep attributes safe
    const decodeJson = (val?: string) => {
        if (!val) return null;
        try {
            return JSON.parse(atob(val));
        } catch {
            return null;
        }
    };

    // Get props from data attributes
    const title = container.dataset.title || 'Coming Soon';
    const message = container.dataset.message || "We're working hard to bring you something amazing. Stay tuned!";
    const launchDate = container.dataset.launchDate;
    const showCountdown = container.dataset.showCountdown !== 'false';
    const showEmailForm = container.dataset.showEmailForm === 'true';
    const languages = decodeJson(container.dataset.languages);
    const currentLanguage = decodeJson(container.dataset.currentLanguage);
    const translations = decodeJson(container.dataset.translations);
    const allTranslations = decodeJson(container.dataset.allTranslations);
    const chatEnabled = container.dataset.chatEnabled === 'true';
    const passwordRequired = container.dataset.passwordRequired === 'true';

    // Expose translations to the component
    try {
        (window as any).__comingSoonTranslations = translations || {};
        (window as any).__comingSoonTranslationsAll = allTranslations || {};
    } catch {
        (window as any).__comingSoonTranslations = {};
        (window as any).__comingSoonTranslationsAll = {};
    }

    const root = createRoot(container);
    root.render(
        <React.StrictMode>
            <ComingSoon
                title={title}
                message={message}
                launchDate={launchDate}
                showCountdown={showCountdown}
                showEmailForm={showEmailForm}
                languages={languages || []}
                currentLanguage={currentLanguage || undefined}
                translationsMap={(window as any).__comingSoonTranslationsAll || {}}
                chatEnabled={chatEnabled}
                passwordRequired={passwordRequired}
            />
        </React.StrictMode>
    );
});
