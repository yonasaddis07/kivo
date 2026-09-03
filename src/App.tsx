import { lazy, Suspense, useState, useMemo, useRef, useCallback, useEffect } from 'react';
import { Task, ColumnId, PriorityFilter, Priority, Impact, ImpactFilter, Subtask, Recurrence } from './types/task';
import { Note, NoteColor, NotePriority } from './types/note';
import { Book, BookNote, BookIdea, BookStatus, BookCategory } from './types/book';
import { JournalEntry } from './types/journal';
import { useTasks } from './hooks/useTasks';
import { useNotes } from './hooks/useNotes';
import { useReviews } from './hooks/useReviews';
import { useBooks } from './hooks/useBooks';
import { useJournal } from './hooks/useJournal';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { usePWAInstall } from './hooks/usePWAInstall';
import { Header, ActiveAppView } from './components/Header';
import { Stats } from './components/Stats';
import { SearchBar } from './components/SearchBar';
import { Board } from './components/Board';
import { TaskModal } from './components/TaskModal';
import { ConfirmModal } from './components/ConfirmModal';
import { FocusMode } from './components/FocusMode';
import { JournalModal } from './components/journal/JournalModal';
import { JournalDetailModal } from './components/journal/JournalDetailModal';
import { BoardCleanupModal } from './components/BoardCleanupModal';
import { ParetoFocusModal } from './components/ParetoFocusModal';
import { ParetoReviewModal } from './components/ParetoReviewModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { InstallGuideModal } from './components/InstallGuideModal';
import { NoteModal } from './components/notes/NoteModal';
import { ConvertToTaskModal } from './components/notes/ConvertToTaskModal';
import { BookModal } from './components/books/BookModal';
import { BookDetailModal } from './components/books/BookDetailModal';
import { QuickProgressModal } from './components/books/QuickProgressModal';
import { ConvertBookItemToTaskModal } from './components/books/ConvertBookItemToTaskModal';
import { CurrentlyReadingWidget } from './components/books/CurrentlyReadingWidget';
import { PhoneNotificationModal } from './components/notifications/PhoneNotificationModal';
import { useRoutines } from './hooks/useRoutines';
import { notificationService } from './services/notificationService';
import { dbService } from './services/database';

const TodayPage = lazy(() =>
  import('./components/today/TodayPage').then(({ TodayPage }) => ({ default: TodayPage }))
);
const ParetoPage = lazy(() =>
  import('./components/pareto/ParetoPage').then(({ ParetoPage }) => ({ default: ParetoPage }))
);
const ReviewPage = lazy(() =>
  import('./components/review/ReviewPage').then(({ ReviewPage }) => ({ default: ReviewPage }))
);
const NotesPage = lazy(() =>
  import('./components/notes/NotesPage').then(({ NotesPage }) => ({ default: NotesPage }))
);
const BooksPage = lazy(() =>
  import('./components/books/BooksPage').then(({ BooksPage }) => ({ default: BooksPage }))
);
const JournalPage = lazy(() =>
  import('./components/journal/JournalPage').then(({ JournalPage }) => ({ default: JournalPage }))
);
const AnalyticsPage = lazy(() =>
  import('./components/analytics/AnalyticsPage').then(({ AnalyticsPage }) => ({ default: AnalyticsPage }))
);
const RoutinesPage = lazy(() =>
  import('./components/routines/RoutinesPage').then(({ RoutinesPage }) => ({ default: RoutinesPage }))
);

const ViewLoadingFallback = () => (
  <div className="flex min-h-[40vh] items-center justify-center" role="status" aria-live="polite">
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-600 shadow-sm">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-purple-200 border-t-purple-600" />
      Loading workspace…
    </div>
  </div>
);

