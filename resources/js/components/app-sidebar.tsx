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
  MessageCircle,
  MessagesSquare,
  SquarePen,
} from 'lucide-react';
import AppLogo from './app-logo';
import ContentTypeService, { refreshContentTypeNavigation } from '@/services/contentTypeService';
import { motion } from 'framer-motion';

export function AppSidebar() {
    const { hasPermission, canAccess, isSuperAdmin } = usePermissions();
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

    // Load dynamic content types only once when component mounts
    React.useEffect(() => {
        const loadContentTypes = async () => {
            setIsLoading(true);
            try {
                await ContentTypeService.loadContentTypes();
                const contentTypes = ContentTypeService.getContentTypes();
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

    // Each content type gets its own entry ("Articles", "History") instead of one technical "Content Manager" screen.
    const contentNavItems: NavItem[] = dynamicContentTypes
        .filter((type) => type.show_in_content_manager !== false)
        .map((type) => ({
            title: type.plural_name || type.name,
            href:
                type.kind === 'single'
                    ? route('admin.content-manager.single.index', type.api_id)
                    : route('admin.content-manager.collection.index', type.api_id),
            icon: Newspaper,
            isVisible: hasPermission('access-content-manager'),
        }));

    // "New article" opens the editor of the blog collection directly.
    const articleType = dynamicContentTypes.find((type) => type.kind !== 'single' && ['posts', 'post', 'blogs', 'blog'].includes(type.api_id));

    const mainNavItems: NavItem[] = filterNavItems([
        {
            title: t('admin.navigation.new_article', 'New article'),
            href: articleType ? route('admin.content-manager.collection.create', articleType.api_id) : '#',
            icon: SquarePen,
            isVisible: !!articleType && hasPermission('create-posts'),
        },

        // Dashboard - requires access-admin
        {
            title: t('admin.navigation.dashboard', 'Dashboard'),
            href: route('admin.dashboard'),
            icon: LayoutGrid,
            isVisible: hasPermission('access-admin'),
        },

        // Content, one entry per type
        {
            title: t('admin.navigation.content', 'Content'),
            href: route('admin.content-manager.index'),
            icon: Database,
            isVisible: hasPermission('access-content-manager'),
            ...(contentNavItems.length > 0 ? { children: contentNavItems } : {}),
        },

        // Defining content types and their fields is an admin task
        {
            title: t('admin.navigation.content_types', 'Content types'),
            href: route('admin.content-types.index'),
            icon: Layout,
            isVisible: hasPermission('manage-content-types'),
        },

        // Media Library - requires view-media
        {
            title: t('admin.navigation.media', 'Media Library'),
            href: route('admin.media.index'),
            icon: Image,
            isVisible: hasPermission('view-media'),
        },

        // Chat Management
        {
            title: t('admin.navigation.chat', 'Chat'),
            href: route('admin.chat.index'),
            icon: MessageCircle,
            isVisible: hasPermission('manage-settings'),
            badge: (usePage().props as any).unreadChatCount || 0,
        },

        // Comment Moderation
        {
            title: t('admin.navigation.comments', 'Comments'),
            href: route('admin.comments.index'),
            icon: MessagesSquare,
            isVisible: canAccess(['publish-posts', 'publish-pages']),
            badge: (usePage().props as any).pendingCommentsCount || 0,
        },

        // Legacy Content (keeping existing structure)
        // {
        //     title: t('admin.navigation.pages', 'Pages'),
        //     href: route('admin.pages.index'),
        //     icon: FileText,
        //     isVisible: hasPermission('view-pages'),
        // },
        // {
        //     title: t('admin.navigation.posts', 'Posts'),
        //     href: '#',
        //     icon: Newspaper,
        //     isVisible: hasPermission('view-posts'),
        //     children: [
        //         {
        //             title: t('admin.navigation.posts', 'All Posts'),
        //             href: route('admin.posts.index'),
        //             icon: Newspaper,
        //             isVisible: hasPermission('view-posts'),
        //         },
        //         {
        //             title: t('admin.navigation.categories', 'Categories'),
        //             href: route('admin.categories.index'),
        //             icon: List,
        //             isVisible: hasPermission('view-categories'),
        //         },
        //         {
        //             title: t('admin.navigation.tags', 'Tags'),
        //             href: route('admin.tags.index'),
        //             icon: TagIcon,
        //             isVisible: hasPermission('view-tags'),
        //         },
        //     ],
        // },

        // Administration Section
        {
            title: t('admin.navigation.administration', 'People and access'),
            href: '#',
            icon: Shield,
            isVisible: canAccess(['manage-users', 'view-users', 'manage-roles', 'view-roles', 'view-permissions', 'manage-permissions']),
            children: [
                {
                    title: t('admin.navigation.roles', 'Roles'),
                    href: route('admin.cms-roles.index'),
                    icon: Shield,
                    isVisible: canAccess(['manage-roles', 'view-roles']),
                },
                {
                    title: t('admin.navigation.users_list', 'Users'),
                    href: route('admin.users.index'),
                    icon: Users,
                    isVisible: canAccess(['manage-users', 'view-users']),
                },
                {
                    title: t('admin.navigation.permissions', 'Permissions'),
                    href: route('admin.permissions.index'),
                    icon: UserCheck,
                    isVisible: canAccess(['view-permissions', 'manage-permissions']),
                },
            ],
        },

        // Languages & Translations
        {
            title: t('admin.navigation.languages', 'Languages'),
            href: '#',
            icon: Languages,
            isVisible: canAccess(['manage-languages', 'view-languages', 'manage-translations', 'view-translations']),
            children: [
                {
                    title: t('admin.navigation.languages', 'Languages'),
                    href: route('admin.languages.index'),
                    icon: Languages,
                    isVisible: canAccess(['manage-languages', 'view-languages']),
                },
                {
                    title: t('admin.navigation.language_files', 'Language Files'),
                    href: route('admin.language-files.index'),
                    icon: Globe,
                    isVisible: hasPermission('manage-languages'),
                },
                {
                    title: t('admin.navigation.translations', 'Translations'),
                    href: route('admin.translations.index'),
                    icon: Globe,
                    isVisible: canAccess(['manage-translations', 'view-translations']),
                },
            ],
        },

        // Appearance
        {
            title: t('admin.navigation.appearance', 'Appearance'),
            href: '#',
            icon: Palette,
            isVisible: hasPermission('manage-appearance'),
            children: [
                {
                    title: t('admin.navigation.themes', 'Themes'),
                    href: '/admin/appearance/themes',
                    icon: Palette,
                    isVisible: hasPermission('manage-appearance'),
                },
                {
                    title: t('admin.navigation.menus', 'Menus'),
                    href: '/admin/appearance/menus',
                    icon: MenuIcon,
                    isVisible: hasPermission('manage-appearance'),
                },
                {
                    title: t('admin.navigation.fonts', 'Fonts'),
                    href: route('admin.fonts.index'),
                    icon: Type,
                    isVisible: hasPermission('manage-appearance'),
                },
                {
                    title: t('admin.navigation.templates', 'Templates'),
                    href: route('admin.appearance.templates.index'),
                    icon: Layout,
                    isVisible: hasPermission('manage-appearance'),
                },
            ],
        },
    ]);

    // Settings nav item for the footer
    const settingsNavItem: NavItem = {
        title: t('admin.navigation.settings', 'Settings'),
        href: route('admin.settings.index'),
        icon: Settings,
        isVisible: hasPermission('view-settings'),
        children: [
            {
                title: t('admin.navigation.general', 'General'),
                href: route('admin.settings.index'),
                icon: Settings,
                isVisible: hasPermission('view-settings'),
            },
            {
                title: t('admin.navigation.media_settings', 'Media'),
                href: route('admin.media-settings.index'),
                icon: Image,
                isVisible: hasPermission('view-settings'),
            },
            {
                title: t('admin.navigation.url_structure', 'Web addresses'),
                href: route('admin.settings.url-structure'),
                icon: Globe,
                isVisible: hasPermission('view-settings'),
            },
            {
                title: t('admin.navigation.backup', 'Backup'),
                href: route('admin.backup.index'),
                icon: FileText,
                isVisible: hasPermission('view-settings'),
            },
            {
                title: t('admin.navigation.login_history', 'Login History'),
                href: route('admin.settings.login-history'),
                icon: UserCheck,
                isVisible: hasPermission('view-settings'),
            },
            {
                title: t('admin.navigation.personalisation', 'Personalisation'),
                href: route('admin.settings.personalisation'),
                icon: Palette,
                isVisible: hasPermission('view-settings'),
            },
            {
                title: t('admin.navigation.audit_logs', 'Audit Logs'),
                href: route('admin.settings.audit-logs'),
                icon: FileText,
                isVisible: hasPermission('view-settings'),
            },
            {
                title: t('admin.navigation.database_updates', 'Database Updates'),
                href: route('admin.system.updates'),
                icon: Database,
                isVisible: isSuperAdmin,
            },
            {
                title: t('admin.navigation.security', 'Security Settings'),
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
                            <Link href={route('admin.dashboard')} prefetch>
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
