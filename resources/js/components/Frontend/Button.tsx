import React from 'react';
import { Link } from '@inertiajs/react';
import { cn } from "@/lib/utils";
import { type LucideIcon } from 'lucide-react';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'link';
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
        primary: "bg-[#880808] hover:bg-[#a80a0a] text-white border border-[#DAA520]/40 shadow-xl",
        secondary: "bg-[#DAA520] hover:bg-[#c9961e] text-[#000080] font-bold shadow-lg",
        outline: "bg-white/5 backdrop-blur-xl border border-white/20 text-white hover:bg-white/10 shadow-lg",
        ghost: "bg-transparent hover:bg-white/5 text-white/80 hover:text-white",
        link: "bg-transparent hover:underline text-[#DAA520] p-0 h-auto shadow-none",
    };

    const sizes: Record<ButtonSize, string> = {
        sm: "px-4 py-2 text-xs",
        md: "px-6 py-3 text-sm md:text-base",
        lg: "px-10 py-4 text-base md:text-lg",
        xl: "px-12 py-5 text-lg md:text-xl font-bold",
    };

    const baseClasses = cn(
        "inline-flex items-center justify-center transition-all duration-300 rounded-lg font-normal group active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className
    );

    const iconElement = Icon && (
        <Icon 
            className={cn(
                "h-[1.2rem] w-[1.2rem] transition-transform duration-300",
                // Handle RTL flipping for directional icons (ArrowRight, etc.)
                "rtl:rotate-180",
                iconPosition === 'right' ? "ms-2.5 group-hover:translate-x-1 rtl:group-hover:-translate-x-1" : "me-2.5 group-hover:-translate-x-1 rtl:group-hover:translate-x-1",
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
