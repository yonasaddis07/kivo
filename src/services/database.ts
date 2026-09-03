import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { Task, WeeklyReview, FocusSession } from '../types/task';
import { Note } from '../types/note';
import { Book } from '../types/book';
import { JournalEntry } from '../types/journal';
import { Routine } from '../types/routine';

const DB_NAME = 'myflow-db';
const DB_VERSION = 7;
const STORE_NAME = 'tasks';
const NOTES_STORE = 'notes';
const BOOKS_STORE = 'books';
const REVIEWS_STORE = 'reviews';
const FOCUS_SESSIONS_STORE = 'focus_sessions';
const JOURNAL_STORE = 'journal_entries';
const ROUTINES_STORE = 'routines';
const METADATA_STORE = 'metadata';

interface MyFlowDB extends DBSchema {
  tasks: {
    key: string;
    value: Task;
    indexes: {
      'by-column': string;
      'by-order': number;
      'by-updated': number;
    };
  };
  notes: {
    key: string;
    value: Note;
    indexes: {
      'by-pinned': number;
      'by-updated': number;
      'by-created': number;
    };
  };
  books: {
    key: string;
    value: Book;
    indexes: {
      'by-status': string;
      'by-updated': number;
      'by-created': number;
    };
  };
  journal_entries: {
    key: string;
    value: JournalEntry;
    indexes: {
      'by-date': string;
      'by-updated': number;
      'by-created': number;
    };
  };
  reviews: {
    key: string;
    value: WeeklyReview;
    indexes: {
      'by-week': string;
      'by-created': number;
    };
  };
  focus_sessions: {
    key: string;
    value: FocusSession;
    indexes: {
      'by-task': string;
      'by-completed': number;
    };
  };
  routines: {
    key: string;
    value: Routine;
    indexes: {
      'by-order': number;
      'by-updated': number;
    };
  };
  metadata: {
    key: string;
    value: boolean | string | number | object;
  };
}

export const getExampleTasks = (): Task[] => {
  const now = Date.now();
  const today = new Date().toISOString().split('T')[0];

  return [
    {
      id: `task-sample-1`,
      title: 'Research business idea',
      description: 'Explore market opportunities, competitor analysis, and customer pain points.',
      column: 'BACKLOG',
      priority: 'low',
      impact: 'low',
      tag: 'Business',
      subtasks: [],
      order: 0,
      createdAt: now - 3600000 * 48,
      updatedAt: now - 3600000 * 48,
    },
    {
      id: `task-sample-2`,
      title: 'Practice English',
      description: 'Daily speaking practice and vocabulary building.',
      column: 'BACKLOG',
      priority: 'low',
      impact: 'low',
      tag: 'Personal',
      subtasks: [],
      order: 1,
      createdAt: now - 3600000 * 36,
      updatedAt: now - 3600000 * 36,
    },
    {
      id: `task-sample-3`,
      title: 'Learn React',
      description: 'Master core concepts, hooks, state management, and modern component patterns.',
      column: 'TODO',
      priority: 'high',
      impact: 'high',
      why: 'Key technical foundation needed to build and scale products.',
      expectedOutcome: 'Confidently build and ship interactive modern web apps.',
      dueDate: today,
      tag: 'Learning',
      subtasks: [
        { id: 'sub-1', title: 'Review useState & useEffect', completed: true },
        { id: 'sub-2', title: 'Build interactive Kanban app', completed: false },
      ],
      order: 0,
      createdAt: now - 3600000 * 24,
      updatedAt: now - 3600000 * 24,
    },
    {
      id: `task-sample-4`,
      title: 'Design portfolio website',
      description: 'Create responsive UI mockups and design system tokens in Figma.',
      column: 'TODO',
      priority: 'medium',
      impact: 'medium',
      why: 'Attract new clients and showcase recent work.',
      expectedOutcome: '3 polished case studies ready for client presentation.',
      tag: 'Design',
      subtasks: [],
      order: 1,
      createdAt: now - 3600000 * 18,
      updatedAt: now - 3600000 * 18,
    },
    {
      id: `task-sample-5`,
      title: 'Finish current project',
      description: 'Complete remaining features and run end-to-end tests.',
      column: 'DOING',
      priority: 'high',
      impact: 'high',
      why: 'Primary deliverable that unlocks the next major milestone.',
      expectedOutcome: 'Deploy stable, tested version to production.',
      dueDate: today,
      tag: 'Work',
      subtasks: [
        { id: 'sub-3', title: 'Implement persistence logic', completed: true },
        { id: 'sub-4', title: 'Verify with browser tests', completed: false },
      ],
      order: 0,
      createdAt: now - 3600000 * 12,
      updatedAt: now - 3600000 * 12,
    },
    {
      id: `task-sample-6`,
      title: 'Read 20 pages',
      description: 'Read atomic habits chapter on cue and reward loops.',
      column: 'DONE',
      priority: 'low',
      impact: 'low',
      result: 'Finished chapter on habit cue and reward loops.',
      tag: 'Habits',
      subtasks: [],
      order: 0,
      createdAt: now - 3600000 * 6,
      updatedAt: now - 3600000 * 6,
    },
  ];
};

