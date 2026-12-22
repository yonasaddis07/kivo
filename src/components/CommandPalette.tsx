import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  LayoutDashboard,
  CalendarDays,
  Image as ImageIcon,
  StickyNote,
  BookOpen,
  BarChart3,
  Plus,
  Sun,
  Moon,
  CornerDownLeft,
  X,
  Keyboard,
  Sparkles,
  Crown,
  Wallet,
} from 'lucide-react';
import type { Task } from '../types/task';
import type { Note } from '../types/note';
import type { Book } from '../types/book';
import type { ActiveAppView } from './Header';

interface CommandItem {
  id: string;
  group: 'Quick Capture' | 'Actions' | 'Views' | 'Tasks' | 'Notes' | 'Books';
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: Task[];
  notes: Note[];
  books: Book[];
  isDark: boolean;
  onToggleTheme: () => void;
  onActivateVipGold?: () => void;
  onOpenShortcuts?: () => void;
  onOpenWeeklyReview?: () => void;
  onQuickCreateTask?: (rawInput: string) => void;
  onQuickCreateNote?: (title: string) => void;
  onQuickLogExpense?: (title: string, amount: number) => void;
  currencyLabel?: string;
  onNavigate: (view: ActiveAppView) => void;
  onNewTask: () => void;
  onNewNote: () => void;
  onNewBook: () => void;
  onEditTask: (task: Task) => void;
  onOpenNote: (note: Note) => void;
  onOpenBook: (book: Book) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  tasks,
  notes,
  books,
  isDark,
  onToggleTheme,
  onActivateVipGold,
  onOpenShortcuts,
  onOpenWeeklyReview,
  onQuickCreateTask,
  onQuickCreateNote,
  onQuickLogExpense,
  currencyLabel = 'ETB',
  onNavigate,
  onNewTask,
  onNewNote,
  onNewBook,
  onEditTask,
  onOpenNote,
  onOpenBook,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [isOpen]);

  const items = useMemo<CommandItem[]>(() => {
    const q = query.trim().toLowerCase();

    const views: CommandItem[] = [
      { id: 'v-today', group: 'Views', title: 'Today Command Center', subtitle: 'Morning dashboard, schedule & priorities', icon: <Sun className="w-4 h-4 text-amber-500" />, onSelect: () => onNavigate('today') },
      { id: 'v-calendar', group: 'Views', title: 'Calendar', subtitle: 'Schedule & timeline', icon: <CalendarDays className="w-4 h-4 text-blue-600" />, onSelect: () => onNavigate('calendar') },
      { id: 'v-board', group: 'Views', title: 'Board', subtitle: 'Kanban workflow', icon: <LayoutDashboard className="w-4 h-4 text-purple-600" />, onSelect: () => onNavigate('board') },
      { id: 'v-notes', group: 'Views', title: 'Notes', subtitle: 'Sticky notes & ideas', icon: <StickyNote className="w-4 h-4 text-amber-600" />, onSelect: () => onNavigate('notes') },
      { id: 'v-books', group: 'Views', title: 'Books', subtitle: 'Reading library', icon: <BookOpen className="w-4 h-4 text-blue-600" />, onSelect: () => onNavigate('books') },
      { id: 'v-gallery', group: 'Views', title: 'Gallery', subtitle: 'Visual inspiration', icon: <ImageIcon className="w-4 h-4 text-pink-600" />, onSelect: () => onNavigate('gallery') },
      { id: 'v-finance', group: 'Views', title: 'Finance & Money Tracker', subtitle: 'Expenses, bank accounts, bills & reminders', icon: <Wallet className="w-4 h-4 text-emerald-600" />, onSelect: () => onNavigate('finance') },
      { id: 'v-analytics', group: 'Views', title: 'Analytics', subtitle: 'Performance & trends', icon: <BarChart3 className="w-4 h-4 text-emerald-600" />, onSelect: () => onNavigate('analytics') },
    ];

    const actions: CommandItem[] = [
      ...(onOpenWeeklyReview ? [{ id: 'a-weekly', group: 'Actions' as const, title: 'Weekly Review & Reset Wizard', subtitle: 'Triage overdue tasks & set next week focus', icon: <Sparkles className="w-4 h-4 text-amber-500" />, onSelect: onOpenWeeklyReview }] : []),
      { id: 'a-task', group: 'Actions', title: 'New Task', subtitle: 'Create a Kanban task', icon: <Plus className="w-4 h-4 text-purple-600" />, onSelect: onNewTask },
      { id: 'a-note', group: 'Actions', title: 'New Note', subtitle: 'Capture a quick note', icon: <Plus className="w-4 h-4 text-amber-600" />, onSelect: onNewNote },
      { id: 'a-book', group: 'Actions', title: 'Add Book', subtitle: 'Track a new book', icon: <Plus className="w-4 h-4 text-blue-600" />, onSelect: onNewBook },
      ...(onActivateVipGold
        ? [
            {
              id: 'a-vip-gold',
              group: 'Actions' as const,
              title: 'Activate Imperial Gold (VIP Theme)',
              subtitle: 'Switch to 24K Obsidian & Champagne luxury mode',
              icon: <Crown className="w-4 h-4 text-amber-500" />,
              onSelect: onActivateVipGold,
            },
          ]
        : []),
      {
        id: 'a-theme',
        group: 'Actions',
        title: isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        icon: isDark ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-indigo-500" />,
        onSelect: onToggleTheme,
      },
      ...(onOpenShortcuts
        ? [
            {
              id: 'a-shortcuts',
              group: 'Actions' as const,
              title: 'Keyboard Shortcuts (?)',
              subtitle: 'View all workspace hotkeys',
              icon: <Keyboard className="w-4 h-4 text-slate-500" />,
              onSelect: onOpenShortcuts,
            },
          ]
        : []),
    ];

    if (!q) {
      return [...actions, ...views];
    }

    const matches = (str?: string) => Boolean(str && str.toLowerCase().includes(q));

    const taskResults: CommandItem[] = tasks
      .filter((t) => !t.archived && (matches(t.title) || matches(t.description) || matches(t.tag)))
      .slice(0, 6)
      .map((t) => ({
        id: `t-${t.id}`,
        group: 'Tasks',
        title: t.title,
        subtitle: `${t.column}${t.tag ? ` · #${t.tag}` : ''}`,
        icon: <LayoutDashboard className="w-4 h-4 text-slate-400" />,
        onSelect: () => onEditTask(t),
      }));

    const noteResults: CommandItem[] = notes
      .filter((n) => matches(n.title) || matches(n.content))
      .slice(0, 5)
      .map((n) => ({
        id: `n-${n.id}`,
        group: 'Notes',
        title: n.title || 'Untitled note',
        subtitle: n.content?.slice(0, 50),
        icon: <StickyNote className="w-4 h-4 text-amber-500" />,
        onSelect: () => onOpenNote(n),
      }));

    const bookResults: CommandItem[] = books
      .filter((b) => matches(b.title) || matches(b.author))
      .slice(0, 5)
      .map((b) => ({
        id: `b-${b.id}`,
        group: 'Books',
        title: b.title,
        subtitle: `${b.author || 'Unknown'} · ${b.progress}%`,
        icon: <BookOpen className="w-4 h-4 text-blue-500" />,
        onSelect: () => onOpenBook(b),
      }));

    const rawText = query.trim();
    const quickCaptures: CommandItem[] = [];
    if (rawText.length >= 2) {
      // Quick expense parser: e.g. "Taxi 120" or "Coffee 85.5" or "120 Taxi"
      if (onQuickLogExpense) {
        const trailing = /^(.+?)\s+(\d+(?:\.\d{1,2})?)$/.exec(rawText);
        const leading = /^(\d+(?:\.\d{1,2})?)\s+(.+)$/.exec(rawText);
        const parsedTitle = (trailing?.[1] || leading?.[2] || '').trim();
        const parsedAmount = Number(trailing?.[2] || leading?.[1] || 0);
        if (parsedTitle && Number.isFinite(parsedAmount) && parsedAmount > 0) {
          quickCaptures.push({
            id: 'qc-expense',
            group: 'Quick Capture',
            title: `Log Expense: "${parsedTitle}" — ${parsedAmount.toLocaleString()} ${currencyLabel}`,
            subtitle: 'Add directly to Finance without leaving this page',
            icon: <Wallet className="w-4 h-4 text-emerald-600" />,
            onSelect: () => onQuickLogExpense(parsedTitle, parsedAmount),
          });
        }
      }
      if (onQuickCreateTask) {
        quickCaptures.push({
          id: 'qc-task',
          group: 'Quick Capture',
          title: `Create Task: "${rawText}"`,
          subtitle: 'Supports #tag, !high / !low, @today',
          icon: <Plus className="w-4 h-4 text-purple-600" />,
          onSelect: () => onQuickCreateTask(rawText),
        });
      }
      if (onQuickCreateNote) {
        quickCaptures.push({
          id: 'qc-note',
          group: 'Quick Capture',
          title: `Capture Sticky Note: "${rawText}"`,
          subtitle: 'Save directly to Notes',
          icon: <StickyNote className="w-4 h-4 text-amber-500" />,
          onSelect: () => onQuickCreateNote(rawText),
        });
      }
    }

    return [
      ...quickCaptures.filter((qc) => qc.id === 'qc-expense'),
      ...actions.filter((a) => matches(a.title) || (a.subtitle && matches(a.subtitle))),
      ...views.filter((v) => matches(v.title) || (v.subtitle && matches(v.subtitle))),
      ...taskResults,
      ...noteResults,
      ...bookResults,
      ...quickCaptures.filter((qc) => qc.id !== 'qc-expense'),
    ];
  }, [
    query,
    tasks,
    notes,
    books,
    isDark,
    onToggleTheme,
    onActivateVipGold,
    onOpenShortcuts,
    onOpenWeeklyReview,
    onQuickCreateTask,
    onQuickCreateNote,
    onQuickLogExpense,
    currencyLabel,
    onNavigate,
    onNewTask,
    onNewNote,
    onNewBook,
    onEditTask,
    onOpenNote,
    onOpenBook,
  ]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[selectedIndex]) {
        e.preventDefault();
        items[selectedIndex].onSelect();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, items, selectedIndex, onClose]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-100"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick command palette"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <Search className="w-4 h-4 text-purple-600 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks, notes, books, or jump to a view…"
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none"
          />
          <button
            onClick={onClose}
            aria-label="Close command palette"
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {items.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">No matching items found.</p>
          ) : (
            items.map((item, idx) => {
              const active = idx === selectedIndex;
              const prevGroup = idx > 0 ? items[idx - 1].group : null;
              return (
                <React.Fragment key={item.id}>
                  {item.group !== prevGroup && (
                    <div className="px-2.5 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {item.group}
                    </div>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={() => {
                      item.onSelect();
                      onClose();
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                      active
                        ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-900 dark:text-purple-100 font-semibold'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {item.icon}
                      <div className="min-w-0">
                        <div className="truncate">{item.title}</div>
                        {item.subtitle && (
                          <div className="text-[11px] text-slate-400 truncate font-normal">{item.subtitle}</div>
                        )}
                      </div>
                    </div>
                    {active && <CornerDownLeft className="w-3.5 h-3.5 text-purple-500 shrink-0" />}
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <span>↑↓ Navigate · Enter Select · Esc Close</span>
          <span className="font-mono">Ctrl + K</span>
        </div>
      </div>
    </div>
  );
};
