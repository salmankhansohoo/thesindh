import React, { useState, useMemo } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import PageHeader from '@/components/PageHeader';
import { useTranslation } from '@/contexts/LanguageContext';
import { Monitor, Smartphone, Shield, AlertTriangle, LogOut } from 'lucide-react';
import { toast } from 'sonner';

interface Session {
    id: string;
    agent?: {
        device?: string;
        browser?: string;
        platform?: string;
    };
    ip?: string;
    lastActive?: string;
    isCurrent?: boolean;
}

interface SessionPageProps {
    user: any;
    sessions: Session[];
}

interface FormattedSession {
    id: string;
    device: string;
    browser: string;
    platform: string;
    ip: string;
    lastActive: string;
    isCurrent: boolean;
}

const Sessions: React.FC<SessionPageProps> = ({ user, sessions = [] }) => {
    const { t } = useTranslation();
    const [logoutModal, setLogoutModal] = useState(false);
    const [logoutAllModal, setLogoutAllModal] = useState(false);
    const [selectedSession, setSelectedSession] = useState<FormattedSession | null>(null);

    const passwordForm = useForm({ password: '' });
    const logoutForm = useForm({});

    const formattedSessions = useMemo<FormattedSession[]>(() =>
        sessions.map(session => ({
            id: session.id,
            device: session.agent?.device || 'Unknown device',
            browser: session.agent?.browser || 'Unknown browser',
            platform: session.agent?.platform || '',
            ip: session.ip || '',
            lastActive: session.lastActive || '',
            isCurrent: session.isCurrent || false
        })), [sessions]
    );

    const confirmLogout = (session: FormattedSession) => {
        setSelectedSession(session);
        setLogoutModal(true);
    };

    const confirmLogoutAll = () => {
        passwordForm.reset();
        setLogoutAllModal(true);
    };

    const logoutSession = () => {
        if (!selectedSession) return;

        logoutForm.delete(route('user.session.destroy', { sessionId: selectedSession.id }), {
            preserveScroll: true,
            onSuccess: () => {
                setLogoutModal(false);
                setSelectedSession(null);
                toast.success('Session signed out successfully');
            },
            onError: () => {
                setLogoutModal(false);
                toast.error('Failed to sign out session');
            }
        });
    };

    const logoutAllSessions = () => {
        passwordForm.post(route('user.session.logout'), {
            preserveScroll: true,
            onSuccess: () => {
                setLogoutAllModal(false);
                toast.success('All other sessions signed out successfully');
            },
            onError: () => {
                toast.error('Failed to sign out all sessions');
            }
        });
    };

    const getDeviceIcon = (device: string) => {
        if (!device) return Monitor;

        const deviceLower = device.toLowerCase();
        if (deviceLower.includes('iphone') || deviceLower.includes('ipad') || deviceLower.includes('mobile')) {
            return Smartphone;
        }
        return Monitor;
    };

    const breadcrumbs = [
        { label: t('navigation.dashboard', 'Dashboard'), href: route('admin.dashboard') },
        { label: t('navigation.account', 'Account'), href: route('user.index') },
        { label: t('navigation.device_management', 'Device Management') }
    ];

    return (
        <>
            <Head title={t('account.device_management', 'Device Management')} />

            <div className="max-w-5xl mx-auto space-y-6">
                <PageHeader
                    title={t('account.device_management', 'Device Management')}
                    description={t('account.device_management_description', 'View and manage your active sessions')}
                    breadcrumbs={breadcrumbs}
                />

                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
                                <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div>
                                <CardTitle>{t('account.active_sessions', 'Active Sessions')}</CardTitle>
                                <CardDescription>
                                    {t('account.active_sessions_description', 'Manage your login sessions across devices')}
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <Alert>
                            <AlertTriangle className="h-4 w-4" />
                            <AlertDescription>
                                {t('account.security_warning', 'If you notice any suspicious activity, immediately sign out of all other browser sessions and update your password.')}
                            </AlertDescription>
                        </Alert>

                        {formattedSessions.length > 0 ? (
                            <div className="overflow-hidden border border-gray-200 rounded-lg dark:border-gray-700">
                                <div className="overflow-x-auto">
                                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                        <thead className="bg-gray-50 dark:bg-gray-800">
                                            <tr>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                                                    {t('account.device', 'Device')}
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400 hidden sm:table-cell">
                                                    {t('account.ip_address', 'IP Address')}
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400 hidden sm:table-cell">
                                                    {t('account.last_active', 'Last Active')}
                                                </th>
                                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                                                    {t('common.actions', 'Actions')}
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white divide-y divide-gray-200 dark:bg-gray-900 dark:divide-gray-700">
                                            {formattedSessions.map((session) => {
                                                const DeviceIcon = getDeviceIcon(session.device);
                                                return (
                                                    <tr key={session.id}>
                                                        <td className="px-6 py-4">
                                                            <div className="flex items-center">
                                                                <div className="flex-shrink-0 h-10 w-10 bg-gray-100 rounded-full flex items-center justify-center dark:bg-gray-800">
                                                                    <DeviceIcon className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                                                                </div>
                                                                <div className="ml-4">
                                                                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100 flex items-center flex-wrap gap-2">
                                                                        {session.device}
                                                                        {session.isCurrent && (
                                                                            <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                                                                                {t('account.current', 'Current')}
                                                                            </Badge>
                                                                        )}
                                                                    </div>
                                                                    <div className="text-xs text-gray-500 dark:text-gray-400">
                                                                        {session.browser}
                                                                        {session.platform && (
                                                                            <span className="ml-1">({session.platform})</span>
                                                                        )}
                                                                    </div>
                                                                    <div className="sm:hidden mt-1 space-y-1">
                                                                        <div className="text-xs text-gray-500 dark:text-gray-400">
                                                                            IP: {session.ip}
                                                                        </div>
                                                                        <div className="text-xs text-gray-500 dark:text-gray-400">
                                                                            {t('account.last_active', 'Last active')}: {session.lastActive}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap hidden sm:table-cell">
                                                            <div className="text-sm text-gray-900 dark:text-gray-100">{session.ip}</div>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 hidden sm:table-cell">
                                                            {session.lastActive}
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                            {!session.isCurrent ? (
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    onClick={() => confirmLogout(session)}
                                                                    className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                                                                >
                                                                    {t('auth.sign_out', 'Sign out')}
                                                                </Button>
                                                            ) : (
                                                                <span className="text-gray-400 dark:text-gray-500">
                                                                    {t('account.current', 'Current')}
                                                                </span>
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        ) : (
                            <Card>
                                <CardContent className="p-6 text-center">
                                    <div className="flex flex-col items-center justify-center text-gray-500 dark:text-gray-400">
                                        <Monitor className="w-12 h-12 mb-3 text-gray-400 dark:text-gray-600" />
                                        <p>{t('account.no_sessions', 'No active sessions found')}</p>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        <div className="pt-8 border-t border-gray-200 dark:border-gray-700 space-y-6">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-red-50 dark:bg-red-900/20 rounded-lg">
                                    <AlertTriangle className="w-5 h-5 text-red-600" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-medium text-gray-800 dark:text-gray-200">
                                        {t('account.danger_zone', 'Danger Zone')}
                                    </h3>
                                </div>
                            </div>

                            <Alert variant="destructive">
                                <AlertTriangle className="h-4 w-4" />
                                <AlertDescription>
                                    {t('account.logout_all_warning', 'Signing out of all other sessions will terminate access from any other devices where you\'re currently logged in.')}
                                </AlertDescription>
                            </Alert>

                            <Button
                                variant="destructive"
                                onClick={confirmLogoutAll}
                                className="inline-flex items-center gap-2"
                            >
                                <LogOut className="w-4 h-4" />
                                {t('account.sign_out_all_sessions', 'Sign out of all other sessions')}
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Single Session Logout Modal */}
            <Dialog open={logoutModal} onOpenChange={setLogoutModal}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
                            <AlertTriangle className="w-5 h-5" />
                            {t('account.sign_out_session', 'Sign Out Session')}
                        </DialogTitle>
                        <DialogDescription>
                            {t('account.sign_out_session_confirm', 'Are you sure you want to sign out of this session?')}
                        </DialogDescription>
                    </DialogHeader>

                    {selectedSession && (
                        <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                            <div className="flex items-center">
                                <div className="flex-shrink-0 h-10 w-10 bg-gray-100 rounded-full flex items-center justify-center dark:bg-gray-700">
                                    {React.createElement(getDeviceIcon(selectedSession.device), {
                                        className: "h-6 w-6 text-gray-600 dark:text-gray-400"
                                    })}
                                </div>
                                <div className="ml-3">
                                    <div className="text-sm font-medium text-gray-900 dark:text-gray-200">{selectedSession.device}</div>
                                    <div className="text-sm text-gray-500 dark:text-gray-400">{selectedSession.browser}</div>
                                    <div className="text-sm text-gray-500 dark:text-gray-400">
                                        {t('account.last_active', 'Last active')}: {selectedSession.lastActive}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setLogoutModal(false)}
                            disabled={logoutForm.processing}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={logoutSession}
                            disabled={logoutForm.processing}
                        >
                            {logoutForm.processing ? t('auth.signing_out', 'Signing out...') : t('auth.yes_sign_out', 'Yes, sign out')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Logout All Sessions Modal */}
            <Dialog open={logoutAllModal} onOpenChange={setLogoutAllModal}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
                            <AlertTriangle className="w-5 h-5" />
                            {t('account.sign_out_all_sessions', 'Sign Out All Sessions')}
                        </DialogTitle>
                        <DialogDescription>
                            {t('account.sign_out_all_sessions_confirm', 'Are you sure you want to sign out of all other browser sessions? Your current session will remain active.')}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                        <div>
                            <Label htmlFor="password">{t('auth.password', 'Password')}</Label>
                            <Input
                                id="password"
                                type="password"
                                value={passwordForm.data.password}
                                onChange={(e) => passwordForm.setData('password', e.target.value)}
                                placeholder={t('auth.enter_password', 'Enter your password')}
                                className={passwordForm.errors.password ? 'border-red-500' : ''}
                            />
                            {passwordForm.errors.password && (
                                <p className="text-sm text-red-600 mt-1">{passwordForm.errors.password}</p>
                            )}
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setLogoutAllModal(false)}
                            disabled={passwordForm.processing}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={logoutAllSessions}
                            disabled={passwordForm.processing}
                        >
                            {passwordForm.processing ? t('auth.signing_out', 'Signing out...') : t('auth.yes_sign_out_all', 'Yes, sign out all')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
};

export default Sessions;
