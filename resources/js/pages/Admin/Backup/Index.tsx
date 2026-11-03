import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertTriangle, CheckCircle2, Cloud, Database, Download, HardDrive, Server, Trash2, XCircle } from 'lucide-react';
import { useTranslation } from '@/contexts/LanguageContext';
import { type BreadcrumbItem, type User } from '@/types';

interface Destination {
  disk: string;
  configured: boolean;
  missing: string[];
  enabled: boolean;
}

interface Backup {
  path: string;
  date: string;
  size: string;
}

interface DiskInfo {
  disk: string;
  reachable: boolean;
  count: number;
  storageSpace: string;
  backups: Backup[];
}

interface Props {
  destinations: Destination[];
  backupInfo: DiskInfo[];
  lastResult: { status: 'success' | 'failed'; disk: string | null; at: string } | null;
  auth: { user: User };
}

const DESTINATION_ICONS: Record<string, typeof HardDrive> = { backups: Server, google: Cloud, s3: HardDrive };

export default function BackupIndex({ destinations, backupInfo, lastResult, auth }: Props) {
  const { t } = useTranslation();
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [chosen, setChosen] = useState<string[]>(destinations.filter((d) => d.enabled).map((d) => d.disk));
  const [toDelete, setToDelete] = useState<{ disk: string; backup: Backup } | null>(null);

  const label = (disk: string) =>
    ({
      backups: t('admin.backup.destination_server', 'This server (Hostinger)'),
      google: t('admin.backup.destination_google', 'Google Drive'),
      s3: t('admin.backup.destination_s3', 'Amazon S3 or compatible'),
    })[disk] ?? disk;

  const breadcrumbs: BreadcrumbItem[] = [
    { title: t('admin.navigation.dashboard', 'Dashboard'), href: route('admin.dashboard') },
    { title: t('admin.navigation.settings', 'Settings'), href: route('admin.settings.index') },
    { title: t('admin.navigation.backup', 'Backup'), href: route('admin.backup.index') },
  ];

  const runBackup = (onlyDatabase: boolean) => {
    setRunning(true);
    router.post(route('admin.backup.create'), { only_db: onlyDatabase }, { preserveScroll: true, onFinish: () => setRunning(false) });
  };

  const saveDestinations = () => {
    setSaving(true);
    router.post(route('admin.backup.destinations'), { disks: chosen }, { preserveScroll: true, onFinish: () => setSaving(false) });
  };

  const toggle = (disk: string, on: boolean) =>
    setChosen((current) => (on ? [...new Set([...current, disk])] : current.filter((d) => d !== disk)));

  const fileUrl = (name: 'admin.backup.download' | 'admin.backup.delete', disk: string, backup: Backup) =>
    `${route(name, { file: backup.path.split('/').pop() ?? '' })}?disk=${encodeURIComponent(disk)}`;

  const deleteBackup = () => {
    if (!toDelete) return;
    router.delete(fileUrl('admin.backup.delete', toDelete.disk, toDelete.backup), {
      preserveScroll: true,
      onFinish: () => setToDelete(null),
    });
  };

  const unchanged = [...chosen].sort().join() === destinations.filter((d) => d.enabled).map((d) => d.disk).sort().join();

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title={t('admin.backup.title', 'Backups')} />

      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">{t('admin.backup.title', 'Backups')}</h1>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              {t('admin.backup.intro', 'The database and uploaded files are backed up every night at 02:00. You can also back up now.')}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => runBackup(true)} disabled={running}>
              <Database className="h-4 w-4" />
              {t('admin.backup.run_database', 'Database only')}
            </Button>
            <Button onClick={() => runBackup(false)} disabled={running}>
              <Database className="h-4 w-4" />
              {running ? t('admin.backup.starting', 'Starting…') : t('admin.backup.run_full', 'Back up now')}
            </Button>
          </div>
        </div>

        {lastResult && (
          <div
            className={`flex items-center gap-2 rounded-lg border p-3 text-sm ${
              lastResult.status === 'success'
                ? 'border-green-200 bg-green-50 text-green-800 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300'
                : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300'
            }`}
          >
            {lastResult.status === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
            {lastResult.status === 'success'
              ? t('admin.backup.last_success', 'Last backup succeeded (:disk, :date).', { disk: label(lastResult.disk ?? ''), date: new Date(lastResult.at).toLocaleString() })
              : t('admin.backup.last_failed', 'Last backup failed (:disk, :date). The details are in the error log.', { disk: label(lastResult.disk ?? ''), date: new Date(lastResult.at).toLocaleString() })}
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>{t('admin.backup.destinations', 'Where backups are stored')}</CardTitle>
            <CardDescription>
              {t('admin.backup.destinations_help', 'Choose one or more. Google Drive and S3 need their keys in the .env file first.')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {destinations.map((destination) => {
              const Icon = DESTINATION_ICONS[destination.disk] ?? HardDrive;
              return (
                <div key={destination.disk} className="flex items-start justify-between gap-4 rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                  <div className="flex items-start gap-3">
                    <Icon className="mt-0.5 h-5 w-5 text-gray-500 dark:text-gray-400" />
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{label(destination.disk)}</p>
                      {destination.configured ? (
                        <Badge variant="outline" className="mt-1">{t('admin.backup.ready', 'Ready')}</Badge>
                      ) : (
                        <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                          {t('admin.backup.not_set_up', 'Not set up yet. Missing:')}{' '}
                          {destination.missing.map((key) => t(`admin.system_settings.fields.${key}`, key)).join(', ')}.{' '}
                          <Link href={route('admin.settings.system')} className="underline">
                            {t('admin.backup.set_up_link', 'Set it up in Integrations and system')}
                          </Link>
                        </p>
                      )}
                    </div>
                  </div>
                  <Switch
                    checked={chosen.includes(destination.disk)}
                    disabled={!destination.configured || saving}
                    onCheckedChange={(on) => toggle(destination.disk, on)}
                    aria-label={label(destination.disk)}
                  />
                </div>
              );
            })}
            <div className="flex justify-end">
              <Button onClick={saveDestinations} disabled={saving || unchanged || chosen.length === 0}>
                {t('admin.backup.save_destinations', 'Save destinations')}
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {backupInfo.map((info) => (
            <Card key={info.disk}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{label(info.disk)}</CardTitle>
                  <Badge variant={info.reachable ? 'default' : 'destructive'}>
                    {info.reachable ? t('admin.backup.reachable', 'Connected') : t('admin.backup.unreachable', 'Cannot connect')}
                  </Badge>
                </div>
                <CardDescription>
                  {t('admin.backup.summary', ':count backups, :size', { count: String(info.count), size: info.storageSpace })}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {info.backups.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400">{t('admin.backup.none', 'No backups here yet.')}</p>
                ) : (
                  <div className="max-h-72 space-y-2 overflow-y-auto">
                    {info.backups.map((backup) => (
                      <div key={backup.path} className="flex items-center justify-between rounded-lg border border-gray-200 p-2 dark:border-gray-700">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-gray-900 dark:text-white">{backup.path.split('/').pop()}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">{backup.date} • {backup.size}</p>
                        </div>
                        <div className="ms-2 flex items-center gap-1">
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" asChild aria-label={t('admin.backup.download', 'Download')}>
                            <a href={fileUrl('admin.backup.download', info.disk, backup)}>
                              <Download className="h-4 w-4" />
                            </a>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                            onClick={() => setToDelete({ disk: info.disk, backup })}
                            aria-label={t('admin.dialogs.delete', 'Delete')}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        <Dialog open={toDelete !== null} onOpenChange={(open) => !open && setToDelete(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-600" />
                {t('admin.backup.delete_title', 'Delete this backup?')}
              </DialogTitle>
              <DialogDescription>
                {t('admin.backup.delete_help', "This can't be undone.")}
                <br />
                <span className="font-medium text-gray-900 dark:text-white">{toDelete?.backup.path.split('/').pop()}</span>
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setToDelete(null)}>
                {t('admin.dialogs.cancel', 'Cancel')}
              </Button>
              <Button variant="destructive" onClick={deleteBackup}>
                {t('admin.dialogs.delete', 'Delete')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
