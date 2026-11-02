import { router } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { confirmDialog, promptDialog } from '@/components/confirm-dialog';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/contexts/LanguageContext';
import { usePermissions } from '@/hooks/usePermissions';

type LogName = 'audit' | 'login' | 'ai';

/**
 * "Delete old entries" for a log. Logs are kept until a Super Admin removes them, so only
 * Super Admins see it.
 */
export function LogCleanupButton({ log }: { log: LogName }) {
    const { t } = useTranslation();
    const { isSuperAdmin } = usePermissions();
    const [busy, setBusy] = useState(false);

    if (!isSuperAdmin) {
        return null;
    }

    const cleanUp = async () => {
        const days = await promptDialog({
            title: t('admin.logs.cleanup_title', 'Delete old entries'),
            description: t('admin.logs.cleanup_help', 'Entries older than this many days are deleted for good. Newer entries are kept.'),
            label: t('admin.logs.days', 'Days'),
            defaultValue: '365',
            confirmLabel: t('admin.dialogs.delete', 'Delete'),
        });

        if (days === null || !/^\d+$/.test(days.trim()) || Number(days) < 1) {
            return;
        }

        setBusy(true);
        router.delete(route('admin.settings.logs.purge', log), {
            data: { days: Number(days) },
            preserveScroll: true,
            onFinish: () => setBusy(false),
        });
    };

    return (
        <Button variant="outline" onClick={cleanUp} disabled={busy}>
            <Trash2 className="h-4 w-4" />
            {t('admin.logs.cleanup_title', 'Delete old entries')}
        </Button>
    );
}

/** Deletes one log entry after confirming. Super Admins only. */
export function DeleteLogEntryButton({ log, id }: { log: LogName; id: number }) {
    const { t } = useTranslation();
    const { isSuperAdmin } = usePermissions();

    if (!isSuperAdmin) {
        return null;
    }

    const remove = async () => {
        if (await confirmDialog({ description: t('admin.logs.delete_entry', 'Delete this entry for good?'), destructive: true })) {
            router.delete(route('admin.settings.logs.destroy', [log, id]), { preserveScroll: true });
        }
    };

    return (
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-red-600 hover:text-red-700" onClick={remove} aria-label={t('admin.dialogs.delete', 'Delete')}>
            <Trash2 className="h-4 w-4" />
        </Button>
    );
}
