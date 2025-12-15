import AppLayoutTemplate from '@/layouts/app/app-header-sidebar-layout';
import { type BreadcrumbItem, type User } from '@/types'; // Added User import
import { type ReactNode } from 'react';

interface AppLayoutProps {
    children: ReactNode;
    breadcrumbs?: BreadcrumbItem[];
    auth?: { user: User }; // Added auth prop
    noPadding?: boolean; // Add this prop
}

export default ({ children, breadcrumbs, noPadding, ...props }: AppLayoutProps) => (
    <AppLayoutTemplate breadcrumbs={breadcrumbs} {...props}>
        <main className={noPadding ? "" : "p-4"}>{children}</main>
    </AppLayoutTemplate>
);
