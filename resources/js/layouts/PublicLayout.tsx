import { Link, usePage } from '@inertiajs/react';
import { ReactNode } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { LanguageUpdater } from '@/contexts/InertiaLanguageProvider';
import Header from '@/components/Public/Header';
import Footer from '@/components/Public/Footer';
import ChatWidget from '@/components/Chat/ChatWidget';
import type { SharedData } from '@/types';

interface PublicLayoutProps {
    children: ReactNode;
}

export default function PublicLayout({ children }: PublicLayoutProps) {
    const { currentLanguage: contextLanguage, direction: contextDirection } = useLanguage();
    const { translations, currentLanguage, frontendSettings } = usePage<SharedData>().props;
    const chatEnabled = frontendSettings?.chat_widget_enabled ?? true;
    
    // Use Inertia language if available, fallback to context
    const activeLanguage = currentLanguage || contextLanguage;
    const direction = activeLanguage?.is_rtl ? 'rtl' : 'ltr';

    return (
        <div className={`min-h-screen flex flex-col bg-background ${direction} ${activeLanguage ? `lang-${activeLanguage.code}` : ''}`} dir={direction}>
            <LanguageUpdater />
            <Header translations={translations} />

            {/* Main Content */}
            <main className="flex-1">
                {children}
            </main>

            <Footer translations={translations} />
            
            {/* Chat Widget - toggled via general settings */}
            {chatEnabled && <ChatWidget />}
        </div>
    );
}
