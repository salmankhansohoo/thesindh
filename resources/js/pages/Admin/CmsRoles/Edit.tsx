import { AccessChangeLog } from '@/components/access/access-change-log';
import { RoleForm } from '@/components/access/role-form';
import type { AccessChange, ContentTypeOption, PermissionMatrixData } from '@/components/access/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';

interface Props {
  role: {
    id: number;
    name: string;
    description?: string | null;
    permissions: string[];
    content_types: number[] | null;
    is_system_role: boolean;
    is_active: boolean;
  };
  matrix: PermissionMatrixData;
  contentTypes: ContentTypeOption[];
  grantable: string[];
  mayLeaveUnlimited: boolean;
  changes: AccessChange[];
}

export default function CmsRoleEdit({ role, matrix, contentTypes, grantable, mayLeaveUnlimited, changes }: Props) {
  return (
    <AppLayout>
      <Head title={`Edit Role: ${role.name}`} />

      <div className="space-y-8 fade-in">
        <div className="flex items-center justify-between rounded-b-2xl bg-white/80 px-2 py-4 shadow-md backdrop-blur-md dark:bg-neutral-900/80">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" asChild>
              <Link href={route('admin.cms-roles.index')}>
                <ArrowLeft className="h-4 w-4" />
                Back to Roles
              </Link>
            </Button>
            <div>
              <h1 className="text-lg font-bold tracking-tight md:text-2xl">Edit role: {role.name}</h1>
              <p className="text-sm text-muted-foreground">Permissions and content types for everyone with this role</p>
            </div>
          </div>
          <Badge variant={role.is_system_role ? 'secondary' : 'outline'} className="rounded-full px-3 py-1 text-xs">
            {role.is_system_role ? 'Built-in role' : 'Custom role'}
          </Badge>
        </div>

        <RoleForm
          roleId={role.id}
          isSystemRole={role.is_system_role}
          initial={{
            name: role.name,
            description: role.description ?? '',
            permissions: role.permissions,
            content_types: role.content_types,
            is_active: role.is_active,
          }}
          matrix={matrix}
          contentTypes={contentTypes}
          grantable={grantable}
          mayLeaveUnlimited={mayLeaveUnlimited}
        />

        <Card>
          <CardHeader>
            <CardTitle>Change history</CardTitle>
          </CardHeader>
          <CardContent>
            <AccessChangeLog changes={changes} />
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
