import React, { useState, useRef, useEffect } from 'react';
import { Note, NOTE_COLORS, NOTE_CATEGORIES } from '../../types/note';
import { getPriorityBadge } from '../../utils/helpers';
import { Pin, MoreVertical, Edit3, CheckSquare, Trash2 } from 'lucide-react';

interface NoteCardProps {
  note: Note;
  onEdit: (note: Note) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
  onConvertToTask: (note: Note) => void;
}

export const NoteCard: React.FC<NoteCardProps> = ({
  note,
  onEdit,
  onDelete,
  onTogglePin,
  onConvertToTask,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const colorConfig = NOTE_COLORS[note.color] || NOTE_COLORS.yellow;
  const categoryConfig = NOTE_CATEGORIES[note.category || 'idea'] || NOTE_CATEGORIES.idea;
  const priorityBadge = getPriorityBadge(note.priority);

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
        onEdit(note);
      }}
      className={`group relative flex flex-col justify-between p-4 rounded-2xl border transition-all duration-200 cursor-pointer shadow-xs hover:shadow-md hover:-translate-y-0.5 select-none min-h-[190px] ${colorConfig.cardBg} ${colorConfig.cardBorder} ${
        note.pinned ? 'ring-2 ring-amber-400/70 shadow-amber-500/10' : ''
      }`}
    >
      {/* Sticky Tape Accent on top */}
      <div
        className={`absolute -top-2 left-1/2 -translate-x-1/2 w-16 h-3.5 rounded-xs opacity-75 backdrop-blur-xs shadow-2xs rotate-[-1deg] pointer-events-none transition-transform group-hover:rotate-0 ${colorConfig.tapeBg}`}
      />

      {/* Top Header: Title & Pin / Menu */}
      <div>
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            <span className="text-base select-none" title={categoryConfig.label}>
              {categoryConfig.emoji}
            </span>
            <h3 className="text-sm font-bold text-slate-900 leading-snug line-clamp-2 break-words">
              {note.title}
            </h3>
          </div>

          {/* Quick Actions (Pin + Menu) */}
          <div className="flex items-center gap-1 shrink-0 no-note-click">
            {/* Pin Toggle Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onTogglePin(note.id);
              }}
              title={note.pinned ? 'Unpin note' : 'Pin note to top'}
              aria-label={note.pinned ? 'Unpin note' : 'Pin note to top'}
              className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                note.pinned
                  ? 'bg-amber-100 text-amber-800 shadow-2xs'
                  : 'text-slate-400 hover:text-slate-700 hover:bg-black/5 opacity-80 group-hover:opacity-100'
              }`}
            >
              <Pin
                className={`w-3.5 h-3.5 ${
                  note.pinned ? 'fill-amber-600 text-amber-700 rotate-45' : ''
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
                className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-black/5 rounded-lg transition-colors cursor-pointer opacity-80 group-hover:opacity-100"
              >
                <MoreVertical className="w-3.5 h-3.5" />
              </button>

              {isMenuOpen && (
                <div className="absolute right-0 mt-1 w-44 bg-white rounded-xl border border-slate-200 shadow-lg py-1 z-30 text-xs animate-in fade-in zoom-in-95 duration-100">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsMenuOpen(false);
                      onEdit(note);
                    }}
                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-700 hover:bg-slate-50 cursor-pointer"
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
                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-purple-700 hover:bg-purple-50 font-medium cursor-pointer"
                  >
                    <CheckSquare className="w-3.5 h-3.5 text-purple-600" />
                    <span>Convert to Task</span>
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsMenuOpen(false);
                      onTogglePin(note.id);
                    }}
                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Pin className="w-3.5 h-3.5 text-slate-500" />
                    <span>{note.pinned ? 'Unpin Note' : 'Pin Note'}</span>
                  </button>

                  <div className="my-1 border-t border-slate-100" />

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsMenuOpen(false);
                      onDelete(note.id);
                    }}
                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                    <span>Delete Note</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Content Body */}
        {note.content ? (
          <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed break-words line-clamp-6 mb-3 font-normal">
            {note.content}
          </p>
        ) : (
          <p className="text-xs text-slate-400 italic mb-3">No additional details</p>
        )}
      </div>

      {/* Card Footer: Tag, Priority, Date & Quick Convert button */}
      <div className="pt-2 border-t border-black/5 flex items-center justify-between gap-2 text-[11px] mt-auto">
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Tag Pill */}
          {note.tag && (
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-md font-semibold text-[10px] tracking-tight border ${colorConfig.badgeBg} ${colorConfig.badgeText} ${colorConfig.badgeBorder}`}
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
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] text-slate-400 font-mono" title={`Updated ${formattedDate}`}>
            {formattedDate}
          </span>
        </div>
      </div>
    </div>
  );
};
