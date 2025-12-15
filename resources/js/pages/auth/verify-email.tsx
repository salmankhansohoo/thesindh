// Components
import { Head, useForm } from '@inertiajs/react';
import { LoaderCircle, Mail, CheckCircle, RotateCcw, LogOut } from 'lucide-react';
import { FormEventHandler } from 'react';

import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import AuthLayout from '@/layouts/auth-layout';

export default function VerifyEmail({ status }: { status?: string }) {
    const { post, processing } = useForm({});

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        post(route('verification.send'));
    };

    return (
        <AuthLayout title="Verify your email" description="We've sent a verification link to your email address. Please check your inbox and click the link to verify your account.">
            <Head title="Email verification" />

            <div className="space-y-6">
                {/* Email Icon with unique styling */}
                <div className="flex justify-center">
                    <div className="relative group">
                        <div className="absolute -inset-2 bg-gradient-to-r from-primary/20 via-secondary/20 to-primary/20 rounded-full blur opacity-30 group-hover:opacity-50 transition duration-500"></div>
                        <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary/80 shadow-lg ring-1 ring-border/10">
                            <Mail className="h-10 w-10 text-primary-foreground" />
                        </div>
                        {status === 'verification-link-sent' && (
                            <div className="absolute -top-1 -right-1 h-6 w-6 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center shadow-lg ring-2 ring-background">
                                <CheckCircle className="h-4 w-4 text-white" />
                            </div>
                        )}
                    </div>
                </div>

                {/* Status Message with branded styling */}
                {status === 'verification-link-sent' && (
                    <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-green-50/50 to-green-100/50 dark:from-green-900/10 dark:to-green-800/10 border border-green-200/50 dark:border-green-800/30 p-4 backdrop-blur-sm">
                        <div className="absolute inset-0 bg-gradient-to-r from-green-500/5 to-green-600/5"></div>
                        <div className="relative flex items-center">
                            <div className="flex-shrink-0">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-green-500 to-green-600 shadow-sm">
                                    <CheckCircle className="h-4 w-4 text-white" />
                                </div>
                            </div>
                            <div className="ml-3">
                                <p className="text-sm font-semibold text-green-800 dark:text-green-200">
                                    New verification link sent! Please check your email inbox.
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Instructions with branded styling */}
                <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-primary/5 to-secondary/5 border border-border/50 p-4 backdrop-blur-sm">
                    <div className="absolute inset-0 bg-gradient-to-r from-primary/2 to-secondary/2"></div>
                    <div className="relative flex items-start">
                        <div className="flex-shrink-0">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-secondary/20">
                                <Mail className="h-4 w-4 text-primary" />
                            </div>
                        </div>
                        <div className="ml-3">
                            <h3 className="text-sm font-semibold text-foreground mb-1">
                                Check your email
                            </h3>
                            <p className="text-sm text-muted-foreground leading-relaxed">
                                We've sent a verification link to your email address. Click the link in the email to verify your account.
                                Don't forget to check your spam folder if you don't see it in your inbox.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Resend Form with unique button styling */}
                <form onSubmit={submit} className="space-y-4">
                    <Button
                        disabled={processing}
                        variant="outline"
                        className="group relative w-full h-12 bg-gradient-to-r from-card to-card/80 hover:from-muted hover:to-muted/80 text-foreground font-semibold rounded-xl border border-border/50 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5 overflow-hidden"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-secondary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                        <div className="relative flex items-center justify-center">
                            {processing ? (
                                <>
                                    <LoaderCircle className="h-5 w-5 animate-spin mr-2 text-primary" />
                                    Sending verification email...
                                </>
                            ) : (
                                <>
                                    <RotateCcw className="h-5 w-5 mr-2 text-primary group-hover:rotate-180 transition-transform duration-300" />
                                    Resend verification email
                                </>
                            )}
                        </div>
                    </Button>
                </form>

                {/* Unique divider */}
                <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                        <div className="w-full h-px bg-gradient-to-r from-transparent via-border to-transparent"></div>
                    </div>
                    <div className="relative flex justify-center text-sm">
                        <span className="bg-card px-4 text-muted-foreground font-medium">
                            Need help?
                        </span>
                    </div>
                </div>

                {/* Logout Link with branded styling */}
                <div className="text-center">
                    <TextLink
                        href={route('logout')}
                        method="post"
                        className="group relative inline-flex items-center justify-center w-full h-12 bg-gradient-to-r from-card to-card/80 hover:from-muted hover:to-muted/80 text-foreground font-semibold rounded-xl border border-border/50 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5 overflow-hidden"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-secondary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                        <div className="relative flex items-center justify-center">
                            <LogOut className="h-5 w-5 mr-2 text-primary group-hover:-translate-x-1 transition-transform duration-300" />
                            Sign out and try again
                        </div>
                    </TextLink>
                </div>
            </div>
        </AuthLayout>
    );
}
