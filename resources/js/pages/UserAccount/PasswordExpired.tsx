import React from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useTranslation } from '@/contexts/LanguageContext';
import { AlertTriangle, Lock, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { usePage } from '@inertiajs/react';

const PasswordExpired: React.FC = () => {
    const { t } = useTranslation();
    const { props } = usePage();
    const [showPassword, setShowPassword] = React.useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);

    const form = useForm({
        password: '',
        password_confirmation: ''
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        
        form.post(route('user.password.expired.update'), {
            onSuccess: () => {
                form.reset();
                toast.success('Password updated successfully');
            },
            onError: () => {
                toast.error('Failed to update password. Please check the requirements.');
            }
        });
    };

    const passwordRequirements = [
        '8+ characters',
        'One uppercase letter', 
        'One number',
        'One special character'
    ];

    const flash = (props as any).flash;

    return (
        <>
            <Head title={t('auth.password_update_required', 'Password Update Required')} />

            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
                <div className="max-w-md w-full space-y-8">
                    <div className="text-center">
                        <div className="flex justify-center">
                            <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-full">
                                <Lock className="w-8 h-8 text-red-600 dark:text-red-400" />
                            </div>
                        </div>
                        <h1 className="mt-6 text-3xl font-extrabold text-gray-900 dark:text-white">
                            {t('auth.password_update_required', 'Password Update Required')}
                        </h1>
                        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                            {t('auth.password_expired_message', 'Your password has expired and must be updated to continue.')}
                        </p>
                    </div>

                    {flash?.warning && (
                        <Alert variant="destructive">
                            <AlertTriangle className="h-4 w-4" />
                            <AlertDescription>
                                {flash.warning}
                            </AlertDescription>
                        </Alert>
                    )}

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg font-medium text-gray-900 dark:text-white">
                                {t('auth.update_password', 'Update Your Password')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={submit} className="space-y-6">
                                {/* Password Requirements */}
                                <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-md">
                                    <h3 className="text-gray-500 dark:text-gray-400 text-sm mb-2 font-medium">
                                        {t('auth.password_requirements', 'Password must include:')}
                                    </h3>
                                    <ul className="text-gray-500 dark:text-gray-400 space-y-1 list-disc pl-5 text-sm">
                                        {passwordRequirements.map((requirement, index) => (
                                            <li key={index}>{requirement}</li>
                                        ))}
                                    </ul>
                                </div>

                                {/* New Password */}
                                <div className="space-y-2">
                                    <Label htmlFor="password">{t('auth.new_password', 'New Password')}</Label>
                                    <div className="relative">
                                        <Input
                                            id="password"
                                            type={showPassword ? 'text' : 'password'}
                                            value={form.data.password}
                                            onChange={(e) => form.setData('password', e.target.value)}
                                            disabled={form.processing}
                                            className={form.errors.password ? 'border-red-500' : ''}
                                            placeholder={t('auth.enter_new_password', 'Enter your new password')}
                                            required
                                        />
                                        <button
                                            type="button"
                                            className="absolute inset-y-0 right-0 pr-3 flex items-center"
                                            onClick={() => setShowPassword(!showPassword)}
                                        >
                                            {showPassword ? (
                                                <EyeOff className="h-4 w-4 text-gray-400" />
                                            ) : (
                                                <Eye className="h-4 w-4 text-gray-400" />
                                            )}
                                        </button>
                                    </div>
                                    {form.errors.password && (
                                        <p className="text-sm text-red-600 dark:text-red-400">{form.errors.password}</p>
                                    )}
                                </div>

                                {/* Confirm Password */}
                                <div className="space-y-2">
                                    <Label htmlFor="password_confirmation">{t('auth.confirm_new_password', 'Confirm New Password')}</Label>
                                    <div className="relative">
                                        <Input
                                            id="password_confirmation"
                                            type={showConfirmPassword ? 'text' : 'password'}
                                            value={form.data.password_confirmation}
                                            onChange={(e) => form.setData('password_confirmation', e.target.value)}
                                            disabled={form.processing}
                                            className={form.errors.password_confirmation ? 'border-red-500' : ''}
                                            placeholder={t('auth.confirm_your_password', 'Confirm your password')}
                                            required
                                        />
                                        <button
                                            type="button"
                                            className="absolute inset-y-0 right-0 pr-3 flex items-center"
                                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        >
                                            {showConfirmPassword ? (
                                                <EyeOff className="h-4 w-4 text-gray-400" />
                                            ) : (
                                                <Eye className="h-4 w-4 text-gray-400" />
                                            )}
                                        </button>
                                    </div>
                                    {form.errors.password_confirmation && (
                                        <p className="text-sm text-red-600 dark:text-red-400">{form.errors.password_confirmation}</p>
                                    )}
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
                                            {t('auth.updating_password', 'Updating password...')}
                                        </>
                                    ) : (
                                        <>
                                            <Lock className="w-4 h-4 mr-2" />
                                            {t('auth.update_password', 'Update Password')}
                                        </>
                                    )}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>

                    <div className="text-center">
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                            {t('auth.having_trouble', 'Having trouble?')}{' '}
                            <Link
                                href={route('home')}
                                className="font-medium text-primary-600 hover:text-primary-500 dark:text-primary-400 dark:hover:text-primary-300"
                            >
                                {t('auth.contact_support', 'Contact support')}
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
};

export default PasswordExpired;
