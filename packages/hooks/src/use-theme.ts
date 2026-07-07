import { useCallback, useMemo, useEffect } from 'react';
import { useLocalStorage } from './use-local-storage.js';
import { useMediaQuery } from './use-media-query.js';
import type { Theme } from '@homelab/types';

export type ThemeMode = Theme;

const THEME_KEY = 'homelab-theme';

function applyTheme(mode: 'light' | 'dark') {
  const root = document.documentElement;
  root.classList.toggle('dark', mode === 'dark');
}

export function useTheme() {
  const [theme, setThemeValue] = useLocalStorage<ThemeMode>(THEME_KEY, 'system');
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)');

  const resolvedTheme: 'light' | 'dark' = useMemo(
    () => (theme === 'system' ? (prefersDark ? 'dark' : 'light') : theme),
    [theme, prefersDark]
  );

  useEffect(() => {
    applyTheme(resolvedTheme);
  }, [resolvedTheme]);

  const setTheme = useCallback(
    (newTheme: ThemeMode) => {
      setThemeValue(newTheme);
    },
    [setThemeValue]
  );

  const toggleTheme = useCallback(() => {
    const next = resolvedTheme === 'dark' ? 'light' : 'dark';
    setTheme(next);
  }, [resolvedTheme, setTheme]);

  return { theme, setTheme, toggleTheme, resolvedTheme };
}
