import React, { useState, useRef, useEffect } from 'react';
import { Note, NOTE_COLORS, NOTE_CATEGORIES } from '../../types/note';
import { getPriorityBadge } from '../../utils/helpers';
import { Pin, MoreVertical, Edit3, CheckSquare, Trash2, Bold, Copy, Check } from 'lucide-react';

interface NoteCardProps {
  note: Note;
  layout?: 'grid' | 'list';
  onOpen: (note: Note) => void;
  onEdit: (note: Note) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
  onConvertToTask: (note: Note) => void;
  onToggleBold?: (id: string) => void;
}


const renderFormattedContent = (text: string, isBold?: boolean) => {
  if (!text) return null;
  const parts = text.split(/(\b\*\*[^*]+\*\*\b|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong
          key={idx}
          className={
            isBold
              ? 'font-black underline decoration-violet-400 decoration-1 underline-offset-2 text-slate-950 dark:text-white'
              : 'font-extrabold text-slate-950 dark:text-white'
          }
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
};

export const NoteCard: React.FC<NoteCardProps> = ({
  note,
  layout = 'grid',
  onOpen,
  onEdit,
  onDelete,
  onTogglePin,
  onConvertToTask,
  onToggleBold,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copied, setCopied] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const colorConfig = NOTE_COLORS[note.color] || NOTE_COLORS.yellow;
  const categoryConfig = NOTE_CATEGORIES[note.category || 'idea'] || NOTE_CATEGORIES.idea;
  const priorityBadge = getPriorityBadge(note.priority);

  const wordCount = note.content
    ? note.content.trim().split(/\s+/).filter(Boolean).length
    : 0;

  const handleCopyNote = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const text = note.content ? `${note.title}\n\n${note.content}` : note.title;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignore */
    }
  };

  // Close menu on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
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

  const formattedDate = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(note.updatedAt));

  return (
    <div
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('.no-note-click')) return;
        onOpen(note);
      }}
      data-pinned={note.pinned} data-menu-open={isMenuOpen}
      className={`studio-note note-card-enter group relative overflow-hidden flex ${
        layout === 'list'
          ? 'flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 pl-5 min-h-0'
          : 'flex-col justify-between p-4 pl-5 min-h-[195px]'
      } rounded-2xl border transition-all duration-200 cursor-pointer shadow-[0_8px_24px_-12px_rgba(15,23,42,0.12)] dark:shadow-[0_12px_28px_-14px_rgba(0,0,0,0.65)] hover:shadow-xl hover:-translate-y-0.5 select-none ${colorConfig.cardBg} ${colorConfig.cardBorder} ${
        note.pinned ? 'ring-2 ring-violet-500/60 shadow-violet-500/15' : ''
      }`}
    >
      {/* Color accents */}
      <div
        className={`studio-note-accent absolute inset-y-0 left-0 w-1.5 pointer-events-none ${colorConfig.tapeBg}`}
      />
      <div className={`absolute -right-10 -top-10 w-32 h-32 rounded-full opacity-30 dark:opacity-20 blur-2xl pointer-events-none ${colorConfig.swatchBg}`} />

      {/* Top Header: Title & Pin / Copy / Menu */}
      <div className={layout === 'list' ? 'flex-1 min-w-0' : ''}>
        <div className="studio-note-header flex items-start justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            <span className="text-base select-none shrink-0" title={categoryConfig.label}>
              {categoryConfig.emoji}
            </span>
            <h3 className={`text-sm leading-snug line-clamp-2 break-words ${note.isBold ? 'font-extrabold text-slate-950 dark:text-white tracking-tight' : 'font-bold text-slate-900 dark:text-slate-100'}`}>
              <button type="button" aria-label={`Read note: ${note.title}`} onClick={event => { event.stopPropagation(); onOpen(note); }} className="text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-500 rounded-sm">{note.title}</button>
            </h3>
          </div>

          {/* Quick Actions (Copy + Pin + Menu) */}
          <div className="flex items-center gap-0.5 shrink-0 no-note-click">
            {/* 1-Click Copy Button */}
            <button
              type="button"
              onClick={handleCopyNote}
              title={copied ? 'Copied!' : 'Copy note'}
              aria-label="Copy note"
              className={`w-7 h-7 flex items-center justify-center rounded-lg transition-all cursor-pointer ${
                copied
                  ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 opacity-100'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 opacity-0 group-hover:opacity-100 focus:opacity-100'
              }`}
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            </button>

            {/* Pin Toggle Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onTogglePin(note.id);
              }}
              title={note.pinned ? 'Unpin note' : 'Pin note to top'}
              aria-label={note.pinned ? 'Unpin note' : 'Pin note to top'}
              className={`w-7 h-7 flex items-center justify-center rounded-lg transition-all cursor-pointer ${
                note.pinned
                  ? 'bg-violet-500/20 text-violet-700 dark:text-violet-300 shadow-2xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 opacity-80 group-hover:opacity-100'
              }`}
            >
              <Pin
                className={`w-3.5 h-3.5 ${
                  note.pinned ? 'fill-current rotate-45' : ''
                }`}
              />
            </button>

            {/* Context Menu (⋯) */}
            <div className="relative" ref={menuRef}>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMenuOpen((prev) => !prev);
                }}
                title="More note actions"
                aria-label="More note actions"
                className="w-7 h-7 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 rounded-lg transition-colors cursor-pointer opacity-80 group-hover:opacity-100"
              >
                <MoreVertical className="w-3.5 h-3.5" />
              </button>

              {isMenuOpen && (
                <div className="studio-note-menu absolute right-0 mt-1 w-44 glass-panel rounded-2xl shadow-xl py-1.5 z-30 text-xs animate-in fade-in zoom-in-95 duration-100">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsMenuOpen(false);
                      onEdit(note);
                    }}
                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-slate-500" />
                    <span>Edit Note</span>
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsMenuOpen(false);
                      onConvertToTask(note);
                    }}
                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-purple-700 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/40 font-medium cursor-pointer"
                  >
                    <CheckSquare className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                    <span>Convert to Task</span>
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsMenuOpen(false);
                      onTogglePin(note.id);
                    }}
                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 cursor-pointer"
                  >
                    <Pin className="w-3.5 h-3.5 text-slate-500" />
                    <span>{note.pinned ? 'Unpin Note' : 'Pin Note'}</span>
                  </button>

                  {onToggleBold && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsMenuOpen(false);
                        onToggleBold(note.id);
                      }}
                      className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 cursor-pointer"
                    >
                      <Bold className="w-3.5 h-3.5 text-slate-500" />
                      <span>{note.isBold ? 'Normal Text' : 'Bold Text'}</span>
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
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDelete(false);
                            setIsMenuOpen(false);
                            onDelete(note.id);
                          }}
                          className="px-2 py-0.5 text-[11px] font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-lg cursor-pointer"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDelete(false);
                          }}
                          className="px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmDelete(true);
                      }}
                      className="w-full px-3 py-2 text-left flex items-center gap-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                      <span>Delete Note</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Content Body */}
        {note.content ? (
          <p className={`studio-note-preview text-xs whitespace-pre-wrap leading-relaxed break-words ${
            layout === 'list' ? 'line-clamp-2' : 'line-clamp-6 mb-3'
          } ${
            note.isBold ? 'font-bold text-slate-950 dark:text-white' : 'font-normal text-slate-700 dark:text-slate-200/90'
          }`}>
            {renderFormattedContent(note.content, note.isBold)}
          </p>
        ) : (
          <p className={`text-xs text-slate-400 dark:text-slate-500 italic ${layout === 'list' ? '' : 'mb-3'}`}>
            No additional details
          </p>
        )}
      </div>

      {/* Card Footer: Tag, Priority, Words & Date */}
      <div className={`studio-note-footer flex items-center justify-between gap-2 text-[11px] ${
        layout === 'list'
          ? 'shrink-0 pt-2 sm:pt-0 sm:pl-4 border-t sm:border-t-0 sm:border-l border-black/5 dark:border-white/10'
          : 'pt-2.5 border-t border-black/5 dark:border-white/10 mt-auto'
      }`}>
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Tag Pill */}
          {note.tag && (
            <span
              className={`ui-chip ${colorConfig.badgeBg} ${colorConfig.badgeText} ${colorConfig.badgeBorder}`}
              title={note.tag}
            >
              #{note.tag}
            </span>
          )}

          {/* Priority Pill */}
          <span
            className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-bold border tracking-wider uppercase font-mono ${priorityBadge.className}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${priorityBadge.dotColor}`} />
            {priorityBadge.label}
          </span>

          {note.isBold && (
            <span
              className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-black uppercase tracking-wider bg-slate-900 text-white font-mono shadow-2xs"
              title="Bold Text Note"
            >
              B
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {wordCount > 0 && (
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
              {wordCount}w
            </span>
          )}
          <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono" title={`Updated ${formattedDate}`}>
            {formattedDate}
          </span>
        </div>
      </div>
    </div>
  );
};
