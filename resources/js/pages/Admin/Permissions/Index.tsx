import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Shield } from 'lucide-react';
import { type BreadcrumbItem, type User as AuthUser } from '@/types';
import { useTranslation } from '@/contexts/LanguageContext';
import { useAccessLabels } from '@/components/access/permission-matrix';

interface ModulePermission {
  id: number | null;
  slug: string;
  label: string;
  roles: string[];
}

interface Module {
  key: string;
  label: string;
  permissions: ModulePermission[];
}

interface Props {
  modules: Module[];
  auth: { user: AuthUser };
}

/**
 * The permissions the CMS checks, by module, and which roles hold each. Permissions are defined in
 * code, so there is nothing to create or edit here: roles are changed on the role screens.
 */
export default function PermissionsIndex({ modules, auth }: Props) {
  const { t } = useTranslation();
  const labels = useAccessLabels();

  const breadcrumbs: BreadcrumbItem[] = [
    { title: t('dashboard', 'Dashboard'), href: route('admin.dashboard') },
    { title: t('permissions', 'Permissions'), href: route('admin.permissions.index') },
  ];

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title={t('permissions', 'Permissions')} />

      <div className="w-full space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 px-2 py-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{t('permissions', 'Permissions')}</h1>
            <p className="text-xs text-muted-foreground">
              {t('admin.access.permissions_from_code', 'Permissions are defined by the CMS. Change who holds them on the role screens.')}
            </p>
          </div>
          <Link href={route('admin.cms-roles.index')} className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm hover:bg-muted">
            <Shield className="h-4 w-4" />
            {t('roles', 'Roles')}
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {modules.map((module) => (
            <Card key={module.key} className="rounded-2xl border-none bg-white/80 shadow-xl dark:bg-neutral-900/80">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">{labels.module(module.key, module.label)}</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="divide-y">
                  {module.permissions.map((permission) => (
                    <li key={permission.slug} className="flex flex-wrap items-start justify-between gap-2 py-2">
                      <div>
                        {permission.id ? (
                          <Link href={route('admin.permissions.show', permission.id)} className="text-sm font-medium hover:underline">
                            {labels.action(permission.slug.split('.')[1], permission.label)}
                          </Link>
                        ) : (
                          <span className="text-sm font-medium">{labels.action(permission.slug.split('.')[1], permission.label)}</span>
                        )}
                        <p className="font-mono text-xs text-muted-foreground">{permission.slug}</p>
                      </div>
                      <div className="flex max-w-[60%] flex-wrap justify-end gap-1">
                        {permission.roles.length === 0 ? (
                          <span className="text-xs text-muted-foreground">{t('admin.access.no_role_holds', 'No role')}</span>
                        ) : (
                          permission.roles.map((role) => (
                            <Badge key={role} variant="secondary" className="text-xs">{role}</Badge>
                          ))
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
