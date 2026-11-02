import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar, Clock, Globe, MapPin, Monitor, Smartphone, User, AlertCircle, CheckCircle } from 'lucide-react';
import { useTranslation } from '@/contexts/LanguageContext';
import { DeleteLogEntryButton, LogCleanupButton } from '@/components/log-cleanup';
import { type BreadcrumbItem } from '@/types';

interface DeviceInfo {
  browser: string;
  platform: string;
  device: string;
}

interface Status {
  success: boolean;
  ip: string;
}

interface LoginHistoryItem {
  id: number;
  login_at_diff: string;
  username: string;
  user_agent: string;
  device_info: DeviceInfo;
  status: Status;
}

interface Props {
  loginHistory: {
    data: LoginHistoryItem[];
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
  };
  auth: { user: any };
}

export default function LoginHistory({ loginHistory, auth }: Props) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const breadcrumbs: BreadcrumbItem[] = [
    { title: t('navigation.dashboard', 'Dashboard'), href: route('admin.dashboard') },
    { title: t('navigation.settings', 'Settings'), href: route('admin.settings.index') },
    { title: t('navigation.login_history', 'Login History'), href: route('admin.settings.login-history') },
  ];

  const handlePageChange = (page: number) => {
    setLoading(true);
    router.get(route('admin.settings.login-history'), {
      page,
      search: searchTerm,
      status: statusFilter,
    }, {
      preserveState: true,
      onFinish: () => setLoading(false),
    });
  };

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setLoading(true);
    router.get(route('admin.settings.login-history'), {
      search: value,
      status: statusFilter,
      page: 1,
    }, {
      preserveState: true,
      onFinish: () => setLoading(false),
    });
  };

  const handleStatusFilter = (value: string) => {
    setStatusFilter(value);
    setLoading(true);
    router.get(route('admin.settings.login-history'), {
      search: searchTerm,
      status: value,
      page: 1,
    }, {
      preserveState: true,
      onFinish: () => setLoading(false),
    });
  };

  const getDeviceIcon = (device: string) => {
    if (device.toLowerCase().includes('mobile') || device.toLowerCase().includes('phone')) {
      return Smartphone;
    }
    return Monitor;
  };

  const formatUserAgent = (userAgent: string, deviceInfo: DeviceInfo) => {
    if (deviceInfo) {
      return `${deviceInfo.browser} on ${deviceInfo.platform} (${deviceInfo.device})`;
    }
    return userAgent || 'Unknown Device';
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title={t('navigation.login_history', 'Login History')} />

      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">
            {t('navigation.login_history', 'Login History')}
          </h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Monitor user login activities and authentication attempts
          </p>
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>Recent Login Activities</CardTitle>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  placeholder="Search by username or IP..."
                  value={searchTerm}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="sm:w-64"
                />
                <Select value={statusFilter} onValueChange={handleStatusFilter}>
                  <SelectTrigger className="sm:w-40">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Attempts</SelectItem>
                    <SelectItem value="success">Successful</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                  </SelectContent>
                </Select>
                <LogCleanupButton log="login" />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {loginHistory.data.map((item) => {
                const DeviceIcon = getDeviceIcon(item.device_info?.device || '');
                
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    <div className="flex items-center space-x-4">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback>
                          <User className="h-5 w-5" />
                        </AvatarFallback>
                      </Avatar>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2">
                          <p className="text-sm font-medium text-gray-900 dark:text-white">
                            {item.username}
                          </p>
                          <Badge variant={item.status?.success ? 'default' : 'destructive'}>
                            {item.status?.success ? (
                              <div className="flex items-center gap-1">
                                <CheckCircle className="h-3 w-3" />
                                Success
                              </div>
                            ) : (
                              <div className="flex items-center gap-1">
                                <AlertCircle className="h-3 w-3" />
                                Failed
                              </div>
                            )}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center space-x-4 mt-1 text-xs text-gray-500 dark:text-gray-400">
                          <div className="flex items-center space-x-1">
                            <Clock className="h-3 w-3" />
                            <span>{item.login_at_diff}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Globe className="h-3 w-3" />
                            <span>{item.status?.ip || 'Unknown IP'}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-4 text-right">
                      <div className="hidden sm:block">
                        <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
                          <DeviceIcon className="h-4 w-4" />
                          <span className="max-w-xs truncate">
                            {formatUserAgent(item.user_agent, item.device_info)}
                          </span>
                        </div>
                      </div>
                      <DeleteLogEntryButton log="login" id={item.id} />
                    </div>
                  </div>
                );
              })}

              {loginHistory.data.length === 0 && (
                <div className="text-center py-8">
                  <User className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 dark:text-gray-400">
                    No login history found
                  </p>
                </div>
              )}
            </div>

            {loginHistory.last_page > 1 && (
              <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  Showing {((loginHistory.current_page - 1) * loginHistory.per_page) + 1} to{' '}
                  {Math.min(loginHistory.current_page * loginHistory.per_page, loginHistory.total)} of{' '}
                  {loginHistory.total} results
                </div>
                
                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(loginHistory.current_page - 1)}
                    disabled={loginHistory.current_page === 1 || loading}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(loginHistory.current_page + 1)}
                    disabled={loginHistory.current_page === loginHistory.last_page || loading}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
