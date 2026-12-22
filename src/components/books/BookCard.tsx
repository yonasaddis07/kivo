import React, { useState, useRef, useEffect } from 'react';
import { Book, BOOK_STATUSES, BOOK_COVER_GRADIENTS, normalizeBookCategory } from '../../types/book';
import {
  BookOpen,
  Edit3,
  Trash2,
  MoreVertical,
  Star,
  StickyNote,
  Lightbulb,
  ExternalLink,
  Pin,
  ChevronLeft,
  ChevronRight,
  GripVertical,
} from 'lucide-react';

interface BookCardProps {
  book: Book;
  onOpenDetail: (book: Book) => void;
  onEdit: (book: Book) => void;
  onQuickProgress: (book: Book) => void;
  onDelete: (id: string) => void;
  onTogglePin?: (id: string) => void;
  onMoveLeft?: (id: string) => void;
  onMoveRight?: (id: string) => void;
  canMoveLeft?: boolean;
  canMoveRight?: boolean;
  isDragging?: boolean;
  isDragOver?: boolean;
  onDragStart?: (e: React.DragEvent, id: string) => void;
  onDragOver?: (e: React.DragEvent, id: string) => void;
  onDragLeave?: () => void;
  onDrop?: (e: React.DragEvent, id: string) => void;
  onDragEnd?: () => void;
  onAddNote?: (book: Book) => void;
  onAddIdea?: (book: Book) => void;
}

