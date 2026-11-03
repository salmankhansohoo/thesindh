import { Badge } from '@/components/ui/badge';
import { PermissionMatrix } from './permission-matrix';
import type { ContentTypeOption, EffectiveAccess as EffectiveAccessData, PermissionMatrixData } from './types';

interface Props {
  effective: EffectiveAccessData;
  matrix: PermissionMatrixData;
  contentTypes: ContentTypeOption[];
}

/** What this person may actually do, after roles, exceptions and expiry, and why (roles plan §9). */
export function EffectiveAccess({ effective, matrix, contentTypes }: Props) {
  const held = Object.entries(effective.permissions).filter(([, entry]) => entry.granted).map(([permission]) => permission);
  const sources = Object.fromEntries(Object.entries(effective.permissions).map(([permission, entry]) => [permission, entry.sources]));
  const allowedTypes = contentTypes.filter((type) => effective.content_types.allowed.includes(type.id));

  return (
    <div className="space-y-4">
      <div className="text-sm">
        <span className="font-medium">Content types: </span>
        {effective.content_types.all ? (
          <span className="text-muted-foreground">all of them</span>
        ) : allowedTypes.length === 0 ? (
          <span className="text-amber-600 dark:text-amber-400">none</span>
        ) : (
          <span className="inline-flex flex-wrap gap-1 align-middle">
            {allowedTypes.map((type) => (
              <Badge key={type.id} variant="secondary" className="text-xs">{type.name}</Badge>
            ))}
          </span>
        )}
      </div>
      {held.length === 0 ? (
        <p className="text-sm text-muted-foreground">This person can't do anything in the admin yet: give them a role.</p>
      ) : (
        <>
          <p className="text-xs text-muted-foreground">Hover a tick to see where it comes from. Under each module: the roles and exceptions that give it.</p>
          <PermissionMatrix matrix={matrix} value={held} sources={sources} />
        </>
      )}
    </div>
  );
}
