import AppLogoIcon from '@/components/app-logo-icon';
import { Link, usePage } from '@inertiajs/react';
import { type PropsWithChildren } from 'react';
import type { SharedData } from '@/types';
import { getTranslation } from '@/utils/translation';
import { useLanguage } from '@/contexts/LanguageContext';
import FontProvider from '@/components/Frontend/FontProvider';
import { Star } from 'lucide-react';

interface AuthLayoutProps {
    name?: string;
    title?: string;
    description?: string;
}

export default function AuthSimpleLayout({ children, title, description }: PropsWithChildren<AuthLayoutProps>) {
    const { translations } = usePage<SharedData>().props;
    const { direction, isRtl } = useLanguage();

    const secureAuthText = getTranslation(translations?.frontend, 'auth.features.secure_auth', 'Secure authentication system');
    const contentMgmtText = getTranslation(translations?.frontend, 'auth.features.content_management', 'Advanced content management');
    const modernDesignText = getTranslation(translations?.frontend, 'auth.features.modern_design', 'Modern and responsive design');
    const quoteText = getTranslation(
        translations?.frontend,
        'auth.features.quote',
        'Experience the future of content management with our modern, secure, and intuitive platform.'
    );

    const leftColumnTextClass = isRtl ? 'text-center lg:text-right' : 'text-center lg:text-left';

    return (
        <FontProvider>
            <div
                className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-secondary/20 flex items-center justify-center p-4 relative overflow-hidden"
                dir={direction}
            >
            {/* Animated background elements */}
            <div className="absolute inset-0 overflow-hidden">
                <div className="absolute top-0 left-1/4 w-96 h-96 bg-gradient-to-br from-primary/10 to-primary/5 rounded-full mix-blend-multiply filter blur-xl animate-pulse"></div>
                <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-gradient-to-br from-secondary/10 to-accent/5 rounded-full mix-blend-multiply filter blur-xl animate-pulse" style={{animationDelay: '2s'}}></div>
                <div className="absolute bottom-1/4 left-1/3 w-96 h-96 bg-gradient-to-br from-muted/10 to-primary/5 rounded-full mix-blend-multiply filter blur-xl animate-pulse" style={{animationDelay: '4s'}}></div>
            </div>

            {/* Main content - Two column layout */}
            <div className="relative z-10 w-full max-w-7xl mx-auto">
                <div className="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center">
                    {/* Left Column - Branding & Visual */}
                    <div className={`relative order-2 lg:order-1 ${leftColumnTextClass} space-y-8`}>
                        {/* Logo section */}
                        <div className="space-y-6">
                            <Link href={route('home')} className="group inline-block">
                                <div className="relative">
                                    {/* Logo background with unique pattern */}
                                    <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-secondary/20 to-primary/20 rounded-2xl blur-sm group-hover:blur-md transition-all duration-300"></div>
                                    <div className="relative bg-gradient-to-br from-primary to-primary/80 rounded-2xl p-4 shadow-lg group-hover:shadow-xl transition-all duration-300 group-hover:scale-105">
                                        <AppLogoIcon className="w-16 h-16 text-primary-foreground" />
                                    </div>

                                    {/* Decorative elements */}
                                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-secondary rounded-full opacity-60 group-hover:opacity-100 transition-opacity duration-300"></div>
                                    <div className="absolute -bottom-1 -left-1 w-3 h-3 bg-primary/60 rounded-full opacity-60 group-hover:opacity-100 transition-opacity duration-300"></div>
                                </div>
                            </Link>
                        </div>

                        {/* Welcome message */}
                        <div className="space-y-6">
                            <div className="space-y-4">
                                <h1 className="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-foreground via-primary to-foreground bg-clip-text text-transparent leading-tight">
                                    {title}
                                </h1>
                                <p className="text-lg text-muted-foreground leading-relaxed max-w-md mx-auto lg:mx-0">
                                    {description}
                                </p>
                            </div>

                            {/* Feature highlights as a semantic list with styled bullets */}
                            <ul
                                className={`mt-2 space-y-2 text-sm text-muted-foreground list-disc list-inside marker:text-primary marker:text-lg ${
                                    isRtl ? 'text-right pr-4' : 'text-left lg:text-left pl-2'
                                }`}
                            >
                                <li>{secureAuthText}</li>
                                <li>{contentMgmtText}</li>
                                <li>{modernDesignText}</li>
                            </ul>
                        </div>

                        {/* Decorative quote or additional branding */}
                        <div className="relative">
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-border to-transparent h-px top-1/2 -translate-y-1/2 opacity-30"></div>
                            <blockquote className="relative bg-card px-6 py-4 rounded-2xl border border-border/20 backdrop-blur-sm">
                                <p className="text-sm italic text-muted-foreground">
                                    {quoteText}
                                </p>
                            </blockquote>
                        </div>
                    </div>

                    {/* Right Column - Form */}
                    <div className="relative order-1 lg:order-2">
                        {/* Card with unique design and animated border */}
                        <div className="group relative overflow-hidden rounded-3xl max-w-lg mx-auto">
                            {/* Dynamic background that adapts to theme */}
                            <div className="absolute inset-0 bg-card rounded-3xl z-0"></div>

                            {/* Outer glow */}
                            <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/20 via-secondary/20 to-primary/20 rounded-3xl blur opacity-30 group-hover:opacity-50 transition duration-1000"></div>

                            {/* Animated border glow layer */}
                            <div className="auth-border-glow"></div>

                            {/* Animated border box */}
                            <div className="auth-border-box"></div>

                            {/* Main card content */}
                            <div className="relative z-30 px-8 py-10 rounded-3xl shadow-2xl shadow-primary/5 transition-all duration-500">
                                {/* Content area */}
                                <div className="space-y-6">
                                    {children}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        </FontProvider>
    );
}
