import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { SidebarMenu, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { type NavItem } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { Settings, ChevronsUpDown } from 'lucide-react';

interface NavSettingsProps {
    settingsNavItem: NavItem;
}

const pathOf = (href: string) => {
    try {
        return new URL(href, window.location.origin).pathname.replace(/\/$/, '');
    } catch {
        return href;
    }
};

export function NavSettings({ settingsNavItem }: NavSettingsProps) {
    const { state } = useSidebar();
    const isMobile = useIsMobile();
    const currentPath = pathOf(usePage().url);

    // Filter settings items by visibility
    const visibleSettingsItems = settingsNavItem.children?.filter(item => item.isVisible) || [];

    if (!settingsNavItem.isVisible) {
        return null;
    }

    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <DropdownMenu>
                    <DropdownMenuTrigger className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-sidebar-accent-foreground data-[state=open]:bg-sidebar-accent group rounded-full hover:scale-105 transition-transform duration-200 w-full">
                        <div className="flex items-center gap-2">
                            <Settings className="h-4 w-4" />
                            <span>{settingsNavItem.title}</span>
                        </div>
                        <ChevronsUpDown className="ms-auto size-4" />
                    </DropdownMenuTrigger>
                    {/* Solid popover surface: the old translucent gradient let the dark sidebar bleed through the text. */}
                    <DropdownMenuContent
                        className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-xl p-1.5"
                        align="end"
                        side={isMobile ? 'bottom' : state === 'collapsed' ? 'left' : 'top'}
                        sideOffset={8}
                    >
                        {visibleSettingsItems.map((item) => {
                            const active = pathOf(item.href) === currentPath;

                            return (
                                <DropdownMenuItem key={item.href} asChild>
                                    <Link
                                        href={item.href}
                                        aria-current={active ? 'page' : undefined}
                                        className={cn(
                                            'flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm',
                                            active && 'bg-primary/10 font-medium text-primary focus:bg-primary/15 focus:text-primary',
                                        )}
                                    >
                                        {item.icon && <item.icon className={cn('h-4 w-4', active ? 'text-primary' : 'text-muted-foreground')} />}
                                        <span>{item.title}</span>
                                    </Link>
                                </DropdownMenuItem>
                            );
                        })}
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarMenuItem>
        </SidebarMenu>
    );
}
