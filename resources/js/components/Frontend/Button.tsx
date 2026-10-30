import React from 'react';
import { Link } from '@inertiajs/react';
import { cn } from "@/lib/utils";
import { type LucideIcon } from 'lucide-react';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'subtle' | 'ghost' | 'link';
type ButtonSize = 'sm' | 'md' | 'lg' | 'xl';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: ButtonVariant;
    size?: ButtonSize;
    href?: string;
    icon?: LucideIcon;
    iconPosition?: 'left' | 'right';
    iconClassName?: string;
}

export const Button: React.FC<ButtonProps> = ({
    variant = 'primary',
    size = 'md',
    href,
    icon: Icon,
    iconPosition = 'right',
    iconClassName,
    className,
    children,
    ...props
}) => {
    // Standardized variants for a premium feel
    const variants: Record<ButtonVariant, string> = {
        // Crimson on any surface
        primary: "bg-[#880808] hover:bg-[#6e0909] text-white shadow-sm",
        // Golden ochre, for dark surfaces and bands
        secondary: "bg-[#DAA520] hover:bg-[#e2b341] text-[#1f1500] font-semibold shadow-sm",
        // Light outline for photography and dark bands
        outline: "bg-white/5 backdrop-blur-md border border-white/35 text-white hover:bg-white/15 hover:border-white/60",
        // Ink outline for parchment surfaces
        subtle: "bg-transparent border border-[#12124a]/20 text-[#12124a] hover:border-[#880808]/50 hover:text-[#880808]",
        ghost: "bg-transparent hover:bg-white/10 text-white/85 hover:text-white",
        link: "bg-transparent underline-offset-4 hover:underline text-[#880808] p-0 min-h-0 h-auto shadow-none",
    };

    const sizes: Record<ButtonSize, string> = {
        sm: "min-h-10 px-4 text-sm",
        md: "min-h-11 px-6 text-sm md:text-base",
        lg: "min-h-12 px-8 text-base",
        xl: "min-h-14 px-10 text-lg",
    };

    const baseClasses = cn(
        "inline-flex items-center justify-center rounded-md font-medium group transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DAA520] disabled:opacity-50 disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className
    );

    const iconElement = Icon && (
        <Icon 
            className={cn(
                "h-4 w-4 shrink-0 transition-transform duration-200",
                // Handle RTL flipping for directional icons (ArrowRight, etc.)
                "rtl:rotate-180",
                iconPosition === 'right' ? "ms-2 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" : "me-2",
                iconClassName
            )} 
        />
    );

    const content = (
        <>
            {iconPosition === 'left' && iconElement}
            {children}
            {iconPosition === 'right' && iconElement}
        </>
    );

    if (href) {
        return (
            <Link href={href} className={baseClasses as any}>
                {content}
            </Link>
        );
    }

    return (
        <button className={baseClasses} {...props}>
            {content}
        </button>
    );
};

export default Button;
