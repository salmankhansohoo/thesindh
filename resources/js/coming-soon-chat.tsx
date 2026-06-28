import React from 'react';
import { createRoot } from 'react-dom/client';
import ChatWidget from '@/components/Chat/ChatWidget';
import '../css/app.css';

document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('chat-widget-root');
    if (!container) return;

    const decodeJson = (val?: string) => {
        if (!val) return undefined;
        try {
            return JSON.parse(atob(val)) as Record<string, unknown>;
        } catch {
            return undefined;
        }
    };

    const frontendTranslations =
        decodeJson(container.dataset.translations)
        ?? (window as { __comingSoonTranslations?: Record<string, unknown> }).__comingSoonTranslations;

    const root = createRoot(container);
    root.render(
        <React.StrictMode>
            <ChatWidget frontendTranslations={frontendTranslations} />
        </React.StrictMode>
    );
});
