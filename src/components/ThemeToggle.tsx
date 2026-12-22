import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { THEME_COLOR_OPTIONS } from '../types/theme';
import { soundService } from '../services/sound';

interface ThemeToggleProps {
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className = '' }) => {
  const { color, isDark, openThemeModal, toggleMode } = useTheme();

  const activeColorOption =
    THEME_COLOR_OPTIONS.find((c) => c.id === color) || THEME_COLOR_OPTIONS[0];

  const handleClick = (e: React.MouseEvent) => {
    if (e.altKey || e.shiftKey) {
      openThemeModal();
      return;
    }
    soundService.playPop();
    toggleMode();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      onContextMenu={(e) => {
        e.preventDefault();
        openThemeModal();
      }}
      title={`${isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'} • Right-click or Shift+Click for palettes`}
      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className={`relative min-h-[38px] min-w-[38px] p-2 flex items-center justify-center rounded-xl border border-white/80 dark:border-white/10 bg-white/60 dark:bg-white/5 hover:bg-white/85 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 backdrop-blur-md transition-all cursor-pointer group active:scale-95 shadow-2xs ${className}`}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-amber-400 group-hover:rotate-45 transition-transform" />
      ) : (
        <Moon className="w-4 h-4 text-slate-700 group-hover:-rotate-12 transition-transform" />
      )}

      <span
        className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-slate-900 shadow-xs"
        style={{ backgroundColor: activeColorOption.primaryHex }}
      />
    </button>
  );
};
