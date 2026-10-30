import { Typography } from '@/components/Frontend/Typography';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

interface PageHeroProps {
    title: ReactNode;
    eyebrow?: ReactNode;
    description?: ReactNode;
    /** Background photograph (prefer the -800/-full .webp variants) */
    image?: string;
    children?: ReactNode;
    /** Taller hero for the home page */
    size?: 'page' | 'home';
    className?: string;
}

/**
 * Dark photographic opener shared by the public pages. The fixed site header
 * sits on top of it, so content is padded below the header height.
 */
export function PageHero({ title, eyebrow, description, image, children, size = 'page', className }: PageHeroProps) {
    return (
        <section
            className={cn(
                'relative isolate flex overflow-hidden bg-[var(--surface-night)] text-white',
                size === 'home' ? 'min-h-[92svh] items-end' : 'min-h-[30rem] items-end md:min-h-[34rem]',
                className,
            )}
        >
            {image && (
                <img
                    src={image}
                    alt=""
                    aria-hidden
                    fetchPriority="high"
                    decoding="async"
                    className="absolute inset-0 -z-20 h-full w-full object-cover"
                />
            )}
            {/* Indigo wash for legible type over any photograph */}
            <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-[#07072a] via-[#0e0e45]/70 to-[#0e0e45]/25" />
            <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-[#07072a]/80 via-transparent to-transparent rtl:bg-gradient-to-l" />

            <div className="container mx-auto w-full px-4 pt-36 pb-16 md:px-8 md:pb-20">
                <div className="max-w-3xl space-y-5">
                    {eyebrow && (
                        <Typography
                            variant="p"
                            font="accent"
                            className="inline-flex items-center gap-3 text-xs font-semibold tracking-[0.22em] text-[#DAA520] uppercase"
                        >
                            <span aria-hidden className="h-px w-8 bg-[#DAA520]/70" />
                            {eyebrow}
                        </Typography>
                    )}
                    <Typography variant="h1" className="text-white">
                        {title}
                    </Typography>
                    {description && (
                        <Typography variant="lead" className="max-w-2xl text-[#F6F1E4]/90">
                            {description}
                        </Typography>
                    )}
                    {children}
                </div>
            </div>

            <div aria-hidden className="ajrak-band absolute inset-x-0 bottom-0" />
        </section>
    );
}

export default PageHero;
