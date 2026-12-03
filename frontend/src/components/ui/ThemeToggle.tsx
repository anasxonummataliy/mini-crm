'use client';

import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={(e) => toggleTheme(e)}
      className="btn-press inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-xs hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
      aria-label={isDark ? 'Kunduzgi rejimga o‘tish' : 'Tungi rejimga o‘tish'}
      title={isDark ? 'Kunduzgi rejim' : 'Tungi rejim'}
    >
      {isDark ? (
        <>
          <Sun key="sun" className="animate-mark-pop h-3.5 w-3.5 text-amber-400" />
          <span className="hidden sm:inline">Kunduzgi</span>
        </>
      ) : (
        <>
          <Moon key="moon" className="animate-mark-pop h-3.5 w-3.5 text-indigo-600" />
          <span className="hidden sm:inline">Tungi</span>
        </>
      )}
    </button>
  );
}
