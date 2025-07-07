import { Head, Link, useForm } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import HeadingSmall from '@/components/heading-small';
import { type BreadcrumbItem } from '@/types';
import { Button } from '@/components/ui/button';
import React from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Appearance', href: '/admin/appearance' },
    { title: 'Templates', href: '/admin/appearance/templates' },
    { title: 'Edit', href: '#' },
];

export default function EditTemplate({ template, menus }: { template: any, menus: any[] }) {
    const { data, setData, patch, processing, errors } = useForm({
        name: template.name || '',
        type: template.type || 'header',
        menu_id: template.menu_id || '',
        content: template.content || '',
        is_active: template.is_active ?? true,
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        patch(route('admin.appearance.templates.update', template.id));
    }

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Edit Template" />
            <div className="max-w-2xl mx-auto w-full p-4">
                <div className="mb-6">
                    <HeadingSmall title="Edit Template" description="Update your header, footer, or other template." />
                </div>
                <form onSubmit={handleSubmit} className="space-y-6 bg-white dark:bg-neutral-900 rounded-xl p-6 border border-gray-200 dark:border-neutral-800">
                    <div>
                        <label className="block font-medium mb-1">Name</label>
                        <input type="text" className="input input-bordered w-full" value={data.name} onChange={e => setData('name', e.target.value)} />
                        {errors.name && <div className="text-red-500 text-xs mt-1">{errors.name}</div>}
                    </div>
                    <div>
                        <label className="block font-medium mb-1">Type</label>
                        <select className="input input-bordered w-full" value={data.type} onChange={e => setData('type', e.target.value)}>
                            <option value="header">Header</option>
                            <option value="footer">Footer</option>
                        </select>
                        {errors.type && <div className="text-red-500 text-xs mt-1">{errors.type}</div>}
                    </div>
                    <div>
                        <label className="block font-medium mb-1">Menu (optional)</label>
                        <select className="input input-bordered w-full" value={data.menu_id} onChange={e => setData('menu_id', e.target.value)}>
                            <option value="">-- None --</option>
                            {menus.map((menu: any) => (
                                <option key={menu.id} value={menu.id}>{menu.name}</option>
                            ))}
                        </select>
                        {errors.menu_id && <div className="text-red-500 text-xs mt-1">{errors.menu_id}</div>}
                    </div>
                    <div>
                        <label className="block font-medium mb-1">Content</label>
                        <textarea className="input input-bordered w-full min-h-[120px]" value={data.content} onChange={e => setData('content', e.target.value)} />
                        {errors.content && <div className="text-red-500 text-xs mt-1">{errors.content}</div>}
                    </div>
                    <div className="flex items-center gap-2">
                        <input type="checkbox" checked={data.is_active} onChange={e => setData('is_active', e.target.checked)} />
                        <span>Active</span>
                    </div>
                    <div className="flex gap-2 mt-4">
                        <Button type="submit" disabled={processing}>Update</Button>
                        <Button asChild variant="secondary">
                            <Link href={route('admin.appearance.templates.index')}>Cancel</Link>
                        </Button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
} 