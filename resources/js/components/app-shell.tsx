import { ConfirmDialogHost } from '@/components/confirm-dialog';
import { FlashToasts } from '@/components/flash-toasts';
import { SidebarProvider } from '@/components/ui/sidebar';
import { SharedData } from '@/types';
import { usePage } from '@inertiajs/react';
import { Toaster } from 'sonner';

interface AppShellProps {
    children: React.ReactNode;
    variant?: 'header' | 'sidebar';
}

export function AppShell({ children, variant = 'header' }: AppShellProps) {
    const isOpen = usePage<SharedData>().props.sidebarOpen;

    if (variant === 'header') {
        return (
            <div className="flex min-h-screen w-full flex-col">
                {children}
                <ConfirmDialogHost />
                <Toaster />
                <FlashToasts />
            </div>
        );
    }

    return (
        <SidebarProvider defaultOpen={isOpen}>
            {children}
            <ConfirmDialogHost />
            <Toaster />
            <FlashToasts />
        </SidebarProvider>
    );
}
