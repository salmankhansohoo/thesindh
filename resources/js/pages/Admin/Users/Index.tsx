import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Edit, Eye, UserPlus, Users as UsersIcon, Trash2, Check, X, Clock, ShieldOff, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { type BreadcrumbItem, type User as AuthUser } from '@/types';
import { useTranslation } from '@/contexts/LanguageContext';
import { motion } from 'framer-motion';
import { usePermissions } from '@/hooks/usePermissions';
import { AccountStatusBadge } from '@/components/Admin/AccountStatusBadge';
import { ACCOUNT_STATUS, SUSPENDED_CONTENT_VISIBILITY } from '@/constants/userAccount';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface Role {
  id: number;
  name: string;
  color: string | null;
}

interface Team {
  id: number;
  name: string;
}

interface StatusOption {
  value: string;
  label: string;
  description: string;
  colorClass?: string;
}

interface User {
  id: number;
  name: string;
  email: string;
  email_verified_at: string | null;
  account_status?: 'pending' | 'approved' | 'rejected' | 'suspended';
  suspended_content_visibility?: 'visible' | 'hidden' | null;
  avatar?: string;
  roles: Role[];
  teams: Team[];
  created_at: string;
  updated_at: string;
}

interface Props {
  users: {
    data: User[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  pendingUsersCount?: number;
  accountStatuses?: StatusOption[];
  suspendedContentVisibilities?: StatusOption[];
  defaultSuspendedContentVisibility?: string;
  canManageSuspendedContentVisibility?: boolean;
  roles?: { id: number; name: string; slug: string }[];
  auth: { user: AuthUser };
}

export default function UsersIndex({
  users,
  pendingUsersCount = 0,
  defaultSuspendedContentVisibility = SUSPENDED_CONTENT_VISIBILITY.VISIBLE,
  canManageSuspendedContentVisibility = false,
  suspendedContentVisibilities = [],
  roles = [],
  auth,
}: Props) {
  const { t } = useTranslation();
  
  const canApproveUsers = usePermissions().hasPermission('users.edit_all');
  
  const breadcrumbs: BreadcrumbItem[] = [
    { title: t('dashboard', 'Dashboard'), href: route('admin.dashboard') },
    { title: t('users', 'Users'), href: route('admin.users.index') },
  ];

  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; user: User | null }>({
    open: false,
    user: null,
  });

  const [statusDialog, setStatusDialog] = useState<{
    open: boolean;
    user: User | null;
    action: 'suspend' | 'reject';
    contentVisibility: string;
  }>({
    open: false,
    user: null,
    action: 'suspend',
    contentVisibility: defaultSuspendedContentVisibility,
  });

  const handleDelete = (user: User) => {
    setDeleteDialog({ open: true, user });
  };

  const canDeleteUser = (targetUser: User) => {
    // Main superadmin (ID 1) can never be deleted
    if (targetUser.id === 1) {
      return false;
    }

    // Check if target user has superadmin role
    const targetHasSuperadminRole = targetUser.roles.some(role =>
      role.name.toLowerCase() === 'superadmin' || role.name.toLowerCase() === 'super admin'
    );

    // If target is a superadmin, only the main superadmin (ID 1) can delete them
    if (targetHasSuperadminRole) {
      return auth.user.id === 1;
    }

    // Regular users can be deleted by any superadmin
    return true;
  };

  // Function to get role priority for sorting
  const getRolePriority = (user: User) => {
    const roleNames = user.roles.map(role => role.name.toLowerCase());

    if (roleNames.includes('superadmin') || roleNames.includes('super admin')) {
      return user.id === 1 ? 0 : 1; // Main superadmin first, then other superadmins
    }
    if (roleNames.includes('admin')) {
      return 2;
    }
    return 3; // Regular users
  };

  // Sort users by role priority
  const sortedUsers = [...users.data].sort((a, b) => {
    const priorityA = getRolePriority(a);
    const priorityB = getRolePriority(b);

    if (priorityA !== priorityB) {
      return priorityA - priorityB;
    }

    // If same priority, sort by name
    return a.name.localeCompare(b.name);
  });

  // Group users by category
  const categorizedUsers = {
    superadmins: sortedUsers.filter(user => {
      const roleNames = user.roles.map(role => role.name.toLowerCase());
      return roleNames.includes('superadmin') || roleNames.includes('super admin');
    }),
    admins: sortedUsers.filter(user => {
      const roleNames = user.roles.map(role => role.name.toLowerCase());
      return roleNames.includes('admin') && !roleNames.includes('superadmin') && !roleNames.includes('super admin');
    }),
    users: sortedUsers.filter(user => {
      const roleNames = user.roles.map(role => role.name.toLowerCase());
      return !roleNames.includes('admin') && !roleNames.includes('superadmin') && !roleNames.includes('super admin');
    })
  };

  const confirmDelete = () => {
    if (!deleteDialog.user) return;

    router.delete(route('admin.users.destroy', deleteDialog.user.id), {
      onSuccess: () => {
        toast.success(t('user_deleted_successfully', 'User deleted successfully'));
        setDeleteDialog({ open: false, user: null });
      },
      onError: (errors) => {
        toast.error(errors.message || t('failed_to_delete_user', 'Failed to delete user'));
      },
    });
  };

  // Approving asks for the person's role, with Contributor pre-selected (decision A8).
  const defaultApprovalRole = roles.find((role) => role.slug === 'contributor')?.id.toString() ?? '';
  const [approveDialog, setApproveDialog] = useState<{ open: boolean; user: User | null; roleId: string }>({
    open: false,
    user: null,
    roleId: defaultApprovalRole,
  });

  const handleApprove = (user: User) => {
    setApproveDialog({ open: true, user, roleId: defaultApprovalRole });
  };

  const confirmApprove = () => {
    if (!approveDialog.user) return;

    router.post(route('admin.users.approve', approveDialog.user.id), approveDialog.roleId ? { role_id: approveDialog.roleId } : {}, {
      preserveScroll: true,
      onSuccess: () => setApproveDialog((current) => ({ ...current, open: false, user: null })),
      onError: (errors) => toast.error(errors.message || t('failed_to_approve_user', 'Failed to approve user')),
    });
  };

  const handleReject = (user: User) => {
    if (canManageSuspendedContentVisibility) {
      setStatusDialog({
        open: true,
        user,
        action: 'reject',
        contentVisibility: user.suspended_content_visibility || defaultSuspendedContentVisibility,
      });
      return;
    }

    router.post(route('admin.users.reject', user.id), {}, {
      preserveScroll: true,
      onSuccess: () => toast.success(t('user_rejected_successfully', 'User registration rejected')),
      onError: (errors) => toast.error(errors.message || t('failed_to_reject_user', 'Failed to reject user')),
    });
  };

  const handleSuspend = (user: User) => {
    setStatusDialog({
      open: true,
      user,
      action: 'suspend',
      contentVisibility: user.suspended_content_visibility || defaultSuspendedContentVisibility,
    });
  };

  const handleUnsuspend = (user: User) => {
    router.post(route('admin.users.unsuspend', user.id), {}, {
      preserveScroll: true,
      onSuccess: () => toast.success(t('user_restored_successfully', 'User restored successfully')),
      onError: (errors) => toast.error(errors.message || t('failed_to_restore_user', 'Failed to restore user')),
    });
  };

  const confirmStatusAction = () => {
    if (!statusDialog.user) return;

    const routeName = statusDialog.action === 'suspend'
      ? 'admin.users.suspend'
      : 'admin.users.reject';

    const payload = canManageSuspendedContentVisibility
      ? { content_visibility: statusDialog.contentVisibility }
      : {};

    router.post(route(routeName, statusDialog.user.id), payload, {
      preserveScroll: true,
      onSuccess: () => {
        toast.success(
          statusDialog.action === 'suspend'
            ? t('user_suspended_successfully', 'User suspended successfully')
            : t('user_rejected_successfully', 'User registration rejected')
        );
        setStatusDialog((current) => ({ ...current, open: false, user: null }));
      },
      onError: (errors) => toast.error(errors.message || t('action_failed', 'Action failed')),
    });
  };

  const renderModerationActions = (user: User) => {
    if (!canApproveUsers || user.id === 1) {
      return null;
    }

    if (user.account_status === ACCOUNT_STATUS.PENDING) {
      return (
        <div className="flex items-center space-x-2">
          <Button size="sm" className="rounded-full" onClick={() => handleApprove(user)}>
            <Check className="mr-1 h-4 w-4" />
            {t('approve', 'Approve')}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="rounded-full text-destructive hover:text-destructive"
            onClick={() => handleReject(user)}
          >
            <X className="mr-1 h-4 w-4" />
            {t('reject', 'Reject')}
          </Button>
        </div>
      );
    }

    if (user.account_status === ACCOUNT_STATUS.SUSPENDED) {
      return (
        <Button size="sm" className="rounded-full" onClick={() => handleUnsuspend(user)}>
          <RotateCcw className="mr-1 h-4 w-4" />
          {t('restore', 'Restore')}
        </Button>
      );
    }

    if (user.account_status === ACCOUNT_STATUS.APPROVED) {
      return (
        <Button
          size="sm"
          variant="outline"
          className="rounded-full text-orange-700 hover:text-orange-700"
          onClick={() => handleSuspend(user)}
        >
          <ShieldOff className="mr-1 h-4 w-4" />
          {t('suspend', 'Suspend')}
        </Button>
      );
    }

    return null;
  };

  const pendingUsers = sortedUsers.filter((user) => user.account_status === ACCOUNT_STATUS.PENDING);
  const suspendedUsers = sortedUsers.filter((user) => user.account_status === ACCOUNT_STATUS.SUSPENDED);

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title={t('user_management', 'User Management')} />

      <motion.div 
        className="w-full mx-auto space-y-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between sticky top-0 z-20 dark:bg-neutral-900/80 backdrop-blur-md py-4 px-2">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{t('users', 'Users')}</h1>
            <p className="text-xs text-muted-foreground">
              {t('manage_users_description', 'Manage users, their roles, and permissions')}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href={route('admin.users.create')} className="cursor-pointer">
              <Button className="rounded-full px-4 py-2 text-sm font-semibold shadow-lg flex items-center gap-2 cursor-pointer hover:shadow-xl transition-shadow">
                <UserPlus className="h-4 w-4" />
                {t('create_user', 'Create User')}
              </Button>
            </Link>
          </div>
        </div>

        {/* Users Table */}
        <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <UsersIcon className="h-5 w-5" />
              <span>{t('all_users', 'All Users')} ({users.total})</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-8">
              {pendingUsers.length > 0 && (
                <motion.div
                  className="space-y-3"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="flex items-center space-x-2">
                    <h3 className="text-lg font-semibold text-amber-600">
                      {t('pending_approvals', 'Pending approvals')}
                    </h3>
                    <Badge variant="secondary" className="text-xs bg-amber-100/80 text-amber-700 rounded-full">
                      {pendingUsersCount || pendingUsers.length}
                    </Badge>
                  </div>
                  <div className="space-y-3">
                    {pendingUsers.map((user, index) => (
                      <motion.div
                        key={user.id}
                        className="flex items-center justify-between p-4 bg-amber-50/80 dark:bg-amber-950/20 rounded-xl shadow-md border border-amber-200/60 dark:border-amber-900/40"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                      >
                        <div className="flex items-center space-x-4">
                          <Avatar className="shadow-md">
                            <AvatarImage src={user.avatar || ''} alt={user.name || ''} />
                            <AvatarFallback className="bg-amber-100 text-amber-700 font-semibold">
                              {(user.name || '').split(' ').map(n => n[0]).join('').toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="space-y-1">
                            <div className="flex items-center space-x-2">
                              <h3 className="font-semibold text-sm">{user.name}</h3>
                              <Badge variant="outline" className="text-xs rounded-full border-amber-300 text-amber-700">
                                <Clock className="mr-1 h-3 w-3" />
                                {t('pending', 'Pending')}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">{user.email}</p>
                            {user.roles.length > 0 && (
                              <div className="flex items-center space-x-1">
                                {user.roles.map((role, roleIndex) => (
                                  <Badge
                                    key={`pending-user-${user.id}-role-${role.id}-${roleIndex}`}
                                    variant="secondary"
                                    style={{ backgroundColor: role.color || undefined }}
                                    className="text-xs rounded-full shadow-sm"
                                  >
                                    {role.name}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                        {canApproveUsers && renderModerationActions(user)}
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}

              {suspendedUsers.length > 0 && (
                <motion.div className="space-y-3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <div className="flex items-center space-x-2">
                    <h3 className="text-lg font-semibold text-orange-600">{t('suspended_users', 'Suspended users')}</h3>
                    <Badge variant="secondary" className="text-xs bg-orange-100/80 text-orange-700 rounded-full">
                      {suspendedUsers.length}
                    </Badge>
                  </div>
                  <div className="space-y-3">
                    {suspendedUsers.map((user) => (
                      <div
                        key={user.id}
                        className="flex items-center justify-between rounded-xl border border-orange-200/60 bg-orange-50/70 p-4 dark:border-orange-900/40 dark:bg-orange-950/20"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold">{user.name}</h3>
                            <AccountStatusBadge
                              status={user.account_status}
                              contentVisibility={user.suspended_content_visibility}
                              showContentVisibility
                            />
                          </div>
                          <p className="text-xs text-muted-foreground">{user.email}</p>
                        </div>
                        {renderModerationActions(user)}
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Superadmins Section */}
              {categorizedUsers.superadmins.length > 0 && (
                <motion.div 
                  className="space-y-3"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="flex items-center space-x-2">
                    <h3 className="text-lg font-semibold text-red-600">{t('superadmins', 'Superadmins')}</h3>
                    <Badge variant="destructive" className="text-xs rounded-full">
                      {categorizedUsers.superadmins.length}
                    </Badge>
                  </div>
                  <div className="space-y-3">
                    {categorizedUsers.superadmins.map((user, index) => (
                      <motion.div 
                        key={user.id} 
                        className="flex items-center justify-between p-4 transition-all duration-200 ease-in-out hover:scale-[1.02] hover:shadow-xl hover:bg-primary/5 bg-white/90 dark:bg-neutral-900/90 rounded-xl shadow-md border-none cursor-pointer"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                        whileHover={{ scale: 1.02, y: -2 }}
                      >
                        <div className="flex items-center space-x-4">
                          <Avatar className="shadow-md">
                            <AvatarImage src={user.avatar || ''} alt={user.name || ''} />
                            <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                              {(user.name || '').split(' ').map(n => n[0]).join('').toUpperCase()}
                            </AvatarFallback>
                          </Avatar>

                          <div className="space-y-1">
                            <div className="flex items-center space-x-2">
                              <h3 className="font-semibold text-sm">{user.name}</h3>
                              {user.id === 1 && (
                                <Badge variant="destructive" className="text-xs rounded-full">
                                  {t('main', 'Main')}
                                </Badge>
                              )}
                              {!user.email_verified_at && (
                                <Badge variant="outline" className="text-xs rounded-full">
                                  {t('unverified', 'Unverified')}
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground">{user.email}</p>

                            {/* User Roles */}
                            {user.roles.length > 0 && (
                              <div className="flex items-center space-x-1">
                                {user.roles.map((role, roleIndex) => (
                                  <Badge
                                    key={`user-${user.id}-role-${role.id}-${roleIndex}`}
                                    variant="secondary"
                                    style={{ backgroundColor: role.color || undefined }}
                                    className="text-xs rounded-full shadow-sm"
                                  >
                                    {role.name}
                                  </Badge>
                                ))}
                              </div>
                            )}

                            {/* User Teams */}
                            {user.teams.length > 0 && (
                              <div className="flex items-center space-x-1">
                                <span className="text-xs text-muted-foreground">{t('teams', 'Teams')}:</span>
                                {user.teams.map((team, teamIndex) => (
                                  <span key={`user-${user.id}-team-${team.id}-${teamIndex}`} className="text-xs text-muted-foreground">
                                    {team.name}{teamIndex < user.teams.length - 1 ? ', ' : ''}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center space-x-2">
                          <Link href={route('admin.users.show', user.id)} className="cursor-pointer">
                            <Button variant="ghost" size="sm" title={t('view_user', 'View user')} className="rounded-full hover:bg-primary/10 transition-colors">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Link href={route('admin.users.edit', user.id)} className="cursor-pointer">
                            <Button variant="ghost" size="sm" title={t('edit_user', 'Edit user')} className="rounded-full hover:bg-primary/10 transition-colors">
                              <Edit className="h-4 w-4" />
                            </Button>
                          </Link>
                          {canDeleteUser(user) && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(user)}
                              className="text-destructive hover:text-destructive hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors cursor-pointer"
                              title={t('delete_user', 'Delete user')}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Admins Section */}
              {categorizedUsers.admins.length > 0 && (
                <motion.div 
                  className="space-y-3"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.1 }}
                >
                  <div className="flex items-center space-x-2">
                    <h3 className="text-lg font-semibold text-orange-600">{t('admins', 'Admins')}</h3>
                    <Badge variant="secondary" className="text-xs bg-orange-100/80 text-orange-700 rounded-full">
                      {categorizedUsers.admins.length}
                    </Badge>
                  </div>
                  <div className="space-y-3">
                    {categorizedUsers.admins.map((user, index) => (
                      <motion.div 
                        key={user.id} 
                        className="flex items-center justify-between p-4 transition-all duration-200 ease-in-out hover:scale-[1.02] hover:shadow-xl hover:bg-primary/5 bg-white/90 dark:bg-neutral-900/90 rounded-xl shadow-md border-none cursor-pointer"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                        whileHover={{ scale: 1.02, y: -2 }}
                      >
                        <div className="flex items-center space-x-4">
                          <Avatar className="shadow-md">
                            <AvatarImage src={user.avatar || ''} alt={user.name || ''} />
                            <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                              {(user.name || '').split(' ').map(n => n[0]).join('').toUpperCase()}
                            </AvatarFallback>
                          </Avatar>

                          <div className="space-y-1">
                            <div className="flex items-center space-x-2">
                              <h3 className="font-semibold text-sm">{user.name}</h3>
                              {!user.email_verified_at && (
                                <Badge variant="outline" className="text-xs rounded-full">
                                  {t('unverified', 'Unverified')}
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground">{user.email}</p>

                            {/* User Roles */}
                            {user.roles.length > 0 && (
                              <div className="flex items-center space-x-1">
                                {user.roles.map((role, roleIndex) => (
                                  <Badge
                                    key={`user-${user.id}-role-${role.id}-${roleIndex}`}
                                    variant="secondary"
                                    style={{ backgroundColor: role.color || undefined }}
                                    className="text-xs rounded-full shadow-sm"
                                  >
                                    {role.name}
                                  </Badge>
                                ))}
                              </div>
                            )}

                            {/* User Teams */}
                            {user.teams.length > 0 && (
                              <div className="flex items-center space-x-1">
                                <span className="text-xs text-muted-foreground">{t('teams', 'Teams')}:</span>
                                {user.teams.map((team, teamIndex) => (
                                  <span key={`user-${user.id}-team-${team.id}-${teamIndex}`} className="text-xs text-muted-foreground">
                                    {team.name}{teamIndex < user.teams.length - 1 ? ', ' : ''}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center space-x-2">
                          <Link href={route('admin.users.show', user.id)} className="cursor-pointer">
                            <Button variant="ghost" size="sm" title={t('view_user', 'View user')} className="rounded-full hover:bg-primary/10 transition-colors">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Link href={route('admin.users.edit', user.id)} className="cursor-pointer">
                            <Button variant="ghost" size="sm" title={t('edit_user', 'Edit user')} className="rounded-full hover:bg-primary/10 transition-colors">
                              <Edit className="h-4 w-4" />
                            </Button>
                          </Link>
                          {canDeleteUser(user) && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(user)}
                              className="text-destructive hover:text-destructive hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors cursor-pointer"
                              title={t('delete_user', 'Delete user')}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Regular Users Section */}
              {categorizedUsers.users.length > 0 && (
                <motion.div 
                  className="space-y-3"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.2 }}
                >
                  <div className="flex items-center space-x-2">
                    <h3 className="text-lg font-semibold text-blue-600">{t('users', 'Users')}</h3>
                    <Badge variant="secondary" className="text-xs bg-blue-100/80 text-blue-700 rounded-full">
                      {categorizedUsers.users.length}
                    </Badge>
                  </div>
                  <div className="space-y-3">
                    {categorizedUsers.users.map((user, index) => (
                      <motion.div 
                        key={user.id} 
                        className="flex items-center justify-between p-4 transition-all duration-200 ease-in-out hover:scale-[1.02] hover:shadow-xl hover:bg-primary/5 bg-white/90 dark:bg-neutral-900/90 rounded-xl shadow-md border-none cursor-pointer"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                        whileHover={{ scale: 1.02, y: -2 }}
                      >
                        <div className="flex items-center space-x-4">
                          <Avatar className="shadow-md">
                            <AvatarImage src={user.avatar || ''} alt={user.name || ''} />
                            <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                              {(user.name || '').split(' ').map(n => n[0]).join('').toUpperCase()}
                            </AvatarFallback>
                          </Avatar>

                          <div className="space-y-1">
                            <div className="flex items-center space-x-2">
                              <h3 className="font-semibold text-sm">{user.name}</h3>
                              {!user.email_verified_at && (
                                <Badge variant="outline" className="text-xs rounded-full">
                                  {t('unverified', 'Unverified')}
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground">{user.email}</p>

                            {/* User Roles */}
                            {user.roles.length > 0 && (
                              <div className="flex items-center space-x-1">
                                {user.roles.map((role, roleIndex) => (
                                  <Badge
                                    key={`user-${user.id}-role-${role.id}-${roleIndex}`}
                                    variant="secondary"
                                    style={{ backgroundColor: role.color || undefined }}
                                    className="text-xs rounded-full shadow-sm"
                                  >
                                    {role.name}
                                  </Badge>
                                ))}
                              </div>
                            )}

                            {/* User Teams */}
                            {user.teams.length > 0 && (
                              <div className="flex items-center space-x-1">
                                <span className="text-xs text-muted-foreground">{t('teams', 'Teams')}:</span>
                                {user.teams.map((team, teamIndex) => (
                                  <span key={`user-${user.id}-team-${team.id}-${teamIndex}`} className="text-xs text-muted-foreground">
                                    {team.name}{teamIndex < user.teams.length - 1 ? ', ' : ''}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center space-x-2">
                          <Link href={route('admin.users.show', user.id)} className="cursor-pointer">
                            <Button variant="ghost" size="sm" title={t('view_user', 'View user')} className="rounded-full hover:bg-primary/10 transition-colors">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Link href={route('admin.users.edit', user.id)} className="cursor-pointer">
                            <Button variant="ghost" size="sm" title={t('edit_user', 'Edit user')} className="rounded-full hover:bg-primary/10 transition-colors">
                              <Edit className="h-4 w-4" />
                            </Button>
                          </Link>
                          {canDeleteUser(user) && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(user)}
                              className="text-destructive hover:text-destructive hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors cursor-pointer"
                              title={t('delete_user', 'Delete user')}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Empty State */}
        {users.data.length === 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
          >
            <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <UsersIcon className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">{t('no_users_found', 'No users found')}</h3>
                <p className="text-muted-foreground text-center mb-4 text-sm">
                  {t('get_started_by_creating_first_user', 'Get started by creating your first user')}
                </p>
                <Link href={route('admin.users.create')} className="cursor-pointer">
                  <Button className="rounded-full shadow-lg hover:shadow-xl transition-shadow">
                    {t('create_user', 'Create User')}
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Pagination */}
        {users.last_page > 1 && (
          <motion.div 
            className="flex items-center justify-center space-x-2"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Button
              variant="outline"
              disabled={users.current_page === 1}
              onClick={() => router.get(route('admin.users.index', { page: users.current_page - 1 }))}
              className="rounded-full"
            >
              {t('previous', 'Previous')}
            </Button>
            <span className="text-sm text-muted-foreground">
              {t('page_x_of_y', 'Page {{current}} of {{total}}', { current: users.current_page.toString(), total: users.last_page.toString() })}
            </span>
            <Button
              variant="outline"
              disabled={users.current_page === users.last_page}
              onClick={() => router.get(route('admin.users.index', { page: users.current_page + 1 }))}
              className="rounded-full"
            >
              {t('next', 'Next')}
            </Button>
          </motion.div>
        )}
      </motion.div>

        {/* Approve dialog */}
        <Dialog open={approveDialog.open} onOpenChange={(open) => setApproveDialog((current) => ({ ...current, open }))}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('approve_user', 'Approve user')}</DialogTitle>
              <DialogDescription>
                {approveDialog.user ? `${approveDialog.user.name} (${approveDialog.user.email})` : ''}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-2">
              <Label>{t('role', 'Role')}</Label>
              <Select value={approveDialog.roleId} onValueChange={(value) => setApproveDialog((current) => ({ ...current, roleId: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder={t('select_role', 'Select a role')} />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role.id} value={role.id.toString()}>
                      {role.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {t('admin.access.approve_role_hint', 'Contributors write drafts that an editor publishes. You can change the role later.')}
              </p>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setApproveDialog((current) => ({ ...current, open: false }))}>
                {t('cancel', 'Cancel')}
              </Button>
              <Button onClick={confirmApprove}>{t('approve', 'Approve')}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Status action dialog */}
        <Dialog open={statusDialog.open} onOpenChange={(open) => setStatusDialog((current) => ({ ...current, open }))}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {statusDialog.action === 'suspend'
                  ? t('suspend_user', 'Suspend user')
                  : t('reject_user', 'Reject user')}
              </DialogTitle>
              <DialogDescription>
                {statusDialog.user
                  ? `${statusDialog.user.name} (${statusDialog.user.email})`
                  : ''}
              </DialogDescription>
            </DialogHeader>

            {canManageSuspendedContentVisibility && (
              <div className="space-y-2">
                <Label>{t('publication_visibility', 'Publication visibility')}</Label>
                <Select
                  value={statusDialog.contentVisibility}
                  onValueChange={(value) => setStatusDialog((current) => ({ ...current, contentVisibility: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {suspendedContentVisibilities.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {suspendedContentVisibilities.find((option) => option.value === statusDialog.contentVisibility)?.description}
                </p>
              </div>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => setStatusDialog((current) => ({ ...current, open: false }))}>
                {t('cancel', 'Cancel')}
              </Button>
              <Button variant={statusDialog.action === 'suspend' ? 'default' : 'destructive'} onClick={confirmStatusAction}>
                {statusDialog.action === 'suspend' ? t('suspend', 'Suspend') : t('reject', 'Reject')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ open, user: null })}>
        <DialogContent className="bg-white/95 dark:bg-neutral-900/95 backdrop-blur-sm rounded-2xl shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg">{t('delete_user', 'Delete User')}</DialogTitle>
            <DialogDescription className="text-sm">
              {t('delete_user_confirmation', 'Are you sure you want to delete the user "{{userName}}"? This action cannot be undone and will permanently remove all user data.', { userName: deleteDialog.user?.name || 'Unknown User' })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialog({ open: false, user: null })}
              className="rounded-full"
            >
              {t('cancel', 'Cancel')}
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              className="rounded-full shadow-lg"
            >
              {t('delete', 'Delete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
