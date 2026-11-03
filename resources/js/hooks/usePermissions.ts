import { usePage } from '@inertiajs/react';

interface User {
  id: number;
  name: string;
  email: string;
  permissions?: string[];
  /** Every permission check, answered by the server (HandleInertiaRequests). */
  can?: Record<string, boolean>;
  roles?: Array<{
    name: string;
    slug: string;
    permissions: Array<{
      slug: string;
    }>;
  }>;
}

type PageProps = {
  auth: {
    user: User;
  };
};

export function usePermissions() {
  const { auth } = usePage<PageProps>().props;
  const user = auth.user;

  const hasPermission = (permission: string): boolean => {
    if (!user) return false;

    // The server answers every check (roles, exceptions, expiry, Super Admin) in auth.user.can.
    return user.can?.[permission] ?? false;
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
