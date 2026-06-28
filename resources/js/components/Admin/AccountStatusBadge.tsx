import { Badge } from '@/components/ui/badge';
import {
    accountStatusBadgeClass,
    accountStatusLabel,
    ACCOUNT_STATUS,
    type AccountStatusValue,
    suspendedContentVisibilityLabel,
    SUSPENDED_CONTENT_VISIBILITY,
} from '@/constants/userAccount';

interface Props {
    status?: string | null;
    contentVisibility?: string | null;
    showContentVisibility?: boolean;
}

export function AccountStatusBadge({ status, contentVisibility, showContentVisibility = false }: Props) {
    if (!status || status === ACCOUNT_STATUS.APPROVED) {
        return null;
    }

    return (
        <div className="flex flex-wrap items-center gap-1">
            <Badge variant="outline" className={`text-xs rounded-full ${accountStatusBadgeClass(status)}`}>
                {accountStatusLabel(status)}
            </Badge>
            {showContentVisibility &&
                (status === ACCOUNT_STATUS.SUSPENDED || status === ACCOUNT_STATUS.REJECTED) &&
                contentVisibility && (
                    <Badge variant="secondary" className="text-xs rounded-full">
                        {suspendedContentVisibilityLabel(contentVisibility)}
                    </Badge>
                )}
        </div>
    );
}

export function isRestrictedAccountStatus(status?: string | null): status is AccountStatusValue {
    return status === ACCOUNT_STATUS.PENDING
        || status === ACCOUNT_STATUS.REJECTED
        || status === ACCOUNT_STATUS.SUSPENDED;
}

export { SUSPENDED_CONTENT_VISIBILITY };
