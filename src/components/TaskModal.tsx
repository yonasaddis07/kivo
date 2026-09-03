import React, { useState, useEffect } from 'react';
import { Task, ColumnId, Priority, Impact, Subtask, Recurrence } from '../types/task';
import { COLUMNS } from '../utils/helpers';
import {
  X,
  Plus,
  Trash2,
  CheckSquare,
  Calendar,
  Tag as TagIcon,
  Layers,
  AlignLeft,
  AlertCircle,
  Flame,
  Target,
  Sparkles,
  Award,
  StickyNote,
  Archive,
  CheckCircle2,
  Repeat,
  Smartphone,
} from 'lucide-react';
import { notificationService } from '../services/notificationService';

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
  const [tag, setTag] = useState('');
  const [isTodayTop3, setIsTodayTop3] = useState(false);
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [titleError, setTitleError] = useState(false);
  const [isSendingToPhone, setIsSendingToPhone] = useState(false);
  const [phoneStatus, setPhoneStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleSendToPhone = async () => {
    if (!title.trim()) {
      setTitleError(true);
      return;
    }
    if (!notificationService.isConfigured()) {
      setPhoneStatus({
        type: 'error',
        message: 'Telegram Bot is not connected! Click "Phone Alerts" in top header to set up.',
      });
      return;
    }

    setIsSendingToPhone(true);
    setPhoneStatus(null);

    const taskToSend: Task = {
      id: initialTask ? initialTask.id : 'temp-id',
      title: title.trim(),
      description: description.trim() || undefined,
      column,
      priority,
      impact,
      recurrence,
      why: why.trim() || undefined,
      expectedOutcome: expectedOutcome.trim() || undefined,
      dueDate: dueDate || undefined,
      tag: tag.trim() || undefined,
      subtasks,
      order: initialTask?.order ?? 0,
      createdAt: initialTask?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
      isTodayTop3,
    };

    const res = await notificationService.sendTaskToPhone(taskToSend);
    setIsSendingToPhone(false);

    if (res.success) {
      setPhoneStatus({ type: 'success', message: 'Task sent to your phone! 📱' });
      setTimeout(() => setPhoneStatus(null), 3500);
    } else {
      setPhoneStatus({ type: 'error', message: res.error || 'Failed to send to phone.' });
    }
  };

  useEffect(() => {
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
      setDueDate('');
      setTag('');
      setIsTodayTop3(false);
      setSubtasks([]);
    }
    setNewSubtaskTitle('');
    setTitleError(false);
  }, [initialTask, defaultColumn, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setTitleError(true);
      return;
    }

    onSave({
      id: initialTask?.id,
      title: title.trim(),
      description: description.trim() || undefined,
      column,
      priority,
      impact: impact || null,
      recurrence,
      why: why.trim() || undefined,
      expectedOutcome: expectedOutcome.trim() || undefined,
      result: result.trim() || undefined,
      dueDate: dueDate || undefined,
      tag: tag.trim() || undefined,
      subtasks,
      isTodayTop3,
    });

    onClose();
  };

  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtaskTitle.trim()) return;

    const newSub: Subtask = {
      id: `st-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      title: newSubtaskTitle.trim(),
      completed: false,
    };

    setSubtasks((prev) => [...prev, newSub]);
    setNewSubtaskTitle('');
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm overflow-y-auto">
      <div
        className="relative w-full max-w-xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50 shrink-0">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              {isEditing ? 'Edit Task Details' : 'Create New Task'}
            </h2>
            {impact === 'high' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                <Flame className="w-3 h-3 text-amber-600 fill-amber-500" />
                80/20 High Impact
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body - Scrollable */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* Quick Mark High Impact Action (if not already high) */}
          {impact !== 'high' && (
            <div className="flex items-center justify-between p-2.5 bg-amber-50/70 border border-amber-200/80 rounded-xl text-xs">
              <div className="flex items-center gap-2 text-amber-900">
                <Flame className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="font-medium">Is this one of your top 20% highest-value items?</span>
              </div>
              <button
                type="button"
                onClick={() => setImpact('high')}
                className="px-2.5 py-1 text-xs font-bold text-amber-900 bg-amber-200/80 hover:bg-amber-300 rounded-lg border border-amber-300 transition-all cursor-pointer shrink-0"
              >
                🔥 Mark as High Impact
              </button>
            </div>
          )}

          {/* Title Field (Required) */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
              Task Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              autoFocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (titleError && e.target.value.trim()) setTitleError(false);
              }}
              placeholder="e.g. Implement user authentication..."
              className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all ${
                titleError
                  ? 'border-rose-400 focus:border-rose-500 bg-rose-50/20'
                  : 'border-slate-300 focus:border-purple-500 focus:bg-white'
              }`}
            />
            {titleError && (
              <p className="text-[11px] text-rose-500 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                Please provide a title for the task
              </p>
            )}
          </div>

          {/* Impact (80/20 Pareto Framework) Selector */}
          <div className="p-3.5 bg-slate-50/80 border border-slate-200 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-purple-600" />
                Impact (80/20 Principle)
              </label>
              <span className="text-[11px] text-slate-400 font-medium">
                {impact === 'high'
                  ? '🔥 High Impact (Top 20%)'
                  : impact === 'medium'
                  ? '⚡ Medium Impact'
                  : impact === 'low'
                  ? '○ Low Impact'
                  : 'Not rated'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              How much could this task contribute to your desired results?
            </p>
            <div className="grid grid-cols-4 gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => setImpact(impact === 'high' ? null : 'high')}
                className={`py-2 px-2 text-xs font-semibold rounded-lg border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  impact === 'high'
                    ? 'bg-amber-50 text-amber-900 border-amber-400 ring-2 ring-amber-400/20 shadow-xs font-bold'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-amber-50/40 hover:text-amber-900'
                }`}
              >
                <span>🔥</span>
                <span>High</span>
              </button>
              <button
                type="button"
                onClick={() => setImpact(impact === 'medium' ? null : 'medium')}
                className={`py-2 px-2 text-xs font-semibold rounded-lg border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  impact === 'medium'
                    ? 'bg-blue-50 text-blue-900 border-blue-400 ring-2 ring-blue-400/20 shadow-xs font-bold'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50/40 hover:text-blue-900'
                }`}
              >
                <span>⚡</span>
                <span>Medium</span>
              </button>
              <button
                type="button"
                onClick={() => setImpact(impact === 'low' ? null : 'low')}
                className={`py-2 px-2 text-xs font-semibold rounded-lg border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  impact === 'low'
                    ? 'bg-slate-200 text-slate-900 border-slate-400 shadow-xs font-bold'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>○</span>
                <span>Low</span>
              </button>
              <button
                type="button"
                onClick={() => setImpact(null)}
                className={`py-2 px-2 text-xs font-semibold rounded-lg border transition-all cursor-pointer flex items-center justify-center ${
                  impact === null
                    ? 'bg-slate-100 text-slate-800 border-slate-300 font-bold'
                    : 'bg-white text-slate-400 border-slate-200 hover:text-slate-600 hover:bg-slate-50'
                }`}
              >
                Not rated
              </button>
            </div>
          </div>

          {/* Why & Expected Outcome (Optional 80/20 fields) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                Why does this matter?
              </label>
              <input
                type="text"
                value={why}
                onChange={(e) => setWhy(e.target.value)}
                placeholder="e.g. Help me get my first 3 clients"
                className="w-full px-3.5 py-2 bg-slate-50 text-slate-900 placeholder-slate-400 border border-slate-300 focus:border-purple-500 focus:bg-white rounded-xl text-xs focus:outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-blue-500" />
                Expected Outcome
              </label>
              <input
                type="text"
                value={expectedOutcome}
                onChange={(e) => setExpectedOutcome(e.target.value)}
                placeholder="e.g. 3 qualified client inquiries"
                className="w-full px-3.5 py-2 bg-slate-50 text-slate-900 placeholder-slate-400 border border-slate-300 focus:border-purple-500 focus:bg-white rounded-xl text-xs focus:outline-none transition-all"
              />
            </div>
          </div>

          {/* Actual Result field (Especially relevant for completed tasks or review) */}
          {(isDoneColumn || initialTask?.result || isEditing) && (
            <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-xl space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-emerald-600" />
                Actual Result (Optional)
              </label>
              <input
                type="text"
                value={result}
                onChange={(e) => setResult(e.target.value)}
                placeholder="e.g. 2 new clients signed, portfolio live"
                className="w-full px-3.5 py-2 bg-white text-slate-900 placeholder-slate-400 border border-emerald-300 focus:border-emerald-500 rounded-lg text-xs focus:outline-none transition-all"
              />
              <p className="text-[10px] text-emerald-700 font-medium">
                Record the tangible outcome achieved when completed.
              </p>
            </div>
          )}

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

          {/* Due Date & Tag Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Due Date */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-500" /> Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 text-slate-900 border border-slate-300 focus:border-purple-500 rounded-xl text-sm focus:outline-none cursor-pointer"
              />
            </div>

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

          {/* Subtasks Section */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2 flex items-center gap-1.5">
              <CheckSquare className="w-3.5 h-3.5 text-slate-500" /> Subtasks (
              {subtasks.filter((s) => s.completed).length}/{subtasks.length})
            </label>

            {/* Existing subtasks list */}
            {subtasks.length > 0 && (
              <div className="space-y-1.5 mb-2.5 max-h-36 overflow-y-auto pr-1">
                {subtasks.map((st) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 group"
                  >
                    <label className="flex items-center gap-2.5 flex-1 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={st.completed}
                        onChange={() => handleToggleSubtask(st.id)}
                        className="w-4 h-4 rounded bg-white border-slate-300 text-purple-600 focus:ring-0 focus:ring-offset-0 cursor-pointer accent-purple-600"
                      />
                      <span
                        className={`text-xs text-slate-800 ${
                          st.completed ? 'line-through text-slate-400' : ''
                        }`}
                      >
                        {st.title}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleRemoveSubtask(st.id)}
                      className="text-slate-400 hover:text-rose-600 p-1 opacity-70 group-hover:opacity-100 transition-opacity cursor-pointer"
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
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubtask(e);
                  }
                }}
                placeholder="Add a step..."
                className="flex-1 px-3 py-1.5 bg-slate-50 text-slate-900 placeholder-slate-400 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-purple-500"
              />
              <button
                type="button"
                onClick={handleAddSubtask}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
            <div className="flex items-center gap-2 flex-wrap">
              {isEditing && onDelete && initialTask && (
                <button
                  type="button"
                  onClick={() => onDelete(initialTask.id)}
                  className="px-3 py-2 text-xs font-bold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              )}

              {isEditing && onMoveToNote && initialTask && (
                <button
                  type="button"
                  onClick={() => {
                    onMoveToNote(initialTask);
                    onClose();
                  }}
                  title="Move to Notes (if not actionable yet)"
                  className="px-3 py-2 text-xs font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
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
                  className="px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Archive className="w-3.5 h-3.5 text-slate-600" /> Archive
                </button>
              )}

              {/* Send to Phone (Telegram) */}
              <button
                type="button"
                onClick={handleSendToPhone}
                disabled={isSendingToPhone || !title.trim()}
                title="Send this task to your phone via Telegram"
                className="px-3 py-2 text-xs font-bold text-purple-700 hover:text-purple-800 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                <Smartphone className="w-3.5 h-3.5 text-purple-600" />
                <span>{isSendingToPhone ? 'Sending...' : 'Send to Phone'}</span>
              </button>
            </div>

            {/* Inline Phone Status message */}
            {phoneStatus && (
              <div
                className={`w-full text-xs font-medium px-3 py-1.5 rounded-lg flex items-center gap-1.5 ${
                  phoneStatus.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}
              >
                {phoneStatus.type === 'success' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                )}
                <span>{phoneStatus.message}</span>
              </div>
            )}

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl border border-slate-200 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 rounded-xl shadow-sm hover:shadow-md active:scale-95 transition-all cursor-pointer"
              >
                {isEditing ? 'Save Changes' : 'Create Task'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