export function App() {
  // Navigation State (6 Main Views + Books + Journal)
  const [activeView, setActiveView] = useState<ActiveAppView>('board');

  // Kanban Tasks Hook
  const {
    tasks,
    stats,
    createTask,
    updateTask,
    deleteTask,
    moveTask,
    toggleSubtask,
    toggleTodayTop3,
    setTodayTasks,
    archiveTask,
    recordFocusSession,
    clearCompleted,
    clearAllTasks,
  } = useTasks();

  // Sticky Notes Hook
  const {
    notes,
    createNote,
    updateNote,
    deleteNote,
    togglePinNote,
    clearAllNotes,
  } = useNotes();

  // Weekly Reviews Hook
  const {
    reviews,
    saveReview,
    deleteReview,
  } = useReviews();

  // Books Hook
  const {
    books,
    bookStats,
    createBook,
    updateBook,
    deleteBook,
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

  // Daily Journal Hook
  const {
    entries: journalEntries,
    journalStats,
    createEntry: createJournalEntry,
    updateEntry: updateJournalEntry,
    deleteEntry: deleteJournalEntry,
    togglePinEntry: togglePinJournalEntry,
    clearAllEntries: clearAllJournalEntries,
  } = useJournal();

  // Daily Routines Hook (Standalone)
  const {
    routines,
    stats: routineStats,
    addRoutine,
    toggleRoutine,
    deleteRoutine,
    clearAllRoutines,
  } = useRoutines();

  const { isInstallable, promptInstall } = usePWAInstall();

  // Tasks Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');
  const [impactFilter, setImpactFilter] = useState<ImpactFilter>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Kanban Modals state
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [defaultColumnForNewTask, setDefaultColumnForNewTask] = useState<ColumnId>('TODO');
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);
  const [isClearCompletedOpen, setIsClearCompletedOpen] = useState(false);
  const [isClearAllOpen, setIsClearAllOpen] = useState(false);
  const [focusTask, setFocusTask] = useState<Task | null>(null);
  const [isParetoModalOpen, setIsParetoModalOpen] = useState(false);
  const [isParetoReviewOpen, setIsParetoReviewOpen] = useState(false);
  const [isCleanupModalOpen, setIsCleanupModalOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [isPhoneModalOpen, setIsPhoneModalOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4000);
  }, []);

  // Automated Morning Daily Briefing Dispatcher
  useEffect(() => {
    // Check when tasks change or on mount
    notificationService.checkAndTriggerMorningBriefing(tasks);

    // Periodically evaluate every 60 seconds
    const interval = setInterval(() => {
      notificationService.checkAndTriggerMorningBriefing(tasks);
    }, 60000);

    return () => clearInterval(interval);
  }, [tasks]);

  // Sticky Notes Modals state
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [deletingNoteId, setDeletingNoteId] = useState<string | null>(null);
  const [convertingNote, setConvertingNote] = useState<Note | null>(null);
  const [isClearAllNotesOpen, setIsClearAllNotesOpen] = useState(false);

  // Book Tracking Modals state
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [selectedDetailBook, setSelectedDetailBook] = useState<Book | null>(null);
  const [quickProgressBook, setQuickProgressBook] = useState<Book | null>(null);
  const [deletingBookId, setDeletingBookId] = useState<string | null>(null);
  const [isClearAllBooksOpen, setIsClearAllBooksOpen] = useState(false);
  const [convertingBookItem, setConvertingBookItem] = useState<{
    book: Book;
    item: { type: 'note' | 'idea'; data: BookNote | BookIdea };
  } | null>(null);

  // Journal Modals state
  const [isJournalModalOpen, setIsJournalModalOpen] = useState(false);
  const [editingJournalEntry, setEditingJournalEntry] = useState<JournalEntry | null>(null);
  const [selectedDetailJournalEntry, setSelectedDetailJournalEntry] = useState<JournalEntry | null>(null);
  const [journalInitialTemplateId, setJournalInitialTemplateId] = useState<string | undefined>(undefined);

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

  // Filter tasks based on search, priority, impact, and tag
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        task.title.toLowerCase().includes(query) ||
        (task.description && task.description.toLowerCase().includes(query)) ||
        (task.tag && task.tag.toLowerCase().includes(query)) ||
        (task.why && task.why.toLowerCase().includes(query)) ||
        (task.expectedOutcome && task.expectedOutcome.toLowerCase().includes(query));

      const matchesPriority =
        priorityFilter === 'all' || task.priority === priorityFilter;

      const matchesImpact =
        impactFilter === 'all' ||
        (impactFilter === 'high' && task.impact === 'high') ||
        (impactFilter === 'medium' && task.impact === 'medium') ||
        (impactFilter === 'low' && task.impact === 'low') ||
        (impactFilter === 'unrated' && !task.impact);

      const matchesTag =
        !selectedTag || (task.tag && task.tag.toLowerCase() === selectedTag.toLowerCase());

      return (
        matchesSearch &&
        matchesPriority &&
        matchesImpact &&
        matchesTag
      );
    });
  }, [tasks, searchQuery, priorityFilter, impactFilter, selectedTag]);

  // Task Handlers
  const handleOpenNewTask = (columnId: ColumnId = 'TODO') => {
    setEditingTask(null);
    setDefaultColumnForNewTask(columnId);
    setIsTaskModalOpen(true);
  };

  const handleOpenEditTask = (task: Task) => {
    setEditingTask(task);
    setIsTaskModalOpen(true);
  };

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

  const handleRequestDeleteTask = (taskId: string) => {
    setDeletingTaskId(taskId);
  };

  const handleConfirmDeleteTask = async () => {
    if (deletingTaskId) {
      await deleteTask(deletingTaskId);
      setDeletingTaskId(null);
      if (isTaskModalOpen && editingTask?.id === deletingTaskId) {
        setIsTaskModalOpen(false);
        setEditingTask(null);
      }
      if (focusTask?.id === deletingTaskId) {
        setFocusTask(null);
      }
    }
  };

  const handleConfirmClearCompleted = async () => {
    await clearCompleted();
    setIsClearCompletedOpen(false);
  };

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
    setEditingNote(note);
    setIsNoteModalOpen(true);
  };

  const handleSaveNote = async (data: {
    id?: string;
    title: string;
    content?: string;
    color: NoteColor;
    tag: string;
    priority: NotePriority;
    pinned: boolean;
  }) => {
    if (data.id) {
      await updateNote(data.id, {
        title: data.title,
        content: data.content,
        color: data.color,
        tag: data.tag,
        priority: data.priority,
        pinned: data.pinned,
      });
    } else {
      await createNote({
        title: data.title,
        content: data.content,
        color: data.color,
        tag: data.tag,
        priority: data.priority,
        pinned: data.pinned,
      });
    }
  };

  const handleRequestDeleteNote = (id: string) => {
    setDeletingNoteId(id);
  };

  const handleConfirmDeleteNote = async () => {
    if (deletingNoteId) {
      await deleteNote(deletingNoteId);
      setDeletingNoteId(null);
      if (isNoteModalOpen && editingNote?.id === deletingNoteId) {
        setIsNoteModalOpen(false);
        setEditingNote(null);
      }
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

  const handleRequestDeleteBook = (id: string) => {
    setDeletingBookId(id);
  };

  const handleConfirmDeleteBook = async () => {
    if (deletingBookId) {
      await deleteBook(deletingBookId);
      setDeletingBookId(null);
      if (selectedDetailBook?.id === deletingBookId) {
        setSelectedDetailBook(null);
      }
      if (isBookModalOpen && editingBook?.id === deletingBookId) {
        setIsBookModalOpen(false);
        setEditingBook(null);
      }
    }
  };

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

  // Daily Journal Handlers
  const handleOpenNewJournalEntry = (templateId?: string, _prompt?: string) => {
    setEditingJournalEntry(null);
    setJournalInitialTemplateId(templateId);
    setIsJournalModalOpen(true);
  };

  const handleOpenEditJournalEntry = (entry: JournalEntry) => {
    setEditingJournalEntry(entry);
    setJournalInitialTemplateId(undefined);
    setIsJournalModalOpen(true);
  };

  const handleSaveJournalEntry = async (entryData: {
    id?: string;
    title: string;
    content: string;
    date: string;
    mood: any;
    energyLevel?: number;
    highlight?: string;
    gratitude?: string[];
    lessonLearned?: string;
    tags?: string[];
    pinned?: boolean;
    templateId?: string;
  }) => {
    if (entryData.id) {
      await updateJournalEntry(entryData.id, entryData);
      if (selectedDetailJournalEntry?.id === entryData.id) {
        setSelectedDetailJournalEntry((prev) => (prev ? { ...prev, ...entryData } : null));
      }
    } else {
      await createJournalEntry(entryData);
    }
  };

  // Unified Backup & Restore (Tasks + Notes + Books + Journal + Routines)
  const handleExportData = useCallback(() => {
    const backupPayload = {
      version: 7,
      exportedAt: new Date().toISOString(),
      tasks,
      notes,
      books,
      journal: journalEntries,
      routines,
    };
    const dataStr = JSON.stringify(backupPayload, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `myflow-backup-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }, [tasks, notes, books, journalEntries, routines]);

  const handleImportData = useCallback(
    async (jsonFile: File): Promise<boolean> => {
      try {
        const text = await jsonFile.text();
        const parsed = JSON.parse(text);

        // Support new format with tasks, notes, books, journal & routines
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          if (Array.isArray(parsed.tasks)) {
            await dbService.clearAll();
            await dbService.saveTasksBulk(parsed.tasks);
          }
          if (Array.isArray(parsed.notes)) {
            await dbService.clearAllNotes();
            await dbService.saveNotesBulk(parsed.notes);
          }
          if (Array.isArray(parsed.books)) {
            await dbService.clearAllBooks();
            await dbService.saveBooksBulk(parsed.books);
          }
          if (Array.isArray(parsed.journal)) {
            await dbService.clearAllJournalEntries();
            await dbService.saveJournalEntriesBulk(parsed.journal);
          }
          if (Array.isArray(parsed.routines)) {
            await dbService.clearAllRoutines();
            await dbService.saveRoutinesBulk(parsed.routines);
          }
          window.location.reload();
          return true;
        }

        // Support legacy format: Task[] array
        if (Array.isArray(parsed)) {
          await dbService.clearAll();
          await dbService.saveTasksBulk(parsed);
          window.location.reload();
          return true;
        }
      } catch (err) {
        console.error('Failed to import backup JSON:', err);
      }
      return false;
    },
    []
  );

  // Global Keyboard Shortcuts
  useKeyboardShortcuts({
    onNewTask: () => {
      if (activeView === 'journal') {
        handleOpenNewJournalEntry();
      } else if (activeView === 'books') {
        handleOpenNewBook();
      } else if (activeView === 'notes') {
        handleOpenNewNote();
      } else {
        handleOpenNewTask('TODO');
      }
    },
    onSearchFocus: () => searchInputRef.current?.focus(),
    onEscape: () => {
      if (focusTask) setFocusTask(null);
      else if (isCleanupModalOpen) setIsCleanupModalOpen(false);
      else if (isParetoModalOpen) setIsParetoModalOpen(false);
      else if (isParetoReviewOpen) setIsParetoReviewOpen(false);
      else if (selectedDetailBook) setSelectedDetailBook(null);
      else if (quickProgressBook) setQuickProgressBook(null);
      else if (convertingBookItem) setConvertingBookItem(null);
      else if (selectedDetailJournalEntry) setSelectedDetailJournalEntry(null);
      else if (deletingTaskId) setDeletingTaskId(null);
      else if (deletingNoteId) setDeletingNoteId(null);
      else if (deletingBookId) setDeletingBookId(null);
      else if (convertingNote) setConvertingNote(null);
      else if (isClearCompletedOpen) setIsClearCompletedOpen(false);
      else if (isClearAllOpen) setIsClearAllOpen(false);
      else if (isClearAllNotesOpen) setIsClearAllNotesOpen(false);
      else if (isClearAllBooksOpen) setIsClearAllBooksOpen(false);
      else if (isTaskModalOpen) setIsTaskModalOpen(false);
      else if (isNoteModalOpen) setIsNoteModalOpen(false);
      else if (isBookModalOpen) setIsBookModalOpen(false);
      else if (isJournalModalOpen) setIsJournalModalOpen(false);
      else if (isShortcutsOpen) setIsShortcutsOpen(false);
      else if (isInstallModalOpen) setIsInstallModalOpen(false);
    },
    onShowHelp: () => setIsShortcutsOpen(true),
    onSwitchToBoard: () => setActiveView('board'),
    onSwitchToRoutines: () => setActiveView('routines'),
    onSwitchToNotes: () => setActiveView('notes'),
    onSwitchToBooks: () => setActiveView('books'),
    onSwitchToJournal: () => setActiveView('journal'),
    onSwitchToToday: () => setActiveView('today'),
    onSwitchToPareto: () => setActiveView('8020'),
    onSwitchToReview: () => setActiveView('review'),
    onSwitchToAnalytics: () => setActiveView('analytics'),
    isFocusModeActive: Boolean(focusTask),
    isModalOpen:
      isTaskModalOpen ||
      isCleanupModalOpen ||
      isNoteModalOpen ||
      isBookModalOpen ||
      isJournalModalOpen ||
      isParetoModalOpen ||
      isParetoReviewOpen ||
      Boolean(selectedDetailBook) ||
      Boolean(quickProgressBook) ||
      Boolean(convertingBookItem) ||
      Boolean(selectedDetailJournalEntry) ||
      Boolean(deletingTaskId) ||
      Boolean(deletingNoteId) ||
      Boolean(deletingBookId) ||
      Boolean(convertingNote) ||
      isClearCompletedOpen ||
      isClearAllOpen ||
      isClearAllNotesOpen ||
      isClearAllBooksOpen ||
      isShortcutsOpen ||
      isInstallModalOpen,
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col selection:bg-purple-100 selection:text-purple-900">
      {/* Top Header & Navigation */}
      <Header
        activeView={activeView}
        onViewChange={setActiveView}
        onNewTask={() => handleOpenNewTask('TODO')}
        onNewNote={handleOpenNewNote}
        onNewBook={handleOpenNewBook}
        onNewJournal={() => handleOpenNewJournalEntry()}
        onOpenCleanup={() => setIsCleanupModalOpen(true)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
        onOpenPhoneNotifications={() => setIsPhoneModalOpen(true)}
        isPhoneConfigured={notificationService.isConfigured()}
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
        onClearAllJournal={clearAllJournalEntries}
        doneCount={stats.done}
        totalTasksCount={stats.total}
        notesCount={notes.length}
        todayCount={tasks.filter((t) => t.isTodayTop3 && t.column !== 'DONE' && !t.archived).length}
        highImpactCount={stats.highImpactActive}
        booksCount={books.length}
        journalCount={journalEntries.length}
        routinesCount={routineStats.total}
        routinesCompletedCount={routineStats.completed}
        onClearAllRoutines={clearAllRoutines}
        isInstallable={isInstallable}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-5 space-y-4">
        <Suspense fallback={<ViewLoadingFallback />}>
        {activeView === 'board' ? (
          /* 1. Kanban Board View */
          <>
            {/* Dashboard Progress Summary */}
            <Stats
              stats={stats}
              onOpenParetoFocus={() => setActiveView('8020')}
            />

            {/* Dashboard Currently Reading Widget */}
            <CurrentlyReadingWidget
              books={books}
              onViewAllBooks={() => setActiveView('books')}
              onNewBook={handleOpenNewBook}
              onOpenBook={(b) => setSelectedDetailBook(b)}
              onQuickProgress={(b) => setQuickProgressBook(b)}
            />

            {/* Filters Row */}
            <SearchBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              priorityFilter={priorityFilter}
              onPriorityFilterChange={setPriorityFilter}
              impactFilter={impactFilter}
              onImpactFilterChange={setImpactFilter}
              onOpenParetoFocus={() => setActiveView('8020')}
              highImpactCount={stats.highImpactActive}
              selectedTag={selectedTag}
              onTagChange={setSelectedTag}
              availableTags={availableTags}
              searchInputRef={searchInputRef}
            />

            {/* Kanban Board */}
            <div className="pt-1">
              <Board
                tasks={filteredTasks}
                allTasks={tasks}
                onMoveTask={moveTask}
                onAddTask={(colId) => handleOpenNewTask(colId)}
                onEditTask={handleOpenEditTask}
                onFocusTask={(t) => setFocusTask(t)}
                onDeleteTask={handleRequestDeleteTask}
              />
            </div>
          </>
        ) : activeView === 'routines' ? (
          /* 2. Standalone Daily Routines & Habits View */
          <RoutinesPage
            routines={routines}
            stats={routineStats}
            onAddRoutine={addRoutine}
            onToggleRoutine={toggleRoutine}
            onDeleteRoutine={deleteRoutine}
          />
        ) : activeView === 'today' ? (
          /* 3. Today's Top 3 Focus View */
          <TodayPage
            tasks={tasks}
            onToggleTodayTop3={toggleTodayTop3}
            onSetTodayTasks={setTodayTasks}
            onStartFocus={(t) => setFocusTask(t)}
            onMarkAsDone={handleMarkAsDone}
            onEditTask={handleOpenEditTask}
            onNewTask={() => handleOpenNewTask('TODO')}
          />
        ) : activeView === '8020' ? (
          /* 3. 80/20 Pareto Focus View */
          <ParetoPage
            tasks={tasks}
            onStartFocus={(t) => setFocusTask(t)}
            onEditTask={handleOpenEditTask}
            onMarkAsDone={handleMarkAsDone}
            onToggleTodayTop3={toggleTodayTop3}
            onNewTask={() => handleOpenNewTask('TODO')}
            onOpenReview={() => setActiveView('review')}
          />
        ) : activeView === 'review' ? (
          /* 4. Weekly Review & Audit View */
          <ReviewPage
            tasks={tasks}
            reviews={reviews}
            onSaveReview={saveReview}
            onDeleteReview={deleteReview}
            onUpdateTaskResult={(id, res) => updateTask(id, { result: res })}
            onOpenToday={() => setActiveView('today')}
          />
        ) : activeView === 'notes' ? (
          /* 5. Sticky Notes View */
          <NotesPage
            notes={notes}
            onNewNote={handleOpenNewNote}
            onEditNote={handleOpenEditNote}
            onDeleteNote={handleRequestDeleteNote}
            onTogglePinNote={togglePinNote}
            onConvertToTask={handleStartConvertToTask}
          />
        ) : activeView === 'books' ? (
          /* 6. Book Tracking View */
          <BooksPage
            books={books}
            stats={bookStats}
            onNewBook={handleOpenNewBook}
            onOpenBook={(b) => setSelectedDetailBook(b)}
            onEditBook={handleOpenEditBook}
            onDeleteBook={handleRequestDeleteBook}
            onQuickProgress={(b) => setQuickProgressBook(b)}
            onAddNote={(b) => setSelectedDetailBook(b)}
            onAddIdea={(b) => setSelectedDetailBook(b)}
          />
        ) : activeView === 'journal' ? (
          /* 7. Daily Journal & Mindset Reflections View */
          <JournalPage
            entries={journalEntries}
            stats={journalStats}
            onNewEntry={handleOpenNewJournalEntry}
            onOpenEntry={(e) => setSelectedDetailJournalEntry(e)}
            onEditEntry={handleOpenEditJournalEntry}
            onDeleteEntry={deleteJournalEntry}
            onTogglePin={togglePinJournalEntry}
          />
        ) : (
          /* Execution & Focus Analytics */
          <AnalyticsPage
            tasks={tasks}
            notes={notes}
            books={books}
            onNavigate={(v) => setActiveView(v as ActiveAppView)}
          />
        )}
        </Suspense>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-4 px-6 text-center text-xs text-slate-500 bg-white">
        <p>
          Clarity • Personal Execution System • Capture → Decide → Focus → Finish → Review
        </p>
      </footer>

      {/* Task Create / Edit Modal */}
      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => {
          setIsTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
        onDelete={handleRequestDeleteTask}
        onMoveToNote={handleConvertTaskToNote}
        onToggleToday={toggleTodayTop3}
        onArchive={archiveTask}
        initialTask={editingTask}
        defaultColumn={defaultColumnForNewTask}
      />

      {/* Sticky Note Create / Edit Modal */}
      <NoteModal
        isOpen={isNoteModalOpen}
        onClose={() => {
          setIsNoteModalOpen(false);
          setEditingNote(null);
        }}
        onSave={handleSaveNote}
        onDelete={handleRequestDeleteNote}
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
        onDelete={handleRequestDeleteBook}
        initialBook={editingBook}
      />

      {/* Book Detailed View Modal */}
      <BookDetailModal
        isOpen={Boolean(activeDetailBook)}
        onClose={() => setSelectedDetailBook(null)}
        book={activeDetailBook}
        onEdit={(b) => {
          setSelectedDetailBook(null);
          handleOpenEditBook(b);
        }}
        onQuickProgress={(b) => {
          setQuickProgressBook(b);
        }}
        onDelete={handleRequestDeleteBook}
        onUpdateStatus={(bookId, status) => updateBook(bookId, { status })}
        onAddNote={addBookNote}
        onUpdateNote={updateBookNote}
        onDeleteNote={deleteBookNote}
        onAddIdea={addBookIdea}
        onUpdateIdea={updateBookIdea}
        onDeleteIdea={deleteBookIdea}
        onDeleteSession={deleteReadingSession}
        onConvertToTask={handleStartConvertBookItem}
      />

      {/* Book Quick Progress Modal */}
      <QuickProgressModal
        isOpen={Boolean(quickProgressBook)}
        onClose={() => setQuickProgressBook(null)}
        book={quickProgressBook}
        onSaveProgress={updateReadingProgress}
      />

      {/* Convert Book Note/Idea to Task Modal */}
      {convertingBookItem && (
        <ConvertBookItemToTaskModal
          isOpen={Boolean(convertingBookItem)}
          onClose={() => setConvertingBookItem(null)}
          book={convertingBookItem.book}
          item={convertingBookItem.item}
          onConvert={handleExecuteConvertBookItem}
        />
      )}

      {/* Delete Single Task Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deletingTaskId)}
        title="Delete Task Permanently?"
        message="This action cannot be undone. Are you sure you want to remove this task from your board?"
        confirmLabel="Delete Task"
        cancelLabel="Keep Task"
        onConfirm={handleConfirmDeleteTask}
        onCancel={() => setDeletingTaskId(null)}
      />

      {/* Delete Single Note Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deletingNoteId)}
        title="Delete this note?"
        message="Are you sure you want to delete this sticky note? This action cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        onConfirm={handleConfirmDeleteNote}
        onCancel={() => setDeletingNoteId(null)}
      />

      {/* Delete Single Book Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deletingBookId)}
        title="Delete this book?"
        message="Are you sure you want to delete this book? All associated notes, ideas, and reading sessions will also be removed. This action cannot be undone."
        confirmLabel="Delete Book"
        cancelLabel="Cancel"
        onConfirm={handleConfirmDeleteBook}
        onCancel={() => setDeletingBookId(null)}
      />

      {/* Clear Completed Tasks Confirmation Modal */}
      <ConfirmModal
        isOpen={isClearCompletedOpen}
        title="Archive Completed Tasks?"
        message={`Are you sure you want to clear ${stats.done} completed task${
          stats.done > 1 ? 's' : ''
        }? This will remove them from the board.`}
        confirmLabel="Clear All Completed"
        cancelLabel="Keep Tasks"
        onConfirm={handleConfirmClearCompleted}
        onCancel={() => setIsClearCompletedOpen(false)}
      />

      {/* Clear All Tasks Confirmation Modal */}
      <ConfirmModal
        isOpen={isClearAllOpen}
        title="Clear Entire Board?"
        message={`Are you sure you want to delete all ${stats.total} task${
          stats.total > 1 ? 's' : ''
        }? This will reset your board to a completely blank slate.`}
        confirmLabel="Clear Entire Board"
        cancelLabel="Keep Tasks"
        onConfirm={handleConfirmClearAll}
        onCancel={() => setIsClearAllOpen(false)}
      />

      {/* Clear All Notes Confirmation Modal */}
      <ConfirmModal
        isOpen={isClearAllNotesOpen}
        title="Clear All Sticky Notes?"
        message={`Are you sure you want to delete all ${notes.length} sticky note${
          notes.length > 1 ? 's' : ''
        }? This cannot be undone.`}
        confirmLabel="Clear All Notes"
        cancelLabel="Keep Notes"
        onConfirm={handleConfirmClearAllNotes}
        onCancel={() => setIsClearAllNotesOpen(false)}
      />

      {/* Clear All Books Confirmation Modal */}
      <ConfirmModal
        isOpen={isClearAllBooksOpen}
        title="Clear Entire Book Library?"
        message={`Are you sure you want to delete all ${books.length} book${
          books.length > 1 ? 's' : ''
        } and all their notes & ideas? This cannot be undone.`}
        confirmLabel="Clear All Books"
        cancelLabel="Keep Books"
        onConfirm={handleConfirmClearAllBooks}
        onCancel={() => setIsClearAllBooksOpen(false)}
      />

      {/* 80/20 Pareto Focus Modal */}
      <ParetoFocusModal
        isOpen={isParetoModalOpen}
        onClose={() => setIsParetoModalOpen(false)}
        tasks={tasks}
        onStartFocus={(t) => setFocusTask(t)}
        onEditTask={handleOpenEditTask}
        onMarkAsDone={handleMarkAsDone}
        onNewTask={() => handleOpenNewTask('TODO')}
        onOpenReview={() => {
          setIsParetoModalOpen(false);
          setIsParetoReviewOpen(true);
        }}
      />

      {/* 80/20 Pareto Weekly Review Modal */}
      <ParetoReviewModal
        isOpen={isParetoReviewOpen}
        onClose={() => setIsParetoReviewOpen(false)}
        tasks={tasks}
        onUpdateTaskResult={(id, res) => updateTask(id, { result: res })}
        onOpenFocus={() => {
          setIsParetoReviewOpen(false);
          setIsParetoModalOpen(true);
        }}
      />

      {/* Board Cleanup & Declutter Walkthrough Modal */}
      <BoardCleanupModal
        isOpen={isCleanupModalOpen}
        onClose={() => setIsCleanupModalOpen(false)}
        tasks={tasks}
        onKeepTask={() => {}}
        onCompleteTask={handleMarkAsDone}
        onArchiveTask={archiveTask}
        onDeleteTask={deleteTask}
        onMoveTaskToNote={handleConvertTaskToNote}
      />

      {/* Focus Mode Fullscreen Overlay */}
      {focusTask && (
        <FocusMode
          task={focusTask}
          onClose={() => setFocusTask(null)}
          onMarkAsDone={handleMarkAsDone}
          onToggleSubtask={toggleSubtask}
          onRecordSession={recordFocusSession}
        />
      )}

      {/* Shortcuts Reference Modal */}
      <ShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />

      {/* Install Guide Modal */}
      <InstallGuideModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
        onNativeInstall={promptInstall}
        canNativeInstall={isInstallable}
      />

      {/* Phone Notifications & Telegram Setup Modal */}
      <PhoneNotificationModal
        isOpen={isPhoneModalOpen}
        onClose={() => setIsPhoneModalOpen(false)}
        tasks={tasks}
        onShowToast={showToast}
      />

      {/* Daily Journal Create / Edit Modal */}
      <JournalModal
        isOpen={isJournalModalOpen}
        onClose={() => {
          setIsJournalModalOpen(false);
          setEditingJournalEntry(null);
          setJournalInitialTemplateId(undefined);
        }}
        onSave={handleSaveJournalEntry}
        onDelete={deleteJournalEntry}
        initialEntry={editingJournalEntry}
        initialTemplateId={journalInitialTemplateId}
      />

      {/* Daily Journal Detailed Reader Modal */}
      <JournalDetailModal
        isOpen={Boolean(selectedDetailJournalEntry)}
        onClose={() => setSelectedDetailJournalEntry(null)}
        entry={selectedDetailJournalEntry}
        onEdit={(entry) => {
          setSelectedDetailJournalEntry(null);
          handleOpenEditJournalEntry(entry);
        }}
        onDelete={deleteJournalEntry}
        onTogglePin={togglePinJournalEntry}
      />

      {/* Floating Global Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div
            className={`px-4 py-3 rounded-2xl shadow-xl border text-xs font-semibold flex items-center gap-2.5 backdrop-blur-md ${
              toast.type === 'success'
                ? 'bg-slate-900/95 text-white border-slate-700/80 shadow-purple-500/10'
                : 'bg-rose-950/95 text-rose-100 border-rose-800/80 shadow-rose-500/10'
            }`}
          >
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

