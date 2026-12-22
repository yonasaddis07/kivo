import React, { useState, useEffect } from 'react';
import {
  Book,
  BookStatus,
  BookCategory,
  BOOK_STATUSES,
  PRESET_BOOK_CATEGORIES,
  BOOK_COVER_GRADIENTS,
  normalizeBookCategory,
} from '../../types/book';
import {
  X,
  Trash2,
  BookOpen,
  User,
  Image as ImageIcon,
  Star,
  Layers,
  FileText,
  AlertCircle,
  Hash,
} from 'lucide-react';

interface BookModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (bookData: {
    id?: string;
    title: string;
    author: string;
    cover?: string;
    coverColor?: string;
    description?: string;
    category?: BookCategory;
    status?: BookStatus;
    totalPages?: number;
    currentPage?: number;
    rating?: number;
  }) => void;
  onDelete?: (id: string) => void;
  initialBook?: Book | null;
  defaultStatus?: BookStatus;
}

export const BookModal: React.FC<BookModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onDelete,
  initialBook,
  defaultStatus = 'want-to-read',
}) => {
  const isEditing = Boolean(initialBook);

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [cover, setCover] = useState('');
  const [coverColor, setCoverColor] = useState('indigo');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('Self Development');
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [customCategoryInput, setCustomCategoryInput] = useState('');
  const [status, setStatus] = useState<BookStatus>(defaultStatus);
  const [totalPages, setTotalPages] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<string>('');
  const [rating, setRating] = useState<number>(0);

  const [titleError, setTitleError] = useState(false);
  const [authorError, setAuthorError] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setConfirmDelete(false);
    if (initialBook) {
      setTitle(initialBook.title);
      setAuthor(initialBook.author);
      setCover(initialBook.cover || '');
      setCoverColor(initialBook.coverColor || 'indigo');
      setDescription(initialBook.description || '');

      const isPreset = PRESET_BOOK_CATEGORIES.includes(
        initialBook.category as (typeof PRESET_BOOK_CATEGORIES)[number]
      );
      if (isPreset) {
        setCategory(initialBook.category || 'Self Development');
        setIsCustomCategory(false);
        setCustomCategoryInput('');
      } else if (initialBook.category) {
        setCategory(initialBook.category);
        setIsCustomCategory(true);
        setCustomCategoryInput(initialBook.category);
      } else {
        setCategory('Self Development');
        setIsCustomCategory(false);
        setCustomCategoryInput('');
      }

      setStatus(initialBook.status);
      setTotalPages(initialBook.totalPages ? String(initialBook.totalPages) : '');
      setCurrentPage(
        typeof initialBook.currentPage === 'number'
          ? String(initialBook.currentPage)
          : ''
      );
      setRating(initialBook.rating || 0);
    } else {
      setTitle('');
      setAuthor('');
      setCover('');
      setCoverColor('indigo');
      setDescription('');
      setCategory('Self Development');
      setIsCustomCategory(false);
      setCustomCategoryInput('');
      setStatus(defaultStatus);
      setTotalPages('');
      setCurrentPage('0');
      setRating(0);
    }
    setTitleError(false);
    setAuthorError(false);
    setPageError(null);
  }, [initialBook, defaultStatus, isOpen]);

  if (!isOpen) return null;

  // Calculated Progress Preview
  const numCurrent = parseInt(currentPage, 10) || 0;
  const numTotal = parseInt(totalPages, 10) || 0;
  const calculatedProgress =
    numTotal > 0
      ? Math.min(100, Math.max(0, Math.round((numCurrent / numTotal) * 100)))
      : 0;

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    let hasError = false;
    if (!title.trim()) {
      setTitleError(true);
      hasError = true;
    }
    if (!author.trim()) {
      setAuthorError(true);
      hasError = true;
    }

    if (numTotal < 0 || numCurrent < 0) {
      setPageError('Page numbers cannot be negative.');
      hasError = true;
    } else if (numTotal > 0 && numCurrent > numTotal) {
      setPageError('Current page cannot exceed total pages.');
      hasError = true;
    }

    if (hasError) return;

    const finalCategory = normalizeBookCategory(isCustomCategory
      ? customCategoryInput.trim() || 'Other'
      : category || 'Other') || 'Other';

    onSave({
      id: initialBook?.id,
      title: title.trim(),
      author: author.trim(),
      cover: cover.trim() || undefined,
      coverColor,
      description: description.trim() || undefined,
      category: finalCategory,
      status,
      totalPages: numTotal > 0 ? numTotal : undefined,
      currentPage: numCurrent >= 0 ? numCurrent : undefined,
      rating: rating > 0 ? rating : undefined,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto">
      <div
        className="relative w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden my-6 animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-purple-600" />
            {isEditing ? 'Edit Book Details' : 'Add New Book to Library'}
          </h2>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto pr-3">
          {/* Title & Author (Required) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                Book Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                autoFocus
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (titleError && e.target.value.trim()) setTitleError(false);
                }}
                placeholder="e.g. Atomic Habits"
                className={`w-full px-3 py-2 bg-slate-50 text-slate-900 placeholder-slate-400 border rounded-xl text-xs focus:outline-none transition-all ${
                  titleError
                    ? 'border-rose-500 ring-2 ring-rose-500/20'
                    : 'border-slate-300 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:bg-white'
                }`}
              />
              {titleError && (
                <p className="flex items-center gap-1 text-[11px] text-rose-600 mt-1 font-medium">
                  <AlertCircle className="w-3 h-3" /> Title is required
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-slate-400" />
                Author <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => {
                  setAuthor(e.target.value);
                  if (authorError && e.target.value.trim()) setAuthorError(false);
                }}
                placeholder="e.g. James Clear"
                className={`w-full px-3 py-2 bg-slate-50 text-slate-900 placeholder-slate-400 border rounded-xl text-xs focus:outline-none transition-all ${
                  authorError
                    ? 'border-rose-500 ring-2 ring-rose-500/20'
                    : 'border-slate-300 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:bg-white'
                }`}
              />
              {authorError && (
                <p className="flex items-center gap-1 text-[11px] text-rose-600 mt-1 font-medium">
                  <AlertCircle className="w-3 h-3" /> Author is required
                </p>
              )}
            </div>
          </div>

          {/* Status Selection */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-slate-400" /> Reading Status
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(Object.keys(BOOK_STATUSES) as BookStatus[]).map((sKey) => {
                const conf = BOOK_STATUSES[sKey];
                const isSelected = status === sKey;
                return (
                  <button
                    key={sKey}
                    type="button"
                    onClick={() => setStatus(sKey)}
                    className={`flex items-center gap-1.5 p-2 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                      isSelected
                        ? `${conf.badgeBg} ${conf.badgeBorder} ${conf.badgeText} font-bold shadow-2xs ring-2 ring-purple-400`
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>{conf.icon}</span>
                    <span className="truncate">{conf.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Page Tracking & Progress Calculation */}
          <div className="p-3.5 bg-slate-50/90 border border-slate-200 rounded-xl space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 uppercase tracking-wider text-[11px]">
                Reading Progress
              </span>
              <span className="font-bold text-purple-700 font-mono text-xs">
                {calculatedProgress}%
              </span>
            </div>

            {/* Progress Visual Bar */}
            <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full transition-all duration-300"
                style={{ width: `${calculatedProgress}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Current Page
                </label>
                <input
                  type="number"
                  min="0"
                  value={currentPage}
                  onChange={(e) => {
                    setCurrentPage(e.target.value);
                    setPageError(null);
                  }}
                  placeholder="0"
                  className="w-full px-3 py-1.5 bg-white text-slate-900 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Total Pages
                </label>
                <input
                  type="number"
                  min="1"
                  value={totalPages}
                  onChange={(e) => {
                    setTotalPages(e.target.value);
                    setPageError(null);
                  }}
                  placeholder="e.g. 320"
                  className="w-full px-3 py-1.5 bg-white text-slate-900 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            {pageError && (
              <p className="flex items-center gap-1 text-[11px] text-rose-600 font-medium pt-1">
                <AlertCircle className="w-3.5 h-3.5" /> {pageError}
              </p>
            )}
          </div>

          {/* Category Selection */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1">
              <Hash className="w-3.5 h-3.5 text-slate-400" /> Category
            </label>
            <div className="flex items-center gap-1.5 flex-wrap mb-2">
              {PRESET_BOOK_CATEGORIES.map((preset) => {
                const isSelected = !isCustomCategory && category === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setIsCustomCategory(false);
                      setCategory(preset);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-purple-600 text-white font-semibold shadow-2xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200/80'
                    }`}
                  >
                    #{preset}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setIsCustomCategory(true)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  isCustomCategory
                    ? 'bg-purple-600 text-white font-semibold shadow-2xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200/80'
                }`}
              >
                + Custom
              </button>
            </div>

            {isCustomCategory && (
              <input
                type="text"
                value={customCategoryInput}
                onChange={(e) => setCustomCategoryInput(e.target.value)}
                placeholder="Enter custom category name..."
                className="w-full px-3 py-1.5 bg-slate-50 text-slate-900 placeholder-slate-400 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-purple-500 mt-1"
              />
            )}
          </div>

          {/* Cover Image & Theme Color */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1">
              <ImageIcon className="w-3.5 h-3.5 text-slate-400" /> Book Cover (URL or Style)
            </label>
            <input
              type="url"
              value={cover}
              onChange={(e) => setCover(e.target.value)}
              placeholder="Cover image URL (optional, e.g. https://...)"
              className="w-full px-3 py-1.5 bg-slate-50 text-slate-900 placeholder-slate-400 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-purple-500"
            />

            {!cover && (
              <div className="flex items-center gap-2 pt-1">
                <span className="text-[11px] text-slate-500 font-medium">Cover Style:</span>
                <div className="flex items-center gap-1.5">
                  {BOOK_COVER_GRADIENTS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setCoverColor(g.id)}
                      title={g.name}
                      className={`w-5 h-5 rounded-full bg-gradient-to-br ${g.bg} border-2 cursor-pointer transition-transform ${
                        coverColor === g.id
                          ? 'border-purple-600 scale-110 shadow-xs'
                          : 'border-white opacity-70 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Star Rating (1 - 5) */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1 flex items-center gap-1">
              <Star className="w-3.5 h-3.5 text-slate-400" /> Rating (Optional)
            </label>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(rating === star ? 0 : star)}
                    className="p-1 text-slate-300 hover:text-amber-400 transition-colors cursor-pointer"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= rating
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
              {rating > 0 && (
                <button
                  type="button"
                  onClick={() => setRating(0)}
                  className="text-[11px] text-slate-400 hover:text-slate-600 underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-slate-400" /> Summary & Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this book about? Key topics, takeaways, or recommendations..."
              className="w-full px-3 py-2 bg-slate-50 text-slate-900 placeholder-slate-400 border border-slate-300 focus:border-purple-500 rounded-xl text-xs focus:outline-none transition-all resize-y min-h-[70px]"
            />
          </div>

          {/* Footer Controls */}
          <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200">
            {isEditing && onDelete && initialBook ? (
              confirmDelete ? (
                <div className="flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 rounded-xl px-2.5 py-1.5 animate-in fade-in duration-100">
                  <span className="text-xs font-bold text-rose-700 dark:text-rose-300">Delete?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(initialBook.id);
                      setConfirmDelete(false);
                    }}
                    className="px-2.5 py-1 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-lg cursor-pointer transition-colors"
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="px-3.5 py-2 text-xs font-bold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-300 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Trash2 className="w-4 h-4" /> Delete Book
                </button>
              )
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl border border-slate-200 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 rounded-xl shadow-sm hover:shadow-md active:scale-95 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <span>{isEditing ? 'Save Changes' : 'Add Book'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
