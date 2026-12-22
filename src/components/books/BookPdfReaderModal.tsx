import React, { useEffect, useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Check,
  FileText,
  Upload,
  Trash2,
} from 'lucide-react';
import type { Book } from '../../types/book';

interface BookPdfReaderModalProps {
  isOpen: boolean;
  book: Book | null;
  onClose: () => void;
  onUpdatePage: (bookId: string, newPage: number) => void;
  onUpdateTotalPages?: (bookId: string, totalPages: number) => void;
  onReplacePdf?: (bookId: string, file: File) => Promise<void>;
  onRemovePdf?: (bookId: string) => Promise<void>;
}

export const BookPdfReaderModal: React.FC<BookPdfReaderModalProps> = ({
  isOpen,
  book,
  onClose,
  onUpdatePage,
  onUpdateTotalPages,
  onReplacePdf,
  onRemovePdf,
}) => {
  const [pageInput, setPageInput] = useState('1');
  const [viewerPage, setViewerPage] = useState(1);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [totalDraft, setTotalDraft] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!isOpen || !book) return;
    const p = Math.max(1, book.currentPage || 1);
    setPageInput(String(p));
    setViewerPage(p);
    setTotalDraft(book.totalPages ? String(book.totalPages) : '');
    setSavedNotice(false);
  }, [isOpen, book?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen || !book) return null;

  const commitPage = (rawNum: number, jumpPdf = true) => {
    const maxPage = book.totalPages && book.totalPages > 0 ? book.totalPages : 99999;
    const clamped = Math.min(maxPage, Math.max(1, Math.round(rawNum)));
    setPageInput(String(clamped));
    onUpdatePage(book.id, clamped);
    if (jumpPdf) setViewerPage(clamped);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1400);
  };

  const handlePageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(pageInput);
    if (Number.isFinite(num) && num >= 1) {
      commitPage(num, true);
    }
  };

  const handleStep = (delta: number) => {
    const cur = Number(pageInput) || book.currentPage || 1;
    commitPage(cur + delta, true);
  };

  const handleReplaceFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onReplacePdf) return;
    setUploading(true);
    try {
      await onReplacePdf(book.id, file);
      setReloadNonce((n) => n + 1);
    } finally {
      setUploading(false);
    }
  };

  const pdfSrc = `/api/books/${encodeURIComponent(book.id)}/pdf?v=${reloadNonce}#page=${viewerPage}`;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/90 backdrop-blur-md animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label={`Read ${book.title}`}
    >
      {/* Top Reader Bar */}
      <div className="flex items-center justify-between gap-3 flex-wrap px-4 py-2.5 border-b border-white/10 bg-slate-900/90 text-white shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-purple-500/20 border border-purple-400/30 text-purple-300 flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-extrabold truncate">{book.title}</h2>
            <p className="text-[11px] text-slate-400 truncate">
              {book.pdfFileName || 'PDF Book'} · {book.progress}% read
            </p>
          </div>
        </div>

        {/* Live Page Updater */}
        <form onSubmit={handlePageSubmit} className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => handleStep(-1)}
            title="Previous page"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-white/10 border border-white/15 text-xs font-mono">
            <span className="text-slate-400">Page</span>
            <input
              type="number"
              min={1}
              max={book.totalPages || 99999}
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              aria-label="Current page"
              className="w-14 bg-transparent text-center font-bold text-white focus:outline-none"
            />
            <span className="text-slate-400">/</span>
            {onUpdateTotalPages ? (
              <input
                type="number"
                min={1}
                placeholder="?"
                value={totalDraft}
                onChange={(e) => setTotalDraft(e.target.value)}
                onBlur={() => {
                  const t = Number(totalDraft);
                  if (Number.isFinite(t) && t > 0 && t !== book.totalPages) {
                    onUpdateTotalPages(book.id, Math.round(t));
                  }
                }}
                title="Total pages in this PDF"
                aria-label="Total pages"
                className="w-12 bg-transparent text-center text-slate-300 focus:outline-none"
              />
            ) : (
              <span className="text-slate-300">{book.totalPages || '?'}</span>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleStep(1)}
            title="Next page (+1)"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => handleStep(5)}
            title="Advance 5 pages"
            className="px-2 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-mono font-bold text-slate-200 cursor-pointer"
          >
            +5
          </button>

          <button
            type="submit"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold glass-btn-primary cursor-pointer"
          >
            {savedNotice ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Saved</span>
              </>
            ) : (
              <span>Save Page</span>
            )}
          </button>
        </form>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5">
          {onReplacePdf && (
            <label
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
              title="Replace PDF file"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{uploading ? 'Uploading…' : 'Replace'}</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleReplaceFile}
                className="hidden"
              />
            </label>
          )}

          <a
            href={pdfSrc}
            target="_blank"
            rel="noopener noreferrer"
            title="Open PDF in full browser tab"
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200"
          >
            <ExternalLink className="w-4 h-4" />
          </a>

          {onRemovePdf && (
            <button
              type="button"
              onClick={async () => {
                await onRemovePdf(book.id);
                onClose();
              }}
              title="Remove PDF from this book"
              className="p-1.5 rounded-xl bg-white/10 hover:bg-rose-500/30 text-slate-300 hover:text-rose-200 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close PDF reader"
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Embedded Native PDF Viewer */}
      <div className="flex-1 min-h-0 bg-slate-900">
        <iframe
          key={`${book.id}-${viewerPage}-${reloadNonce}`}
          src={pdfSrc}
          title={`${book.title} PDF Reader`}
          className="w-full h-full border-0"
        />
      </div>
    </div>
  );
};
