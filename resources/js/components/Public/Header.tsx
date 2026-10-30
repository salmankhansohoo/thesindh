import { Link, usePage, router } from '@inertiajs/react';
import { useState, useEffect } from 'react';
import { Menu, X, LogOut, LayoutDashboard, UserCircle, Edit3 } from 'lucide-react';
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
    const isRtl = currentLanguage?.is_rtl || false;
    const t = (key: string, fallback: string) => getTranslation(translations?.frontend, key, fallback);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 24);
        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Close the mobile menu on navigation and with Escape; lock page scroll while it is open.
    useEffect(() => setMobileMenuOpen(false), [currentUrl]);
    useEffect(() => {
        if (!mobileMenuOpen) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMobileMenuOpen(false);
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', onKey);
        };
    }, [mobileMenuOpen]);

    const navigation = [
        { name: t('nav.home', 'Home'), href: route('home') },
        { name: t('nav.history', 'History'), href: route('public.history') },
        { name: t('nav.culture', 'Culture'), href: route('public.culture') },
        { name: t('nav.geography', 'Geography'), href: route('public.geography') },
        { name: t('nav.blogs', 'Blogs'), href: route('public.blogs.index') },
    ];

    const solid = scrolled || mobileMenuOpen;
    const showQuickEdit = auth?.user && (page.component.startsWith('Frontend/DynamicContent') || Boolean(page.props.entry));

    return (
        <header
            className={cn(
                'fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow] duration-300',
                solid
                    ? 'bg-[#0e0e45]/95 shadow-[0_8px_24px_-12px_rgb(7_7_42/0.6)] backdrop-blur-md'
                    : 'bg-gradient-to-b from-[#07072a]/70 to-transparent',
            )}
        >
            <a
                href="#main-content"
                className="sr-only rounded-md bg-[#DAA520] px-4 py-2 font-semibold text-[#1f1500] focus:not-sr-only focus:absolute focus:start-4 focus:top-3"
            >
                {t('nav.skip_to_content', 'Skip to content')}
            </a>

            <div className="container mx-auto flex h-18 items-center justify-between gap-4 px-4 md:h-20 md:px-8">
                {/* Brand */}
                <Link href={route('home')} className="flex shrink-0 items-center gap-3 rounded-md">
                    <img src="/images/sindh-logo.webp" alt="" width={240} height={124} className="h-10 w-auto md:h-12" />
                    <span className="hidden flex-col leading-tight sm:flex">
                        <Typography variant="span" font="heading" className="text-lg font-semibold text-white md:text-xl">
                            {t('site.name', 'The Sindh')}
                        </Typography>
                        <Typography variant="span" font="accent" className="text-[10px] font-semibold tracking-[0.28em] text-[#DAA520] uppercase">
                            {t('site.tagline', 'Discover Sindh')}
                        </Typography>
                    </span>
                    <span className="sr-only sm:hidden">{t('site.name', 'The Sindh')}</span>
                </Link>

                {/* Desktop navigation */}
                <nav aria-label={t('nav.primary', 'Primary')} className="hidden items-center gap-1 lg:flex">
                    {navigation.map((item) => {
                        const active = isPublicNavItemActive(currentUrl, item.href);
                        return (
                            <Link
                                key={item.name}
                                href={item.href}
                                aria-current={active ? 'page' : undefined}
                                className={cn(
                                    'relative rounded-md px-3.5 py-2 text-[15px] font-medium transition-colors duration-200',
                                    active ? 'text-white' : 'text-white/75 hover:text-white',
                                )}
                            >
                                <Typography variant="span" font="links" className="text-inherit">
                                    {item.name}
                                </Typography>
                                <span
                                    aria-hidden
                                    className={cn(
                                        'absolute inset-x-3.5 -bottom-0.5 h-0.5 rounded-full bg-[#DAA520] transition-transform duration-300',
                                        active ? 'scale-x-100' : 'scale-x-0',
                                    )}
                                />
                            </Link>
                        );
                    })}
                </nav>

                {/* Actions */}
                <div className="flex items-center gap-2 md:gap-3">
                    {showQuickEdit && (
                        <Link
                            href={route('admin.content-manager.index')}
                            className="hidden h-11 items-center gap-2 rounded-md border border-white/20 px-3 text-sm font-medium text-white/90 transition-colors hover:border-[#DAA520]/60 hover:text-white sm:inline-flex"
                        >
                            <Edit3 className="h-4 w-4 text-[#DAA520]" aria-hidden />
                            <span className="hidden xl:inline">{t('nav.quick_edit', 'Edit in CMS')}</span>
                        </Link>
                    )}

                    {languages && languages.length > 0 && currentLanguage && (
                        <LanguageSwitcher languages={languages} currentLanguage={currentLanguage} translations={translations?.frontend} />
                    )}

                    {auth?.user ? (
                        <DropdownMenu>
                            <DropdownMenuTrigger
                                className={cn(
                                    'inline-flex h-11 cursor-pointer items-center gap-2 rounded-md border border-white/20 px-3 text-sm font-medium text-white transition-colors hover:border-[#DAA520]/60 focus-visible:outline-2 focus-visible:outline-[#DAA520]',
                                    isRtl && 'flex-row-reverse',
                                )}
                            >
                                <UserCircle className="h-5 w-5 text-[#DAA520]" aria-hidden />
                                <span className="hidden max-w-[10rem] truncate md:inline">{auth.user.name || t('nav.account', 'Account')}</span>
                                <span className="sr-only md:hidden">{t('nav.account', 'Account')}</span>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align={isRtl ? 'start' : 'end'} className="header-dropdown-panel mt-2 w-56 rounded-lg p-1.5 text-[#F5F5DC]">
                                <DropdownMenuItem asChild className="cursor-pointer rounded-md p-3 text-[#F5F5DC] focus:bg-[#DAA520]/15 focus:text-[#DAA520]">
                                    <Link href={route('admin.dashboard')} className="flex w-full items-center gap-3">
                                        <LayoutDashboard className="h-4 w-4 text-[#DAA520]" aria-hidden />
                                        {t('nav.dashboard', 'Dashboard')}
                                    </Link>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator className="my-1 h-px bg-[#DAA520]/15" />
                                <DropdownMenuItem
                                    onClick={() => router.post(route('logout'))}
                                    className="cursor-pointer rounded-md p-3 text-red-300 focus:bg-red-950/40 focus:text-red-200"
                                >
                                    <LogOut className="h-4 w-4" aria-hidden />
                                    {t('nav.logout', 'Logout')}
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    ) : (
                        <Link
                            href={route('login')}
                            className="hidden h-11 items-center rounded-md bg-[#DAA520] px-5 text-sm font-semibold text-[#1f1500] transition-colors hover:bg-[#e2b341] sm:inline-flex"
                        >
                            {t('nav.login', 'Sign In')}
                        </Link>
                    )}

                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen((open) => !open)}
                        aria-expanded={mobileMenuOpen}
                        aria-controls="public-mobile-menu"
                        aria-label={mobileMenuOpen ? t('nav.close_menu', 'Close menu') : t('nav.open_menu', 'Open menu')}
                        className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md border border-white/20 text-white transition-colors hover:border-[#DAA520]/60 lg:hidden"
                    >
                        {mobileMenuOpen ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
                    </button>
                </div>
            </div>

            {/* Mobile navigation */}
            {mobileMenuOpen && (
                <div id="public-mobile-menu" className="h-[calc(100svh-4.5rem)] overflow-y-auto border-t border-white/10 bg-[#0e0e45] lg:hidden">
                    <nav aria-label={t('nav.primary', 'Primary')} className="container mx-auto flex flex-col px-4 py-6">
                        {navigation.map((item) => {
                            const active = isPublicNavItemActive(currentUrl, item.href);
                            return (
                                <Link
                                    key={item.name}
                                    href={item.href}
                                    aria-current={active ? 'page' : undefined}
                                    className={cn(
                                        'flex min-h-14 items-center justify-between border-b border-white/10 text-2xl transition-colors',
                                        active ? 'text-[#DAA520]' : 'text-white hover:text-[#DAA520]',
                                    )}
                                >
                                    <Typography variant="span" font="heading" className="text-inherit">
                                        {item.name}
                                    </Typography>
                                    {active && <span aria-hidden className="h-2 w-2 rounded-full bg-[#DAA520]" />}
                                </Link>
                            );
                        })}
                        {!auth?.user && (
                            <Link
                                href={route('login')}
                                className="mt-8 inline-flex h-12 items-center justify-center rounded-md bg-[#DAA520] font-semibold text-[#1f1500]"
                            >
                                {t('nav.login', 'Sign In')}
                            </Link>
                        )}
                    </nav>
                </div>
            )}
        </header>
    );
}
