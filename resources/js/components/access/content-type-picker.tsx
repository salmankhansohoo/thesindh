import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { ModernToggle } from '@/components/ui/modern-toggle';
import { useTranslation } from '@/contexts/LanguageContext';
import type { ContentTypeOption } from './types';

interface Props {
  contentTypes: ContentTypeOption[];
  /** null = every content type. */
  value: number[] | null;
  onChange: (value: number[] | null) => void;
  /** Off when the person editing is limited to some types themselves. */
  mayChooseAll?: boolean;
}

/** Which content types a role works in (module allocation, roles plan §5). */
export function ContentTypePicker({ contentTypes, value, onChange, mayChooseAll = true }: Props) {
  const { t } = useTranslation();
  const all = value === null;
  const selected = new Set(value ?? []);

  const toggle = (id: number, on: boolean) => {
    const next = new Set(selected);
    on ? next.add(id) : next.delete(id);
    onChange([...next].sort((a, b) => a - b));
  };

  return (
    <div className="space-y-4">
      {mayChooseAll && (
        <div className="flex items-center gap-3">
          <ModernToggle id="all-content-types" checked={all} onCheckedChange={(checked) => onChange(checked ? null : [])} />
          <Label htmlFor="all-content-types">
            {all ? t('admin.access.every_type', 'Works in every content type') : t('admin.access.only_ticked', 'Works only in the content types ticked below')}
          </Label>
        </div>
      )}
      {!all && (
        <>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {contentTypes.map((type) => (
              <label key={type.id} className="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-muted/50">
                <Checkbox checked={selected.has(type.id)} onCheckedChange={(checked) => toggle(type.id, checked === true)} />
                {type.name}
              </label>
            ))}
          </div>
          {selected.size === 0 && (
            <p className="text-sm text-amber-600 dark:text-amber-400">
              {t('admin.access.no_types_ticked', "No content types ticked: people with this role won't see any content.")}
            </p>
          )}
        </>
      )}
    </div>
  );
}
