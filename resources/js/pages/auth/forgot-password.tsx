// Components
import { Head, useForm } from '@inertiajs/react';
import { LoaderCircle, Mail, ArrowLeft, Send, Sparkles } from 'lucide-react';
import { FormEventHandler } from 'react';

import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthLayout from '@/layouts/auth-layout';

export default function ForgotPassword({ status }: { status?: string }) {
    const { data, setData, post, processing, errors } = useForm<Required<{ email: string }>>({
        email: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        post(route('password.email'));
    };

    return (
        <AuthLayout title="Reset your password" description="Enter your email address and we'll send you a secure link to reset your password">
            <Head title="Forgot password" />

            {status && (
                <div className="mb-6 p-4 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800/50 backdrop-blur-sm">
                    <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0">
                            <div className="w-8 h-8 bg-green-100 dark:bg-green-800/50 rounded-full flex items-center justify-center">
                                <Send className="w-4 h-4 text-green-600 dark:text-green-400" />
                            </div>
                        </div>
                        <div className="flex-1">
                            <p className="text-sm font-medium text-green-800 dark:text-green-200">
                                {status}
                            </p>
                            <p className="text-xs text-green-600 dark:text-green-300 mt-1">
                                Check your inbox and spam folder
                            </p>
                        </div>
                    </div>
                </div>
            )}

            <div className="space-y-6">
                <form onSubmit={submit} className="space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="email" className="text-sm font-semibold text-foreground/80">
                            Email address
                        </Label>
                        <Input
                            id="email"
                            type="email"
                            name="email"
                            autoComplete="off"
                            value={data.email}
                            autoFocus
                            onChange={(e) => setData('email', e.target.value)}
                            placeholder="Enter your email address"
                            leftIcon={<Mail className="h-5 w-5" />}
                            className="h-12 bg-background/50 border-border/50 focus:border-primary/50 focus:ring-primary/20 rounded-xl transition-all duration-200 hover:border-border"
                        />
                        <InputError message={errors.email} />
                    </div>

                    {/* Security Note */}
                    <div className="p-4 rounded-xl bg-muted/30 border border-border/50 backdrop-blur-sm">
                        <div className="flex items-start space-x-3">
                            <div className="flex-shrink-0 mt-0.5">
                                <div className="w-6 h-6 bg-primary/10 rounded-full flex items-center justify-center">
                                    <Sparkles className="w-3 h-3 text-primary" />
                                </div>
                            </div>
                            <div className="text-sm text-muted-foreground leading-relaxed">
                                <p className="font-medium text-foreground/80 mb-1">Security Notice</p>
                                <p>
                                    For your security, password reset links expire after 60 minutes.
                                    If you don't receive an email, check your spam folder or try again.
                                </p>
                            </div>
                        </div>
                    </div>

                    <Button
                        className="w-full h-12 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-primary-foreground font-semibold rounded-xl shadow-lg hover:shadow-xl hover:shadow-primary/25 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] group"
                        disabled={processing}
                    >
                        {processing ? (
                            <>
                                <LoaderCircle className="h-5 w-5 animate-spin mr-2" />
                                Sending reset link...
                            </>
                        ) : (
                            <>
                                <Send className="h-5 w-5 mr-2 group-hover:translate-x-1 transition-transform duration-200" />
                                Send reset link
                            </>
                        )}
                    </Button>
                </form>

                {/* Divider */}
                <div className="relative py-3">
                    <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-gradient-to-r from-transparent via-border to-transparent"></div>
                    </div>
                    <div className="relative flex justify-center">
                        <span className="bg-card px-4 text-sm text-muted-foreground">
                            Remember your password?
                        </span>
                    </div>
                </div>

                {/* Back to login */}
                <div className="text-center">
                    <TextLink
                        href={route('login')}
                        className="group inline-flex items-center justify-center w-full h-12 bg-secondary/50 hover:bg-secondary/80 text-secondary-foreground font-medium rounded-xl border border-border/50 hover:border-border transition-all duration-200 hover:shadow-md backdrop-blur-sm"
                    >
                        <ArrowLeft className="h-4 w-4 mr-2 group-hover:-translate-x-1 transition-transform duration-200" />
                        <span>Back to sign in</span>
                    </TextLink>
                </div>
            </div>
        </AuthLayout>
    );
}
