import React from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Mail, ArrowRight, LoaderCircle, Zap } from 'lucide-react';
import AuthLayout from '@/layouts/auth-layout';
import InputError from '@/components/input-error';
import type { SharedData } from '@/types';
import { getTranslation } from '@/utils/translation';

const LoginMagicLink: React.FC = () => {
    const { translations } = usePage<SharedData>().props;
    const t = (key: string, fallback: string) =>
        getTranslation(translations?.frontend, key, fallback);

    const form = useForm({
        email: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        form.post(route('magic.login.request'), {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
            },
        });
    };

    return (
        <AuthLayout
            title={t('auth.magic.title', 'Passwordless Login')}
            description={t('auth.magic.description', "Enter your email and we'll send you a secure login link")}
        >
            <Head title={t('auth.login_magic_link', 'Login with Magic Link')} />

            <form className="space-y-6" onSubmit={submit}>
                <div className="space-y-5">
                    {/* Email Field */}
                    <div className="space-y-2">
                        <Label htmlFor="email" className="text-sm font-semibold text-foreground/80">
                            {t('auth.magic.email_label', 'Email address')}
                        </Label>
                        <Input
                            id="email"
                            type="email"
                            required
                            autoFocus
                            tabIndex={1}
                            autoComplete="email"
                            value={form.data.email}
                            onChange={(e) => form.setData('email', e.target.value)}
                            placeholder={t('auth.magic.email_placeholder', 'Enter your email address')}
                            leftIcon={<Mail className="h-5 w-5" />}
                            className="h-12 bg-background/50 border-border/50 focus:border-primary/50 focus:ring-primary/20 rounded-xl transition-all duration-200 hover:border-border"
                        />
                        <InputError message={form.errors.email} />
                    </div>

                    {/* Information Box */}
                    <div className="text-sm text-muted-foreground bg-secondary/30 p-4 rounded-xl border border-border/30">
                        <p>
                            {t(
                                'auth.magic.info',
                                "We'll send you a secure login link that expires in 10 minutes. No password required!"
                            )}
                        </p>
                    </div>

                    {/* Send Magic Link Button */}
                    <Button
                        type="submit"
                        className="w-full h-12 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-primary-foreground font-semibold rounded-xl shadow-lg hover:shadow-xl hover:shadow-primary/25 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] group"
                        tabIndex={2}
                        disabled={form.processing}
                    >
                        {form.processing ? (
                            <>
                                <LoaderCircle className="h-5 w-5 animate-spin mx-2" />
                                {t('auth.magic.submit_processing', 'Sending magic link...')}
                            </>
                        ) : (
                            <>
                                <span>{t('auth.magic.submit_label', 'Send Magic Link')}</span>
                                <Zap className="h-5 w-5 mx-2 group-hover:rotate-12 transition-transform duration-200" />
                            </>
                        )}
                    </Button>
                </div>

                {/* Divider */}
                <div className="relative py-3">
                    <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-gradient-to-r from-transparent via-border to-transparent"></div>
                    </div>
                    <div className="relative flex justify-center">
                        <span className="bg-card px-4 text-sm text-muted-foreground">
                            {t('auth.magic.prefer_password', 'Prefer password login?')}
                        </span>
                    </div>
                </div>

                {/* Password Login link */}
                <div className="text-center">
                    <Link
                        href={route('login')}
                        tabIndex={3}
                        className="group inline-flex items-center justify-center w-full h-12 bg-secondary/50 hover:bg-secondary/80 text-secondary-foreground font-medium rounded-xl border border-border/50 hover:border-border transition-all duration-200 hover:shadow-md backdrop-blur-sm"
                    >
                        <span>{t('auth.magic.login_with_password', 'Sign in with password')}</span>
                        <ArrowRight className="h-4 w-4 mx-2 group-hover:translate-x-1 transition-transform duration-200" />
                    </Link>
                </div>
            </form>
        </AuthLayout>
    );
};

export default LoginMagicLink;
