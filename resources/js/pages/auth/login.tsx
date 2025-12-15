import { Head, useForm, usePage } from '@inertiajs/react';
import { LoaderCircle, Mail, Lock, ArrowRight, Sparkles } from 'lucide-react';
import { FormEventHandler } from 'react';

import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthLayout from '@/layouts/auth-layout';
import type { SharedData } from '@/types';
import { getTranslation } from '@/utils/translation';

type LoginForm = {
    email: string;
    password: string;
    remember: boolean;
};

interface LoginProps {
    status?: string;
    canResetPassword: boolean;
    passwordlessEnabled?: boolean;
}

export default function Login({ status, canResetPassword, passwordlessEnabled }: LoginProps) {
    const { translations } = usePage<SharedData>().props;
    const { data, setData, post, processing, errors, reset } = useForm<Required<LoginForm>>({
        email: '',
        password: '',
        remember: false,
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    const t = (key: string, fallback: string) =>
        getTranslation(translations?.frontend, key, fallback);

    return (
        <AuthLayout
            title={t('auth.login.title', 'Welcome back')}
            description={t('auth.login.description', 'Sign in to continue your journey with us')}
        >
            <Head title="Log in" />

            {status && (
                <div className="mb-6 p-4 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800/50 backdrop-blur-sm">
                    <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0">
                            <div className="w-6 h-6 bg-green-100 dark:bg-green-800/50 rounded-full flex items-center justify-center">
                                <Sparkles className="w-3 h-3 text-green-600 dark:text-green-400" />
                            </div>
                        </div>
                        <p className="text-sm font-medium text-green-800 dark:text-green-200">
                            {status}
                        </p>
                    </div>
                </div>
            )}

            <form className="space-y-6" onSubmit={submit}>
                <div className="space-y-5">
                    {/* Email Field */}
                    <div className="space-y-2">
                        <Label htmlFor="email" className="text-sm font-semibold text-foreground/80">
                            {t('auth.login.email_label', 'Email address')}
                        </Label>
                        <Input
                            id="email"
                            type="email"
                            required
                            autoFocus
                            tabIndex={1}
                            autoComplete="email"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            placeholder={t('auth.login.email_placeholder', 'Enter your email')}
                            leftIcon={<Mail className="h-5 w-5" />}
                            className="h-12 bg-background/50 border-border/50 focus:border-primary/50 focus:ring-primary/20 rounded-xl transition-all duration-200 hover:border-border"
                        />
                        <InputError message={errors.email} />
                    </div>

                    {/* Password Field */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="password" className="text-sm font-semibold text-foreground/80">
                                {t('auth.login.password_label', 'Password')}
                            </Label>
                            {canResetPassword && (
                                <TextLink
                                    href={route('password.request')}
                                    className="text-sm text-primary hover:text-primary/80 font-medium transition-colors group"
                                    tabIndex={5}
                                >
                                    <span className="group-hover:underline">
                                        {t('auth.login.forgot_password', 'Forgot password?')}
                                    </span>
                                </TextLink>
                            )}
                        </div>
                        <Input
                            id="password"
                            type="password"
                            required
                            tabIndex={2}
                            autoComplete="current-password"
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            placeholder={t('auth.login.password_placeholder', 'Enter your password')}
                            leftIcon={<Lock className="h-5 w-5" />}
                            className="h-12 bg-background/50 border-border/50 focus:border-primary/50 focus:ring-primary/20 rounded-xl transition-all duration-200 hover:border-border"
                        />
                        <InputError message={errors.password} />
                    </div>

                    {/* Remember Me */}
                    <div className="flex items-center space-x-3 py-2">
                        <Checkbox
                            id="remember"
                            name="remember"
                            checked={data.remember}
                            onClick={() => setData('remember', !data.remember)}
                            tabIndex={3}
                            className="border-border/50 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                        />
                        <Label htmlFor="remember" className="text-sm text-muted-foreground cursor-pointer hover:text-foreground transition-colors">
                            {t('auth.login.remember_me', 'Remember me for 30 days')}
                        </Label>
                    </div>

                    {/* Login Button */}
                    <Button
                        type="submit"
                        className="w-full h-12 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-primary-foreground font-semibold rounded-xl shadow-lg hover:shadow-xl hover:shadow-primary/25 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] group"
                        tabIndex={4}
                        disabled={processing}
                    >
                        {processing ? (
                            <>
                                <LoaderCircle className="h-5 w-5 animate-spin mx-2" />
                                {t('auth.login.processing', 'Signing you in...')}
                            </>
                        ) : (
                            <>
                                <span>{t('auth.login.submit', 'Sign in')}</span>
                                <ArrowRight className="h-5 w-5 mx-2 group-hover:translate-x-1 transition-transform duration-200" />
                            </>
                        )}
                    </Button>                </div>
            </form>

            {/* Passwordless Login Section - Outside main form */}
            {passwordlessEnabled && (
                <>
                    <div className="relative py-3">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-gradient-to-r from-transparent via-border to-transparent"></div>
                        </div>
                        <div className="relative flex justify-center">
                            <span className="bg-card px-4 text-sm text-muted-foreground">
                                {t('auth.passwordless.divider', 'Or continue with')}
                            </span>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="text-center">
                            <p className="text-sm text-muted-foreground mb-3">
                                {t('auth.passwordless.description', "Skip the password - we'll send you a secure login link")}
                            </p>
                        </div>

                        <div className="text-center space-y-2">
                            <TextLink
                                href={route('magic.login.create')}
                                className="group inline-flex items-center justify-center w-full h-12 bg-gradient-to-r from-secondary to-secondary/80 hover:from-secondary/90 hover:to-secondary/70 text-secondary-foreground font-medium rounded-xl shadow-md hover:shadow-lg transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98]"
                            >
                                <Mail className="h-4 w-4 mx-2" />
                                <span>{t('auth.passwordless.login_button', 'Login with Magic Link')}</span>
                                <Sparkles className="h-4 w-4 mx-2 group-hover:rotate-12 transition-transform duration-200" />
                            </TextLink>
                        </div>
                    </div>
                </>
            )}

            {/* Divider */}
            <div className="relative py-3">
                <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gradient-to-r from-transparent via-border to-transparent"></div>
                </div>
                <div className="relative flex justify-center">
                    <span className="bg-card px-4 text-sm text-muted-foreground">
                        {t('auth.login.cta_new_user', 'New to our platform?')}
                    </span>
                </div>
            </div>

            {/* Sign up link */}
            <div className="text-center space-y-3">
                <TextLink
                    href={route('register')}
                    tabIndex={5}
                    className="group inline-flex items-center justify-center w-full h-12 bg-secondary/50 hover:bg-secondary/80 text-secondary-foreground font-medium rounded-xl border border-border/50 hover:border-border transition-all duration-200 hover:shadow-md backdrop-blur-sm"
                >
                    <span>{t('auth.login.cta_create_account', 'Create new account')}</span>
                    <Sparkles className="h-4 w-4 mx-2 group-hover:rotate-12 transition-transform duration-200" />
                </TextLink>

                {/* Magic Link Register Option */}
                {passwordlessEnabled && (
                    <div className="text-center space-y-2">
                        <p className="text-sm text-muted-foreground">
                            {t('auth.passwordless.register_cta_prefix', 'Prefer no password?')}{' '}
                            <TextLink
                                href={route('magic.register.create')}
                                className="font-medium text-primary hover:text-primary/80 transition-colors"
                            >
                                {t('auth.passwordless.register_cta_link', 'Sign up with magic link')}
                            </TextLink>
                        </p>
                    </div>
                )}
            </div>
        </AuthLayout>
    );
}
