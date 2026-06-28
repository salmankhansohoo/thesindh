import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ModernToggle } from '@/components/ui/modern-toggle';
import { Separator } from '@/components/ui/separator';
import { Shield, Key, Clock, Smartphone, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from '@/contexts/LanguageContext';
import { type BreadcrumbItem } from '@/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface Settings {
  password_expiry?: boolean;
  passwordless_login?: boolean;
  two_factor_authentication?: boolean;
}

interface VisibilityOption {
  value: string;
  label: string;
  description: string;
}

interface Props {
  settings: Settings;
  defaultSuspendedContentVisibility?: string;
  suspendedContentVisibilities?: VisibilityOption[];
  auth: { user: any };
}

export default function SecuritySettings({
  settings,
  auth,
  defaultSuspendedContentVisibility = 'visible',
  suspendedContentVisibilities = [],
}: Props) {
  const { t } = useTranslation();
  const { data, setData, post, processing, errors } = useForm({
    password_expiry: Boolean(settings?.password_expiry ?? false),
    passwordless_login: Boolean(settings?.passwordless_login ?? true),
    two_factor_authentication: Boolean(settings?.two_factor_authentication ?? false),
    default_suspended_content_visibility: defaultSuspendedContentVisibility,
  });

  const breadcrumbs: BreadcrumbItem[] = [
    { title: t('navigation.dashboard', 'Dashboard'), href: route('admin.dashboard') },
    { title: t('navigation.settings', 'Settings'), href: route('admin.settings.index') },
    { title: t('navigation.security', 'Security Settings'), href: route('admin.settings.security') },
  ];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    post(route('admin.settings.security.update'), {
      preserveScroll: true,
      onSuccess: () => {
        toast.success('Security settings updated successfully');
      },
      onError: () => {
        toast.error('Failed to update security settings');
      }
    });
  };

  const securityFeatures = [
    {
      id: 'password_expiry',
      title: 'Password Expiry',
      description: 'Force users to change passwords after 90 days',
      icon: Clock,
      enabled: data.password_expiry,
    },
    {
      id: 'passwordless_login',
      title: 'Passwordless Login',
      description: 'Allow users to login using magic links sent via email',
      icon: Key,
      enabled: data.passwordless_login,
    },
    {
      id: 'two_factor_authentication',
      title: 'Two-Factor Authentication',
      description: 'Require 2FA for enhanced account security',
      icon: Smartphone,
      enabled: data.two_factor_authentication,
    },
  ];

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title={t('navigation.security', 'Security Settings')} />

      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">
            {t('navigation.security', 'Security & Authentication Settings')}
          </h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Configure system-wide security policies and authentication requirements
          </p>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center space-y-0 pb-2">
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-blue-50 dark:bg-blue-900/50 rounded-lg">
                <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <CardTitle>Authentication Policies</CardTitle>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Control how users authenticate and secure their accounts
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="space-y-6">
              <div className="space-y-6">
                {securityFeatures.map((feature, index) => (
                  <div key={feature.id}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                          <feature.icon className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                        </div>
                        <div className="space-y-1">
                          <Label
                            htmlFor={feature.id}
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                          >
                            {feature.title}
                          </Label>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {feature.description}
                          </p>
                        </div>
                      </div>
                      <ModernToggle
                        id={feature.id}
                        checked={feature.enabled}
                        onCheckedChange={(checked) => setData(feature.id as keyof typeof data, checked)}
                      />
                    </div>
                    {index < securityFeatures.length - 1 && (
                      <Separator className="mt-6" />
                    )}
                  </div>
                ))}
              </div>

              <Separator />

              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <div className="rounded-lg bg-gray-50 p-2 dark:bg-gray-800">
                    <Eye className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="default_suspended_content_visibility">
                      Default publication visibility for suspended users
                    </Label>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Used when a Super Admin suspends or rejects a user without choosing a per-user override.
                    </p>
                  </div>
                </div>
                <Select
                  value={data.default_suspended_content_visibility}
                  onValueChange={(value) => setData('default_suspended_content_visibility', value)}
                >
                  <SelectTrigger id="default_suspended_content_visibility">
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
              </div>

              <div className="flex justify-end border-t border-gray-200 pt-6 dark:border-gray-700">
                <Button
                  type="submit"
                  disabled={processing}
                  className="flex items-center gap-2"
                >
                  <Shield className="h-4 w-4" />
                  {processing ? 'Saving...' : 'Save Security Settings'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Security Recommendations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 rounded-full bg-green-500 mt-2"></div>
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    Enable Two-Factor Authentication
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Adds an extra layer of security to user accounts
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 rounded-full bg-blue-500 mt-2"></div>
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    Regular Password Updates
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Force users to update passwords periodically
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 rounded-full bg-purple-500 mt-2"></div>
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    Monitor Login Activity
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Keep track of user login patterns and suspicious activities
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
