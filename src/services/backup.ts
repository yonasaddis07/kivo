import type { BackupCollections } from './database';

const columns = new Set(['BACKLOG', 'TODO', 'DOING', 'DONE']);
const priorities = new Set(['low', 'medium', 'high']);
const noteColors = new Set(['yellow', 'blue', 'green', 'pink', 'purple', 'orange', 'teal', 'slate']);
const bookStatuses = new Set(['want-to-read', 'reading', 'paused', 'finished', 'abandoned']);
const journalMoods = new Set(['great', 'good', 'neutral', 'difficult', 'tired']);
const routineCategories = new Set(['household', 'health', 'morning', 'evening', 'general']);

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasIdentity(value: unknown): value is UnknownRecord {
  return isRecord(value) && typeof value.id === 'string' && value.id.length > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function hasUniqueIds<T extends { id: string }>(values: T[]): boolean {
  return new Set(values.map((value) => value.id)).size === values.length;
}

function isTask(value: unknown): value is BackupCollections['tasks'][number] {
  return hasIdentity(value)
    && typeof value.title === 'string'
    && columns.has(String(value.column))
    && priorities.has(String(value.priority))
    && (value.dueTime === undefined || (typeof value.dueTime === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value.dueTime) && typeof value.dueDate === 'string' && value.dueDate.length > 0))
    && Array.isArray(value.subtasks)
    && value.subtasks.every((subtask) => hasIdentity(subtask) && typeof subtask.title === 'string' && typeof subtask.completed === 'boolean')
    && isFiniteNumber(value.order)
    && isFiniteNumber(value.createdAt)
    && isFiniteNumber(value.updatedAt);
}

function isNote(value: unknown): value is BackupCollections['notes'][number] {
  return hasIdentity(value)
    && typeof value.title === 'string'
    && typeof value.content === 'string'
    && noteColors.has(String(value.color))
    && typeof value.tag === 'string'
    && priorities.has(String(value.priority))
    && typeof value.pinned === 'boolean'
    && isFiniteNumber(value.createdAt)
    && isFiniteNumber(value.updatedAt);
}

function isBook(value: unknown): value is BackupCollections['books'][number] {
  return hasIdentity(value)
    && typeof value.title === 'string'
    && typeof value.author === 'string'
    && bookStatuses.has(String(value.status))
    && isFiniteNumber(value.progress)
    && Array.isArray(value.notes)
    && value.notes.every(hasIdentity)
    && Array.isArray(value.ideas)
    && value.ideas.every(hasIdentity)
    && Array.isArray(value.sessions)
    && value.sessions.every(hasIdentity)
    && isFiniteNumber(value.createdAt)
    && isFiniteNumber(value.updatedAt);
}

function isJournalEntry(value: unknown): value is BackupCollections['journal'][number] {
  return hasIdentity(value)
    && typeof value.date === 'string'
    && typeof value.title === 'string'
    && typeof value.content === 'string'
    && journalMoods.has(String(value.mood))
    && Array.isArray(value.tags)
    && value.tags.every((tag) => typeof tag === 'string')
    && isFiniteNumber(value.createdAt)
    && isFiniteNumber(value.updatedAt);
}

function isRoutine(value: unknown): value is BackupCollections['routines'][number] {
  return hasIdentity(value)
    && typeof value.title === 'string'
    && typeof value.icon === 'string'
    && routineCategories.has(String(value.category))
    && typeof value.completed === 'boolean'
    && isFiniteNumber(value.streak)
    && isFiniteNumber(value.order)
    && isFiniteNumber(value.createdAt)
    && isFiniteNumber(value.updatedAt);
}

function isGalleryItem(value: unknown): value is NonNullable<BackupCollections['gallery']>[number] {
  return hasIdentity(value)
    && typeof value.imageUrl === 'string'
    && typeof value.caption === 'string'
    && isFiniteNumber(value.createdAt)
    && isFiniteNumber(value.updatedAt);
}

function isChecklistItem(value: unknown): value is NonNullable<BackupCollections['checklists']>[number] {
  return hasIdentity(value)
    && typeof value.title === 'string'
    && typeof value.completed === 'boolean'
    && ['general', 'work', 'personal', 'shopping', 'packing', 'errands'].includes(String(value.category))
    && isFiniteNumber(value.order)
    && isFiniteNumber(value.createdAt)
    && isFiniteNumber(value.updatedAt);
}

