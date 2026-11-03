import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useTranslation } from '@/contexts/LanguageContext';
import { router } from '@inertiajs/react';
import { useState } from 'react';

export interface WorkflowAction {
  to: string;
  needs_comment: boolean;
  needs_date: boolean;
}

export interface WorkflowTransition {
  id: number;
  from: string | null;
  to: string;
  locale: string | null;
  actor: string | null;
  comment: string | null;
  at: string | null;
}

export interface WorkflowData {
  status: string;
  published_at: string | null;
  actions: WorkflowAction[];
  transitions: WorkflowTransition[];
}

interface Props {
  workflow: WorkflowData;
  /** POST target for a move (admin.content-manager.collection.transition). */
  url: string;
}

/**
 * The editorial workflow of one entry (3.4.2): its status, the moves the server allows this person
 * to make, and who moved it when and why.
 */
export function WorkflowPanel({ workflow, url }: Props) {
  const { t } = useTranslation();
  const [comment, setComment] = useState('');
  const [scheduleAt, setScheduleAt] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const statusLabel = (status: string) => t(`admin.entries.status.${status}`, status);

  const move = (action: WorkflowAction) => {
    const missing: Record<string, string> = {};
    if (action.needs_comment && comment.trim() === '') {
      missing.comment = t('admin.entries.workflow.note_required', 'Say what needs to change.');
    }
    if (action.needs_date && scheduleAt === '') {
      missing.published_at = t('admin.entries.workflow.schedule_at', 'Publish on');
    }
    setErrors(missing);
    if (Object.keys(missing).length > 0) return;

    setBusy(action.to);
    router.post(
      url,
      { to: action.to, comment: comment.trim() || null, published_at: action.needs_date ? scheduleAt : null },
      {
        preserveScroll: true,
        onSuccess: () => setComment(''),
        onError: (serverErrors) => setErrors(serverErrors as Record<string, string>),
        onFinish: () => setBusy(null),
      },
    );
  };

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="border-b border-slate-200 bg-slate-50 p-3 sm:p-4 dark:border-slate-700 dark:bg-slate-800/50">
        <h3 className="text-xs font-semibold tracking-wide text-slate-900 uppercase dark:text-slate-100">{t('admin.entries.workflow.title', 'Workflow')}</h3>
      </div>
      <div className="space-y-3 p-3 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-slate-600 dark:text-slate-400">{t('admin.entries.workflow.current', 'Status')}</span>
          <Badge variant="secondary">{statusLabel(workflow.status)}</Badge>
        </div>

        {workflow.actions.length > 0 && (
          <>
            <div className="space-y-1">
              <Label htmlFor="workflow-note" className="text-xs">{t('admin.entries.workflow.note', 'Note (optional)')}</Label>
              <Textarea id="workflow-note" rows={2} value={comment} onChange={(e) => setComment(e.target.value)} className="text-sm" />
              {errors.comment && <p className="text-xs text-red-600 dark:text-red-400">{errors.comment}</p>}
            </div>
            {workflow.actions.some((action) => action.needs_date) && (
              <div className="space-y-1">
                <Label htmlFor="workflow-schedule" className="text-xs">{t('admin.entries.workflow.schedule_at', 'Publish on')}</Label>
                <Input id="workflow-schedule" type="datetime-local" value={scheduleAt} onChange={(e) => setScheduleAt(e.target.value)} className="text-sm" />
                {errors.published_at && <p className="text-xs text-red-600 dark:text-red-400">{errors.published_at}</p>}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {workflow.actions.map((action) => (
                <Button
                  key={action.to}
                  type="button"
                  size="sm"
                  variant={action.to === 'published' || action.to === 'approved' ? 'default' : 'outline'}
                  disabled={busy !== null}
                  onClick={() => move(action)}
                >
                  {busy === action.to ? '…' : t(`admin.entries.workflow.actions.${action.to}`, action.to)}
                </Button>
              ))}
            </div>
            {errors.to && <p className="text-xs text-red-600 dark:text-red-400">{errors.to}</p>}
          </>
        )}

        <div className="h-px bg-slate-200 dark:bg-slate-700" />
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">{t('admin.entries.workflow.history', 'History')}</p>
          {workflow.transitions.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('admin.entries.workflow.no_history', 'No moves yet.')}</p>
          ) : (
            <ul className="space-y-2">
              {workflow.transitions.map((transition) => (
                <li key={transition.id} className="text-xs">
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-medium text-slate-900 dark:text-slate-100">{statusLabel(transition.to)}</span>
                    {transition.locale && <Badge variant="outline" className="px-1 py-0 text-[10px] uppercase">{transition.locale}</Badge>}
                    {transition.actor && (
                      <span className="text-slate-500 dark:text-slate-400">{t('admin.entries.workflow.by', 'by :name', { name: transition.actor })}</span>
                    )}
                  </div>
                  {transition.at && <p className="text-slate-500 dark:text-slate-400">{new Date(transition.at).toLocaleString()}</p>}
                  {transition.comment && <p className="mt-0.5 whitespace-pre-line text-slate-700 dark:text-slate-300">{transition.comment}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
