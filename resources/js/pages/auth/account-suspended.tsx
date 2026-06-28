import { Head, Link, router } from '@inertiajs/react';
import { Home, LogOut, ShieldOff } from 'lucide-react';
import AuthLayout from '@/layouts/auth-layout';
import { Button } from '@/components/ui/button';

interface Props {
    user: {
        name: string;
        email: string;
    };
}

export default function AccountSuspended({ user }: Props) {
    const logout = () => {
        router.post(route('logout'));
    };

    return (
        <AuthLayout
            title="Account suspended"
            description="Your CMS access has been temporarily disabled by an administrator."
        >
            <Head title="Account suspended" />

            <div className="space-y-6 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-orange-100 dark:bg-orange-900/30">
                    <ShieldOff className="h-8 w-8 text-orange-600 dark:text-orange-400" />
                </div>

                <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                        The account for <strong>{user.email}</strong> is currently suspended.
                    </p>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                        You cannot access the dashboard until a Super Admin or Admin restores your account.
                        Contact the site administrator if you need this reviewed.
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
