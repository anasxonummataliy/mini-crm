'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { flushSync } from 'react-dom';

type Theme = 'light' | 'dark';

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: (e?: React.MouseEvent<HTMLElement>) => void;
}

const THEME_STORAGE_KEY = 'webtexno_theme';
const ThemeContext = createContext<ThemeContextValue | null>(null);

function applyThemeClass(next: Theme) {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', next === 'dark');
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light');

  useEffect(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY) as Theme | null;
    const preferred: Theme =
      saved === 'dark' || saved === 'light'
        ? saved
        : window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light';
    setTheme(preferred);
    applyThemeClass(preferred);
  }, []);

  const toggleTheme = useCallback(
    (e?: React.MouseEvent<HTMLElement>) => {
      const next: Theme = theme === 'dark' ? 'light' : 'dark';
      const doc = document as Document & {
        startViewTransition?: (cb: () => void) => {
          ready: Promise<void>;
          finished: Promise<void>;
        };
      };

      if (!doc.startViewTransition) {
        setTheme(next);
        applyThemeClass(next);
        localStorage.setItem(THEME_STORAGE_KEY, next);
        return;
      }

      const rect = e?.currentTarget?.getBoundingClientRect();
      const x = e?.clientX ?? (rect ? rect.left + rect.width / 2 : window.innerWidth - 40);
      const y = e?.clientY ?? (rect ? rect.top + rect.height / 2 : 28);
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );

      const root = document.documentElement;
      root.style.setProperty('--vt-x', `${x}px`);
      root.style.setProperty('--vt-y', `${y}px`);
      root.style.setProperty('--vt-r', `${endRadius}px`);
      root.classList.add('theme-reveal');

      const transition = doc.startViewTransition(() => {
        flushSync(() => {
          setTheme(next);
          applyThemeClass(next);
          localStorage.setItem(THEME_STORAGE_KEY, next);
        });
      });

      void transition.finished.finally(() => {
        root.classList.remove('theme-reveal');
      });
    },
    [theme],
  );

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
