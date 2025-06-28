import React, { useEffect, useState } from 'react';
import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { type BreadcrumbItem } from '@/types';
import { toast } from 'sonner';
import axios from 'axios';

interface GeneralSettingsProps {
    pageBuilderEnabledPages: boolean;
    pageBuilderEnabledPosts: boolean;
    pageBuilderEnabledContentTypes: boolean;
    auth: any;
}

interface ContentTypeToggle {
    id: number;
    name: string;
    plural_name: string;
    pagebuilder_enabled: boolean;
}

function getCsrfToken() {
    const meta = document.querySelector('meta[name="csrf-token"]');
    return meta ? meta.getAttribute('content') : '';
}

export default function GeneralSettings({ pageBuilderEnabledPages: initialPages, pageBuilderEnabledPosts: initialPosts, pageBuilderEnabledContentTypes: initialContentTypes, auth }: GeneralSettingsProps) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: route('admin.dashboard') },
        { title: 'Settings', href: route('admin.settings.index') },
        { title: 'General Settings', href: route('admin.settings.general') },
    ];

    const [pagesEnabled, setPagesEnabled] = React.useState(initialPages);
    const [postsEnabled, setPostsEnabled] = React.useState(initialPosts);
    const [contentTypesEnabled, setContentTypesEnabled] = React.useState(initialContentTypes);
    const [saving, setSaving] = React.useState(false);
    const [contentTypes, setContentTypes] = useState<ContentTypeToggle[]>([]);
    const [loadingContentTypes, setLoadingContentTypes] = useState(true);

    const handleToggle = async (type: 'pages' | 'posts' | 'contenttypes', value: boolean) => {
        setSaving(true);
        try {
            await axios.post('/admin/settings/general/pagebuilder', {
                type,
                enabled: value,
            }, {
                headers: {
                    'X-CSRF-TOKEN': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });
            if (type === 'pages') setPagesEnabled(value);
            if (type === 'posts') setPostsEnabled(value);
            if (type === 'contenttypes') setContentTypesEnabled(value);
            toast.success('Page Builder setting updated');
        } catch (e) {
            toast.error('Failed to update setting');
        } finally {
            setSaving(false);
        }
    };

    useEffect(() => {
        axios.get('/admin/settings/general/content-types-pagebuilder')
            .then(res => {
                setContentTypes(res.data.contentTypes);
            })
            .finally(() => setLoadingContentTypes(false));
    }, []);

    const handleContentTypeToggle = async (id: number, value: boolean) => {
        setContentTypes(prev => prev.map(ct => ct.id === id ? { ...ct, pagebuilder_enabled: value } : ct));
        try {
            await axios.post(`/admin/settings/general/content-types-pagebuilder/${id}`, { enabled: value });
            toast.success('Page Builder setting updated for content type');
        } catch (e) {
            toast.error('Failed to update content type setting');
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
            <Head title="General Settings" />
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">General Settings</h1>
                    <p className="text-gray-600">Basic site configuration and preferences.</p>
                </div>
                <Card>
                    <CardHeader>
                        <CardTitle>Page Builder Options</CardTitle>
                        <CardDescription>Enable the Page Builder feature for each type individually.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center justify-between py-4">
                            <span className="font-medium">Enable Page Builder for Pages</span>
                            <Switch checked={pagesEnabled} onCheckedChange={(checked) => handleToggle('pages', checked)} disabled={saving} />
                        </div>
                        <div className="flex items-center justify-between py-4">
                            <span className="font-medium">Enable Page Builder for Posts</span>
                            <Switch checked={postsEnabled} onCheckedChange={(checked) => handleToggle('posts', checked)} disabled={saving} />
                        </div>
                        <div className="mt-8">
                            <h3 className="font-semibold mb-2">Enable Page Builder for Content Types</h3>
                            {loadingContentTypes ? (
                                <div>Loading...</div>
                            ) : (
                                <div className="divide-y divide-gray-200 dark:divide-neutral-700">
                                    {contentTypes.map(ct => (
                                        <div key={ct.id} className="flex items-center justify-between py-2">
                                            <span>{ct.plural_name || ct.name}</span>
                                            <Switch checked={ct.pagebuilder_enabled} onCheckedChange={checked => handleContentTypeToggle(ct.id, checked)} />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
} 