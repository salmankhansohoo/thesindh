import React, { useEffect, useState } from 'react';
import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { type BreadcrumbItem } from '@/types';
import { toast } from 'sonner';
import axios from 'axios';

// Ant Design date picker for a better datetime experience
import 'antd/dist/reset.css';
import { DatePicker, Form as AntForm, Switch as AntSwitch, Input as AntInput, Button as AntButton, Space } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { SaveOutlined } from '@ant-design/icons';

interface GeneralSettingsProps {
    pageBuilderEnabledPages: boolean;
    pageBuilderEnabledPosts: boolean;
    pageBuilderEnabledContentTypes: boolean;
    auth: any;
    comingSoonEnabled: boolean;
    comingSoonTitle: string;
    comingSoonMessage: string;
    comingSoonExpiryEnabled?: boolean;
    comingSoonExpiryDate?: string | null;
    chatWidgetEnabled: boolean;
    chatWidgetShowOnComingSoon: boolean;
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

export default function GeneralSettings({ pageBuilderEnabledPages: initialPages, pageBuilderEnabledPosts: initialPosts, pageBuilderEnabledContentTypes: initialContentTypes, comingSoonEnabled: comingSoonEnabledProp, comingSoonTitle: comingSoonTitleProp, comingSoonMessage: comingSoonMessageProp, comingSoonExpiryEnabled: comingSoonExpiryEnabledProp, comingSoonExpiryDate: comingSoonExpiryDateProp, chatWidgetEnabled: chatWidgetEnabledProp, chatWidgetShowOnComingSoon: chatWidgetShowOnComingSoonProp, auth }: GeneralSettingsProps) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: route('admin.dashboard') },
        { title: 'Settings', href: route('admin.settings.index') },
        { title: 'General Settings', href: route('admin.settings.general') },
    ];

    const [pagesEnabled, setPagesEnabled] = React.useState(initialPages);
    const [postsEnabled, setPostsEnabled] = React.useState(initialPosts);
    const [contentTypesEnabled, setContentTypesEnabled] = React.useState(initialContentTypes);
    const [saving, setSaving] = React.useState(false);
    const [comingSoonEnabled, setComingSoonEnabled] = useState(comingSoonEnabledProp);
    const [comingSoonTitle, setComingSoonTitle] = useState(comingSoonTitleProp || 'Coming Soon');
    const [comingSoonMessage, setComingSoonMessage] = useState(comingSoonMessageProp || 'We are working hard to launch soon. Stay tuned!');
    const [comingSoonExpiryEnabled, setComingSoonExpiryEnabled] = useState<boolean>(!!comingSoonExpiryEnabledProp);
    const [comingSoonExpiryDate, setComingSoonExpiryDate] = useState<Dayjs | null>(() => {
        try {
            return comingSoonExpiryDateProp ? dayjs(comingSoonExpiryDateProp) : null;
        } catch (e) {
            return null;
        }
    });
    const [comingSoonSaving, setComingSoonSaving] = useState(false);
    const [chatWidgetEnabled, setChatWidgetEnabled] = useState(chatWidgetEnabledProp);
    const [chatWidgetShowOnComingSoon, setChatWidgetShowOnComingSoon] = useState(chatWidgetShowOnComingSoonProp);
    const [chatSaving, setChatSaving] = useState(false);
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

    const handleComingSoonSave = async () => {
        setComingSoonSaving(true);
        try {
            // Prepare expiry payload
            let expiry_date = null;
            if (comingSoonExpiryEnabled && comingSoonExpiryDate) {
                // comingSoonExpiryDate is a Dayjs object (local time) — save as ISO UTC
                expiry_date = comingSoonExpiryDate.toISOString();
            }

            await axios.post('/admin/settings/general/coming-soon', {
                enabled: comingSoonEnabled,
                title: comingSoonTitle,
                message: comingSoonMessage,
                expiry_enabled: comingSoonExpiryEnabled,
                expiry_date: expiry_date,
            }, {
                headers: {
                    'X-CSRF-TOKEN': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });
            toast.success('Coming soon settings updated');
        } catch (e) {
            toast.error('Failed to update coming soon settings');
        } finally {
            setComingSoonSaving(false);
        }
    };

    const handleChatWidgetSave = async () => {
        setChatSaving(true);
        try {
            await axios.post('/admin/settings/general/chat-widget', {
                enabled: chatWidgetEnabled,
                show_on_coming_soon: chatWidgetShowOnComingSoon,
            }, {
                headers: {
                    'X-CSRF-TOKEN': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });
            toast.success('Chat widget settings updated');
        } catch (e) {
            toast.error('Failed to update chat widget settings');
        } finally {
            setChatSaving(false);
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
                        <CardTitle>Coming Soon</CardTitle>
                        <CardDescription>Toggle maintenance/coming-soon mode and set the message shown to visitors.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {/* Use Ant Design Form for cleaner structure */}
                        <div className="space-y-4">
                            <div className="flex items-start justify-between">
                                <div>
                                    <div className="font-medium">Enable Coming Soon</div>
                                    <p className="text-sm text-muted-foreground">When enabled, public visitors see the coming soon page. Admins bypass automatically.</p>
                                </div>
                                {/* Use Ant Switch for consistent antd look */}
                                <div>
                                    <AntSwitch checked={comingSoonEnabled} onChange={(checked: boolean) => setComingSoonEnabled(checked)} disabled={comingSoonSaving} />
                                </div>
                            </div>

                            <AntForm layout="vertical" colon={false}>
                                <AntForm.Item label={<span className="text-sm font-medium">Title</span>}>
                                    <AntInput value={comingSoonTitle} onChange={(e) => setComingSoonTitle(e.target.value)} placeholder="Coming Soon" disabled={comingSoonSaving} />
                                </AntForm.Item>

                                <AntForm.Item label={<span className="text-sm font-medium">Message</span>}>
                                    <AntInput.TextArea value={comingSoonMessage} onChange={(e) => setComingSoonMessage(e.target.value)} placeholder="We are working hard to launch soon. Stay tuned!" rows={3} disabled={comingSoonSaving} />
                                </AntForm.Item>

                                <AntForm.Item label={<span className="text-sm font-medium">Auto-disable on date</span>}>
                                    <div className="flex items-center gap-4">
                                        <AntSwitch checked={comingSoonExpiryEnabled} onChange={(checked: boolean) => setComingSoonExpiryEnabled(checked)} disabled={comingSoonSaving} />
                                        <DatePicker
                                            showTime={{ format: 'HH:mm' }}
                                            value={comingSoonExpiryDate}
                                            onChange={(val) => setComingSoonExpiryDate(val ?? null)}
                                            disabled={!comingSoonExpiryEnabled || comingSoonSaving}
                                            format="YYYY-MM-DD HH:mm"
                                            allowClear
                                        />
                                    </div>
                                    <p className="text-sm text-muted-foreground mt-2">All times are saved in UTC (ISO). The picker shows local time; the configured date will auto-disable the coming soon mode when reached.</p>
                                    {comingSoonExpiryDate && (
                                        <p className="text-sm text-muted-foreground mt-1">Expiry set for: <span className="font-medium">{comingSoonExpiryDate.format('YYYY-MM-DD HH:mm')}</span> (local)</p>
                                    )}
                                </AntForm.Item>

                                <div className="flex justify-end">
                                    <AntButton type="primary" icon={<SaveOutlined />} onClick={handleComingSoonSave} loading={comingSoonSaving} style={{ minWidth: 140 }}>
                                        Save Coming Soon
                                    </AntButton>
                                </div>
                            </AntForm>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Chat Widget</CardTitle>
                        <CardDescription>Enable or disable the chat widget across the frontend (including coming soon page).</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center justify-between py-2">
                            <div>
                                <div className="font-medium">Enable Chat Widget</div>
                                <p className="text-sm text-muted-foreground">Turns the chat widget on or off for visitors.</p>
                            </div>
                            <Switch checked={chatWidgetEnabled} onCheckedChange={setChatWidgetEnabled} disabled={chatSaving} />
                        </div>
                        <div className="flex items-center justify-between py-2">
                            <div>
                                <div className="font-medium">Show on Coming Soon page</div>
                                <p className="text-sm text-muted-foreground">If enabled, visitors can use chat while the site is in coming soon mode.</p>
                            </div>
                            <Switch checked={chatWidgetShowOnComingSoon} onCheckedChange={setChatWidgetShowOnComingSoon} disabled={chatSaving || !chatWidgetEnabled} />
                        </div>
                        <div className="flex justify-end">
                            <AntButton type="default" icon={<SaveOutlined />} onClick={handleChatWidgetSave} loading={chatSaving} style={{ minWidth: 140 }}>
                                Save Chat Widget
                            </AntButton>
                        </div>
                    </CardContent>
                </Card>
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