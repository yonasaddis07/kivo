import { exportGalleryPdf } from '../../utils/exportGalleryPdf';
import React, { useState, useMemo, useEffect } from 'react';
import {
  GalleryItem,
  GalleryStats,
  GalleryPlatform,
  GalleryCategory,
  GallerySortOption,
  GALLERY_CATEGORIES,
} from '../../types/gallery';
import { GalleryModal } from './GalleryModal';
import { GalleryDetailModal } from './GalleryDetailModal';
import {
  Plus,
  Download,
  Search,
  Heart,
  ExternalLink,
  Sparkles,
  Layers,
  X,
  Trash2,
  Edit2,
  ArrowUp,
  ArrowUpDown,
  Check,
} from 'lucide-react';
import { processImageFile } from '../../utils/imageCompressor';

interface GalleryPageProps {
  items: GalleryItem[];
  stats: GalleryStats;
  onAddItem: (params: {
    imageUrl: string;
    caption: string;
    notes?: string;
    sourceUrl?: string;
    platform?: GalleryPlatform;
    category?: GalleryCategory;
    tags?: string[];
    isFavorite?: boolean;
    aspectRatio?: number;
  }) => Promise<GalleryItem>;
  onAddItemsBulk?: (
    items: Array<{
      imageUrl: string;
      caption: string;
      notes?: string;
      sourceUrl?: string;
      platform?: GalleryPlatform;
      category?: GalleryCategory;
      tags?: string[];
      isFavorite?: boolean;
      aspectRatio?: number;
    }>
  ) => Promise<GalleryItem[]>;
  onUpdateItem: (id: string, updates: Partial<GalleryItem>) => Promise<void>;
  onDeleteItem: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onClearAll: () => void;
  onConvertToTask?: (item: GalleryItem) => void;
}

