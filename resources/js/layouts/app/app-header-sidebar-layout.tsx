import { AppContent } from '@/components/app-content';
import { AppCombinedHeader } from '@/components/app-combined-header';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { LanguageUpdater } from '@/contexts/InertiaLanguageProvider';
import { type BreadcrumbItem } from '@/types';
import { type PropsWithChildren } from 'react';

function AppHeaderSidebarLayout({ children, breadcrumbs = [] }: PropsWithChildren<{ breadcrumbs?: BreadcrumbItem[] }>) {
    return (
        <AppShell variant="sidebar">
            <LanguageUpdater />
            <AppSidebar />
            <AppContent
                variant="sidebar"
                className="bg-[#F6F6F9] dark:bg-[#181826]"
            >
                <AppCombinedHeader breadcrumbs={breadcrumbs} />
                {children}
            </AppContent>
        </AppShell>
    );
}

export default AppHeaderSidebarLayout;
