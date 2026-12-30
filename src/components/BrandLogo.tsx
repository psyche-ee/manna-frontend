import { useTheme } from '../theme-context';

export function BrandLogo({
  className,
  alt = 'ManNa',
}: {
  className?: string;
  alt?: string;
}) {
  const { resolvedTheme } = useTheme();
  return (
    <img
      src={resolvedTheme === 'dark' ? '/manna-dark.svg' : '/manna.svg'}
      alt={alt}
      className={className}
    />
  );
}
