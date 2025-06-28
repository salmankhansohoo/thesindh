import { Head } from '@inertiajs/react';
import { ReactNode } from 'react';

interface DocumentationLayoutProps {
    children: ReactNode;
    title: string;
}

export default function DocumentationLayout({ children, title }: DocumentationLayoutProps) {
    return (
        <>
            <Head title={title} />
            <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
                <div className="max-w-7xl mx-auto py-10 sm:px-6 lg:px-8">
                    {children}
                </div>
            </div>
        </>
    );
}
