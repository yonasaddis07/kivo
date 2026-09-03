import React, { useState, useMemo } from 'react';
import {
  Book,
  BookStatus,
  BookSortOption,
  BookStatsSummary,
  BOOK_STATUSES,
  PRESET_BOOK_CATEGORIES,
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
} from 'lucide-react';

interface BooksPageProps {
  books: Book[];
  stats: BookStatsSummary;
  onNewBook: () => void;
  onOpenBook: (book: Book) => void;
  onEditBook: (book: Book) => void;
  onDeleteBook: (id: string) => void;
  onQuickProgress: (book: Book) => void;
  onAddNote?: (book: Book) => void;
  onAddIdea?: (book: Book) => void;
}

export const BooksPage: React.FC<BooksPageProps> = ({
  books,
  stats,
  onNewBook,
  onOpenBook,
  onEditBook,
  onDeleteBook,
  onQuickProgress,
  onAddNote,
  onAddIdea,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | BookStatus | 'rated'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<BookSortOption>('reading-first');

  // Available unique categories
  const availableCategories = useMemo(() => {
    const set = new Set<string>(PRESET_BOOK_CATEGORIES);
    books.forEach((b) => {
      if (b.category && b.category.trim()) set.add(b.category.trim());
    });
    return Array.from(set);
  }, [books]);

  // Filter books
  const filteredBooks = useMemo(() => {
    return books.filter((book) => {
      // Status filter
      if (statusFilter === 'rated') {
        if (!book.rating || book.rating <= 0) return false;
      } else if (statusFilter !== 'all') {
        if (book.status !== statusFilter) return false;
      }

      // Category filter
      if (selectedCategory) {
        if (
          !book.category ||
          book.category.toLowerCase() !== selectedCategory.toLowerCase()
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

  // Sort books
  const sortedBooks = useMemo(() => {
    return [...filteredBooks].sort((a, b) => {
      switch (sortBy) {
        case 'reading-first': {
          // Priority: reading > paused > want-to-read > finished > abandoned
          const statusOrder: Record<BookStatus, number> = {
            reading: 0,
            paused: 1,
            'want-to-read': 2,
            finished: 3,
            abandoned: 4,
          };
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

  const clearAllFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setSelectedCategory(null);
  };

  const hasActiveFilters =
    Boolean(searchQuery) || statusFilter !== 'all' || Boolean(selectedCategory);

  return (
    <div className="space-y-4 pb-12">
      {/* Top Statistics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3">
        {/* Total Books */}
        <div className="bg-white/80 border border-slate-200/90 rounded-xl p-3 shadow-2xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-lg">
            📚
          </div>
          <div>
            <div className="text-base font-bold text-slate-900 font-mono">
              {stats.total}
            </div>
            <div className="text-[11px] text-slate-500 font-medium">
              Total Books
            </div>
          </div>
        </div>

        {/* Currently Reading */}
        <div className="bg-white/80 border border-purple-200/90 rounded-xl p-3 shadow-2xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-purple-50 border border-purple-100 flex items-center justify-center text-lg">
            📖
          </div>
          <div>
            <div className="text-base font-bold text-purple-700 font-mono">
              {stats.reading}
            </div>
            <div className="text-[11px] text-purple-900 font-medium">
              Reading
            </div>
          </div>
        </div>

        {/* Finished */}
        <div className="bg-white/80 border border-emerald-200/90 rounded-xl p-3 shadow-2xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-lg">
            ✅
          </div>
          <div>
            <div className="text-base font-bold text-emerald-700 font-mono">
              {stats.finished}
            </div>
            <div className="text-[11px] text-emerald-900 font-medium">
              Finished
            </div>
          </div>
        </div>

        {/* Want to Read */}
        <div className="bg-white/80 border border-amber-200/90 rounded-xl p-3 shadow-2xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-amber-50 border border-amber-100 flex items-center justify-center text-lg">
            📑
          </div>
          <div>
            <div className="text-base font-bold text-amber-800 font-mono">
              {stats.wantToRead}
            </div>
            <div className="text-[11px] text-amber-900 font-medium">
              Want to Read
            </div>
          </div>
        </div>

        {/* Pages Read */}
        <div className="bg-white/80 border border-slate-200/90 rounded-xl p-3 shadow-2xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 font-mono font-bold text-xs">
            📄
          </div>
          <div>
            <div className="text-base font-bold text-slate-900 font-mono">
              {stats.pagesRead.toLocaleString()}
            </div>
            <div className="text-[11px] text-slate-500 font-medium">
              Pages Read
            </div>
          </div>
        </div>

        {/* Reading Streak */}
        <div className="bg-white/80 border border-orange-200/90 rounded-xl p-3 shadow-2xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-orange-50 border border-orange-100 flex items-center justify-center text-lg">
            🔥
          </div>
          <div>
            <div className="text-base font-bold text-orange-700 font-mono">
              {stats.streakDays} {stats.streakDays === 1 ? 'day' : 'days'}
            </div>
            <div className="text-[11px] text-orange-900 font-medium">
              Reading Streak
            </div>
          </div>
        </div>
      </div>

      {/* Filter & Action Toolbar */}
      <div className="bg-white/80 backdrop-blur-xs border border-slate-200/90 rounded-2xl p-4 shadow-2xs space-y-3.5">
        {/* Row 1: Search, Sort & + Add Book button */}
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
              className="w-full pl-9.5 pr-8 py-2 bg-slate-50 border border-slate-200 focus:border-purple-500 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all shadow-2xs focus:bg-white"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Right Controls (Sort Selector + Add Book) */}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            {/* Sort Selector */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-xl text-xs text-slate-700">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as BookSortOption)}
                className="bg-transparent text-xs text-slate-800 font-medium focus:outline-none cursor-pointer pr-1"
              >
                <option value="reading-first">Reading First (Default)</option>
                <option value="updated-desc">Recently Updated</option>
                <option value="created-desc">Recently Added</option>
                <option value="progress-desc">Progress (High to Low)</option>
                <option value="rating-desc">Rating (High to Low)</option>
                <option value="title-asc">Title (A-Z)</option>
                <option value="author-asc">Author (A-Z)</option>
              </select>
            </div>

            {/* + Add Book Primary Action */}
            <button
              onClick={onNewBook}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 active:scale-95 rounded-xl shadow-xs hover:shadow transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Add Book</span>
            </button>
          </div>
        </div>

        {/* Row 2: Status Pills & Category Filters */}
        <div className="flex items-center justify-between gap-3 flex-wrap pt-1 border-t border-slate-100">
          {/* Status Filters */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1 mr-1">
              <Filter className="w-3 h-3 text-slate-400" />
              Status:
            </span>

            <button
              onClick={() => setStatusFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-slate-800 text-white shadow-2xs font-semibold'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200/80'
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
                  onClick={() => setStatusFilter(sKey)}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? `${conf.badgeBg} ${conf.badgeBorder} ${conf.badgeText} ring-1 ring-purple-400 font-bold shadow-2xs`
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/80'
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

            {/* ⭐ Rated Filter */}
            <button
              onClick={() => setStatusFilter('rated')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                statusFilter === 'rated'
                  ? 'bg-amber-500 text-white shadow-2xs font-semibold'
                  : 'bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200'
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
              className="px-2.5 py-1 bg-slate-50 text-slate-800 border border-slate-200 rounded-lg text-xs font-medium focus:outline-none cursor-pointer"
            >
              <option value="">All Categories</option>
              {availableCategories.map((c) => (
                <option key={c} value={c}>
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
        <div className="flex flex-col items-center justify-center py-16 px-4 bg-white border border-dashed border-slate-300 rounded-2xl text-center space-y-4 shadow-2xs">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-3xl shadow-xs">
            📚
          </div>
          <div className="max-w-md space-y-1">
            <h3 className="text-lg font-bold text-slate-900">No books yet</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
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
        <div className="flex flex-col items-center justify-center py-12 px-4 bg-white border border-slate-200 rounded-2xl text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">No books found</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              No books match your current search or filter criteria.
            </p>
          </div>
          {hasActiveFilters && (
            <button
              onClick={clearAllFilters}
              className="px-3.5 py-1.5 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-xl transition-colors cursor-pointer"
            >
              Clear All Filters
            </button>
          )}
        </div>
      ) : (
        /* Responsive Book Cards Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {sortedBooks.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              onOpenDetail={onOpenBook}
              onEdit={onEditBook}
              onQuickProgress={onQuickProgress}
              onDelete={onDeleteBook}
              onAddNote={onAddNote}
              onAddIdea={onAddIdea}
            />
          ))}
        </div>
      )}
    </div>
  );
};
