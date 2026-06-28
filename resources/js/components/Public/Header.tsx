import { Link, usePage, router } from '@inertiajs/react';
import { useState, useEffect } from 'react';
import { Menu, X, LogOut, LayoutDashboard, UserCircle, Edit3, Home, ScrollText, Palette, Map, Newspaper } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import LanguageSwitcher from '@/components/Frontend/LanguageSwitcher';
import { Typography } from '@/components/Frontend/Typography';
import { getTranslation } from '@/utils/translation';
import { isPublicNavItemActive } from '@/utils/public-nav';
import { cn } from '@/lib/utils';
import type { SharedData } from '@/types';

interface HeaderProps {
    translations?: any;
}

export default function Header({ translations }: HeaderProps) {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const page = usePage<SharedData>();
    const { languages, currentLanguage, auth } = page.props;
    const currentUrl = page.url;

    // Check if current language is RTL
    const isRtl = currentLanguage?.is_rtl || false;

    // Handle scroll effect
    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 20);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const navigation = [
        { name: getTranslation(translations?.frontend, 'nav.home', 'Home'), href: route('home'), icon: Home },
        { name: getTranslation(translations?.frontend, 'nav.history', 'History'), href: route('public.history'), icon: ScrollText },
        { name: getTranslation(translations?.frontend, 'nav.culture', 'Culture'), href: route('public.culture'), icon: Palette },
        { name: getTranslation(translations?.frontend, 'nav.geography', 'Geography'), href: route('public.geography'), icon: Map },
        { name: getTranslation(translations?.frontend, 'nav.blogs', 'Blogs'), href: route('public.blogs.index'), icon: Newspaper },
    ];

    const handleLogout = () => {
        router.post(route('logout'));
    };

    return (
        <header className={`fixed top-0 z-50 w-full transition-all duration-700 ${scrolled ? 'py-4' : 'py-8'}`}>
            <div className="container mx-auto px-4 md:px-8">
                <div className={`flex h-20 items-center justify-between frosted-glass rounded-xl px-6 lg:px-10 relative group/header overflow-visible border-white/10`}>
                    {/* Subtle animated gradient background for the header bar */}
                    <div className="absolute inset-0 bg-jewel-gradient opacity-10 group-hover/header:opacity-20 transition-opacity duration-1000 rounded-xl overflow-hidden pointer-events-none" />
                    <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-[#DAA520]/40 to-transparent opacity-0 group-hover/header:opacity-100 transition-opacity duration-700" />

                    {/* Logo Section */}
                    <Link href={route('home')} className="flex items-center gap-4 relative z-10 group/logo">
                        <div className="relative">
                            <div className="absolute -inset-2 bg-[#DAA520] blur-xl opacity-0 group-hover/logo:opacity-30 transition-opacity rounded-full" />
                            <img 
                                src="/Sindh_Tourism_Logo_Assam_artist-11-1200x621.png" 
                                alt="The Sindh" 
                                className="h-14 md:h-16 w-auto object-contain filter drop-shadow-[0_4px_8px_rgba(0,0,0,0.3)] group-hover/logo:scale-110 transition-transform duration-500"
                            />
                        </div>
                        <div className="flex flex-col hidden sm:flex">
                            <Typography 
                                variant="h4" 
                                className="font-black text-xl leading-none text-white tracking-tighter group-hover/logo:text-[#DAA520] transition-colors duration-500"
                            >
                                {getTranslation(translations?.frontend, 'site.name', 'THE SINDH')}
                            </Typography>
                            <Typography 
                                variant="h5" 
                                className="text-[10px] text-[#DAA520]/90 tracking-[0.4em] uppercase font-black drop-shadow-sm"
                            >
                                {getTranslation(translations?.frontend, 'site.tagline', 'DISCOVER SINDH')}
                            </Typography>
                        </div>
                    </Link>

                    {/* Desktop Navigation */}
                    <nav className="hidden xl:flex items-center gap-6 lg:gap-8 relative z-10">
                        {navigation.map((item) => {
                            const active = isPublicNavItemActive(currentUrl, item.href);
                            return (
                                <Link
                                    key={item.name}
                                    href={item.href}
                                    aria-current={active ? 'page' : undefined}
                                    className={cn(
                                        'text-sm font-bold transition-all duration-500 relative group/nav uppercase tracking-widest flex items-center gap-2.5 rounded-md px-2.5 py-1.5 -mx-0.5',
                                        active
                                            ? 'text-[#DAA520] bg-[#DAA520]/15 ring-1 ring-[#DAA520]/40 shadow-[0_0_24px_rgba(218,165,32,0.14)]'
                                            : 'text-white/90 hover:text-[#DAA520]',
                                    )}
                                >
                                    <item.icon
                                        className={cn(
                                            'h-4 w-4 transition-all',
                                            active
                                                ? 'text-[#DAA520] scale-110'
                                                : 'text-[#DAA520]/60 group-hover/nav:text-[#DAA520] group-hover/nav:scale-125',
                                        )}
                                    />
                                    <Typography variant="span" font="links" className="text-inherit font-inherit">
                                        {item.name}
                                    </Typography>
                                    <span
                                        className={cn(
                                            'absolute -bottom-2 start-0 h-1 bg-gradient-to-r from-[#DAA520] to-transparent transition-all duration-700 rounded-full',
                                            active ? 'w-full opacity-100' : 'w-0 opacity-0 group-hover/nav:w-full group-hover/nav:opacity-100',
                                        )}
                                    />
                                </Link>
                            );
                        })}
                    </nav>

                    {/* Right Section */}
                    <div className="flex items-center gap-4 md:gap-6 relative z-10">
                        {/* Quick Edit Button for Staff - Only on Dynamic CMS Pages */}
                        {auth?.user &&
                            (page.component.startsWith('Frontend/DynamicContent') || Boolean(page.props.entry)) && (
                            <Link href={route('admin.content-manager.index')} className="hidden sm:flex" title={getTranslation(translations?.frontend, 'nav.quick_edit', 'Edit in CMS')}>
                                <div className="h-10 px-4 rounded-lg bg-white/5 hover:bg-[#DAA520]/20 border border-white/10 hover:border-[#DAA520]/50 flex items-center gap-3 text-white/90 hover:text-white transition-all cursor-pointer shadow-lg backdrop-blur-md group/edit">
                                    <Edit3 className="h-4 w-4 text-[#DAA520] group-hover/edit:rotate-12 transition-transform" />
                                    <Typography variant="span" font="links" className="text-xs font-black hidden lg:inline tracking-widest uppercase">
                                        {getTranslation(translations?.frontend, 'nav.quick_edit', 'CMS')}
                                    </Typography>
                                </div>
                            </Link>
                        )}

                        {/* Language Switcher */}
                        {languages && languages.length > 0 && currentLanguage && (
                            <LanguageSwitcher
                                languages={languages}
                                currentLanguage={currentLanguage}
                                translations={translations?.frontend}
                            />
                        )}

                        {/* Auth Links */}
                        {auth?.user ? (
                            <DropdownMenu>
                                <DropdownMenuTrigger className={`cursor-pointer inline-flex items-center justify-center gap-3 whitespace-nowrap rounded-lg text-sm font-black transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DAA520] bg-white/5 border border-white/10 hover:bg-[#DAA520]/20 hover:border-[#DAA520]/50 text-white h-11 px-5 ${isRtl ? 'flex-row-reverse' : ''} backdrop-blur-md shadow-xl`}>
                                    <UserCircle className="h-5 w-5 text-[#DAA520]" />
                                    <Typography variant="span" font="links" className="hidden sm:inline tracking-wide uppercase">
                                        {auth.user.name || getTranslation(translations?.frontend, 'nav.account', 'Account')}
                                    </Typography>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align={isRtl ? 'start' : 'end'} className="header-dropdown-panel w-56 text-[#F5F5DC] rounded-lg p-2 mt-4 data-[side=bottom]:slide-in-from-top-2" asChild>
                                    <div dir="ltr">
                                        <DropdownMenuItem asChild className={`hover:bg-[#DAA520]/12 hover:text-[#DAA520] focus:bg-[#DAA520]/12 focus:text-[#DAA520] cursor-pointer rounded-md p-4 transition-all text-[#F5F5DC]/95 text-start ${isRtl ? 'flex-row-reverse' : ''}`}>
                                            <Link href={route('admin.dashboard')} className="w-full flex items-center gap-3">
                                                <LayoutDashboard className="h-5 w-5 text-[#DAA520]" />
                                                <Typography variant="span" font="links" className="font-black uppercase tracking-widest text-xs">
                                                    {getTranslation(translations?.frontend, 'nav.dashboard', 'Dashboard')}
                                                </Typography>
                                            </Link>
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator className="bg-[#DAA520]/15 my-2 h-px" />
                                        <DropdownMenuItem onClick={handleLogout} className={`hover:bg-red-950/35 hover:text-red-300 focus:bg-red-950/35 focus:text-red-300 cursor-pointer text-red-400/95 rounded-md p-4 transition-all text-start ${isRtl ? 'flex-row-reverse' : ''}`}>
                                            <LogOut className="h-5 w-5" />
                                            <Typography variant="span" font="links" className="font-black uppercase tracking-widest text-xs">
                                                {getTranslation(translations?.frontend, 'nav.logout', 'Logout')}
                                            </Typography>
                                        </DropdownMenuItem>
                                    </div>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        ) : (
                            <Link href={route('login')}>
                                <Button size="lg" variant="outline" className="cursor-pointer text-white border-white/20 bg-white/5 hover:bg-[#DAA520] hover:text-[#000080] hover:border-[#DAA520] transition-all duration-500 font-black backdrop-blur-md rounded-lg px-8 h-11 group">
                                    <Typography variant="span" font="links" className="text-inherit font-inherit tracking-[0.15em] uppercase text-xs">
                                        {getTranslation(translations?.frontend, 'nav.login', 'Sign In')}
                                    </Typography>
                                </Button>
                            </Link>
                        )}

                        {/* Mobile Menu Button */}
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                            className="xl:hidden cursor-pointer p-3 text-white hover:text-[#DAA520] transition-all bg-white/5 hover:bg-white/10 rounded-lg border border-white/10"
                        >
                            {mobileMenuOpen ? (
                                <X className="h-6 w-6" />
                            ) : (
                                <Menu className="h-6 w-6" />
                            )}
                        </button>
                    </div>
                </div>

                {/* Mobile Navigation */}
                {mobileMenuOpen && (
                    <div className="xl:hidden py-8 frosted-glass mt-4 rounded-xl px-8 animate-in fade-in slide-in-from-top-6 duration-700 border-white/10 shadow-2xl relative overflow-hidden">
                        <div className="absolute inset-0 bg-jewel-gradient opacity-10 pointer-events-none" />
                        <nav className="flex flex-col space-y-4 relative z-10">
                            {navigation.map((item) => {
                                const active = isPublicNavItemActive(currentUrl, item.href);
                                return (
                                    <Link
                                        key={item.name}
                                        href={item.href}
                                        aria-current={active ? 'page' : undefined}
                                        className={cn(
                                            'text-lg font-black transition-all py-4 border-b border-white/5 last:border-0 flex items-center gap-4 group rounded-md px-2 -mx-2',
                                            active
                                                ? 'text-[#DAA520] bg-[#DAA520]/10 ring-1 ring-[#DAA520]/30'
                                                : 'text-white/90 hover:text-[#DAA520]',
                                        )}
                                        onClick={() => setMobileMenuOpen(false)}
                                    >
                                        <div
                                            className={cn(
                                                'w-10 h-10 rounded-md flex items-center justify-center transition-colors',
                                                active ? 'bg-[#DAA520]/25' : 'bg-white/5 group-hover:bg-[#DAA520]/20',
                                            )}
                                        >
                                            <item.icon className={cn('h-5 w-5', active ? 'text-[#DAA520]' : 'text-[#DAA520]')} />
                                        </div>
                                        <Typography variant="span" font="links" className="text-inherit font-inherit tracking-widest uppercase">
                                            {item.name}
                                        </Typography>
                                    </Link>
                                );
                            })}
                        </nav>
                    </div>
                )}
            </div>
        </header>
    );
}