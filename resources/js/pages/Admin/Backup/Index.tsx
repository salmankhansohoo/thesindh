import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertTriangle, Database, Download, HardDrive, Server, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from '@/contexts/LanguageContext';
import { type BreadcrumbItem } from '@/types';

interface BackupInfo {
  disk: string;
  storageType: string;
  storageSpace: string;
  healthy: boolean;
  backups?: Array<{
    path: string;
    date: string;
    size: string;
  }>;
}

interface Props {
  backupInfo: BackupInfo[];
  auth: { user: any };
}

export default function BackupIndex({ backupInfo, auth }: Props) {
  const { t } = useTranslation();
  const { post, delete: destroy, processing } = useForm();
  
  const [isBackupRunning, setIsBackupRunning] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedBackup, setSelectedBackup] = useState<any>(null);

  const breadcrumbs: BreadcrumbItem[] = [
    { title: t('navigation.dashboard', 'Dashboard'), href: route('admin.dashboard') },
    { title: t('navigation.settings', 'Settings'), href: route('admin.settings.index') },
    { title: t('navigation.backup', 'Backup Management'), href: route('admin.backup.index') },
  ];

  const runBackup = () => {
    if (isBackupRunning) return;

    setIsBackupRunning(true);
    post(route('admin.backup.create'), {
      preserveScroll: true,
      onError: () => {
        setIsBackupRunning(false);
      },
      onFinish: () => {
        setIsBackupRunning(false);
      },
    });
  };

  const downloadBackup = (fileName: string) => {
    if (!fileName || typeof fileName !== 'string') return;

    const encodedPath = encodeURIComponent(fileName.trim());
    if (!encodedPath.match(/\.(zip|gz|sql)$/i)) return;
    window.open(route('admin.backup.download', { path: encodedPath }));
  };

  const confirmDelete = (backup: any) => {
    setSelectedBackup(backup);
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setSelectedBackup(null);
  };

  const deleteBackup = () => {
    if (!selectedBackup?.path) return;

    const encodedPath = encodeURIComponent(selectedBackup.path.trim());
    destroy(route('admin.backup.destroy', { path: encodedPath }), {
      preserveScroll: true,
      onSuccess: () => {
        closeDeleteModal();
      },
      onError: () => {
        closeDeleteModal();
      }
    });
  };

  const getStats = (info: BackupInfo) => {
    if (!info) return { totalBackups: 0, totalSize: '0 B' };
    
    const backups = info.backups || [];
    const totalBackups = backups.length;
    const totalSize = backups.reduce((sum, backup) => {
      const size = parseFloat(backup.size.replace(/[^\d.]/g, ''));
      return sum + size;
    }, 0);
    
    return {
      totalBackups,
      totalSize: `${totalSize.toFixed(2)} MB`
    };
  };

  const getStorageIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'local': return HardDrive;
      case 'cloud': return Server;
      default: return Database;
    }
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title={t('navigation.backup', 'Backup Management')} />

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">
              {t('navigation.backup', 'Backup Management')}
            </h1>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Create, manage, and restore system backups
            </p>
          </div>
          <Button
            onClick={runBackup}
            disabled={isBackupRunning || processing}
            className="flex items-center gap-2"
          >
            <Database className="h-4 w-4" />
            {isBackupRunning ? 'Creating Backup...' : 'Create Backup'}
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {backupInfo.map((info, index) => {
            const stats = getStats(info);
            const StorageIcon = getStorageIcon(info.storageType);

            return (
              <Card key={index}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-lg ${info.healthy ? 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400' : 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400'}`}>
                        <StorageIcon className="h-5 w-5" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">{info.disk}</CardTitle>
                        <p className="text-sm text-gray-500 dark:text-gray-400 capitalize">
                          {info.storageType} Storage
                        </p>
                      </div>
                    </div>
                    <Badge variant={info.healthy ? 'default' : 'destructive'}>
                      {info.healthy ? 'Healthy' : 'Unhealthy'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Total Backups</span>
                        <p className="font-medium">{stats.totalBackups}</p>
                      </div>
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Storage Used</span>
                        <p className="font-medium">{stats.totalSize}</p>
                      </div>
                    </div>

                    {info.backups && info.backups.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="font-medium text-sm text-gray-900 dark:text-white">
                          Recent Backups
                        </h4>
                        <div className="space-y-2 max-h-32 overflow-y-auto">
                          {info.backups.slice(0, 3).map((backup, backupIndex) => (
                            <div
                              key={backupIndex}
                              className="flex items-center justify-between p-2 rounded-lg border border-gray-200 dark:border-gray-700"
                            >
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                  {backup.path.split('/').pop()}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                  {backup.date} • {backup.size}
                                </p>
                              </div>
                              <div className="flex items-center space-x-1 ml-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => downloadBackup(backup.path)}
                                  className="h-8 w-8 p-0"
                                >
                                  <Download className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => confirmDelete(backup)}
                                  className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Dialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-600" />
                Confirm Backup Deletion
              </DialogTitle>
              <DialogDescription>
                Are you sure you want to delete this backup? This action cannot be undone.
                <br />
                <span className="font-medium text-gray-900 dark:text-white">
                  {selectedBackup?.path?.split('/').pop()}
                </span>
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={closeDeleteModal}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={deleteBackup}
                disabled={processing}
              >
                Delete Backup
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