function isReview(value: unknown): value is NonNullable<BackupCollections['reviews']>[number] {
  return hasIdentity(value)
    && ['weekKey', 'createdValue', 'wastedTime', 'doMoreOf', 'doLessOf', 'stopDoing', 'nextWeekFocus']
      .every((key) => typeof value[key] === 'string')
    && Array.isArray(value.completedTaskIds)
    && value.completedTaskIds.every((id) => typeof id === 'string')
    && isFiniteNumber(value.createdAt)
    && isFiniteNumber(value.updatedAt);
}

function isFocusSession(value: unknown): value is NonNullable<BackupCollections['focusSessions']>[number] {
  return hasIdentity(value)
    && typeof value.taskId === 'string'
    && typeof value.taskTitle === 'string'
    && isFiniteNumber(value.durationMinutes)
    && value.durationMinutes >= 0
    && ['yes', 'partly', 'no'].includes(String(value.progressQuality))
    && isFiniteNumber(value.completedAt);
}

function isGoal(value: unknown): value is NonNullable<BackupCollections['goals']>[number] {
  return hasIdentity(value)
    && typeof value.title === 'string'
    && ['work', 'learning', 'health', 'personal'].includes(String(value.category))
    && Array.isArray(value.linkedTaskIds)
    && Array.isArray(value.linkedBookIds)
    && Array.isArray(value.milestones)
    && value.milestones.every((m) => hasIdentity(m) && typeof m.title === 'string' && typeof m.completed === 'boolean')
    && isFiniteNumber(value.createdAt)
    && isFiniteNumber(value.updatedAt);
}

function isBookmark(value: unknown): value is NonNullable<BackupCollections['bookmarks']>[number] {
  return hasIdentity(value)
    && typeof value.url === 'string'
    && typeof value.title === 'string'
    && ['youtube', 'article', 'github', 'tool', 'podcast', 'course', 'other'].includes(String(value.type))
    && Array.isArray(value.tags)
    && typeof value.isFavorite === 'boolean'
    && typeof value.isWatched === 'boolean'
    && isFiniteNumber(value.createdAt)
    && isFiniteNumber(value.updatedAt);
}

function optionalCollection<T extends { id: string }>(record: UnknownRecord, key: string, validator: (item: unknown) => item is T): T[] | undefined {
  if (!Object.prototype.hasOwnProperty.call(record, key)) return undefined;
  const values = validateCollection(record[key], validator);
  if (!values) throw new Error(`Backup collection ${key} is malformed or contains duplicate IDs.`);
  return values;
}

function validateCollection<T extends { id: string }>(value: unknown, validator: (item: unknown) => item is T): T[] | null {
  if (!Array.isArray(value) || !value.every(validator) || !hasUniqueIds(value)) return null;
  return value;
}

export function parseBackupText(text: string): BackupCollections | { legacyTasks: BackupCollections['tasks'] } {
  const parsed: unknown = JSON.parse(text);
  const legacyTasks = validateCollection(parsed, isTask);
  if (legacyTasks) return { legacyTasks };

  if (!isRecord(parsed)) throw new Error('Backup must be an object or a legacy task array.');

  const tasks = validateCollection(parsed.tasks, isTask);
  const notes = validateCollection(parsed.notes, isNote);
  const books = validateCollection(parsed.books, isBook);
  const journal = validateCollection(parsed.journal, isJournalEntry);
  const routines = validateCollection(parsed.routines, isRoutine);
  const gallery = optionalCollection(parsed, 'gallery', isGalleryItem);
  const checklists = optionalCollection(parsed, 'checklists', isChecklistItem);
  const reviews = optionalCollection(parsed, 'reviews', isReview);
  const focusSessions = optionalCollection(parsed, 'focusSessions', isFocusSession);
  const goals = optionalCollection(parsed, 'goals', isGoal);
  const bookmarks = optionalCollection(parsed, 'bookmarks', isBookmark);

  if (!tasks || !notes || !books || !journal || !routines) {
    throw new Error('Backup data is incomplete, malformed, or contains duplicate IDs.');
  }

  return { tasks, notes, books, journal, routines, gallery, checklists, reviews, focusSessions, goals, bookmarks };
}
