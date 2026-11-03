import { Checkbox } from '@/components/ui/checkbox';
import { useTranslation } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';
import { Check, Minus } from 'lucide-react';
import type { PermissionMatrixData } from './types';

type CheckedState = boolean | 'indeterminate';

interface Props {
  matrix: PermissionMatrixData;
  value: string[];
  onChange?: (value: string[]) => void;
  /** Permissions the person editing may hand out; others can be removed but not added. */
  grantable?: string[];
  /** Read-only mode: where each permission comes from, shown on hover and under the module name. */
  sources?: Record<string, string[]>;
}

/** Module and action names, translated where the language file has them. */
export function useAccessLabels() {
  const { t } = useTranslation();

  return {
    module: (key: string, fallback: string) => t(`admin.access.modules.${key}`, fallback),
    action: (key: string, fallback: string) => t(`admin.access.actions.${key}`, fallback),
  };
}

/**
 * Modules (rows) × actions (columns). Cells for actions a module doesn't have are empty. Row and
 * column headers select or clear everything in them.
 */
export function PermissionMatrix({ matrix, value, onChange, grantable, sources }: Props) {
  const { t } = useTranslation();
  const labels = useAccessLabels();
  const readOnly = !onChange;
  const held = new Set(value);
  const usedActions = matrix.actions.filter((action) => matrix.modules.some((module) => module.actions.includes(action.key)));
  const mayAdd = (permission: string) => !grantable || grantable.includes(permission) || held.has(permission);

  const stateOf = (permissions: string[]): CheckedState => {
    const count = permissions.filter((permission) => held.has(permission)).length;
    return count === 0 ? false : count === permissions.length ? true : 'indeterminate';
  };

  const setMany = (permissions: string[], on: boolean) => {
    const next = new Set(held);
    permissions.forEach((permission) => (on ? mayAdd(permission) && next.add(permission) : next.delete(permission)));
    onChange?.([...next].sort());
  };

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead className="bg-muted/50">
          <tr>
            <th className="sticky start-0 z-10 bg-muted/50 px-3 py-2 text-start font-medium">{t('admin.access.module', 'Module')}</th>
            {usedActions.map((action) => {
              const column = matrix.modules.filter((module) => module.actions.includes(action.key)).map((module) => `${module.key}.${action.key}`);
              const actionLabel = labels.action(action.key, action.label);
              return (
                <th key={action.key} className="px-2 py-2 text-center text-xs font-medium whitespace-nowrap">
                  {readOnly ? (
                    actionLabel
                  ) : (
                    <label className="flex cursor-pointer flex-col items-center gap-1">
                      <span>{actionLabel}</span>
                      <Checkbox
                        checked={stateOf(column)}
                        onCheckedChange={(checked) => setMany(column, checked === true)}
                        aria-label={t('admin.access.all_modules_action', 'All modules: :action', { action: actionLabel })}
                      />
                    </label>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {matrix.modules.map((module) => {
            const row = module.actions.map((action) => `${module.key}.${action}`);
            const moduleLabel = labels.module(module.key, module.label);
            const rowSources = sources ? [...new Set(row.flatMap((permission) => sources[permission] ?? []))] : [];
            return (
              <tr key={module.key} className="border-t">
                <th scope="row" className="sticky start-0 z-10 bg-background px-3 py-2 text-start font-normal">
                  {readOnly ? (
                    <div>
                      <span className="font-medium">{moduleLabel}</span>
                      {rowSources.length > 0 && <p className="text-xs text-muted-foreground">{rowSources.join(' · ')}</p>}
                    </div>
                  ) : (
                    <label className="flex cursor-pointer items-center gap-2">
                      <Checkbox
                        checked={stateOf(row)}
                        onCheckedChange={(checked) => setMany(row, checked === true)}
                        aria-label={t('admin.access.module_all_actions', ':module: all actions', { module: moduleLabel })}
                      />
                      <span className="font-medium whitespace-nowrap">{moduleLabel}</span>
                    </label>
                  )}
                </th>
                {usedActions.map((action) => {
                  const permission = `${module.key}.${action.key}`;
                  if (!module.actions.includes(action.key)) {
                    return <td key={action.key} className="bg-muted/20" />;
                  }
                  const on = held.has(permission);
                  const cellLabel = t('admin.access.cell', ':module: :action', { module: moduleLabel, action: labels.action(action.key, action.label) });
                  return (
                    <td
                      key={action.key}
                      className="px-2 py-2 text-center"
                      title={sources ? (sources[permission] ?? []).join('\n') || t('admin.access.not_held', 'Not held') : undefined}
                    >
                      {readOnly ? (
                        on ? (
                          <Check className="mx-auto h-4 w-4 text-green-600 dark:text-green-400" aria-label={cellLabel} />
                        ) : (
                          <Minus className="mx-auto h-4 w-4 text-muted-foreground/50" aria-label={`${cellLabel} (${t('admin.access.not_held', 'Not held')})`} />
                        )
                      ) : (
                        <Checkbox
                          checked={on}
                          disabled={!mayAdd(permission)}
                          onCheckedChange={(checked) => setMany([permission], checked === true)}
                          aria-label={cellLabel}
                          className={cn(!mayAdd(permission) && 'opacity-30')}
                        />
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
