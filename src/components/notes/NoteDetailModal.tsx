import { useEffect, useRef } from 'react';
import { BookOpen, Edit3, Pin, X } from 'lucide-react';
import { Note, NOTE_CATEGORIES, NOTE_COLORS } from '../../types/note';

interface NoteDetailModalProps {
  note: Note;
  onClose: () => void;
  onEdit: (note: Note) => void;
}

export function NoteDetailModal({ note, onClose, onEdit }: NoteDetailModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const category = NOTE_CATEGORIES[note.category || 'idea'] || NOTE_CATEGORIES.idea;
  const color = NOTE_COLORS[note.color] || NOTE_COLORS.yellow;

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog ref={dialog} aria-labelledby="note-reader-title" onCancel={onClose}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
      className="w-[calc(100%-24px)] sm:max-w-2xl max-h-[90dvh] p-0 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl backdrop:bg-slate-900/50 backdrop:backdrop-blur-sm">
      <article className="flex flex-col max-h-[90dvh]">
        <div className={`h-1.5 shrink-0 ${color.tapeBg}`} />
        <header className="flex items-center justify-between gap-4 px-5 sm:px-7 py-4 border-b border-slate-200 dark:border-slate-700 shrink-0">
          <span className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400"><BookOpen size={17} /> Reading note</span>
          <button type="button" aria-label="Close note" onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"><X size={20} /></button>
        </header>
        <div className="px-5 sm:px-7 py-6 overflow-y-auto min-h-0 select-text">
          <div className="flex flex-wrap items-center gap-2 mb-4 text-xs text-slate-600 dark:text-slate-300">
            <span className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800">{category.emoji} {category.label}</span>
            {note.tag && <span className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800">{note.tag}</span>}
            {note.pinned && <span className="flex items-center gap-1"><Pin size={12} /> Pinned</span>}
          </div>
          <h2 id="note-reader-title" className="text-2xl sm:text-3xl font-bold leading-tight break-words mb-3">{note.title}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-7">Updated {new Date(note.updatedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</p>
          {note.content ? <div className={`whitespace-pre-wrap break-words text-base leading-8 ${note.isBold ? 'font-bold' : ''}`}>
            {note.content.split(/(\*\*[^*]+\*\*)/g).map((part, index) => part.startsWith('**') && part.endsWith('**') && part.length > 4
              ? <strong key={index}>{part.slice(2, -2)}</strong> : part)}
          </div> : <p className="text-slate-500 dark:text-slate-400 italic">This note has no additional content.</p>}
        </div>
        <footer className="flex justify-end gap-3 px-5 sm:px-7 py-4 border-t border-slate-200 dark:border-slate-700 shrink-0">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800">Close</button>
          <button type="button" onClick={() => onEdit(note)} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-violet-600 hover:bg-violet-700 text-white"><Edit3 size={15} /> Edit note</button>
        </footer>
      </article>
    </dialog>
  );
}