export const BookCard: React.FC<BookCardProps> = ({
  book,
  onOpenDetail,
  onEdit,
  onQuickProgress,
  onDelete,
  onTogglePin,
  onMoveLeft,
  onMoveRight,
  canMoveLeft = false,
  canMoveRight = false,
  isDragging = false,
  isDragOver = false,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragEnd,
  onAddNote,
  onAddIdea,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const statusConfig = BOOK_STATUSES[book.status] || BOOK_STATUSES['want-to-read'];
  const categoryLabel = normalizeBookCategory(book.category);
  const gradientConf =
    BOOK_COVER_GRADIENTS.find((g) => g.id === book.coverColor) ||
    BOOK_COVER_GRADIENTS[0];

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMenuOpen]);

  const hasNotes = book.notes && book.notes.length > 0;
  const hasIdeas = book.ideas && book.ideas.length > 0;

  return (
    <div
      draggable={Boolean(onDragStart)}
      onDragStart={onDragStart ? (e) => onDragStart(e, book.id) : undefined}
      onDragOver={onDragOver ? (e) => onDragOver(e, book.id) : undefined}
      onDragLeave={onDragLeave}
      onDrop={onDrop ? (e) => onDrop(e, book.id) : undefined}
      onDragEnd={onDragEnd}
      className={`library-book road-page-surface group relative bg-white dark:bg-slate-900 border rounded-2xl p-4 shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col justify-between cursor-pointer overflow-hidden ${
        isDragOver
          ? 'border-purple-500 ring-2 ring-purple-500/40 scale-[1.01]'
          : book.pinned
          ? 'border-amber-300/90 dark:border-amber-500/50 hover:border-amber-400 dark:hover:border-amber-400/70'
          : 'border-slate-200/90 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-500/60'
      } ${isDragging ? 'opacity-50 scale-[0.98]' : ''}`}
      onClick={() => onOpenDetail(book)}
    >
      {/* Top Section: Cover & Metadata */}
      <div>
        <div className="library-book-top flex gap-3.5 items-start">
          {/* Book Cover Thumbnail */}
          <div className="library-cover relative shrink-0 w-20 h-28 rounded-xl overflow-hidden shadow-xs border border-slate-200/80 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
            {book.cover ? (
              <img
                src={book.cover}
                alt={book.title}
                loading="lazy"
                decoding="async"
                className="relative z-10 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                onError={(e) => {
                  // Fallback to stylized cover if image fails to load
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            ) : null}

            {/* Stylized Book Cover Fallback */}
            <div
              className={`absolute inset-0 bg-gradient-to-br ${gradientConf.bg} p-2 flex flex-col justify-between text-white ${
                book.cover ? 'z-0' : ''
              }`}
            >
              <div className="flex justify-between items-center opacity-80">
                <span className="text-[10px] font-mono tracking-tighter">📚</span>
                <span className="text-[9px] font-semibold uppercase truncate max-w-[45px]">
                  {book.category || 'BOOK'}
                </span>
              </div>
              <div className="my-auto text-center">
                <p className="text-[11px] font-bold leading-tight line-clamp-2 drop-shadow-xs">
                  {book.title}
                </p>
                <p className="text-[9px] text-white/80 line-clamp-1 mt-0.5">
                  {book.author}
                </p>
              </div>
              <div className="w-full h-1 bg-white/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-white/80 rounded-full"
                  style={{ width: `${book.progress}%` }}
                />
              </div>
            </div>
          </div>

          {/* Book Details */}
          <div className="library-book-details flex-1 min-w-0 flex flex-col justify-between h-28">
            <div>
              {/* Status Badge & Actions Menu */}
              <div className="flex items-center justify-between gap-1 mb-1">
                <span
          className={`ui-chip ${statusConfig.badgeBg} ${statusConfig.badgeText} ${statusConfig.badgeBorder}`}
                >
                  <span>{statusConfig.icon}</span>
                  <span>{statusConfig.label}</span>
                </span>

                {/* Pin & More Options */}
                <div
                  className="flex items-center gap-0.5 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  {onTogglePin && (
                    <button
                      type="button"
                      onClick={() => onTogglePin(book.id)}
                      title={book.pinned ? 'Unpin book' : 'Pin book to top'}
                      aria-label={book.pinned ? 'Unpin book' : 'Pin book'}
                      aria-pressed={Boolean(book.pinned)}
                      className={`p-1 rounded-lg transition-colors cursor-pointer ${
                        book.pinned
                          ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/50'
                          : 'text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Pin className={`w-3.5 h-3.5 ${book.pinned ? 'fill-current' : ''}`} />
                    </button>
                  )}

                  {/* More Options dropdown */}
                  <div className="relative" ref={menuRef}>
                    <button
                      type="button"
                      onClick={() => setIsMenuOpen((prev) => !prev)}
                      className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                      aria-label="More options"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {isMenuOpen && (
                      <div className="absolute right-0 mt-1 w-44 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg py-1 z-50 text-xs animate-in fade-in zoom-in-95 duration-100">
                        {onTogglePin && (
                          <button
                            onClick={() => {
                              setIsMenuOpen(false);
                              onTogglePin(book.id);
                            }}
                            className="w-full px-3 py-1.5 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-amber-950/40 hover:text-amber-900 dark:hover:text-amber-300 transition-colors cursor-pointer"
                          >
                            <Pin className={`w-3.5 h-3.5 ${book.pinned ? 'text-amber-500 fill-current' : 'text-slate-400'}`} />
                            <span>{book.pinned ? 'Unpin Book' : 'Pin Book'}</span>
                          </button>
                        )}

                        <button
                          onClick={() => {
                            setIsMenuOpen(false);
                            onOpenDetail(book);
                          }}
                          className="w-full px-3 py-1.5 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-purple-50 dark:hover:bg-purple-950/40 hover:text-purple-900 dark:hover:text-purple-300 transition-colors cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                          <span>View Details</span>
                        </button>

                      <button
                        onClick={() => {
                          setIsMenuOpen(false);
                          onEdit(book);
                        }}
                        className="w-full px-3 py-1.5 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-purple-50 dark:hover:bg-purple-950/40 hover:text-purple-900 dark:hover:text-purple-300 transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-slate-400" />
                        <span>Edit Book</span>
                      </button>

                      {onAddNote && (
                        <button
                          onClick={() => {
                            setIsMenuOpen(false);
                            onAddNote(book);
                          }}
                          className="w-full px-3 py-1.5 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-purple-50 dark:hover:bg-purple-950/40 hover:text-purple-900 dark:hover:text-purple-300 transition-colors cursor-pointer"
                        >
                          <StickyNote className="w-3.5 h-3.5 text-slate-400" />
                          <span>Add Note</span>
                        </button>
                      )}

                      {onAddIdea && (
                        <button
                          onClick={() => {
                            setIsMenuOpen(false);
                            onAddIdea(book);
                          }}
                          className="w-full px-3 py-1.5 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-purple-50 dark:hover:bg-purple-950/40 hover:text-purple-900 dark:hover:text-purple-300 transition-colors cursor-pointer"
                        >
                          <Lightbulb className="w-3.5 h-3.5 text-slate-400" />
                          <span>Add Idea</span>
                        </button>
                      )}

                      <div className="my-1 border-t border-slate-100 dark:border-slate-700" />

                      {confirmDelete ? (
                        <div
                          className="px-2.5 py-1.5 flex items-center justify-between gap-1 bg-rose-50 dark:bg-rose-950/50"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300">Delete?</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDelete(false);
                                setIsMenuOpen(false);
                                onDelete(book.id);
                              }}
                              className="px-2 py-0.5 text-[11px] font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-lg cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelete(false)}
                              className="px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmDelete(true)}
                          className="w-full px-3 py-1.5 text-left flex items-center gap-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                          <span>Delete Book</span>
                        </button>
                      )}
                    </div>
                  )}
                  </div>
                </div>
              </div>

              {/* Title & Author */}
              <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1 group-hover:text-purple-700 dark:group-hover:text-purple-400 transition-colors">
                <button type="button" onClick={e => { e.stopPropagation(); onOpenDetail(book); }} className="text-left">{book.title}</button>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 font-medium">
                {book.author}
              </p>
            </div>

            {/* Category & Rating Row */}
            <div className="flex items-center justify-between gap-1 text-[11px] pt-1">
              {categoryLabel ? (
                <span className="ui-chip bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700" title={categoryLabel}>
                  #{categoryLabel}
                </span>
              ) : (
                <span />
              )}

              {typeof book.rating === 'number' && book.rating > 0 && (
                <div className="flex items-center gap-0.5 text-amber-500 shrink-0">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    {book.rating}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Notes & Ideas Count Badges */}
        {(hasNotes || hasIdeas) && (
          <div className="flex items-center gap-2 mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
            {hasNotes && (
              <span className="inline-flex items-center gap-1 bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-800/60 px-1.5 py-0.5 rounded-md text-amber-900 dark:text-amber-300 text-[10px]">
                <StickyNote className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                <span>{book.notes.length} note{book.notes.length > 1 ? 's' : ''}</span>
              </span>
            )}
            {hasIdeas && (
              <span className="inline-flex items-center gap-1 bg-purple-50/70 dark:bg-purple-950/40 border border-purple-200/60 dark:border-purple-800/60 px-1.5 py-0.5 rounded-md text-purple-900 dark:text-purple-300 text-[10px]">
                <Lightbulb className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                <span>{book.ideas.length} idea{book.ideas.length > 1 ? 's' : ''}</span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Bottom Section: Progress Bar & Quick Action */}
      <div className="library-book-bottom mt-3.5 pt-2.5 border-t border-slate-100 dark:border-slate-800">
        {/* Progress Numbers */}
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="font-semibold text-slate-700 dark:text-slate-300 font-mono text-[11px]">
            {book.totalPages
              ? `Page ${book.currentPage || 0} / ${book.totalPages}`
              : book.currentPage
              ? `Page ${book.currentPage}`
              : 'Not started'}
          </span>
          <span className="font-bold text-purple-700 dark:text-purple-400 font-mono text-[11px]">
            {book.progress}%
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-3">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              book.status === 'finished'
                ? 'bg-emerald-500'
                : 'bg-gradient-to-r from-purple-500 to-indigo-600'
            }`}
            style={{ width: `${book.progress}%` }}
          />
        </div>

        {/* Action Buttons Row */}
        <div
          className="library-book-actions flex items-center justify-between gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          {(onMoveLeft || onMoveRight) && (
            <div className="flex items-center rounded-lg border border-slate-200/80 dark:border-slate-700 overflow-hidden shrink-0" title="Drag card or click arrows to reorder">
              <span className="px-1 text-slate-300 dark:text-slate-600 cursor-grab active:cursor-grabbing hidden sm:inline-flex items-center">
                <GripVertical className="w-3 h-3" />
              </span>
              <button
                type="button"
                disabled={!canMoveLeft}
                onClick={() => onMoveLeft?.(book.id)}
                title="Move earlier"
                aria-label="Move book earlier"
                className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={!canMoveRight}
                onClick={() => onMoveRight?.(book.id)}
                title="Move later"
                aria-label="Move book later"
                className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer border-l border-slate-200/80 dark:border-slate-700"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            onClick={() => onEdit(book)}
            className="flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 transition-colors cursor-pointer shrink-0"
          >
            <Edit3 className="w-3 h-3 text-slate-400" />
            <span>Edit</span>
          </button>

          <button
            onClick={() => onQuickProgress(book)}
            className={`flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              book.status === 'reading'
                ? 'bg-purple-600 hover:bg-purple-700 text-white shadow-2xs'
                : 'bg-purple-50 dark:bg-purple-950/40 hover:bg-purple-100 dark:hover:bg-purple-900/40 text-purple-700 dark:text-purple-300 border border-purple-200/70 dark:border-purple-800/60'
            }`}
          >
            <BookOpen className="w-3 h-3" />
            <span>
              {book.status === 'want-to-read'
                ? 'Start Reading'
                : book.status === 'reading'
                ? 'Update Progress'
                : 'View Progress'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
