export const ACCOUNT_STATUS = {
    PENDING: 'pending',
    APPROVED: 'approved',
    REJECTED: 'rejected',
    SUSPENDED: 'suspended',
} as const;

export type AccountStatusValue = (typeof ACCOUNT_STATUS)[keyof typeof ACCOUNT_STATUS];

export const SUSPENDED_CONTENT_VISIBILITY = {
    VISIBLE: 'visible',
    HIDDEN: 'hidden',
} as const;

export type SuspendedContentVisibilityValue =
    (typeof SUSPENDED_CONTENT_VISIBILITY)[keyof typeof SUSPENDED_CONTENT_VISIBILITY];

export interface StatusOption {
    value: string;
    label: string;
    description: string;
    colorClass?: string;
}

export function accountStatusLabel(status?: string | null): string {
    switch (status) {
        case ACCOUNT_STATUS.PENDING:
            return 'Pending approval';
        case ACCOUNT_STATUS.APPROVED:
            return 'Approved';
        case ACCOUNT_STATUS.REJECTED:
            return 'Rejected';
        case ACCOUNT_STATUS.SUSPENDED:
            return 'Suspended';
        default:
            return 'Approved';
    }
}

export function suspendedContentVisibilityLabel(value?: string | null): string {
    switch (value) {
        case SUSPENDED_CONTENT_VISIBILITY.HIDDEN:
            return 'Hide publications';
        case SUSPENDED_CONTENT_VISIBILITY.VISIBLE:
        default:
            return 'Keep publications visible';
    }
}

export function accountStatusBadgeClass(status?: string | null): string {
    switch (status) {
        case ACCOUNT_STATUS.PENDING:
            return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300';
        case ACCOUNT_STATUS.REJECTED:
            return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
        case ACCOUNT_STATUS.SUSPENDED:
            return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300';
        case ACCOUNT_STATUS.APPROVED:
        default:
            return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
    }
}
