import { useEffect, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { bucketOf, loadIconBucket } from 'virtual:lucide-icon-loader';

type IconBucket = Record<string, LucideIcon>;

// Icons are bundled in small alphabetical buckets; each bucket is fetched once and kept in memory.
const loadedBuckets = new Map<number, IconBucket>();
const pendingBuckets = new Map<number, Promise<IconBucket>>();

/** The icon if its bucket is loaded, null if no such icon, undefined if not loaded yet. */
export function getLoadedLucideIcon(name: string): LucideIcon | null | undefined {
  const bucket = loadedBuckets.get(bucketOf(name));
  return bucket ? (bucket[name] ?? null) : undefined;
}

export function loadLucideIcon(name: string): Promise<LucideIcon | null> {
  const key = bucketOf(name);
  let pending = pendingBuckets.get(key);

  if (!pending) {
    pending = loadIconBucket(key).then((module) => {
      loadedBuckets.set(key, module.default);
      return module.default;
    });
    pending.catch(() => pendingBuckets.delete(key));
    pendingBuckets.set(key, pending);
  }

  return pending.then((bucket) => bucket[name] ?? null);
}

/** Resolves a kebab-case lucide name; undefined while its bucket is loading. */
export function useLucideIcon(name: string): LucideIcon | null | undefined {
  const [icon, setIcon] = useState<LucideIcon | null | undefined>(() => getLoadedLucideIcon(name));

  useEffect(() => {
    const loaded = getLoadedLucideIcon(name);
    if (loaded !== undefined) {
      setIcon(() => loaded);
      return;
    }

    let cancelled = false;
    setIcon(undefined);
    loadLucideIcon(name)
      .then((resolved) => !cancelled && setIcon(() => resolved))
      .catch(() => !cancelled && setIcon(null));

    return () => {
      cancelled = true;
    };
  }, [name]);

  return icon;
}
