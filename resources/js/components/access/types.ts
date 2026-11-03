export interface PermissionMatrixData {
  modules: { key: string; label: string; actions: string[] }[];
  actions: { key: string; label: string }[];
}

export interface AccessChange {
  id: number;
  actor: string | null;
  change: string;
  added: string[];
  removed: string[];
  at: string;
}

export interface ContentTypeOption {
  id: number;
  name: string;
}

export interface EffectiveAccess {
  super_admin: boolean;
  permissions: Record<string, { granted: boolean; sources: string[] }>;
  content_types: { all: boolean; allowed: number[] };
}

export interface UserContentTypeAllocation {
  id: number;
  content_type: string;
  effect: 'allow' | 'deny';
  expires_at: string | null;
}

export interface UserAccessProps {
  effective: EffectiveAccess;
  matrix: PermissionMatrixData;
  content_types: ContentTypeOption[];
  allocations: UserContentTypeAllocation[];
  changes: AccessChange[];
  can_manage: boolean;
}
