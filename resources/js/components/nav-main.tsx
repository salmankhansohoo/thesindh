import { SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { type NavItem } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { useState, useEffect, useRef } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSidebar } from '@/components/ui/sidebar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
    DropdownMenuSub,
    DropdownMenuSubContent,
    DropdownMenuSubTrigger,
    DropdownMenuPortal
} from "@/components/ui/dropdown-menu";
import { cn } from '@/lib/utils'; // Ensure cn is imported

// Helper to normalize URL paths
function normalizePath(path: string | undefined): string {
    if (!path || path === '#') return path || '#'; // Return '#' or undefined as is

    let processedPath = path;

    // If it's a full URL (starts with http/https), extract the path, search, and hash
    try {
        if (processedPath.startsWith('http://') || processedPath.startsWith('https://')) {
            const url = new URL(processedPath);
            processedPath = url.pathname + url.search + url.hash;
        }
    } catch {
        // Not a valid full URL, or already a path.
        // console.warn("normalizePath could not parse URL:", path);
    }

    // Remove trailing slash if not root
    if (processedPath.endsWith('/') && processedPath.length > 1) {
        processedPath = processedPath.substring(0, processedPath.length - 1);
    }
    return processedPath;
}

// Helper to check if any descendant matches currentUrl (normalized)
function hasActiveChild(item: NavItem, normalizedCurrentUrlToMatch: string): boolean {
    if (!item.children) return false;
    return item.children.some(
        (child) => {
            const rawChildHref = child.href;
            const normalizedChildHref = normalizePath(rawChildHref);

            if (!normalizedChildHref || normalizedChildHref === '#') {
                // A child with href='#' and no further children cannot make a parent active.
                return child.children && child.children.length > 0 && hasActiveChild(child, normalizedCurrentUrlToMatch);
            }

            // Check for prefix match.
            // Special case for root: if child href is '/', it should only match if current URL is also exactly '/'
            let isDirectOrPrefixMatch = false;
            if (normalizedChildHref === '/') {
                isDirectOrPrefixMatch = normalizedCurrentUrlToMatch === '/';
            } else {
                isDirectOrPrefixMatch = normalizedCurrentUrlToMatch.startsWith(normalizedChildHref);
            }

            return isDirectOrPrefixMatch || (child.children && child.children.length > 0 && hasActiveChild(child, normalizedCurrentUrlToMatch));
        }
    );
}

// New helper function to determine the initial open accordion path based on URL
function calculateInitialAccordionPath(
    items: NavItem[],
    normalizedTargetUrl: string,
    pathPrefix: string = ''
): string | null {
    for (const item of items) {
        const currentItemPath = pathPrefix ? `${pathPrefix}/${item.title}` : item.title;

        if (item.children && item.children.length > 0) {
            // This item is an accordion.
            // First, check if any of its children (or their sub-accordions) should be open.
            const deeperPath = calculateInitialAccordionPath(item.children, normalizedTargetUrl, currentItemPath);
            if (deeperPath) {
                return deeperPath; // A deeper accordion in the hierarchy is the one to open.
            }

            // If no deeper accordion, check if this accordion itself should be open.
            // (Either its own link is active, or one of its non-accordion children is active).
            if (normalizePath(item.href) === normalizedTargetUrl || hasActiveChild(item, normalizedTargetUrl)) {
                return currentItemPath;
            }
        } else {
            // This is a leaf item. If it's active, its parent (pathPrefix) would be identified
            // by the `hasActiveChild` check in the parent's iteration.
        }
    }
    return null; // No accordion path found in this branch.
}

