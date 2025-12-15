import React from 'react';
import { createRoot } from 'react-dom/client';
import ChatWidget from '@/components/Chat/ChatWidget';
import '../css/app.css';

document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('chat-widget-root');
    if (!container) return;

    const root = createRoot(container);
    root.render(
        <React.StrictMode>
            <ChatWidget />
        </React.StrictMode>
    );
});

