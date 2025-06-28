import { usePage } from '@inertiajs/react';

interface User {
  id: number;
  name: string;
  email: string;
  permissions?: string[];
  roles?: Array<{
    name: string;
    slug: string;
    permissions: Array<{
      slug: string;
    }>;
  }>;
}

interface PageProps {
  auth: {
    user: User;
  };
}

export function usePermissions() {
  const { auth } = usePage<PageProps>().props;
  const user = auth.user;

  const hasPermission = (permission: string): boolean => {
    if (!user) return false;

    // Check if user is Super Admin (has all permissions)
    const isSuperAdmin = user.roles?.some(role => role.slug === 'super-admin');
    if (isSuperAdmin) return true;

    // Check direct permissions
    if (user.permissions?.includes(permission)) return true;

    // Check permissions through roles
    const hasRolePermission = user.roles?.some(role =>
      role.permissions?.some(p => p.slug === permission)
    );

    return hasRolePermission || false;
  };

  const hasRole = (roleSlug: string): boolean => {
    if (!user) return false;
    return user.roles?.some(role => role.slug === roleSlug) || false;
  };

  const hasAnyRole = (roleSlugs: string[]): boolean => {
    if (!user) return false;
    return roleSlugs.some(roleSlug => hasRole(roleSlug));
  };

  const hasAnyPermission = (permissions: string[]): boolean => {
    if (!user) return false;
    return permissions.some(permission => hasPermission(permission));
  };

  const canAccess = (requiredPermissions: string | string[]): boolean => {
    if (!user) return false;

    if (typeof requiredPermissions === 'string') {
      return hasPermission(requiredPermissions);
    }

    return hasAnyPermission(requiredPermissions);
  };

  return {
    user,
    hasPermission,
    hasRole,
    hasAnyRole,
    hasAnyPermission,
    canAccess,
    isSuperAdmin: hasRole('super-admin'),
    isAdmin: hasAnyRole(['super-admin', 'admin']),
    isEditor: hasAnyRole(['super-admin', 'admin', 'editor']),
  };
}
