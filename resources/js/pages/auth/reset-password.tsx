import { Head, useForm } from '@inertiajs/react';
import { LoaderCircle, Mail, Lock, Shield, ArrowRight, CheckCircle } from 'lucide-react';
import { FormEventHandler } from 'react';

import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthLayout from '@/layouts/auth-layout';

interface ResetPasswordProps {
    token: string;
    email: string;
}

type ResetPasswordForm = {
    token: string;
    email: string;
    password: string;
    password_confirmation: string;
};

export default function ResetPassword({ token, email }: ResetPasswordProps) {
    const { data, setData, post, processing, errors, reset } = useForm<Required<ResetPasswordForm>>({
        token: token,
        email: email,
        password: '',
        password_confirmation: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('password.store'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <AuthLayout title="Create new password" description="Choose a strong password to secure your account">
            <Head title="Reset password" />

            <form onSubmit={submit} className="space-y-6">
                <div className="space-y-5">
                    {/* Email Field (Read-only) */}
                    <div className="space-y-2">
                        <Label htmlFor="email" className="text-sm font-semibold text-foreground/80">
                            Email address
                        </Label>
                        <Input
                            id="email"
                            type="email"
                            name="email"
                            autoComplete="email"
                            value={data.email}
                            className="h-12 bg-muted/30 border-border/30 text-muted-foreground cursor-not-allowed rounded-xl"
                            readOnly
                            onChange={(e) => setData('email', e.target.value)}
                            leftIcon={<Mail className="h-5 w-5 opacity-60" />}
                        />
                        <InputError message={errors.email} />
                    </div>

                    {/* New Password Field */}
                    <div className="space-y-2">
                        <Label htmlFor="password" className="text-sm font-semibold text-foreground/80">
                            New password
                        </Label>
                        <Input
                            id="password"
                            type="password"
                            name="password"
                            autoComplete="new-password"
                            value={data.password}
                            className="h-12 bg-background/50 border-border/50 focus:border-primary/50 focus:ring-primary/20 rounded-xl transition-all duration-200 hover:border-border"
                            autoFocus
                            onChange={(e) => setData('password', e.target.value)}
                            placeholder="Enter your new password"
                            leftIcon={<Lock className="h-5 w-5" />}
                        />
                        <InputError message={errors.password} />
                    </div>

                    {/* Confirm Password Field */}
                    <div className="space-y-2">
                        <Label htmlFor="password_confirmation" className="text-sm font-semibold text-foreground/80">
                            Confirm new password
                        </Label>
                        <Input
                            id="password_confirmation"
                            type="password"
                            name="password_confirmation"
                            autoComplete="new-password"
                            value={data.password_confirmation}
                            className="h-12 bg-background/50 border-border/50 focus:border-primary/50 focus:ring-primary/20 rounded-xl transition-all duration-200 hover:border-border"
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            placeholder="Confirm your new password"
                            leftIcon={<Shield className="h-5 w-5" />}
                        />
                        <InputError message={errors.password_confirmation} />
                    </div>

                    {/* Password Requirements */}
                    <div className="p-4 rounded-xl bg-muted/30 border border-border/50 backdrop-blur-sm">
                        <div className="flex items-start space-x-3">
                            <div className="flex-shrink-0 mt-0.5">
                                <div className="w-6 h-6 bg-primary/10 rounded-full flex items-center justify-center">
                                    <CheckCircle className="w-3 h-3 text-primary" />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <h3 className="text-sm font-semibold text-foreground/80">
                                    Password Requirements
                                </h3>
                                <div className="text-sm text-muted-foreground space-y-1">
                                    <div className="flex items-center space-x-2">
                                        <div className="w-1 h-1 bg-primary rounded-full"></div>
                                        <span>At least 8 characters long</span>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <div className="w-1 h-1 bg-primary rounded-full"></div>
                                        <span>Include uppercase and lowercase letters</span>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <div className="w-1 h-1 bg-primary rounded-full"></div>
                                        <span>Include at least one number or symbol</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Reset Button */}
                    <Button
                        type="submit"
                        className="w-full h-12 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-primary-foreground font-semibold rounded-xl shadow-lg hover:shadow-xl hover:shadow-primary/25 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] group"
                        disabled={processing}
                    >
                        {processing ? (
                            <>
                                <LoaderCircle className="h-5 w-5 animate-spin mr-2" />
                                Updating password...
                            </>
                        ) : (
                            <>
                                <Lock className="h-5 w-5 mr-2" />
                                <span>Update password</span>
                                <ArrowRight className="h-5 w-5 ml-2 group-hover:translate-x-1 transition-transform duration-200" />
                            </>
                        )}
                    </Button>
                </div>
            </form>
        </AuthLayout>
    );
}
