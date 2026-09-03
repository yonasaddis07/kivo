import React, { useState, useEffect } from 'react';
import { Book } from '../../types/book';
import { X, BookOpen, Check, Plus, Minus, Flame, Sparkles } from 'lucide-react';

interface QuickProgressModalProps {
  isOpen: boolean;
  onClose: () => void;
  book: Book | null;
  onSaveProgress: (
    bookId: string,
    newPage: number,
    logSession: boolean,
    sessionNote?: string
  ) => void;
}

export const QuickProgressModal: React.FC<QuickProgressModalProps> = ({
  isOpen,
  onClose,
  book,
  onSaveProgress,
}) => {
  const [newPage, setNewPage] = useState<number>(0);
  const [logSession, setLogSession] = useState<boolean>(true);
  const [sessionNote, setSessionNote] = useState<string>('');

  useEffect(() => {
    if (book) {
      setNewPage(book.currentPage || 0);
      setLogSession(true);
      setSessionNote('');
    }
  }, [book, isOpen]);

  if (!isOpen || !book) return null;

  const previousPage = book.currentPage || 0;
  const totalPages = book.totalPages || 0;
  const maxLimit = totalPages > 0 ? totalPages : 99999;

  const clampedNewPage = Math.max(0, Math.min(newPage, maxLimit));
  const pagesRead = Math.max(0, clampedNewPage - previousPage);

  const calculatedProgress =
    totalPages > 0
      ? Math.min(100, Math.max(0, Math.round((clampedNewPage / totalPages) * 100)))
      : book.progress || 0;

  const handleStep = (delta: number) => {
    setNewPage((prev) => Math.max(0, Math.min(prev + delta, maxLimit)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProgress(book.id, clampedNewPage, logSession, sessionNote);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div
        className="relative w-full max-w-md bg-white border border-purple-200 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Accent Bar */}
        <div className="h-2 w-full bg-gradient-to-r from-purple-500 to-indigo-600" />

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center text-purple-700">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Update Reading Progress</h3>
              <p className="text-[11px] text-slate-500 truncate max-w-[240px]">
                {book.title}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Progress Overview Card */}
          <div className="p-3.5 bg-purple-50/60 border border-purple-100 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">
                {totalPages > 0
                  ? `Page ${clampedNewPage} of ${totalPages}`
                  : `Current Page: ${clampedNewPage}`}
              </span>
              <span className="font-bold text-purple-700 font-mono text-sm">
                {calculatedProgress}%
              </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-2 bg-purple-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-purple-600 to-indigo-600 rounded-full transition-all duration-300"
                style={{ width: `${calculatedProgress}%` }}
              />
            </div>

            {/* Delta Indicator */}
            {pagesRead > 0 && (
              <div className="flex items-center justify-between text-[11px] text-purple-900 pt-0.5 font-medium">
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-purple-600" />
                  <span>+{pagesRead} pages read in this session!</span>
                </span>
                <span className="text-slate-500 font-mono text-[10px]">
                  {previousPage} → {clampedNewPage}
                </span>
              </div>
            )}
          </div>

          {/* Stepper & Numeric Input */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
              New Page Number
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                className="w-10 h-10 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-700 font-bold transition-colors cursor-pointer"
                title="Minus 1 page"
              >
                <Minus className="w-4 h-4" />
              </button>

              <input
                type="number"
                min="0"
                max={maxLimit}
                autoFocus
                value={clampedNewPage}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setNewPage(isNaN(val) ? 0 : val);
                }}
                className="flex-1 h-10 text-center font-mono font-bold text-lg text-slate-900 bg-slate-50 border border-slate-300 focus:border-purple-500 focus:bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              />

              <button
                type="button"
                onClick={() => handleStep(1)}
                className="w-10 h-10 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-700 font-bold transition-colors cursor-pointer"
                title="Plus 1 page"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Increment Buttons */}
            <div className="flex items-center justify-center gap-1.5 pt-1">
              {[+5, +10, +25, +50].map((inc) => (
                <button
                  key={inc}
                  type="button"
                  onClick={() => handleStep(inc)}
                  className="px-2.5 py-1 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-purple-100 hover:text-purple-900 rounded-lg border border-slate-200/80 transition-colors cursor-pointer"
                >
                  +{inc}
                </button>
              ))}

              {totalPages > 0 && (
                <button
                  type="button"
                  onClick={() => setNewPage(totalPages)}
                  className="px-2.5 py-1 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 transition-colors cursor-pointer ml-1"
                >
                  Finish (p.{totalPages})
                </button>
              )}
            </div>
          </div>

          {/* Log Reading Session Checkbox & Note */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <label className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={logSession}
                onChange={(e) => setLogSession(e.target.checked)}
                className="w-4 h-4 rounded text-purple-600 focus:ring-0 cursor-pointer accent-purple-600"
              />
              <span className="text-xs text-slate-700 font-medium flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-amber-500" />
                Record reading session for streak
              </span>
            </label>

            {logSession && pagesRead > 0 && (
              <input
                type="text"
                value={sessionNote}
                onChange={(e) => setSessionNote(e.target.value)}
                placeholder="Optional session note (e.g. Chapter 4 insights)..."
                className="w-full px-3 py-1.5 bg-slate-50 text-slate-900 placeholder-slate-400 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-purple-500"
              />
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl border border-slate-200 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-md shadow-purple-600/20 active:scale-95 transition-all cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save Progress</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
