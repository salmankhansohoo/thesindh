import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import PageHeader from '@/components/PageHeader';
import { useTranslation } from '@/contexts/LanguageContext';
import { Shield, QrCode, Key, AlertTriangle, Check, Download, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';

interface TwoFactorProps {
    user: {
        two_factor_secret: string | null;
        [key: string]: any;
    };
    qrCodeSvg?: string;
    recoveryCodes?: string[];
}

const TwoFactorAuthentication: React.FC<TwoFactorProps> = ({ user, qrCodeSvg, recoveryCodes = [] }) => {
    const { t } = useTranslation();
    const [showDisableModal, setShowDisableModal] = useState(false);

    const enableForm = useForm({});
    const regenerateForm = useForm({});
    const disableForm = useForm({});

    const enableTwoFactor = () => {
        enableForm.post(route('two-factor.enable'), {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Two-factor authentication enabled successfully');
            },
            onError: () => {
                toast.error('Failed to enable two-factor authentication');
            }
        });
    };

    const regenerateCodes = () => {
        regenerateForm.post(route('two-factor.recovery-codes'), {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Recovery codes regenerated successfully');
            },
            onError: () => {
                toast.error('Failed to regenerate recovery codes');
            }
        });
    };

    const disableTwoFactor = () => {
        disableForm.delete(route('two-factor.disable'), {
            preserveScroll: true,
            onSuccess: () => {
                setShowDisableModal(false);
                toast.success('Two-factor authentication disabled');
            },
            onError: () => {
                toast.error('Failed to disable two-factor authentication');
            }
        });
    };

    const benefits = [
        'Adds an additional security layer beyond passwords',
        'Protects against compromised credentials',
        'Required for sensitive account actions',
        'Meets industry security standards'
    ];

    const breadcrumbs = [
        { label: t('navigation.dashboard', 'Dashboard'), href: route('admin.dashboard') },
        { label: t('navigation.account', 'Account'), href: route('user.index') },
        { label: t('auth.two_factor_authentication', 'Two-Factor Authentication') }
    ];

    return (
        <>
            <Head title={t('auth.two_factor_authentication', 'Two-Factor Authentication')} />

            <div className="max-w-5xl mx-auto space-y-6">
                <PageHeader
                    title={t('auth.two_factor_authentication', 'Two-Factor Authentication')}
                    description={t('auth.two_factor_description', 'Add an extra layer of security to your account')}
                    breadcrumbs={breadcrumbs}
                />

                {!user.two_factor_secret ? (
                    // 2FA Setup Section
                    <Card>
                        <CardHeader>
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
                                    <Shield className="w-5 h-5 text-blue-600" />
                                </div>
                                <div>
                                    <CardTitle>{t('auth.security_benefits', 'Security Benefits')}</CardTitle>
                                    <CardDescription>
                                        {t('auth.enhance_account_security', 'Enhance your account security with two-factor authentication')}
                                    </CardDescription>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                                <ul className="space-y-3">
                                    {benefits.map((benefit, index) => (
                                        <li key={index} className="flex items-center gap-3 bg-white dark:bg-gray-900 px-4 py-3 rounded-lg">
                                            <Check className="w-5 h-5 text-green-500 flex-shrink-0" />
                                            <span className="text-gray-600 dark:text-gray-300">{benefit}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="flex justify-end">
                                <Button
                                    onClick={enableTwoFactor}
                                    disabled={enableForm.processing}
                                    className="inline-flex items-center gap-2"
                                >
                                    <Shield className="w-4 h-4" />
                                    {enableForm.processing ? t('auth.enabling', 'Enabling...') : t('auth.enable_2fa', 'Enable 2FA')}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                ) : (
                    // 2FA Management Section
                    <div className="space-y-6">
                        {/* Setup Instructions */}
                        <Card>
                            <CardHeader>
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-purple-50 dark:bg-purple-900/30 rounded-lg">
                                        <QrCode className="w-5 h-5 text-purple-600" />
                                    </div>
                                    <div>
                                        <CardTitle>{t('auth.setup_instructions', 'Setup Instructions')}</CardTitle>
                                        <CardDescription>
                                            {t('auth.follow_steps_setup', 'Follow these steps to complete your 2FA setup')}
                                        </CardDescription>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="grid md:grid-cols-2 gap-8">
                                    <div className="space-y-8">
                                        <div className="space-y-4">
                                            <div className="flex items-center gap-3">
                                                <Badge variant="secondary" className="w-6 h-6 flex items-center justify-center rounded-full">
                                                    1
                                                </Badge>
                                                <h3 className="text-lg font-medium text-gray-800 dark:text-gray-200">
                                                    {t('auth.download_app', 'Download an Authenticator App')}
                                                </h3>
                                            </div>
                                            <div className="ml-11 space-y-3">
                                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                                    {t('auth.choose_app', 'Choose and install one of these recommended authenticator apps:')}
                                                </p>
                                                <div className="grid grid-cols-2 gap-3">
                                                    <a
                                                        href="https://apps.apple.com/us/app/ente-authenticator/id6444121398"
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex flex-col items-center gap-2 px-4 py-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors group"
                                                    >
                                                        <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8" viewBox="0 0 384 512">
                                                            <path
                                                                fill="currentColor"
                                                                d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"
                                                            />
                                                        </svg>
                                                        <span className="text-sm text-gray-600 dark:text-gray-400 group-hover:text-gray-700 dark:group-hover:text-gray-300">
                                                            {t('auth.app_store', 'App Store')}
                                                        </span>
                                                    </a>
                                                    <a
                                                        href="https://play.google.com/store/apps/details?id=io.ente.auth"
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex flex-col items-center gap-2 px-4 py-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors group"
                                                    >
                                                        <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8" viewBox="0 0 512 512">
                                                            <path
                                                                fill="currentColor"
                                                                d="M325.3 234.3L104.6 13l280.8 161.2-60.1 60.1zM47 0C34 6.8 25.3 19.2 25.3 35.3v441.3c0 16.1 8.7 28.5 21.7 35.3l256.6-256L47 0zm425.2 225.6l-58.9-34.1-65.7 64.5 65.7 64.5 60.1-34.1c18-14.3 18-46.5-1.2-60.8zM104.6 499l280.8-161.2-60.1-60.1L104.6 499z"
                                                            />
                                                        </svg>
                                                        <span className="text-sm text-gray-600 dark:text-gray-400 group-hover:text-gray-700 dark:group-hover:text-gray-300">
                                                            {t('auth.play_store', 'Play Store')}
                                                        </span>
                                                    </a>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="space-y-4">
                                            <div className="flex items-center gap-3">
                                                <Badge variant="secondary" className="w-6 h-6 flex items-center justify-center rounded-full">
                                                    2
                                                </Badge>
                                                <h3 className="text-lg font-medium text-gray-800 dark:text-gray-200">
                                                    {t('auth.scan_qr_code', 'Scan QR Code')}
                                                </h3>
                                            </div>
                                            <p className="ml-11 text-sm text-gray-600 dark:text-gray-400">
                                                {t('auth.scan_qr_instructions', 'Open your authenticator app and scan the QR code. The app will start generating security codes automatically.')}
                                            </p>
                                        </div>
                                    </div>

                                    {/* QR Code */}
                                    <div className="bg-gray-50 dark:bg-gray-800 p-8 rounded-xl">
                                        <div className="bg-white dark:bg-gray-900 p-6 rounded-lg shadow-sm flex flex-col items-center">
                                            {qrCodeSvg && (
                                                <div 
                                                    className="w-56 h-56" 
                                                    dangerouslySetInnerHTML={{ __html: qrCodeSvg }}
                                                />
                                            )}
                                            <p className="mt-4 text-sm text-gray-600 dark:text-gray-400 text-center">
                                                {t('auth.scan_qr_with_app', 'Scan this QR code with your authenticator app')}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Recovery Codes */}
                        <Card>
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                                            <Key className="w-5 h-5 text-amber-600" />
                                        </div>
                                        <div>
                                            <CardTitle>{t('auth.recovery_codes', 'Recovery Codes')}</CardTitle>
                                            <CardDescription>
                                                {t('auth.recovery_codes_description', 'Save these codes in a safe place')}
                                            </CardDescription>
                                        </div>
                                    </div>
                                    <Button
                                        onClick={regenerateCodes}
                                        disabled={regenerateForm.processing}
                                        variant="outline"
                                        size="sm"
                                    >
                                        {regenerateForm.processing ? t('auth.generating', 'Generating...') : t('auth.regenerate_codes', 'Regenerate codes')}
                                    </Button>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    {recoveryCodes.map((code, index) => (
                                        <div
                                            key={code}
                                            className="group relative bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 p-4 rounded-lg border border-gray-200 dark:border-gray-700 transition-colors"
                                        >
                                            <span className="absolute top-1 left-2 text-xs text-gray-300 dark:text-gray-500">
                                                {index + 1}
                                            </span>
                                            <code className="block font-mono text-sm text-gray-800 dark:text-gray-200 text-center select-all">
                                                {code}
                                            </code>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Danger Zone */}
                        <Card>
                            <CardHeader>
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-red-50 dark:bg-red-900/20 rounded-lg">
                                        <AlertTriangle className="w-5 h-5 text-red-600" />
                                    </div>
                                    <div>
                                        <CardTitle className="text-red-600 dark:text-red-400">
                                            {t('common.danger_zone', 'Danger Zone')}
                                        </CardTitle>
                                        <CardDescription>
                                            {t('auth.disable_2fa_warning', 'Proceed with caution')}
                                        </CardDescription>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <Alert variant="destructive" className="mb-4">
                                    <AlertTriangle className="h-4 w-4" />
                                    <AlertDescription>
                                        {t('auth.disable_2fa_description', 'Disabling two-factor authentication will significantly reduce your account security')}
                                    </AlertDescription>
                                </Alert>

                                <Button
                                    variant="destructive"
                                    onClick={() => setShowDisableModal(true)}
                                    className="inline-flex items-center gap-2"
                                >
                                    <AlertTriangle className="w-4 h-4" />
                                    {t('auth.disable_2fa', 'Disable 2FA')}
                                </Button>
                            </CardContent>
                        </Card>
                    </div>
                )}
            </div>

            {/* Disable 2FA Modal */}
            <Dialog open={showDisableModal} onOpenChange={setShowDisableModal}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
                            <AlertTriangle className="w-5 h-5" />
                            {t('auth.disable_two_factor_authentication', 'Disable Two-Factor Authentication')}
                        </DialogTitle>
                        <DialogDescription>
                            {t('auth.disable_2fa_confirm', 'Are you sure you want to disable two-factor authentication? This will remove an important security layer from your account.')}
                        </DialogDescription>
                    </DialogHeader>

                    <Alert>
                        <AlertTriangle className="h-4 w-4" />
                        <AlertDescription>
                            {t('auth.disable_2fa_immediate', 'This action will immediately disable all 2FA protections for your account.')}
                        </AlertDescription>
                    </Alert>

                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setShowDisableModal(false)}
                            disabled={disableForm.processing}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={disableTwoFactor}
                            disabled={disableForm.processing}
                        >
                            {disableForm.processing ? t('auth.disabling', 'Disabling...') : t('auth.yes_disable_2fa', 'Yes, disable 2FA')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
};

export default TwoFactorAuthentication;
