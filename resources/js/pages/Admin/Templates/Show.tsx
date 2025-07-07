import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import HeadingSmall from '@/components/heading-small';
import { type BreadcrumbItem } from '@/types';
import { Button } from '@/components/ui/button';
import React from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Appearance', href: '/admin/appearance' },
    { title: 'Templates', href: '/admin/appearance/templates' },
    { title: 'Details', href: '#' },
];

export default function ShowTemplate({ template }: { template: any }) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Template Details" />
            <div className="max-w-2xl mx-auto w-full p-4">
                <div className="mb-6">
                    <HeadingSmall title="Template Details" description="View template information." />
                </div>
                <div className="bg-white dark:bg-neutral-900 rounded-xl p-6 border border-gray-200 dark:border-neutral-800 mb-6">
                    <div className="mb-2"><strong>Name:</strong> {template.name}</div>
                    <div className="mb-2"><strong>Type:</strong> {template.type}</div>
                    <div className="mb-2"><strong>Menu:</strong> {template.menu ? template.menu.name : '-'}</div>
                    <div className="mb-2"><strong>Active:</strong> {template.is_active ? 'Yes' : 'No'}</div>
                    <div className="mb-2"><strong>Content:</strong></div>
                    <pre className="bg-gray-100 dark:bg-neutral-800 p-2 rounded text-xs whitespace-pre-wrap mb-2">{template.content}</pre>
                    {template.meta && <div className="mb-2"><strong>Meta:</strong> <pre className="bg-gray-100 dark:bg-neutral-800 p-2 rounded text-xs whitespace-pre-wrap">{JSON.stringify(template.meta, null, 2)}</pre></div>}
                </div>
                <div className="flex gap-2">
                    <Button asChild>
                        <Link href={route('admin.appearance.templates.edit', template.id)}>Edit</Link>
                    </Button>
                    <Button asChild variant="secondary">
                        <Link href={route('admin.appearance.templates.index')}>Back</Link>
                    </Button>
                </div>
            </div>
        </AppLayout>
    );
} 