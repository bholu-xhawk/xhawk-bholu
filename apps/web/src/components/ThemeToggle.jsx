import React, { useEffect, useState } from 'react';
import {
  DARK_THEME,
  LIGHT_THEME,
  applyTheme,
  getStoredTheme,
  initializeTheme,
  persistTheme,
  subscribeToSystemThemeChange,
} from '../theme.js';

export default function ThemeToggle() {
  const [theme, setTheme] = useState(() => initializeTheme());
  const [hasExplicitTheme, setHasExplicitTheme] = useState(() => Boolean(getStoredTheme()));

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (hasExplicitTheme) {
      return undefined;
    }

    return subscribeToSystemThemeChange((nextTheme) => {
      applyTheme(nextTheme);
      setTheme(nextTheme);
    });
  }, [hasExplicitTheme]);

  const isDark = theme === DARK_THEME;
  const nextTheme = isDark ? LIGHT_THEME : DARK_THEME;

  function handleToggle() {
    persistTheme(nextTheme);
    applyTheme(nextTheme);
    setTheme(nextTheme);
    setHasExplicitTheme(true);
  }

  return (
    <button
      type="button"
      aria-label={`Switch to ${nextTheme} mode`}
      aria-pressed={isDark}
      onClick={handleToggle}
      className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-white dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 dark:focus:ring-blue-300 dark:focus:ring-offset-slate-950"
    >
      <span aria-hidden="true" className="mr-2">
        {isDark ? '🌙' : '☀️'}
      </span>
      {isDark ? 'Dark mode' : 'Light mode'}
    </button>
  );
}
