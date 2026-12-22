import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';
import { ThemeColor, ThemeMode, ThemeSettings } from '../types/theme';

interface ThemeContextType {
  mode: ThemeMode;
  color: ThemeColor;
  isDark: boolean;
  setMode: (mode: ThemeMode) => void;
  setColor: (color: ThemeColor) => void;
  toggleMode: () => void;
  isThemeModalOpen: boolean;
  openThemeModal: () => void;
  closeThemeModal: () => void;
}

const STORAGE_KEY = 'clarity_theme_settings';

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function getInitialSettings(): ThemeSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const validModes: ThemeMode[] = ['light', 'dark', 'system'];
      const validColors: ThemeColor[] = ['gold', 'platinum', 'violet', 'ocean', 'emerald', 'sunset'];
      return {
        mode: validModes.includes(parsed.mode) ? parsed.mode : 'dark',
        color: validColors.includes(parsed.color) ? parsed.color : 'gold',
      };
    }
  } catch (err) {
    console.warn('Failed to parse theme settings from localStorage:', err);
  }
  return { mode: 'dark', color: 'gold' };
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<ThemeSettings>(getInitialSettings);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);

  // Listen to system dark mode preference changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => {
      setSystemPrefersDark(e.matches);
    };
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);

  const isDark = useMemo(() => {
    if (settings.mode === 'dark') return true;
    if (settings.mode === 'light') return false;
    return systemPrefersDark;
  }, [settings.mode, systemPrefersDark]);

  // Apply DOM attributes & update meta theme-color
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;

    // Dark class on <html>
    if (isDark) {
      root.classList.add('dark');
      root.setAttribute('data-theme-mode', 'dark');
    } else {
      root.classList.remove('dark');
      root.setAttribute('data-theme-mode', 'light');
    }

    // Color theme attribute
    root.setAttribute('data-theme-color', settings.color);

    // Update <meta name="theme-color">
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      const darkBg = '#0b0f19';
      const colorMap: Record<ThemeColor, string> = {
        gold: isDark ? '#09090b' : '#d97706',
        platinum: isDark ? '#080c14' : '#0284c7',
        violet: isDark ? darkBg : '#7c3aed',
        ocean: isDark ? darkBg : '#2563eb',
        emerald: isDark ? darkBg : '#059669',
        sunset: isDark ? darkBg : '#e11d48',
      };
      metaThemeColor.setAttribute('content', colorMap[settings.color] || '#7c3aed');
    }

    // Persist to localStorage
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (e) {
      console.warn('Failed to save theme settings to localStorage:', e);
    }
  }, [settings, isDark]);

  const setMode = useCallback((mode: ThemeMode) => {
    setSettings((prev) => ({ ...prev, mode }));
  }, []);

  const setColor = useCallback((color: ThemeColor) => {
    setSettings((prev) => ({ ...prev, color }));
  }, []);

  const toggleMode = useCallback(() => {
    setSettings((prev) => {
      const nextMode: ThemeMode = isDark ? 'light' : 'dark';
      return { ...prev, mode: nextMode };
    });
  }, [isDark]);

  const openThemeModal = useCallback(() => setIsThemeModalOpen(true), []);
  const closeThemeModal = useCallback(() => setIsThemeModalOpen(false), []);

  const value = useMemo(
    () => ({
      mode: settings.mode,
      color: settings.color,
      isDark,
      setMode,
      setColor,
      toggleMode,
      isThemeModalOpen,
      openThemeModal,
      closeThemeModal,
    }),
    [settings.mode, settings.color, isDark, setMode, setColor, toggleMode, isThemeModalOpen, openThemeModal, closeThemeModal]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
