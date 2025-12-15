import { Breadcrumbs } from '@/components/breadcrumbs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { UserMenuContent } from '@/components/user-menu-content';
import { LanguageSwitcher } from '@/components/language';
import AppearanceToggleTab from '@/components/appearance-tabs';
import { useInitials } from '@/hooks/use-initials';
import { usePermissions } from '@/hooks/usePermissions';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { usePage, Link } from '@inertiajs/react';
import { Search, X, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState, useRef } from 'react';

interface AppCombinedHeaderProps {
    breadcrumbs?: BreadcrumbItem[];
}

function AppCombinedHeader({ breadcrumbs = [] }: AppCombinedHeaderProps) {
    const page = usePage<SharedData>();
    const { auth, languages } = page.props;
    const getInitials = useInitials();
    usePermissions(); // Initialize permissions context
    
    const [shouldAnimate, setShouldAnimate] = useState(false);
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [searchValue, setSearchValue] = useState('');
    const searchInputRef = useRef<HTMLInputElement>(null);

    // Check if this is a fresh page load (not Inertia navigation)
    useEffect(() => {
        // Check if this is a fresh page load by looking for navigation type
        const isFreshLoad = !sessionStorage.getItem('inertia-navigated');
        
        if (isFreshLoad) {
            setShouldAnimate(true);
            // Mark that we've navigated so subsequent Inertia navigations won't animate
            sessionStorage.setItem('inertia-navigated', 'true');
        }
    }, []);

    // Reset the flag on page refresh (when the page is reloaded)
    useEffect(() => {
        const handleBeforeUnload = () => {
            sessionStorage.removeItem('inertia-navigated');
        };

        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, []);

    // Focus search input when opened
    useEffect(() => {
        if (isSearchOpen && searchInputRef.current) {
            searchInputRef.current.focus();
        }
    }, [isSearchOpen]);

    // Handle search toggle
    const toggleSearch = () => {
        setIsSearchOpen(!isSearchOpen);
        if (!isSearchOpen) {
            setSearchValue('');
        }
    };

    // Handle search submission
    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (searchValue.trim()) {
            // Handle search logic here
            console.log('Searching for:', searchValue);
            // You can add your search implementation here
        }
    };

    // Handle escape key to close search
    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isSearchOpen) {
                setIsSearchOpen(false);
                setSearchValue('');
            }
        };

        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, [isSearchOpen]);

    // Animation variants for conditional rendering
    const headerVariants = shouldAnimate ? {
        initial: { y: -20, opacity: 0 },
        animate: { y: 0, opacity: 1 },
        transition: { type: 'spring' as const, stiffness: 120, damping: 18 }
    } : {
        initial: { y: 0, opacity: 1 },
        animate: { y: 0, opacity: 1 },
        transition: { duration: 0 }
    };

    const leftSectionVariants = shouldAnimate ? {
        initial: { x: -20, opacity: 0 },
        animate: { x: 0, opacity: 1 },
        transition: { delay: 0.1, type: 'spring' as const, stiffness: 120, damping: 18 }
    } : {
        initial: { x: 0, opacity: 1 },
        animate: { x: 0, opacity: 1 },
        transition: { duration: 0 }
    };

    const rightSectionVariants = shouldAnimate ? {
        initial: { x: 20, opacity: 0 },
        animate: { x: 0, opacity: 1 },
        transition: { delay: 0.1, type: 'spring' as const, stiffness: 120, damping: 18 }
    } : {
        initial: { x: 0, opacity: 1 },
        animate: { x: 0, opacity: 1 },
        transition: { duration: 0 }
    };

    const breadcrumbsVariants = shouldAnimate ? {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        transition: { delay: 0.2, duration: 0.5 }
    } : {
        initial: { opacity: 1 },
        animate: { opacity: 1 },
        transition: { duration: 0 }
    };

    const controlsVariants = shouldAnimate ? {
        initial: { opacity: 0, scale: 0.8 },
        animate: { opacity: 1, scale: 1 },
        transition: { delay: 0.3, type: 'spring' as const, stiffness: 200, damping: 20 }
    } : {
        initial: { opacity: 1, scale: 1 },
        animate: { opacity: 1, scale: 1 },
        transition: { duration: 0 }
    };

    const avatarVariants = shouldAnimate ? {
        initial: { opacity: 0, scale: 0.8 },
        animate: { opacity: 1, scale: 1 },
        transition: { delay: 0.4, type: 'spring' as const, stiffness: 200, damping: 20 }
    } : {
        initial: { opacity: 1, scale: 1 },
        animate: { opacity: 1, scale: 1 },
        transition: { duration: 0 }
    };

    return (
        <div className="flex flex-col">
            <motion.header 
                {...headerVariants}
                className="border-sidebar-border/20 flex h-16 shrink-0 items-center gap-2 border-b px-6 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 md:px-4 bg-gradient-to-r from-white/80 via-white/90 to-white/80 dark:from-neutral-900/80 dark:via-neutral-900/90 dark:to-neutral-900/80 backdrop-blur-xl shadow-sm"
            >
                <motion.div 
                    {...leftSectionVariants}
                    className="flex items-center gap-2"
                >
                    <motion.div
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    >
                        <SidebarTrigger />
                    </motion.div>
                    {/* Breadcrumbs - Hidden on mobile, shown on desktop */}
                    <motion.div
                        {...breadcrumbsVariants}
                        className="hidden md:block bg-white/60 dark:bg-neutral-800/60 rounded-full px-3 py-1 shadow-sm backdrop-blur-sm"
                    >
                        <Breadcrumbs breadcrumbs={breadcrumbs} />
                    </motion.div>
                </motion.div>

                <motion.div 
                    {...rightSectionVariants}
                    className="ml-auto flex items-center space-x-2"
                >
                    <motion.div 
                        {...controlsVariants}
                        className="relative flex items-center space-x-2 bg-white/40 dark:bg-neutral-800/40 rounded-full px-3 py-1 shadow-sm backdrop-blur-sm"
                    >
                        {/* Public Website Link */}
                        <motion.div
                            whileHover={{ scale: 1.1, rotate: 5 }}
                            whileTap={{ scale: 0.9 }}
                            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                            className="bg-white/60 dark:bg-neutral-700/60 rounded-full p-1.5 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer group"
                            title="Go to Website"
                        >
                            <Link href="/" className="block">
                                <Globe className="h-7 w-7 text-blue-600 dark:text-blue-400 group-hover:text-blue-800 dark:group-hover:text-blue-200 transition-colors" />
                            </Link>
                        </motion.div>
                        {/* Theme Switcher */}
                        <motion.div
                            whileHover={{ scale: 1.1, rotate: 5 }}
                            whileTap={{ scale: 0.9 }}
                            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                            className="bg-white/60 dark:bg-neutral-700/60 rounded-full p-1.5 shadow-sm hover:shadow-md transition-all duration-200"
                        >
                            <AppearanceToggleTab variant='icon' className="h-7 w-7 cursor-pointer" />
                        </motion.div>

                        {/* Search Toggle */}
                        <motion.div
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                            className="bg-white/60 dark:bg-neutral-700/60 rounded-full p-1.5 shadow-sm hover:shadow-md transition-all duration-200"
                        >
                            <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-7 w-7 cursor-pointer hover:bg-transparent"
                                onClick={toggleSearch}
                            >
                                {isSearchOpen ? (
                                    <X className="!size-4 opacity-80 group-hover:opacity-100" />
                                ) : (
                                    <Search className="!size-4 opacity-80 group-hover:opacity-100" />
                                )}
                            </Button>
                        </motion.div>
                    </motion.div>

                    <motion.div
                        {...avatarVariants}
                        className="bg-white/40 dark:bg-neutral-800/40 rounded-full p-1 shadow-sm backdrop-blur-sm"
                    >
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <motion.div
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                                >
                                    <Button variant="ghost" className="size-9 rounded-full p-0 hover:bg-white/20 dark:hover:bg-neutral-700/20 transition-all duration-200">
                                        <Avatar className="size-7 overflow-hidden rounded-full ring-2 ring-white/20 dark:ring-neutral-600/20">
                                            <AvatarImage src={auth.user?.avatar} alt={auth.user?.name} />
                                            <AvatarFallback className="rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-white font-semibold text-xs">
                                                {getInitials(auth.user?.name)}
                                            </AvatarFallback>
                                        </Avatar>
                                    </Button>
                                </motion.div>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent className="w-56 rounded-xl shadow-lg border-white/20 dark:border-neutral-700/20 bg-white/90 dark:bg-neutral-900/90 backdrop-blur-xl" align="end">
                                <UserMenuContent user={auth.user} />
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </motion.div>
                </motion.div>

                {/* Search Field Overlay */}
                <AnimatePresence>
                    {isSearchOpen && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                            className="absolute inset-0 flex items-center justify-center bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl z-10"
                        >
                            <form onSubmit={handleSearchSubmit} className="w-full max-w-md px-4">
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        ref={searchInputRef}
                                        type="text"
                                        placeholder="Search..."
                                        value={searchValue}
                                        onChange={(e) => setSearchValue(e.target.value)}
                                        className="pl-10 pr-12 h-12 text-base rounded-full bg-white/80 dark:bg-neutral-800/80 shadow-lg border-white/20 dark:border-neutral-700/20 focus:ring-2 focus:ring-primary/20"
                                    />
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => setIsSearchOpen(false)}
                                        className="absolute right-2 top-1/2 transform -translate-y-1/2 h-8 w-8 rounded-full hover:bg-white/20 dark:hover:bg-neutral-700/20"
                                    >
                                        <X className="h-4 w-4" />
                                    </Button>
                                </div>
                            </form>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.header>

            {/* Mobile Breadcrumbs Row */}
            {breadcrumbs.length > 0 && (
                <motion.div
                    {...breadcrumbsVariants}
                    className="md:hidden border-b border-sidebar-border/20 bg-white/60 dark:bg-neutral-800/60 px-4 py-2 shadow-sm backdrop-blur-sm"
                >
                    <Breadcrumbs breadcrumbs={breadcrumbs} />
                </motion.div>
            )}
        </div>
    );
}

export { AppCombinedHeader };
