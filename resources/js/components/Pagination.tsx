import { Link } from '@inertiajs/react'
import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PaginationLink {
    url?: string | null
    label: string
    active: boolean
}

interface PaginationProps {
    links: PaginationLink[]
    currentPage?: number
    lastPage?: number
    className?: string
}

function findLinkByLabel(links: PaginationLink[], label: string): PaginationLink | undefined {
    return links.find(l => l.label === label);
}

function buildSmartPaginationLinks(currentPage: number, lastPage: number, baseLinks: PaginationLink[]): PaginationLink[] {
    // Always show first 2, last 2, current, and one before/after current
    // Example: [1][2]... [7][8][9] ...[18][19][20]
    const links: PaginationLink[] = [];
    if (lastPage <= 7) {
        // Show all
        for (let i = 1; i <= lastPage; i++) {
            const link = findLinkByLabel(baseLinks, String(i));
            links.push({
                url: link?.url,
                label: String(i),
                active: i === currentPage,
            });
        }
        return [baseLinks[0], ...links, baseLinks[baseLinks.length - 1]];
    }
    // Always show prev
    links.push(baseLinks[0]);
    // First two
    for (let i = 1; i <= 2; i++) {
        const link = findLinkByLabel(baseLinks, String(i));
        links.push({
            url: link?.url,
            label: String(i),
            active: i === currentPage,
        });
    }
    // Ellipsis before
    if (currentPage > 4) {
        links.push({ url: undefined, label: '...', active: false });
    }
    // Pages around current
    for (let i = Math.max(3, currentPage - 1); i <= Math.min(lastPage - 2, currentPage + 1); i++) {
        if (i > 2 && i < lastPage - 1) {
            const link = findLinkByLabel(baseLinks, String(i));
            links.push({
                url: link?.url,
                label: String(i),
                active: i === currentPage,
            });
        }
    }
    // Ellipsis after
    if (currentPage < lastPage - 3) {
        links.push({ url: undefined, label: '...', active: false });
    }
    // Last two
    for (let i = lastPage - 1; i <= lastPage; i++) {
        const link = findLinkByLabel(baseLinks, String(i));
        links.push({
            url: link?.url,
            label: String(i),
            active: i === currentPage,
        });
    }
    // Next
    links.push(baseLinks[baseLinks.length - 1]);
    return links;
}

export default function Pagination({ links, currentPage, lastPage, className }: PaginationProps) {
    // Try to infer currentPage and lastPage if not provided
    let page = currentPage;
    let last = lastPage;
    if (!page || !last) {
        // Try to infer from links
        const numbered = links.filter(l => !isNaN(Number(l.label)));
        if (numbered.length > 0) {
            page = Number(numbered.find(l => l.active)?.label || 1);
            last = Number(numbered[numbered.length - 1]?.label || 1);
        } else {
            page = 1;
            last = 1;
        }
    }
    const smartLinks = buildSmartPaginationLinks(page, last, links);
    // Always show pagination controls, even for a single page or single record
    return (
        <nav aria-label="Pagination" className={cn('flex items-center gap-1', className)}>
            {smartLinks.map((link, key) => {
                // Previous Link
                if (key === 0) {
                    return (
                        <Link
                            key="prev"
                            href={link.url || ''}
                            className={cn(
                                'px-2.5 py-1.5 text-sm border rounded hover:bg-muted focus:border-primary flex items-center',
                                !link.url && 'bg-muted/50 text-muted-foreground cursor-not-allowed'
                            )}
                            aria-label="Go to previous page"
                            aria-disabled={!link.url}
                            tabIndex={!link.url ? -1 : 0}
                            preserveState
                            preserveScroll
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </Link>
                    )
                }
                // Next Link
                if (key === smartLinks.length - 1) {
                    return (
                        <Link
                            key="next"
                            href={link.url || ''}
                            className={cn(
                                'px-2.5 py-1.5 text-sm border rounded hover:bg-muted focus:border-primary flex items-center',
                                !link.url && 'bg-muted/50 text-muted-foreground cursor-not-allowed'
                            )}
                            aria-label="Go to next page"
                            aria-disabled={!link.url}
                            tabIndex={!link.url ? -1 : 0}
                            preserveState
                            preserveScroll
                        >
                            <ChevronRight className="h-4 w-4" />
                        </Link>
                    )
                }
                // Ellipsis
                if (link.label === '...') {
                    return (
                        <span
                            key={key}
                            className="px-2.5 py-1.5 text-sm text-muted-foreground"
                            aria-disabled="true"
                        >
                            <MoreHorizontal className="h-4 w-4" />
                        </span>
                    )
                }
                // Page Number Link
                return (
                    <Link
                        key={key}
                        href={link.url || ''}
                        className={cn(
                            'px-3.5 py-1.5 text-sm border rounded hover:bg-muted focus:border-primary',
                            link.active && 'bg-primary text-primary-foreground pointer-events-none',
                            // Only disable if no URL and not the current page
                            !link.url && !link.active && 'bg-muted/50 text-muted-foreground cursor-not-allowed'
                        )}
                        aria-current={link.active ? 'page' : undefined}
                        aria-label={`Go to page ${link.label}`}
                        preserveState
                        preserveScroll
                    >
                        {link.label}
                    </Link>
                )
            })}
        </nav>
    )
}
