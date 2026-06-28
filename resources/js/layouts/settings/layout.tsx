import { cn } from '@/lib/utils';
import { type NavItem } from '@/types';
import { Link } from '@inertiajs/react';
import { type PropsWithChildren } from 'react';

const navItems: NavItem[] = [
    {
        title: 'Profile',
        href: '/admin/settings/profile',
        icon: null,
    },
    {
        title: 'Password',
        href: '/admin/settings/password',
        icon: null,
    },
    {
        title: 'Appearance',
        href: '/admin/settings/appearance',
        icon: null,
    },
];

export default function SettingsLayout({ children }: PropsWithChildren) {
    if (typeof window === 'undefined') {
        return null;
    }

    const currentPath = window.location.pathname;

    return (
        <div className="space-y-6">
            {/* Tab navigation */}
            <div className="flex gap-1 border-b">
                {navItems.map((item) => (
                    <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                            'px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors',
                            currentPath === item.href
                                ? 'border-primary text-primary'
                                : 'border-transparent text-muted-foreground hover:text-foreground',
                        )}
                    >
                        {item.title}
                    </Link>
                ))}
            </div>

            {/* Page content */}
            <div className="max-w-2xl">{children}</div>
        </div>
    );
}

