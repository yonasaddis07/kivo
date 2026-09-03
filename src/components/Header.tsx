import React, { useState, useRef, useEffect } from 'react';
import {
  Plus,
  Keyboard,
  Download,
  Upload,
  Trash2,
  MoreHorizontal,
  LayoutDashboard,
  StickyNote,
  BookOpen,
  BookMarked,
  Star,
  Target,
  Award,
  BarChart3,
  Smartphone,
  Repeat,
} from 'lucide-react';
import { ClarityLogo } from './ClarityLogo';

export type ActiveAppView = 'board' | 'routines' | 'today' | '8020' | 'notes' | 'books' | 'journal' | 'review' | 'analytics';

interface HeaderProps {
  activeView: ActiveAppView;
  onViewChange: (view: ActiveAppView) => void;
  onNewTask: () => void;
  onNewNote: () => void;
  onNewBook?: () => void;
  onNewJournal?: () => void;
  onNewRoutine?: () => void;
  onOpenCleanup?: () => void;
  onOpenShortcuts: () => void;
  onOpenInstall: () => void;
  onOpenPhoneNotifications?: () => void;
  isPhoneConfigured?: boolean;
  onExportData?: () => void;
  onImportData?: (file: File) => void;
  onClearCompleted?: () => void;
  onClearAll?: () => void;
  onClearAllNotes?: () => void;
  onClearAllBooks?: () => void;
  onClearAllJournal?: () => void;
  onClearAllRoutines?: () => void;
  doneCount?: number;
  totalTasksCount?: number;
  notesCount?: number;
  todayCount?: number;
  highImpactCount?: number;
  booksCount?: number;
  journalCount?: number;
  routinesCount?: number;
  routinesCompletedCount?: number;
  isInstallable?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onViewChange,
  onNewTask,
  onNewNote,
  onNewBook,
  onNewJournal,
  onNewRoutine,
  onOpenCleanup,
  onOpenShortcuts,
  onOpenInstall,
  onOpenPhoneNotifications,
  isPhoneConfigured = false,
  onExportData,
  onImportData,
  onClearCompleted,
  onClearAll,
  onClearAllNotes,
  onClearAllBooks,
  onClearAllJournal: _onClearAllJournal,
  doneCount = 0,
  totalTasksCount = 0,
  notesCount = 0,
  todayCount = 0,
  highImpactCount = 0,
  booksCount = 0,
  journalCount = 0,
  routinesCount = 0,
  routinesCompletedCount = 0,
  isInstallable = false,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Close more menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMenuOpen]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onImportData) {
      onImportData(file);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setIsMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md px-3 sm:px-8 py-2.5 transition-all shadow-2xs">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-6">
        {/* Brand & Navigation */}
        <div className="flex items-center gap-3 sm:gap-6 shrink-0 overflow-x-auto scrollbar-none py-1">
          {/* Brand */}
          <div
            onClick={() => onViewChange('board')}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer group select-none"
          >
            <ClarityLogo size={32} className="group-hover:scale-105 transition-transform drop-shadow-xs" />
            <div>
              <h1 className="text-base sm:text-lg font-black tracking-tight text-slate-900 leading-none">
                Clarity
              </h1>
              <p className="text-[10px] font-semibold text-slate-400 leading-none mt-1 hidden md:block">
                EXECUTION SYSTEM
              </p>
            </div>
          </div>

          {/* Navigation Bar */}
          <nav className="flex items-center p-1 bg-slate-100/90 rounded-2xl border border-slate-200/70 shadow-2xs gap-0.5 max-w-full">
            {[
              {
                id: 'board' as ActiveAppView,
                label: 'Board',
                icon: <LayoutDashboard className="w-3.5 h-3.5" />,
              },
              {
                id: 'today' as ActiveAppView,
                label: 'Today',
                icon: <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />,
                badge: todayCount > 0 ? `${todayCount}/3` : null,
                badgeClass: 'bg-amber-100 text-amber-900 border-amber-200',
              },
              {
                id: '8020' as ActiveAppView,
                label: '80/20',
                icon: <Target className="w-3.5 h-3.5 text-amber-600" />,
                badge: highImpactCount > 0 ? highImpactCount : null,
                badgeClass: 'bg-amber-100 text-amber-900 border-amber-200',
              },
              {
                id: 'routines' as ActiveAppView,
                label: 'Routines',
                icon: <Repeat className="w-3.5 h-3.5 text-purple-600" />,
                badge: routinesCount > 0 ? `${routinesCompletedCount}/${routinesCount}` : null,
                badgeClass: 'bg-purple-100 text-purple-800 border-purple-200',
              },
              {
                id: 'notes' as ActiveAppView,
                label: 'Notes',
                icon: <StickyNote className="w-3.5 h-3.5" />,
                badge: notesCount > 0 ? notesCount : null,
              },
              {
                id: 'books' as ActiveAppView,
                label: 'Books',
                icon: <BookOpen className="w-3.5 h-3.5" />,
                badge: booksCount > 0 ? booksCount : null,
              },
              {
                id: 'journal' as ActiveAppView,
                label: 'Journal',
                icon: <BookMarked className="w-3.5 h-3.5 text-purple-600" />,
                badge: journalCount > 0 ? journalCount : null,
              },
              {
                id: 'review' as ActiveAppView,
                label: 'Review',
                icon: <Award className="w-3.5 h-3.5 text-purple-600" />,
              },
              {
                id: 'analytics' as ActiveAppView,
                label: 'Analytics',
                icon: <BarChart3 className="w-3.5 h-3.5" />,
              },
            ].map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onViewChange(item.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-2xs font-bold ring-1 ring-slate-200/80'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge !== null && (
                    <span
                      className={`px-1.5 py-0.2 text-[10px] font-mono font-bold rounded-full border ${
                        item.badgeClass || 'bg-slate-200/80 text-slate-700 border-slate-300/60'
                      } hidden sm:inline-block`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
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
        <div className="flex items-center gap-2 shrink-0">
          {/* Phone Notifications Button */}
          {onOpenPhoneNotifications && (
            <button
              onClick={onOpenPhoneNotifications}
              title={isPhoneConfigured ? 'Phone Notifications (Connected)' : 'Configure Phone Notifications (Telegram)'}
              aria-label="Phone Notifications"
              className={`relative flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                isPhoneConfigured
                  ? 'text-purple-700 bg-purple-50/70 border-purple-200 hover:bg-purple-100/80'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border-slate-200/80'
              }`}
            >
              <Smartphone className={`w-3.5 h-3.5 ${isPhoneConfigured ? 'text-purple-600' : 'text-slate-500'}`} />
              <span className="hidden lg:inline text-[11px]">Phone Alerts</span>
              {isPhoneConfigured && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              )}
            </button>
          )}

          {/* Shortcuts Button */}
          <button
            onClick={onOpenShortcuts}
            title="Keyboard shortcuts (?)"
            aria-label="Keyboard shortcuts"
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg border border-slate-200/80 transition-colors cursor-pointer"
          >
            <Keyboard className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden lg:inline text-[11px]">Shortcuts</span>
            <kbd className="hidden sm:inline-block px-1 py-0.2 text-[10px] font-mono text-slate-400 bg-slate-50 border border-slate-200 rounded">
              ?
            </kbd>
          </button>

          {/* More Actions Menu (⋯) */}
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setIsMenuOpen((prev) => !prev)}
              title="More actions"
              aria-label="More actions"
              className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                isMenuOpen
                  ? 'bg-slate-100 border-slate-300 text-slate-900'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100 border-slate-200/80'
              }`}
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {/* Dropdown Menu */}
            {isMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-52 bg-white rounded-xl border border-slate-200 shadow-lg py-1.5 z-50 text-xs animate-in fade-in slide-in-from-top-1 duration-100">
                {/* Phone Notifications */}
                {onOpenPhoneNotifications && (
                  <button
                    onClick={() => {
                      setIsMenuOpen(false);
                      onOpenPhoneNotifications();
                    }}
                    className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-slate-700 hover:bg-purple-50 hover:text-purple-900 transition-colors cursor-pointer"
                  >
                    <Smartphone className="w-3.5 h-3.5 text-purple-600" />
                    <span>Phone Alerts (Telegram)</span>
                    {isPhoneConfigured && (
                      <span className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    )}
                  </button>
                )}

                {/* Install App */}
                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    onOpenInstall();
                  }}
                  className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-slate-700 hover:bg-purple-50 hover:text-purple-900 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-purple-600" />
                  <span>{isInstallable ? 'Install App (Desktop)' : 'Install Guide'}</span>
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

                {/* Review Board & Declutter */}
                {onOpenCleanup && (
                  <button
                    onClick={() => {
                      setIsMenuOpen(false);
                      onOpenCleanup();
                    }}
                    className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-slate-700 hover:bg-amber-50 hover:text-amber-900 transition-colors cursor-pointer"
                  >
                    <span>🧹</span>
                    <span>Review Board & Declutter</span>
                  </button>
                )}

                {/* Clear actions */}
                {(doneCount > 0 || totalTasksCount > 0 || notesCount > 0 || booksCount > 0) && (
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
              </div>
            )}
          </div>

          {/* Primary Action Button */}
          <button
            onClick={() => {
              if (activeView === 'books' && onNewBook) {
                onNewBook();
              } else if (activeView === 'journal' && onNewJournal) {
                onNewJournal();
              } else if (activeView === 'notes') {
                onNewNote();
              } else if (activeView === 'routines' && onNewRoutine) {
                onNewRoutine();
              } else {
                onNewTask();
              }
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 active:scale-95 rounded-xl shadow-xs hover:shadow transition-all cursor-pointer group shrink-0"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>
              {activeView === 'books'
                ? 'Add Book'
                : activeView === 'journal'
                ? 'New Entry'
                : activeView === 'notes'
                ? 'New Note'
                : activeView === 'routines'
                ? 'New Routine'
                : 'New Task'}
            </span>
            <kbd className="hidden sm:inline-block px-1 py-0.2 text-[10px] font-mono bg-white/20 text-white rounded">
              N
            </kbd>
          </button>
        </div>
      </div>
    </header>
  );
};



