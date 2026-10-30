import { Typography } from '@/components/Frontend/Typography';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

interface SectionHeadingProps {
    eyebrow?: ReactNode;
    title: ReactNode;
    lead?: ReactNode;
    align?: 'start' | 'center';
    /** Use on dark brand surfaces (indigo / crimson bands) */
    tone?: 'light' | 'dark';
    className?: string;
}

/**
 * Editorial section opener: small ochre eyebrow, serif headline, optional lead.
 */
export function SectionHeading({ eyebrow, title, lead, align = 'start', tone = 'light', className }: SectionHeadingProps) {
    const onDark = tone === 'dark';

    return (
        <div className={cn('max-w-3xl space-y-4', align === 'center' && 'mx-auto text-center', className)}>
            {eyebrow && (
                <Typography
                    variant="p"
                    font="accent"
                    className={cn(
                        'inline-flex items-center gap-3 text-xs font-semibold tracking-[0.22em] uppercase',
                        onDark ? 'text-[#DAA520]' : 'text-[var(--ink-gold)]',
                    )}
                >
                    <span aria-hidden className={cn('h-px w-8', onDark ? 'bg-[#DAA520]/70' : 'bg-[var(--ink-gold)]/60')} />
                    {eyebrow}
                </Typography>
            )}
            <Typography variant="h2" className={onDark ? 'text-white' : 'text-[var(--ink-heading)]'}>
                {title}
            </Typography>
            {lead && (
                <Typography variant="lead" className={onDark ? 'text-[#F6F1E4]/85' : 'text-muted-foreground'}>
                    {lead}
                </Typography>
            )}
        </div>
    );
}

export default SectionHeading;
