import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { NavSettings } from '@/components/nav-settings';
import { useTranslation } from '@/contexts/LanguageContext';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { type NavItem } from '@/types';
import { usePermissions } from '@/hooks/usePermissions';
import { Link, usePage } from '@inertiajs/react';
import React from 'react';
import {
  LayoutGrid,
  Palette,
  Menu as MenuIcon,
  FileText,
  Newspaper,
  Tag as TagIcon,
  List,
  Image,
  Users,
  Shield,
  Settings,
  UserCheck,
  Type,
  Languages,
  Globe,
  Database,
  FolderOpen,
  Layout,
  Layers3,
  MessageCircle
} from 'lucide-react';
import AppLogo from './app-logo';
import ContentTypeService, { refreshContentTypeNavigation } from '@/services/contentTypeService';
import { motion } from 'framer-motion';
import { allLucideIconMap } from '@/lib/allLucideIcons';

export function AppSidebar() {
    const { hasPermission, canAccess } = usePermissions();
    const { t } = useTranslation();
    const page = usePage();
    const [dynamicContentTypes, setContentManagerTypes] = React.useState<Array<{
        id: number;
        name: string;
        api_id: string;
        singular_name: string;
        plural_name: string;
        kind: string;
        icon?: string;
        order: number;
        show_in_content_manager: boolean;
        is_api_enabled: boolean;
        supports_categories: boolean;
        supports_tags: boolean;
    }>>([]);
    const [isLoading, setIsLoading] = React.useState(false);

    // Function to get the appropriate icon for a content type
    const getContentTypeIcon = React.useCallback((contentType: { icon?: string; kind: string }) => {
        if (contentType.icon && allLucideIconMap[contentType.icon]) {
            return allLucideIconMap[contentType.icon];
        }
        
        // Fallback based on content type kind
        if (contentType.kind === 'single') {
            return FileText; // Single content type
        }
        
        // Default fallback for collection types
        return FolderOpen;
    }, []);

    // Load dynamic content types only once when component mounts
    React.useEffect(() => {
        const loadContentTypes = async () => {
            setIsLoading(true);
            try {
                await ContentTypeService.loadContentTypes();
                const contentTypes = ContentTypeService.getContentTypes();
                console.log('Content types loaded:', contentTypes.length, 'types'); // Simple debug
                setContentManagerTypes(contentTypes);
            } catch (error) {
                console.error('Failed to load content types:', error);
            } finally {
                setIsLoading(false);
            }
        };

        loadContentTypes();

        const handleRefresh = () => {
            loadContentTypes();
        };
        
        // Listen for content type navigation refresh events
        window.addEventListener('contentTypeNavigationRefresh', handleRefresh);
        
        // Listen for content type status changes
        window.addEventListener('contentTypeStatusChanged', handleRefresh);
        
        return () => {
            window.removeEventListener('contentTypeNavigationRefresh', handleRefresh);
            window.removeEventListener('contentTypeStatusChanged', handleRefresh);
        };
    }, []);

    // Helper to recursively filter menu items by visibility
    function filterNavItems(items: NavItem[]): NavItem[] {
        return items
            .map(item => {
                if (item.children) {
                    const filteredChildren = filterNavItems(item.children);
                    return {
                        ...item,
                        children: filteredChildren,
                        isVisible: item.isVisible || filteredChildren.length > 0,
                    };
                }
                return item;
            })
            .filter(item => item.isVisible);
    }

    const mainNavItems: NavItem[] = filterNavItems([
        // Dashboard - requires access-admin
        {
            title: t('navigation.dashboard', 'Dashboard'),
            href: route('admin.dashboard'),
            icon: LayoutGrid,
            isVisible: hasPermission('access-admin'),
        },

        // Content-Type Builder
        {
            title: 'Content-Type Builder',
            href: route('admin.content-types.index'),
            icon: Layout,
            isVisible: hasPermission('access-admin'),
        },

        // Content Manager (single item, no dynamic children)
        {
            title: 'Content Manager',
            href: route('admin.content-manager.index'),
            icon: Database,
            isVisible: hasPermission('access-admin'),
        },

        // Media Library - requires view-media
        {
            title: t('navigation.media', 'Media Library'),
            href: route('admin.media.index'),
            icon: Image,
            isVisible: hasPermission('view-media'),
        },

        // Chat Management
        {
            title: 'Chat',
            href: route('admin.chat.index'),
            icon: MessageCircle,
            isVisible: hasPermission('access-admin'),
            badge: (usePage().props as any).unreadChatCount || 0,
        },

        // Legacy Content (keeping existing structure)
        // {
        //     title: t('navigation.pages', 'Pages'),
        //     href: route('admin.pages.index'),
        //     icon: FileText,
        //     isVisible: hasPermission('view-pages'),
        // },
        // {
        //     title: t('navigation.posts', 'Posts'),
        //     href: '#',
        //     icon: Newspaper,
        //     isVisible: hasPermission('view-posts'),
        //     children: [
        //         {
        //             title: t('navigation.posts', 'All Posts'),
        //             href: route('admin.posts.index'),
        //             icon: Newspaper,
        //             isVisible: hasPermission('view-posts'),
        //         },
        //         {
        //             title: t('navigation.categories', 'Categories'),
        //             href: route('admin.categories.index'),
        //             icon: List,
        //             isVisible: hasPermission('view-categories'),
        //         },
        //         {
        //             title: t('navigation.tags', 'Tags'),
        //             href: route('admin.tags.index'),
        //             icon: TagIcon,
        //             isVisible: hasPermission('view-tags'),
        //         },
        //     ],
        // },

        // Administration Section
        {
            title: 'Administration',
            href: '#',
            icon: Shield,
            isVisible: canAccess(['manage-users', 'view-users', 'manage-roles', 'view-roles']),
            children: [
                {
                    title: 'CMS Roles',
                    href: route('admin.cms-roles.index'),
                    icon: Shield,
                    isVisible: canAccess(['manage-roles', 'view-roles']),
                },
                {
                    title: t('navigation.users_list', 'Users'),
                    href: route('admin.users.index'),
                    icon: Users,
                    isVisible: canAccess(['manage-users', 'view-users']),
                },
                // {
                //     title: t('navigation.roles', 'Roles'),
                //     href: route('admin.roles.index'),
                //     icon: Shield,
                //     isVisible: canAccess(['manage-roles', 'view-roles']),
                // },
                {
                    title: t('navigation.permissions', 'Permissions'),
                    href: route('admin.permissions.index'),
                    icon: UserCheck,
                    isVisible: hasPermission('access-admin'),
                },
            ],
        },

        // Languages & Translations
        {
            title: t('navigation.languages', 'Languages'),
            href: '#',
            icon: Languages,
            isVisible: canAccess(['manage-languages', 'view-languages', 'manage-translations', 'view-translations']),
            children: [
                {
                    title: t('navigation.languages', 'Languages'),
                    href: route('admin.languages.index'),
                    icon: Languages,
                    isVisible: canAccess(['manage-languages', 'view-languages']),
                },
                {
                    title: t('navigation.language_files', 'Language Files'),
                    href: route('admin.language-files.index'),
                    icon: Globe,
                    isVisible: canAccess(['manage-languages', 'view-languages']),
                },
                {
                    title: t('navigation.translations', 'Translations'),
                    href: route('admin.translations.index'),
                    icon: Globe,
                    isVisible: canAccess(['manage-translations', 'view-translations']),
                },
            ],
        },

        // Appearance
        {
            title: t('navigation.appearance', 'Appearance'),
            href: '#',
            icon: Palette,
            isVisible: hasPermission('edit-settings'),
            children: [
                {
                    title: t('navigation.themes', 'Themes'),
                    href: '/admin/appearance/themes',
                    icon: Palette,
                    isVisible: hasPermission('edit-settings'),
                },
                {
                    title: t('navigation.menus', 'Menus'),
                    href: '/admin/appearance/menus',
                    icon: MenuIcon,
                    isVisible: hasPermission('edit-settings'),
                },
                {
                    title: t('navigation.fonts', 'Fonts'),
                    href: route('admin.fonts.index'),
                    icon: Type,
                    isVisible: hasPermission('view-fonts'),
                },
                {
                    title: 'Templates',
                    href: route('admin.appearance.templates.index'),
                    icon: Layout,
                    isVisible: hasPermission('edit-settings'),
                },
            ],
        },
    ]);

    // Settings nav item for the footer
    const settingsNavItem: NavItem = {
        title: t('navigation.settings', 'Settings'),
        href: route('admin.settings.index'),
        icon: Settings,
        isVisible: hasPermission('view-settings'),
        children: [
            {
                title: t('navigation.general', 'General'),
                href: route('admin.settings.index'),
                icon: Settings,
                isVisible: hasPermission('view-settings'),
            },
            {
                title: 'Media Settings',
                href: route('admin.media-settings.index'),
                icon: Image,
                isVisible: hasPermission('view-settings'),
            },
            {
                title: 'URL Structure',
                href: route('admin.settings.url-structure'),
                icon: Globe,
                isVisible: hasPermission('view-settings'),
            },
            {
                title: t('navigation.backup', 'Backup'),
                href: route('admin.backup.index'),
                icon: FileText,
                isVisible: hasPermission('view-settings'),
            },
            {
                title: t('navigation.login_history', 'Login History'),
                href: route('admin.settings.login-history'),
                icon: UserCheck,
                isVisible: hasPermission('view-settings'),
            },
            {
                title: t('navigation.personalisation', 'Personalisation'),
                href: route('admin.settings.personalisation'),
                icon: Palette,
                isVisible: hasPermission('view-settings'),
            },
            {
                title: t('navigation.audit_logs', 'Audit Logs'),
                href: route('admin.settings.audit-logs'),
                icon: FileText,
                isVisible: hasPermission('view-settings'),
            },
            {
                title: t('navigation.security', 'Security Settings'),
                href: route('admin.settings.security'),
                icon: Shield,
                isVisible: hasPermission('view-settings'),
            },
        ],
    };

    return (
        <Sidebar
            collapsible="icon"
            variant="inset"
            className="group-data-[collapsible=icon]:w-[var(--sidebar-width-icon)] group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center"
        >
            <SidebarHeader className="pt-0 pb-2">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href="/dashboard" prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent className="pt-2 pb-4 group-data-[collapsible=icon]:w-12">
                <NavMain items={mainNavItems} />
            </SidebarContent>

            <SidebarFooter className="pb-6">
                <NavSettings settingsNavItem={settingsNavItem} />
                {/* <NavUser /> */}
            </SidebarFooter>
        </Sidebar>
    );
}
