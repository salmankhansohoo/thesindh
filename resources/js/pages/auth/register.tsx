import { Head, useForm, usePage } from '@inertiajs/react';
import { LoaderCircle, User, Mail, Lock, ArrowRight, Heart } from 'lucide-react';
import { FormEventHandler } from 'react';

import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthLayout from '@/layouts/auth-layout';
import type { SharedData } from '@/types';
// Auth pages always render in English

type RegisterForm = {
    first_name: string;
    last_name: string;
    email: string;
    password: string;
    password_confirmation: string;
};

export default function Register() {
    const { translations } = usePage<SharedData>().props;
    const { data, setData, post, processing, errors, reset } = useForm<Required<RegisterForm>>({
        first_name: '',
        last_name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('register'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    const t = (key: string, fallback: string) =>
        fallback;

    return (
        <AuthLayout
            title={t('auth.register.title', 'Join our community')}
            description={t('auth.register.description', 'Create your account and start your journey with us today')}
        >
            <Head title={t('auth.register.title', 'Register')} />
            
            <form className="space-y-6" onSubmit={submit}>
                <div className="space-y-5">
                    {/* Name Fields */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="first_name" className="text-sm font-semibold text-foreground/80">
                                {t('auth.register.first_name_label', 'First name')}
                            </Label>
                            <Input
                                id="first_name"
                                type="text"
                                required
                                autoFocus
                                tabIndex={1}
                                autoComplete="given-name"
                                value={data.first_name}
                                onChange={(e) => setData('first_name', e.target.value)}
                                disabled={processing}
                                placeholder={t('auth.register.first_name_placeholder', 'John')}
                                leftIcon={<User className="h-5 w-5" />}
                                className="h-12 bg-background/50 border-border/50 focus:border-primary/50 focus:ring-primary/20 rounded-xl transition-all duration-200 hover:border-border"
                            />
                            <InputError message={errors.first_name} />
                        </div>
                        
                        <div className="space-y-2">
                            <Label htmlFor="last_name" className="text-sm font-semibold text-foreground/80">
                                {t('auth.register.last_name_label', 'Last name')}
                            </Label>
                            <Input
                                id="last_name"
                                type="text"
                                required
                                tabIndex={2}
                                autoComplete="family-name"
                                value={data.last_name}
                                onChange={(e) => setData('last_name', e.target.value)}
                                disabled={processing}
                                placeholder={t('auth.register.last_name_placeholder', 'Doe')}
                                leftIcon={<User className="h-5 w-5" />}
                                className="h-12 bg-background/50 border-border/50 focus:border-primary/50 focus:ring-primary/20 rounded-xl transition-all duration-200 hover:border-border"
                            />
                            <InputError message={errors.last_name} />
                        </div>
                    </div>

                    {/* Email Field */}
                    <div className="space-y-2">
                        <Label htmlFor="email" className="text-sm font-semibold text-foreground/80">
                            {t('auth.register.email_label', 'Email address')}
                        </Label>
                        <Input
                            id="email"
                            type="email"
                            required
                            tabIndex={3}
                            autoComplete="email"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            disabled={processing}
                            placeholder={t('auth.register.email_placeholder', 'john@example.com')}
                            leftIcon={<Mail className="h-5 w-5" />}
                            className="h-12 bg-background/50 border-border/50 focus:border-primary/50 focus:ring-primary/20 rounded-xl transition-all duration-200 hover:border-border"
                        />
                        <InputError message={errors.email} />
                    </div>

                    {/* Password Field */}
                    <div className="space-y-2">
                        <Label htmlFor="password" className="text-sm font-semibold text-foreground/80">
                            {t('auth.register.password_label', 'Password')}
                        </Label>
                        <Input
                            id="password"
                            type="password"
                            required
                            tabIndex={4}
                            autoComplete="new-password"
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            disabled={processing}
                            placeholder={t('auth.register.password_placeholder', 'Create a strong password')}
                            leftIcon={<Lock className="h-5 w-5" />}
                            className="h-12 bg-background/50 border-border/50 focus:border-primary/50 focus:ring-primary/20 rounded-xl transition-all duration-200 hover:border-border"
                        />
                        <InputError message={errors.password} />
                    </div>

                    {/* Confirm Password Field */}
                    <div className="space-y-2">
                        <Label htmlFor="password_confirmation" className="text-sm font-semibold text-foreground/80">
                            {t('auth.register.password_confirm_label', 'Confirm password')}
                        </Label>
                        <Input
                            id="password_confirmation"
                            type="password"
                            required
                            tabIndex={5}
                            autoComplete="new-password"
                            value={data.password_confirmation}
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            disabled={processing}
                            placeholder={t('auth.register.password_confirm_placeholder', 'Confirm your password')}
                            leftIcon={<Lock className="h-5 w-5" />}
                            className="h-12 bg-background/50 border-border/50 focus:border-primary/50 focus:ring-primary/20 rounded-xl transition-all duration-200 hover:border-border"
                        />
                        <InputError message={errors.password_confirmation} />
                    </div>

                    {/* Terms Agreement */}
                    <div className="p-4 rounded-xl bg-muted/30 border border-border/50 backdrop-blur-sm">
                        <div className="flex items-start gap-3">
                            <div className="flex-shrink-0 mt-0.5">
                                <div className="w-6 h-6 bg-primary/10 rounded-full flex items-center justify-center">
                                    <Heart className="w-3 h-3 text-primary" />
                                </div>
                            </div>
                            <div className="text-sm text-muted-foreground leading-relaxed">
                                <p>
                                    {t('auth.register.terms_prefix', 'By creating an account, you agree to our')}{' '}
                                    <a href="/terms-of-service" className="font-medium text-primary hover:text-primary/80 underline-offset-2 hover:underline">
                                        {t('auth.register.terms', 'Terms of Service')}
                                    </a>{' '}
                                    {t('auth.register.terms_and', 'and')}{' '}
                                    <a href="/privacy-policy" className="font-medium text-primary hover:text-primary/80 underline-offset-2 hover:underline">
                                        {t('auth.register.privacy', 'Privacy Policy')}
                                    </a>
                                    .
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Create Account Button */}
                    <Button 
                        type="submit" 
                        className="w-full h-12 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-primary-foreground font-semibold rounded-xl shadow-lg hover:shadow-xl hover:shadow-primary/25 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] group" 
                        tabIndex={6} 
                        disabled={processing}
                    >
                        {processing ? (
                            <>
                                <LoaderCircle className="h-5 w-5 animate-spin mx-2" />
                                {t('auth.register.submit_processing', 'Creating your account...')}
                            </>
                        ) : (
                            <>
                                <span>{t('auth.register.submit_label', 'Create account')}</span>
                                <ArrowRight className="h-5 w-5 mx-2 group-hover:translate-x-1 transition-transform duration-200" />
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
                            {t('auth.register.already_have_account', 'Already have an account?')}
                        </span>
                    </div>
                </div>

                {/* Sign in link */}
                <div className="text-center">
                    <TextLink 
                        href={route('login')} 
                        tabIndex={7}
                        className="group inline-flex items-center justify-center w-full h-12 bg-secondary/50 hover:bg-secondary/80 text-secondary-foreground font-medium rounded-xl border border-border/50 hover:border-border transition-all duration-200 hover:shadow-md backdrop-blur-sm"
                    >
                        <span>{t('auth.register.signin_instead', 'Sign in instead')}</span>
                        <ArrowRight className="h-4 w-4 mx-2 group-hover:translate-x-1 transition-transform duration-200" />
                    </TextLink>
                </div>
            </form>
        </AuthLayout>
    );
}
