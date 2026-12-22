import React, { useState, useEffect } from 'react';
import { Task, ColumnId, Priority, Impact, Subtask, Recurrence } from '../types/task';
import { COLUMNS, cleanTaskTitle } from '../utils/helpers';
import {
  X,
  Plus,
  Trash2,
  CheckSquare,
  Calendar,
  Clock,
  Tag as TagIcon,
  Layers,
  AlignLeft,
  AlertCircle,
  Flame,
  StickyNote,
  Archive,
  Repeat,
  ChevronDown,
} from 'lucide-react';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (taskData: {
    id?: string;
    title: string;
    description?: string;
    column: ColumnId;
    priority: Priority;
    impact?: Impact;
    recurrence?: Recurrence;
    why?: string;
    expectedOutcome?: string;
    result?: string;
    dueDate?: string;
    dueTime?: string;
    tag?: string;
    subtasks?: Subtask[];
    isTodayTop3?: boolean;
  }) => void;
  onDelete?: (id: string) => void;
  onMoveToNote?: (task: Task) => void;
  onToggleToday?: (taskId: string) => void;
  onArchive?: (taskId: string) => void;
  initialTask?: Task | null;
  defaultColumn?: ColumnId;
  defaultDueDate?: string;
  defaultDueTime?: string;
}