// New recursive helper component for dropdown items/submenus
function RenderDropdownRecursiveItem({ navItem, currentUrl, normalizedCurrentUrl }: { navItem: NavItem, currentUrl: string, normalizedCurrentUrl: string }) {
    // Filter children to only show visible items
    const visibleChildren = navItem.children?.filter(child => child.isVisible !== false) || [];
    const hasSubChildren = visibleChildren.length > 0;
    const normalizedNavItemHref = normalizePath(navItem.href);

    const isNavItemLinkActive = normalizedNavItemHref === normalizedCurrentUrl && normalizedNavItemHref !== '#';
    const isNavItemParentActive = hasSubChildren ? hasActiveChild(navItem, normalizedCurrentUrl) : false;
    const isActive = isNavItemLinkActive || isNavItemParentActive;

    if (hasSubChildren) {
        return (
            <DropdownMenuSub key={navItem.title}>
                <DropdownMenuSubTrigger
                    data-active={isActive || undefined}
                    className={cn(isActive && "bg-accent text-accent-foreground focus:bg-accent focus:text-accent-foreground")}
                >
                    {navItem.icon && <navItem.icon strokeWidth={1} size={14} className="mr-2 h-4 w-4" />}
                    <span className="font-normal">{navItem.title}</span>
                </DropdownMenuSubTrigger>
                <DropdownMenuPortal>
                    <DropdownMenuSubContent className="w-52">
                        {visibleChildren.map((subChild: NavItem) => (
                            <RenderDropdownRecursiveItem
                                key={subChild.title}
                                navItem={subChild}
                                currentUrl={currentUrl}
                                normalizedCurrentUrl={normalizedCurrentUrl}
                            />
                        ))}
                    </DropdownMenuSubContent>
                </DropdownMenuPortal>
            </DropdownMenuSub>
        );
    } else {
        return (
            <DropdownMenuItem
                key={navItem.title}
                asChild
                data-active={isActive || undefined}
                className={cn(isActive && "bg-accent text-accent-foreground focus:bg-accent focus:text-accent-foreground")}
            >
                <Link href={navItem.href} prefetch={navItem.href !== '#'} className="flex items-center w-full">
                    {navItem.icon && <navItem.icon strokeWidth={1} size={14} className="mr-2 h-4 w-4" />}
                    <span className="font-normal">{navItem.title}</span>
                </Link>
            </DropdownMenuItem>
        );
    }
}

