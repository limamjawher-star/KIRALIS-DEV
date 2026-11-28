'use client';

import React, {
  createContext, useCallback, useContext, useEffect, useMemo,
  useSyncExternalStore,
} from 'react';
import type { SupportedLocale } from '@/lib/currency';
import { getDictionary, type Dictionary } from '@/lib/i18n/dictionaries';

export type ThemeMode = 'light' | 'dark';
const THEME_KEY = 'kiralis-theme';
const CHANGE_EVENT = 'kiralis-theme-changed';
const ENGLISH: SupportedLocale = 'en';

type AppPreferences = {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  locale: SupportedLocale;
  /** Legacy API compatibility; KIRALIS now intentionally supports English only. */
  setLocale: (locale: SupportedLocale) => void;
  dict: Dictionary;
};

const PreferencesContext = createContext<AppPreferences | null>(null);
const ENGLISH_DICTIONARY = getDictionary('en');

function subscribe(onChange: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}
function currentTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches
      ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}
export function AppPreferencesProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore<ThemeMode>(subscribe, currentTheme, () => 'light');
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
    try { window.localStorage.removeItem('kiralis-locale'); } catch {}
  }, [theme]);
  const setTheme = useCallback((next: ThemeMode) => {
    try { window.localStorage.setItem(THEME_KEY, next); } catch {}
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);
  const toggleTheme = useCallback(() =>
    setTheme(currentTheme() === 'dark' ? 'light' : 'dark'), [setTheme]);
  const setLocale = useCallback((_next: SupportedLocale) => {
    // Deliberately does nothing: remove old locale controls from the UI.
  }, []);
  const value = useMemo<AppPreferences>(() => ({
    theme, setTheme, toggleTheme, locale: ENGLISH,
    setLocale, dict: ENGLISH_DICTIONARY,
  }), [theme, setTheme, toggleTheme, setLocale]);
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}
export function useAppPreferences(): AppPreferences {
  const preferences = useContext(PreferencesContext);
  if (!preferences) throw new Error('AppPreferencesProvider is required.');
  return preferences;
}
