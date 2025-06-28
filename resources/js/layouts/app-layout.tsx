import AppLayoutTemplate from '@/layouts/app/app-header-sidebar-layout';
import { type BreadcrumbItem, type User } from '@/types'; // Added User import
import { type ReactNode } from 'react';

interface AppLayoutProps {
    children: ReactNode;
    breadcrumbs?: BreadcrumbItem[];
    auth?: { user: User }; // Added auth prop
}

export default ({ children, breadcrumbs, ...props }: AppLayoutProps) => (
    <AppLayoutTemplate breadcrumbs={breadcrumbs} {...props}>
        <main className="p-4">{children}</main>
    </AppLayoutTemplate>
);
