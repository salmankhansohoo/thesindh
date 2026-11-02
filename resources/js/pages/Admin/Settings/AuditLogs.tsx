import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FileText, Clock, User, Eye, Search } from 'lucide-react';
import { useTranslation } from '@/contexts/LanguageContext';
import { DeleteLogEntryButton, LogCleanupButton } from '@/components/log-cleanup';
import { type BreadcrumbItem } from '@/types';

interface AuditItem {
  id: number;
  event: string;
  auditable_type: string;
  auditable_id: number;
  user_type: string;
  user_id: number;
  user_name?: string;
  created_at: string;
  created_at_diff: string;
  ip_address?: string;
  user_agent?: string;
  old_values?: any;
  new_values?: any;
}

interface Props {
  audits: {
    data: AuditItem[];
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
  };
  auth: { user: any };
}

export default function AuditLogs({ audits, auth }: Props) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [eventFilter, setEventFilter] = useState('all');

  const breadcrumbs: BreadcrumbItem[] = [
    { title: t('navigation.dashboard', 'Dashboard'), href: route('admin.dashboard') },
    { title: t('navigation.settings', 'Settings'), href: route('admin.settings.index') },
    { title: t('navigation.audit_logs', 'Audit Logs'), href: route('admin.settings.audit-logs') },
  ];

  const eventBadgeClasses = {
    created: 'bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-400 border border-green-100 dark:border-green-900',
    updated: 'bg-yellow-50 dark:bg-yellow-950 text-yellow-700 dark:text-yellow-400 border border-yellow-100 dark:border-yellow-900',
    deleted: 'bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-400 border border-red-100 dark:border-red-900',
    restored: 'bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-400 border border-blue-100 dark:border-blue-900',
  };

  const handlePageChange = (page: number) => {
    setLoading(true);
    router.get(route('admin.settings.audit-logs'), {
      page,
      search: searchTerm,
      event: eventFilter,
    }, {
      preserveState: true,
      onFinish: () => setLoading(false),
    });
  };

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setLoading(true);
    router.get(route('admin.settings.audit-logs'), {
      search: value,
      event: eventFilter,
      page: 1,
    }, {
      preserveState: true,
      onFinish: () => setLoading(false),
    });
  };

  const handleEventFilter = (value: string) => {
    setEventFilter(value);
    setLoading(true);
    router.get(route('admin.settings.audit-logs'), {
      search: searchTerm,
      event: value,
      page: 1,
    }, {
      preserveState: true,
      onFinish: () => setLoading(false),
    });
  };

  const formatModelName = (type: string) => {
    return type.split('\\').pop()?.replace(/([A-Z])/g, ' $1').trim() || type;
  };

  const getEventBadgeClass = (event: string) => {
    return eventBadgeClasses[event as keyof typeof eventBadgeClasses] || 
           'bg-gray-50 dark:bg-gray-950 text-gray-700 dark:text-gray-400 border border-gray-100 dark:border-gray-900';
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title={t('navigation.audit_logs', 'Audit Logs')} />

      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">
            {t('navigation.audit_logs', 'Audit Logs')}
          </h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Track system activities and changes made by users
          </p>
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                System Activity Log
              </CardTitle>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  placeholder="Search logs..."
                  value={searchTerm}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="sm:w-64"
                />
                <Select value={eventFilter} onValueChange={handleEventFilter}>
                  <SelectTrigger className="sm:w-40">
                    <SelectValue placeholder="Filter by event" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Events</SelectItem>
                    <SelectItem value="created">Created</SelectItem>
                    <SelectItem value="updated">Updated</SelectItem>
                    <SelectItem value="deleted">Deleted</SelectItem>
                    <SelectItem value="restored">Restored</SelectItem>
                  </SelectContent>
                </Select>
                <LogCleanupButton log="audit" />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {audits.data.map((audit) => (
                <div
                  key={audit.id}
                  className="flex items-start justify-between p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  <div className="flex items-start space-x-4 flex-1">
                    <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <FileText className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <Badge className={getEventBadgeClass(audit.event)}>
                          {audit.event.charAt(0).toUpperCase() + audit.event.slice(1)}
                        </Badge>
                        <span className="text-sm text-gray-900 dark:text-white font-medium">
                          {formatModelName(audit.auditable_type)}
                        </span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          #{audit.auditable_id}
                        </span>
                      </div>
                      
                      <div className="flex items-center space-x-4 text-xs text-gray-500 dark:text-gray-400">
                        <div className="flex items-center space-x-1">
                          <User className="h-3 w-3" />
                          <span>{audit.user_name || `User #${audit.user_id}`}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Clock className="h-3 w-3" />
                          <span>{audit.created_at_diff}</span>
                        </div>
                        {audit.ip_address && (
                          <div className="flex items-center space-x-1">
                            <span>IP: {audit.ip_address}</span>
                          </div>
                        )}
                      </div>

                      {(audit.old_values || audit.new_values) && (
                        <div className="mt-2 text-xs">
                          {audit.old_values && Object.keys(audit.old_values).length > 0 && (
                            <div className="text-red-600 dark:text-red-400">
                              <span className="font-medium">Previous:</span>{' '}
                              {Object.entries(audit.old_values).map(([key, value]) => (
                                <span key={key} className="mr-2">
                                  {key}: {String(value)}
                                </span>
                              ))}
                            </div>
                          )}
                          {audit.new_values && Object.keys(audit.new_values).length > 0 && (
                            <div className="text-green-600 dark:text-green-400">
                              <span className="font-medium">Current:</span>{' '}
                              {Object.entries(audit.new_values).map(([key, value]) => (
                                <span key={key} className="mr-2">
                                  {key}: {String(value)}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <DeleteLogEntryButton log="audit" id={audit.id} />
                </div>
              ))}

              {audits.data.length === 0 && (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 dark:text-gray-400">
                    No audit logs found
                  </p>
                </div>
              )}
            </div>

            {audits.last_page > 1 && (
              <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  Showing {((audits.current_page - 1) * audits.per_page) + 1} to{' '}
                  {Math.min(audits.current_page * audits.per_page, audits.total)} of{' '}
                  {audits.total} results
                </div>
                
                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(audits.current_page - 1)}
                    disabled={audits.current_page === 1 || loading}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(audits.current_page + 1)}
                    disabled={audits.current_page === audits.last_page || loading}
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
