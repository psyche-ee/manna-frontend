import { Moon, Sun } from 'lucide-react';
import { cn } from '../lib/utils';
import { useTheme } from '../theme-context';
import { Button } from './ui/button';

export function ThemeToggle({ className }: { className?: string }) {
  const { preference, setTheme } = useTheme();
  const isDark = preference === 'dark';
  const Icon = isDark ? Sun : Moon;
  const label = isDark ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <Button
      variant="ghost"
      size="icon-lg"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      className={cn('text-muted-foreground', className)}
      aria-label={label}
      title={label}
    >
      <Icon className="size-5" />
    </Button>
  );
}
