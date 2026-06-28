import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
// Auth pages always render in English
import { Smartphone, Key, Shield, LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import AuthLayout from '@/layouts/auth-layout';

const TwoFactorChallenge: React.FC = () => {
    const t = (_key: string, fallback: string = '') => fallback;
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
        <AuthLayout
            title={t('auth.two_factor_authentication', 'Two-factor Authentication')}
            description={t('auth.verify_identity', 'Please verify your identity to continue')}
        >
            <Head title={t('auth.two_factor_challenge', 'Two-factor Challenge')} />

            <div className="space-y-6">
                {/* Security Icon with unique styling */}
                <div className="flex justify-center">
                    <div className="relative group">
                        <div className="absolute -inset-2 bg-gradient-to-r from-primary/20 via-secondary/20 to-primary/20 rounded-full blur opacity-30 group-hover:opacity-50 transition duration-500"></div>
                        <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary/80 shadow-lg ring-1 ring-border/10">
                            <Shield className="h-10 w-10 text-primary-foreground" />
                        </div>
                        {/* Decorative security elements */}
                        <div className="absolute -top-1 -right-1 w-3 h-3 bg-secondary rounded-full opacity-60 group-hover:opacity-100 transition-opacity duration-300"></div>
                        <div className="absolute -bottom-1 -left-1 w-2 h-2 bg-primary/60 rounded-full opacity-60 group-hover:opacity-100 transition-opacity duration-300"></div>
                    </div>
                </div>

                {!useRecoveryCode ? (
                    // Authentication Code Form
                    <div className="space-y-6">
                        <div className="text-center space-y-2">
                            <h3 className="text-xl font-bold bg-gradient-to-r from-foreground via-primary to-foreground bg-clip-text text-transparent">
                                {t('auth.authentication_code', 'Authentication Code')}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                                {t('auth.enter_code_from_app', 'Enter the code from your authenticator app')}
                            </p>
                        </div>

                        <form onSubmit={submitCode} className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="code" className="text-sm font-medium text-foreground">
                                    {t('auth.code', 'Code')}
                                </Label>
                                <div className="relative group">
                                    <Input
                                        id="code"
                                        type="text"
                                        inputMode="numeric"
                                        pattern="[0-9]*"
                                        value={codeForm.data.code}
                                        onChange={(e) => codeForm.setData('code', e.target.value)}
                                        disabled={codeForm.processing}
                                        leftIcon={<Smartphone className="h-5 w-5" />}
                                        className={`h-12 text-center text-lg tracking-widest bg-gradient-to-r from-card/50 to-card/30 border-border/50 focus:border-primary focus:ring-primary/20 rounded-xl transition-all duration-300 hover:shadow-md hover:shadow-primary/5 ${codeForm.errors.code ? 'border-destructive focus:border-destructive focus:ring-destructive/20' : ''}`}
                                        placeholder="000000"
                                        maxLength={6}
                                        autoComplete="one-time-code"
                                        autoFocus
                                        required
                                    />
                                </div>
                                {codeForm.errors.code && (
                                    <p className="text-sm text-destructive font-medium">{codeForm.errors.code}</p>
                                )}
                            </div>

                            <Button
                                type="submit"
                                disabled={codeForm.processing}
                                className="group relative w-full h-12 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-primary-foreground font-semibold rounded-xl shadow-lg hover:shadow-xl hover:shadow-primary/10 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] overflow-hidden"
                            >
                                <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                                <div className="relative flex items-center justify-center">
                                    {codeForm.processing ? (
                                        <>
                                            <LoaderCircle className="h-5 w-5 animate-spin mr-2" />
                                            {t('auth.verifying', 'Verifying...')}
                                        </>
                                    ) : (
                                        <>
                                            <Shield className="h-5 w-5 mr-2" />
                                            {t('auth.verify_code', 'Verify Code')}
                                        </>
                                    )}
                                </div>
                            </Button>
                        </form>

                        <div className="relative">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full h-px bg-gradient-to-r from-transparent via-border to-transparent"></div>
                            </div>
                            <div className="relative flex justify-center text-sm">
                                <span className="bg-card px-4 text-muted-foreground font-medium">
                                    {t('auth.or_use_recovery_code', 'or use recovery code')}
                                </span>
                            </div>
                        </div>

                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setUseRecoveryCode(true)}
                            className="group relative w-full h-12 bg-gradient-to-r from-card to-card/80 hover:from-muted hover:to-muted/80 text-foreground font-semibold rounded-xl border border-border/50 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5 overflow-hidden"
                        >
                            <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-secondary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                            <div className="relative flex items-center justify-center">
                                <Key className="h-5 w-5 mr-2 text-primary group-hover:rotate-12 transition-transform duration-300" />
                                {t('auth.use_recovery_code', 'Use Recovery Code')}
                            </div>
                        </Button>
                    </div>
                ) : (
                    // Recovery Code Form
                    <div className="space-y-6">
                        <div className="text-center space-y-2">
                            <h3 className="text-xl font-bold bg-gradient-to-r from-foreground via-primary to-foreground bg-clip-text text-transparent">
                                {t('auth.recovery_code', 'Recovery Code')}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                                {t('auth.enter_recovery_code', 'Enter one of your recovery codes')}
                            </p>
                        </div>

                        <form onSubmit={submitRecovery} className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="recovery_code" className="text-sm font-medium text-foreground">
                                    {t('auth.recovery_code', 'Recovery Code')}
                                </Label>
                                <div className="relative group">
                                    <Input
                                        id="recovery_code"
                                        type="text"
                                        value={recoveryCodeForm.data.recovery_code}
                                        onChange={(e) => recoveryCodeForm.setData('recovery_code', e.target.value)}
                                        disabled={recoveryCodeForm.processing}
                                        leftIcon={<Key className="h-5 w-5" />}
                                        className={`h-12 font-mono bg-gradient-to-r from-card/50 to-card/30 border-border/50 focus:border-primary focus:ring-primary/20 rounded-xl transition-all duration-300 hover:shadow-md hover:shadow-primary/5 ${recoveryCodeForm.errors.recovery_code ? 'border-destructive focus:border-destructive focus:ring-destructive/20' : ''}`}
                                        placeholder="Enter recovery code"
                                        autoComplete="off"
                                        autoFocus
                                        required
                                    />
                                </div>
                                {recoveryCodeForm.errors.recovery_code && (
                                    <p className="text-sm text-destructive font-medium">{recoveryCodeForm.errors.recovery_code}</p>
                                )}
                            </div>

                            <Button
                                type="submit"
                                disabled={recoveryCodeForm.processing}
                                className="group relative w-full h-12 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-primary-foreground font-semibold rounded-xl shadow-lg hover:shadow-xl hover:shadow-primary/10 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] overflow-hidden"
                            >
                                <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                                <div className="relative flex items-center justify-center">
                                    {recoveryCodeForm.processing ? (
                                        <>
                                            <LoaderCircle className="h-5 w-5 animate-spin mr-2" />
                                            {t('auth.verifying', 'Verifying...')}
                                        </>
                                    ) : (
                                        <>
                                            <Key className="h-5 w-5 mr-2" />
                                            {t('auth.use_recovery_code', 'Use Recovery Code')}
                                        </>
                                    )}
                                </div>
                            </Button>
                        </form>

                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setUseRecoveryCode(false)}
                            className="group relative w-full h-12 bg-gradient-to-r from-card to-card/80 hover:from-muted hover:to-muted/80 text-foreground font-semibold rounded-xl border border-border/50 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5 overflow-hidden"
                        >
                            <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-secondary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                            <div className="relative flex items-center justify-center">
                                <Smartphone className="h-5 w-5 mr-2 text-primary group-hover:-rotate-12 transition-transform duration-300" />
                                {t('auth.back_to_authenticator', 'Back to Authenticator')}
                            </div>
                        </Button>
                    </div>
                )}

                {/* Support Link with branded styling */}
                <div className="text-center">
                    <p className="text-sm text-muted-foreground">
                        {t('auth.having_trouble', 'Having trouble?')}{' '}
                        <a
                            href="#"
                            className="text-primary hover:text-primary/80 font-semibold transition-colors duration-200 hover:underline"
                        >
                            {t('auth.contact_support', 'Contact support')}
                        </a>
                    </p>
                </div>
            </div>
        </AuthLayout>
    );
};

export default TwoFactorChallenge;
