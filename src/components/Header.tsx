import React, { useState, useRef, useEffect } from 'react';
import {
  Plus,
  Download,
  Upload,
  Trash2,
  MoreHorizontal,
  LayoutDashboard,
  CalendarDays,
  StickyNote,
  BookOpen,
  BarChart3,
  Menu,
  X,
  Palette,
  Image as ImageIcon,
  Play,
  Pause,
  Timer,
  Search,
  Volume2,
  VolumeX,
  Sun,
  Wallet,
  Sparkles,
  ChevronDown,
} from 'lucide-react';
import { soundService } from '../services/sound';
import { RoadLogo } from './RoadLogo';
import { ThemeToggle } from './ThemeToggle';
import { StorageButton } from './StorageGate';
import { useTheme } from '../context/ThemeContext';

const EthiopianFlag: React.FC<{ className?: string }> = ({ className = 'w-5 h-3.5' }) => (
  <svg
    viewBox="0 0 36 24"
    role="img"
    aria-label="Ethiopian flag"
    className={`shrink-0 rounded-[3px] shadow-2xs ring-1 ring-black/10 dark:ring-white/20 ${className}`}
  >
    <rect width="36" height="8" y="0" fill="#078930" />
    <rect width="36" height="8" y="8" fill="#FCDD09" />
    <rect width="36" height="8" y="16" fill="#DA121A" />
    <circle cx="18" cy="12" r="5.6" fill="#0F47AF" />
    <polygon
      points="18,7.6 19.25,11.15 22.95,11.2 19.98,13.45 21.08,16.98 18,14.85 14.92,16.98 16.02,13.45 13.05,11.2 16.75,11.15"
      fill="none"
      stroke="#FCDD09"
      strokeWidth="0.95"
      strokeLinejoin="round"
    />
  </svg>
);

export type ActiveAppView = 'today' | 'calendar' | 'board' | 'notes' | 'books' | 'gallery' | 'finance' | 'analytics';

