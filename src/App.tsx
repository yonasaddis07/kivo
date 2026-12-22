import { lazy, Suspense, useState, useMemo, useRef, useCallback, useDeferredValue, useEffect } from 'react';
import { Task, ColumnId, PriorityFilter, Priority, Impact, Subtask, Recurrence } from './types/task';
import { Note, NoteColor, NotePriority, NoteCategory } from './types/note';
import { Book, BookNote, BookIdea, BookStatus, BookCategory } from './types/book';
import { useTasks } from './hooks/useTasks';
import { useNotes } from './hooks/useNotes';
import { useBooks } from './hooks/useBooks';
import { useJournal } from './hooks/useJournal';
import { usePWAInstall } from './hooks/usePWAInstall';
import { Header, ActiveAppView } from './components/Header';
import { WorkspaceHero } from './components/WorkspaceHero';
import { SearchBar } from './components/SearchBar';
import { Board } from './components/Board';
import { TaskModal } from './components/TaskModal';
import { ConfirmModal } from './components/ConfirmModal';
import { FocusMode } from './components/FocusMode';
import { InstallGuideModal } from './components/InstallGuideModal';
import { NoteModal } from './components/notes/NoteModal';
import { NoteDetailModal } from './components/notes/NoteDetailModal';
import { ConvertToTaskModal } from './components/notes/ConvertToTaskModal';
import { BookModal } from './components/books/BookModal';
import { BookDetailModal } from './components/books/BookDetailModal';
import { QuickProgressModal } from './components/books/QuickProgressModal';
import { ConvertBookItemToTaskModal } from './components/books/ConvertBookItemToTaskModal';
import { BookPdfReaderModal } from './components/books/BookPdfReaderModal';
import { ThemeModal } from './components/ThemeModal';
import { CommandPalette } from './components/CommandPalette';
import { Toast, type ToastMessage } from './components/Toast';
import { ShortcutsModal } from './components/ShortcutsModal';
import { WeeklyReviewModal } from './components/WeeklyReviewModal';
import { useTheme } from './context/ThemeContext';
import { useChecklist } from './hooks/useChecklist';
import { useGallery } from './hooks/useGallery';
import { useFinance } from './hooks/useFinance';
import { useWeeklyReviews } from './hooks/useWeeklyReviews';
import { useSmartReminders } from './hooks/useSmartReminders';
import { useTimer } from './hooks/useTimer';
import { use3DMotion } from './hooks/use3DMotion';
import { dbService } from './services/database';
import { parseBackupText } from './services/backup';
import { getLocalDateString } from './utils/helpers';
import { soundService } from './services/sound';

const CalendarPage = lazy(() =>
  import('./components/calendar/CalendarPage').then(({ CalendarPage }) => ({ default: CalendarPage }))
);
const GalleryPage = lazy(() =>
  import('./components/gallery/GalleryPage').then(({ GalleryPage }) => ({ default: GalleryPage }))
);
const NotesPage = lazy(() =>
  import('./components/notes/NotesPage').then(({ NotesPage }) => ({ default: NotesPage }))
);
const BooksPage = lazy(() =>
  import('./components/books/BooksPage').then(({ BooksPage }) => ({ default: BooksPage }))
);
const AnalyticsPage = lazy(() =>
  import('./components/analytics/AnalyticsPage').then(({ AnalyticsPage }) => ({ default: AnalyticsPage }))
);
const TodayPage = lazy(() =>
  import('./components/today/TodayPage').then(({ TodayPage }) => ({ default: TodayPage }))
);
const FinancePage = lazy(() =>
  import('./components/finance/FinancePage').then(({ FinancePage }) => ({ default: FinancePage }))
);

// Prefetch core MVP view chunks when the browser is idle so tab switching feels instant
function scheduleCorePrefetch() {
  const run = () => {
    void import('./components/today/TodayPage');
    void import('./components/calendar/CalendarPage');
    void import('./components/finance/FinancePage');
    void import('./components/notes/NotesPage');
  };
  if (typeof window === 'undefined') return () => {};
  const w = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (w.requestIdleCallback) {
    const id = w.requestIdleCallback(run, { timeout: 2500 });
    return () => w.cancelIdleCallback?.(id);
  }
  const timer = window.setTimeout(run, 1200);
  return () => window.clearTimeout(timer);
}

function getGreeting(): { text: string; emoji: string } {
  const hour = new Date().getHours();
  if (hour < 5) return { text: 'Burning the midnight oil', emoji: '🌙' };
  if (hour < 12) return { text: 'Good morning', emoji: '☀️' };
  if (hour < 17) return { text: 'Good afternoon', emoji: '🌤️' };
  if (hour < 21) return { text: 'Good evening', emoji: '🌇' };
  return { text: 'Winding down', emoji: '🌙' };
}

function ViewLoadingFallback() {
  return (
    <div className="h-full min-h-[320px] w-full flex flex-col gap-3 p-1" aria-busy="true" aria-label="Loading view">
      <div className="skeleton h-8 w-48 rounded-lg" />
      <div className="skeleton h-4 w-72 rounded-md" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
        <div className="skeleton h-28 rounded-2xl" />
        <div className="skeleton h-28 rounded-2xl" />
        <div className="skeleton h-28 rounded-2xl" />
      </div>
      <div className="skeleton flex-1 min-h-[160px] rounded-2xl" />
    </div>
  );
}

