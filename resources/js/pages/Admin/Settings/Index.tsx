import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type User as AuthUser } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
    Settings,
    Palette,
    Type,
    Database,
    Cloud,
    Bot
} from 'lucide-react';

interface Props {
    defaultStorageDisk: string;
    availableDisks: string[];
    auth: { user: AuthUser };
}

export default function SettingsIndex({ defaultStorageDisk, availableDisks, auth }: Props) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: route('admin.dashboard') },
        { title: 'Settings', href: route('admin.settings.index') },
    ];

    const settingsCategories = [
        {
            title: 'General Settings',
            description: 'Basic site configuration and preferences',
            icon: Settings,
            href: route('admin.settings.general'),
            color: 'bg-blue-500',
            available: true,
        },
        {
            title: 'Font Settings',
            description: 'Fonts are set per language: body, headings, links & buttons',
            icon: Type,
            href: route('admin.languages.index'),
            color: 'bg-purple-500',
            available: true,
        },
        {
            title: 'Theme Settings',
            description: 'Customize appearance and styling',
            icon: Palette,
            // href: route('admin.settings.theme'),
            color: 'bg-green-500',
            available: false,
        },
        {
            title: 'Storage Settings',
            description: 'Configure file storage and media handling',
            icon: Database,
            href: '#',
            color: 'bg-orange-500',
            available: false,
        },
        {
            title: 'Cloud Services',
            description: 'Third-party integrations and APIs',
            icon: Cloud,
            href: '#',
            color: 'bg-indigo-500',
            available: false,
        },
        {
            title: 'AI Translation Providers',
            description: 'Manage Gemini, GPT, Claude, DeepL, and more',
            icon: Bot,
            href: route('admin.settings.ai-providers'),
            color: 'bg-violet-500',
            available: true,
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
            <Head title="Settings" />

            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
                    <p className="text-gray-600">Configure your application preferences and options.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {settingsCategories.map((category) => {
                        const Icon = category.icon;
                        return (
                            <Card key={category.title} className="relative overflow-hidden">
                                <CardHeader className="pb-3">
                                    <div className="flex items-center gap-3">
                                        <div className={`p-2 rounded-lg ${category.color} text-white`}>
                                            <Icon className="h-5 w-5" />
                                        </div>
                                        <div>
                                            <CardTitle className="text-lg">{category.title}</CardTitle>
                                            {!category.available && (
                                                <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                                                    Coming Soon
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <CardDescription className="mb-4">
                                        {category.description}
                                    </CardDescription>
                                    {category.available ? (
                                        <Link href={category.href}>
                                            <Button className="w-full">
                                                Configure
                                            </Button>
                                        </Link>
                                    ) : (
                                        <Button disabled className="w-full">
                                            Coming Soon
                                        </Button>
                                    )}
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>

                {/* Current Storage Info */}
                <Card>
                    <CardHeader>
                        <CardTitle>Current Storage Configuration</CardTitle>
                        <CardDescription>
                            Information about your current storage setup
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <div className="text-sm font-medium text-gray-500">Default Storage Disk</div>
                                <div className="text-lg font-semibold capitalize">{defaultStorageDisk}</div>
                            </div>
                            <div>
                                <div className="text-sm font-medium text-gray-500">Available Disks</div>
                                <div className="flex flex-wrap gap-2 mt-1">
                                    {availableDisks.map((disk) => (
                                        <span
                                            key={disk}
                                            className={`px-2 py-1 text-xs rounded-full ${
                                                disk === defaultStorageDisk
                                                    ? 'bg-green-100 text-green-800'
                                                    : 'bg-gray-100 text-gray-600'
                                            }`}
                                        >
                                            {disk}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
