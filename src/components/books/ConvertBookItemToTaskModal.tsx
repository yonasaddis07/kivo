import React, { useState, useEffect } from 'react';
import { Book, BookNote, BookIdea } from '../../types/book';
import { ColumnId, Priority, Impact } from '../../types/task';
import { COLUMNS } from '../../utils/helpers';
import { X, CheckSquare, ArrowRight, Calendar, Tag as TagIcon, Target, Sparkles } from 'lucide-react';

interface ConvertBookItemToTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  book: Book | null;
  item: {
    type: 'note' | 'idea';
    data: BookNote | BookIdea;
  } | null;
  onConvert: (params: {
    title: string;
    description?: string;
    column: ColumnId;
    priority: Priority;
    impact?: Impact;
    expectedOutcome?: string;
    dueDate?: string;
    tag?: string;
    deleteOriginal: boolean;
    itemType: 'note' | 'idea';
    itemId: string;
    bookId: string;
  }) => void;
}

export const ConvertBookItemToTaskModal: React.FC<ConvertBookItemToTaskModalProps> = ({
  isOpen,
  onClose,
  book,
  item,
  onConvert,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [column, setColumn] = useState<ColumnId>('TODO');
  const [priority, setPriority] = useState<Priority>('medium');
  const [impact, setImpact] = useState<Impact>(null);
  const [expectedOutcome, setExpectedOutcome] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [tag, setTag] = useState('Reading');
  const [deleteOriginal, setDeleteOriginal] = useState(false);

  useEffect(() => {
    if (item && book) {
      setTitle(item.data.title);

      const refText = item.data.page ? ` (Ref: p. ${item.data.page})` : '';
      const sourceLine = `From book: "${book.title}" by ${book.author}${refText}`;
      const contentText = item.data.content ? `\n\n${item.data.content}` : '';

      setDescription(`${sourceLine}${contentText}`);
      setColumn('TODO');
      setPriority('medium');
      setImpact(null);
      setExpectedOutcome('');
      setDueDate('');
      setTag(book.category || 'Reading');
      setDeleteOriginal(false);
    }
  }, [item, book, isOpen]);

  if (!isOpen || !item || !book) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onConvert({
      title: title.trim(),
      description: description.trim() || undefined,
      column,
      priority,
      impact: impact || null,
      expectedOutcome: expectedOutcome.trim() || undefined,
      dueDate: dueDate || undefined,
      tag: tag.trim() || undefined,
      deleteOriginal,
      itemType: item.type,
      itemId: item.data.id,
      bookId: book.id,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div
        className="relative w-full max-w-md bg-white border border-purple-200 rounded-2xl p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-center shrink-0">
            <CheckSquare className="w-5 h-5 text-purple-600" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Convert Book {item.type === 'note' ? 'Note' : 'Idea'} to Kanban Task
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Turn your book takeaway into an actionable card on your board.
            </p>
          </div>
        </div>

        {/* Preview Source Snippet */}
        <div className="p-3 bg-purple-50/60 border border-purple-100 rounded-xl mb-4 text-xs">
          <div className="font-semibold text-purple-900 flex items-center gap-1.5">
            <span>{item.type === 'note' ? '📝' : '💡'}</span>
            <span className="truncate">{item.data.title}</span>
          </div>
          <p className="text-slate-500 text-[11px] mt-1">
            Book: <span className="font-medium text-slate-700">{book.title}</span> by {book.author}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Task Title */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
              Task Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 text-slate-900 border border-slate-300 focus:border-purple-500 rounded-xl text-xs focus:outline-none"
            />
          </div>

          {/* 80/20 Impact Selection */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-amber-600" />
              Impact (80/20 Framework)
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => setImpact(impact === 'high' ? null : 'high')}
                className={`py-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                  impact === 'high'
                    ? 'bg-amber-50 text-amber-900 border-amber-400 font-bold'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                🔥 High
              </button>
              <button
                type="button"
                onClick={() => setImpact(impact === 'medium' ? null : 'medium')}
                className={`py-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                  impact === 'medium'
                    ? 'bg-blue-50 text-blue-900 border-blue-400 font-bold'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                ⚡ Med
              </button>
              <button
                type="button"
                onClick={() => setImpact(impact === 'low' ? null : 'low')}
                className={`py-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                  impact === 'low'
                    ? 'bg-slate-200 text-slate-800 border-slate-400 font-bold'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                ○ Low
              </button>
              <button
                type="button"
                onClick={() => setImpact(null)}
                className={`py-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                  impact === null
                    ? 'bg-slate-100 text-slate-700 border-slate-300 font-bold'
                    : 'bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100'
                }`}
              >
                None
              </button>
            </div>
          </div>

          {/* Expected Outcome */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-500" />
              Expected Outcome (Optional)
            </label>
            <input
              type="text"
              value={expectedOutcome}
              onChange={(e) => setExpectedOutcome(e.target.value)}
              placeholder="e.g. Put 1 key habit into daily practice"
              className="w-full px-3 py-1.5 bg-slate-50 text-slate-900 border border-slate-300 focus:border-purple-500 rounded-xl text-xs focus:outline-none"
            />
          </div>

          {/* Destination Column */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
              Destination Column
            </label>
            <select
              value={column}
              onChange={(e) => setColumn(e.target.value as ColumnId)}
              className="w-full px-3 py-2 bg-slate-50 text-slate-900 border border-slate-300 focus:border-purple-500 rounded-xl text-xs focus:outline-none cursor-pointer"
            >
              {COLUMNS.map((col) => (
                <option key={col.id} value={col.id}>
                  {col.title}
                </option>
              ))}
            </select>
          </div>

          {/* Priority & Due Date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full px-3 py-2 bg-slate-50 text-slate-900 border border-slate-300 focus:border-purple-500 rounded-xl text-xs focus:outline-none cursor-pointer capitalize"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-slate-400" /> Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-1.5 bg-slate-50 text-slate-900 border border-slate-300 focus:border-purple-500 rounded-xl text-xs focus:outline-none"
              />
            </div>
          </div>

          {/* Tag */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1">
              <TagIcon className="w-3 h-3 text-slate-400" /> Task Tag
            </label>
            <input
              type="text"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              placeholder="e.g. Reading, Habits"
              className="w-full px-3 py-1.5 bg-slate-50 text-slate-900 border border-slate-300 rounded-xl text-xs focus:outline-none focus:border-purple-500"
            />
          </div>

          {/* Delete Original Checkbox */}
          <div className="pt-1">
            <label className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={deleteOriginal}
                onChange={(e) => setDeleteOriginal(e.target.checked)}
                className="w-4 h-4 rounded text-purple-600 focus:ring-0 cursor-pointer accent-purple-600"
              />
              <span className="text-xs text-slate-700">
                Delete original book {item.type} after conversion
              </span>
            </label>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl border border-slate-200 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-md shadow-purple-600/20 active:scale-95 transition-all cursor-pointer"
            >
              <span>Convert to Task</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