// Recursive menu item renderer
function RenderNavItem({
    item,
    currentUrl,
    openAccordionPath, // New: path of the currently open accordion item
    setOpenAccordionPath, // New: function to set the open accordion item
    pathPrefix = '' // New: path of the parent item
}: {
    item: NavItem,
    currentUrl: string,
    openAccordionPath: string | null,
    setOpenAccordionPath: (path: string | null) => void,
    pathPrefix?: string
}) {
    const normalizedCurrentUrl = normalizePath(currentUrl);
    const normalizedItemHref = normalizePath(item.href);
    const currentItemPath = pathPrefix ? `${pathPrefix}/${item.title}` : item.title;

    const { state: sidebarState, isMobile } = useSidebar();
    const isEffectivelyCollapsed = sidebarState === 'collapsed' && !isMobile;

    const isLinkActive = (
      normalizedItemHref === normalizedCurrentUrl && normalizedItemHref !== '#'
    ) || (
      normalizedItemHref && normalizedCurrentUrl.startsWith(normalizedItemHref) && normalizedItemHref !== '/' && normalizedItemHref !== '#'
    );
    // Filter children to only include visible items for permission-based navigation
    const visibleChildren = item.children?.filter(child => child.isVisible !== false) || [];
    const hasChildren = visibleChildren.length > 0;
    const isChildActiveState = hasChildren ? hasActiveChild(item, normalizedCurrentUrl) : false;

    const combinedIsActive = isLinkActive || isChildActiveState; // Used for main button active state

    // For hover-controlled dropdown when sidebar is collapsed (state remains local)
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Determine if this item's accordion should be open (for expanded sidebar)
    const isAccordionEffectivelyOpen = hasChildren && !isEffectivelyCollapsed && openAccordionPath === currentItemPath;

    const handleMouseEnterTriggerOrContent = () => {
        if (hoverTimeoutRef.current) {
            clearTimeout(hoverTimeoutRef.current);
            hoverTimeoutRef.current = null;
        }
        setIsDropdownOpen(true);
    };

    const handleMouseLeaveTriggerOrContent = () => {
        if (hoverTimeoutRef.current) {
            clearTimeout(hoverTimeoutRef.current);
        }
        hoverTimeoutRef.current = setTimeout(() => {
            setIsDropdownOpen(false);
        }, 100); // Adjust delay as needed (e.g., 100-300ms)
    };

    // Cleanup timer on component unmount
    useEffect(() => {
        return () => {
            if (hoverTimeoutRef.current) {
                clearTimeout(hoverTimeoutRef.current);
            }
        };
    }, []);

    const handleMainButtonClick = (e: React.MouseEvent) => {
        if (hasChildren && !isEffectivelyCollapsed) {
            e.preventDefault();
            // Toggle accordion: if it's this one, close it (null). Otherwise, open this one.
            setOpenAccordionPath(isAccordionEffectivelyOpen ? null : currentItemPath);
        }
        // If effectively collapsed, or no children, Link's default behavior handles navigation.
    };

    // Update menuVariants for smoother accordion animation and fix linter error
    const menuVariants = {
        open: {
            opacity: 1,
            height: 'auto',
            transition: {
                duration: 0.35,
            },
        },
        closed: {
            opacity: 0,
            height: 0,
            transition: {
                duration: 0.25,
            },
        },
    };

    if (isEffectivelyCollapsed && hasChildren) {
        // Sidebar is COLLAPSED and item HAS CHILDREN: Render as DropdownMenu
        return (
            <DropdownMenu open={isDropdownOpen} onOpenChange={setIsDropdownOpen}>
                <SidebarMenuItem key={item.title}>
                    <DropdownMenuTrigger
                        className={cn(
                            'flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium rounded-full transition-all duration-200 cursor-pointer flex justify-center items-center w-full',
                            combinedIsActive &&
                                'bg-white/20 dark:bg-neutral-800/20 text-primary dark:text-primary-foreground shadow-md hover:shadow-lg',
                            'hover:bg-white/10 dark:hover:bg-neutral-800/10 hover:scale-[1.03]'
                        )}
                        onMouseEnter={handleMouseEnterTriggerOrContent}
                        onMouseLeave={handleMouseLeaveTriggerOrContent}
                    >
                        <Link
                            href={item.href}
                            prefetch={item.href !== '#'}
                            tabIndex={0}
                            onClick={(e) => {
                                if (item.href === '#') {
                                    e.preventDefault();
                                }
                            }}
                            className="flex items-center justify-center w-full h-full"
                        >
                            <span className="flex items-center justify-center w-full relative">
                                {item.icon && (
                                    <item.icon
                                        strokeWidth={1}
                                        size={18}
                                        className="opacity-100 visible transition-all duration-200 !w-[18px] !h-[18px] !min-w-[18px] !min-h-[18px] !max-w-[18px] !max-h-[18px]"
                                    />
                                )}
                                {item.badge !== undefined && item.badge > 0 && (
                                    <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-[9px] font-semibold px-1 py-0.5 rounded-full min-w-[16px] text-center leading-none">
                                        {item.badge > 99 ? '99+' : item.badge}
                                    </span>
                                )}
                            </span>
                        </Link>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                        side="right"
                        align="start"
                        sideOffset={5}
                        className="w-56"
                        onMouseEnter={handleMouseEnterTriggerOrContent}
                        onMouseLeave={handleMouseLeaveTriggerOrContent}
                    >
                        {item.title && <DropdownMenuLabel>{item.title}</DropdownMenuLabel>}
                        {item.title && <DropdownMenuSeparator />}
                        {item.children?.filter(child => child.isVisible !== false).map((child: NavItem) => (
                            <RenderDropdownRecursiveItem
                                key={child.title}
                                navItem={child}
                                currentUrl={currentUrl}
                                normalizedCurrentUrl={normalizedCurrentUrl}
                            />
                        ))}
                    </DropdownMenuContent>
                </SidebarMenuItem>
            </DropdownMenu>
        );
    }

    // Sidebar is EXPANDED, or item has NO CHILDREN, or on MOBILE: Render as before, but with new accordion logic
    return (
        <SidebarMenuItem key={item.title}>
            <SidebarMenuButton
                asChild
                isActive={isLinkActive || (hasChildren && isChildActiveState)}
                className={cn(
                    'rounded-full transition-all duration-200 cursor-pointer',
                    (isLinkActive || (hasChildren && isChildActiveState)) &&
                        'bg-white/20 dark:bg-neutral-800/20 text-primary dark:text-primary shadow-md hover:shadow-lg',
                    'hover:bg-white/10 dark:hover:bg-neutral-800/10 hover:scale-[1.03]'
                )}
                tooltip={{ children: item.title }}
                onClick={handleMainButtonClick}
            >
                <Link href={item.href} prefetch={item.href !== '#'} tabIndex={0} className="flex items-center justify-between w-full">
                    <span className="flex items-center gap-2">
                        {item.icon && (
                            <item.icon 
                                strokeWidth={1} 
                                size={18} 
                                className="opacity-100 visible transition-transform duration-200 group-hover:scale-110 !w-[18px] !h-[18px] !min-w-[18px] !min-h-[18px] !max-w-[18px] !max-h-[18px]" 
                            />
                        )}
                        <span className={cn("ml-2 text-xs", pathPrefix ? "font-normal" : "font-normal")}>{item.title}</span>
                        {item.badge !== undefined && item.badge > 0 && (
                            <span className="ml-auto bg-destructive text-destructive-foreground text-[10px] font-semibold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                                {item.badge > 99 ? '99+' : item.badge}
                            </span>
                        )}
                    </span>
                    {hasChildren && !isEffectivelyCollapsed && (
                        <span>
                            {isAccordionEffectivelyOpen ? <ChevronDown size={16} strokeWidth={1} /> : <ChevronRight size={16} strokeWidth={1} />}
                        </span>
                    )}
                </Link>
            </SidebarMenuButton>
            {hasChildren && !isEffectivelyCollapsed && (
                <AnimatePresence initial={false}>
                    {isAccordionEffectivelyOpen && (
                        <motion.div
                            key="content"
                            initial="closed"
                            animate="open"
                            exit="closed"
                            variants={menuVariants}
                            style={{ overflow: 'hidden' }}
                            className="ml-4 pt-1"
                        >
                            <SidebarMenu>
                                {item.children?.filter(child => child.isVisible !== false).map((child: NavItem) => (
                                    <RenderNavItem
                                        key={child.title}
                                        item={child}
                                        currentUrl={currentUrl}
                                        openAccordionPath={openAccordionPath}
                                        setOpenAccordionPath={setOpenAccordionPath}
                                        pathPrefix={currentItemPath}
                                    />
                                ))}
                            </SidebarMenu>
                        </motion.div>
                    )}
                </AnimatePresence>
            )}
        </SidebarMenuItem>
    );
}

export function NavMain({ items = [] }: { items: NavItem[] }) {
    const page = usePage();
    const [openAccordionPath, setOpenAccordionPath] = useState<string | null>(() =>
        calculateInitialAccordionPath(items, normalizePath(page.url))
    );

    useEffect(() => {
        setOpenAccordionPath(calculateInitialAccordionPath(items, normalizePath(page.url)));
    }, [page.url, items]);

    return (
        <SidebarGroup className="px-2 py-0">
            <SidebarGroupLabel className="text-sidebar-foreground/65 tracking-[0.14em] uppercase">Platform</SidebarGroupLabel>
            <SidebarMenu>
                {items.filter(item => item.isVisible !== false).map((item) => (
                    <RenderNavItem
                        key={item.title}
                        item={item}
                        currentUrl={page.url}
                        openAccordionPath={openAccordionPath}
                        setOpenAccordionPath={setOpenAccordionPath}
                        // pathPrefix is not needed for top-level items, defaults to ''
                    />
                ))}
            </SidebarMenu>
        </SidebarGroup>
    );
}
