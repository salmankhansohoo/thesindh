import React, { lazy, Suspense } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Image as ImageIcon, Palette, Save } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from '@/contexts/LanguageContext';
import { type BreadcrumbItem } from '@/types';
import axios from 'axios';

const FilePondUploader = lazy(() => import('@/components/FilePondUploader'));

interface PersonalisationData {
  app_logo?: string;
  app_name?: string;
  app_logo_dark?: string;
  favicon?: string;
  copyright_text?: string;
}

interface Props {
  personalisation: PersonalisationData;
  auth: {
    user: {
      id: number;
      name: string;
      email: string;
    };
  };
}

export default function PersonalisationIndex({ personalisation, auth }: Props) {
  const { t } = useTranslation();
  const { data, setData, post, processing, errors } = useForm({
    app_logo: personalisation?.app_logo || '',
    app_name: personalisation?.app_name || '',
    app_logo_dark: personalisation?.app_logo_dark || '',
    favicon: personalisation?.favicon || '',
    copyright_text: personalisation?.copyright_text || '',
  });

  const breadcrumbs: BreadcrumbItem[] = [
    { title: t('navigation.dashboard', 'Dashboard'), href: route('admin.dashboard') },
    { title: t('navigation.settings', 'Settings'), href: route('admin.settings.index') },
    { title: t('navigation.personalisation', 'Personalisation'), href: route('admin.settings.personalisation') },
  ];

  // FilePond server configuration using axios for CSRF-safe upload
  const filePondServer = {
    process: (_fieldName: string, file: File, metadata: any, load: any, error: any, progress: any, abort: any) => {
      const formData = new FormData();
      formData.append('filepond', file); // Always use 'filepond' as the field name

      const source = axios.CancelToken.source();

      axios.post(route('admin.settings.personalisation.upload'), formData, {
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          // Axios will automatically include the CSRF token from the meta tag if present
        },
        onUploadProgress: (e) => {
          progress(true, e.loaded, e.total);
        },
        cancelToken: source.token,
      })
      .then(response => {
        load(response.data.serverId || response.data.id || response.data.path || '');
      })
      .catch((err) => {
        error('Upload failed');
      });

      return {
        abort: () => {
          source.cancel('Upload aborted');
          abort();
        }
      };
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    post(route('admin.settings.personalisation.store'), {
      preserveScroll: true,
      onSuccess: () => {
        toast.success('Personalisation settings updated successfully');
      },
      onError: () => {
        toast.error('Failed to update personalisation settings');
      }
    });
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title={t('navigation.personalisation', 'Personalisation')} />

      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">
            {t('navigation.personalisation', 'Personalisation')}
          </h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Customize your application's appearance and branding
          </p>
        </div>

        <form onSubmit={submit} className="space-y-6">
          {/* App Branding */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" />
                Application Branding
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label htmlFor="app_name">Application Name</Label>
                <Input
                  id="app_name"
                  value={data.app_name}
                  onChange={(e) => setData('app_name', e.target.value)}
                  placeholder="Enter application name"
                  className="mt-1"
                />
                {errors.app_name && (
                  <p className="text-sm text-red-600 mt-1">{errors.app_name}</p>
                )}
              </div>

              <div>
                <Label htmlFor="copyright_text">Copyright Text</Label>
                <Textarea
                  id="copyright_text"
                  value={data.copyright_text}
                  onChange={(e) => setData('copyright_text', e.target.value)}
                  placeholder="Enter copyright text"
                  className="mt-1"
                  rows={3}
                />
                {errors.copyright_text && (
                  <p className="text-sm text-red-600 mt-1">{errors.copyright_text}</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Logo Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ImageIcon className="h-5 w-5" />
                Logo & Images
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <Suspense fallback={<div className="text-sm text-muted-foreground py-4">Loading uploader…</div>}>
              {/* Light Logo */}
              <div className="max-w-xs">
                <FilePondUploader
                  name="app_logo"
                  label="Application Logo (Light Mode)"
                  labelIdle="Drop logo image here or <span class='filepond--label-action'>browse</span>"
                  acceptedFileTypes={['image/jpeg', 'image/png', 'image/gif', 'image/webp']}
                  maxFileSize="5MB"
                  server={filePondServer}
                  onProcessFile={(error, file) => {
                    if (!error && file?.serverId) {
                      setData('app_logo', file.serverId);
                      toast.success('Logo uploaded successfully');
                    }
                  }}
                  onRemoveFile={() => {
                    setData('app_logo', '');
                  }}
                />
                {errors.app_logo && (
                  <p className="text-sm text-red-600 mt-1">{errors.app_logo}</p>
                )}
              </div>

              {/* Dark Logo */}
              <div className="max-w-xs">
                <FilePondUploader
                  name="app_logo_dark"
                  label="Application Logo (Dark Mode)"
                  labelIdle="Drop dark logo image here or <span class='filepond--label-action'>browse</span>"
                  acceptedFileTypes={['image/jpeg', 'image/png', 'image/gif', 'image/webp']}
                  maxFileSize="5MB"
                  server={filePondServer}
                  onProcessFile={(error, file) => {
                    if (!error && file?.serverId) {
                      setData('app_logo_dark', file.serverId);
                      toast.success('Dark logo uploaded successfully');
                    }
                  }}
                  onRemoveFile={() => {
                    setData('app_logo_dark', '');
                  }}
                />
                {errors.app_logo_dark && (
                  <p className="text-sm text-red-600 mt-1">{errors.app_logo_dark}</p>
                )}
              </div>

              {/* Favicon */}
              <div className="max-w-xs">
                <FilePondUploader
                  name="favicon"
                  label="Favicon"
                  labelIdle="Drop favicon here or <span class='filepond--label-action'>browse</span>"
                  acceptedFileTypes={['image/x-icon', 'image/png', 'image/gif', 'image/jpeg']}
                  maxFileSize="1MB"
                  server={filePondServer}
                  onProcessFile={(error, file) => {
                    if (!error && file?.serverId) {
                      setData('favicon', file.serverId);
                      toast.success('Favicon uploaded successfully');
                    }
                  }}
                  onRemoveFile={() => {
                    setData('favicon', '');
                  }}
                />
                {errors.favicon && (
                  <p className="text-sm text-red-600 mt-1">{errors.favicon}</p>
                )}
              </div>
              </Suspense>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={processing}
              className="flex items-center gap-2"
            >
              <Save className="h-4 w-4" />
              {processing ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
