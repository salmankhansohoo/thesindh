import { Head, Link, usePage } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import HeadingSmall from '@/components/heading-small';
import { type BreadcrumbItem } from '@/types';
import { Button } from '@/components/ui/button';
import React from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Appearance',
        href: '/admin/appearance',
    },
    {
        title: 'Templates',
        href: '/admin/appearance/templates',
    },
];

export default function TemplatesIndex({ templates }: { templates: any[] }) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Templates" />
            <div className="flex h-full flex-1 flex-col gap-4 rounded-xl p-4">
                <div className="space-y-6 w-full">
                    <div className="flex items-center justify-between mb-4">
                        <HeadingSmall title="Templates" description="Manage header, footer, and other templates for your site." />
                        <Button asChild>
                            <Link href={route('admin.appearance.templates.create')} className="btn btn-primary">Create Template</Link>
                        </Button>
                    </div>
                    <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white dark:bg-neutral-900">
                        <table className="min-w-full divide-y divide-gray-200 dark:divide-neutral-800">
                            <thead className="bg-gray-50 dark:bg-neutral-800">
                                <tr>
                                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Name</th>
                                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Type</th>
                                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Menu</th>
                                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Active</th>
                                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-neutral-900 divide-y divide-gray-100 dark:divide-neutral-800">
                                {templates.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="px-4 py-6 text-center text-gray-400 dark:text-gray-600">No templates found.</td>
                                    </tr>
                                )}
                                {templates.map((template) => (
                                    <tr key={template.id}>
                                        <td className="px-4 py-2 whitespace-nowrap">{template.name}</td>
                                        <td className="px-4 py-2 whitespace-nowrap capitalize">{template.type}</td>
                                        <td className="px-4 py-2 whitespace-nowrap">{template.menu ? template.menu.name : '-'}</td>
                                        <td className="px-4 py-2 whitespace-nowrap">{template.is_active ? 'Yes' : 'No'}</td>
                                        <td className="px-4 py-2 whitespace-nowrap">
                                            <Link href={route('admin.appearance.templates.edit', template.id)} className="text-blue-600 hover:underline mr-2">Edit</Link>
                                            <Link href={route('admin.appearance.templates.show', template.id)} className="text-gray-600 hover:underline mr-2">View</Link>
                                            <Link as="button" method="delete" href={route('admin.appearance.templates.destroy', template.id)} className="text-red-600 hover:underline">Delete</Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
} 