import React from 'react';
import { cn } from "@/lib/utils";
import { motion } from 'framer-motion';

/**
 * Typography variants based on standard HTML tags
 */
export type TypographyVariant =
    | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
    | 'p' | 'lead' | 'span' | 'div' | 'label' | 'blockquote';

/**
 * Typography font types supported by the system
 */
export type TypographyFont = 'heading' | 'body' | 'accent' | 'links' | 'default';

interface TypographyProps extends React.HTMLAttributes<HTMLElement> {
    /** The HTML tag to render (default: p) */
    variant?: TypographyVariant;
    /** The font family to use (defaults based on variant) */
    font?: TypographyFont;
    /** Override the rendered element while keeping the visual variant */
    as?: React.ElementType;
    children?: React.ReactNode;
}

/**
 * A centralized Typography component that automatically applies 
 * language-specific fonts based on the current context.
 */
export const Typography = React.forwardRef<HTMLElement, TypographyProps>(({
    variant = 'p',
    font,
    as,
    className,
    children,
    style,
    ...props
}, ref) => {
    // Standardized typography scale classes
    const variantClasses: Record<TypographyVariant, string> = {
        h1: 'text-4xl md:text-6xl lg:text-7xl font-semibold tracking-tight leading-[1.04] text-balance',
        h2: 'text-3xl md:text-4xl lg:text-5xl font-semibold tracking-tight leading-[1.1] text-balance',
        h3: 'text-xl md:text-2xl font-semibold tracking-tight leading-snug',
        h4: 'text-lg md:text-xl font-semibold tracking-tight leading-snug',
        h5: 'text-base md:text-lg font-normal leading-normal',
        h6: 'text-sm md:text-base font-normal leading-normal',
        p: 'text-base leading-relaxed',
        lead: 'text-lg md:text-xl text-muted-foreground leading-relaxed text-pretty',
        span: '',
        div: '',
        label: 'text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
        blockquote: 'mt-6 border-l-2 pl-6 italic font-medium text-muted-foreground',
    };

    /** `lead` is a typography scale, not a valid HTML tag — render as <p>. */
    const variantElementMap: Partial<Record<TypographyVariant, React.ElementType>> = {
        lead: 'p',
    };

    // Determine the actual element to render
    const baseComponent = as || variantElementMap[variant] || variant;

    // Create a motion component dynamically (motion() factory is deprecated in framer-motion 12+)
    const MotionComponent = React.useMemo(
        () => motion.create(baseComponent as React.ElementType),
        [baseComponent],
    );

    // Headings and body text get their fonts from CSS (frontend-fonts.css). Only an explicit
    // `font` prop needs an inline override, e.g. a heading-styled number inside a <span>.
    const fontFamilyByRole: Record<TypographyFont, string> = {
        heading: 'var(--font-heading, var(--font-body, inherit))',
        body: 'var(--font-body, inherit)',
        accent: 'var(--font-body, inherit)',
        default: 'var(--font-body, inherit)',
        links: 'var(--font-ui, var(--font-body, inherit))',
    };
    const fontStyle = font ? { fontFamily: fontFamilyByRole[font] } : undefined;

    return (
        <MotionComponent
            ref={ref as any}
            className={cn(variantClasses[variant], className)}
            style={fontStyle ? { ...fontStyle, ...style } : style}
            {...props}
        >
            {children}
        </MotionComponent>
    );
});

Typography.displayName = 'Typography';

export default Typography;