export const getExampleRoutines = (): Routine[] => {
  const now = Date.now();
  return [
    {
      id: `routine-sample-1`,
      title: 'Washing clothes',
      icon: '🧺',
      category: 'household',
      completed: false,
      streak: 2,
      order: 0,
      createdAt: now - 86400000 * 2,
      updatedAt: now,
    },
    {
      id: `routine-sample-2`,
      title: 'Wash dishes',
      icon: '🍽️',
      category: 'household',
      completed: false,
      streak: 5,
      order: 1,
      createdAt: now - 86400000 * 5,
      updatedAt: now,
    },
    {
      id: `routine-sample-3`,
      title: 'Drink 2L water',
      icon: '💧',
      category: 'health',
      completed: false,
      streak: 8,
      order: 2,
      createdAt: now - 86400000 * 8,
      updatedAt: now,
    },
    {
      id: `routine-sample-4`,
      title: 'Make bed',
      icon: '🛏️',
      category: 'morning',
      completed: false,
      streak: 3,
      order: 3,
      createdAt: now - 86400000 * 3,
      updatedAt: now,
    },
  ];
};

class DatabaseService {
  private dbPromise: Promise<IDBPDatabase<MyFlowDB>> | null = null;
  private isTasksInit = false;
  private isNotesInit = false;
  private isBooksInit = false;
  private isJournalInit = false;

