import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar';
import { useIsMobile } from '@/hooks/use-mobile';
import { type NavItem } from '@/types';
import { Link } from '@inertiajs/react';
import { Settings, ChevronsUpDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface NavSettingsProps {
    settingsNavItem: NavItem;
}

export function NavSettings({ settingsNavItem }: NavSettingsProps) {
    const { state } = useSidebar();
    const isMobile = useIsMobile();

    // Filter settings items by visibility
    const visibleSettingsItems = settingsNavItem.children?.filter(item => item.isVisible) || [];

    if (!settingsNavItem.isVisible) {
        return null;
    }

    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <SidebarMenuButton size="lg" className="text-sidebar-accent-foreground data-[state=open]:bg-sidebar-accent group rounded-full hover:scale-105 transition-transform duration-200">
                            <div className="flex items-center gap-2">
                                <Settings className="h-4 w-4" />
                                <span>{settingsNavItem.title}</span>
                            </div>
                            <ChevronsUpDown className="ml-auto size-4" />
                        </SidebarMenuButton>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                        className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-2xl shadow-xl bg-gradient-to-br from-white/90 via-primary/10 to-gray-100/60 dark:from-neutral-900/90 dark:via-primary/10 dark:to-neutral-900/60 backdrop-blur-xl border-none p-2 animate-fade-in-up"
                        align="end"
                        side={isMobile ? 'bottom' : state === 'collapsed' ? 'left' : 'bottom'}
                        asChild
                    >
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 10 }}
                            transition={{ duration: 0.3 }}
                        >
                            {visibleSettingsItems.map((item, index) => (
                                <Link
                                    key={index}
                                    href={item.href}
                                    className="flex items-center gap-2 rounded-xl px-2 py-2 text-sm hover:bg-primary/10 hover:text-primary transition-colors cursor-pointer"
                                >
                                    {item.icon && <item.icon className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />}
                                    <span>{item.title}</span>
                                </Link>
                            ))}
                        </motion.div>
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarMenuItem>
        </SidebarMenu>
    );
}
