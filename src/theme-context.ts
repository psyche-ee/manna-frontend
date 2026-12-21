import { createContext, useContext } from 'react';

export type ThemePreference = 'light' | 'dark';

export type ThemeContextValue = {
  preference: ThemePreference;
  resolvedTheme: ThemePreference;
  setTheme: (preference: ThemePreference) => void;
};

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used inside a ThemeProvider');
  return value;
}
