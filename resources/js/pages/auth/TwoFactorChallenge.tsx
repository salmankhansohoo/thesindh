import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useTranslation } from '@/contexts/LanguageContext';
import { Smartphone, Key, Shield } from 'lucide-react';
import { toast } from 'sonner';

const TwoFactorChallenge: React.FC = () => {
    const { t } = useTranslation();
    const [useRecoveryCode, setUseRecoveryCode] = useState(false);

    const codeForm = useForm({
        code: ''
    });

    const recoveryCodeForm = useForm({
        recovery_code: ''
    });

    const submitCode = (e: React.FormEvent) => {
        e.preventDefault();
        
        codeForm.post('/two-factor-challenge', {
            preserveScroll: true,
            onSuccess: () => {
                codeForm.reset();
                toast.success('Authentication successful');
            },
            onError: () => {
                toast.error('Invalid code. Please try again.');
            }
        });
    };

    const submitRecovery = (e: React.FormEvent) => {
        e.preventDefault();
        
        recoveryCodeForm.post('/two-factor-challenge', {
            preserveScroll: true,
            onSuccess: () => {
                recoveryCodeForm.reset();
                toast.success('Authentication successful');
            },
            onError: () => {
                toast.error('Invalid recovery code. Please try again.');
            }
        });
    };

    return (
        <>
            <Head title={t('auth.two_factor_challenge', 'Two-factor Challenge')} />

            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
                <div className="max-w-md w-full space-y-8">
                    <div className="text-center">
                        <div className="flex justify-center">
                            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-full">
                                <Shield className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                            </div>
                        </div>
                        <h1 className="mt-6 text-3xl font-extrabold text-gray-900 dark:text-white">
                            {t('auth.two_factor_authentication', 'Two-factor Authentication')}
                        </h1>
                        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                            {t('auth.verify_identity', 'Please verify your identity to continue')}
                        </p>
                    </div>

                    <Card>
                        <CardContent className="pt-6">
                            {!useRecoveryCode ? (
                                // Authentication Code Form
                                <div className="space-y-6">
                                    <div className="text-center">
                                        <div className="flex justify-center mb-4">
                                            <div className="bg-gray-100 dark:bg-gray-700 p-3 rounded-full">
                                                <Smartphone className="w-8 h-8 text-gray-600 dark:text-gray-400" />
                                            </div>
                                        </div>
                                        <h2 className="text-lg font-medium text-gray-900 dark:text-white">
                                            {t('auth.authentication_code', 'Authentication Code')}
                                        </h2>
                                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                                            {t('auth.enter_code_from_app', 'Enter the code from your authenticator app')}
                                        </p>
                                    </div>

                                    <form onSubmit={submitCode} className="space-y-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="code">{t('auth.code', 'Code')}</Label>
                                            <Input
                                                id="code"
                                                type="text"
                                                inputMode="numeric"
                                                pattern="[0-9]*"
                                                value={codeForm.data.code}
                                                onChange={(e) => codeForm.setData('code', e.target.value)}
                                                disabled={codeForm.processing}
                                                className={`text-center text-lg tracking-widest ${codeForm.errors.code ? 'border-red-500' : ''}`}
                                                placeholder="000000"
                                                maxLength={6}
                                                autoComplete="one-time-code"
                                                required
                                            />
                                            {codeForm.errors.code && (
                                                <p className="text-sm text-red-600 dark:text-red-400">{codeForm.errors.code}</p>
                                            )}
                                        </div>

                                        <Button
                                            type="submit"
                                            disabled={codeForm.processing}
                                            className="w-full"
                                            size="lg"
                                        >
                                            {codeForm.processing ? (
                                                <>
                                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                                    {t('auth.verifying', 'Verifying...')}
                                                </>
                                            ) : (
                                                <>
                                                    <Shield className="w-4 h-4 mr-2" />
                                                    {t('auth.verify_code', 'Verify Code')}
                                                </>
                                            )}
                                        </Button>
                                    </form>

                                    <div className="relative">
                                        <Separator />
                                        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 px-2 bg-white dark:bg-gray-900 text-xs text-gray-500 dark:text-gray-400">
                                            {t('auth.or_use_recovery_code', 'or use recovery code')}
                                        </div>
                                    </div>

                                    <Button
                                        type="button"
                                        variant="ghost"
                                        onClick={() => setUseRecoveryCode(true)}
                                        className="w-full"
                                    >
                                        <Key className="w-4 h-4 mr-2" />
                                        {t('auth.use_recovery_code', 'Use Recovery Code')}
                                    </Button>
                                </div>
                            ) : (
                                // Recovery Code Form
                                <div className="space-y-6">
                                    <div className="text-center">
                                        <div className="flex justify-center mb-4">
                                            <div className="bg-gray-100 dark:bg-gray-700 p-3 rounded-full">
                                                <Key className="w-8 h-8 text-gray-600 dark:text-gray-400" />
                                            </div>
                                        </div>
                                        <h2 className="text-lg font-medium text-gray-900 dark:text-white">
                                            {t('auth.recovery_code', 'Recovery Code')}
                                        </h2>
                                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                                            {t('auth.enter_recovery_code', 'Enter one of your recovery codes')}
                                        </p>
                                    </div>

                                    <form onSubmit={submitRecovery} className="space-y-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="recovery_code">{t('auth.recovery_code', 'Recovery Code')}</Label>
                                            <Input
                                                id="recovery_code"
                                                type="text"
                                                value={recoveryCodeForm.data.recovery_code}
                                                onChange={(e) => recoveryCodeForm.setData('recovery_code', e.target.value)}
                                                disabled={recoveryCodeForm.processing}
                                                className={`font-mono ${recoveryCodeForm.errors.recovery_code ? 'border-red-500' : ''}`}
                                                placeholder="Enter recovery code"
                                                autoComplete="off"
                                                required
                                            />
                                            {recoveryCodeForm.errors.recovery_code && (
                                                <p className="text-sm text-red-600 dark:text-red-400">{recoveryCodeForm.errors.recovery_code}</p>
                                            )}
                                        </div>

                                        <Button
                                            type="submit"
                                            disabled={recoveryCodeForm.processing}
                                            className="w-full"
                                            size="lg"
                                        >
                                            {recoveryCodeForm.processing ? (
                                                <>
                                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                                    {t('auth.verifying', 'Verifying...')}
                                                </>
                                            ) : (
                                                <>
                                                    <Key className="w-4 h-4 mr-2" />
                                                    {t('auth.use_recovery_code', 'Use Recovery Code')}
                                                </>
                                            )}
                                        </Button>
                                    </form>

                                    <Button
                                        type="button"
                                        variant="ghost"
                                        onClick={() => setUseRecoveryCode(false)}
                                        className="w-full"
                                    >
                                        <Smartphone className="w-4 h-4 mr-2" />
                                        {t('auth.back_to_authenticator', 'Back to Authenticator')}
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <div className="text-center">
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                            {t('auth.having_trouble', 'Having trouble?')}{' '}
                            <a
                                href="#"
                                className="font-medium text-primary-600 hover:text-primary-500 dark:text-primary-400 dark:hover:text-primary-300"
                            >
                                {t('auth.contact_support', 'Contact support')}
                            </a>
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
};

export default TwoFactorChallenge;
