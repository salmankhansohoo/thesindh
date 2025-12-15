import { Link, usePage, router } from '@inertiajs/react';
import { useState } from 'react';
import { Menu, X, User, LogOut, LayoutDashboard, UserCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import LanguageSwitcher from '@/components/Frontend/LanguageSwitcher';
import { getTranslation } from '@/utils/translation';
import type { SharedData } from '@/types';

interface HeaderProps {
    translations?: any;
}

export default function Header({ translations }: HeaderProps) {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const { languages, currentLanguage, auth } = usePage<SharedData>().props;
    
    // Check if current language is RTL
    const isRtl = currentLanguage?.is_rtl || false;

    const navigation = [
        { name: getTranslation(translations?.frontend, 'nav.home', 'Home'), href: route('home') },
        { name: getTranslation(translations?.frontend, 'nav.history', 'History'), href: route('public.history') },
        { name: getTranslation(translations?.frontend, 'nav.culture', 'Culture'), href: route('public.culture') },
        { name: getTranslation(translations?.frontend, 'nav.geography', 'Geography'), href: route('public.geography') },
        { name: getTranslation(translations?.frontend, 'nav.blogs', 'Blogs'), href: route('public.blogs.index') },
    ];

    const handleLogout = () => {
        router.post(route('logout'));
    };

    return (
        <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="container mx-auto px-4">
                <div className={`flex h-16 items-center ${isRtl ? '' : ''} justify-between`}>
                    {/* Logo */}
                    <Link href={route('home')} className={`flex items-center gap-2 ${isRtl ? '' : ''}`}>
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center">
                            <span className="text-2xl font-bold text-primary-foreground">س</span>
                        </div>
                        <div className="flex flex-col">
                            <span className="font-bold text-lg leading-tight">
                                {getTranslation(translations?.frontend, 'site.name', 'Jeay Sindh')}
                            </span>
                            <span className="text-xs text-muted-foreground">
                                {getTranslation(translations?.frontend, 'site.tagline', 'Discover Sindh')}
                            </span>
                        </div>
                    </Link>

                    {/* Desktop Navigation */}
                    <nav className="hidden md:flex items-center gap-6">
                        {navigation.map((item) => (
                            <Link
                                key={item.name}
                                href={item.href}
                                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                            >
                                {item.name}
                            </Link>
                        ))}
                    </nav>

                    {/* Right Section */}
                    <div className="flex items-center gap-4">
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
                                <DropdownMenuTrigger className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-9 px-3 ${isRtl ? 'flex-row-reverse' : ''}`}>
                                    <UserCircle className="h-4 w-4" />
                                    <span>{auth.user.name || getTranslation(translations?.frontend, 'nav.account', 'Account')}</span>
                                </DropdownMenuTrigger>
                                {/* Keep dropdown content LTR for proper icon/text flow, but adjust items for RTL */}
                                <DropdownMenuContent align={isRtl ? 'start' : 'end'} className="w-48" asChild>
                                    <div dir="ltr">
                                        <DropdownMenuItem asChild className={isRtl ? 'flex-row-reverse text-right' : 'text-left'}>
                                            <Link href={route('admin.dashboard')} className="cursor-pointer">
                                                <LayoutDashboard className="h-4 w-4" />
                                                <span>{getTranslation(translations?.frontend, 'nav.dashboard', 'Dashboard')}</span>
                                            </Link>
                                        </DropdownMenuItem>
                                    {/* <DropdownMenuItem asChild>
                                        <Link href={route('admin.settings.profile')} className="cursor-pointer">
                                            <User className="h-4 w-4" />
                                            <span>{getTranslation(translations?.frontend, 'nav.profile', 'Profile')}</span>
                                        </Link>
                                    </DropdownMenuItem> */}
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem onClick={handleLogout} className={`cursor-pointer text-destructive ${isRtl ? 'flex-row-reverse text-right' : 'text-left'}`}>
                                            <LogOut className="h-4 w-4" />
                                            <span>{getTranslation(translations?.frontend, 'nav.logout', 'Logout')}</span>
                                        </DropdownMenuItem>
                                    </div>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        ) : (
                            <Link href={route('login')}>
                                <Button size="sm" variant="outline">
                                    {getTranslation(translations?.frontend, 'nav.login', 'Sign In')}
                                </Button>
                            </Link>
                        )}

                        {/* Mobile Menu Button */}
                        <button
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                            className="md:hidden p-2 hover:bg-accent rounded-md"
                        >
                            {mobileMenuOpen ? (
                                <X className="h-5 w-5" />
                            ) : (
                                <Menu className="h-5 w-5" />
                            )}
                        </button>
                    </div>
                </div>

                {/* Mobile Navigation */}
                {mobileMenuOpen && (
                    <div className="md:hidden py-4 border-t">
                        <nav className="flex flex-col space-y-3">
                            {navigation.map((item) => (
                                <Link
                                    key={item.name}
                                    href={item.href}
                                    className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors py-2"
                                    onClick={() => setMobileMenuOpen(false)}
                                >
                                    {item.name}
                                </Link>
                            ))}
                        </nav>
                    </div>
                )}
            </div>
        </header>
    );
}