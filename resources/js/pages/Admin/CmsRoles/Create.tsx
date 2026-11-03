import { RoleForm } from '@/components/access/role-form';
import type { ContentTypeOption, PermissionMatrixData } from '@/components/access/types';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/contexts/LanguageContext';
import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';

interface Props {
  matrix: PermissionMatrixData;
  contentTypes: ContentTypeOption[];
  grantable: string[];
  mayLeaveUnlimited: boolean;
}

export default function CreateCmsRole({ matrix, contentTypes, grantable, mayLeaveUnlimited }: Props) {
  const { t } = useTranslation();

  return (
    <AppLayout>
      <Head title={t('admin.access.create_role', 'Create role')} />

      <div className="space-y-8 fade-in">
        <div className="flex items-center gap-4 rounded-b-2xl bg-white/80 px-2 py-4 shadow-md backdrop-blur-md dark:bg-neutral-900/80">
          <Button variant="ghost" size="sm" asChild>
            <Link href={route('admin.cms-roles.index')}>
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
              {t('admin.access.back_to_roles', 'Back to Roles')}
            </Link>
          </Button>
          <div>
            <h1 className="text-lg font-bold tracking-tight md:text-2xl">{t('admin.access.create_role', 'Create role')}</h1>
            <p className="text-sm text-muted-foreground">{t('admin.access.create_role_subtitle', 'Start from nothing and tick what the role may do')}</p>
          </div>
        </div>

        <RoleForm
          initial={{ name: '', description: '', permissions: [], content_types: mayLeaveUnlimited ? null : [], is_active: true }}
          matrix={matrix}
          contentTypes={contentTypes}
          grantable={grantable}
          mayLeaveUnlimited={mayLeaveUnlimited}
        />
      </div>
    </AppLayout>
  );
}
