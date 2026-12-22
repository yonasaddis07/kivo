import type { BackupCollections } from './database';
import type { Task, WeeklyReview, FocusSession } from '../types/task';
import type { Note } from '../types/note';
import type { Book } from '../types/book';
import type { JournalEntry } from '../types/journal';
import type { Routine } from '../types/routine';
import type { ChecklistItem } from '../types/checklist';
import type { GalleryItem } from '../types/gallery';
import type { Goal } from '../types/goal';
import type { Bookmark } from '../types/bookmark';
import type { InboxItem } from '../types/inbox';
import type { FinanceTransaction, BankAccount, FixedBill } from '../types/finance';

export interface BackupFileEntry {
  name: string;
  sizeBytes: number;
  modifiedAt: string;
}

export interface StorageStatus {
  engine: 'sqlite';
  initialized: boolean;
  databaseId: string;
  databasePath: string;
  backupDir: string;
  lastBackup: string | null;
  backupError: string | null;
  financeResetAt?: string | null;
  counts: Record<string, number>;
  token: string;
}

type Collection = keyof BackupCollections;

export class SQLiteDatabaseService {
  private token = '';
  private lastStatus: StorageStatus | null = null;
  private preloaded: Partial<BackupCollections> | null = null;
  private initialization: Promise<void> | null = null;
  private writes: Promise<void> = Promise.resolve();

  constructor(private legacySnapshot: () => Promise<BackupCollections>) {}