  private async getDB(): Promise<IDBPDatabase<MyFlowDB>> {
    if (!this.dbPromise) {
      this.dbPromise = openDB<MyFlowDB>(DB_NAME, DB_VERSION, {
        upgrade(db) {
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            store.createIndex('by-column', 'column');
            store.createIndex('by-order', 'order');
            store.createIndex('by-updated', 'updatedAt');
          }
          if (!db.objectStoreNames.contains(NOTES_STORE)) {
            const notesStore = db.createObjectStore(NOTES_STORE, { keyPath: 'id' });
            notesStore.createIndex('by-pinned', 'pinned');
            notesStore.createIndex('by-updated', 'updatedAt');
            notesStore.createIndex('by-created', 'createdAt');
          }
          if (!db.objectStoreNames.contains(BOOKS_STORE)) {
            const booksStore = db.createObjectStore(BOOKS_STORE, { keyPath: 'id' });
            booksStore.createIndex('by-status', 'status');
            booksStore.createIndex('by-updated', 'updatedAt');
            booksStore.createIndex('by-created', 'createdAt');
          }
          if (!db.objectStoreNames.contains(JOURNAL_STORE)) {
            const journalStore = db.createObjectStore(JOURNAL_STORE, { keyPath: 'id' });
            journalStore.createIndex('by-date', 'date');
            journalStore.createIndex('by-updated', 'updatedAt');
            journalStore.createIndex('by-created', 'createdAt');
          }
          if (!db.objectStoreNames.contains(REVIEWS_STORE)) {
            const reviewsStore = db.createObjectStore(REVIEWS_STORE, { keyPath: 'id' });
            reviewsStore.createIndex('by-week', 'weekKey');
            reviewsStore.createIndex('by-created', 'createdAt');
          }
          if (!db.objectStoreNames.contains(FOCUS_SESSIONS_STORE)) {
            const focusStore = db.createObjectStore(FOCUS_SESSIONS_STORE, { keyPath: 'id' });
            focusStore.createIndex('by-task', 'taskId');
            focusStore.createIndex('by-completed', 'completedAt');
          }
          if (!db.objectStoreNames.contains(ROUTINES_STORE)) {
            const routinesStore = db.createObjectStore(ROUTINES_STORE, { keyPath: 'id' });
            routinesStore.createIndex('by-order', 'order');
            routinesStore.createIndex('by-updated', 'updatedAt');
          }
          if (!db.objectStoreNames.contains(METADATA_STORE)) {
            db.createObjectStore(METADATA_STORE);
          }
        },
      });
    }
    return this.dbPromise;
  }

  // --- Fast Synchronous Cache Helpers ---
  getCachedTasks(): Task[] | null {
    try {
      const raw = localStorage.getItem('myflow_cache_tasks');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  setCachedTasks(tasks: Task[]): void {
    try {
      localStorage.setItem('myflow_cache_tasks', JSON.stringify(tasks));
    } catch {}
  }

  getCachedNotes(): Note[] | null {
    try {
      const raw = localStorage.getItem('myflow_cache_notes');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  setCachedNotes(notes: Note[]): void {
    try {
      localStorage.setItem('myflow_cache_notes', JSON.stringify(notes));
    } catch {}
  }

  getCachedBooks(): Book[] | null {
    try {
      const raw = localStorage.getItem('myflow_cache_books');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  setCachedBooks(books: Book[]): void {
    try {
      localStorage.setItem('myflow_cache_books', JSON.stringify(books));
    } catch {}
  }

  getCachedJournalEntries(): JournalEntry[] | null {
    try {
      const raw = localStorage.getItem('myflow_cache_journal');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  setCachedJournalEntries(entries: JournalEntry[]): void {
    try {
      localStorage.setItem('myflow_cache_journal', JSON.stringify(entries));
    } catch {}
  }

  getCachedRoutines(): Routine[] | null {
    try {
      const raw = localStorage.getItem('myflow_cache_routines');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  setCachedRoutines(routines: Routine[]): void {
    try {
      localStorage.setItem('myflow_cache_routines', JSON.stringify(routines));
    } catch {}
  }

  async isInitialized(): Promise<boolean> {
    if (this.isTasksInit) return true;
    const localFlag = typeof window !== 'undefined' && localStorage.getItem('myflow-db-initialized') === 'true';
    if (localFlag) {
      this.isTasksInit = true;
      return true;
    }
    const db = await this.getDB();
    const initialized = await db.get(METADATA_STORE, 'hasInitialized');
    if (typeof initialized === 'boolean' && initialized) {
      this.isTasksInit = true;
      localStorage.setItem('myflow-db-initialized', 'true');
      return true;
    }
    return false;
  }

  async getAllTasks(): Promise<Task[]> {
    const db = await this.getDB();
    const initialized = await this.isInitialized();

    if (!initialized) {
      const exampleTasks = getExampleTasks();
      const tx = db.transaction([STORE_NAME, METADATA_STORE], 'readwrite');
      for (const task of exampleTasks) {
        await tx.objectStore(STORE_NAME).put(task);
      }
      await tx.objectStore(METADATA_STORE).put(true, 'hasInitialized');
      await tx.done;

      this.isTasksInit = true;
      if (typeof window !== 'undefined') {
        localStorage.setItem('myflow-db-initialized', 'true');
      }
      this.setCachedTasks(exampleTasks);
      return exampleTasks.sort((a, b) => a.order - b.order);
    }

    const tasks = await db.getAll(STORE_NAME);
    const sorted = tasks.sort((a, b) => a.order - b.order);
    this.setCachedTasks(sorted);
    return sorted;
  }

  async saveTask(task: Task): Promise<void> {
    const db = await this.getDB();
    await db.put(STORE_NAME, {
      ...task,
      updatedAt: Date.now(),
    });
  }

  async saveTasksBulk(tasks: Task[]): Promise<void> {
    if (tasks.length === 0) return;
    const db = await this.getDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    for (const task of tasks) {
      await tx.store.put(task);
    }
    await tx.done;
  }

  async deleteTask(id: string): Promise<void> {
    const db = await this.getDB();
    await db.delete(STORE_NAME, id);
  }

  async clearCompleted(): Promise<void> {
    const db = await this.getDB();
    const tasks = await db.getAll(STORE_NAME);
    const doneTasks = tasks.filter((t) => t.column === 'DONE');
    if (doneTasks.length === 0) return;

    const tx = db.transaction(STORE_NAME, 'readwrite');
    for (const task of doneTasks) {
      await tx.store.delete(task.id);
    }
    await tx.done;
  }

  async clearAll(): Promise<void> {
    const db = await this.getDB();
    await db.clear(STORE_NAME);
    this.setCachedTasks([]);
  }

  // --- Sticky Notes Methods ---

  async isNotesInitialized(): Promise<boolean> {
    if (this.isNotesInit) return true;
    const localFlag = typeof window !== 'undefined' && localStorage.getItem('myflow-notes-initialized') === 'true';
    if (localFlag) {
      this.isNotesInit = true;
      return true;
    }
    const db = await this.getDB();
    const initialized = await db.get(METADATA_STORE, 'hasInitializedNotes');
    if (typeof initialized === 'boolean' && initialized) {
      this.isNotesInit = true;
      localStorage.setItem('myflow-notes-initialized', 'true');
      return true;
    }
    return false;
  }

  async getAllNotes(): Promise<Note[]> {
    const db = await this.getDB();
    const initialized = await this.isNotesInitialized();

    if (!initialized) {
      const tx = db.transaction(METADATA_STORE, 'readwrite');
      await tx.store.put(true, 'hasInitializedNotes');
      await tx.done;

      this.isNotesInit = true;
      if (typeof window !== 'undefined') {
        localStorage.setItem('myflow-notes-initialized', 'true');
      }
      this.setCachedNotes([]);
      return [];
    }

    const notes = await db.getAll(NOTES_STORE);
    this.setCachedNotes(notes);
    return notes;
  }

  async saveNote(note: Note): Promise<void> {
    const db = await this.getDB();
    await db.put(NOTES_STORE, {
      ...note,
      updatedAt: Date.now(),
    });
  }

  async saveNotesBulk(notes: Note[]): Promise<void> {
    if (notes.length === 0) return;
    const db = await this.getDB();
    const tx = db.transaction(NOTES_STORE, 'readwrite');
    for (const note of notes) {
      await tx.store.put(note);
    }
    await tx.done;
  }

  async deleteNote(id: string): Promise<void> {
    const db = await this.getDB();
    await db.delete(NOTES_STORE, id);
  }

  async clearAllNotes(): Promise<void> {
    const db = await this.getDB();
    await db.clear(NOTES_STORE);
    this.setCachedNotes([]);
  }

  // --- Books Methods ---

  async isBooksInitialized(): Promise<boolean> {
    if (this.isBooksInit) return true;
    const localFlag = typeof window !== 'undefined' && localStorage.getItem('myflow-books-initialized') === 'true';
    if (localFlag) {
      this.isBooksInit = true;
      return true;
    }
    const db = await this.getDB();
    const initialized = await db.get(METADATA_STORE, 'hasInitializedBooks');
    if (typeof initialized === 'boolean' && initialized) {
      this.isBooksInit = true;
      localStorage.setItem('myflow-books-initialized', 'true');
      return true;
    }
    return false;
  }

  async getAllBooks(): Promise<Book[]> {
    const db = await this.getDB();
    const initialized = await this.isBooksInitialized();

    if (!initialized) {
      const tx = db.transaction(METADATA_STORE, 'readwrite');
      await tx.store.put(true, 'hasInitializedBooks');
      await tx.done;

      this.isBooksInit = true;
      if (typeof window !== 'undefined') {
        localStorage.setItem('myflow-books-initialized', 'true');
      }
      this.setCachedBooks([]);
      return [];
    }

    const books = await db.getAll(BOOKS_STORE);
    this.setCachedBooks(books);
    return books;
  }

  async saveBook(book: Book): Promise<void> {
    const db = await this.getDB();
    await db.put(BOOKS_STORE, {
      ...book,
      updatedAt: Date.now(),
    });
  }

  async saveBooksBulk(books: Book[]): Promise<void> {
    if (books.length === 0) return;
    const db = await this.getDB();
    const tx = db.transaction(BOOKS_STORE, 'readwrite');
    for (const book of books) {
      await tx.store.put(book);
    }
    await tx.done;
  }

  async deleteBook(id: string): Promise<void> {
    const db = await this.getDB();
    await db.delete(BOOKS_STORE, id);
  }

  async clearAllBooks(): Promise<void> {
    const db = await this.getDB();
    await db.clear(BOOKS_STORE);
    this.setCachedBooks([]);
  }

  // --- Reviews Methods ---
  async getAllReviews(): Promise<WeeklyReview[]> {
    const db = await this.getDB();
    const reviews = await db.getAll(REVIEWS_STORE);
    return reviews.sort((a, b) => b.createdAt - a.createdAt);
  }

  async saveReview(review: WeeklyReview): Promise<void> {
    const db = await this.getDB();
    await db.put(REVIEWS_STORE, {
      ...review,
      updatedAt: Date.now(),
    });
  }

  async deleteReview(id: string): Promise<void> {
    const db = await this.getDB();
    await db.delete(REVIEWS_STORE, id);
  }

  // --- Focus Sessions Methods ---
  async getAllFocusSessions(): Promise<FocusSession[]> {
    const db = await this.getDB();
    const sessions = await db.getAll(FOCUS_SESSIONS_STORE);
    return sessions.sort((a, b) => b.completedAt - a.completedAt);
  }

  async saveFocusSession(session: FocusSession): Promise<void> {
    const db = await this.getDB();
    await db.put(FOCUS_SESSIONS_STORE, session);
  }

  // --- Journal Methods ---

  async isJournalInitialized(): Promise<boolean> {
    if (this.isJournalInit) return true;
    const localFlag = typeof window !== 'undefined' && localStorage.getItem('myflow-journal-initialized') === 'true';
    if (localFlag) {
      this.isJournalInit = true;
      return true;
    }
    const db = await this.getDB();
    const initialized = await db.get(METADATA_STORE, 'hasInitializedJournal');
    if (typeof initialized === 'boolean' && initialized) {
      this.isJournalInit = true;
      localStorage.setItem('myflow-journal-initialized', 'true');
      return true;
    }
    return false;
  }

  async getAllJournalEntries(): Promise<JournalEntry[]> {
    const db = await this.getDB();
    const initialized = await this.isJournalInitialized();

    if (!initialized) {
      const now = Date.now();
      const today = new Date().toISOString().split('T')[0];
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

      const initialEntries: JournalEntry[] = [
        {
          id: `journal-${now}-sample-1`,
          date: today,
          title: '🌅 Morning Clarity & Energy',
          content: `Today feels like an opportunity to execute with high focus. My priority is clear: finish what matters most before getting pulled into noise.\n\n"Focus is not about doing more things; it's about doing the right things with full presence."`,
          mood: 'great',
          energyLevel: 5,
          tags: ['Morning', 'Focus', 'Mindset'],
          gratitude: [
            'A quiet morning to organize my priorities',
            'Good health, energy, and momentum',
            'Exciting progress on projects I care about',
          ],
          highlight: 'Starting the day organized with crystal clear 80/20 priorities.',
          lessonLearned: 'Small, consistent daily habits beat sporadic bursts of effort every time.',
          promptUsed: 'What thought or belief gave me peace or energy today?',
          pinned: true,
          wordCount: 52,
          createdAt: now - 3600000 * 2,
          updatedAt: now - 3600000 * 2,
        },
        {
          id: `journal-${now}-sample-2`,
          date: yesterday,
          title: '🌙 Reflection on Deliberate Action',
          content: `Reviewing yesterday's flow: maintained great pace throughout the afternoon. Taking short breaks to step away from screens helped recharge my focus.\n\nReady to carry this momentum forward.`,
          mood: 'good',
          energyLevel: 4,
          tags: ['Reflection', 'Wins', 'Evening'],
          gratitude: [
            'Deep focus session that unlocked a core blocker',
            'Supportive conversation with a peer',
            'Good restful evening routine',
          ],
          highlight: 'Shipped a clean iteration ahead of schedule.',
          lessonLearned: 'Protecting distraction-free blocks creates exponential leverage.',
          pinned: false,
          wordCount: 42,
          createdAt: now - 86400000,
          updatedAt: now - 86400000,
        },
      ];

      const tx = db.transaction([JOURNAL_STORE, METADATA_STORE], 'readwrite');
      for (const entry of initialEntries) {
        await tx.objectStore(JOURNAL_STORE).put(entry);
      }
      await tx.objectStore(METADATA_STORE).put(true, 'hasInitializedJournal');
      await tx.done;

      this.isJournalInit = true;
      if (typeof window !== 'undefined') {
        localStorage.setItem('myflow-journal-initialized', 'true');
      }
      this.setCachedJournalEntries(initialEntries);
      return initialEntries;
    }

    const entries = await db.getAll(JOURNAL_STORE);
    const sorted = entries.sort((a, b) => (b.date === a.date ? b.createdAt - a.createdAt : b.date.localeCompare(a.date)));
    this.setCachedJournalEntries(sorted);
    return sorted;
  }

  async saveJournalEntry(entry: JournalEntry): Promise<void> {
    const db = await this.getDB();
    await db.put(JOURNAL_STORE, {
      ...entry,
      updatedAt: Date.now(),
    });
  }

  async saveJournalEntriesBulk(entries: JournalEntry[]): Promise<void> {
    if (entries.length === 0) return;
    const db = await this.getDB();
    const tx = db.transaction(JOURNAL_STORE, 'readwrite');
    for (const entry of entries) {
      await tx.store.put(entry);
    }
    await tx.done;
  }

  async deleteJournalEntry(id: string): Promise<void> {
    const db = await this.getDB();
    await db.delete(JOURNAL_STORE, id);
  }

  async clearAllJournalEntries(): Promise<void> {
    const db = await this.getDB();
    await db.clear(JOURNAL_STORE);
    this.setCachedJournalEntries([]);
  }

  // --- Daily Routines CRUD Methods ---
  private isRoutinesInit = false;

  async getAllRoutines(): Promise<Routine[]> {
    const db = await this.getDB();
    const localFlag = typeof window !== 'undefined' && localStorage.getItem('myflow-routines-initialized') === 'true';

    if (!localFlag && !this.isRoutinesInit) {
      const initialized = await db.get(METADATA_STORE, 'hasInitializedRoutines');
      if (!initialized) {
        const exampleRoutines = getExampleRoutines();
        const tx = db.transaction([ROUTINES_STORE, METADATA_STORE], 'readwrite');
        for (const routine of exampleRoutines) {
          await tx.objectStore(ROUTINES_STORE).put(routine);
        }
        await tx.objectStore(METADATA_STORE).put(true, 'hasInitializedRoutines');
        await tx.done;

        this.isRoutinesInit = true;
        if (typeof window !== 'undefined') {
          localStorage.setItem('myflow-routines-initialized', 'true');
        }
        this.setCachedRoutines(exampleRoutines);
        return exampleRoutines.sort((a, b) => a.order - b.order);
      }
    }

    const routines = await db.getAll(ROUTINES_STORE);
    const sorted = routines.sort((a, b) => a.order - b.order);
    this.setCachedRoutines(sorted);
    return sorted;
  }

  async saveRoutine(routine: Routine): Promise<void> {
    const db = await this.getDB();
    await db.put(ROUTINES_STORE, {
      ...routine,
      updatedAt: Date.now(),
    });
  }

  async saveRoutinesBulk(routines: Routine[]): Promise<void> {
    if (routines.length === 0) return;
    const db = await this.getDB();
    const tx = db.transaction(ROUTINES_STORE, 'readwrite');
    for (const routine of routines) {
      await tx.store.put(routine);
    }
    await tx.done;
  }

  async deleteRoutine(id: string): Promise<void> {
    const db = await this.getDB();
    await db.delete(ROUTINES_STORE, id);
  }

  async clearAllRoutines(): Promise<void> {
    const db = await this.getDB();
    await db.clear(ROUTINES_STORE);
    this.setCachedRoutines([]);
  }
}

export const dbService = new DatabaseService();

