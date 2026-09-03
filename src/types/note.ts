export type NoteColor = 'yellow' | 'blue' | 'green' | 'pink' | 'purple' | 'orange';

export type NotePriority = 'low' | 'medium' | 'high';

export type NoteCategory = 'idea' | 'improve' | 'learning' | 'thought';

export interface NoteCategoryConfig {
  id: NoteCategory;
  label: string;
  emoji: string;
}

export const NOTE_CATEGORIES: Record<NoteCategory, NoteCategoryConfig> = {
  idea: { id: 'idea', label: 'Idea', emoji: '💡' },
  improve: { id: 'improve', label: 'Improve', emoji: '⚠️' },
  learning: { id: 'learning', label: 'Learning', emoji: '📚' },
  thought: { id: 'thought', label: 'Thought', emoji: '💭' },
};

export type NoteSortOption =
  | 'pinned-updated'
  | 'updated-desc'
  | 'created-desc'
  | 'created-asc'
  | 'priority';

export interface Note {
  id: string;
  title: string;
  content: string;
  color: NoteColor;
  category?: NoteCategory;
  tag: string;
  priority: NotePriority;
  pinned: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface NoteColorConfig {
  id: NoteColor;
  label: string;
  cardBg: string;
  cardBorder: string;
  tapeBg: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  swatchBg: string;
  swatchRing: string;
  accentText: string;
}

export const NOTE_COLORS: Record<NoteColor, NoteColorConfig> = {
  yellow: {
    id: 'yellow',
    label: 'Yellow',
    cardBg: 'bg-amber-50/90 hover:bg-amber-50',
    cardBorder: 'border-amber-200/90 hover:border-amber-300',
    tapeBg: 'bg-amber-200/80',
    badgeBg: 'bg-amber-100',
    badgeText: 'text-amber-900',
    badgeBorder: 'border-amber-300',
    swatchBg: 'bg-amber-200',
    swatchRing: 'ring-amber-400',
    accentText: 'text-amber-800',
  },
  blue: {
    id: 'blue',
    label: 'Blue',
    cardBg: 'bg-sky-50/90 hover:bg-sky-50',
    cardBorder: 'border-sky-200/90 hover:border-sky-300',
    tapeBg: 'bg-sky-200/80',
    badgeBg: 'bg-sky-100',
    badgeText: 'text-sky-900',
    badgeBorder: 'border-sky-300',
    swatchBg: 'bg-sky-200',
    swatchRing: 'ring-sky-400',
    accentText: 'text-sky-800',
  },
  green: {
    id: 'green',
    label: 'Green',
    cardBg: 'bg-emerald-50/90 hover:bg-emerald-50',
    cardBorder: 'border-emerald-200/90 hover:border-emerald-300',
    tapeBg: 'bg-emerald-200/80',
    badgeBg: 'bg-emerald-100',
    badgeText: 'text-emerald-900',
    badgeBorder: 'border-emerald-300',
    swatchBg: 'bg-emerald-200',
    swatchRing: 'ring-emerald-400',
    accentText: 'text-emerald-800',
  },
  pink: {
    id: 'pink',
    label: 'Pink',
    cardBg: 'bg-pink-50/90 hover:bg-pink-50',
    cardBorder: 'border-pink-200/90 hover:border-pink-300',
    tapeBg: 'bg-pink-200/80',
    badgeBg: 'bg-pink-100',
    badgeText: 'text-pink-900',
    badgeBorder: 'border-pink-300',
    swatchBg: 'bg-pink-200',
    swatchRing: 'ring-pink-400',
    accentText: 'text-pink-800',
  },
  purple: {
    id: 'purple',
    label: 'Purple',
    cardBg: 'bg-purple-50/90 hover:bg-purple-50',
    cardBorder: 'border-purple-200/90 hover:border-purple-300',
    tapeBg: 'bg-purple-200/80',
    badgeBg: 'bg-purple-100',
    badgeText: 'text-purple-900',
    badgeBorder: 'border-purple-300',
    swatchBg: 'bg-purple-200',
    swatchRing: 'ring-purple-400',
    accentText: 'text-purple-800',
  },
  orange: {
    id: 'orange',
    label: 'Orange',
    cardBg: 'bg-orange-50/90 hover:bg-orange-50',
    cardBorder: 'border-orange-200/90 hover:border-orange-300',
    tapeBg: 'bg-orange-200/80',
    badgeBg: 'bg-orange-100',
    badgeText: 'text-orange-900',
    badgeBorder: 'border-orange-300',
    swatchBg: 'bg-orange-200',
    swatchRing: 'ring-orange-400',
    accentText: 'text-orange-800',
  },
};

export const PRESET_TAGS = [
  'Idea',
  'Learning',
  'Personal',
  'Work',
  'Improve',
  'Reminder',
] as const;
