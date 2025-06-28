import React from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/contexts/LanguageContext';
import { Mail, User, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

const RegisterMagicLink: React.FC = () => {
    const { t } = useTranslation();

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
                toast.success('Magic link sent! Check your email to complete registration.');
            },
            onError: () => {
                toast.error('Failed to send magic link. Please try again.');
            }
        });
    };

    return (
        <>
            <Head title={t('auth.register_magic_link', 'Register with Magic Link')} />

            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
                <div className="max-w-md w-full space-y-8">
                    <div className="text-center">
                        <div className="flex justify-center">
                            <div className="p-3 bg-gradient-to-br from-purple-100 to-blue-100 dark:from-purple-900/30 dark:to-blue-900/30 rounded-full">
                                <Sparkles className="w-8 h-8 text-purple-600 dark:text-purple-400" />
                            </div>
                        </div>
                        <h1 className="mt-6 text-3xl font-extrabold text-gray-900 dark:text-white">
                            {t('auth.register_magic_link', 'Register with Magic Link')}
                        </h1>
                        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                            {t('auth.magic_link_description', 'Create your account with just your email - no password required!')}
                        </p>
                    </div>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-xl font-semibold text-gray-900 dark:text-white">
                                {t('auth.create_account', 'Create Your Account')}
                            </CardTitle>
                            <CardDescription>
                                {t('auth.magic_link_instructions', 'Enter your details to create an account. We\'ll send you a secure login link - no password needed!')}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={submit} className="space-y-6">
                                {/* Name Input */}
                                <div className="space-y-2">
                                    <Label htmlFor="name" className="flex items-center gap-2">
                                        <User className="w-4 h-4" />
                                        {t('auth.legal_name', 'Legal Name')}
                                    </Label>
                                    <Input
                                        id="name"
                                        name="name"
                                        type="text"
                                        value={form.data.name}
                                        onChange={(e) => form.setData('name', e.target.value)}
                                        disabled={form.processing}
                                        className={form.errors.name ? 'border-red-500' : ''}
                                        placeholder={t('auth.enter_full_name', 'Enter your full name')}
                                        autoComplete="name"
                                        required
                                    />
                                    {form.errors.name && (
                                        <p className="text-sm text-red-600 dark:text-red-400">{form.errors.name}</p>
                                    )}
                                </div>

                                {/* Email Input */}
                                <div className="space-y-2">
                                    <Label htmlFor="email" className="flex items-center gap-2">
                                        <Mail className="w-4 h-4" />
                                        {t('auth.email', 'Email')}
                                    </Label>
                                    <Input
                                        id="email"
                                        name="email"
                                        type="email"
                                        value={form.data.email}
                                        onChange={(e) => form.setData('email', e.target.value)}
                                        disabled={form.processing}
                                        className={form.errors.email ? 'border-red-500' : ''}
                                        placeholder={t('auth.enter_email', 'Enter your email address')}
                                        autoComplete="email"
                                        required
                                    />
                                    {form.errors.email && (
                                        <p className="text-sm text-red-600 dark:text-red-400">{form.errors.email}</p>
                                    )}
                                </div>

                                {/* Terms Agreement */}
                                <div className="text-sm text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 p-3 rounded-lg">
                                    <p>
                                        {t('auth.terms_agreement_start', 'By continuing, you agree to our')}{' '}
                                        <a href="#" className="underline font-medium text-primary-600 hover:text-primary-500 dark:text-primary-400">
                                            {t('auth.terms', 'Terms of Service')}
                                        </a>{' '}
                                        {t('auth.and', 'and')}{' '}
                                        <a href="#" className="underline font-medium text-primary-600 hover:text-primary-500 dark:text-primary-400">
                                            {t('auth.privacy_policy', 'Privacy Policy')}
                                        </a>
                                        .
                                    </p>
                                </div>

                                <Button
                                    type="submit"
                                    disabled={form.processing}
                                    className="w-full"
                                    size="lg"
                                >
                                    {form.processing ? (
                                        <>
                                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                            {t('auth.sending', 'Sending...')}
                                        </>
                                    ) : (
                                        <>
                                            <Sparkles className="w-4 h-4 mr-2" />
                                            {t('auth.register_magic_link', 'Register with Magic Link')}
                                        </>
                                    )}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>

                    {/* Login Alternative */}
                    <div className="text-center">
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                            {t('auth.prefer_password', 'Prefer password login?')}{' '}
                            <Link
                                href={route('login')}
                                className="font-medium text-primary-600 hover:text-primary-500 dark:text-primary-400 dark:hover:text-primary-300"
                            >
                                {t('auth.login_with_password', 'Login with password')}
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
};

export default RegisterMagicLink;