  private async request<T>(endpoint: string, body?: unknown): Promise<T> {
    const response = await fetch(`/api/storage/${endpoint}`, {
      method: body === undefined ? 'GET' : 'POST', cache: 'no-store',
      headers: body === undefined ? {} : { 'Content-Type': 'application/json', 'X-Clarity-Token': this.token },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(120000),
    });
    if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('The local storage server is unavailable. Start Lomi with its launcher.');
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'The local database could not complete this operation.');
    return data as T;
  }

  private async postWithToken<T>(endpoint: string, body: unknown): Promise<T> {
    if (!this.token) await this.storageStatus();
    try {
      return await this.request<T>(endpoint, body);
    } catch (error) {
      if (String(error).includes('Reload Clarity to reconnect')) {
        await this.storageStatus();
        return await this.request<T>(endpoint, body);
      }
      throw error;
    }
  }

  async storageStatus() {
    const status = await this.request<StorageStatus>('status');
    this.token = status.token;
    this.lastStatus = status;
    return status;
  }

  getLastStatus(): StorageStatus | null {
    return this.lastStatus;
  }

  getLastCounts(): Record<string, number> | null {
    return this.lastStatus?.counts || null;
  }

  initialize(allowEmpty = false): Promise<void> {
    if (!this.initialization) {
      this.initialization = (async () => {
        const status = await this.storageStatus();
        if (!status.initialized) {
          const data = await this.legacySnapshot();
          if (!allowEmpty && Object.values(data).every(records => !records?.length)) {
            throw new Error('No existing data was found in this browser profile. Open Lomi in the browser and address you normally use, or choose Start empty if this is a new workspace.');
          }
          await this.postWithToken('initialize', data);
          await this.storageStatus();
        }
      })().catch(error => { this.initialization = null; throw error; });
    }
    return this.initialization;
  }

  async preloadCoreCollections(): Promise<void> {
    await this.initialize();
    const core: Collection[] = ['tasks', 'notes', 'books', 'journal', 'routines', 'checklists', 'goals', 'bookmarks', 'reviews', 'inbox', 'finances', 'financeAccounts', 'financeBills'];
    try {
      const batch = await this.request<Partial<BackupCollections>>(`data?collections=${core.join(',')}`);
      if (batch && typeof batch === 'object' && !Array.isArray(batch)) {
        this.preloaded = { ...batch };
      }
    } catch {
      // Older server without ?collections= support falls back to per-collection reads cleanly
      this.preloaded = null;
    }
  }

  private consumePreloaded<T>(collection: Collection): T | undefined {
    if (!this.preloaded || !(collection in this.preloaded)) return undefined;
    const value = this.preloaded[collection] as unknown as T;
    delete this.preloaded[collection];
    return value;
  }

  private async read<T>(collection?: Collection): Promise<T> {
    await this.initialize();
    await this.writes;
    if (collection) {
      const cached = this.consumePreloaded<T>(collection);
      if (cached !== undefined) return cached;
    }
    try { return await this.request<T>(collection ? `data?collection=${collection}` : 'data'); }
    catch (error) {
      window.dispatchEvent(new CustomEvent('clarity-storage-error', { detail: { message: String(error), retrySave: false } }));
      throw error;
    }
  }

  private write(body: unknown): Promise<void> {
    // Keep failed writes in memory, block further edits, and retry in order.
    // Never silently fall back to IndexedDB or report an unsaved edit as saved.
    this.writes = this.writes.then(async () => {
      await this.initialize();
      const warnOnClose = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
      window.addEventListener('beforeunload', warnOnClose);
      await new Promise<void>((resolve) => {
        const attempt = async () => {
          try {
            await this.postWithToken('write', body);
            window.removeEventListener('beforeunload', warnOnClose);
            window.dispatchEvent(new Event('clarity-storage-recovered'));
            resolve();
          } catch (error) {
            window.addEventListener('clarity-storage-retry', attempt, { once: true });
            window.dispatchEvent(new CustomEvent('clarity-storage-error', { detail: { message: String(error), retrySave: true } }));
          }
        };
        void attempt();
      });
    });
    return this.writes;
  }

  private save(collection: Collection, records: { id: string }[]) { return this.write({ operation: 'upsert', collection, records }); }
  private remove(collection: Collection, id: string) { return this.write({ operation: 'delete', collection, ids: [id] }); }
  private clear(collection: Collection) { return this.write({ operation: 'clear', collection }); }

  exportAllData() { return this.read<BackupCollections>(); }
  replaceAllData(data: BackupCollections) { return this.write({ operation: 'replaceAll', data }); }
  replaceTasks(tasks: Task[]) { return this.write({ operation: 'replace', collection: 'tasks', records: tasks }); }
  async backupNow() { await this.initialize(); await this.writes; return this.postWithToken<{ path: string }>('backup', {}); }
  async listBackups() {
    const res = await this.request<{ backups: BackupFileEntry[] }>('backups');
    return Array.isArray(res.backups) ? res.backups : [];
  }
  async restoreBackup(filename: string) {
    await this.initialize();
    await this.writes;
    return this.postWithToken<{ restored: boolean; filename: string }>('restore', { filename });
  }

  async getAllTasks() { return (await this.read<Task[]>('tasks')).sort((a, b) => a.order - b.order); }
  saveTask(task: Task) { return this.save('tasks', [task]); }
  saveTasksBulk(tasks: Task[]) { return this.save('tasks', tasks); }
  deleteTask(id: string) { return this.remove('tasks', id); }
  clearAll() { return this.clear('tasks'); }
  async clearCompleted() { const tasks = await this.getAllTasks(); await this.write({ operation: 'delete', collection: 'tasks', ids: tasks.filter(task => task.column === 'DONE').map(task => task.id) }); }
  getCachedTasks(): Task[] | null { return null; }
  setCachedTasks(_tasks: Task[]) {}

  getAllNotes() { return this.read<Note[]>('notes'); }
  saveNote(note: Note) { return this.save('notes', [note]); }
  saveNotesBulk(notes: Note[]) { return this.save('notes', notes); }
  deleteNote(id: string) { return this.remove('notes', id); }
  clearAllNotes() { return this.clear('notes'); }
  getCachedNotes(): Note[] | null { return null; }
  setCachedNotes(_notes: Note[]) {}

  getAllBooks() { return this.read<Book[]>('books'); }
  saveBook(book: Book) { return this.save('books', [book]); }
  saveBooksBulk(books: Book[]) { return this.save('books', books); }
  deleteBook(id: string) { return this.remove('books', id); }
  clearAllBooks() { return this.clear('books'); }
  getCachedBooks(): Book[] | null { return null; }
  setCachedBooks(_books: Book[]) {}

  getAllJournalEntries() { return this.read<JournalEntry[]>('journal'); }
  saveJournalEntry(entry: JournalEntry) { return this.save('journal', [entry]); }
  saveJournalEntriesBulk(entries: JournalEntry[]) { return this.save('journal', entries); }
  deleteJournalEntry(id: string) { return this.remove('journal', id); }
  clearAllJournalEntries() { return this.clear('journal'); }
  getCachedJournalEntries(): JournalEntry[] | null { return null; }
  setCachedJournalEntries(_entries: JournalEntry[]) {}

  async getAllRoutines() { return (await this.read<Routine[]>('routines')).sort((a, b) => a.order - b.order); }
  saveRoutine(routine: Routine) { return this.save('routines', [routine]); }
  saveRoutinesBulk(routines: Routine[]) { return this.save('routines', routines); }
  deleteRoutine(id: string) { return this.remove('routines', id); }
  clearAllRoutines() { return this.clear('routines'); }
  getCachedRoutines(): Routine[] | null { return null; }
  setCachedRoutines(_routines: Routine[]) {}

  async getAllChecklistItems() { return (await this.read<ChecklistItem[]>('checklists')).sort((a, b) => a.order - b.order); }
  saveChecklistItem(item: ChecklistItem) { return this.save('checklists', [item]); }
  saveChecklistItemsBulk(items: ChecklistItem[]) { return this.save('checklists', items); }
  deleteChecklistItem(id: string) { return this.remove('checklists', id); }
  clearAllChecklistItems() { return this.clear('checklists'); }
  getCachedChecklistItems(): ChecklistItem[] | null { return null; }
  setCachedChecklistItems(_items: ChecklistItem[]) {}

  async getAllGalleryItems() { return (await this.read<GalleryItem[]>('gallery')).sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt)); }
  saveGalleryItem(item: GalleryItem) { return this.save('gallery', [item]); }
  saveGalleryItemsBulk(items: GalleryItem[]) { return this.save('gallery', items); }
  deleteGalleryItem(id: string) { return this.remove('gallery', id); }
  clearAllGalleryItems() { return this.clear('gallery'); }
  getCachedGalleryItems(): GalleryItem[] | null { return null; }
  setCachedGalleryItems(_items: GalleryItem[]) {}

  async getAllReviews() { return (await this.read<WeeklyReview[]>('reviews')).sort((a, b) => b.createdAt - a.createdAt); }
  saveReview(review: WeeklyReview) { return this.save('reviews', [review]); }
  deleteReview(id: string) { return this.remove('reviews', id); }
  async getAllFocusSessions() { return (await this.read<FocusSession[]>('focusSessions')).sort((a, b) => b.completedAt - a.completedAt); }
  saveFocusSession(session: FocusSession) { return this.save('focusSessions', [session]); }

  private async readOptional<T>(collection: Collection): Promise<T | null> {
    await this.initialize();
    await this.writes;
    const cached = this.consumePreloaded<T>(collection);
    if (cached !== undefined) return cached;
    try {
      return await this.request<T>(`data?collection=${collection}`);
    } catch (error) {
      if (String(error).includes('Unknown collection')) return null;
      window.dispatchEvent(new CustomEvent('clarity-storage-error', { detail: { message: String(error), retrySave: false } }));
      throw error;
    }
  }

  private async writeOptional(body: unknown): Promise<boolean> {
    try {
      await this.initialize();
      await this.writes;
      await this.postWithToken('write', body);
      return true;
    } catch (error) {
      if (String(error).includes('Unknown collection')) return false;
      throw error;
    }
  }

  async getAllGoals() {
    const data = await this.readOptional<Goal[]>('goals');
    return data ? data.sort((a, b) => b.updatedAt - a.updatedAt) : null;
  }
  saveGoal(goal: Goal) { return this.writeOptional({ operation: 'upsert', collection: 'goals', records: [goal] }); }
  saveGoalsBulk(goals: Goal[]) { return this.writeOptional({ operation: 'upsert', collection: 'goals', records: goals }); }
  deleteGoal(id: string) { return this.writeOptional({ operation: 'delete', collection: 'goals', ids: [id] }); }

  async getAllBookmarks() {
    const data = await this.readOptional<Bookmark[]>('bookmarks');
    return data ? data.sort((a, b) => b.updatedAt - a.updatedAt) : null;
  }
  saveBookmark(bookmark: Bookmark) { return this.writeOptional({ operation: 'upsert', collection: 'bookmarks', records: [bookmark] }); }
  saveBookmarksBulk(bookmarks: Bookmark[]) { return this.writeOptional({ operation: 'upsert', collection: 'bookmarks', records: bookmarks }); }
  deleteBookmark(id: string) { return this.writeOptional({ operation: 'delete', collection: 'bookmarks', ids: [id] }); }

  async getAllInboxItems() {
    const data = await this.readOptional<InboxItem[]>('inbox');
    return data ? data.sort((a, b) => b.createdAt - a.createdAt) : null;
  }
  saveInboxItem(item: InboxItem) { return this.writeOptional({ operation: 'upsert', collection: 'inbox', records: [item] }); }
  saveInboxItemsBulk(items: InboxItem[]) { return this.writeOptional({ operation: 'upsert', collection: 'inbox', records: items }); }
  deleteInboxItem(id: string) { return this.writeOptional({ operation: 'delete', collection: 'inbox', ids: [id] }); }

  async getAllTransactions() {
    const data = await this.readOptional<FinanceTransaction[]>('finances');
    return data ? data.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt) : null;
  }
  saveTransaction(tx: FinanceTransaction) { return this.writeOptional({ operation: 'upsert', collection: 'finances', records: [tx] }); }
  saveTransactionsBulk(txs: FinanceTransaction[]) { return this.writeOptional({ operation: 'upsert', collection: 'finances', records: txs }); }
  deleteTransaction(id: string) { return this.writeOptional({ operation: 'delete', collection: 'finances', ids: [id] }); }

  async getAllFinanceAccounts() {
    const data = await this.readOptional<BankAccount[]>('financeAccounts');
    return data ? data.sort((a, b) => a.createdAt - b.createdAt) : null;
  }
  saveFinanceAccount(acc: BankAccount) { return this.writeOptional({ operation: 'upsert', collection: 'financeAccounts', records: [acc] }); }
  saveFinanceAccountsBulk(accs: BankAccount[]) { return this.writeOptional({ operation: 'upsert', collection: 'financeAccounts', records: accs }); }
  deleteFinanceAccount(id: string) { return this.writeOptional({ operation: 'delete', collection: 'financeAccounts', ids: [id] }); }

  async getAllFinanceBills() {
    const data = await this.readOptional<FixedBill[]>('financeBills');
    return data ? data.sort((a, b) => a.dueDay - b.dueDay || a.createdAt - b.createdAt) : null;
  }
  saveFinanceBill(bill: FixedBill) { return this.writeOptional({ operation: 'upsert', collection: 'financeBills', records: [bill] }); }
  saveFinanceBillsBulk(bills: FixedBill[]) { return this.writeOptional({ operation: 'upsert', collection: 'financeBills', records: bills }); }
  deleteFinanceBill(id: string) { return this.writeOptional({ operation: 'delete', collection: 'financeBills', ids: [id] }); }
}
