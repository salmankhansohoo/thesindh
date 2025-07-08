import AppLogoIcon from '@/components/app-logo-icon';
import { Link } from '@inertiajs/react';
import { type PropsWithChildren } from 'react';

interface AuthLayoutProps {
    name?: string;
    title?: string;
    description?: string;
}

export default function AuthSimpleLayout({ children, title, description }: PropsWithChildren<AuthLayoutProps>) {
    return (
        <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-secondary/20 flex items-center justify-center p-4 relative overflow-hidden">
            {/* Animated background elements */}
            <div className="absolute inset-0 overflow-hidden">
                <div className="absolute top-0 left-1/4 w-72 h-72 bg-gradient-to-br from-primary/10 to-primary/5 rounded-full mix-blend-multiply filter blur-xl animate-pulse"></div>
                <div className="absolute top-1/3 right-1/4 w-72 h-72 bg-gradient-to-br from-secondary/10 to-accent/5 rounded-full mix-blend-multiply filter blur-xl animate-pulse" style={{animationDelay: '2s'}}></div>
                <div className="absolute bottom-1/4 left-1/3 w-72 h-72 bg-gradient-to-br from-muted/10 to-primary/5 rounded-full mix-blend-multiply filter blur-xl animate-pulse" style={{animationDelay: '4s'}}></div>
            </div>

            {/* Main content */}
            <div className="relative z-10 w-full max-w-lg">                {/* Card with unique design and animated border */}
                <div className="group relative overflow-hidden rounded-3xl">
                    {/* Dynamic background that adapts to theme */}
                    <div className="absolute inset-0 bg-card rounded-3xl z-0"></div>

                    {/* Outer glow */}
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/20 via-secondary/20 to-primary/20 rounded-3xl blur opacity-30 group-hover:opacity-50 transition duration-1000"></div>

                    {/* Animated border glow layer (like animated-border-box-glow) */}
                    <div className="auth-border-glow"></div>

                    {/* Animated border box (like animated-border-box) */}
                    <div className="auth-border-box"></div>

                    {/* Main card content */}
                    <div className="relative z-30 px-8 py-10 rounded-3xl shadow-2xl shadow-primary/5 transition-all duration-500">
                        <div className="space-y-8">
                            {/* Logo and branding */}
                            <div className="text-center space-y-6">
                                <Link href={route('home')} className="group inline-block">
                                    <div className="relative">
                                        {/* Logo background with unique pattern */}
                                        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-secondary/20 to-primary/20 rounded-2xl blur-sm group-hover:blur-md transition-all duration-300"></div>
                                        <div className="relative bg-gradient-to-br from-primary to-primary/80 rounded-2xl p-4 shadow-lg group-hover:shadow-xl transition-all duration-300 group-hover:scale-105">
                                            <AppLogoIcon className="w-12 h-12 text-primary-foreground" />
                                        </div>

                                        {/* Decorative elements */}
                                        <div className="absolute -top-1 -right-1 w-3 h-3 bg-secondary rounded-full opacity-60 group-hover:opacity-100 transition-opacity duration-300"></div>
                                        <div className="absolute -bottom-1 -left-1 w-2 h-2 bg-primary/60 rounded-full opacity-60 group-hover:opacity-100 transition-opacity duration-300"></div>
                                    </div>
                                </Link>

                                <div className="space-y-3">
                                    {/* Title with unique typography */}
                                    <h1 className="text-3xl font-bold bg-gradient-to-r from-foreground via-primary to-foreground bg-clip-text text-transparent leading-tight">
                                        {title}
                                    </h1>

                                    {/* Description with better styling */}
                                    <div className="relative">
                                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-border to-transparent h-px top-1/2 -translate-y-1/2 opacity-20"></div>
                                        <p className="relative bg-card px-4 text-muted-foreground text-sm leading-relaxed max-w-md mx-auto">
                                            {description}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Content area with unique styling */}
                            <div className="space-y-6">
                                {children}
                            </div>
                        </div>

                        {/* Decorative bottom border */}
                        {/* <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-20 h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent rounded-full"></div> */}
                    </div>
                </div>
            </div>
        </div>
    );
}