export const GalleryPage: React.FC<GalleryPageProps> = ({
  items,
  stats,
  onAddItem,
  onAddItemsBulk,
  onUpdateItem,
  onDeleteItem,
  onToggleFavorite,
  onClearAll,
  onConvertToTask,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState<'all' | GalleryPlatform>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | GalleryCategory>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [sortOption, setSortOption] = useState<GallerySortOption>('recentlyUpdated');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [confirmDeleteItemId, setConfirmDeleteItemId] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [visibleLimit, setVisibleLimit] = useState(36);

  // Flash / Highlight recently edited item
  const [recentlyEditedId, setRecentlyEditedId] = useState<string | null>(null);
  const [recentEditMessage, setRecentEditMessage] = useState<string | null>(null);

  // Floating back-to-top indicator
  const [showBackToTop, setShowBackToTop] = useState(false);

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<GalleryItem | null>(null);
  const [selectedDetailItem, setSelectedDetailItem] = useState<GalleryItem | null>(null);
  const [viewerIds, setViewerIds] = useState<string[]>([]);
  const viewerItems = viewerIds.flatMap(id => {
    const item = items.find(candidate => candidate.id === id);
    return item ? [item] : [];
  });
  const viewerIndex = viewerItems.findIndex(item => item.id === selectedDetailItem?.id);
  const activeDetailItem = items.find(item => item.id === selectedDetailItem?.id) || null;
  useEffect(() => {
    if (selectedDetailItem && !activeDetailItem) setSelectedDetailItem(null);
  }, [selectedDetailItem, activeDetailItem]);
  const [pastedImage, setPastedImage] = useState<string | null>(null);

  // Keep the gallery at its current position while either dialog is open.
  const hasOpenDialog = isModalOpen || selectedDetailItem !== null;
  useEffect(() => {
    if (!hasOpenDialog) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsModalOpen(false);
        setSelectedDetailItem(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [hasOpenDialog]);

  // Scroll listener on actual scroll container (#main-content) for floating action controls
  useEffect(() => {
    const scrollEl = document.getElementById('main-content');
    const handleScroll = () => {
      const top = scrollEl ? scrollEl.scrollTop : window.scrollY;
      setShowBackToTop((prev) => {
        const next = top > 300;
        return prev === next ? prev : next;
      });
    };

    const target: HTMLElement | Window = scrollEl || window;
    target.addEventListener('scroll', handleScroll, { passive: true });
    return () => target.removeEventListener('scroll', handleScroll);
  }, []);

  // Global paste handler on window when this component is mounted
  useEffect(() => {
    const handleGlobalPaste = async (e: ClipboardEvent) => {
      // Don't trigger if user is typing in an input/textarea
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

      const clipboardItems = e.clipboardData?.items;
      if (!clipboardItems) return;

      for (let i = 0; i < clipboardItems.length; i++) {
        if (clipboardItems[i].type.indexOf('image') !== -1) {
          const file = clipboardItems[i].getAsFile();
          if (file) {
            e.preventDefault();
            try {
              const processed = await processImageFile(file);
              setPastedImage(processed.dataUrl);
              setEditingItem(null);
              setIsModalOpen(true);
            } catch (err) {
              console.error('Failed to process pasted image:', err);
            }
            break;
          }
        }
      }
    };

    window.addEventListener('paste', handleGlobalPaste);
    return () => window.removeEventListener('paste', handleGlobalPaste);
  }, []);

  // Filter and sort items
  const filteredAndSortedItems = useMemo(() => {
    const matched = items.filter((item) => {
      // Search
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        item.caption.toLowerCase().includes(query) ||
        (item.notes && item.notes.toLowerCase().includes(query)) ||
        (item.tags && item.tags.some((t) => t.toLowerCase().includes(query)));

      // Platform
      const matchesPlatform = platformFilter === 'all' || item.platform === platformFilter;

      // Category
      const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;

      // Favorites
      const matchesFavorites = !onlyFavorites || item.isFavorite;

      return matchesSearch && matchesPlatform && matchesCategory && matchesFavorites;
    });

    return matched.sort((a, b) => {
      switch (sortOption) {
        case 'recentlyUpdated':
          return (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt);
        case 'newest':
          return b.createdAt - a.createdAt;
        case 'oldest':
          return a.createdAt - b.createdAt;
        case 'alphabetical':
          return a.caption.localeCompare(b.caption);
        case 'favoritesFirst': {
          if (a.isFavorite && !b.isFavorite) return -1;
          if (!a.isFavorite && b.isFavorite) return 1;
          return (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt);
        }
        default:
          return 0;
      }
    });
  }, [items, searchQuery, platformFilter, categoryFilter, onlyFavorites, sortOption]);

  const handleOpenNew = () => {
    setEditingItem(null);
    setPastedImage(null);
    setIsModalOpen(true);
  };

  const handleEdit = (item: GalleryItem) => {
    setSelectedDetailItem(null);
    setEditingItem(item);
    setPastedImage(null);
    setIsModalOpen(true);
  };

  const handleSaveModal = async (params: {
    imageUrl: string;
    caption: string;
    notes?: string;
    sourceUrl?: string;
    platform?: GalleryPlatform;
    category?: GalleryCategory;
    tags?: string[];
    isFavorite?: boolean;
    aspectRatio?: number;
  }) => {
    if (editingItem) {
      await onUpdateItem(editingItem.id, params);
      setRecentlyEditedId(editingItem.id);
      setRecentEditMessage(`Updated "${params.caption}"`);

      // Clear highlight & message after 5 seconds
      setTimeout(() => {
        setRecentlyEditedId(null);
        setRecentEditMessage(null);
      }, 5000);
    } else {
      const added = await onAddItem(params);
      setRecentlyEditedId(added.id);
      setSortOption('recentlyUpdated');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => setRecentlyEditedId(null), 4000);
    }
  };

  const handleSaveBulk = async (
    itemsParams: Array<{
      imageUrl: string;
      caption: string;
      notes?: string;
      sourceUrl?: string;
      platform?: GalleryPlatform;
      category?: GalleryCategory;
      tags?: string[];
      isFavorite?: boolean;
      aspectRatio?: number;
    }>
  ) => {
    if (onAddItemsBulk) {
      await onAddItemsBulk(itemsParams);
    } else {
      for (const p of itemsParams) {
        await onAddItem(p);
      }
    }
    setSortOption('recentlyUpdated');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="studio-page space-y-5 animate-in fade-in duration-200 pb-24 relative">
      {/* Hero Header */}
      <div className="studio-heading studio-surface road-page-surface bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-7 shadow-xs relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-pink-100/40 via-purple-50/40 dark:from-pink-950/20 dark:via-purple-950/20 to-transparent rounded-full pointer-events-none blur-2xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-pink-50 dark:bg-pink-950/40 text-pink-700 dark:text-pink-300 border border-pink-200 dark:border-pink-800/60 mb-2">
              <Sparkles className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400" />
              <span>Inspiration & Visual Board</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Galler<span className="purple-gradient-text">y</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Save aesthetics, designs, outfits & ideas from Instagram, Pinterest, or batch-upload photos.
            </p>
          </div>

          {/* Quick Stats & Action Button */}
          <div className="flex items-center gap-3 shrink-0 flex-wrap">
            <div className="studio-surface road-page-surface flex items-center gap-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 p-2 sm:p-2.5 rounded-2xl text-xs">
              <div className="px-2.5 py-1 text-center">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Saved</span>
                <span className="font-mono font-extrabold text-slate-900 dark:text-white text-sm">
                  {stats.total}
                </span>
              </div>
              <div className="w-px h-6 bg-slate-200 dark:bg-slate-700" />
              <div className="px-2 py-1 text-center">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Favs</span>
                <span className="font-mono font-extrabold text-rose-600 dark:text-rose-400 text-sm">
                  {stats.favorites}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={items.length === 0}
              onClick={() => {
                setExportError(null);
                void exportGalleryPdf(items).catch((error) => setExportError(error?.message || 'PDF export failed.'));
              }}
              title="Export every gallery image with its title, including images hidden by filters"
              className="px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-2xl text-xs font-bold flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Export all to PDF ({items.length})
            </button>
            {exportError && (
              <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">{exportError}</span>
            )}
            <button
              type="button"
              onClick={handleOpenNew}
              className="px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-2xl text-xs font-bold transition-all shadow-purple-md hover:shadow-lg flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add / Upload Photos</span>
            </button>
          </div>
        </div>

        {/* Pro-tip banner */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-base">💡</span>
            <span>
              <strong>Tip:</strong> You can now select up to <strong>50 photos at once</strong> or paste with <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[10px] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">Ctrl+V</kbd>. Use the floating button at bottom-right to add pictures anytime!
            </span>
          </div>

          {recentEditMessage && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 animate-in fade-in slide-in-from-top-1">
              <Check className="w-3.5 h-3.5" />
              <span>{recentEditMessage}</span>
            </div>
          )}
        </div>
      </div>

      {/* Filter, Search, and Sort Bar */}
      <div className="space-y-3 sticky top-0 z-20 bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur-md py-2 -my-2">
        {/* Row 1: Platform Pills, Search, Sort, and Favorites Toggle */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Platform Pills */}
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto shrink-0">
            <button
              type="button"
              onClick={() => setPlatformFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                platformFilter === 'all'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All ({stats.total})
            </button>

            <button
              type="button"
              onClick={() => setPlatformFilter('instagram')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                platformFilter === 'instagram'
                  ? 'bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>📸</span>
              <span>Instagram ({stats.instagramCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setPlatformFilter('pinterest')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                platformFilter === 'pinterest'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>📌</span>
              <span>Pinterest ({stats.pinterestCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setPlatformFilter('upload')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                platformFilter === 'upload'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>💾</span>
              <span>Uploads ({stats.uploadCount})</span>
            </button>
          </div>

          {/* Search, Sort Dropdown & Favorites */}
          <div className="flex items-center gap-2 flex-1 justify-end flex-wrap sm:flex-nowrap">
            {/* Search */}
            <div className="relative flex-1 min-w-[180px] max-w-sm">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search captions, tags..."
                className="w-full pl-8 pr-7 py-1.5 bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-purple-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Sort Dropdown */}
            <div className="relative flex items-center shrink-0">
              <div className="studio-surface road-page-surface flex items-center gap-1 px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-700 dark:text-slate-300">
                <ArrowUpDown className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
                <select
                  value={sortOption}
                  onChange={(e) => setSortOption(e.target.value as GallerySortOption)}
                  className="bg-transparent text-xs font-semibold focus:outline-none cursor-pointer pr-1"
                >
                  <option value="recentlyUpdated">🔄 Recently Edited (Top)</option>
                  <option value="newest">⏱️ Newest Added</option>
                  <option value="oldest">⏳ Oldest First</option>
                  <option value="alphabetical">🔤 Title (A - Z)</option>
                  <option value="favoritesFirst">❤️ Favorites First</option>
                </select>
              </div>
            </div>

            {/* Favorite Filter Toggle */}
            <button
              type="button"
              onClick={() => setOnlyFavorites(!onlyFavorites)}
              title={onlyFavorites ? 'Show all items' : 'Show only favorites'}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                onlyFavorites
                  ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-300 dark:border-rose-800 ring-2 ring-rose-400/20'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-rose-500 text-rose-500' : ''}`} />
              <span className="hidden sm:inline">Favorites</span>
            </button>

            {items.length > 0 && (
              confirmClearAll ? (
                <div className="flex items-center gap-1 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 rounded-xl px-1.5 py-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClearAll(false);
                    }}
                    className="px-2 py-0.5 text-[11px] font-bold bg-rose-600 text-white rounded-lg cursor-pointer"
                  >
                    Clear All
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  title="Clear all inspirations"
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )
            )}
          </div>
        </div>

        {/* Row 2: Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer shrink-0 ${
              categoryFilter === 'all'
                ? 'bg-slate-900 dark:bg-purple-600 text-white border-slate-900 dark:border-purple-600 shadow-2xs'
                : 'bg-white dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            All Categories
          </button>

          {(Object.keys(GALLERY_CATEGORIES) as GalleryCategory[]).map((catKey) => {
            const cfg = GALLERY_CATEGORIES[catKey];
            const isSel = categoryFilter === catKey;
            const count = items.filter((i) => i.category === catKey).length;
            return (
              <button
                key={catKey}
                type="button"
                onClick={() => setCategoryFilter(catKey)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1 shrink-0 ${
                  isSel
                    ? `${cfg.color} ring-2 ring-purple-400/40 font-bold shadow-2xs`
                    : 'bg-white dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span>{cfg.icon}</span>
                <span>{cfg.label}</span>
                {count > 0 && <span className="opacity-70 font-mono text-[10px]">({count})</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Masonry Grid of Inspirations */}
      {filteredAndSortedItems.length > 0 ? (
        <>
        <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4 space-y-4">
          {filteredAndSortedItems.slice(0, visibleLimit).map((item) => {
            const categoryConfig = GALLERY_CATEGORIES[item.category] || GALLERY_CATEGORIES.general;
            const isRecentlyEdited = item.id === recentlyEditedId;

            return (
              <div
                key={item.id}
                onClick={() => {
                  setViewerIds(filteredAndSortedItems.map(image => image.id));
                  setSelectedDetailItem(item);
                }}
                className={`studio-surface road-page-surface break-inside-avoid bg-white dark:bg-slate-900 rounded-3xl border shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden cursor-pointer group flex flex-col relative ${
                  isRecentlyEdited
                    ? 'border-purple-500 ring-4 ring-purple-500/40 shadow-purple-lg shadow-purple-500/20 scale-[1.01]'
                    : 'border-slate-200/90 dark:border-slate-800/90'
                }`}
              >
                {/* Image Container */}
                <div className="relative overflow-hidden bg-slate-950/5 dark:bg-slate-950/40">
                  <img
                    src={item.imageUrl}
                    alt={item.caption}
                    loading="lazy"
                    decoding="async"
                    className="w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />

                  {/* Gradient Overlay on Hover */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none" />

                  {/* Top Badges */}
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-auto">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {/* Platform Badge */}
                      {item.platform === 'instagram' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 text-white shadow-md">
                          <span>📸</span>
                          <span>Instagram</span>
                        </span>
                      ) : item.platform === 'pinterest' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-600 text-white shadow-md">
                          <span>📌</span>
                          <span>Pinterest</span>
                        </span>
                      ) : item.platform === 'web' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-600 text-white shadow-md">
                          <span>🌐</span>
                          <span>Web</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-white shadow-md">
                          <span>💾</span>
                          <span>Photo</span>
                        </span>
                      )}

                      {/* Recently Edited Highlight Badge */}
                      {isRecentlyEdited && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-600 text-white shadow-md animate-pulse">
                          <Sparkles className="w-3 h-3" />
                          <span>Updated Just Now</span>
                        </span>
                      )}
                    </div>

                    {/* Quick Heart Toggle Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(item.id);
                      }}
                      title={item.isFavorite ? 'Favorited' : 'Favorite'}
                      className={`w-7 h-7 rounded-full flex items-center justify-center transition-all shadow-md active:scale-90 cursor-pointer ${
                        item.isFavorite
                          ? 'bg-rose-500 text-white'
                          : 'bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm text-slate-500 hover:text-rose-500 hover:bg-white'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${item.isFavorite ? 'fill-white' : ''}`} />
                    </button>
                  </div>

                  {/* Card Action Overlay (Bottom inside image, visible on hover and on touch) */}
                  <div className="absolute bottom-2 right-2 flex items-center gap-1.5 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200 pointer-events-auto">
                    {onConvertToTask && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onConvertToTask(item);
                        }}
                        title="Turn into Kanban Task"
                        className="p-1.5 bg-white/95 dark:bg-slate-900/95 hover:bg-purple-600 hover:text-white text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {/* Prominent Edit Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEdit(item);
                      }}
                      title="Edit Caption, Tags & Details"
                      className="p-1.5 bg-white/95 dark:bg-slate-900/95 hover:bg-purple-600 hover:text-white text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer flex items-center gap-1"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span className="text-[10px] font-bold hidden group-hover:inline">Edit</span>
                    </button>

                    {confirmDeleteItemId === item.id ? (
                      <div
                        className="flex items-center gap-1 bg-white/95 dark:bg-slate-900/95 border border-rose-300 dark:border-rose-800 rounded-xl px-1.5 py-0.5 shadow-md"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteItem(item.id);
                            setConfirmDeleteItemId(null);
                          }}
                          className="px-2 py-0.5 text-[10px] font-bold bg-rose-600 text-white rounded-lg cursor-pointer"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteItemId(null)}
                          className="px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDeleteItemId(item.id);
                        }}
                        title="Delete"
                        className="p-1.5 bg-white/95 dark:bg-slate-900/95 hover:bg-rose-600 hover:text-white text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2 flex-1">
                      {item.caption}
                    </h3>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEdit(item);
                      }}
                      title="Quick Edit"
                      className="text-slate-400 hover:text-purple-600 p-0.5 rounded transition-colors shrink-0"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                  </div>

                  {item.notes && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {item.notes}
                    </p>
                  )}

                  {/* Bottom Metadata: Category and Source */}
                  <div className="flex items-center justify-between pt-1 text-[10px]">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold border ${categoryConfig.color}`}
                    >
                      <span>{categoryConfig.icon}</span>
                      <span>{categoryConfig.label}</span>
                    </span>

                    {item.sourceUrl && (
                      <span className="text-purple-600 dark:text-purple-400 font-semibold flex items-center gap-0.5 hover:underline">
                        <span>Link</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {filteredAndSortedItems.length > visibleLimit && (
          <div className="flex justify-center pt-4">
            <button
              type="button"
              onClick={() => setVisibleLimit((prev) => prev + 36)}
              className="px-5 py-2.5 rounded-2xl text-xs font-extrabold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-purple-400 shadow-2xs cursor-pointer"
            >
              Load More ({filteredAndSortedItems.length - visibleLimit} remaining)
            </button>
          </div>
        )}
        </>
      ) : (
        /* Empty State */
        <div className="studio-surface road-page-surface p-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl text-center space-y-3 shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-pink-500/20 via-purple-500/20 to-amber-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center mx-auto text-2xl">
            📸
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {searchQuery || onlyFavorites || platformFilter !== 'all' || categoryFilter !== 'all'
              ? 'No matching inspirations found'
              : 'Your Gallery is ready!'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {searchQuery || onlyFavorites || platformFilter !== 'all' || categoryFilter !== 'all'
              ? 'Try adjusting your filters, clearing your search query, or saving a new image.'
              : 'Save aesthetic images, style outfits, and design inspirations from Instagram or Pinterest. Simply upload, paste with Ctrl+V, and organize your visual board!'}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={handleOpenNew}
              className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Save First Image</span>
            </button>
          </div>
        </div>
      )}

      {/* Floating Action Button (FAB) & Scroll-To-Top - Always visible even with 50+ images */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3 pointer-events-none">
        {/* Back to top button */}
        {showBackToTop && (
          <button
            type="button"
            onClick={() => {
              const scrollEl = document.getElementById('main-content');
              if (scrollEl) scrollEl.scrollTo({ top: 0, behavior: 'smooth' });
              else window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            title="Scroll back to top"
            className="p-3 bg-white/95 dark:bg-slate-800/95 text-slate-700 dark:text-slate-200 rounded-2xl shadow-xl border border-slate-200/80 dark:border-slate-700/80 hover:bg-purple-50 dark:hover:bg-slate-700 hover:text-purple-600 transition-all pointer-events-auto active:scale-95 flex items-center justify-center animate-in fade-in slide-in-from-bottom-2 duration-200 cursor-pointer"
          >
            <ArrowUp className="w-5 h-5 stroke-[2.5]" />
          </button>
        )}

        {/* Floating Add Image / Upload Button */}
        <button
          type="button"
          onClick={handleOpenNew}
          title="Add or Upload Inspiration Images"
          className="group pointer-events-auto flex items-center gap-2.5 px-4 sm:px-5 py-3 sm:py-3.5 bg-gradient-to-r from-purple-600 via-pink-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-2xl shadow-xl hover:shadow-2xl hover:shadow-purple-500/40 transition-all duration-300 active:scale-95 font-bold text-xs sm:text-sm cursor-pointer border border-white/20 animate-in fade-in"
        >
          <Plus className="w-5 h-5 stroke-[2.5] group-hover:rotate-90 transition-transform duration-200" />
          <span className="font-extrabold tracking-wide">Add Image</span>
        </button>
      </div>

      {/* Add / Edit Modal */}
      <GalleryModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingItem(null);
          setPastedImage(null);
        }}
        onSave={handleSaveModal}
        onSaveBulk={handleSaveBulk}
        editingItem={editingItem}
        initialPastedImage={pastedImage}
      />

      {/* Fullscreen Detail / Lightbox Modal */}
      <GalleryDetailModal
        item={activeDetailItem}
        isOpen={!!activeDetailItem}
        position={viewerIndex + 1}
        total={viewerItems.length}
        onPrevious={viewerIndex > 0 ? () => setSelectedDetailItem(viewerItems[viewerIndex - 1]) : undefined}
        onNext={viewerIndex >= 0 && viewerIndex < viewerItems.length - 1 ? () => setSelectedDetailItem(viewerItems[viewerIndex + 1]) : undefined}
        onClose={() => setSelectedDetailItem(null)}
        onToggleFavorite={onToggleFavorite}
        onEdit={handleEdit}
        onDelete={onDeleteItem}
        onConvertToTask={onConvertToTask}
      />
    </div>
  );
};
