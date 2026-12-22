import React, { useEffect, useRef } from 'react';
import { X, Sun, Moon, Monitor, Check, Palette, Sparkles, Crown } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { THEME_COLOR_OPTIONS, ThemeMode } from '../types/theme';
import { soundService } from '../services/sound';

interface ThemeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ThemeModal: React.FC<ThemeModalProps> = ({ isOpen, onClose }) => {
  const { mode, color, isDark, setMode, setColor } = useTheme();
  const modalRef = useRef<HTMLDivElement>(null);

  // Close on ESC
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const modeOptions: { id: ThemeMode; label: string; icon: React.ReactNode; desc: string }[] = [
    {
      id: 'light',
      label: 'Light',
      icon: <Sun className="w-4 h-4 text-amber-500" />,
      desc: 'Crisp daylight clarity',
    },
    {
      id: 'dark',
      label: 'Dark',
      icon: <Moon className="w-4 h-4 text-violet-400" />,
      desc: 'Obsidian & neon contrast',
    },
    {
      id: 'system',
      label: 'System',
      icon: <Monitor className="w-4 h-4 text-slate-400" />,
      desc: 'Follows OS preference',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="theme-modal-title"
    >
      <div
        ref={modalRef}
        className="glass-panel w-full max-w-lg rounded-3xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center border border-violet-200/60 shadow-2xs">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h2 id="theme-modal-title" className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                Appearance & Theme
              </h2>
              <p className="text-xs text-slate-500">Customize display mode and accent colors</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close theme modal"
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* VIP Lounge Quick Preset Banner */}
          <div className="relative overflow-hidden rounded-2xl p-4 border border-amber-400/50 bg-gradient-to-r from-slate-950 via-stone-900 to-amber-950 text-white shadow-lg">
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-amber-400/20 text-amber-300 border border-amber-400/40">
                  <Crown className="w-3 h-3 text-amber-400" />
                  <span>VIP Signature Edition</span>
                </div>
                <p className="text-sm font-extrabold tracking-tight text-amber-100">
                  24K Obsidian & Imperial Gold Lounge
                </p>
                <p className="text-[11px] text-amber-200/75">
                  One-click executive dark suite with brushed gold accents & 3D specular glow.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMode('dark');
                  setColor('gold');
                  soundService.playSuccess();
                }}
                className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold text-stone-950 bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 hover:brightness-110 shadow-md cursor-pointer active:scale-95 transition-all"
              >
                <Crown className="w-3.5 h-3.5" />
                <span>{mode === 'dark' && color === 'gold' ? 'VIP Active ✓' : 'Activate VIP Gold'}</span>
              </button>
            </div>
          </div>

          {/* 1. Mode Switcher */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <span>Display Mode</span>
            </label>
            <div className="grid grid-cols-3 gap-2.5 p-1.5 glass-subcard rounded-2xl">
              {modeOptions.map((opt) => {
                const isActive = mode === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => setMode(opt.id)}
                    className={`flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-xl text-xs font-semibold transition-all cursor-pointer select-none active:scale-95 ${
                      isActive
                        ? 'glass-btn-primary font-bold'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      {opt.icon}
                      <span className="font-bold">{opt.label}</span>
                    </div>
                    <span
                      className={`text-[10px] font-normal hidden sm:inline ${
                        isActive ? 'text-white/80' : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {opt.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Color Palettes */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Color Palette</span>
              </label>
              <span className="text-[11px] font-medium text-slate-400">
                Applied across all views & boards
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {THEME_COLOR_OPTIONS.map((themeOpt) => {
                const isSelected = color === themeOpt.id;
                return (
                  <button
                    key={themeOpt.id}
                    onClick={() => setColor(themeOpt.id)}
                    className={`relative p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between group active:scale-98 ${
                      isSelected
                        ? 'border-violet-600 dark:border-violet-400 ring-2 ring-violet-500/30 bg-violet-50/50 dark:bg-violet-950/30 shadow-sm'
                        : 'border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/40 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2.5">
                        {/* Gradient preview circle */}
                        <div
                          className="w-7 h-7 rounded-full shadow-inner flex items-center justify-center shrink-0 border border-white/40 ring-2 ring-black/5"
                          style={{
                            background: `linear-gradient(135deg, ${themeOpt.gradientHex[0]}, ${themeOpt.gradientHex[1]})`,
                          }}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-bold text-slate-900 group-hover:text-violet-600 transition-colors">
                              {themeOpt.name}
                            </p>
                            {themeOpt.isVip && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-full text-[9px] font-extrabold uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300">
                                <Crown className="w-2.5 h-2.5 text-amber-600" />
                                VIP
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] font-medium text-slate-500">
                            {themeOpt.subtitle}
                          </p>
                        </div>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-500 leading-relaxed mb-3">
                      {themeOpt.description}
                    </p>

                    {/* Palette swatches preview */}
                    <div className="flex items-center gap-1.5 mt-auto pt-2 border-t border-slate-200/60">
                      <div
                        className="h-2 w-8 rounded-full"
                        style={{ backgroundColor: themeOpt.primaryHex }}
                      />
                      <div
                        className="h-2 w-5 rounded-full opacity-60"
                        style={{ backgroundColor: themeOpt.primaryHex }}
                      />
                      <div
                        className="h-2 w-3 rounded-full opacity-30"
                        style={{ backgroundColor: themeOpt.primaryHex }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Live Preview Card */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
              <span>Live Theme Preview</span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600">
                {isDark ? 'Dark Mode' : 'Light Mode'} • {color.toUpperCase()}
              </span>
            </div>

            <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-xs flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-3 h-3 rounded-full bg-violet-600 shrink-0 shadow-xs" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    Master key milestones
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    High impact • Top focus
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-violet-50 text-violet-700 border border-violet-200">
                  Active
                </span>
                <button
                  type="button"
                  className="px-3 py-1.5 text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 rounded-lg shadow-xs transition-colors"
                >
                  Action
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200/80 bg-slate-50/50 flex items-center justify-between">
          <button
            onClick={() => {
              setMode('system');
              setColor('violet');
            }}
            className="text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
          >
            Reset to default
          </button>
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 rounded-xl transition-all cursor-pointer shadow-xs active:scale-95"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
