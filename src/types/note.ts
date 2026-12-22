export type NoteColor = 'yellow' | 'blue' | 'green' | 'pink' | 'purple' | 'orange' | 'teal' | 'slate';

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
  isBold?: boolean;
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
  glowColor: string;
}

export const NOTE_COLORS: Record<NoteColor, NoteColorConfig> = {
  yellow: {
    id: 'yellow',
    label: 'Warm Amber',
    cardBg: 'bg-gradient-to-br from-amber-50/95 via-yellow-50/85 to-orange-50/75 hover:from-amber-50 hover:to-yellow-50 dark:from-amber-950/55 dark:via-amber-900/30 dark:to-slate-900/60',
    cardBorder: 'border-amber-300/75 hover:border-amber-400/90 dark:border-amber-400/25 dark:hover:border-amber-400/45',
    tapeBg: 'bg-gradient-to-b from-amber-400 to-orange-400',
    badgeBg: 'bg-amber-400/20 dark:bg-amber-400/15',
    badgeText: 'text-amber-900 dark:text-amber-200',
    badgeBorder: 'border-amber-400/35 dark:border-amber-400/25',
    swatchBg: 'bg-amber-400',
    swatchRing: 'ring-amber-400',
    accentText: 'text-amber-800 dark:text-amber-300',
    glowColor: 'rgba(245, 158, 11, 0.35)',
  },
  blue: {
    id: 'blue',
    label: 'Glacier Blue',
    cardBg: 'bg-gradient-to-br from-sky-50/95 via-blue-50/85 to-indigo-50/75 hover:from-sky-50 hover:to-blue-50 dark:from-sky-950/55 dark:via-blue-900/30 dark:to-slate-900/60',
    cardBorder: 'border-sky-300/75 hover:border-sky-400/90 dark:border-sky-400/25 dark:hover:border-sky-400/45',
    tapeBg: 'bg-gradient-to-b from-sky-400 to-blue-500',
    badgeBg: 'bg-sky-400/20 dark:bg-sky-400/15',
    badgeText: 'text-sky-900 dark:text-sky-200',
    badgeBorder: 'border-sky-400/35 dark:border-sky-400/25',
    swatchBg: 'bg-sky-400',
    swatchRing: 'ring-sky-400',
    accentText: 'text-sky-800 dark:text-sky-300',
    glowColor: 'rgba(56, 189, 248, 0.35)',
  },
  green: {
    id: 'green',
    label: 'Emerald Mint',
    cardBg: 'bg-gradient-to-br from-emerald-50/95 via-green-50/85 to-teal-50/75 hover:from-emerald-50 hover:to-teal-50 dark:from-emerald-950/55 dark:via-emerald-900/30 dark:to-slate-900/60',
    cardBorder: 'border-emerald-300/75 hover:border-emerald-400/90 dark:border-emerald-400/25 dark:hover:border-emerald-400/45',
    tapeBg: 'bg-gradient-to-b from-emerald-400 to-teal-500',
    badgeBg: 'bg-emerald-400/20 dark:bg-emerald-400/15',
    badgeText: 'text-emerald-900 dark:text-emerald-200',
    badgeBorder: 'border-emerald-400/35 dark:border-emerald-400/25',
    swatchBg: 'bg-emerald-400',
    swatchRing: 'ring-emerald-400',
    accentText: 'text-emerald-800 dark:text-emerald-300',
    glowColor: 'rgba(52, 211, 153, 0.35)',
  },
  pink: {
    id: 'pink',
    label: 'Blush Rose',
    cardBg: 'bg-gradient-to-br from-rose-50/95 via-pink-50/85 to-fuchsia-50/70 hover:from-rose-50 hover:to-pink-50 dark:from-rose-950/55 dark:via-pink-900/30 dark:to-slate-900/60',
    cardBorder: 'border-rose-300/75 hover:border-rose-400/90 dark:border-rose-400/25 dark:hover:border-rose-400/45',
    tapeBg: 'bg-gradient-to-b from-rose-400 to-pink-500',
    badgeBg: 'bg-rose-400/20 dark:bg-rose-400/15',
    badgeText: 'text-rose-900 dark:text-rose-200',
    badgeBorder: 'border-rose-400/35 dark:border-rose-400/25',
    swatchBg: 'bg-rose-400',
    swatchRing: 'ring-rose-400',
    accentText: 'text-rose-800 dark:text-rose-300',
    glowColor: 'rgba(251, 113, 133, 0.35)',
  },
  purple: {
    id: 'purple',
    label: 'Aura Violet',
    cardBg: 'bg-gradient-to-br from-violet-50/95 via-purple-50/85 to-fuchsia-50/70 hover:from-violet-50 hover:to-fuchsia-50 dark:from-violet-950/55 dark:via-purple-900/30 dark:to-slate-900/60',
    cardBorder: 'border-violet-300/75 hover:border-violet-400/90 dark:border-violet-400/25 dark:hover:border-violet-400/45',
    tapeBg: 'bg-gradient-to-b from-violet-500 to-fuchsia-500',
    badgeBg: 'bg-violet-400/20 dark:bg-violet-400/15',
    badgeText: 'text-violet-900 dark:text-violet-200',
    badgeBorder: 'border-violet-400/35 dark:border-violet-400/25',
    swatchBg: 'bg-violet-500',
    swatchRing: 'ring-violet-400',
    accentText: 'text-violet-800 dark:text-violet-300',
    glowColor: 'rgba(168, 85, 247, 0.35)',
  },
  orange: {
    id: 'orange',
    label: 'Solar Coral',
    cardBg: 'bg-gradient-to-br from-orange-50/95 via-amber-50/80 to-rose-50/65 hover:from-orange-50 hover:to-amber-50 dark:from-orange-950/55 dark:via-orange-900/30 dark:to-slate-900/60',
    cardBorder: 'border-orange-300/75 hover:border-orange-400/90 dark:border-orange-400/25 dark:hover:border-orange-400/45',
    tapeBg: 'bg-gradient-to-b from-orange-400 to-rose-400',
    badgeBg: 'bg-orange-400/20 dark:bg-orange-400/15',
    badgeText: 'text-orange-900 dark:text-orange-200',
    badgeBorder: 'border-orange-400/35 dark:border-orange-400/25',
    swatchBg: 'bg-orange-400',
    swatchRing: 'ring-orange-400',
    accentText: 'text-orange-800 dark:text-orange-300',
    glowColor: 'rgba(251, 146, 60, 0.35)',
  },
  teal: {
    id: 'teal',
    label: 'Ocean Teal',
    cardBg: 'bg-gradient-to-br from-teal-50/95 via-cyan-50/85 to-sky-50/70 hover:from-teal-50 hover:to-cyan-50 dark:from-teal-950/55 dark:via-cyan-900/30 dark:to-slate-900/60',
    cardBorder: 'border-teal-300/75 hover:border-teal-400/90 dark:border-teal-400/25 dark:hover:border-teal-400/45',
    tapeBg: 'bg-gradient-to-b from-teal-400 to-cyan-500',
    badgeBg: 'bg-teal-400/20 dark:bg-teal-400/15',
    badgeText: 'text-teal-900 dark:text-teal-200',
    badgeBorder: 'border-teal-400/35 dark:border-teal-400/25',
    swatchBg: 'bg-teal-400',
    swatchRing: 'ring-teal-400',
    accentText: 'text-teal-800 dark:text-teal-300',
    glowColor: 'rgba(45, 212, 191, 0.35)',
  },
  slate: {
    id: 'slate',
    label: 'Frost Slate',
    cardBg: 'bg-gradient-to-br from-slate-50/95 via-white/85 to-slate-100/75 hover:from-white hover:to-slate-100 dark:from-slate-900/65 dark:via-slate-800/40 dark:to-slate-900/70',
    cardBorder: 'border-slate-300/75 hover:border-slate-400/90 dark:border-white/15 dark:hover:border-white/25',
    tapeBg: 'bg-gradient-to-b from-slate-400 to-slate-500',
    badgeBg: 'bg-slate-400/20 dark:bg-white/10',
    badgeText: 'text-slate-800 dark:text-slate-200',
    badgeBorder: 'border-slate-300/60 dark:border-white/15',
    swatchBg: 'bg-slate-400',
    swatchRing: 'ring-slate-400',
    accentText: 'text-slate-700 dark:text-slate-300',
    glowColor: 'rgba(148, 163, 184, 0.3)',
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
