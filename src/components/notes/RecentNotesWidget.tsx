import React from 'react';
import { Note, NOTE_COLORS } from '../../types/note';
import { Plus, ArrowRight, Pin } from 'lucide-react';

interface RecentNotesWidgetProps {
  notes: Note[];
  onViewAllNotes: () => void;
  onNewNote: () => void;
  onOpenNote: (note: Note) => void;
}

export const RecentNotesWidget: React.FC<RecentNotesWidgetProps> = ({
  notes,
  onViewAllNotes,
  onNewNote,
  onOpenNote,
}) => {
  // Show latest 3-5 notes
  const recentNotes = notes.slice(0, 4);

  if (notes.length === 0) {
    return (
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-amber-50/60 border border-amber-200/80 rounded-xl text-xs text-amber-900 shadow-2xs">
        <div className="flex items-center gap-2">
          <span>📝</span>
          <span className="font-semibold text-slate-900">Sticky Notes:</span>
          <span className="text-slate-600 hidden sm:inline">
            Quickly capture ideas & thoughts without making them full tasks.
          </span>
        </div>
        <button
          onClick={onNewNote}
          className="flex items-center gap-1 font-semibold text-purple-700 hover:text-purple-900 cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Note</span>
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white/90 border border-slate-200/80 rounded-xl p-3 shadow-2xs">
      <div className="flex items-center justify-between gap-2 mb-2 pb-1.5 border-b border-slate-100">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
          <span>📝</span>
          <span>Recent Notes</span>
          <span className="px-1.5 py-0.2 text-[10px] font-mono bg-purple-50 text-purple-700 border border-purple-200 rounded-full">
            {notes.length}
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <button
            onClick={onNewNote}
            className="flex items-center gap-1 font-medium text-slate-600 hover:text-purple-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">New Note</span>
          </button>

          <button
            onClick={onViewAllNotes}
            className="flex items-center gap-1 font-semibold text-purple-700 hover:text-purple-900 cursor-pointer group"
          >
            <span>View all</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </div>

      {/* Mini Note Chips Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
        {recentNotes.map((note) => {
          const colorConf = NOTE_COLORS[note.color] || NOTE_COLORS.yellow;
          return (
            <button
              key={note.id}
              onClick={() => onOpenNote(note)}
              className={`text-left p-2 rounded-lg border transition-all hover:scale-101 cursor-pointer flex flex-col justify-between gap-1 shadow-2xs ${colorConf.cardBg} ${colorConf.cardBorder}`}
            >
              <div className="flex items-start justify-between gap-1">
                <span className="text-xs font-semibold text-slate-900 truncate">
                  {note.title}
                </span>
                {note.pinned && (
                  <Pin className="w-3 h-3 fill-amber-600 text-amber-700 shrink-0 rotate-45" />
                )}
              </div>
              {note.content && (
                <p className="text-[11px] text-slate-600 line-clamp-1 font-normal">
                  {note.content}
                </p>
              )}
              <div className="flex items-center gap-1 mt-0.5 text-[10px]">
                {note.tag && (
                  <span className="text-slate-500 font-medium truncate">
                    #{note.tag}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