interface HeaderProps {
  activeView: ActiveAppView;
  onViewChange: (view: ActiveAppView) => void;
  onNewTask: () => void;
  onNewNote: () => void;
  onNewBook?: () => void;
  onNewGalleryItem?: () => void;
  onOpenInstall: () => void;
  onExportData?: () => void;
  onImportData?: (file: File) => void;
  onClearCompleted?: () => void;
  onClearAll?: () => void;
  onClearAllNotes?: () => void;
  onClearAllBooks?: () => void;
  onClearAllGallery?: () => void;
  doneCount?: number;
  totalTasksCount?: number;
  notesCount?: number;
  todayCount?: number;
  booksCount?: number;
  galleryCount?: number;
  onOpenWeeklyReview?: () => void;
  isInstallable?: boolean;
  onOpenCommandPalette?: () => void;
  activeFocus?: {
    taskTitle: string;
    formattedTime: string;
    isRunning: boolean;
    isFinished: boolean;
    onOpen: () => void;
    onToggle: () => void;
  } | null;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onViewChange,
  onNewTask,
  onNewNote,
  onNewBook,
  onOpenInstall,
  onExportData,
  onImportData,
  onClearCompleted,
  onClearAll,
  onClearAllNotes,
  onClearAllBooks,
  doneCount = 0,
  totalTasksCount = 0,
  notesCount = 0,
  todayCount: _todayCount = 0,
  booksCount = 0,
  galleryCount = 0,
  onOpenWeeklyReview,
  onNewGalleryItem,
  onClearAllGallery,
  isInstallable = false,
  onOpenCommandPalette,
  activeFocus = null,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMobileMoreOpen, setIsMobileMoreOpen] = useState(false);
  const [isMoreViewsOpen, setIsMoreViewsOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem('lomi_nav_more_open') === '1';
    } catch {
      return false;
    }
  });
  const [soundEnabled, setSoundEnabled] = useState(() => soundService.isEnabled());
  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { color, isDark, openThemeModal } = useTheme();

  // Close more menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
        setIsMobileMoreOpen(false);
        menuRef.current?.querySelector('button')?.focus();
      }
    };
    if (isMenuOpen || isMobileMoreOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isMenuOpen, isMobileMoreOpen]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onImportData) {
      onImportData(file);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setIsMenuOpen(false);
    setIsMobileMoreOpen(false);
  };

  const navItems = [
    {
      id: 'today' as ActiveAppView,
      label: 'Today',
      icon: <Sun className="w-4 h-4 shrink-0 text-amber-500" />,
      badge: _todayCount > 0 ? _todayCount : null,
      badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
    },
    {
      id: 'board' as ActiveAppView,
      label: 'Board',
      icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'calendar' as ActiveAppView,
      label: 'Calendar',
      icon: <CalendarDays className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'finance' as ActiveAppView,
      label: 'Finance',
      icon: <Wallet className="w-4 h-4 shrink-0 text-emerald-600" />,
    },
    {
      id: 'notes' as ActiveAppView,
      label: 'Notes',
      icon: <StickyNote className="w-4 h-4 shrink-0 text-amber-600" />,
      badge: notesCount > 0 ? notesCount : null,
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    },
  ];

  // Secondary views tucked into the "More" menu (MVP: keep the main menu focused)
  const moreNavItems: typeof navItems = [
    {
      id: 'books' as ActiveAppView,
      label: 'Books',
      icon: <BookOpen className="w-4 h-4 shrink-0 text-blue-600" />,
      badge: booksCount > 0 ? booksCount : null,
      badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
    },
    {
      id: 'gallery' as ActiveAppView,
      label: 'Gallery',
      icon: <ImageIcon className="w-4 h-4 shrink-0 text-pink-600" />,
      badge: galleryCount > 0 ? galleryCount : null,
      badgeClass: 'bg-pink-100 text-pink-800 border-pink-200',
    },
    {
      id: 'analytics' as ActiveAppView,
      label: 'Analytics',
      icon: <BarChart3 className="w-4 h-4 shrink-0 text-emerald-600" />,
    },
  ];

  const isMoreViewActive = moreNavItems.some((item) => item.id === activeView);
  const showMoreViews = isMoreViewsOpen || isMoreViewActive;

  const toggleMoreViews = () => {
    setIsMoreViewsOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('lomi_nav_more_open', next ? '1' : '0');
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const renderNavButton = (item: (typeof navItems)[number]) => {
    const isActive = activeView === item.id;
    return (
      <button
        key={item.id}
        onClick={() => onViewChange(item.id)}
        aria-current={isActive ? 'page' : undefined}
        className={`workspace-nav-link group/nav relative flex items-center gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap active:scale-98 ${
          isActive
            ? 'bg-violet-50 text-violet-700 font-bold shadow-2xs ring-1 ring-violet-200/80'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 hover:translate-x-0.5'
        }`}
      >
        <span className="inline-flex transition-transform duration-300 group-hover/nav:scale-110 group-hover/nav:-rotate-6">{item.icon}</span>
        <span>{item.label}</span>
        {item.badge !== undefined && item.badge !== null && (
          <span
            className={`px-1.5 py-0.2 text-[10px] font-mono font-bold rounded-full border ${
              item.badgeClass || 'bg-slate-200/80 text-slate-700 border-slate-300/60'
            } hidden lg:inline-block`}
          >
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  const handlePrimaryCreate = () => {
    if (activeView === 'gallery' && onNewGalleryItem) {
      onNewGalleryItem();
    } else if (activeView === 'books' && onNewBook) {
      onNewBook();
    } else if (activeView === 'notes') {
      onNewNote();
    } else {
      onNewTask();
    }
  };

  const primaryCreateLabel =
    activeView === 'gallery'
      ? 'Save Image'
      : activeView === 'books'
      ? 'Add Book'
      : activeView === 'notes'
      ? 'New Note'
      : 'New Task';

  return (
    <>
      <header className="workspace-header">
        <a href="#main-content" className="skip-link">Skip to content</a>
        <div className="workspace-header-inner">
          {/* Brand & Navigation */}
          <div className="workspace-navigation flex items-center lg:block gap-4">
            {/* Brand */}
            <div
              onClick={() => onViewChange('board')}
              role="button"
              tabIndex={0}
              aria-label="Go to Kivo board"
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onViewChange('board');
                }
              }}
              className="workspace-brand flex items-center gap-2.5 shrink-0 cursor-pointer group select-none"
            >
              <RoadLogo size={34} className="group-hover:scale-105 transition-transform drop-shadow-xs" />
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base sm:text-lg font-black tracking-[-0.03em] text-slate-950 leading-none">
                    Kivo
                  </h1>
                  <EthiopianFlag className="w-[20px] h-[13px] mt-0.5" />
                </div>
                <p className="text-xs text-slate-500 leading-none mt-1.5 hidden lg:block">
                  Personal Flow Workspace
                </p>
              </div>
            </div>

            {/* Navigation Bar - Tablet & Desktop */}
            <nav aria-label="Primary navigation" className="workspace-nav hidden md:flex">
              {navItems.map(renderNavButton)}

              {/* "More" toggle for secondary views */}
              <button
                type="button"
                onClick={toggleMoreViews}
                aria-expanded={showMoreViews}
                className={`workspace-nav-link flex items-center gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap lg:mt-2 ${
                  isMoreViewActive && !isMoreViewsOpen
                    ? 'text-violet-700'
                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <MoreHorizontal className="w-4 h-4 shrink-0" />
                <span>More</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 ml-auto transition-transform duration-200 ${
                    showMoreViews ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {showMoreViews && moreNavItems.map(renderNavButton)}
            </nav>
          </div>

          {/* Hidden file input for import */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Right Actions */}
          <div className="workspace-actions flex items-center gap-2 shrink-0">
            {activeFocus && (
              <div className="workspace-focus-pill flex items-center justify-between gap-2 bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/60 rounded-xl px-2.5 py-1.5 shadow-2xs min-w-0">
                <button
                  type="button"
                  onClick={activeFocus.onOpen}
                  title={`Open Focus Mode: ${activeFocus.taskTitle}`}
                  className="flex-1 min-w-0 flex items-center gap-1.5 text-xs font-mono font-bold text-purple-700 dark:text-purple-300 hover:text-purple-900 dark:hover:text-white cursor-pointer"
                >
                  <Timer className={`w-3.5 h-3.5 shrink-0 ${activeFocus.isRunning ? 'animate-pulse' : ''}`} />
                  <span className="shrink-0">{activeFocus.isFinished ? 'Done!' : activeFocus.formattedTime}</span>
                  <span className="hidden lg:inline truncate font-sans font-medium text-[11px] text-slate-600 dark:text-slate-300">
                    · {activeFocus.taskTitle}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={activeFocus.onToggle}
                  title={activeFocus.isRunning ? 'Pause timer' : 'Resume timer'}
                  aria-label={activeFocus.isRunning ? 'Pause focus timer' : 'Resume focus timer'}
                  className="w-6 h-6 shrink-0 flex items-center justify-center rounded-lg bg-purple-600 hover:bg-purple-700 text-white cursor-pointer transition-colors"
                >
                  {activeFocus.isRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                </button>
              </div>
            )}
            {onOpenWeeklyReview && (
              <button
                type="button"
                onClick={onOpenWeeklyReview}
                title="Guided Weekly Review & Reset"
                aria-label="Open Weekly Review"
                className="p-2 min-h-[38px] min-w-[38px] lg:min-w-0 hidden sm:flex items-center justify-center rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-amber-600 dark:text-slate-300 dark:hover:text-amber-300 hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-amber-500" />
              </button>
            )}
            {onOpenCommandPalette && (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                title="Quick Search & Commands (Ctrl+K)"
                aria-label="Quick Search & Commands"
                className="workspace-search-btn p-2 lg:px-2.5 min-h-[38px] min-w-[38px] flex items-center justify-center lg:justify-between gap-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Search className="w-4 h-4 shrink-0" />
                  <span className="hidden lg:inline text-xs font-medium truncate">Search</span>
                </span>
                <kbd className="hidden lg:inline px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 text-[10px] font-mono font-semibold text-slate-400 shrink-0">
                  Ctrl+K
                </kbd>
              </button>
            )}
            {/* Sound Toggle Button */}
            <button
              type="button"
              onClick={() => setSoundEnabled(soundService.toggle())}
              title={soundEnabled ? 'Mute UI sounds' : 'Enable UI sounds'}
              aria-label={soundEnabled ? 'Mute UI sounds' : 'Enable UI sounds'}
              aria-pressed={soundEnabled}
              className="p-2 min-h-[38px] min-w-[38px] lg:min-w-0 flex items-center justify-center rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-purple-600 dark:text-purple-400" /> : <VolumeX className="w-4 h-4" />}
            </button>
            {/* Theme Toggle Button */}
            <ThemeToggle className="lg:min-w-0" />
            <StorageButton />

            {/* More Actions Menu (⋯) */}
            <div className="workspace-more-wrap relative" ref={menuRef}>
              <button
                onClick={() => setIsMenuOpen((prev) => !prev)}
                title="More actions"
                aria-label="More actions"
                aria-expanded={isMenuOpen}
                aria-controls="workspace-menu"
                className={`p-2 min-h-[38px] min-w-[38px] lg:min-w-0 flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                  isMenuOpen
                    ? 'bg-slate-100 border-slate-300 text-slate-900'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100 border-slate-200/80 bg-white'
                }`}
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>

              {/* Dropdown Menu */}
              {isMenuOpen && (
                <div id="workspace-menu" className="workspace-menu absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-slate-200 shadow-xl py-2 z-50 text-xs overflow-hidden animate-in fade-in zoom-in-95 duration-100">
                  {/* Install App */}
                  <button
                    onClick={() => {
                      setIsMenuOpen(false);
                      onOpenInstall();
                    }}
                    className="w-full px-3.5 py-2.5 text-left flex items-center gap-2.5 text-slate-700 hover:bg-purple-50 hover:text-purple-900 transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-purple-600" />
                    <span className="font-semibold">{isInstallable ? 'Install App (Desktop)' : 'Install Guide'}</span>
                  </button>

                  {/* Theme & Appearance */}
                  <button
                    onClick={() => {
                      setIsMenuOpen(false);
                      openThemeModal();
                    }}
                    className="w-full px-3.5 py-2.5 text-left flex items-center gap-2.5 text-slate-700 hover:bg-purple-50 hover:text-purple-900 transition-colors cursor-pointer"
                  >
                    <Palette className="w-4 h-4 text-purple-600" />
                    <div className="flex flex-col">
                      <span className="font-semibold">Appearance & Theme</span>
                      <span className="text-[10px] text-slate-400 capitalize">{color} palette • {isDark ? 'Dark' : 'Light'}</span>
                    </div>
                  </button>

                  <div className="my-1 border-t border-slate-100" />

                  {/* Backup */}
                  {onExportData && (
                    <button
                      onClick={() => {
                        setIsMenuOpen(false);
                        onExportData();
                      }}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-slate-400" />
                      <span>Backup Data (JSON)</span>
                    </button>
                  )}

                  {/* Restore */}
                  {onImportData && (
                    <button
                      onClick={() => {
                        fileInputRef.current?.click();
                      }}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-slate-400" />
                      <span>Restore Data (JSON)</span>
                    </button>
                  )}

                  {/* Clear actions */}
                  {(doneCount > 0 || totalTasksCount > 0 || notesCount > 0 || booksCount > 0 || galleryCount > 0) && (
                    <div className="my-1 border-t border-slate-100" />
                  )}

                  {doneCount > 0 && onClearCompleted && (
                    <button
                      onClick={() => {
                        setIsMenuOpen(false);
                        onClearCompleted();
                      }}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-slate-700 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-slate-400" />
                      <span>Clear Completed Tasks ({doneCount})</span>
                    </button>
                  )}

                  {totalTasksCount > 0 && onClearAll && (
                    <button
                      onClick={() => {
                        setIsMenuOpen(false);
                        onClearAll();
                      }}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                      <span>Clear Entire Board</span>
                    </button>
                  )}

                  {notesCount > 0 && onClearAllNotes && (
                    <button
                      onClick={() => {
                        setIsMenuOpen(false);
                        onClearAllNotes();
                      }}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                      <span>Clear All Sticky Notes</span>
                    </button>
                  )}

                  {booksCount > 0 && onClearAllBooks && (
                    <button
                      onClick={() => {
                        setIsMenuOpen(false);
                        onClearAllBooks();
                      }}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                      <span>Clear All Books</span>
                    </button>
                  )}

                  {galleryCount > 0 && onClearAllGallery && (
                    <button
                      onClick={() => {
                        setIsMenuOpen(false);
                        onClearAllGallery();
                      }}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                      <span>Clear All Gallery Inspirations</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Primary Action Button */}
            <button
              onClick={handlePrimaryCreate}
              className="workspace-create btn-glow group/create flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs sm:text-sm font-bold text-white bg-gradient-to-br from-violet-500 to-violet-700 hover:from-violet-600 hover:to-violet-800 active:scale-95 rounded-xl transition-all cursor-pointer shadow-purple-md hover:shadow-lg hover:-translate-y-px shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[2.5] transition-transform duration-300 group-hover/create:rotate-90" />
              <span className="hidden sm:inline">{primaryCreateLabel}</span>
              <span className="sm:hidden">New</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Floating Glass Dock (Under 768px) */}
      <nav aria-label="Mobile Navigation" className="fixed bottom-3 inset-x-3 rounded-2xl bg-white/75 dark:bg-slate-900/75 backdrop-blur-2xl border border-white/80 dark:border-white/10 z-40 px-2 py-1.5 flex items-center justify-around shadow-[0_14px_34px_-10px_rgba(15,23,42,0.22)] dark:shadow-[0_16px_38px_-10px_rgba(0,0,0,0.72)] md:hidden">
        <button
          onClick={() => onViewChange('today')}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${
            activeView === 'today' ? 'text-amber-700 dark:text-amber-300 bg-amber-500/15' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Sun className="w-4 h-4 mb-0.5" />
          <span>Today</span>
        </button>

        <button
          onClick={() => onViewChange('board')}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${
            activeView === 'board' ? 'text-violet-700 dark:text-violet-300 bg-violet-500/15' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <LayoutDashboard className="w-4 h-4 mb-0.5" />
          <span>Board</span>
        </button>

        {/* Center Prominent Add Button */}
        <button
          onClick={handlePrimaryCreate}
          title={primaryCreateLabel}
          aria-label={primaryCreateLabel}
          className="glass-btn-primary flex items-center justify-center w-11 h-11 -mt-5 rounded-full active:scale-95 transition-all cursor-pointer"
        >
          <Plus className="w-5 h-5 stroke-[2.6]" />
        </button>

        <button
          onClick={() => onViewChange('finance')}
          className={`relative flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${
            activeView === 'finance' ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Wallet className="w-4 h-4 mb-0.5" />
          <span>Finance</span>
        </button>

        <button
          onClick={() => setIsMobileMoreOpen(true)}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${
            isMobileMoreOpen ? 'text-violet-700 dark:text-violet-300 bg-violet-500/15' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Menu className="w-4 h-4 mb-0.5" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile More Views Slide-up Drawer */}
      {isMobileMoreOpen && (
        <div
          onClick={() => setIsMobileMoreOpen(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 backdrop-blur-xs md:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full glass-panel rounded-t-3xl p-5 shadow-2xl max-h-[85vh] flex flex-col overflow-y-auto sheet-enter"
          >
            {/* Sheet Handle */}
            <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto mb-3 shrink-0" />

            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <RoadLogo size={24} />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Views & Workspace</h3>
                <EthiopianFlag className="w-[18px] h-[12px]" />
              </div>
              <button
                onClick={() => setIsMobileMoreOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Views Grid */}
            {[
              { title: 'Main', items: navItems },
              { title: 'More', items: moreNavItems },
            ].map((group) => (
            <div key={group.title} className="mt-4">
            <div className="px-1 pb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              {group.title}
            </div>
            <div className="grid grid-cols-3 gap-2.5 mb-2">
              {group.items.map((item) => {
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onViewChange(item.id);
                      setIsMobileMoreOpen(false);
                    }}
                    className={`flex flex-col items-center justify-center p-3 rounded-2xl border transition-all cursor-pointer active:scale-95 ${
                      isActive
                        ? 'bg-violet-50 text-violet-800 border-violet-300 ring-1 ring-violet-300/50 font-bold'
                        : 'bg-slate-50/80 text-slate-700 border-slate-200/80 hover:bg-slate-100'
                    }`}
                  >
                    <div className="mb-1">{item.icon}</div>
                    <span className="text-xs font-semibold">{item.label}</span>
                    {item.badge !== undefined && item.badge !== null && (
                      <span className="mt-1 px-1.5 py-0.2 text-[10px] font-mono rounded-full bg-white border border-slate-200 font-bold">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            </div>
            ))}

            {/* Quick Actions */}
            <div className="pt-3 border-t border-slate-100 space-y-1">
              {/* Appearance & Theme (Mobile) */}
              <button
                onClick={() => {
                  setIsMobileMoreOpen(false);
                  openThemeModal();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                <Palette className="w-4 h-4 text-purple-600" />
                <span>Appearance & Theme</span>
                <span className="ml-auto text-[10px] text-slate-400 capitalize font-medium">
                  {color} • {isDark ? 'Dark' : 'Light'}
                </span>
              </button>

              {onExportData && (
                <button
                  onClick={() => {
                    onExportData();
                    setIsMobileMoreOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  <Download className="w-4 h-4 text-slate-500" />
                  <span>Backup Data (JSON)</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