export function App() {
  const [motionEnabled, setMotionEnabled] = useState(() => {
    try { return localStorage.getItem('road-motion-enabled') !== 'false'; } catch { return true; }
  });
  const toggleMotion = () => setMotionEnabled(previous => {
    const next = !previous;
    try { localStorage.setItem('road-motion-enabled', String(next)); } catch { /* Keep the session preference. */ }
    return next;
  });
  const [activeView, setActiveView] = useState<ActiveAppView>('board');
  const { isThemeModalOpen, closeThemeModal, isDark, toggleMode, setMode, setColor } = useTheme();
  const shellRef = useRef<HTMLDivElement>(null);
  use3DMotion(shellRef, motionEnabled);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isWeeklyReviewOpen, setIsWeeklyReviewOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const showToast = useCallback((text: string, onUndo?: () => void) => {
    setToast({ id: crypto.randomUUID(), text, onUndo });
  }, []);
  const finance = useFinance();
  const weeklyReviews = useWeeklyReviews();

  // Warm up core MVP page chunks once idle for instant tab switches
  useEffect(() => scheduleCorePrefetch(), []);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
        return;
      }
      const target = e.target as HTMLElement | null;
      const isTyping = Boolean(target?.closest('input, textarea, select, [contenteditable="true"]'));
      if (isTyping) return;

      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (searchInputRef.current) {
          e.preventDefault();
          searchInputRef.current.focus();
        }
        return;
      }
      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setIsShortcutsOpen((prev) => !prev);
        return;
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey && /^[1-8]$/.test(e.key)) {
        const viewOrder: ActiveAppView[] = ['today', 'board', 'calendar', 'finance', 'notes', 'books', 'gallery', 'analytics'];
        const targetView = viewOrder[Number(e.key) - 1];
        if (targetView) {
          e.preventDefault();
          setActiveView(targetView);
        }
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Kanban Tasks Hook
  const {
    tasks,
    stats,
    createTask,
    updateTask,
    deleteTask,
    moveTask,
    toggleSubtask,
    addSubtask,
    deleteSubtask,
    toggleTaskDone,
    toggleTodayTop3,
    archiveTask,
    recordFocusSession,
    clearCompleted,
    deleteTasksBulk,
    restoreTasksBulk,
    clearAllTasks,
    convertCalendarEventsToBoard,
  } = useTasks();

  // Sticky Notes Hook
  const {
    notes,
    createNote,
    updateNote,
    deleteNote,
    togglePinNote,
    toggleBoldNote,
    clearAllNotes,
  } = useNotes();

  // Books Hook
  const {
    books,
    bookStats,
    createBook,
    updateBook,
    deleteBook,
    togglePinBook,
    reorderBooks,
    updateReadingProgress,
    addBookNote,
    updateBookNote,
    deleteBookNote,
    addBookIdea,
    updateBookIdea,
    deleteBookIdea,
    deleteReadingSession,
    clearAllBooks,
  } = useBooks();

  // Daily Journal Hook (kept for historical stats/backups)
  const {
    entries: journalEntries,
    journalStats,
  } = useJournal();

  // Standalone Checklist Hook (kept for historical stats/backups)
  const {
    items: checklistItems,
    stats: checklistStats,
  } = useChecklist();

  // Standalone Gallery & Moodboard Hook (lazy-loaded when Gallery view is opened)
  const {
    items: galleryItems,
    stats: galleryStats,
    addItem: addGalleryItem,
    addItemsBulk: addGalleryItemsBulk,
    updateItem: updateGalleryItem,
    deleteItem: deleteGalleryItem,
    toggleFavorite: toggleGalleryFavorite,
    clearAll: clearAllGallery,
  } = useGallery(activeView === 'gallery');

  const { isInstallable, promptInstall } = usePWAInstall();

  // Tasks Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');
  const [onlyToday, setOnlyToday] = useState(false);
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Kanban Modals state
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [defaultTaskDate, setDefaultTaskDate] = useState('');
  const [defaultTaskTime, setDefaultTaskTime] = useState('');
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [defaultColumnForNewTask, setDefaultColumnForNewTask] = useState<ColumnId>('TODO');
  const [isClearCompletedOpen, setIsClearCompletedOpen] = useState(false);
  const [isClearAllOpen, setIsClearAllOpen] = useState(false);
  const [focusTask, setFocusTask] = useState<Task | null>(null);
  const focusTaskIdRef = useRef<string | null>(null);
  focusTaskIdRef.current = focusTask?.id ?? null;
  const [isFocusOpen, setIsFocusOpen] = useState(false);
  const focusTimer = useTimer(25 * 60);
  const resetFocusTimer = focusTimer.reset;

  const handleStartFocus = useCallback((task: Task) => {
    soundService.playWhoosh();
    if (focusTaskIdRef.current !== task.id) {
      resetFocusTimer();
      setFocusTask(task);
    }
    setIsFocusOpen(true);
  }, [resetFocusTimer]);

  useEffect(() => {
    if (focusTimer.isFinished && focusTask) {
      setIsFocusOpen(true);
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification('Focus session complete', {
            body: `Finished focus sprint for "${focusTask.title}"`,
          });
        } catch { /* Ignore notification errors in restricted contexts */ }
      }
    }
  }, [focusTimer.isFinished, focusTask]);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);

  // Sticky Notes Modals state
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [readingNoteId, setReadingNoteId] = useState<string | null>(null);
  const readingNote = notes.find(note => note.id === readingNoteId);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [convertingNote, setConvertingNote] = useState<Note | null>(null);
  const [isClearAllNotesOpen, setIsClearAllNotesOpen] = useState(false);

  // Book Tracking Modals state
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [selectedDetailBook, setSelectedDetailBook] = useState<Book | null>(null);
  const [quickProgressBook, setQuickProgressBook] = useState<Book | null>(null);
  const [readingPdfBookId, setReadingPdfBookId] = useState<string | null>(null);
  const [isClearAllBooksOpen, setIsClearAllBooksOpen] = useState(false);
  const [convertingBookItem, setConvertingBookItem] = useState<{
    book: Book;
    item: { type: 'note' | 'idea'; data: BookNote | BookIdea };
  } | null>(null);

  // Keep selectedDetailBook updated if books array changes
  const activeDetailBook = useMemo(() => {
    if (!selectedDetailBook) return null;
    return books.find((b) => b.id === selectedDetailBook.id) || null;
  }, [books, selectedDetailBook]);

  // Available tags across all tasks
  const availableTags = useMemo(() => {
    const tags = new Set<string>();
    tasks.forEach((t) => {
      if (t.tag && t.tag.trim()) tags.add(t.tag.trim());
    });
    return Array.from(tags).sort();
  }, [tasks]);

  const overdueCount = useMemo(() => {
    const todayStr = getLocalDateString();
    return tasks.filter(
      (t) => !t.archived && t.column !== 'DONE' && Boolean(t.dueDate && t.dueDate < todayStr)
    ).length;
  }, [tasks]);

  // Filter tasks based on search, priority, impact, today/overdue, and tag
  // Deferred so typing stays responsive while the board re-filters in the background
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const filteredTasks = useMemo(() => {
    const query = deferredSearchQuery.toLowerCase().trim();
    const todayStr = getLocalDateString();
    return tasks.filter((task) => {
      // Archived tasks are hidden from the board (they still count in analytics/backups)
      if (task.archived) return false;

      if (onlyToday && !(task.isTodayTop3 || task.dueDate === todayStr)) return false;
      if (onlyOverdue && !(task.column !== 'DONE' && task.dueDate && task.dueDate < todayStr)) return false;

      const matchesSearch =
        !query ||
        task.title.toLowerCase().includes(query) ||
        (task.description && task.description.toLowerCase().includes(query)) ||
        (task.tag && task.tag.toLowerCase().includes(query)) ||
        (task.why && task.why.toLowerCase().includes(query)) ||
        (task.expectedOutcome && task.expectedOutcome.toLowerCase().includes(query));

      const matchesPriority =
        priorityFilter === 'all' || task.priority === priorityFilter;

      const matchesTag =
        !selectedTag || (task.tag && task.tag.toLowerCase() === selectedTag.toLowerCase());

      return (
        matchesSearch &&
        matchesPriority &&
        matchesTag
      );
    });
  }, [tasks, deferredSearchQuery, priorityFilter, onlyToday, onlyOverdue, selectedTag]);

  // Smart natural-language quick task parser (#tag, !high/!med/!low, @today)
  const handleQuickAddTask = useCallback(async (columnId: ColumnId, rawInput: string) => {
    let text = rawInput.trim();
    if (!text) return;

    let priority: Priority = 'medium';
    let impact: Impact = null;
    let tag: string | undefined;
    let dueDate: string | undefined;
    let isTodayTop3 = false;

    text = text.replace(/(?:^|\s)#([a-zA-Z0-9_-]+)/, (_match, capturedTag: string) => {
      tag = capturedTag;
      return '';
    });
    text = text.replace(/(?:^|\s)!(high|med|medium|low)\b/i, (_match, p: string) => {
      const lower = p.toLowerCase();
      priority = lower === 'high' ? 'high' : lower === 'low' ? 'low' : 'medium';
      if (priority === 'high') impact = 'high';
      return '';
    });
    text = text.replace(/(?:^|\s)@today\b/i, () => {
      dueDate = getLocalDateString();
      isTodayTop3 = true;
      return '';
    });

    const cleanTitle = text.replace(/\s+/g, ' ').trim() || rawInput.trim();
    await createTask({
      title: cleanTitle,
      column: columnId,
      priority,
      impact,
      tag,
      dueDate,
      isTodayTop3,
      subtasks: [],
    });
    soundService.playSuccess();
    showToast(`Added "${cleanTitle}"`);
  }, [createTask, showToast]);

  // Task Handlers (stable identities so memoized board components don't re-render)
  const handleOpenNewTask = useCallback((columnId: ColumnId = 'TODO') => {
    setDefaultTaskDate('');
    setDefaultTaskTime('');
    setEditingTask(null);
    setDefaultColumnForNewTask(columnId);
    setIsTaskModalOpen(true);
  }, []);

  const handleOpenEditTask = useCallback((task: Task) => {
    setEditingTask(task);
    setIsTaskModalOpen(true);
  }, []);

  const handleSaveTask = async (data: {
    id?: string;
    title: string;
    description?: string;
    column: ColumnId;
    priority: Priority;
    impact?: Impact;
    recurrence?: Recurrence;
    why?: string;
    expectedOutcome?: string;
    result?: string;
    dueDate?: string;
    dueTime?: string;
    tag?: string;
    subtasks?: Subtask[];
    isTodayTop3?: boolean;
  }) => {
    if (data.id) {
      await updateTask(data.id, {
        title: data.title,
        description: data.description,
        column: data.column,
        priority: data.priority,
        impact: data.impact || null,
        recurrence: data.recurrence || null,
        why: data.why,
        expectedOutcome: data.expectedOutcome,
        result: data.result,
        dueDate: data.dueDate,
        dueTime: data.dueDate ? data.dueTime : undefined,
        tag: data.tag,
        subtasks: data.subtasks || [],
        isTodayTop3: data.isTodayTop3,
      });
      if (focusTask && focusTask.id === data.id) {
        setFocusTask((prev) => (prev ? { ...prev, ...data } : null));
      }
    } else {
      await createTask({
        title: data.title,
        description: data.description,
        column: data.column,
        priority: data.priority,
        impact: data.impact || null,
        recurrence: data.recurrence || null,
        why: data.why,
        expectedOutcome: data.expectedOutcome,
        result: data.result,
        dueDate: data.dueDate,
        dueTime: data.dueDate ? data.dueTime : undefined,
        tag: data.tag,
        subtasks: data.subtasks,
        isTodayTop3: data.isTodayTop3,
      });
    }
  };

  // Convert Task to Sticky Note (for non-actionable tasks)
  const handleConvertTaskToNote = async (task: Task) => {
    const parts = [
      task.description || '',
      task.why ? `Why it mattered: ${task.why}` : '',
      task.expectedOutcome ? `Outcome: ${task.expectedOutcome}` : '',
    ].filter(Boolean);

    await createNote({
      title: task.title,
      content: parts.join('\n\n') || undefined,
      category: 'idea',
      tag: task.tag || 'Idea',
      priority: task.priority,
      color: task.impact === 'high' ? 'yellow' : 'blue',
    });

    await deleteTask(task.id);
  };

  const tasksSnapshotRef = useRef(tasks);
  tasksSnapshotRef.current = tasks;
  const editingTaskIdRef = useRef<string | null>(null);
  editingTaskIdRef.current = editingTask?.id ?? null;

  const executeDeleteTaskById = useCallback(async (taskId: string) => {
    const deletedTask = tasksSnapshotRef.current.find((t) => t.id === taskId);
    await deleteTask(taskId);
    if (editingTaskIdRef.current === taskId) {
      setIsTaskModalOpen(false);
      setEditingTask(null);
    }
    if (focusTaskIdRef.current === taskId) {
      resetFocusTimer();
      setIsFocusOpen(false);
      setFocusTask(null);
    }
    if (deletedTask) {
      showToast(`Deleted "${deletedTask.title}"`, () => {
        void createTask({
          title: deletedTask.title,
          description: deletedTask.description,
          column: deletedTask.column,
          priority: deletedTask.priority,
          impact: deletedTask.impact,
          recurrence: deletedTask.recurrence,
          why: deletedTask.why,
          expectedOutcome: deletedTask.expectedOutcome,
          dueDate: deletedTask.dueDate,
          dueTime: deletedTask.dueTime,
          tag: deletedTask.tag,
          subtasks: deletedTask.subtasks,
          isTodayTop3: deletedTask.isTodayTop3,
        });
      });
    }
  }, [deleteTask, resetFocusTimer, showToast, createTask]);

  const handleConfirmClearCompleted = async () => {
    const removed = await clearCompleted();
    setIsClearCompletedOpen(false);
    if (removed.length > 0) {
      showToast(`Deleted ${removed.length} completed task${removed.length === 1 ? '' : 's'}`, () => {
        void restoreTasksBulk(removed);
      });
    }
  };

  const handleDeleteTasksBulk = useCallback(
    async (ids: string[]) => {
      const removed = await deleteTasksBulk(ids);
      if (removed.length > 0) {
        showToast(`Deleted ${removed.length} task${removed.length === 1 ? '' : 's'}`, () => {
          void restoreTasksBulk(removed);
        });
      }
    },
    [deleteTasksBulk, restoreTasksBulk, showToast]
  );

  const handleConfirmClearAll = async () => {
    await clearAllTasks();
    setIsClearAllOpen(false);
  };

  const handleMarkAsDone = async (task: Task) => {
    await updateTask(task.id, { column: 'DONE' });
  };

  // Sticky Notes Handlers
  const handleOpenNewNote = () => {
    setEditingNote(null);
    setIsNoteModalOpen(true);
  };

  const handleOpenEditNote = (note: Note) => {
    setReadingNoteId(null);
    setEditingNote(note);
    setIsNoteModalOpen(true);
  };

  const handleSaveNote = async (data: {
    id?: string;
    title: string;
    content?: string;
    color: NoteColor;
    category?: NoteCategory;
    tag: string;
    priority: NotePriority;
    pinned: boolean;
    isBold?: boolean;
  }) => {
    if (data.id) {
      await updateNote(data.id, {
        title: data.title,
        content: data.content,
        color: data.color,
        category: data.category,
        tag: data.tag,
        priority: data.priority,
        pinned: data.pinned,
        isBold: data.isBold,
      });
    } else {
      await createNote({
        title: data.title,
        content: data.content,
        color: data.color,
        category: data.category,
        tag: data.tag,
        priority: data.priority,
        pinned: data.pinned,
        isBold: data.isBold,
      });
    }
  };

  const handleExecuteDeleteNote = async (id: string) => {
    const deletedNote = notes.find((n) => n.id === id);
    await deleteNote(id);
    if (isNoteModalOpen && editingNote?.id === id) {
      setIsNoteModalOpen(false);
      setEditingNote(null);
    }
    if (readingNoteId === id) {
      setReadingNoteId(null);
    }
    if (deletedNote) {
      showToast(`Deleted note "${deletedNote.title || 'Untitled'}"`, () => {
        void createNote({
          title: deletedNote.title,
          content: deletedNote.content,
          color: deletedNote.color,
          tag: deletedNote.tag,
          priority: deletedNote.priority,
          category: deletedNote.category,
          pinned: deletedNote.pinned,
          isBold: deletedNote.isBold,
        });
      });
    }
  };

  const handleConfirmClearAllNotes = async () => {
    await clearAllNotes();
    setIsClearAllNotesOpen(false);
  };

  // Convert Note to Kanban Task
  const handleStartConvertToTask = (note: Note) => {
    setConvertingNote(note);
  };

  const handleExecuteConvertToTask = async (params: {
    title: string;
    description?: string;
    column: ColumnId;
    priority: Priority;
    impact?: Impact;
    expectedOutcome?: string;
    dueDate?: string;
    tag?: string;
    deleteOriginalNote: boolean;
    noteId: string;
  }) => {
    await createTask({
      title: params.title,
      description: params.description,
      column: params.column,
      priority: params.priority,
      impact: params.impact || null,
      expectedOutcome: params.expectedOutcome,
      dueDate: params.dueDate,
      tag: params.tag,
      subtasks: [],
    });

    if (params.deleteOriginalNote && params.noteId) {
      await deleteNote(params.noteId);
    }

    setConvertingNote(null);
  };

  // Book Handlers
  const handleOpenNewBook = () => {
    setEditingBook(null);
    setIsBookModalOpen(true);
  };

  const handleOpenEditBook = (book: Book) => {
    setEditingBook(book);
    setIsBookModalOpen(true);
  };

  const handleSaveBook = async (bookData: {
    id?: string;
    title: string;
    author: string;
    cover?: string;
    coverColor?: string;
    description?: string;
    category?: BookCategory;
    status?: BookStatus;
    totalPages?: number;
    currentPage?: number;
    rating?: number;
  }) => {
    if (bookData.id) {
      await updateBook(bookData.id, {
        title: bookData.title,
        author: bookData.author,
        cover: bookData.cover,
        coverColor: bookData.coverColor,
        description: bookData.description,
        category: bookData.category,
        status: bookData.status,
        totalPages: bookData.totalPages,
        currentPage: bookData.currentPage,
        rating: bookData.rating,
      });
    } else {
      await createBook(bookData);
    }
  };

  const handleExecuteDeleteBook = async (id: string) => {
    const deletedBook = books.find((b) => b.id === id);
    await deleteBook(id);
    if (selectedDetailBook?.id === id) {
      setSelectedDetailBook(null);
    }
    if (isBookModalOpen && editingBook?.id === id) {
      setIsBookModalOpen(false);
      setEditingBook(null);
    }
    if (deletedBook) {
      showToast(`Deleted "${deletedBook.title}"`, () => {
        void createBook({
          title: deletedBook.title,
          author: deletedBook.author,
          cover: deletedBook.cover,
          coverColor: deletedBook.coverColor,
          description: deletedBook.description,
          category: deletedBook.category,
          status: deletedBook.status,
          totalPages: deletedBook.totalPages,
          currentPage: deletedBook.currentPage,
          rating: deletedBook.rating,
        });
      });
    }
  };

  const handleUploadBookPdf = useCallback(
    async (bookId: string, file: File) => {
      try {
        const res = await fetch(`/api/books/${encodeURIComponent(bookId)}/pdf`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/pdf' },
          body: file,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data?.error || 'Could not upload PDF.');
        }
        await updateBook(bookId, { hasPdf: true, pdfFileName: file.name });
        soundService.playSuccess();
        showToast(`PDF attached: ${file.name}`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'PDF upload failed');
      }
    },
    [updateBook, showToast]
  );

  const handleQuickUploadNewPdfBook = useCallback(
    async (file: File) => {
      const cleanTitle = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim() || 'Untitled PDF Book';
      const created = await createBook({
        title: cleanTitle,
        author: 'PDF Book',
        status: 'reading',
        category: 'Other',
      });
      await handleUploadBookPdf(created.id, file);
      setReadingPdfBookId(created.id);
    },
    [createBook, handleUploadBookPdf]
  );

  const handleRemoveBookPdf = useCallback(
    async (bookId: string) => {
      try {
        await fetch(`/api/books/${encodeURIComponent(bookId)}/pdf`, { method: 'DELETE' });
      } catch {
        /* ignore */
      }
      await updateBook(bookId, { hasPdf: false, pdfFileName: undefined });
      showToast('PDF removed from book');
    },
    [updateBook, showToast]
  );

  const handleConfirmClearAllBooks = async () => {
    await clearAllBooks();
    setIsClearAllBooksOpen(false);
  };

  // Convert Book Note / Idea to Task
  const handleStartConvertBookItem = (
    book: Book,
    item: { type: 'note' | 'idea'; data: BookNote | BookIdea }
  ) => {
    setConvertingBookItem({ book, item });
  };

  const handleExecuteConvertBookItem = async (params: {
    title: string;
    description?: string;
    column: ColumnId;
    priority: Priority;
    impact?: Impact;
    expectedOutcome?: string;
    dueDate?: string;
    tag?: string;
    deleteOriginal: boolean;
    itemType: 'note' | 'idea';
    itemId: string;
    bookId: string;
  }) => {
    await createTask({
      title: params.title,
      description: params.description,
      column: params.column,
      priority: params.priority,
      impact: params.impact || null,
      expectedOutcome: params.expectedOutcome,
      dueDate: params.dueDate,
      tag: params.tag,
      subtasks: [],
    });

    if (params.deleteOriginal) {
      if (params.itemType === 'note') {
        await deleteBookNote(params.bookId, params.itemId);
      } else {
        await deleteBookIdea(params.bookId, params.itemId);
      }
    }

    setConvertingBookItem(null);
  };

  // Export a consistent snapshot from storage, including history and checklists.
  const handleExportData = useCallback(async () => {
    try {
      const collections = await dbService.exportAllData();
      const backupPayload = {
        version: 8,
        exportedAt: new Date().toISOString(),
        ...collections,
        goals: collections.goals ?? [],
        bookmarks: collections.bookmarks ?? [],
      };
      const dataStr = JSON.stringify(backupPayload, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `lomi-backup-${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      // Revoke on next tick so the browser has time to start the download
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('Backup exported');
    } catch (error) {
      console.error('Could not export backup:', error);
      showToast('Backup export failed. Please try again.');
    }
  }, [showToast]);

  // Quick "N" shortcut to create a new item in the active view
  useEffect(() => {
    const onNewKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'n' || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (isCommandPaletteOpen || isShortcutsOpen || isTaskModalOpen || isNoteModalOpen || isBookModalOpen) return;
      e.preventDefault();
      if (activeView === 'notes') handleOpenNewNote();
      else if (activeView === 'books') handleOpenNewBook();
      else handleOpenNewTask('TODO');
    };
    window.addEventListener('keydown', onNewKey);
    return () => window.removeEventListener('keydown', onNewKey);
  }, [activeView, isCommandPaletteOpen, isShortcutsOpen, isTaskModalOpen, isNoteModalOpen, isBookModalOpen]);

  const handleImportData = useCallback(
    async (jsonFile: File): Promise<boolean> => {
      try {
        const text = await jsonFile.text();
        const backup = parseBackupText(text);

        if ('legacyTasks' in backup) {
          await dbService.replaceTasks(backup.legacyTasks);
        } else {
          await dbService.replaceAllData(backup);
        }

        window.location.reload();
        return true;
      } catch (err) {
        console.error('Failed to import backup JSON:', err);
      }
      return false;
    },
    []
  );

  const { dailyStreak, isStreakActiveToday } = useMemo(() => {
    const activeDates = new Set<string>();
    books.forEach((b) => b.sessions?.forEach((s) => s.date && activeDates.add(s.date)));
    tasks.forEach((t) => {
      if (t.column === 'DONE' && (t.completedAt || t.updatedAt)) {
        activeDates.add(getLocalDateString(new Date(t.completedAt || t.updatedAt)));
      }
      t.streakHistory?.forEach((d) => activeDates.add(d));
    });
    checklistItems.forEach((c) => c.completedAt && activeDates.add(getLocalDateString(new Date(c.completedAt))));
    journalEntries.forEach((j) => j.date && activeDates.add(j.date));

    const todayStr = getLocalDateString();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = getLocalDateString(yesterday);

    let streak = 0;
    const startFrom = activeDates.has(todayStr) ? new Date() : activeDates.has(yesterdayStr) ? yesterday : null;
    if (startFrom) {
      const check = new Date(startFrom);
      while (true) {
        const key = getLocalDateString(check);
        if (activeDates.has(key)) {
          streak++;
          check.setDate(check.getDate() - 1);
        } else {
          break;
        }
      }
    }
    return { dailyStreak: streak, isStreakActiveToday: activeDates.has(todayStr) };
  }, [books, tasks, checklistItems, journalEntries]);

  const smartReminders = useSmartReminders({
    tasks,
    dailyStreak,
    isStreakActiveToday,
    dueBills: finance.dueBills,
    financeSettings: finance.settings,
    onInAppAlert: (msg) => showToast(msg),
  });

  return (
    <div ref={shellRef} data-motion={motionEnabled ? 'on' : 'off'} className="app-shell reference-shell h-dvh overflow-hidden text-slate-900 flex flex-col selection:bg-purple-100 selection:text-purple-900">
      {/* Top Header & Navigation */}
      <Header
        activeView={activeView}
        onViewChange={(view) => {
          soundService.playPop();
          setActiveView(view);
        }}
        onNewTask={() => handleOpenNewTask('TODO')}
        onNewNote={handleOpenNewNote}
        onNewBook={handleOpenNewBook}
        onNewGalleryItem={() => {
          setActiveView('gallery');
        }}
        onOpenInstall={() => {
          if (isInstallable) {
            promptInstall();
          } else {
            setIsInstallModalOpen(true);
          }
        }}
        onExportData={handleExportData}
        onImportData={handleImportData}
        onClearCompleted={() => setIsClearCompletedOpen(true)}
        onClearAll={() => setIsClearAllOpen(true)}
        onClearAllNotes={() => setIsClearAllNotesOpen(true)}
        onClearAllBooks={() => setIsClearAllBooksOpen(true)}
        onClearAllGallery={clearAllGallery}
        doneCount={stats.done}
        totalTasksCount={stats.total}
        todayCount={stats.todayCount}
        notesCount={notes.length}
        booksCount={books.length}
        galleryCount={galleryStats.total}
        onOpenWeeklyReview={() => setIsWeeklyReviewOpen(true)}
        isInstallable={isInstallable}
        onOpenCommandPalette={() => {
          soundService.playWhoosh();
          setIsCommandPaletteOpen(true);
        }}
        activeFocus={focusTask ? {
          taskTitle: focusTask.title,
          formattedTime: focusTimer.formattedTime,
          isRunning: focusTimer.isRunning,
          isFinished: focusTimer.isFinished,
          onOpen: () => setIsFocusOpen(true),
          onToggle: focusTimer.toggle,
        } : null}
      />

      {/* Main Content Area */}
      <main id="main-content" className={`app-main flex-1 min-w-0 min-h-0 w-full mx-auto px-3 sm:px-6 lg:px-7 pt-3.5 sm:pt-6 pb-20 md:pb-6 ${activeView === 'calendar' ? 'calendar-main overflow-hidden' : activeView === 'board' ? 'overflow-hidden' : 'overflow-y-auto'}`}>
        <Suspense fallback={<ViewLoadingFallback />}>
        <div key={activeView} data-view={activeView} className="h-full min-h-0 app-view-enter">
        {activeView === 'today' ? (
          <TodayPage
            tasks={tasks}
            books={books}
            dueBills={finance.dueBills}
            todayGcalEvents={smartReminders.todayGcalEvents}
            nextUpcoming={smartReminders.nextUpcoming}
            remindersEnabled={smartReminders.remindersEnabled}
            notificationPermission={smartReminders.notificationPermission}
            onToggleReminders={() => void smartReminders.toggleReminders()}
            onRequestNotificationPermission={() => void smartReminders.requestDesktopPermission()}
            isRefreshingGcal={smartReminders.isRefreshingGcal}
            onRefreshGcal={() => void smartReminders.refreshCalendarEvents()}
            dailyStreak={dailyStreak}
            isStreakActiveToday={isStreakActiveToday}
            hasReviewedThisWeek={weeklyReviews.hasReviewedThisWeek}
            onOpenWeeklyReview={() => setIsWeeklyReviewOpen(true)}
            onQuickAddTodayTask={(raw) => {
              void handleQuickAddTask('TODO', `${raw} @today`);
            }}
            onQuickSaveNote={(title) => {
              void createNote({ title });
              showToast(`Saved note "${title}"`);
            }}
            onToggleTaskDone={toggleTaskDone}
            onToggleTodayStar={toggleTodayTop3}
            onStartFocus={handleStartFocus}
            onEditTask={handleOpenEditTask}
            onNewScheduledTask={(date, time) => {
              setDefaultTaskDate(date);
              setDefaultTaskTime(time || '');
              handleOpenNewTask('TODO');
            }}
            onLogBookPages={(bookId, newPage) => {
              void updateReadingProgress(bookId, newPage, true);
              showToast(`📖 Logged reading progress (page ${newPage})`);
            }}
            onConvertGcalEventsToBoard={(events, opts) => {
              void convertCalendarEventsToBoard(events, opts).then(({ addedCount, undo }) => {
                if (addedCount > 0) {
                  showToast(
                    `✓ Added ${addedCount} calendar ${addedCount === 1 ? 'event' : 'events'} to Board`,
                    undo
                  );
                } else {
                  showToast('Already on your Board');
                }
              });
            }}
            onNavigate={setActiveView}
          />
        ) : activeView === 'board' ? (
          /* 1. Kanban Board View */
          <div className="board-workspace h-full min-h-0 flex flex-col gap-2.5 sm:gap-3">
            <WorkspaceHero
              stats={stats}
              greeting={getGreeting().text}
              onNewTask={() => handleOpenNewTask('TODO')}
              motionEnabled={motionEnabled}
              onToggleMotion={toggleMotion}
              dailyStreak={dailyStreak}
              isStreakActiveToday={isStreakActiveToday}
            />

            {/* Filters Row */}
            <SearchBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              priorityFilter={priorityFilter}
              onPriorityFilterChange={setPriorityFilter}
              onlyToday={onlyToday}
              onToggleOnlyToday={() => setOnlyToday((prev) => !prev)}
              todayCount={stats.todayCount}
              onlyOverdue={onlyOverdue}
              onToggleOnlyOverdue={() => setOnlyOverdue((prev) => !prev)}
              overdueCount={overdueCount}
              selectedTag={selectedTag}
              onTagChange={setSelectedTag}
              availableTags={availableTags}
              searchInputRef={searchInputRef}
            />

            {/* Kanban Board */}
            <div className="flex-1 min-h-0 pt-0.5">
              <Board
                tasks={filteredTasks}
                allTasks={tasks}
                onMoveTask={moveTask}
                onAddTask={handleOpenNewTask}
                onQuickAddTask={handleQuickAddTask}
                onEditTask={handleOpenEditTask}
                onFocusTask={handleStartFocus}
                onDeleteTask={executeDeleteTaskById}
                onToggleTaskDone={toggleTaskDone}
                onToggleToday={toggleTodayTop3}
                onToggleSubtask={toggleSubtask}
                onAddSubtask={addSubtask}
                onDeleteSubtask={deleteSubtask}
                onDeleteTasksBulk={handleDeleteTasksBulk}
                onClearDone={() => setIsClearCompletedOpen(true)}
              />
            </div>
          </div>
        ) : activeView === 'calendar' ? (
          <CalendarPage
            tasks={tasks}
            gcalEvents={smartReminders.gcalEvents}
            gcalUrl={smartReminders.gcalUrl}
            gcalAccount={smartReminders.gcalAccount}
            gcalSyncedAt={smartReminders.lastSyncedAt}
            gcalError={smartReminders.gcalError}
            isSyncingGcal={smartReminders.isRefreshingGcal}
            onConnectGoogleCalendar={async (raw) => {
              const ok = await smartReminders.connectGoogleCalendar(raw);
              if (ok) showToast('✓ Google Calendar connected & saved');
              return ok;
            }}
            onImportIcsText={async (text) => {
              const ok = await smartReminders.importIcsText(text);
              if (ok) showToast('✓ Calendar events imported & saved');
              return ok;
            }}
            onDisconnectGoogleCalendar={async () => {
              await smartReminders.disconnectGoogleCalendar();
              showToast('Disconnected Google Calendar');
            }}
            onRefreshGoogleCalendar={() => smartReminders.refreshCalendarEvents()}
            onConvertEventsToBoard={async (events, opts) => {
              const { addedCount, undo } = await convertCalendarEventsToBoard(events, opts);
              if (addedCount > 0) {
                showToast(
                  `✓ Added ${addedCount} calendar ${addedCount === 1 ? 'event' : 'events'} to Board`,
                  undo
                );
              } else {
                showToast('Already on your Board');
              }
            }}
            onNavigateToBoard={() => setActiveView('board')}
            onEditTask={handleOpenEditTask}
            onRescheduleTask={(taskId, dueDate, dueTime) => updateTask(taskId, { dueDate, dueTime })}
            onDeleteTask={executeDeleteTaskById}
            onNewTask={(date, time) => {
              handleOpenNewTask('TODO');
              setDefaultTaskDate(date);
              setDefaultTaskTime(time || '');
            }}
          />
        ) : activeView === 'gallery' ? (
          /* Standalone Inspiration Gallery & Moodboard View */
          <GalleryPage
            items={galleryItems}
            stats={galleryStats}
            onAddItem={addGalleryItem}
            onAddItemsBulk={addGalleryItemsBulk}
            onUpdateItem={updateGalleryItem}
            onDeleteItem={deleteGalleryItem}
            onToggleFavorite={toggleGalleryFavorite}
            onClearAll={clearAllGallery}
            onConvertToTask={(item) => {
              createTask({
                title: item.caption,
                description: item.notes || (item.sourceUrl ? `Source: ${item.sourceUrl}` : ''),
                column: 'TODO',
                priority: 'medium',
                subtasks: [],
              });
              setActiveView('board');
            }}
          />
        ) : activeView === 'notes' ? (
          /* 5. Sticky Notes View */
          <NotesPage
            notes={notes}
            onNewNote={handleOpenNewNote}
            onQuickCreateNote={(title, color) => {
              void createNote({ title, color });
              soundService.playSuccess();
              showToast(`Saved note "${title}"`);
            }}
            onEditNote={handleOpenEditNote}
            onOpenNote={(note) => setReadingNoteId(note.id)}
            onDeleteNote={handleExecuteDeleteNote}
            onTogglePinNote={togglePinNote}
            onToggleBoldNote={toggleBoldNote}
            onConvertToTask={handleStartConvertToTask}
          />
        ) : activeView === 'books' ? (
          /* 6. Book Tracking View */
          <BooksPage
            books={books}
            stats={bookStats}
            onNewBook={handleOpenNewBook}
            onUploadPdfBook={handleQuickUploadNewPdfBook}
            onOpenBook={(b) => setSelectedDetailBook(b)}
            onEditBook={handleOpenEditBook}
            onDeleteBook={handleExecuteDeleteBook}
            onTogglePinBook={togglePinBook}
            onReorderBooks={reorderBooks}
            onQuickProgress={(b) => setQuickProgressBook(b)}
            onAddNote={(b) => setSelectedDetailBook(b)}
            onAddIdea={(b) => setSelectedDetailBook(b)}
          />
        ) : activeView === 'finance' ? (
          <FinancePage
            transactions={finance.transactions}
            accounts={finance.accounts}
            accountBalances={finance.accountBalances}
            totalAccountsBalance={finance.totalAccountsBalance}
            bills={finance.bills}
            dueBills={finance.dueBills}
            remindersEnabled={smartReminders.remindersEnabled}
            onToggleReminders={() => void smartReminders.toggleReminders()}
            isRefreshingRates={finance.isRefreshingRates}
            onRefreshExchangeRates={() => {
              void finance.refreshExchangeRates(true).then((rates) => {
                if (rates) {
                  showToast(
                    `✓ Current price: 1 USD = ${rates.usdToEtb} ETB · 1 EUR = ${rates.eurToEtb} ETB`
                  );
                } else {
                  showToast('Offline — using saved exchange rate (you can also type a custom rate)');
                }
              });
            }}
            settings={finance.settings}
            onReloadTransactions={async () => {
              const added = await finance.reloadTransactions();
              if (added > 0) {
                showToast(`Synced ${added} new item${added === 1 ? '' : 's'} from Telegram`);
              }
            }}
            onUpdateSettings={finance.updateSettings}
            onAddAccount={(input) => {
              const acc = finance.addAccount(input);
              if (acc) showToast(`Added bank account "${acc.name}"`);
            }}
            onUpdateAccount={(id, patch) => {
              finance.updateAccount(id, patch);
              showToast('Updated bank account');
            }}
            onDeleteAccount={(id) => {
              const undo = finance.deleteAccount(id);
              showToast('Removed bank account', undo);
            }}
            onAddFixedBill={(input) => {
              const bill = finance.addFixedBill(input);
              if (bill) showToast(`Added fixed monthly bill "${bill.title}"`);
            }}
            onUpdateFixedBill={finance.updateFixedBill}
            onDeleteFixedBill={(id) => {
              const undo = finance.deleteFixedBill(id);
              showToast('Removed fixed bill', undo);
            }}
            onPayFixedBill={(params) => {
              const tx = finance.payFixedBill(params);
              if (tx) showToast(`✓ Paid "${tx.title}" (${params.monthKey})`);
            }}
            onAddTransaction={(input) => {
              finance.addTransaction(input);
              showToast(
                input.type === 'income'
                  ? `Added money: "${input.title}"`
                  : input.type === 'transfer'
                  ? `Completed transfer`
                  : input.isPrivate
                  ? `Logged private expense`
                  : `Logged expense: "${input.title}"`
              );
            }}
            onUpdateTransaction={(id, patch) => {
              finance.updateTransaction(id, patch);
            }}
            onDeleteTransaction={(id) => {
              const undo = finance.deleteTransaction(id);
              showToast('Deleted transaction', undo);
            }}
            onResetAllFinance={async () => {
              await finance.resetAllFinanceData();
              showToast('Finance cleared — ready for your new account');
            }}
          />
        ) : (
          /* Execution & Focus Analytics */
          <AnalyticsPage
            tasks={tasks}
            notes={notes}
            books={books}
            checklistItems={checklistItems}
            checklistStats={checklistStats}
            journalEntries={journalEntries}
            journalStats={journalStats}
            onNavigate={(v) => setActiveView(v as ActiveAppView)}
          />
        )}
        </div>
        </Suspense>
      </main>

      {/* Task Create / Edit Modal */}
      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => {
          setIsTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
        onDelete={executeDeleteTaskById}
        onMoveToNote={handleConvertTaskToNote}
        onToggleToday={toggleTodayTop3}
        onArchive={archiveTask}
        initialTask={editingTask}
        defaultColumn={defaultColumnForNewTask}
        defaultDueDate={defaultTaskDate}
        defaultDueTime={defaultTaskTime}
      />

      {/* Sticky Note Create / Edit Modal */}
      {readingNote && <NoteDetailModal
        key={readingNote.id}
        note={readingNote}
        onClose={() => setReadingNoteId(null)}
        onEdit={handleOpenEditNote}
      />}
      <NoteModal
        isOpen={isNoteModalOpen}
        onClose={() => {
          setIsNoteModalOpen(false);
          setEditingNote(null);
        }}
        onSave={handleSaveNote}
        onDelete={handleExecuteDeleteNote}
        initialNote={editingNote}
      />

      {/* Convert Note to Kanban Task Modal */}
      <ConvertToTaskModal
        isOpen={Boolean(convertingNote)}
        onClose={() => setConvertingNote(null)}
        note={convertingNote}
        onConvert={handleExecuteConvertToTask}
      />

      {/* Book Create / Edit Modal */}
      <BookModal
        isOpen={isBookModalOpen}
        onClose={() => {
          setIsBookModalOpen(false);
          setEditingBook(null);
        }}
        onSave={handleSaveBook}
        onDelete={handleExecuteDeleteBook}
        initialBook={editingBook}
      />

      {/* Book Detail Modal */}
      {selectedDetailBook && (
        <BookDetailModal
          isOpen={Boolean(selectedDetailBook)}
          onClose={() => setSelectedDetailBook(null)}
          book={activeDetailBook || selectedDetailBook}
          onEdit={(b) => {
            setSelectedDetailBook(null);
            handleOpenEditBook(b);
          }}
          onQuickProgress={(b) => setQuickProgressBook(b)}
          onReadPdf={(b) => {
            setSelectedDetailBook(null);
            setReadingPdfBookId(b.id);
          }}
          onUploadPdf={async (bookId, file) => {
            await handleUploadBookPdf(bookId, file);
            setSelectedDetailBook(null);
            setReadingPdfBookId(bookId);
          }}
          onDelete={(id) => handleExecuteDeleteBook(id)}
          onUpdateStatus={(bookId, status) => updateBook(bookId, { status })}
          onAddNote={(bookId, noteData) => addBookNote(bookId, noteData)}
          onUpdateNote={(bookId, noteId, updates) => updateBookNote(bookId, noteId, updates)}
          onDeleteNote={(bookId, noteId) => deleteBookNote(bookId, noteId)}
          onAddIdea={(bookId, ideaData) => addBookIdea(bookId, ideaData)}
          onUpdateIdea={(bookId, ideaId, updates) => updateBookIdea(bookId, ideaId, updates)}
          onDeleteIdea={(bookId, ideaId) => deleteBookIdea(bookId, ideaId)}
          onDeleteSession={(bookId, sessionId) => deleteReadingSession(bookId, sessionId)}
          onConvertToTask={(b, item) => handleStartConvertBookItem(b, item)}
        />
      )}

      {/* Quick Progress Modal */}
      {quickProgressBook && (
        <QuickProgressModal
          isOpen={Boolean(quickProgressBook)}
          onClose={() => setQuickProgressBook(null)}
          book={quickProgressBook}
          onSaveProgress={(bookId, pages, logSession, note) =>
            updateReadingProgress(bookId, pages, logSession, note)
          }
        />
      )}

      {/* Built-in PDF Book Reader Modal */}
      {readingPdfBookId && (
        <BookPdfReaderModal
          isOpen={Boolean(readingPdfBookId)}
          book={books.find((b) => b.id === readingPdfBookId) || null}
          onClose={() => setReadingPdfBookId(null)}
          onUpdatePage={(bookId, newPage) => {
            void updateReadingProgress(bookId, newPage, true);
          }}
          onUpdateTotalPages={(bookId, totalPages) => {
            const b = books.find((item) => item.id === bookId);
            const cur = b?.currentPage || 0;
            const progress = totalPages > 0 ? Math.min(100, Math.round((cur / totalPages) * 100)) : b?.progress || 0;
            void updateBook(bookId, { totalPages, progress });
          }}
          onReplacePdf={handleUploadBookPdf}
          onRemovePdf={handleRemoveBookPdf}
        />
      )}

      {/* Convert Book Item to Task Modal */}
      {convertingBookItem && (
        <ConvertBookItemToTaskModal
          isOpen={Boolean(convertingBookItem)}
          onClose={() => setConvertingBookItem(null)}
          book={convertingBookItem.book}
          item={convertingBookItem.item}
          onConvert={handleExecuteConvertBookItem}
        />
      )}

      {/* Focus Mode Overlay */}
      {focusTask && isFocusOpen && (
        <FocusMode
          task={focusTask}
          timer={focusTimer}
          onMinimize={() => setIsFocusOpen(false)}
          onClose={() => {
            focusTimer.reset();
            setIsFocusOpen(false);
            setFocusTask(null);
          }}
          onMarkAsDone={(t) => handleMarkAsDone(t)}
          onToggleSubtask={(taskId, subtaskId) => toggleSubtask(taskId, subtaskId)}
          onRecordSession={(session) => recordFocusSession(session)}
        />
      )}

      {/* Progressive Web App / Desktop Install Modal */}
      <InstallGuideModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
        canNativeInstall={isInstallable}
        onNativeInstall={promptInstall}
      />

      {/* Clear Completed Tasks Confirmation */}
      <ConfirmModal
        isOpen={isClearCompletedOpen}
        onCancel={() => setIsClearCompletedOpen(false)}
        onConfirm={handleConfirmClearCompleted}
        title="Clear Completed Tasks"
        message="Are you sure you want to remove all completed tasks? They will be permanently removed."
        confirmLabel="Clear All Done"
      />

      {/* Clear All Tasks Confirmation */}
      <ConfirmModal
        isOpen={isClearAllOpen}
        onCancel={() => setIsClearAllOpen(false)}
        onConfirm={handleConfirmClearAll}
        title="Clear Entire Board"
        message="Are you sure you want to delete all tasks across all columns? This action is permanent and cannot be undone."
        confirmLabel="Clear Board"
      />

      {/* Clear All Sticky Notes Confirmation */}
      <ConfirmModal
        isOpen={isClearAllNotesOpen}
        onCancel={() => setIsClearAllNotesOpen(false)}
        onConfirm={handleConfirmClearAllNotes}
        title="Clear All Sticky Notes"
        message="Are you sure you want to delete all sticky notes? This action cannot be undone."
        confirmLabel="Clear All Notes"
      />

      {/* Clear All Books Confirmation */}
      <ConfirmModal
        isOpen={isClearAllBooksOpen}
        onCancel={() => setIsClearAllBooksOpen(false)}
        onConfirm={handleConfirmClearAllBooks}
        title="Clear All Books"
        message="Are you sure you want to delete all books from your reading list? All progress and notes will be permanently removed."
        confirmLabel="Clear All Books"
      />

      {/* Theme & Appearance Customization Modal */}
      <ThemeModal
        isOpen={isThemeModalOpen}
        onClose={closeThemeModal}
      />

      {/* Global Command Palette (Ctrl+K) */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        tasks={tasks}
        notes={notes}
        books={books}
        isDark={isDark}
        onToggleTheme={toggleMode}
        onActivateVipGold={() => {
          setMode('dark');
          setColor('gold');
          soundService.playSuccess();
          showToast('👑 VIP Imperial Gold Theme Activated');
        }}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
        onOpenWeeklyReview={() => setIsWeeklyReviewOpen(true)}
        onQuickCreateTask={(rawInput) => {
          void handleQuickAddTask('TODO', rawInput);
        }}
        onQuickCreateNote={(title) => {
          void createNote({ title });
          soundService.playSuccess();
          showToast(`Saved note "${title}"`);
        }}
        currencyLabel={finance.settings.currency}
        onQuickLogExpense={(title, amount) => {
          const cur = finance.settings.currency;
          const amountEtb =
            cur === 'USD'
              ? amount * finance.settings.usdToEtb
              : cur === 'EUR'
              ? amount * finance.settings.eurToEtb
              : amount;
          const created = finance.addTransaction({
            title,
            amount: amountEtb,
            type: 'expense',
            category: 'other',
            accountId: finance.accounts[0]?.id,
          });
          if (created) {
            showToast(`Logged "${title}" (${amount.toLocaleString()} ${cur})`, () => {
              finance.deleteTransaction(created.id);
            });
          }
        }}
        onNavigate={setActiveView}
        onNewTask={() => handleOpenNewTask('TODO')}
        onNewNote={handleOpenNewNote}
        onNewBook={handleOpenNewBook}
        onEditTask={handleOpenEditTask}
        onOpenNote={(note) => {
          setActiveView('notes');
          setReadingNoteId(note.id);
        }}
        onOpenBook={(book) => {
          setActiveView('books');
          setSelectedDetailBook(book);
        }}
      />

      {/* Guided 3-Step Weekly Review & Reset Wizard */}
      <WeeklyReviewModal
        isOpen={isWeeklyReviewOpen}
        onClose={() => setIsWeeklyReviewOpen(false)}
        tasks={tasks}
        books={books}
        pastReviews={weeklyReviews.reviews}
        currentWeekKey={weeklyReviews.currentWeekKey}
        onRescheduleTask={(taskId, newDate) => {
          void updateTask(taskId, { dueDate: newDate });
          showToast(`Rescheduled to ${newDate}`);
        }}
        onMoveToBacklog={(taskId) => {
          void moveTask(taskId, 'BACKLOG', 0);
          showToast('Moved task to Backlog');
        }}
        onArchiveTask={(taskId) => {
          void archiveTask(taskId);
          showToast('Archived task');
        }}
        onStarTaskForToday={(taskId) => {
          void toggleTodayTop3(taskId);
          showToast('Starred task for Today');
        }}
        onCompleteReview={(input) => {
          weeklyReviews.saveWeeklyReview(input);
          showToast('🎉 Weekly Reset complete! (+30 🪙 · +50 XP)');
        }}
      />

      {/* Keyboard Shortcuts Guide (?) */}
      <ShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />

      {/* Toast Feedback & Undo Bar */}
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default App;
