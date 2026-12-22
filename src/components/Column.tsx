import React, { memo, useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Task, ColumnDefinition, ColumnId } from '../types/task';
import { TaskCard } from './TaskCard';
import { Plus, X, CornerDownLeft, Trash2, CheckSquare } from 'lucide-react';

interface ColumnProps {
  column: ColumnDefinition;
  tasks: Task[];
  allTasks?: Task[];
  onAddTask: (columnId: ColumnDefinition['id']) => void;
  onQuickAddTask?: (columnId: ColumnDefinition['id'], rawInput: string) => void;
  onEditTask: (task: Task) => void;
  onFocusTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onAdvanceTask?: (taskId: string, targetCol: ColumnId) => void;
  onToggleTaskDone?: (taskId: string) => void;
  onToggleToday?: (taskId: string) => void;
  onToggleSubtask?: (taskId: string, subtaskId: string) => void;
  onAddSubtask?: (taskId: string, title: string) => void;
  onDeleteSubtask?: (taskId: string, subtaskId: string) => void;
  onClearDone?: () => void;
  isSelectionMode?: boolean;
  selectedIds?: Set<string>;
  onToggleSelectMode?: () => void;
  onToggleSelectTask?: (taskId: string) => void;
}

const ColumnComponent: React.FC<ColumnProps> = ({
  column,
  tasks,
  onAddTask,
  onQuickAddTask,
  onEditTask,
  onFocusTask,
  onDeleteTask,
  onAdvanceTask,
  onToggleTaskDone,
  onToggleToday,
  onToggleSubtask,
  onAddSubtask,
  onDeleteSubtask,
  onClearDone,
  isSelectionMode = false,
  selectedIds,
  onToggleSelectMode,
  onToggleSelectTask,
}) => {
  const [isQuickAdding, setIsQuickAdding] = useState(false);
  const [quickTitle, setQuickTitle] = useState('');
  const [showAllDone, setShowAllDone] = useState(false);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed) return;
    if (onQuickAddTask) {
      onQuickAddTask(column.id, trimmed);
      setQuickTitle('');
    } else {
      onAddTask(column.id);
    }
  };
  const columnTheme = {
    BACKLOG: { dot: 'bg-slate-400', badge: 'bg-slate-100 text-slate-700 border-slate-200', accent: 'from-slate-300 to-slate-400' },
    TODO: { dot: 'bg-indigo-500', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200', accent: 'from-indigo-400 to-violet-500' },
    DOING: { dot: 'bg-amber-500', badge: 'bg-amber-50 text-amber-800 border-amber-200', accent: 'from-amber-400 to-orange-500' },
    DONE: { dot: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-800 border-emerald-200', accent: 'from-emerald-400 to-teal-500' },
  }[column.id] || { dot: 'bg-slate-400', badge: 'bg-slate-100 text-slate-700 border-slate-200', accent: 'from-slate-300 to-slate-400' };

  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: {
      type: 'Column',
      columnId: column.id,
    },
  });

  const DONE_CAP = 30;
  const visibleTasks =
    column.id === 'DONE' && !showAllDone && tasks.length > DONE_CAP
      ? tasks.slice(0, DONE_CAP)
      : tasks;
  const hiddenDoneCount = tasks.length - visibleTasks.length;
  const taskIds = visibleTasks.map((t) => t.id);

  return (
    <div
      ref={setNodeRef}
      className={`kanban-column relative flex-1 h-full min-h-0 flex flex-col max-w-full rounded-2xl border transition-all duration-300 ${
        isOver
          ? 'is-drop-target ring-2 ring-violet-500/40 bg-violet-50/60 border-violet-300 shadow-lg shadow-violet-500/10 -translate-y-0.5'
          : 'border-slate-200/80 bg-slate-100/60 shadow-2xs'
      }`}
    >
      {/* Column accent bar */}
      <span
        aria-hidden="true"
        className={`absolute top-0 left-4 right-4 h-[3px] rounded-b-full bg-gradient-to-r ${columnTheme.accent} transition-opacity duration-300 ${isOver ? 'opacity-100' : 'opacity-70'}`}
      />

      {/* Column Header */}
      <div className="board-column-header flex items-center justify-between px-3.5 py-3 border-b border-slate-200/60 bg-white/60 rounded-t-2xl shrink-0">
        <div className="flex items-center gap-2">
          <span className={`relative flex w-2.5 h-2.5`}>
            {column.id === 'DOING' && tasks.length > 0 && (
              <span className={`absolute inset-0 rounded-full ${columnTheme.dot} opacity-60 animate-ping`} />
            )}
            <span className={`relative w-2.5 h-2.5 rounded-full ${columnTheme.dot} shadow-xs`} />
          </span>
          <h2 className="text-sm font-bold text-slate-800 tracking-tight">
            {column.title}
          </h2>
          <span
            key={tasks.length}
            className={`min-w-5 px-2 py-0.5 text-[11px] text-center font-bold font-mono rounded-full border animate-pop-in ${columnTheme.badge}`}
          >
            {tasks.length}
          </span>
        </div>

        {/* Right actions: DONE quick bulk actions (Select & Clear all) + Add */}
        <div className="flex items-center gap-1">
          {column.id === 'DONE' && tasks.length > 0 && onToggleSelectMode && (
            <button
              type="button"
              onClick={onToggleSelectMode}
              title={isSelectionMode ? 'Exit selection mode' : 'Select tasks to delete'}
              aria-label={isSelectionMode ? 'Exit selection mode' : 'Select tasks to delete'}
              className={`px-2 py-1 min-h-[30px] inline-flex items-center gap-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                isSelectionMode
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white border-transparent hover:border-slate-200 dark:hover:border-slate-700 hover:bg-slate-100/80 dark:hover:bg-slate-800'
              }`}
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isSelectionMode ? 'Done' : 'Select'}</span>
            </button>
          )}
          {column.id === 'DONE' && tasks.length > 0 && onClearDone && !isSelectionMode && (
            <button
              type="button"
              onClick={onClearDone}
              title={`Delete all ${tasks.length} completed tasks`}
              aria-label={`Delete all ${tasks.length} completed tasks`}
              className="px-2 py-1 min-h-[30px] inline-flex items-center gap-1 rounded-lg text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200 dark:hover:border-rose-800/60 transition-all cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          )}

          {/* Small + Button - with touch target */}
          <button
            onClick={() => onAddTask(column.id)}
            title={`Add task to ${column.title}`}
            aria-label={`Add task to ${column.title}`}
            className="p-1.5 min-h-[32px] min-w-[32px] flex items-center justify-center text-slate-500 hover:text-violet-700 hover:bg-violet-50 active:scale-95 rounded-lg border border-transparent hover:border-violet-200 transition-all cursor-pointer group/add"
          >
            <Plus className="w-4 h-4 stroke-[2.2] transition-transform duration-300 group-hover/add:rotate-90" />
          </button>
        </div>
      </div>

      {/* Task List / Drop Area */}
      <div className="flex-1 min-h-0 p-2.5 space-y-2.5 overflow-y-auto overscroll-contain">
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          {visibleTasks.map((task, index) => (
            <TaskCard
              key={task.id}
              task={task}
              index={index}
              onEdit={onEditTask}
              onFocus={onFocusTask}
              onDelete={onDeleteTask}
              onAdvance={onAdvanceTask}
              onToggleTaskDone={onToggleTaskDone}
              onToggleToday={onToggleToday}
              onToggleSubtask={onToggleSubtask}
              onAddSubtask={onAddSubtask}
              onDeleteSubtask={onDeleteSubtask}
              isSelectionMode={isSelectionMode}
              isSelected={selectedIds?.has(task.id) ?? false}
              onToggleSelect={onToggleSelectTask}
            />
          ))}
        </SortableContext>

        {column.id === 'DONE' && tasks.length > DONE_CAP && (
          <button
            type="button"
            onClick={() => setShowAllDone((prev) => !prev)}
            className="w-full py-1.5 px-2.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 hover:bg-emerald-100/80 rounded-xl border border-emerald-200/70 dark:border-emerald-800/50 transition-colors cursor-pointer"
          >
            {showAllDone ? 'Show latest 30 only' : `Show ${hiddenDoneCount} older completed tasks`}
          </button>
        )}

        {isQuickAdding && onQuickAddTask ? (
          <form
            onSubmit={handleQuickSubmit}
            className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-violet-300 dark:border-violet-600 shadow-sm space-y-2 animate-in fade-in duration-150"
          >
            <input
              type="text"
              autoFocus
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setIsQuickAdding(false);
                  setQuickTitle('');
                }
              }}
              placeholder="Task title… (#tag !high @today)"
              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-violet-500"
            />
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] text-slate-400 truncate">
                Enter to add · Esc to close
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setIsQuickAdding(false);
                    setQuickTitle('');
                  }}
                  aria-label="Cancel quick add"
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
                <button
                  type="submit"
                  disabled={!quickTitle.trim()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-white bg-violet-600 hover:bg-violet-700 disabled:opacity-40 rounded-lg cursor-pointer transition-colors"
                >
                  <span>Add</span>
                  <CornerDownLeft className="w-3 h-3" />
                </button>
              </div>
            </div>
          </form>
        ) : tasks.length === 0 ? (
          <div
            className={`py-2 px-2.5 flex items-center justify-between gap-2 border border-dashed rounded-xl transition-all duration-200 animate-in fade-in ${
              isOver
                ? 'border-violet-400 bg-violet-50/70 scale-[1.01]'
                : 'border-slate-200/80 bg-white/40'
            }`}
          >
            <span className="text-[11px] font-medium text-slate-400 truncate">
              {isOver ? 'Drop here ✨' : column.emptyMessage}
            </span>
            <button
              type="button"
              onClick={() => (onQuickAddTask ? setIsQuickAdding(true) : onAddTask(column.id))}
              className="inline-flex items-center gap-1 text-[11px] text-violet-600 hover:text-violet-800 font-semibold px-2 py-0.5 bg-violet-50 hover:bg-violet-100 border border-violet-200/80 rounded-lg transition-all cursor-pointer active:scale-95 shrink-0"
            >
              <Plus className="w-3 h-3 stroke-[2.5]" />
              <span>Quick add</span>
            </button>
          </div>
        ) : (
          /* Subtle + Quick add task at bottom when tasks exist */
          <button
            type="button"
            onClick={() => (onQuickAddTask ? setIsQuickAdding(true) : onAddTask(column.id))}
            className="w-full py-2 px-2.5 text-xs font-semibold text-slate-500 hover:text-violet-700 hover:bg-white/90 rounded-lg border border-dashed border-slate-200 hover:border-violet-300 transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Quick add task</span>
          </button>
        )}
      </div>
    </div>
  );
};

export const Column = memo(ColumnComponent);
