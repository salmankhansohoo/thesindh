import { Head, useForm, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ModernToggle } from '@/components/ui/modern-toggle';
import { confirmDialog } from '@/components/confirm-dialog';
import { useTranslation } from '@/contexts/LanguageContext';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import { type BreadcrumbItem } from '@/types';
import { DatabaseZap, Save } from 'lucide-react';
import type { FormEvent } from 'react';

type FieldType = 'text' | 'secret' | 'email' | 'url' | 'int' | 'bool';
type FieldValue = string | number | boolean | null;

interface Field {
  key: string;
  group: string;
  type: FieldType;
  env: string;
  min: number | null;
  max: number | null;
  /** database: saved here; file: from .env or the built-in default; none: not set. */
  source: 'database' | 'file' | 'none';
  value: FieldValue;
  is_set: boolean;
}

interface Props {
  fields: Field[];
  groups: string[];
}

interface FormData {
  values: Record<string, FieldValue>;
  clear: string[];
}

/**
 * Admin › Settings › Integrations and system: backup destinations, media protection, AI defaults
 * and chat polling, stored in the database instead of .env. Secrets are write-only.
 */
export default function SystemSettings({ fields, groups }: Props) {
  const { t } = useTranslation();

  const initialValue = (field: Field): FieldValue => {
    if (field.type === 'secret') return '';
    if (field.type === 'bool') return Boolean(field.value);
    return field.value ?? '';
  };

  const { data, setData, put, processing, errors } = useForm<FormData>({
    values: Object.fromEntries(fields.map((field) => [field.key, initialValue(field)])),
    clear: [],
  });
  const guard = useUnsavedChangesGuard(data);
  const fieldErrors = errors as Record<string, string | undefined>;

  const breadcrumbs: BreadcrumbItem[] = [
    { title: t('dashboard', 'Dashboard'), href: route('admin.dashboard') },
    { title: t('settings', 'Settings'), href: route('admin.settings.index') },
    { title: t('admin.system_settings.title', 'Integrations and system'), href: route('admin.settings.system') },
  ];

  const setValue = (key: string, value: FieldValue) => setData('values', { ...data.values, [key]: value });
  const toggleClear = (key: string, on: boolean) =>
    setData('clear', on ? [...data.clear, key] : data.clear.filter((item) => item !== key));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    put(route('admin.settings.system.update'), { preserveScroll: true, onSuccess: () => guard.markSaved() });
  };

  const fromFile = fields.filter((field) => field.source === 'file' && field.is_set);

  const importFromEnv = async () => {
    const confirmed = await confirmDialog({
      title: t('admin.system_settings.import_confirm_title', 'Copy the .env values into the database?'),
      description: t(
        'admin.system_settings.import_confirm_body',
        'Every setting that still comes from .env or a default is saved here, secrets included (encrypted). Afterwards those lines can be removed from .env.',
      ),
      confirmLabel: t('admin.system_settings.import_button', 'Copy values from .env'),
    });
    if (confirmed) {
      router.post(route('admin.settings.system.import'), {}, { preserveScroll: true });
    }
  };

  const sourceBadge = (field: Field) => {
    if (field.source === 'database') {
      return <Badge variant="secondary">{t('admin.system_settings.source_database', 'Saved here')}</Badge>;
    }
    if (field.source === 'file') {
      return <Badge variant="outline">{t('admin.system_settings.source_file', 'From .env or default (:env)', { env: field.env })}</Badge>;
    }
    return <Badge variant="outline" className="text-muted-foreground">{t('admin.system_settings.source_none', 'Not set')}</Badge>;
  };

  const renderInput = (field: Field) => {
    const id = `setting-${field.key}`;
    const value = data.values[field.key];

    if (field.type === 'bool') {
      return <ModernToggle id={id} checked={Boolean(value)} onCheckedChange={(checked) => setValue(field.key, checked)} />;
    }

    if (field.type === 'secret') {
      const clearing = data.clear.includes(field.key);
      return (
        <div className="space-y-2">
          <Input
            id={id}
            type="password"
            autoComplete="new-password"
            value={String(value ?? '')}
            disabled={clearing}
            onChange={(e) => setValue(field.key, e.target.value)}
            placeholder={
              field.is_set
                ? t('admin.system_settings.secret_saved', 'Saved. Type a new value to replace it.')
                : t('admin.system_settings.secret_empty', 'Not set')
            }
          />
          {field.source === 'database' && (
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <Checkbox checked={clearing} onCheckedChange={(checked) => toggleClear(field.key, checked === true)} />
              {t('admin.system_settings.remove_saved', 'Remove the saved value (.env applies again)')}
            </label>
          )}
        </div>
      );
    }

    return (
      <Input
        id={id}
        type={field.type === 'int' ? 'number' : field.type === 'email' ? 'email' : field.type === 'url' ? 'url' : 'text'}
        min={field.min ?? undefined}
        max={field.type === 'int' ? (field.max ?? undefined) : undefined}
        maxLength={field.type === 'text' && field.max ? field.max : undefined}
        value={value === null ? '' : String(value)}
        onChange={(e) => setValue(field.key, field.type === 'int' && e.target.value !== '' ? Number(e.target.value) : e.target.value)}
      />
    );
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={t('admin.system_settings.title', 'Integrations and system')} />
      {guard.dialog}

      <form onSubmit={submit} className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">{t('admin.system_settings.title', 'Integrations and system')}</h1>
            <p className="max-w-3xl text-sm text-muted-foreground">
              {t(
                'admin.system_settings.description',
                'Settings that used to need a .env edit. Values saved here win over .env; secrets are encrypted and never shown again.',
              )}
            </p>
          </div>
          {fromFile.length > 0 && (
            <Button type="button" variant="outline" onClick={importFromEnv}>
              <DatabaseZap className="me-2 h-4 w-4" />
              {t('admin.system_settings.import_button', 'Copy values from .env')}
            </Button>
          )}
        </div>

        {groups.map((group) => (
          <Card key={group}>
            <CardHeader>
              <CardTitle>{t(`admin.system_settings.groups.${group}.title`, group)}</CardTitle>
              <CardDescription>{t(`admin.system_settings.groups.${group}.description`, '')}</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {fields
                .filter((field) => field.group === group)
                .map((field) => (
                  <div key={field.key} className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Label htmlFor={`setting-${field.key}`}>{t(`admin.system_settings.fields.${field.key}`, field.key)}</Label>
                      {sourceBadge(field)}
                    </div>
                    {renderInput(field)}
                    {fieldErrors[`values.${field.key}`] && <p className="text-xs text-red-600">{fieldErrors[`values.${field.key}`]}</p>}
                  </div>
                ))}
            </CardContent>
          </Card>
        ))}

        <div className="flex justify-end">
          <Button type="submit" disabled={processing}>
            <Save className="me-2 h-4 w-4" />
            {processing ? t('admin.system_settings.saving', 'Saving…') : t('admin.system_settings.save', 'Save settings')}
          </Button>
        </div>
      </form>
    </AppLayout>
  );
}
