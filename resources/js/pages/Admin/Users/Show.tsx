import React, { useState, useEffect } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ArrowLeft, Edit, Shield, Users, Plus, X, CheckCircle, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { type BreadcrumbItem, type User as AuthUser } from '@/types';
import { useTranslation } from '@/contexts/LanguageContext';
import { motion } from 'framer-motion';
import { AccessChangeLog } from '@/components/access/access-change-log';
import { EffectiveAccess } from '@/components/access/effective-access';
import { UserContentTypeExceptions } from '@/components/access/user-content-type-exceptions';
import type { UserAccessProps } from '@/components/access/types';

interface Role {
  id: number;
  name: string;
  slug: string;
  color: string | null;
  description: string | null;
}

interface Permission {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  group: string;
}

interface Team {
  id: number;
  name: string;
  slug: string;
  description: string | null;
}

interface UserRole {
  id: number;
  role: Role;
  team_id: number | null;
  team?: Team;
  expires_at: string | null;
  created_at: string;
}

interface UserPermission {
  id: number;
  permission: Permission;
  team_id: number | null;
  team?: Team;
  granted: boolean;
  expires_at: string | null;
  created_at: string;
}

interface User {
  id: number;
  name: string;
  email: string;
  email_verified_at: string | null;
  avatar?: string;
  user_roles: UserRole[];
  user_permissions: UserPermission[];
  created_at: string;
  updated_at: string;
}

interface Props {
  user: User;
  available_roles: Role[];
  available_permissions: Permission[];
  available_teams: Team[];
  access: UserAccessProps;
  auth: { user: AuthUser };
  flash?: {
    success?: string;
    error?: string;
  };
}

