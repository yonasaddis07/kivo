import React, { useState, useRef, useEffect } from 'react';
import { Book, BOOK_STATUSES, BOOK_COVER_GRADIENTS } from '../../types/book';
import {
  BookOpen,
  Edit3,
  Trash2,
  MoreVertical,
  Star,
  StickyNote,
  Lightbulb,
  ExternalLink,
} from 'lucide-react';

interface BookCardProps {
  book: Book;
  onOpenDetail: (book: Book) => void;
  onEdit: (book: Book) => void;
  onQuickProgress: (book: Book) => void;
  onDelete: (id: string) => void;
  onAddNote?: (book: Book) => void;
  onAddIdea?: (book: Book) => void;
}

export const BookCard: React.FC<BookCardProps> = ({
  book,
  onOpenDetail,
  onEdit,
  onQuickProgress,
  onDelete,
  onAddNote,
  onAddIdea,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const statusConfig = BOOK_STATUSES[book.status] || BOOK_STATUSES['want-to-read'];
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
      className="group relative bg-white border border-slate-200/90 hover:border-purple-300 rounded-2xl p-4 shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col justify-between cursor-pointer overflow-hidden"
      onClick={() => onOpenDetail(book)}
    >
      {/* Top Section: Cover & Metadata */}
      <div>
        <div className="flex gap-3.5 items-start">
          {/* Book Cover Thumbnail */}
          <div className="relative shrink-0 w-20 h-28 rounded-xl overflow-hidden shadow-xs border border-slate-200/80 bg-slate-100 flex items-center justify-center">
            {book.cover ? (
              <img
                src={book.cover}
                alt={book.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                onError={(e) => {
                  // Fallback to stylized cover if image fails to load
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            ) : null}

            {/* Stylized Book Cover Fallback */}
            <div
              className={`absolute inset-0 bg-gradient-to-br ${gradientConf.bg} p-2 flex flex-col justify-between text-white ${
                book.cover ? '-z-10' : ''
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
          <div className="flex-1 min-w-0 flex flex-col justify-between h-28">
            <div>
              {/* Status Badge & Actions Menu */}
              <div className="flex items-center justify-between gap-1 mb-1">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border ${statusConfig.badgeBg} ${statusConfig.badgeText} ${statusConfig.badgeBorder}`}
                >
                  <span>{statusConfig.icon}</span>
                  <span>{statusConfig.label}</span>
                </span>

                {/* More Options dropdown */}
                <div
                  className="relative"
                  ref={menuRef}
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => setIsMenuOpen((prev) => !prev)}
                    className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                    aria-label="More options"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>

                  {isMenuOpen && (
                    <div className="absolute right-0 mt-1 w-44 bg-white rounded-xl border border-slate-200 shadow-lg py-1 z-50 text-xs animate-in fade-in zoom-in-95 duration-100">
                      <button
                        onClick={() => {
                          setIsMenuOpen(false);
                          onOpenDetail(book);
                        }}
                        className="w-full px-3 py-1.5 text-left flex items-center gap-2 text-slate-700 hover:bg-purple-50 hover:text-purple-900 transition-colors cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                        <span>View Details</span>
                      </button>

                      <button
                        onClick={() => {
                          setIsMenuOpen(false);
                          onEdit(book);
                        }}
                        className="w-full px-3 py-1.5 text-left flex items-center gap-2 text-slate-700 hover:bg-purple-50 hover:text-purple-900 transition-colors cursor-pointer"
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
                          className="w-full px-3 py-1.5 text-left flex items-center gap-2 text-slate-700 hover:bg-purple-50 hover:text-purple-900 transition-colors cursor-pointer"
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
                          className="w-full px-3 py-1.5 text-left flex items-center gap-2 text-slate-700 hover:bg-purple-50 hover:text-purple-900 transition-colors cursor-pointer"
                        >
                          <Lightbulb className="w-3.5 h-3.5 text-slate-400" />
                          <span>Add Idea</span>
                        </button>
                      )}

                      <div className="my-1 border-t border-slate-100" />

                      <button
                        onClick={() => {
                          setIsMenuOpen(false);
                          onDelete(book.id);
                        }}
                        className="w-full px-3 py-1.5 text-left flex items-center gap-2 text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                        <span>Delete Book</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Title & Author */}
              <h3 className="text-sm font-bold text-slate-900 line-clamp-1 group-hover:text-purple-700 transition-colors">
                {book.title}
              </h3>
              <p className="text-xs text-slate-500 line-clamp-1 font-medium">
                {book.author}
              </p>
            </div>

            {/* Category & Rating Row */}
            <div className="flex items-center justify-between gap-1 text-[11px] pt-1">
              {book.category ? (
                <span className="text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded text-[10px] font-medium truncate max-w-[110px]">
                  #{book.category}
                </span>
              ) : (
                <span />
              )}

              {typeof book.rating === 'number' && book.rating > 0 && (
                <div className="flex items-center gap-0.5 text-amber-500 shrink-0">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                  <span className="text-[11px] font-bold text-slate-700">
                    {book.rating}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Notes & Ideas Count Badges */}
        {(hasNotes || hasIdeas) && (
          <div className="flex items-center gap-2 mt-3 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            {hasNotes && (
              <span className="inline-flex items-center gap-1 bg-amber-50/70 border border-amber-200/60 px-1.5 py-0.5 rounded-md text-amber-900 text-[10px]">
                <StickyNote className="w-3 h-3 text-amber-600" />
                <span>{book.notes.length} note{book.notes.length > 1 ? 's' : ''}</span>
              </span>
            )}
            {hasIdeas && (
              <span className="inline-flex items-center gap-1 bg-purple-50/70 border border-purple-200/60 px-1.5 py-0.5 rounded-md text-purple-900 text-[10px]">
                <Lightbulb className="w-3 h-3 text-purple-600" />
                <span>{book.ideas.length} idea{book.ideas.length > 1 ? 's' : ''}</span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Bottom Section: Progress Bar & Quick Action */}
      <div className="mt-3.5 pt-2.5 border-t border-slate-100">
        {/* Progress Numbers */}
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="font-semibold text-slate-700 font-mono text-[11px]">
            {book.totalPages
              ? `Page ${book.currentPage || 0} / ${book.totalPages}`
              : book.currentPage
              ? `Page ${book.currentPage}`
              : 'Not started'}
          </span>
          <span className="font-bold text-purple-700 font-mono text-[11px]">
            {book.progress}%
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mb-3">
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
          className="flex items-center justify-between gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => onEdit(book)}
            className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200/80 transition-colors cursor-pointer"
          >
            <Edit3 className="w-3 h-3 text-slate-400" />
            <span>Edit</span>
          </button>

          <button
            onClick={() => onQuickProgress(book)}
            className={`flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              book.status === 'reading'
                ? 'bg-purple-600 hover:bg-purple-700 text-white shadow-2xs'
                : 'bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200/70'
            }`}
          >
            <BookOpen className="w-3 h-3" />
            <span>{book.status === 'reading' ? 'Continue' : 'Progress'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
