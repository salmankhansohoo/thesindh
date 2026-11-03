import { confirmDialog } from '@/components/confirm-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useTranslation } from '@/contexts/LanguageContext';
import { router } from '@inertiajs/react';
import axios from 'axios';
import { useState } from 'react';
import { toast } from 'sonner';

export interface RevisionItem {
  id: number;
  number: number;
  status: string;
  author: string | null;
  note: string | null;
  is_autosave: boolean;
  is_current: boolean;
  at: string | null;
}

interface Change {
  scope: string;
  field: string;
  before: unknown;
  after: unknown;
}

interface Props {
  revisions: RevisionItem[];
  apiId: string;
  entryId: number;
  canRestore: boolean;
}

const show = (value: unknown): string => {
  if (value === null || value === undefined || value === '') return '—';
  const text = typeof value === 'string' ? value.replace(/<[^>]+>/g, ' ') : JSON.stringify(value);
  return text.length > 400 ? `${text.slice(0, 400)}…` : text;
};

/**
 * Every save of an entry (3.4.3): compare one with the current version field by field, or restore
 * it (which saves it as a new revision, so nothing is lost).
 */
export function RevisionsPanel({ revisions, apiId, entryId, canRestore }: Props) {
  const { t } = useTranslation();
  const [comparison, setComparison] = useState<{ from: number; to: number | null; changes: Change[] } | null>(null);
  const [loading, setLoading] = useState<number | null>(null);

  const compare = async (revision: RevisionItem) => {
    setLoading(revision.id);
    try {
      const { data } = await axios.get(route('admin.content-manager.collection.revisions.compare', [apiId, entryId, revision.id]));
      setComparison(data);
    } catch {
      toast.error(t('admin.entries.revisions.load_failed', 'Could not load the comparison.'));
    } finally {
      setLoading(null);
    }
  };

  const restore = async (revision: RevisionItem) => {
    const confirmed = await confirmDialog({
      title: t('admin.entries.revisions.restore', 'Restore'),
      description: t('admin.entries.revisions.restore_confirm', 'Restore revision :number? Its content becomes a new revision; nothing is lost.', { number: String(revision.number) }),
      confirmLabel: t('admin.entries.revisions.restore', 'Restore'),
    });
    if (confirmed) {
      router.post(route('admin.content-manager.collection.revisions.restore', [apiId, entryId, revision.id]), {}, { preserveScroll: true });
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="border-b border-slate-200 bg-slate-50 p-3 sm:p-4 dark:border-slate-700 dark:bg-slate-800/50">
        <h3 className="text-xs font-semibold tracking-wide text-slate-900 uppercase dark:text-slate-100">{t('admin.entries.revisions.title', 'Revisions')}</h3>
      </div>
      <div className="max-h-80 overflow-y-auto p-3 sm:p-4">
        {revisions.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">{t('admin.entries.revisions.empty', 'No revisions yet.')}</p>
        ) : (
          <ul className="space-y-3">
            {revisions.map((revision) => (
              <li key={revision.id} className="text-xs">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="font-medium text-slate-900 dark:text-slate-100">#{revision.number}</span>
                  {revision.is_current && <Badge variant="secondary" className="px-1 py-0 text-[10px]">{t('admin.entries.revisions.current', 'Current')}</Badge>}
                  {revision.is_autosave && <Badge variant="outline" className="px-1 py-0 text-[10px]">{t('admin.entries.revisions.autosave', 'Autosave')}</Badge>}
                  <span className="text-slate-500 dark:text-slate-400">{t(`admin.entries.status.${revision.status}`, revision.status)}</span>
                </div>
                <p className="text-slate-500 dark:text-slate-400">
                  {revision.author ?? '—'}
                  {revision.at && ` · ${new Date(revision.at).toLocaleString()}`}
                </p>
                {revision.note && <p className="text-slate-700 dark:text-slate-300">{revision.note}</p>}
                {!revision.is_current && (
                  <div className="mt-1 flex gap-2">
                    <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" disabled={loading !== null} onClick={() => compare(revision)}>
                      {loading === revision.id ? '…' : t('admin.entries.revisions.compare', 'Compare with current')}
                    </Button>
                    {canRestore && (
                      <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => restore(revision)}>
                        {t('admin.entries.revisions.restore', 'Restore')}
                      </Button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog open={comparison !== null} onOpenChange={(open) => !open && setComparison(null)}>
        <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {comparison && t('admin.entries.revisions.changes', 'Changes from revision :from to :to', { from: String(comparison.from), to: String(comparison.to ?? '') })}
            </DialogTitle>
          </DialogHeader>
          {comparison && comparison.changes.length === 0 && (
            <p className="text-sm text-muted-foreground">{t('admin.entries.revisions.no_changes', 'No differences.')}</p>
          )}
          <ul className="space-y-3">
            {comparison?.changes.map((change, index) => (
              <li key={index} className="rounded-md border p-3 text-sm">
                <div className="mb-2 flex items-center gap-2">
                  <span className="font-medium">{change.field}</span>
                  <Badge variant="outline" className="text-[10px] uppercase">
                    {change.scope === 'shared' ? t('admin.entries.revisions.shared', 'All languages') : change.scope}
                  </Badge>
                </div>
                <div className="grid gap-2 md:grid-cols-2">
                  <div className="rounded bg-red-50 p-2 text-red-900 dark:bg-red-950/40 dark:text-red-200">
                    <p className="mb-1 text-[10px] uppercase opacity-70">{t('admin.entries.revisions.before', 'Before')}</p>
                    <p className="break-words whitespace-pre-line" dir="auto">{show(change.before)}</p>
                  </div>
                  <div className="rounded bg-green-50 p-2 text-green-900 dark:bg-green-950/40 dark:text-green-200">
                    <p className="mb-1 text-[10px] uppercase opacity-70">{t('admin.entries.revisions.after', 'After')}</p>
                    <p className="break-words whitespace-pre-line" dir="auto">{show(change.after)}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </div>
  );
}
