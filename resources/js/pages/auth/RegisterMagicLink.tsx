import React from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Mail, User, Sparkles, ArrowRight, LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import AuthLayout from '@/layouts/auth-layout';
import InputError from '@/components/input-error';
import type { SharedData } from '@/types';
import { getTranslation } from '@/utils/translation';

const RegisterMagicLink: React.FC = () => {
    const { translations } = usePage<SharedData>().props;
    const t = (key: string, fallback: string) =>
        getTranslation(translations?.frontend, key, fallback);

    const form = useForm({
        name: '',
        email: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        form.post(route('magic.register'), {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                toast.success(
                    t('auth.register_magic.success', 'Magic link sent! Check your email to complete registration.')
                );
            },
            onError: () => {
                toast.error(t('auth.register_magic.error', 'Failed to send magic link. Please try again.'));
            }
        });
    };

    return (
        <AuthLayout
            title={t('auth.register_magic.title', 'Create Account')}
            description={t('auth.register_magic.description', 'Join us today with just your email - no password required')}
        >
            <Head title={t('auth.register_magic_link', 'Register with Magic Link')} />

            <form className="space-y-6" onSubmit={submit}>
                <div className="space-y-5">
                    {/* Name Field */}
                    <div className="space-y-2">
                        <Label htmlFor="name" className="text-sm font-semibold text-foreground/80">
                            {t('auth.register_magic.name_label', 'Full Name')}
                        </Label>
                        <Input
                            id="name"
                            type="text"
                            required
                            autoFocus
                            tabIndex={1}
                            autoComplete="name"
                            value={form.data.name}
                            onChange={(e) => form.setData('name', e.target.value)}
                            placeholder={t('auth.register_magic.name_placeholder', 'Enter your full name')}
                            leftIcon={<User className="h-5 w-5" />}
                            className="h-12 bg-background/50 border-border/50 focus:border-primary/50 focus:ring-primary/20 rounded-xl transition-all duration-200 hover:border-border"
                        />
                        <InputError message={form.errors.name} />
                    </div>

                    {/* Email Field */}
                    <div className="space-y-2">
                        <Label htmlFor="email" className="text-sm font-semibold text-foreground/80">
                            {t('auth.register_magic.email_label', 'Email address')}
                        </Label>
                        <Input
                            id="email"
                            type="email"
                            required
                            tabIndex={2}
                            autoComplete="email"
                            value={form.data.email}
                            onChange={(e) => form.setData('email', e.target.value)}
                            placeholder={t('auth.register_magic.email_placeholder', 'Enter your email address')}
                            leftIcon={<Mail className="h-5 w-5" />}
                            className="h-12 bg-background/50 border-border/50 focus:border-primary/50 focus:ring-primary/20 rounded-xl transition-all duration-200 hover:border-border"
                        />
                        <InputError message={form.errors.email} />
                    </div>

                    {/* Terms Agreement */}
                    <div className="text-sm text-muted-foreground bg-secondary/30 p-4 rounded-xl border border-border/30">
                        <p>
                            {t('auth.register_magic.terms_prefix', 'By continuing, you agree to our')}{' '}
                            <a href="#" className="underline font-medium text-primary hover:text-primary/80 transition-colors">
                                {t('auth.register_magic.terms', 'Terms of Service')}
                            </a>{' '}
                            {t('auth.register_magic.and', 'and')}{' '}
                            <a href="#" className="underline font-medium text-primary hover:text-primary/80 transition-colors">
                                {t('auth.register_magic.privacy', 'Privacy Policy')}
                            </a>
                            .
                        </p>
                    </div>

                    {/* Register Button */}
                    <Button
                        type="submit"
                        className="w-full h-12 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-primary-foreground font-semibold rounded-xl shadow-lg hover:shadow-xl hover:shadow-primary/25 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] group"
                        tabIndex={3}
                        disabled={form.processing}
                    >
                        {form.processing ? (
                            <>
                                <LoaderCircle className="h-5 w-5 animate-spin mx-2" />
                                {t('auth.register_magic.submit_processing', 'Sending magic link...')}
                            </>
                        ) : (
                            <>
                                <span>{t('auth.register_magic.submit_label', 'Create Account with Magic Link')}</span>
                                <Sparkles className="h-5 w-5 mx-2 group-hover:rotate-12 transition-transform duration-200" />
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
                            {t('auth.register_magic.prefer_password', 'Prefer password login?')}
                        </span>
                    </div>
                </div>

                {/* Login link */}
                <div className="text-center">
                    <Link
                        href={route('login')}
                        tabIndex={4}
                        className="group inline-flex items-center justify-center w-full h-12 bg-secondary/50 hover:bg-secondary/80 text-secondary-foreground font-medium rounded-xl border border-border/50 hover:border-border transition-all duration-200 hover:shadow-md backdrop-blur-sm"
                    >
                        <span>{t('auth.register_magic.login_with_password', 'Sign in with password')}</span>
                        <ArrowRight className="h-4 w-4 mx-2 group-hover:translate-x-1 transition-transform duration-200" />
                    </Link>
                </div>
            </form>
        </AuthLayout>
    );
};

export default RegisterMagicLink;
