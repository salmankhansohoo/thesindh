import { useEffect, useState, type ComponentType, type SVGProps } from 'react';
import type { LucideIcon, LucideProps } from 'lucide-react';
import { getCuratedLucideIcon } from '@/lib/curatedLucideIcons';
import { resolveLucideIconName } from '@/lib/lucideIconUtils';

type LucideIconComponent = ComponentType<SVGProps<SVGSVGElement> & { size?: string | number }>;

type DynamicLucideIconProps = LucideProps & {
  name?: string | null;
  fallback?: LucideIcon;
};

function LazyLucideIcon({ name, fallback: Fallback, ...props }: { name: string; fallback: LucideIcon } & LucideProps) {
  const [Icon, setIcon] = useState<LucideIconComponent | null>(null);

  useEffect(() => {
    let cancelled = false;

    import(/* @vite-ignore */ `lucide-react/dist/esm/icons/${name}.js`)
      .then((module) => {
        if (!cancelled) {
          setIcon(() => module.default as LucideIconComponent);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIcon(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [name]);

  const Component = Icon ?? Fallback;
  return <Component {...props} />;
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

  if (!resolved || !Fallback) {
    return Fallback ? <Fallback {...props} /> : null;
  }

  return <LazyLucideIcon name={resolved} fallback={Fallback} {...props} />;
}
