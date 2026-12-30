import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ThemeContext, type ThemePreference } from './theme-context';

const STORAGE_KEY = 'manna-theme';

function readPreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
    // Treat a legacy "system" value using the current OS setting, then save an explicit choice on next toggle.
    if (stored === 'system') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
  } catch {
    // Storage or matchMedia can be unavailable; fall back to light.
  }
  return 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState<ThemePreference>(readPreference);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', preference === 'dark');
    root.style.colorScheme = preference;

    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      'content',
      preference === 'dark' ? '#141414' : '#171717',
    );

    const favicon = document.getElementById('favicon');
    if (favicon) {
      favicon.setAttribute('href', preference === 'dark' ? '/logo-dark.svg' : '/logo.svg');
    }
  }, [preference]);

  const setTheme = useCallback((value: ThemePreference) => {
    setPreference(value);
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // Storage can be unavailable in private browsing; the theme still applies for this session.
    }
  }, []);

  const value = useMemo(
    () => ({ preference, resolvedTheme: preference, setTheme }),
    [preference, setTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
