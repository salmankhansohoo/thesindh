import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/contexts/LanguageContext';
import type { AccessChange } from './types';

const FALLBACKS: Record<string, string> = {
  permissions: 'Permissions',
  allocation: 'Content types',
  roles: 'Role',
  exceptions: 'Exceptions',
};

/** Who changed what, newest first (roles plan §7). */
export function AccessChangeLog({ changes }: { changes: AccessChange[] }) {
  const { t } = useTranslation();

  if (changes.length === 0) {
    return <p className="text-sm text-muted-foreground">{t('admin.access.no_changes', 'No access changes recorded yet.')}</p>;
  }

  return (
    <ul className="space-y-3">
      {changes.map((change) => (
        <li key={change.id} className="rounded-md border p-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium">{t(`admin.access.change_${change.change}`, FALLBACKS[change.change] ?? change.change)}</span>
            <span className="text-xs text-muted-foreground">
              {change.actor ?? t('admin.access.system', 'System')} · {new Date(change.at.replace(' ', 'T')).toLocaleString()}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {change.added.map((item) => (
              <Badge key={`+${item}`} variant="outline" className="border-green-600/40 text-green-700 dark:text-green-400">
                + {item}
              </Badge>
            ))}
            {change.removed.map((item) => (
              <Badge key={`-${item}`} variant="outline" className="border-red-600/40 text-red-700 line-through dark:text-red-400">
                {item}
              </Badge>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}
