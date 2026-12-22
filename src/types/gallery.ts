export type GalleryPlatform = 'instagram' | 'pinterest' | 'web' | 'upload';

export type GallerySortOption =
  | 'recentlyUpdated'
  | 'newest'
  | 'oldest'
  | 'alphabetical'
  | 'favoritesFirst';

export type GalleryCategory =
  | 'aesthetic'
  | 'design'
  | 'style'
  | 'interior'
  | 'quotes'
  | 'recipes'
  | 'art'
  | 'general';

export interface GalleryCategoryConfig {
  id: GalleryCategory;
  label: string;
  icon: string;
  color: string;
}

export const GALLERY_CATEGORIES: Record<GalleryCategory, GalleryCategoryConfig> = {
  aesthetic: {
    id: 'aesthetic',
    label: 'Aesthetic & Mood',
    icon: '✨',
    color: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800/60',
  },
  design: {
    id: 'design',
    label: 'Design & UI',
    icon: '🎨',
    color: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/60',
  },
  style: {
    id: 'style',
    label: 'Style & Outfits',
    icon: '👗',
    color: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60',
  },
  interior: {
    id: 'interior',
    label: 'Home & Space',
    icon: '🏡',
    color: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60',
  },
  quotes: {
    id: 'quotes',
    label: 'Quotes & Mindset',
    icon: '💬',
    color: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60',
  },
  recipes: {
    id: 'recipes',
    label: 'Food & Recipes',
    icon: '🥑',
    color: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800/60',
  },
  art: {
    id: 'art',
    label: 'Art & Photography',
    icon: '📷',
    color: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60',
  },
  general: {
    id: 'general',
    label: 'General',
    icon: '📌',
    color: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  },
};

export interface GalleryItem {
  id: string;
  imageUrl: string; // Base64 data URL or remote image URL
  thumbnailUrl?: string;
  caption: string;
  notes?: string;
  sourceUrl?: string; // Link to Instagram post, Pinterest pin, or website
  platform: GalleryPlatform;
  category: GalleryCategory;
  tags: string[];
  isFavorite: boolean;
  aspectRatio?: number; // width / height
  createdAt: number;
  updatedAt: number;
}

export interface GalleryStats {
  total: number;
  favorites: number;
  instagramCount: number;
  pinterestCount: number;
  uploadCount: number;
}
