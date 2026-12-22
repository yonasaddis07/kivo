import React, { useState, useMemo } from 'react';
import {
  Book,
  BookStatus,
  BookSortOption,
  BookStatsSummary,
  BOOK_STATUSES,
  PRESET_BOOK_CATEGORIES,
  normalizeBookCategory,
} from '../../types/book';
import { BookCard } from './BookCard';
import {
  Search,
  X,
  Plus,
  ArrowUpDown,
  Filter,
  Layers,
  Star,
  BookOpen,
  Pin,
  Upload,
} from 'lucide-react';

interface BooksPageProps {
  books: Book[];
  stats: BookStatsSummary;
  onNewBook: () => void;
  onUploadPdfBook?: (file: File) => Promise<void> | void;
  onOpenBook: (book: Book) => void;
  onEditBook: (book: Book) => void;
  onDeleteBook: (id: string) => void;
  onTogglePinBook: (id: string) => void;
  onReorderBooks: (sourceId: string, targetId: string, visibleOrderIds: string[]) => void;
  onQuickProgress: (book: Book) => void;
  onAddNote?: (book: Book) => void;
  onAddIdea?: (book: Book) => void;
}

export const BooksPage: React.FC<BooksPageProps> = ({
  books,
  stats,
  onNewBook,
  onUploadPdfBook,
  onOpenBook,
  onEditBook,
  onDeleteBook,
  onTogglePinBook,
  onReorderBooks,
  onQuickProgress,
  onAddNote,
  onAddIdea,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | BookStatus | 'rated' | 'pinned'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<BookSortOption>('custom');
  const [draggedBookId, setDraggedBookId] = useState<string | null>(null);
  const [dragOverBookId, setDragOverBookId] = useState<string | null>(null);

  // Available unique categories
  const availableCategories = useMemo(() => {
    const set = new Set<string>(PRESET_BOOK_CATEGORIES);
    books.forEach((b) => {
      const category = normalizeBookCategory(b.category);
      if (category) set.add(category);
    });
    return Array.from(set);
  }, [books]);

  // Filter books
  const filteredBooks = useMemo(() => {
    return books.filter((book) => {
      // Status filter
      if (statusFilter === 'pinned') {
        if (!book.pinned) return false;
      } else if (statusFilter === 'rated') {
        if (!book.rating || book.rating <= 0) return false;
      } else if (statusFilter !== 'all') {
        if (book.status !== statusFilter) return false;
      }

      // Category filter
      if (selectedCategory) {
        if (
          !normalizeBookCategory(book.category) ||
          normalizeBookCategory(book.category)?.toLowerCase() !== selectedCategory.toLowerCase()
        ) {
          return false;
        }
      }

      // Search match (title, author, category, description)
      const q = searchQuery.toLowerCase().trim();
      if (q) {
        const matchesTitle = book.title.toLowerCase().includes(q);
        const matchesAuthor = book.author.toLowerCase().includes(q);
        const matchesCategory =
          book.category && book.category.toLowerCase().includes(q);
        const matchesDesc =
          book.description && book.description.toLowerCase().includes(q);

        if (!matchesTitle && !matchesAuthor && !matchesCategory && !matchesDesc) {
          return false;
        }
      }

      return true;
    });
  }, [books, statusFilter, selectedCategory, searchQuery]);

  // Sort books (pinned always stay on top)
  const sortedBooks = useMemo(() => {
    const statusOrder: Record<BookStatus, number> = {
      reading: 0,
      paused: 1,
      'want-to-read': 2,
      finished: 3,
      abandoned: 4,
    };

    return [...filteredBooks].sort((a, b) => {
      const pinDiff = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
      if (pinDiff !== 0) return pinDiff;

      switch (sortBy) {
        case 'custom': {
          const orderA = typeof a.order === 'number' ? a.order : Number.MAX_SAFE_INTEGER;
          const orderB = typeof b.order === 'number' ? b.order : Number.MAX_SAFE_INTEGER;
          if (orderA !== orderB) return orderA - orderB;
          const orderDiff = statusOrder[a.status] - statusOrder[b.status];
          if (orderDiff !== 0) return orderDiff;
          return b.updatedAt - a.updatedAt;
        }
        case 'reading-first': {
          // Priority: reading > paused > want-to-read > finished > abandoned
          const orderDiff = statusOrder[a.status] - statusOrder[b.status];
          if (orderDiff !== 0) return orderDiff;
          return b.updatedAt - a.updatedAt;
        }
        case 'updated-desc': {
          return b.updatedAt - a.updatedAt;
        }
        case 'created-desc': {
          return b.createdAt - a.createdAt;
        }
        case 'title-asc': {
          return a.title.localeCompare(b.title);
        }
        case 'author-asc': {
          return a.author.localeCompare(b.author);
        }
        case 'progress-desc': {
          return b.progress - a.progress;
        }
        case 'rating-desc': {
          return (b.rating || 0) - (a.rating || 0);
        }
        default:
          return 0;
      }
    });
  }, [filteredBooks, sortBy]);

  const visibleOrderIds = useMemo(() => sortedBooks.map((b) => b.id), [sortedBooks]);

  const handleReorder = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    if (sortBy !== 'custom') setSortBy('custom');
    onReorderBooks(sourceId, targetId, visibleOrderIds);
  };

  const handleMoveBook = (bookId: string, direction: -1 | 1) => {
    const idx = visibleOrderIds.indexOf(bookId);
    if (idx === -1) return;
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= visibleOrderIds.length) return;
    handleReorder(bookId, visibleOrderIds[targetIdx]);
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedBookId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (draggedBookId && draggedBookId !== id && dragOverBookId !== id) {
      setDragOverBookId(id);
    }
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    const sourceId = draggedBookId || e.dataTransfer.getData('text/plain');
    setDraggedBookId(null);
    setDragOverBookId(null);
    if (sourceId && sourceId !== targetId) {
      handleReorder(sourceId, targetId);
    }
  };

  const handleDragEnd = () => {
    setDraggedBookId(null);
    setDragOverBookId(null);
  };

  const clearAllFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setSelectedCategory(null);
  };

  const hasActiveFilters =
    Boolean(searchQuery) || statusFilter !== 'all' || Boolean(selectedCategory);

  return (
    <div className="books-library studio-page max-w-7xl mx-auto space-y-5 animate-in fade-in duration-200 pb-20">
      {/* Hero Header */}
      <div className="studio-heading studio-surface road-page-surface bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-7 shadow-xs relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-indigo-100/50 via-purple-50/40 dark:from-indigo-950/20 dark:via-purple-950/20 to-transparent rounded-full pointer-events-none blur-2xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60 mb-2">
              <BookOpen className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Personal Reading Room</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Books & <span className="purple-gradient-text">Library</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Track your reading list, log progress, rate titles, and capture actionable ideas.
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            {onUploadPdfBook && (
              <label className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold glass-subcard text-slate-800 dark:text-slate-100 hover:bg-white/80 dark:hover:bg-white/10 active:scale-95 rounded-2xl transition-all cursor-pointer shrink-0">
                <Upload className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span>Upload PDF</span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) void onUploadPdfBook(f);
                  }}
                  className="hidden"
                />
              </label>
            )}
            <button
              onClick={onNewBook}
              className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold glass-btn-primary active:scale-95 rounded-2xl transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add Book</span>
            </button>
          </div>
        </div>
      </div>

      {/* Reading Statistics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
        {/* Total Books */}
        <div className="studio-surface road-page-surface bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-3 shadow-2xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-900/60 flex items-center justify-center text-lg shrink-0">
            📚
          </div>
          <div className="min-w-0">
            <div className="text-base font-bold text-slate-900 dark:text-white font-mono leading-tight">
              {stats.total}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
              Total Books
            </div>
          </div>
        </div>

        {/* Currently Reading */}
        <div className="studio-surface road-page-surface bg-white dark:bg-slate-900 border border-purple-200/90 dark:border-purple-900/60 rounded-2xl p-3 shadow-2xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/50 border border-purple-100 dark:border-purple-900/60 flex items-center justify-center text-lg shrink-0">
            📖
          </div>
          <div className="min-w-0">
            <div className="text-base font-bold text-purple-700 dark:text-purple-400 font-mono leading-tight">
              {stats.reading}
            </div>
            <div className="text-[11px] text-purple-900 dark:text-purple-300 font-medium truncate">
              Reading
            </div>
          </div>
        </div>

        {/* Finished */}
        <div className="studio-surface road-page-surface bg-white dark:bg-slate-900 border border-emerald-200/90 dark:border-emerald-900/60 rounded-2xl p-3 shadow-2xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-100 dark:border-emerald-900/60 flex items-center justify-center text-lg shrink-0">
            ✅
          </div>
          <div className="min-w-0">
            <div className="text-base font-bold text-emerald-700 dark:text-emerald-400 font-mono leading-tight">
              {stats.finished}
            </div>
            <div className="text-[11px] text-emerald-900 dark:text-emerald-300 font-medium truncate">
              Finished
            </div>
          </div>
        </div>

        {/* Want to Read */}
        <div className="studio-surface road-page-surface bg-white dark:bg-slate-900 border border-amber-200/90 dark:border-amber-900/60 rounded-2xl p-3 shadow-2xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-100 dark:border-amber-900/60 flex items-center justify-center text-lg shrink-0">
            📑
          </div>
          <div className="min-w-0">
            <div className="text-base font-bold text-amber-800 dark:text-amber-400 font-mono leading-tight">
              {stats.wantToRead}
            </div>
            <div className="text-[11px] text-amber-900 dark:text-amber-300 font-medium truncate">
              Want to Read
            </div>
          </div>
        </div>

        {/* Pages Read */}
        <div className="studio-surface road-page-surface bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-3 shadow-2xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-100 dark:border-sky-900/60 flex items-center justify-center text-lg shrink-0">
            📄
          </div>
          <div className="min-w-0">
            <div className="text-base font-bold text-slate-900 dark:text-white font-mono leading-tight">
              {stats.pagesRead.toLocaleString()}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
              Pages Read
            </div>
          </div>
        </div>

        {/* Reading Streak */}
        <div className="studio-surface road-page-surface bg-white dark:bg-slate-900 border border-rose-200/90 dark:border-rose-900/60 rounded-2xl p-3 shadow-2xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-100 dark:border-rose-900/60 flex items-center justify-center text-lg shrink-0">
            🔥
          </div>
          <div className="min-w-0">
            <div className="text-base font-bold text-rose-700 dark:text-rose-400 font-mono leading-tight">
              {stats.streakDays} <span className="text-[10px] font-normal">days</span>
            </div>
            <div className="text-[11px] text-rose-900 dark:text-rose-300 font-medium truncate">
              Streak
            </div>
          </div>
        </div>
      </div>

      {/* Filter & Action Toolbar */}
      <div className="library-toolbar studio-surface road-page-surface bg-white/80 dark:bg-slate-900/80 backdrop-blur-xs border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-2xs space-y-3.5">
        {/* Row 1: Search & Sort */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search books by title, author, category..."
              className="w-full pl-9.5 pr-8 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-purple-500 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all shadow-2xs focus:bg-white dark:focus:bg-slate-900"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Right Controls (Sort Selector) */}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <div className="road-page-surface flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 rounded-xl text-xs text-slate-700 dark:text-slate-300">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as BookSortOption)}
                className="bg-transparent text-xs text-slate-800 dark:text-slate-200 font-medium focus:outline-none cursor-pointer pr-1"
              >
                <option value="custom" className="dark:bg-slate-800">Custom Order (Pinned First)</option>
                <option value="reading-first" className="dark:bg-slate-800">Reading First</option>
                <option value="updated-desc" className="dark:bg-slate-800">Recently Updated</option>
                <option value="created-desc" className="dark:bg-slate-800">Recently Added</option>
                <option value="progress-desc" className="dark:bg-slate-800">Progress (High to Low)</option>
                <option value="rating-desc" className="dark:bg-slate-800">Rating (High to Low)</option>
                <option value="title-asc" className="dark:bg-slate-800">Title (A-Z)</option>
                <option value="author-asc" className="dark:bg-slate-800">Author (A-Z)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Row 2: Status Pills & Category Filters */}
        <div className="flex items-center justify-between gap-3 flex-wrap pt-1 border-t border-slate-100 dark:border-slate-800">
          {/* Status Filters */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1 mr-1">
              <Filter className="w-3 h-3 text-slate-400" />
              Status:
            </span>

            <button
              aria-pressed={statusFilter === 'all'}
              onClick={() => setStatusFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 shadow-2xs font-semibold'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700/80'
              }`}
            >
              All ({books.length})
            </button>

            {(Object.keys(BOOK_STATUSES) as BookStatus[]).map((sKey) => {
              const conf = BOOK_STATUSES[sKey];
              const count = books.filter((b) => b.status === sKey).length;
              const isActive = statusFilter === sKey;
              return (
                <button
                  key={sKey}
                  aria-pressed={isActive}
                  onClick={() => setStatusFilter(sKey)}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? `${conf.badgeBg} ${conf.badgeBorder} ${conf.badgeText} ring-1 ring-purple-400 font-bold shadow-2xs`
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700/80'
                  }`}
                >
                  <span>{conf.icon}</span>
                  <span>{conf.label}</span>
                  {count > 0 && (
                    <span className="opacity-70 text-[10px] font-mono">
                      ({count})
                    </span>
                  )}
                </button>
              );
            })}

            {/* Pinned Filter */}
            <button
              aria-pressed={statusFilter === 'pinned'}
              onClick={() => setStatusFilter('pinned')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                statusFilter === 'pinned'
                  ? 'bg-amber-500 text-white shadow-2xs font-semibold'
                  : 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 border border-amber-200 dark:border-amber-800/60'
              }`}
            >
              <Pin className="w-3 h-3 fill-current" />
              <span>Pinned ({books.filter((b) => b.pinned).length})</span>
            </button>

            {/* ⭐ Rated Filter */}
            <button
              aria-pressed={statusFilter === 'rated'}
              onClick={() => setStatusFilter('rated')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                statusFilter === 'rated'
                  ? 'bg-amber-500 text-white shadow-2xs font-semibold'
                  : 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 border border-amber-200 dark:border-amber-800/60'
              }`}
            >
              <Star className="w-3 h-3 fill-current" />
              <span>Rated ({books.filter((b) => b.rating && b.rating > 0).length})</span>
            </button>
          </div>

          {/* Category Dropdown Filter */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Category:
            </span>
            <select
              value={selectedCategory || ''}
              onChange={(e) => setSelectedCategory(e.target.value || null)}
              className="px-2.5 py-1 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:outline-none cursor-pointer"
            >
              <option value="" className="dark:bg-slate-800">All Categories</option>
              {availableCategories.map((c) => (
                <option key={c} value={c} className="dark:bg-slate-800">
                  #{c}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Grid or Empty States */}
      {books.length === 0 ? (
        /* Zero Books - Library Empty State */
        <div className="road-page-surface flex flex-col items-center justify-center py-16 px-4 bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-3xl text-center space-y-4 shadow-2xs">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-3xl shadow-xs">
            📚
          </div>
          <div className="max-w-md space-y-1">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">No books yet</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Start building your reading library. Track books you want to read,
              update your progress, and capture key takeaways & actionable ideas.
            </p>
          </div>
          <button
            onClick={onNewBook}
            className="flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 rounded-xl shadow-md shadow-purple-600/20 active:scale-95 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>+ Add Your First Book</span>
          </button>
        </div>
      ) : sortedBooks.length === 0 ? (
        /* Zero Filter/Search Results */
        <div className="road-page-surface flex flex-col items-center justify-center py-12 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl text-center space-y-3 shadow-2xs">
          <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">No books found</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              No books match your current search or filter criteria.
            </p>
          </div>
          {hasActiveFilters && (
            <button
              onClick={clearAllFilters}
              className="px-3.5 py-1.5 text-xs font-semibold text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/50 hover:bg-purple-100 dark:hover:bg-purple-900/50 border border-purple-200 dark:border-purple-800 rounded-xl transition-colors cursor-pointer"
            >
              Clear All Filters
            </button>
          )}
        </div>
      ) : (
        /* Responsive Book Cards Grid */
        <div className="library-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
          {sortedBooks.map((book, index) => (
            <BookCard
              key={book.id}
              book={book}
              onOpenDetail={onOpenBook}
              onEdit={onEditBook}
              onQuickProgress={onQuickProgress}
              onDelete={onDeleteBook}
              onTogglePin={onTogglePinBook}
              onMoveLeft={(id) => handleMoveBook(id, -1)}
              onMoveRight={(id) => handleMoveBook(id, 1)}
              canMoveLeft={index > 0}
              canMoveRight={index < sortedBooks.length - 1}
              isDragging={draggedBookId === book.id}
              isDragOver={dragOverBookId === book.id}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDragLeave={() => setDragOverBookId((prev) => (prev === book.id ? null : prev))}
              onDrop={handleDrop}
              onDragEnd={handleDragEnd}
              onAddNote={onAddNote}
              onAddIdea={onAddIdea}
            />
          ))}
        </div>
      )}
    </div>
  );
};
