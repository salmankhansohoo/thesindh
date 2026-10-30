import type { LucideIcon, LucideProps } from 'lucide-react';
import { getCuratedLucideIcon } from '@/lib/curatedLucideIcons';
import { useLucideIcon } from '@/lib/lucideIconLoader';
import { resolveLucideIconName } from '@/lib/lucideIconUtils';

type DynamicLucideIconProps = LucideProps & {
  name?: string | null;
  fallback?: LucideIcon;
};

function LazyLucideIcon({ name, fallback: Fallback, ...props }: { name: string; fallback?: LucideIcon } & LucideProps) {
  const Icon = useLucideIcon(name) ?? Fallback;
  return Icon ? <Icon {...props} /> : null;
}

export default function DynamicLucideIcon({
  name,
  fallback: Fallback,
  ...props
}: DynamicLucideIconProps) {
  const resolved = resolveLucideIconName(name);
  const curated = getCuratedLucideIcon(name);

  if (curated) {
    const Icon = curated;
    return <Icon {...props} />;
  }

  if (!resolved) {
    return Fallback ? <Fallback {...props} /> : null;
  }

  return <LazyLucideIcon name={resolved} fallback={Fallback} {...props} />;
}
