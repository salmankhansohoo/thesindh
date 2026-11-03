import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ModernToggle } from '@/components/ui/modern-toggle';
import { Textarea } from '@/components/ui/textarea';
import { useTranslation } from '@/contexts/LanguageContext';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import { Link, useForm } from '@inertiajs/react';
import { Save } from 'lucide-react';
import type { FormEvent } from 'react';
import { ContentTypePicker } from './content-type-picker';
import { PermissionMatrix } from './permission-matrix';
import type { ContentTypeOption, PermissionMatrixData } from './types';

export interface RoleFormValues {
  name: string;
  description: string;
  permissions: string[];
  content_types: number[] | null;
  is_active: boolean;
}

interface Props {
  initial: RoleFormValues;
  /** The role being edited; absent when creating one. */
  roleId?: number;
  isSystemRole?: boolean;
  matrix: PermissionMatrixData;
  contentTypes: ContentTypeOption[];
  grantable: string[];
  mayLeaveUnlimited: boolean;
}

/** Name, permission matrix and content-type allocation of a role (create and edit). */
export function RoleForm({ initial, roleId, isSystemRole = false, matrix, contentTypes, grantable, mayLeaveUnlimited }: Props) {
  const { t } = useTranslation();
  const { data, setData, post, put, processing, errors } = useForm<RoleFormValues>(initial);
  const guard = useUnsavedChangesGuard(data);
  const fieldErrors = errors as Record<string, string | undefined>;
  const permissionError = fieldErrors.permissions ?? Object.entries(fieldErrors).find(([key]) => key.startsWith('permissions.'))?.[1];
  const contentTypeError = fieldErrors.content_types ?? Object.entries(fieldErrors).find(([key]) => key.startsWith('content_types.'))?.[1];

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const options = { preserveScroll: true, onSuccess: () => guard.markSaved() };
    roleId ? put(route('admin.cms-roles.update', roleId), options) : post(route('admin.cms-roles.store'), options);
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      {guard.dialog}
      <Card>
        <CardHeader>
          <CardTitle>{t('admin.access.basic_info', 'Basic information')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">{t('admin.access.role_name', 'Role name')}</Label>
              <Input id="name" value={data.name} onChange={(e) => setData('name', e.target.value)} disabled={isSystemRole} placeholder={t('admin.access.role_name_placeholder', 'Enter role name')} />
              {isSystemRole && <p className="text-xs text-muted-foreground">{t('admin.access.builtin_name', 'Built-in roles keep their name.')}</p>}
              {errors.name && <p className="text-sm text-red-600">{errors.name}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="is_active">{t('admin.access.status', 'Status')}</Label>
              <div className="flex items-center gap-2">
                <ModernToggle id="is_active" checked={data.is_active} onCheckedChange={(checked) => setData('is_active', checked)} />
                <Label htmlFor="is_active">{data.is_active ? t('admin.access.active', 'Active') : t('admin.access.inactive', 'Inactive')}</Label>
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">{t('admin.access.description', 'Description')}</Label>
            <Textarea id="description" value={data.description} onChange={(e) => setData('description', e.target.value)} placeholder={t('admin.access.description_placeholder', 'What this role is for')} rows={3} />
            {errors.description && <p className="text-sm text-red-600">{errors.description}</p>}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('admin.access.permissions', 'Permissions')}</CardTitle>
          <CardDescription>
            {t('admin.access.permissions_help', "Tick what this role may do in each module. Greyed-out boxes are permissions you don't hold yourself, so you can't hand them out.")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <PermissionMatrix matrix={matrix} value={data.permissions} onChange={(permissions) => setData('permissions', permissions)} grantable={grantable} />
          {permissionError && <p className="text-sm text-red-600">{permissionError}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('admin.access.content_types', 'Content types')}</CardTitle>
          <CardDescription>{t('admin.access.content_types_help', 'Limit this role to some sections of the site, for example a Section Editor for History only.')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <ContentTypePicker contentTypes={contentTypes} value={data.content_types} onChange={(value) => setData('content_types', value)} mayChooseAll={mayLeaveUnlimited} />
          {contentTypeError && <p className="text-sm text-red-600">{contentTypeError}</p>}
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-4">
        <Button variant="outline" asChild>
          <Link href={route('admin.cms-roles.index')}>{t('admin.dialogs.cancel', 'Cancel')}</Link>
        </Button>
        <Button type="submit" disabled={processing}>
          <Save className="me-2 h-4 w-4" />
          {processing ? t('admin.access.saving', 'Saving…') : roleId ? t('admin.access.save_changes', 'Save changes') : t('admin.access.create_role', 'Create role')}
        </Button>
      </div>
    </form>
  );
}
