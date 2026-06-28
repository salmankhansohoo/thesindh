import { Head, Link, router } from '@inertiajs/react';
import { Ban, Home, LogOut } from 'lucide-react';
import AuthLayout from '@/layouts/auth-layout';
import { Button } from '@/components/ui/button';

interface Props {
    user: {
        name: string;
        email: string;
    };
}

export default function AccountRejected({ user }: Props) {
    const logout = () => {
        router.post(route('logout'));
    };

    return (
        <AuthLayout
            title="Account not approved"
            description="Your registration request was not approved for CMS access."
        >
            <Head title="Account not approved" />

            <div className="space-y-6 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
                    <Ban className="h-8 w-8 text-red-600 dark:text-red-400" />
                </div>

                <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                        The account for <strong>{user.email}</strong> does not have admin access.
                    </p>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                        If you believe this is a mistake, contact a site administrator to review your request.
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
