export type BookStatus =
  | 'want-to-read'
  | 'reading'
  | 'paused'
  | 'finished'
  | 'abandoned';

export type BookCategory =
  | 'Business'
  | 'Psychology'
  | 'Self Development'
  | 'Design'
  | 'Technology'
  | 'Philosophy'
  | 'Finance'
  | 'Biography'
  | 'Spirituality'
  | 'Fiction'
  | 'Other'
  | string;

export interface BookNote {
  id: string;
  bookId: string;
  title: string;
  content: string;
  page?: string | number;
  createdAt: number;
  updatedAt: number;
}

export interface BookIdea {
  id: string;
  bookId: string;
  title: string;
  content?: string;
  page?: string | number;
  createdAt: number;
  updatedAt: number;
}

export interface ReadingSession {
  id: string;
  bookId: string;
  date: string; // YYYY-MM-DD
  startPage: number;
  endPage: number;
  pagesRead: number;
  note?: string;
  createdAt: number;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  cover?: string;
  coverColor?: string;
  description?: string;
  category?: BookCategory;
  status: BookStatus;
  totalPages?: number;
  currentPage?: number;
  progress: number; // 0 - 100
  rating?: number; // 1 - 5
  pinned?: boolean;
  order?: number;
  hasPdf?: boolean;
  pdfFileName?: string;
  notes: BookNote[];
  ideas: BookIdea[];
  sessions: ReadingSession[];
  createdAt: number;
  updatedAt: number;
}

export type BookSortOption =
  | 'custom'
  | 'reading-first'
  | 'updated-desc'
  | 'created-desc'
  | 'title-asc'
  | 'author-asc'
  | 'progress-desc'
  | 'rating-desc';

export interface BookStatusConfig {
  id: BookStatus;
  label: string;
  icon: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  dotColor: string;
}

export const BOOK_STATUSES: Record<BookStatus, BookStatusConfig> = {
  'want-to-read': {
    id: 'want-to-read',
    label: 'Want to Read',
    icon: '📚',
    badgeBg: 'bg-amber-50',
    badgeText: 'text-amber-800',
    badgeBorder: 'border-amber-200',
    dotColor: 'bg-amber-500',
  },
  reading: {
    id: 'reading',
    label: 'Reading',
    icon: '📖',
    badgeBg: 'bg-purple-50',
    badgeText: 'text-purple-700',
    badgeBorder: 'border-purple-200',
    dotColor: 'bg-purple-500',
  },
  paused: {
    id: 'paused',
    label: 'Paused',
    icon: '⏸️',
    badgeBg: 'bg-slate-100',
    badgeText: 'text-slate-700',
    badgeBorder: 'border-slate-300',
    dotColor: 'bg-slate-400',
  },
  finished: {
    id: 'finished',
    label: 'Finished',
    icon: '✅',
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-emerald-800',
    badgeBorder: 'border-emerald-200',
    dotColor: 'bg-emerald-500',
  },
  abandoned: {
    id: 'abandoned',
    label: 'Abandoned',
    icon: '❌',
    badgeBg: 'bg-rose-50',
    badgeText: 'text-rose-700',
    badgeBorder: 'border-rose-200',
    dotColor: 'bg-rose-500',
  },
};

export const PRESET_BOOK_CATEGORIES = [
  'Business',
  'Psychology',
  'Self Development',
  'Design',
  'Technology',
  'Philosophy',
  'Finance',
  'Biography',
  'Spirituality',
  'Fiction',
  'Other',
] as const;

const BOOK_CATEGORY_ALIASES: Record<string, string> = {
  spirtual: 'Spirituality',
  spiritual: 'Spirituality',
  spirituality: 'Spirituality',
  business: 'Business',
};

export const normalizeBookCategory = (category?: string): string | undefined => {
  const cleaned = category?.trim();
  if (!cleaned) return undefined;

  const key = cleaned.toLowerCase().replace(/[^a-z]/g, '');
  const alias = BOOK_CATEGORY_ALIASES[key];
  if (alias) return alias;

  const preset = PRESET_BOOK_CATEGORIES.find(
    (item) => item.toLowerCase() === cleaned.toLowerCase()
  );
  if (preset) return preset;

  return cleaned.replace(/\b\w/g, (character) => character.toUpperCase());
};

export const BOOK_COVER_GRADIENTS = [
  { id: 'indigo', name: 'Indigo Dream', bg: 'from-indigo-600 to-purple-800', text: 'text-white' },
  { id: 'amber', name: 'Warm Amber', bg: 'from-amber-600 to-orange-700', text: 'text-white' },
  { id: 'emerald', name: 'Deep Emerald', bg: 'from-emerald-600 to-teal-800', text: 'text-white' },
  { id: 'rose', name: 'Velvet Rose', bg: 'from-rose-600 to-pink-800', text: 'text-white' },
  { id: 'slate', name: 'Midnight Slate', bg: 'from-slate-700 to-slate-900', text: 'text-white' },
  { id: 'cyan', name: 'Ocean Cyan', bg: 'from-cyan-600 to-blue-800', text: 'text-white' },
] as const;

export interface BookStatsSummary {
  total: number;
  reading: number;
  finished: number;
  wantToRead: number;
  paused: number;
  abandoned: number;
  pagesRead: number;
  streakDays: number;
}
