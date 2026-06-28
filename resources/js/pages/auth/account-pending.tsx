import { Head, Link, router } from '@inertiajs/react';
import { Clock, Home, LogOut } from 'lucide-react';
import AuthLayout from '@/layouts/auth-layout';
import { Button } from '@/components/ui/button';

interface Props {
    user: {
        name: string;
        email: string;
    };
}

export default function AccountPending({ user }: Props) {
    const logout = () => {
        router.post(route('logout'));
    };

    return (
        <AuthLayout
            title="Account pending approval"
            description="Your editor account has been created and is waiting for administrator review."
        >
            <Head title="Pending approval" />

            <div className="space-y-6 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30">
                    <Clock className="h-8 w-8 text-amber-600 dark:text-amber-400" />
                </div>

                <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                        Hi <strong>{user.name}</strong>, we received your registration for <strong>{user.email}</strong>.
                    </p>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                        A Super Admin or Admin must approve your account before you can access the dashboard.
                        You will be able to sign in and use the CMS once approval is complete.
                    </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
                    <Button type="button" variant="outline" className="rounded-xl" onClick={logout}>
                        <LogOut className="mr-2 h-4 w-4" />
                        Sign out
                    </Button>
                    <Link href={route('home')}>
                        <Button type="button" variant="secondary" className="w-full rounded-xl sm:w-auto">
                            <Home className="mr-2 h-4 w-4" />
                            Back to website
                        </Button>
                    </Link>
                </div>
            </div>
        </AuthLayout>
    );
}
