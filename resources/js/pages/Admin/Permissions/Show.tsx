import React from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Edit, Shield, Trash2, Key } from 'lucide-react';
import { toast } from 'sonner';
import { type BreadcrumbItem, type User as AuthUser } from '@/types';
import { useTranslation } from '@/contexts/LanguageContext';
import { motion } from 'framer-motion';
import { useConfirmDialog } from '@/components/confirm-dialog';

interface Role {
    id: number;
    name: string;
}

interface Permission {
    id: number;
    name: string;
    slug: string;
    description?: string;
    group: string;
    is_active: boolean;
    sort_order: number;
    created_at: string;
    updated_at: string;
    roles?: Role[];
    roles_count?: number;
    users_count?: number;
}

interface Props {
    permission: Permission;
    auth: { user: AuthUser };
}

export default function PermissionsShow({ permission, auth }: Props) {
    const { confirm: confirmDialog } = useConfirmDialog();
    const { t } = useTranslation();
    
    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('dashboard', 'Dashboard'), href: route('admin.dashboard') },
        { title: t('permissions', 'Permissions'), href: route('admin.permissions.index') },
        { title: permission.name, href: route('admin.permissions.show', permission.id) },
    ];

    const handleDelete = async () => {
        if (await confirmDialog({ description: t('delete_permission_confirmation', `Are you sure you want to delete the permission "${permission.name}"?`), destructive: true })) {
            router.delete(route('admin.permissions.destroy', permission.id), {
                onSuccess: () => {
                    toast.success(t('permission_deleted_successfully', 'Permission deleted successfully'));
                    router.visit(route('admin.permissions.index'));
                },
                onError: (errors) => {
                    toast.error(errors.message || t('failed_to_delete_permission', 'Failed to delete permission'));
                },
            });
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
            <Head title={`${t('permission', 'Permission')}: ${permission.name}`} />

            <div className="space-y-6">
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="flex items-center justify-between"
                >
                    <div className="flex items-center space-x-4">
                        <Button
                            variant="ghost"
                            onClick={() => router.get(route('admin.permissions.index'))}
                            className="rounded-full shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer"
                        >
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            {t('back_to_permissions', 'Back to Permissions')}
                        </Button>
                        <div>
                            <div className="flex items-center space-x-3 mb-2">
                                <Badge
                                    variant={permission.is_active ? "default" : "secondary"}
                                    className="rounded-full px-2 py-1 text-xs"
                                >
                                    <Key className="h-3 w-3 mr-1" />
                                    {permission.group}
                                </Badge>
                                <Badge variant="outline" className="rounded-full px-2 py-1 text-xs">
                                    {permission.roles_count || permission.roles?.length || 0} {t('roles', 'roles')}
                                </Badge>
                                <Badge variant="outline" className="rounded-full px-2 py-1 text-xs">
                                    {t('order', 'Order')}: {permission.sort_order}
                                </Badge>
                                {!permission.is_active && (
                                    <Badge variant="destructive" className="rounded-full px-2 py-1 text-xs">{t('inactive', 'Inactive')}</Badge>
                                )}
                            </div>
                            <h1 className="text-2xl font-bold tracking-tight">{permission.name}</h1>
                            <p className="text-xs text-muted-foreground font-mono mt-1">{permission.slug}</p>
                            {permission.description && (
                                <p className="text-xs text-muted-foreground mt-2">
                                    {permission.description}
                                </p>
                            )}
                        </div>
                    </div>
                    <div className="flex items-center space-x-2">
                        <Link href={route('admin.permissions.edit', permission.id)} className="cursor-pointer">
                            <Button variant="outline" className="cursor-pointer">
                                <Edit className="h-4 w-4 mr-2" />
                                {t('edit_permission', 'Edit Permission')}
                            </Button>
                        </Link>
                        <Button variant="destructive" onClick={handleDelete} className="cursor-pointer">
                            <Trash2 className="h-4 w-4 mr-2" />
                            {t('delete', 'Delete')}
                        </Button>
                    </div>
                </motion.div>

                <div className="grid gap-6 md:grid-cols-2">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.1 }}
                    >
                        <Card className="border-none shadow-xl bg-white/80 dark:bg-neutral-900/80 rounded-2xl">
                            <CardHeader>
                                <CardTitle className="text-lg">{t('permission_information', 'Permission Information')}</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-3">
                                    <div>
                                        <dt className="text-sm font-medium text-muted-foreground">{t('name', 'Name')}</dt>
                                        <dd className="mt-1 text-sm">{permission.name}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-muted-foreground">{t('slug', 'Slug')}</dt>
                                        <dd className="mt-1 text-sm font-mono">{permission.slug}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-muted-foreground">{t('group', 'Group')}</dt>
                                        <dd className="mt-1 text-sm">{permission.group}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-muted-foreground">{t('sort_order', 'Sort Order')}</dt>
                                        <dd className="mt-1 text-sm">{permission.sort_order}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-muted-foreground">{t('status', 'Status')}</dt>
                                        <dd className="mt-1">
                                            <Badge variant={permission.is_active ? "default" : "secondary"}>
                                                {permission.is_active ? t('active', 'Active') : t('inactive', 'Inactive')}
                                            </Badge>
                                        </dd>
                                    </div>
                                    {permission.description && (
                                        <div>
                                            <dt className="text-sm font-medium text-muted-foreground">{t('description', 'Description')}</dt>
                                            <dd className="mt-1 text-sm">{permission.description}</dd>
                                        </div>
                                    )}
                                    <div>
                                        <dt className="text-sm font-medium text-muted-foreground">{t('created', 'Created')}</dt>
                                        <dd className="mt-1 text-sm">
                                            {new Date(permission.created_at).toLocaleDateString()}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-muted-foreground">{t('last_updated', 'Last Updated')}</dt>
                                        <dd className="mt-1 text-sm">
                                            {new Date(permission.updated_at).toLocaleDateString()}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-muted-foreground">{t('assigned_to_roles', 'Assigned to Roles')}</dt>
                                        <dd className="mt-1 text-sm">
                                            {permission.roles_count || permission.roles?.length || 0} {t('roles', 'roles')}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-muted-foreground">{t('direct_user_assignments', 'Direct User Assignments')}</dt>
                                        <dd className="mt-1 text-sm">
                                            {permission.users_count || 0} {t('users', 'users')}
                                        </dd>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center space-x-2">
                                <Shield className="h-5 w-5" />
                                <span>{t('roles_with_permission', 'Roles with this Permission')}</span>
                                <Badge variant="secondary">
                                    {permission.roles?.length || 0}
                                </Badge>
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {permission.roles && permission.roles.length > 0 ? (
                                <div className="space-y-3">
                                    {permission.roles.map((role) => (
                                        <div key={role.id} className="flex items-center justify-between p-3 border rounded-lg">
                                            <div className="flex items-center space-x-3">
                                                <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center">
                                                    <Shield className="h-4 w-4" />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-medium">{role.name}</p>
                                                </div>
                                            </div>
                                            <Link href={route('admin.roles.show', role.id)}>
                                                <Button variant="ghost" size="sm">
                                                    {t('view_role', 'View Role')}
                                                </Button>
                                            </Link>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-8">
                                    <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                                    <p className="text-sm text-muted-foreground">{t('permission_not_assigned_to_roles', 'This permission is not assigned to any roles yet.')}</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