export default function UsersShow({ user, available_roles, available_permissions, available_teams, access, auth, flash }: Props) {
  const { t } = useTranslation();
  const [showAssignRole, setShowAssignRole] = useState(false);
  const [showGrantPermission, setShowGrantPermission] = useState(false);
  const [removeRoleDialog, setRemoveRoleDialog] = useState<{ open: boolean; userRoleId: number | null }>({
    open: false,
    userRoleId: null,
  });
  const [revokePermissionDialog, setRevokePermissionDialog] = useState<{ open: boolean; userPermissionId: number | null }>({
    open: false,
    userPermissionId: null,
  });


  const breadcrumbs: BreadcrumbItem[] = [
    { title: t('dashboard', 'Dashboard'), href: route('admin.dashboard') },
    { title: t('users', 'Users'), href: route('admin.users.index') },
    { title: user.name, href: route('admin.users.show', user.id) },
  ];

  const assignRoleForm = useForm({
    role_id: '',
    team_id: 'none',
    expires_at: '',
  });

  const grantPermissionForm = useForm({
    permission_id: '',
    team_id: 'none',
    type: 'grant' as 'grant' | 'deny',
    expires_at: '',
  });

  const handleAssignRole = (e: React.FormEvent) => {
    e.preventDefault();

    assignRoleForm.transform((data) => ({
      ...data,
      team_id: data.team_id === 'none' ? '' : data.team_id,
    }));

    assignRoleForm.post(route('admin.users.assignRole', user.id), {
      onSuccess: () => {
        setShowAssignRole(false);
        assignRoleForm.reset();
      },
    });
  };

  const handleGrantPermission = (e: React.FormEvent) => {
    e.preventDefault();
    const endpoint = grantPermissionForm.data.type === 'grant'
      ? route('admin.users.grantPermission', user.id)
      : route('admin.users.denyPermission', user.id);

    grantPermissionForm.transform((data) => ({
      ...data,
      team_id: data.team_id === 'none' ? '' : data.team_id,
    }));

    grantPermissionForm.post(endpoint, {
      onSuccess: () => {
        setShowGrantPermission(false);
        grantPermissionForm.reset();
      },
    });
  };

  const handleRemoveRole = (userRoleId: number) => {
    setRemoveRoleDialog({ open: true, userRoleId });
  };

  const confirmRemoveRole = () => {
    if (!removeRoleDialog.userRoleId) return;

    router.delete(route('admin.users.removeRole', user.id), {
      data: { user_role_id: removeRoleDialog.userRoleId },
      onSuccess: () => {
        setRemoveRoleDialog({ open: false, userRoleId: null });
      },
    });
  };

  const handleRevokePermission = (userPermissionId: number) => {
    setRevokePermissionDialog({ open: true, userPermissionId });
  };

  const confirmRevokePermission = () => {
    if (!revokePermissionDialog.userPermissionId) return;

    router.delete(route('admin.users.revokePermission', user.id), {
      data: { user_permission_id: revokePermissionDialog.userPermissionId },
      onSuccess: () => {
        setRevokePermissionDialog({ open: false, userPermissionId: null });
      },
      onError: (errors) => {
        console.error('Permission revoke failed:', errors);
      },
    });
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title={`${t('user', 'User')}: ${user.name}`} />

      {/* Profile Picture Preview */}
      <div className="flex flex-col md:flex-row md:items-start gap-6 mb-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-xs mx-auto md:mx-0 md:mr-8"
        >
          <div className="relative flex flex-col items-center justify-center bg-white/70 dark:bg-neutral-900/70 rounded-2xl shadow-xl p-6 backdrop-blur-md border border-muted-foreground/10">
            <div className="relative mb-2">
              <div className="overflow-hidden rounded-full border-4 border-white dark:border-neutral-800 shadow-lg" style={{ width: 144, height: 144, background: '#f3f4f6' }}>
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt="Profile Preview"
                    className="object-cover w-full h-full"
                    draggable={false}
                  />
                ) : (
                  <div className="flex items-center justify-center w-full h-full text-4xl text-muted-foreground bg-muted">
                    <span role="img" aria-label="avatar">👤</span>
                  </div>
                )}
              </div>
            </div>
            <div className="text-center">
              <div className="font-semibold text-sm mb-1">Profile Picture</div>
            </div>
          </div>
        </motion.div>
        <div className="flex-1">
          <div className="space-y-6">
            {/* Header */}
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="flex items-center justify-between"
            >
              <div className="flex items-center space-x-4">
                <Button
                  variant="ghost"
                  onClick={() => router.get(route('admin.users.index'))}
                  className="rounded-full shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  {t('back_to_users', 'Back to Users')}
                </Button>
                <div className="flex items-center space-x-4">
                  <Avatar className="h-12 w-12 shadow-lg">
                    <AvatarImage src={user.avatar} alt={user.name} />
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                      {user.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center space-x-2 mb-1">
                      <h1 className="text-2xl font-bold tracking-tight">{user.name}</h1>
                      {!user.email_verified_at && (
                        <Badge variant="destructive" className="text-xs px-2 py-1 rounded-full">
                          {t('unverified', 'Unverified')}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{user.email}</p>
                  </div>
                </div>
              </div>

              <Link href={route('admin.users.edit', user.id)}>
                <Button className="rounded-full shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer">
                  <Edit className="h-4 w-4 mr-2" />
                  {t('edit_user', 'Edit User')}
                </Button>
              </Link>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="grid gap-6 lg:grid-cols-2"
            >
              {/* User Roles */}
              <Card className="border-none shadow-xl bg-white/80 dark:bg-neutral-900/80 rounded-2xl">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center space-x-2 text-lg">
                      <Shield className="h-5 w-5" />
                      <span>{t('roles', 'Roles')} ({user.user_roles.length})</span>
                    </CardTitle>
                    {access.can_manage && <Button
                      size="sm"
                      onClick={() => setShowAssignRole(!showAssignRole)}
                      className="rounded-full shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      {t('assign_role', 'Assign Role')}
                    </Button>}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t('admin.access.one_role_hint', 'A person has one role. Choosing another (without a team) replaces it.')}
                  </p>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Assign Role Form */}
                  {showAssignRole && (
                    <motion.form 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      onSubmit={handleAssignRole} 
                      className="p-4 border border-muted-foreground/10 rounded-xl space-y-4 bg-muted/30"
                    >
                      <div className="space-y-2">
                        <Label className="text-xs font-semibold">{t('role', 'Role')}</Label>
                        <Select
                          value={assignRoleForm.data.role_id}
                          onValueChange={(value) => assignRoleForm.setData('role_id', value)}
                        >
                          <SelectTrigger className="text-xs rounded-xl shadow-sm">
                            <SelectValue placeholder={t('select_role', 'Select a role')} />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl">
                            {available_roles?.map((role) => (
                              <SelectItem key={role.id} value={role.id.toString()}>
                                {role.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-xs font-semibold">{t('team_optional', 'Team (Optional)')}</Label>
                        <Select
                          value={assignRoleForm.data.team_id}
                          onValueChange={(value) => assignRoleForm.setData('team_id', value)}
                        >
                          <SelectTrigger className="text-xs rounded-xl shadow-sm">
                            <SelectValue placeholder={t('select_team_optional', 'Select a team (optional)')} />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl">
                            <SelectItem value="none">{t('no_team', 'No Team')}</SelectItem>
                            {available_teams?.map((team) => (
                              <SelectItem key={team.id} value={team.id.toString()}>
                                {team.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-xs font-semibold">{t('expires_at_optional', 'Expires At (Optional)')}</Label>
                        <Input
                          type="datetime-local"
                          value={assignRoleForm.data.expires_at}
                          onChange={(e) => assignRoleForm.setData('expires_at', e.target.value)}
                          className="text-xs rounded-xl shadow-sm"
                        />
                      </div>

                      <div className="flex items-center space-x-2">
                        <Button type="submit" size="sm" disabled={assignRoleForm.processing} className="rounded-full shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer">
                          {t('assign_role', 'Assign Role')}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setShowAssignRole(false)}
                          className="rounded-full shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer"
                        >
                          {t('cancel', 'Cancel')}
                        </Button>
                      </div>
                    </motion.form>
                  )}

                  {/* Current Roles */}
                  <div className="space-y-3">
                    {user.user_roles.map((userRole) => (
                      <motion.div 
                        key={userRole.id} 
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center justify-between p-3 border border-muted-foreground/10 rounded-xl bg-muted/20 hover:bg-muted/30 transition-all duration-200 cursor-pointer"
                      >
                        <div>
                          <div className="flex items-center space-x-2">
                            <Badge
                              style={{ backgroundColor: userRole.role.color || undefined }}
                              className="text-xs px-2 py-1 rounded-full"
                            >
                              {userRole.role.name}
                            </Badge>
                            {userRole.team && (
                              <Badge variant="outline" className="text-xs px-2 py-1 rounded-full">
                                {t('team', 'Team')}: {userRole.team.name}
                              </Badge>
                            )}
                          </div>
                          {userRole.expires_at && (
                            <p className="text-xs text-muted-foreground mt-1">
                              {t('expires', 'Expires')}: {new Date(userRole.expires_at).toLocaleDateString()}
                            </p>
                          )}
                          {userRole.role.description && (
                            <p className="text-xs text-muted-foreground mt-1">
                              {userRole.role.description}
                            </p>
                          )}
                        </div>
                        {access.can_manage && <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveRole(userRole.id)}
                          className="text-destructive hover:text-destructive rounded-full cursor-pointer"
                          aria-label={t('remove_role', 'Remove role')}
                        >
                          <X className="h-4 w-4" />
                        </Button>}
                      </motion.div>
                    ))}

                    {user.user_roles.length === 0 && (
                      <p className="text-xs text-muted-foreground">{t('no_roles_assigned', 'No roles assigned')}</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* User Permissions */}
              <Card className="border-none shadow-xl bg-white/80 dark:bg-neutral-900/80 rounded-2xl">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center space-x-2 text-lg">
                      <Users className="h-5 w-5" />
                      <span>{t('admin.access.permission_exceptions', 'Permission exceptions')} ({user.user_permissions.length})</span>
                    </CardTitle>
                    {access.can_manage && <Button
                      size="sm"
                      onClick={() => setShowGrantPermission(!showGrantPermission)}
                      className="rounded-full shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      {t('admin.access.add_exception', 'Add exception')}
                    </Button>}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t('admin.access.permission_exceptions_hint', 'Give or take away one permission for this person only, optionally until a date.')}
                  </p>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Grant Permission Form */}
                  {showGrantPermission && (
                    <motion.form 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      onSubmit={handleGrantPermission} 
                      className="p-4 border border-muted-foreground/10 rounded-xl space-y-4 bg-muted/30"
                    >
                      <div className="space-y-2">
                        <Label className="text-xs font-semibold">{t('permission', 'Permission')}</Label>
                        <Select
                          value={grantPermissionForm.data.permission_id}
                          onValueChange={(value) => grantPermissionForm.setData('permission_id', value)}
                        >
                          <SelectTrigger className="text-xs rounded-xl shadow-sm">
                            <SelectValue placeholder={t('select_permission', 'Select a permission')} />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl">
                            {available_permissions?.map((permission) => (
                              <SelectItem key={permission.id} value={permission.id.toString()}>
                                {permission.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-xs font-semibold">{t('type', 'Type')}</Label>
                        <Select
                          value={grantPermissionForm.data.type}
                          onValueChange={(value: 'grant' | 'deny') => grantPermissionForm.setData('type', value)}
                        >
                          <SelectTrigger className="text-xs rounded-xl shadow-sm">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl">
                            <SelectItem value="grant">{t('grant', 'Grant')}</SelectItem>
                            <SelectItem value="deny">{t('deny', 'Deny')}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-xs font-semibold">{t('team_optional', 'Team (Optional)')}</Label>
                        <Select
                          value={grantPermissionForm.data.team_id}
                          onValueChange={(value) => grantPermissionForm.setData('team_id', value)}
                        >
                          <SelectTrigger className="text-xs rounded-xl shadow-sm">
                            <SelectValue placeholder={t('select_team_optional', 'Select a team (optional)')} />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl">
                            <SelectItem value="none">{t('no_team', 'No Team')}</SelectItem>
                            {available_teams?.map((team) => (
                              <SelectItem key={team.id} value={team.id.toString()}>
                                {team.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-xs font-semibold">Expires At (Optional)</Label>
                        <Input
                          type="datetime-local"
                          value={grantPermissionForm.data.expires_at}
                          onChange={(e) => grantPermissionForm.setData('expires_at', e.target.value)}
                          className="text-xs rounded-xl shadow-sm"
                        />
                      </div>

                      <div className="flex items-center space-x-2">
                        <Button type="submit" size="sm" disabled={grantPermissionForm.processing} className="rounded-full shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer">
                          {grantPermissionForm.data.type === 'grant' ? t('grant', 'Grant') : t('deny', 'Deny')} {t('permission', 'Permission')}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setShowGrantPermission(false)}
                          className="rounded-full shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer"
                        >
                          {t('cancel', 'Cancel')}
                        </Button>
                      </div>
                    </motion.form>
                  )}

                  {/* Current Permissions */}
                  <div className="space-y-3">
                    {user.user_permissions.map((userPermission) => (
                      <motion.div 
                        key={userPermission.id} 
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center justify-between p-3 border border-muted-foreground/10 rounded-xl bg-muted/20 hover:bg-muted/30 transition-all duration-200 cursor-pointer"
                      >
                        <div>
                          <div className="flex items-center space-x-2">
                            {userPermission.granted ? (
                              <CheckCircle className="h-4 w-4 text-green-500" />
                            ) : (
                              <XCircle className="h-4 w-4 text-red-500" />
                            )}
                            <span className="text-xs font-medium">
                              {userPermission.permission.name}
                            </span>
                            <Badge variant={userPermission.granted ? 'default' : 'destructive'} className="text-xs px-2 py-1 rounded-full">
                              {userPermission.granted ? t('grant', 'Grant') : t('deny', 'Deny')}
                            </Badge>
                            {userPermission.team && (
                              <Badge variant="outline" className="text-xs px-2 py-1 rounded-full">
                                {t('team', 'Team')}: {userPermission.team.name}
                              </Badge>
                            )}
                          </div>
                          {userPermission.expires_at && (
                            <p className="text-xs text-muted-foreground mt-1">
                              {t('expires', 'Expires')}: {new Date(userPermission.expires_at).toLocaleDateString()}
                            </p>
                          )}
                          {userPermission.permission.description && (
                            <p className="text-xs text-muted-foreground mt-1">
                              {userPermission.permission.description}
                            </p>
                          )}
                        </div>
                        {access.can_manage && <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRevokePermission(userPermission.id)}
                          className="text-destructive hover:text-destructive rounded-full cursor-pointer"
                          aria-label={t('admin.access.remove_exception', 'Remove exception')}
                        >
                          <X className="h-4 w-4" />
                        </Button>}
                      </motion.div>
                    ))}

                    {user.user_permissions.length === 0 && (
                      <p className="text-xs text-muted-foreground">{t('admin.access.no_permission_exceptions', 'No permission exceptions: this person has what their role gives.')}</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="space-y-6"
            >
              <Card className="border-none shadow-xl bg-white/80 dark:bg-neutral-900/80 rounded-2xl">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg">{t('admin.access.content_type_exceptions', 'Content-type exceptions')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <UserContentTypeExceptions userId={user.id} contentTypes={access.content_types} allocations={access.allocations} canManage={access.can_manage} />
                </CardContent>
              </Card>

              <Card className="border-none shadow-xl bg-white/80 dark:bg-neutral-900/80 rounded-2xl">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg">{t('admin.access.effective_access', 'What this person can do')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <EffectiveAccess effective={access.effective} matrix={access.matrix} contentTypes={access.content_types} />
                </CardContent>
              </Card>

              <Card className="border-none shadow-xl bg-white/80 dark:bg-neutral-900/80 rounded-2xl">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg">{t('admin.access.change_history', 'Access change history')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <AccessChangeLog changes={access.changes} />
                </CardContent>
              </Card>
            </motion.div>

            {/* User Information */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <Card className="border-none shadow-xl bg-white/80 dark:bg-neutral-900/80 rounded-2xl">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg">{t('user_information', 'User Information')}</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label className="text-xs font-semibold">{t('name', 'Name')}</Label>
                    <p className="text-xs text-muted-foreground">{user.name}</p>
                  </div>

                  <div>
                    <Label className="text-xs font-semibold">{t('email', 'Email')}</Label>
                    <p className="text-xs text-muted-foreground">{user.email}</p>
                  </div>

                  <div>
                    <Label className="text-xs font-semibold">{t('email_verified', 'Email Verified')}</Label>
                    <p className="text-xs text-muted-foreground">
                      {user.email_verified_at
                        ? new Date(user.email_verified_at).toLocaleDateString()
                        : t('not_verified', 'Not verified')
                      }
                    </p>
                  </div>

                  <div>
                    <Label className="text-xs font-semibold">{t('created', 'Created')}</Label>
                    <p className="text-xs text-muted-foreground">{new Date(user.created_at).toLocaleDateString()}</p>
                  </div>

                  <div>
                    <Label className="text-xs font-semibold">{t('last_updated', 'Last Updated')}</Label>
                    <p className="text-xs text-muted-foreground">{new Date(user.updated_at).toLocaleDateString()}</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Remove Role Dialog */}
      <Dialog open={removeRoleDialog.open} onOpenChange={(open) => setRemoveRoleDialog({ open, userRoleId: null })}>
        <DialogContent className="border-none shadow-2xl bg-white/95 dark:bg-neutral-900/95 rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg">{t('remove_role', 'Remove Role')}</DialogTitle>
            <DialogDescription className="text-xs">
              {t('remove_role_confirmation', 'Are you sure you want to remove this role? This action cannot be undone.')}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRemoveRoleDialog({ open: false, userRoleId: null })}
              className="rounded-full shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer"
            >
              {t('cancel', 'Cancel')}
            </Button>
            <Button
              variant="destructive"
              onClick={confirmRemoveRole}
              className="rounded-full shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer"
            >
              {t('remove', 'Remove')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revoke Permission Dialog */}
      <Dialog open={revokePermissionDialog.open} onOpenChange={(open) => setRevokePermissionDialog({ open, userPermissionId: null })}>
        <DialogContent className="border-none shadow-2xl bg-white/95 dark:bg-neutral-900/95 rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg">{t('revoke_permission', 'Revoke Permission')}</DialogTitle>
            <DialogDescription className="text-xs">
              {t('revoke_permission_confirmation', 'Are you sure you want to revoke this permission? This action cannot be undone.')}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRevokePermissionDialog({ open: false, userPermissionId: null })}
              className="rounded-full shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer"
            >
              {t('cancel', 'Cancel')}
            </Button>
            <Button
              variant="destructive"
              onClick={confirmRevokePermission}
              className="rounded-full shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer"
            >
              {t('revoke', 'Revoke')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
