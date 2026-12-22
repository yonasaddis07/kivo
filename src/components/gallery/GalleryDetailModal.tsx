import { createPortal } from 'react-dom';
import React from 'react';
import { GalleryItem, GALLERY_CATEGORIES } from '../../types/gallery';
import {
  X,
  ExternalLink,
  Heart,
  Edit2,
  Trash2,
  Layers,
  Calendar,
  Download,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface GalleryDetailModalProps {
  item: GalleryItem | null;
  isOpen: boolean;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onEdit: (item: GalleryItem) => void;
  onDelete: (id: string) => void;
  onConvertToTask?: (item: GalleryItem) => void;
  position?: number;
  total?: number;
  onPrevious?: () => void;
  onNext?: () => void;
}

export const GalleryDetailModal: React.FC<GalleryDetailModalProps> = ({
  item,
  isOpen,
  onClose,
  onToggleFavorite,
  onEdit,
  onDelete,
  onConvertToTask,
  position = 1,
  total = 1,
  onPrevious,
  onNext,
}) => {
  const [copiedLink, setCopiedLink] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  React.useEffect(() => { setCopiedLink(false); setConfirmDelete(false); }, [item?.id, isOpen]);
  React.useEffect(() => {
    if (!isOpen) return;
    const handleArrow = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || target.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (event.key === 'ArrowLeft') { event.preventDefault(); onPrevious?.(); }
      if (event.key === 'ArrowRight') { event.preventDefault(); onNext?.(); }
    };
    window.addEventListener('keydown', handleArrow);
    return () => window.removeEventListener('keydown', handleArrow);
  }, [isOpen, onPrevious, onNext]);

  if (!isOpen || !item) return null;

  const categoryConfig = GALLERY_CATEGORIES[item.category] || GALLERY_CATEGORIES.general;

  const handleCopyLink = () => {
    if (item.sourceUrl) {
      navigator.clipboard.writeText(item.sourceUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = item.imageUrl;
    a.download = `${item.caption.replace(/\s+/g, '-').toLowerCase() || 'inspiration'}.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Gallery picture viewer"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-200 flex flex-col md:flex-row max-h-[90vh]"
      >
        {/* Left Side: Image Showcase */}
        <div className="md:w-3/5 bg-slate-950 flex items-center justify-center p-3 sm:p-5 relative min-h-[300px] overflow-hidden select-none">
          <img
            key={item.id}
            src={item.imageUrl}
            alt={item.caption}
            className="max-h-[78vh] w-auto max-w-full object-contain rounded-2xl shadow-2xl"
          />

          {total > 1 && <>
            <button type="button" aria-label="Previous picture" title="Previous picture (Left arrow)" disabled={!onPrevious} onClick={onPrevious}
              className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-11 h-11 flex items-center justify-center rounded-full bg-slate-900/75 border border-white/30 text-white shadow-lg hover:bg-slate-800 disabled:opacity-25 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"><ChevronLeft size={24} /></button>
            <button type="button" aria-label="Next picture" title="Next picture (Right arrow)" disabled={!onNext} onClick={onNext}
              className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-11 h-11 flex items-center justify-center rounded-full bg-slate-900/75 border border-white/30 text-white shadow-lg hover:bg-slate-800 disabled:opacity-25 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"><ChevronRight size={24} /></button>
          </>}
          <div role="status" aria-live="polite" aria-atomic="true" className="absolute bottom-4 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full bg-slate-900/80 text-white text-xs font-medium border border-white/20 pointer-events-none">
            {position} / {total}
          </div>

          {/* Quick Floating Badge */}
          <div className="absolute top-4 left-4">
            {item.platform === 'instagram' ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 text-white shadow-lg backdrop-blur-md">
                <span>📸</span>
                <span>Instagram</span>
              </span>
            ) : item.platform === 'pinterest' ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-600 text-white shadow-lg backdrop-blur-md">
                <span>📌</span>
                <span>Pinterest</span>
              </span>
            ) : item.platform === 'web' ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-600 text-white shadow-lg backdrop-blur-md">
                <span>🌐</span>
                <span>Web Pin</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-800 text-white shadow-lg backdrop-blur-md">
                <span>💾</span>
                <span>My Upload</span>
              </span>
            )}
          </div>
        </div>

        {/* Right Side: Details & Actions */}
        <div className="md:w-2/5 p-6 flex flex-col justify-between overflow-y-auto max-h-[90vh]">
          <div className="space-y-4">
            {/* Top Bar with Category and Close */}
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border ${categoryConfig.color}`}
              >
                <span>{categoryConfig.icon}</span>
                <span>{categoryConfig.label}</span>
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onToggleFavorite(item.id)}
                  title={item.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                  className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                    item.isFavorite
                      ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400'
                      : 'border-slate-200 dark:border-slate-800 text-slate-400 hover:text-slate-600'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${item.isFavorite ? 'fill-rose-500' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close picture viewer"
                  className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Caption */}
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white leading-snug">
                {item.caption}
              </h2>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                <Calendar className="w-3.5 h-3.5" />
                <span>
                  Saved on{' '}
                  {new Date(item.createdAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>

            {/* Source Link */}
            {item.sourceUrl && (
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-base shrink-0">
                    {item.platform === 'instagram' ? '📸' : item.platform === 'pinterest' ? '📌' : '🔗'}
                  </span>
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-bold text-purple-700 dark:text-purple-400 hover:underline truncate"
                  >
                    {item.platform === 'instagram'
                      ? 'View on Instagram'
                      : item.platform === 'pinterest'
                      ? 'View on Pinterest'
                      : 'Visit original source'}
                  </a>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    title="Copy source link"
                    className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-white dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    {copiedLink ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 text-slate-500 hover:text-purple-600 rounded-lg hover:bg-white dark:hover:bg-slate-700 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            )}

            {/* Notes */}
            {item.notes && (
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Notes & Inspiration
                </h4>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap bg-slate-50/60 dark:bg-slate-800/40 p-3 rounded-2xl border border-slate-100 dark:border-slate-800">
                  {item.notes}
                </p>
              </div>
            )}

            {/* Tags */}
            {item.tags && item.tags.length > 0 && (
              <div className="space-y-1.5">
                <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Tags
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200/70 dark:border-purple-800/60"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons Bar */}
          <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-2 mt-4">
            {/* Convert to Kanban Task */}
            {onConvertToTask && (
              <button
                type="button"
                onClick={() => onConvertToTask(item)}
                className="w-full px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
              >
                <Layers className="w-4 h-4" />
                <span>Turn into Kanban Task</span>
              </button>
            )}

            {/* Auxiliary actions row */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownload}
                className="flex-1 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onEdit(item);
                }}
                className="flex-1 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>

              {confirmDelete ? (
                <div className="flex items-center gap-1 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 rounded-xl px-2 py-1">
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(item.id);
                      onClose();
                    }}
                    className="px-2 py-0.5 text-xs font-bold bg-rose-600 text-white rounded-lg cursor-pointer"
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-1.5 py-0.5 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="px-3 py-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
