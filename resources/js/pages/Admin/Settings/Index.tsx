import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type User as AuthUser } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/contexts/LanguageContext';
import { usePermissions } from '@/hooks/usePermissions';
import {
    Settings,
    Palette,
    Type,
    Database,
    DatabaseZap,
    Cloud,
    Bot
} from 'lucide-react';

interface Props {
    defaultStorageDisk: string;
    availableDisks: string[];
    auth: { user: AuthUser };
}

export default function SettingsIndex({ defaultStorageDisk, availableDisks, auth }: Props) {
    const { t } = useTranslation();
    const { isSuperAdmin, hasPermission } = usePermissions();

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('dashboard', 'Dashboard'), href: route('admin.dashboard') },
        { title: t('settings', 'Settings'), href: route('admin.settings.index') },
    ];

    const settingsCategories = [
        {
            title: t('settings_general_title', 'General Settings'),
            description: t('settings_general_description', 'Basic site configuration and preferences'),
            icon: Settings,
            href: route('admin.settings.general'),
            color: 'bg-blue-500',
            available: true,
        },
        {
            title: t('settings_fonts_title', 'Font Settings'),
            description: t('settings_fonts_description', 'Fonts are set per language: body, headings, links & buttons'),
            icon: Type,
            href: route('admin.languages.index'),
            color: 'bg-purple-500',
            available: true,
        },
        {
            title: t('settings_theme_title', 'Theme Settings'),
            description: t('settings_theme_description', 'Customize appearance and styling'),
            icon: Palette,
            // href: route('admin.settings.theme'),
            color: 'bg-green-500',
            available: false,
        },
        {
            title: t('settings_storage_title', 'Storage Settings'),
            description: t('settings_storage_description', 'Configure file storage and media handling'),
            icon: Database,
            href: '#',
            color: 'bg-orange-500',
            available: false,
        },
        // Backup destinations, media protection and other settings that used to need a .env edit.
        ...(hasPermission('system.manage')
            ? [
                  {
                      title: t('admin.system_settings.title', 'Integrations and system'),
                      description: t('admin.system_settings.card_description', 'Backup destinations, media protection, AI defaults and chat'),
                      icon: Cloud,
                      href: route('admin.settings.system'),
                      color: 'bg-indigo-500',
                      available: true,
                  },
              ]
            : []),
        {
            title: t('settings_ai_providers_title', 'AI Translation Providers'),
            description: t('settings_ai_providers_description', 'Manage Gemini, GPT, Claude, DeepL, and more'),
            icon: Bot,
            href: route('admin.settings.ai-providers'),
            color: 'bg-violet-500',
            available: true,
        },
        // Same audience as the sidebar entry: only super admins may run migrations and seeders.
        ...(isSuperAdmin
            ? [
                  {
                      title: t('settings_database_updates_title', 'Database Updates'),
                      description: t('settings_database_updates_description', 'Run pending migrations and seeders after a deployment'),
                      icon: DatabaseZap,
                      href: route('admin.system.updates'),
                      color: 'bg-rose-500',
                      available: true,
                  },
              ]
            : []),
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
            <Head title={t('settings', 'Settings')} />

            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-bold text-foreground">{t('settings', 'Settings')}</h1>
                    <p className="text-muted-foreground">{t('settings_index_description', 'Configure your application preferences and options.')}</p>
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
                                                <span className="text-xs bg-muted text-muted-foreground px-2 py-1 rounded-full">
                                                    {t('coming_soon', 'Coming Soon')}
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
                                                {t('configure', 'Configure')}
                                            </Button>
                                        </Link>
                                    ) : (
                                        <Button disabled className="w-full">
                                            {t('coming_soon', 'Coming Soon')}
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
                        <CardTitle>{t('settings_current_storage_title', 'Current Storage Configuration')}</CardTitle>
                        <CardDescription>
                            {t('settings_current_storage_description', 'Information about your current storage setup')}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <div className="text-sm font-medium text-muted-foreground">{t('settings_default_storage_disk', 'Default Storage Disk')}</div>
                                <div className="text-lg font-semibold capitalize">{defaultStorageDisk}</div>
                            </div>
                            <div>
                                <div className="text-sm font-medium text-muted-foreground">{t('settings_available_disks', 'Available Disks')}</div>
                                <div className="flex flex-wrap gap-2 mt-1">
                                    {availableDisks.map((disk) => (
                                        <span
                                            key={disk}
                                            className={`px-2 py-1 text-xs rounded-full ${
                                                disk === defaultStorageDisk
                                                    ? 'bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-400'
                                                    : 'bg-muted text-muted-foreground'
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