export const TaskModal: React.FC<TaskModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onDelete,
  onMoveToNote,
  onToggleToday: _onToggleToday,
  onArchive,
  initialTask,
  defaultColumn = 'TODO',
  defaultDueDate = '',
  defaultDueTime = '',
}) => {
  const isEditing = Boolean(initialTask);

  const [recurrence, setRecurrence] = useState<Recurrence>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [column, setColumn] = useState<ColumnId>(defaultColumn);
  const [priority, setPriority] = useState<Priority>('medium');
  const [impact, setImpact] = useState<Impact>(null);
  const [why, setWhy] = useState('');
  const [expectedOutcome, setExpectedOutcome] = useState('');
  const [result, setResult] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [tag, setTag] = useState('');
  const [isTodayTop3, setIsTodayTop3] = useState(false);
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [titleError, setTitleError] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setConfirmDelete(false);
    if (initialTask) {
      setRecurrence(initialTask.recurrence || null);
      setTitle(initialTask.title);
      setDescription(initialTask.description || '');
      setColumn(initialTask.column);
      setPriority(initialTask.priority);
      setImpact(initialTask.impact ?? null);
      setWhy(initialTask.why || '');
      setExpectedOutcome(initialTask.expectedOutcome || '');
      setResult(initialTask.result || '');
      setDueDate(initialTask.dueDate || '');
      setDueTime(initialTask.dueTime || '');
      setTag(initialTask.tag || '');
      setIsTodayTop3(Boolean(initialTask.isTodayTop3));
      setSubtasks(initialTask.subtasks || []);
    } else {
      setRecurrence(null);
      setTitle('');
      setDescription('');
      setColumn(defaultColumn);
      setPriority('medium');
      setImpact(null);
      setWhy('');
      setExpectedOutcome('');
      setResult('');
      setDueDate(defaultDueDate);
      setDueTime(defaultDueTime);
      setTag('');
      setIsTodayTop3(false);
      setSubtasks([]);
    }
    setNewSubtaskTitle('');
    setTitleError(false);
    setShowOptions(Boolean(initialTask));
  }, [initialTask, defaultColumn, defaultDueDate, defaultDueTime, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = cleanTaskTitle(title) || title.trim();
    if (!cleanTitle) {
      setTitleError(true);
      return;
    }

    onSave({
      id: initialTask?.id,
      title: cleanTitle,
      description: description.trim() || undefined,
      column,
      priority,
      impact: impact || null,
      recurrence,
      why: why.trim() || undefined,
      expectedOutcome: expectedOutcome.trim() || undefined,
      result: result.trim() || undefined,
      dueDate: dueDate || undefined,
      dueTime: dueDate && dueTime ? dueTime : undefined,
      tag: tag.trim() || undefined,
      subtasks,
      isTodayTop3,
    });

    onClose();
  };

  const handleAddSubtask = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const raw = newSubtaskTitle.trim();
    if (!raw) return;

    if (raw.includes('\n')) {
      const lines = raw
        .split(/\r?\n/)
        .map((l) => l.replace(/^[\s•●▪◦·*-]+/, '').trim())
        .filter(Boolean);
      const newItems: Subtask[] = lines.map((t) => ({
        id: crypto.randomUUID(),
        title: t,
        completed: false,
      }));
      setSubtasks((prev) => [...prev, ...newItems]);
    } else {
      const cleanTitle = raw.replace(/^[\s•●▪◦·*-]+/, '').trim() || raw;
      const newSub: Subtask = {
        id: crypto.randomUUID(),
        title: cleanTitle,
        completed: false,
      };
      setSubtasks((prev) => [...prev, newSub]);
    }
    setNewSubtaskTitle('');
  };

  const handlePasteSubtask = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const paste = e.clipboardData.getData('text');
    if (paste && paste.includes('\n')) {
      e.preventDefault();
      const lines = paste
        .split(/\r?\n/)
        .map((l) => l.replace(/^[\s•●▪◦·*-]+/, '').trim())
        .filter(Boolean);
      if (lines.length > 0) {
        const newItems: Subtask[] = lines.map((title) => ({
          id: crypto.randomUUID(),
          title,
          completed: false,
        }));
        setSubtasks((prev) => [...prev, ...newItems]);
        setNewSubtaskTitle('');
      }
    }
  };

  const handleToggleSubtask = (subId: string) => {
    setSubtasks((prev) =>
      prev.map((st) => (st.id === subId ? { ...st, completed: !st.completed } : st))
    );
  };

  const handleRemoveSubtask = (subId: string) => {
    setSubtasks((prev) => prev.filter((st) => st.id !== subId));
  };

  const isDoneColumn = column === 'DONE';
  void isDoneColumn;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
        className={`relative w-full ${showOptions ? 'sm:max-w-xl' : 'sm:max-w-md'} bg-white border border-slate-200 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden m-0 sm:my-8 animate-in fade-in slide-in-from-bottom-8 sm:slide-in-from-bottom-0 sm:zoom-in-95 duration-200 max-h-[92vh] sm:max-h-[90vh] flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Pull Handle */}
        <div className="sm:hidden w-12 h-1 bg-slate-300 rounded-full mx-auto my-2.5 shrink-0" />

        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 bg-slate-50 shrink-0">
          <div className="flex items-center gap-2.5">
            <h2 id="task-modal-title" className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              {isEditing ? 'Edit task' : 'New task'}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close task form"
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body - Scrollable */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto flex-1 overscroll-contain">
          {/* Title Field (Required) */}
          <div>
            <label htmlFor="task-title" className="block text-sm font-medium text-slate-700 mb-2">
              What do you need to do?
            </label>
            <input
              id="task-title"
              aria-required="true"
              aria-invalid={titleError}
              aria-describedby={titleError ? 'task-title-error' : undefined}
              type="text"
              autoFocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (titleError && e.target.value.trim()) setTitleError(false);
              }}
              placeholder="Give your task a name"
              className={`w-full px-3.5 py-3 bg-white border rounded-xl text-base text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all ${
                titleError
                  ? 'border-rose-400 focus:border-rose-500 bg-rose-50/20'
                  : 'border-slate-300 focus:border-purple-500 focus:bg-white'
              }`}
            />
            {titleError && (
              <p id="task-title-error" role="alert" className="text-xs text-rose-500 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                Please provide a title for the task
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="task-due-date" className="text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" /> Date
              </label>
              <input id="task-due-date" type="date" value={dueDate} onChange={(event) => {
                setDueDate(event.target.value);
                if (!event.target.value) setDueTime('');
              }} className="w-full px-3 py-2 bg-slate-50 text-slate-900 border border-slate-300 focus:border-purple-500 rounded-xl text-sm focus:outline-none" />
            </div>
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label htmlFor="task-due-time" className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Time</label>
                {dueTime && <button type="button" onClick={() => setDueTime('')} className="text-xs text-purple-700 hover:underline">Make all day</button>}
              </div>
              <input id="task-due-time" type="time" step="60" value={dueTime} disabled={!dueDate} aria-describedby="task-time-help" onChange={(event) => setDueTime(event.target.value)} className="w-full px-3 py-2 bg-slate-50 text-slate-900 border border-slate-300 focus:border-purple-500 rounded-xl text-sm focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed" />
              <p id="task-time-help" className="text-xs text-slate-500 mt-1.5">{dueDate ? 'Local time. Leave blank for an all-day task.' : 'Choose a date to add a time.'}</p>
            </div>
          </div>

          {/* Checklist / Steps Section (Always Visible) */}
          <div className="p-3.5 bg-slate-50/80 border border-slate-200/90 rounded-2xl space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <CheckSquare className="w-4 h-4 text-purple-600" />
                <span>Checklist / Steps</span>
                <span className="text-[11px] font-semibold text-slate-500 font-mono">
                  ({subtasks.filter((s) => s.completed).length}/{subtasks.length})
                </span>
              </label>

              {subtasks.length > 0 && subtasks.every((s) => s.completed) && (
                <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100/90 px-2.5 py-0.5 rounded-full border border-emerald-300 animate-pop-in flex items-center gap-1">
                  <span>✓</span> All items done!
                </span>
              )}
            </div>

            {/* Existing subtasks list */}
            {subtasks.length > 0 && (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {subtasks.map((st) => (
                  <div
                    key={st.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition-all ${
                      st.completed
                        ? 'bg-emerald-50/60 border-emerald-200/80'
                        : 'bg-white border-slate-200 hover:border-purple-300 shadow-2xs'
                    }`}
                  >
                    <label className="flex items-center gap-2.5 flex-1 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={st.completed}
                        onChange={() => handleToggleSubtask(st.id)}
                        className="w-4 h-4 rounded bg-white border-slate-300 text-purple-600 focus:ring-0 focus:ring-offset-0 cursor-pointer accent-purple-600"
                      />
                      <span
                        className={`text-xs ${
                          st.completed ? 'line-through text-slate-400 font-normal' : 'text-slate-800 font-medium'
                        }`}
                      >
                        {st.title}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleRemoveSubtask(st.id)}
                      className="text-slate-400 hover:text-rose-600 p-1 rounded-md hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Remove item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Add new subtask input */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newSubtaskTitle}
                onChange={(e) => setNewSubtaskTitle(e.target.value)}
                onPaste={handlePasteSubtask}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubtask();
                  }
                }}
                placeholder="Add item... (paste multiple lines or press Enter)"
                className="flex-1 px-3.5 py-2 bg-white text-slate-900 placeholder-slate-400 border border-slate-300 focus:border-purple-500 rounded-xl text-xs focus:outline-none transition-all"
              />
              <button
                type="button"
                onClick={() => handleAddSubtask()}
                className="px-3.5 py-2 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>

            {/* Quick action: Mark Column as DONE if all subtasks are finished */}
            {subtasks.length > 0 && subtasks.every((s) => s.completed) && column !== 'DONE' && (
              <button
                type="button"
                onClick={() => setColumn('DONE')}
                className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-98"
              >
                <span>✓ All checklist items finished! Set column to DONE</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowOptions((shown) => !shown)}
            aria-expanded={showOptions}
            aria-controls="task-extra-options"
            className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-violet-700 rounded-lg py-1 cursor-pointer"
          >
            <ChevronDown className={`w-4 h-4 transition-transform ${showOptions ? 'rotate-180' : ''}`} />
            {showOptions ? 'Fewer options' : 'More options'}
          </button>

          <div id="task-extra-options" hidden={!showOptions}>
          <div className="space-y-5">
          {/* Description */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
              <AlignLeft className="w-3.5 h-3.5 text-slate-500" /> Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add key notes, links, or context..."
              className="w-full px-3.5 py-2 bg-slate-50 text-slate-900 placeholder-slate-400 border border-slate-300 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:bg-white rounded-xl text-sm focus:outline-none transition-all resize-none"
            />
          </div>

          {/* Column & Priority Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Column Selector */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-slate-500" /> Column
              </label>
              <select
                value={column}
                onChange={(e) => setColumn(e.target.value as ColumnId)}
                className="w-full px-3 py-2 bg-slate-50 text-slate-900 border border-slate-300 focus:border-purple-500 rounded-xl text-sm focus:outline-none cursor-pointer"
              >
                {COLUMNS.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Priority Selector */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                Priority
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['low', 'medium', 'high'] as Priority[]).map((p) => {
                  const isSelected = priority === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriority(p)}
                      className={`py-2 text-xs font-semibold rounded-lg capitalize border transition-all cursor-pointer ${
                        isSelected
                          ? p === 'high'
                            ? 'bg-rose-50 text-rose-700 border-rose-400 shadow-xs'
                            : p === 'medium'
                            ? 'bg-amber-50 text-amber-800 border-amber-400 shadow-xs'
                            : 'bg-slate-100 text-slate-800 border-slate-400 shadow-xs'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Repeat / Daily Ritual Habit Selector */}
          <div className="p-3.5 bg-slate-50/90 border border-slate-200 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Repeat className="w-3.5 h-3.5 text-purple-600" />
                <span>Repeat & Daily Habit</span>
              </label>
              {initialTask?.streak ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                  <Flame className="w-3 h-3 text-amber-600 fill-amber-500" />
                  {initialTask.streak}-day streak
                </span>
              ) : null}
            </div>
            <p className="text-[11px] text-slate-500">
              For recurring practices (e.g. Daily Prayer, Workout, Speaking). Automatically resets in TODO every day.
            </p>
            <div className="grid grid-cols-4 gap-1.5 pt-1">
              {[
                { id: null, label: 'One-time' },
                { id: 'daily', label: '↻ Daily' },
                { id: 'weekdays', label: '↻ Weekdays' },
                { id: 'weekly', label: '↻ Weekly' },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setRecurrence(opt.id as Recurrence)}
                  className={`py-1.5 px-2 text-xs font-semibold rounded-lg border transition-all cursor-pointer text-center ${
                    recurrence === opt.id
                      ? 'bg-purple-100 text-purple-900 border-purple-400 font-bold shadow-2xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            {/* Tag */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
                <TagIcon className="w-3.5 h-3.5 text-slate-500" /> Tag
              </label>
              <input
                type="text"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                placeholder="e.g. Design, Learning"
                className="w-full px-3 py-2 bg-slate-50 text-slate-900 placeholder-slate-400 border border-slate-300 focus:border-purple-500 rounded-xl text-sm focus:outline-none"
              />
            </div>
          </div>
          </div>
          </div>

          {/* Footer Buttons */}
          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-slate-200 mt-2 shrink-0">
            <div className="flex items-center gap-2 flex-wrap">
              {isEditing && onDelete && initialTask && (
                confirmDelete ? (
                  <div className="flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 rounded-xl px-2.5 py-1.5 animate-in fade-in duration-100">
                    <span className="text-xs font-bold text-rose-700 dark:text-rose-300">Delete?</span>
                    <button
                      type="button"
                      onClick={() => {
                        onDelete(initialTask.id);
                        setConfirmDelete(false);
                      }}
                      className="px-2.5 py-1 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-lg cursor-pointer transition-colors"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-2 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="px-3.5 py-2.5 min-h-[38px] text-xs font-bold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                )
              )}

              {isEditing && onMoveToNote && initialTask && (
                <button
                  type="button"
                  onClick={() => {
                    onMoveToNote(initialTask);
                    onClose();
                  }}
                  title="Move to Notes (if not actionable yet)"
                  className="px-3.5 py-2.5 min-h-[38px] text-xs font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <StickyNote className="w-3.5 h-3.5 text-amber-600" /> Move to Notes
                </button>
              )}

              {isEditing && onArchive && initialTask && (
                <button
                  type="button"
                  onClick={() => {
                    onArchive(initialTask.id);
                    onClose();
                  }}
                  title="Archive this task"
                  className="px-3.5 py-2.5 min-h-[38px] text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Archive className="w-3.5 h-3.5 text-slate-600" /> Archive
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 sm:flex-none px-4 py-2.5 min-h-[40px] text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl border border-slate-200 transition-all cursor-pointer flex items-center justify-center"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 sm:flex-none px-5 py-2.5 min-h-[40px] text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 rounded-xl shadow-xs hover:shadow-md active:scale-95 transition-all cursor-pointer flex items-center justify-center"
              >
                {isEditing ? 'Save changes' : 'Add task'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
