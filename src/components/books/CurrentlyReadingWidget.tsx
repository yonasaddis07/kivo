import React from 'react';
import { Book, BOOK_COVER_GRADIENTS } from '../../types/book';
import { BookOpen, ArrowRight, Plus } from 'lucide-react';

interface CurrentlyReadingWidgetProps {
  books: Book[];
  onViewAllBooks: () => void;
  onNewBook: () => void;
  onOpenBook: (book: Book) => void;
  onQuickProgress: (book: Book) => void;
}

export const CurrentlyReadingWidget: React.FC<CurrentlyReadingWidgetProps> = ({
  books,
  onViewAllBooks,
  onNewBook,
  onOpenBook,
  onQuickProgress,
}) => {
  const readingBooks = books.filter((b) => b.status === 'reading');

  if (readingBooks.length === 0) {
    return null;
  }

  // Display up to 3 currently reading books
  const activeBooks = readingBooks.slice(0, 3);

  return (
    <div className="bg-white/90 border border-slate-200/80 rounded-xl p-3 shadow-2xs">
      <div className="flex items-center justify-between gap-2 mb-2.5 pb-1.5 border-b border-slate-100">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
          <span>📖</span>
          <span>Currently Reading</span>
          <span className="px-1.5 py-0.2 text-[10px] font-mono bg-purple-50 text-purple-700 border border-purple-200 rounded-full">
            {readingBooks.length}
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <button
            onClick={onNewBook}
            className="flex items-center gap-1 font-medium text-slate-600 hover:text-purple-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Add Book</span>
          </button>

          <button
            onClick={onViewAllBooks}
            className="flex items-center gap-1 font-semibold text-purple-700 hover:text-purple-900 cursor-pointer group"
          >
            <span>View Books</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </div>

      {/* Grid of Currently Reading Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
        {activeBooks.map((book) => {
          const gradientConf =
            BOOK_COVER_GRADIENTS.find((g) => g.id === book.coverColor) ||
            BOOK_COVER_GRADIENTS[0];

          return (
            <div
              key={book.id}
              onClick={() => onOpenBook(book)}
              className="p-2.5 rounded-xl border border-purple-100 bg-purple-50/40 hover:bg-purple-50/80 hover:border-purple-200 transition-all cursor-pointer flex items-center justify-between gap-3 group"
            >
              {/* Mini Book Spine / Cover */}
              <div className="relative shrink-0 w-10 h-14 rounded-lg overflow-hidden shadow-2xs border border-purple-200 flex items-center justify-center">
                {book.cover ? (
                  <img
                    src={book.cover}
                    alt={book.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                ) : null}
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${gradientConf.bg} p-1 flex flex-col justify-between text-white ${
                    book.cover ? '-z-10' : ''
                  }`}
                >
                  <span className="text-[8px] font-mono leading-none">📚</span>
                  <span className="text-[7px] font-bold truncate leading-tight">
                    {book.title}
                  </span>
                </div>
              </div>

              {/* Info & Progress */}
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <h4 className="text-xs font-bold text-slate-900 truncate group-hover:text-purple-700 transition-colors">
                    {book.title}
                  </h4>
                  <span className="text-[11px] font-bold text-purple-700 font-mono">
                    {book.progress}%
                  </span>
                </div>

                <p className="text-[11px] text-slate-500 truncate">
                  {book.author}
                </p>

                {/* Progress Bar */}
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full"
                    style={{ width: `${book.progress}%` }}
                  />
                </div>
              </div>

              {/* Continue Reading Action Button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickProgress(book);
                }}
                title="Continue reading & log page"
                className="shrink-0 p-1.5 rounded-lg bg-white hover:bg-purple-600 text-purple-700 hover:text-white border border-purple-200 shadow-2xs transition-colors cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
