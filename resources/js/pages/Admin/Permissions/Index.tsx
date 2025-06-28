import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Edit, Trash2, Shield, Eye, Key } from 'lucide-react';
import { toast } from 'sonner';
import { type BreadcrumbItem, type User } from '@/types';
import { useTranslation } from '@/contexts/LanguageContext';
import { motion } from 'framer-motion';

interface Permission {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  group: string;
  is_active: boolean;
  sort_order: number;
  roles_count?: number;
  users_count?: number;
  created_at: string;
  updated_at: string;
}

interface Props {
  permissions: {
    data: Permission[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  groups: string[];
  auth: { user: User };
}

export default function PermissionsIndex({ permissions, auth }: Props) {
  const { t } = useTranslation();
  
  const breadcrumbs: BreadcrumbItem[] = [
    { title: t('dashboard', 'Dashboard'), href: route('admin.dashboard') },
    { title: t('permissions', 'Permissions'), href: route('admin.permissions.index') },
  ];
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; permission: Permission | null }>({
    open: false,
    permission: null,
  });

  const handleDelete = (permission: Permission) => {
    setDeleteDialog({ open: true, permission });
  };

  const confirmDelete = () => {
    if (!deleteDialog.permission) return;

    router.delete(route('admin.permissions.destroy', deleteDialog.permission.id), {
      onSuccess: () => {
        toast.success(t('permission_deleted_successfully', 'Permission deleted successfully'));
        setDeleteDialog({ open: false, permission: null });
      },
      onError: (errors) => {
        toast.error(errors.message || t('failed_to_delete_permission', 'Failed to delete permission'));
      },
    });
  };

  // Group permissions by their group
  const groupedPermissions = permissions.data.reduce((acc, permission) => {
    if (!acc[permission.group]) {
      acc[permission.group] = [];
    }
    acc[permission.group].push(permission);
    return acc;
  }, {} as Record<string, Permission[]>);

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title={t('permissions_management', 'Permissions Management')} />

      <motion.div 
        className="w-full mx-auto space-y-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{t('permissions', 'Permissions')}</h1>
            <p className="text-xs text-muted-foreground mt-1">
              {t('manage_system_permissions_and_assignments', 'Manage system permissions and their assignments')}
            </p>
          </div>
          <Link href={route('admin.permissions.create')} className="cursor-pointer">
            <Button className="rounded-full shadow-lg hover:shadow-xl transition-shadow cursor-pointer">
              <Key className="h-4 w-4 mr-2" />
              {t('create_permission', 'Create Permission')}
            </Button>
          </Link>
        </motion.div>

        {/* Permissions by Group */}
        <div className="space-y-6">
          {Object.entries(groupedPermissions).map(([group, groupPermissions], idx) => (
            <motion.div
              key={group}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: idx * 0.08 }}
            >
              <Card className="border-none shadow-xl bg-white/80 dark:bg-neutral-900/80 rounded-2xl">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2 text-lg">
                    <Shield className="h-5 w-5" />
                    <span>{group}</span>
                    <Badge variant="secondary" className="rounded-full px-3 py-1 text-xs shadow-sm">
                      {groupPermissions.length} {t('permissions', 'permissions')}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {groupPermissions.map((permission, index) => (
                      <motion.div
                        key={permission.id}
                        initial={{ opacity: 0, scale: 0.97 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                        whileHover={{ scale: 1.02, y: -2 }}
                        className="p-4 border-none rounded-2xl bg-white/90 dark:bg-neutral-900/90 shadow-md group hover:shadow-xl transition-all duration-200 ease-in-out cursor-pointer"
                      >
                        <div className="flex items-start justify-between">
                          <div className="space-y-1">
                            <div className="flex items-center space-x-2">
                              <h3 className="font-semibold text-sm">{permission.name}</h3>
                              <Badge
                                variant={permission.is_active ? "default" : "secondary"}
                                className="rounded-full px-2 py-1 text-xs shadow-sm"
                              >
                                {permission.is_active ? t('active', 'Active') : t('inactive', 'Inactive')}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground font-mono">
                              {permission.slug}
                            </p>
                            {permission.description && (
                              <p className="text-xs text-muted-foreground">
                                {permission.description}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center space-x-1">
                            <Link href={route('admin.permissions.show', permission.id)} className="cursor-pointer">
                              <Button variant="ghost" size="sm" className="rounded-full hover:bg-primary/10 transition-colors cursor-pointer">
                                <Eye className="h-4 w-4" />
                              </Button>
                            </Link>
                            <Link href={route('admin.permissions.edit', permission.id)} className="cursor-pointer">
                              <Button variant="ghost" size="sm" className="rounded-full hover:bg-primary/10 transition-colors cursor-pointer">
                                <Edit className="h-4 w-4" />
                              </Button>
                            </Link>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(permission)}
                              className="text-destructive hover:text-destructive hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-xs text-muted-foreground mt-2">
                          <span>{permission.roles_count || 0} {t('roles', 'roles')}</span>
                          <span>{permission.users_count || 0} {t('users', 'users')}</span>
                          <span>{t('order', 'Order')}: {permission.sort_order}</span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Empty State */}
        {permissions.data.length === 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
          >
            <Card className="border-none shadow-xl bg-white/80 dark:bg-neutral-900/80 rounded-2xl">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Key className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">{t('no_permissions_found', 'No permissions found')}</h3>
                <p className="text-muted-foreground text-center mb-4 text-sm">
                  {t('get_started_by_creating_first_permission', 'Get started by creating your first permission')}
                </p>
                <Link href={route('admin.permissions.create')} className="cursor-pointer">
                  <Button className="rounded-full shadow-lg hover:shadow-xl transition-shadow cursor-pointer">{t('create_permission', 'Create Permission')}</Button>
                </Link>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Pagination */}
        {permissions.last_page > 1 && (
          <motion.div 
            className="flex items-center justify-center space-x-2"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Button
              variant="outline"
              disabled={permissions.current_page === 1}
              onClick={() => router.get(route('admin.permissions.index', { page: permissions.current_page - 1 }))}
              className="rounded-full cursor-pointer"
            >
              {t('previous', 'Previous')}
            </Button>
            <span className="text-sm text-muted-foreground">
              {t('page_x_of_y', 'Page {{current}} of {{total}}', { current: permissions.current_page.toString(), total: permissions.last_page.toString() })}
            </span>
            <Button
              variant="outline"
              disabled={permissions.current_page === permissions.last_page}
              onClick={() => router.get(route('admin.permissions.index', { page: permissions.current_page + 1 }))}
              className="rounded-full cursor-pointer"
            >
              {t('next', 'Next')}
            </Button>
          </motion.div>
        )}
      </motion.div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ open, permission: null })}>
        <DialogContent className="rounded-2xl shadow-2xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-sm border-none">
          <DialogHeader>
            <DialogTitle className="text-lg">{t('delete_permission', 'Delete Permission')}</DialogTitle>
            <DialogDescription className="text-sm">
              {t('delete_permission_confirmation', 'Are you sure you want to delete the permission "{{name}}"? This action cannot be undone.', { name: deleteDialog.permission?.name || 'Unknown Permission' })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialog({ open: false, permission: null })}
              className="rounded-full cursor-pointer"
            >
              {t('cancel', 'Cancel')}
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              className="rounded-full shadow-lg cursor-pointer"
            >
              {t('delete', 'Delete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
