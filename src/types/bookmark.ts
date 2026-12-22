export type BookmarkType = 'youtube' | 'article' | 'github' | 'tool' | 'podcast' | 'course' | 'other';

export interface Bookmark {
  id: string;
  url: string;
  title: string;
  note?: string;
  type: BookmarkType;
  tags: string[];
  youtubeId?: string;
  isFavorite: boolean;
  isWatched: boolean;
  createdAt: number;
  updatedAt: number;
}

export const BOOKMARK_TYPES: Record<BookmarkType, { label: string; emoji: string; badge: string; accent: string }> = {
  youtube: {
    label: 'YouTube',
    emoji: '▶️',
    badge: 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/50',
    accent: 'from-rose-500 to-red-600',
  },
  article: {
    label: 'Article',
    emoji: '📰',
    badge: 'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800/50',
    accent: 'from-sky-500 to-blue-600',
  },
  github: {
    label: 'GitHub',
    emoji: '💻',
    badge: 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700',
    accent: 'from-slate-700 to-slate-900',
  },
  tool: {
    label: 'Tool',
    emoji: '🛠️',
    badge: 'bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800/50',
    accent: 'from-purple-500 to-indigo-600',
  },
  podcast: {
    label: 'Podcast',
    emoji: '🎧',
    badge: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50',
    accent: 'from-emerald-500 to-teal-600',
  },
  course: {
    label: 'Course',
    emoji: '🎓',
    badge: 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/50',
    accent: 'from-amber-500 to-orange-600',
  },
  other: {
    label: 'Link',
    emoji: '🔗',
    badge: 'bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800/50',
    accent: 'from-teal-500 to-cyan-600',
  },
};

export function extractYouTubeId(rawUrl: string): string | null {
  try {
    const normalized = /^https?:\/\//i.test(rawUrl.trim()) ? rawUrl.trim() : `https://${rawUrl.trim()}`;
    const u = new URL(normalized);
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = u.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{6,15}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const v = u.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{6,15}$/.test(v)) return v;
      const parts = u.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live') && parts[1]) {
        return /^[a-zA-Z0-9_-]{6,15}$/.test(parts[1]) ? parts[1] : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function detectBookmarkType(rawUrl: string): BookmarkType {
  if (extractYouTubeId(rawUrl)) return 'youtube';
  const lower = rawUrl.toLowerCase();
  if (lower.includes('github.com') || lower.includes('gitlab.com')) return 'github';
  if (lower.includes('spotify.com/episode') || lower.includes('podcasts.apple.com')) return 'podcast';
  if (lower.includes('udemy.com') || lower.includes('coursera.org') || lower.includes('edx.org') || lower.includes('skillshare.com')) return 'course';
  if (lower.includes('medium.com') || lower.includes('substack.com') || lower.includes('dev.to') || lower.includes('blog')) return 'article';
  return 'other';
}

export function normalizeUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function getDomainLabel(rawUrl: string): string {
  try {
    return new URL(normalizeUrl(rawUrl)).hostname.replace(/^www\./, '');
  } catch {
    return rawUrl;
  }
}
