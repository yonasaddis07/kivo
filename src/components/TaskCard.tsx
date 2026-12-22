import React, { memo, useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Task, ColumnId } from '../types/task';
import { getPriorityBadge, formatDueDate, cleanTaskTitle } from '../utils/helpers';
import { Calendar, Play, GripVertical, Trash2, Check, CheckSquare, Plus, X, Star } from 'lucide-react';

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onFocus: (task: Task) => void;
  onDelete?: (taskId: string) => void;
  onAdvance?: (taskId: string, targetCol: ColumnId) => void;
  onToggleTaskDone?: (taskId: string) => void;
  onToggleToday?: (taskId: string) => void;
  onToggleSubtask?: (taskId: string, subtaskId: string) => void;
  onAddSubtask?: (taskId: string, title: string) => void;
  onDeleteSubtask?: (taskId: string, subtaskId: string) => void;
  isOverlay?: boolean;
  /** Position in its column; used to stagger the entrance animation */
  index?: number;
  /** Multi-select mode props for bulk delete */
  isSelectionMode?: boolean;
  isSelected?: boolean;
  onToggleSelect?: (taskId: string) => void;
}

// Created once — constructing Intl formatters per render is expensive
const completedDateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
});

const TaskCardComponent: React.FC<TaskCardProps> = ({
  task,
  onEdit,
  onFocus,
  onDelete,
  onAdvance,
  onToggleTaskDone,
  onToggleToday,
  onToggleSubtask,
  onAddSubtask,
  onDeleteSubtask,
  isOverlay = false,
  index = 0,
  isSelectionMode = false,
  isSelected = false,
  onToggleSelect,
}) => {
  const [showAllSubtasks, setShowAllSubtasks] = useState(false);
  const [isAddingSubtask, setIsAddingSubtask] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: {
      type: 'Task',
      task,
    },
    disabled: isOverlay || isSelectionMode,
  });

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
    // Stagger card entrance (capped so long columns don't feel slow)
    ['--card-delay' as string]: `${Math.min(index, 8) * 40}ms`,
  };

  const isDone = task.column === 'DONE';
  const priorityBadge = getPriorityBadge(task.priority);
  const dueInfo = formatDueDate(task.dueDate);
  const displayTitle = cleanTaskTitle(task.title) || task.title;
  const completedDate = isDone
    ? completedDateFormatter.format(new Date(task.completedAt || task.updatedAt))
    : '';
  const totalSubtasks = task.subtasks?.length || 0;
  const completedSubtasks = task.subtasks?.filter((st) => st.completed).length || 0;
  const impactAccent = task.impact === 'high'
    ? 'before:bg-amber-500'
    : task.impact === 'medium'
      ? 'before:bg-violet-400'
      : 'before:bg-transparent';

  const visibleSubtasks = showAllSubtasks
    ? (task.subtasks || [])
    : (task.subtasks || []).slice(0, 3);

  const nextColumn: ColumnId | null =
    task.column === 'BACKLOG'
      ? 'TODO'
      : task.column === 'TODO'
      ? 'DOING'
      : task.column === 'DOING'
      ? 'DONE'
      : null;

  const advanceLabel =
    task.column === 'BACKLOG'
      ? '→ To Do'
      : task.column === 'TODO'
      ? '▶ Start'
      : task.column === 'DOING'
      ? '✓ Done'
      : null;

  const handleQuickAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtaskTitle.trim() || !onAddSubtask) return;
    onAddSubtask(task.id, newSubtaskTitle.trim());
    setNewSubtaskTitle('');
    setIsAddingSubtask(false);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-dragging={isDragging || isOverlay}
      data-completed={isDone}
      className={`task-card group relative overflow-hidden bg-white border rounded-xl p-3 sm:p-3.5 flex flex-col transition-[box-shadow,border-color,background-color,opacity,translate] duration-200 shadow-xs hover:shadow-card-hover hover:border-violet-300 select-none before:absolute before:inset-y-0 before:left-0 before:w-1 before:transition-all before:duration-300 hover:before:w-1.5 ${impactAccent} ${
        isSelected
          ? 'ring-2 ring-rose-500 border-rose-400 bg-rose-50/40 dark:bg-rose-950/25 opacity-100'
          : isDone
          ? 'opacity-80 bg-slate-50/80 border-slate-200/70 before:bg-emerald-400'
          : isDragging
          ? 'opacity-25 border-2 border-dashed border-violet-400 bg-violet-50/40 shadow-none'
          : 'border-slate-200/90'
      } ${
        isOverlay ? 'ring-2 ring-purple-500 shadow-2xl shadow-purple-950/20 cursor-grabbing z-50' : 'cursor-pointer task-card-enter'
      }`}
      onClick={(e) => {
        if (isSelectionMode && onToggleSelect) {
          e.preventDefault();
          e.stopPropagation();
          onToggleSelect(task.id);
          return;
        }
        // Prevent modal opening when clicking action buttons
        if ((e.target as HTMLElement).closest('.no-card-click')) return;
        onEdit(task);
      }}
    >
      {isSelectionMode && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSelect?.(task.id);
          }}
          aria-label={isSelected ? `Deselect ${displayTitle}` : `Select ${displayTitle}`}
          className={`absolute top-2.5 right-2.5 z-10 w-5 h-5 rounded-md border flex items-center justify-center transition-all cursor-pointer ${
            isSelected
              ? 'bg-rose-600 border-rose-600 text-white shadow-xs'
              : 'bg-white/90 dark:bg-slate-800 border-slate-300 dark:border-slate-600 hover:border-rose-400'
          }`}
        >
          {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
        </button>
      )}
      {/* 1. Top: Priority, Recurrence & Streak Badges */}
      <div className="flex items-center gap-1 flex-wrap mb-1.5">
        <span
          className={`ui-chip max-w-24 font-bold uppercase font-mono ${priorityBadge.className}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${priorityBadge.dotColor}`} />
          {priorityBadge.label}
        </span>

        {task.impact === 'high' && (
          <span className="ui-chip max-w-28 bg-amber-50 text-amber-900 border-amber-300 font-bold inline-flex items-center gap-1 shadow-2xs">
            <span>🔥</span> High impact
          </span>
        )}

        {/* Recurrence & Streak Badges */}
        {task.recurrence && (
          <span
            title={`Recurring ${task.recurrence} habit (auto-resets in TODO)`}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80"
          >
            <span>↻</span>
            <span className="capitalize">{task.recurrence}</span>
          </span>
        )}

        {task.streak ? (
          <span
            title={`Current streak: ${task.streak} consecutive completions!`}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-950 border border-amber-300"
          >
            🔥 {task.streak}d
          </span>
        ) : null}

        {task.isTodayTop3 && (
          <span
            title="Selected for Today's Top 3 Focus"
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-900 border border-amber-300 select-none"
          >
            ⭐ Today
          </span>
        )}

        {task.tag && (
          <span className="ui-chip bg-slate-50 text-slate-600 border-slate-200/70" title={task.tag}>
            #{task.tag}
          </span>
        )}

        {task.focusMinutes ? (
          <span
            title={`Total deep focus logged: ${task.focusMinutes} minutes`}
            className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-violet-50 text-violet-700 border border-violet-200/70"
          >
            ⏱ {task.focusMinutes}m
          </span>
        ) : null}
      </div>

      {/* 2. Title & Checkbox (taking full card width) */}
      <div className="flex items-start gap-2 mb-1.5 w-full">
        {/* Quick Task Checkbox */}
        {!isOverlay && onToggleTaskDone ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleTaskDone(task.id);
            }}
            title={isDone ? 'Mark as incomplete' : 'Mark task done (✓)'}
            aria-label={isDone ? 'Mark as incomplete' : 'Mark task done'}
            className={`task-complete-button no-card-click w-5 h-5 rounded-full shrink-0 mt-0.5 flex items-center justify-center transition-all cursor-pointer group/check ${
              isDone
                ? 'bg-emerald-500 border-2 border-emerald-500 text-white shadow-xs hover:bg-emerald-600'
                : 'border-2 border-slate-300 hover:border-emerald-500 hover:bg-emerald-50 text-emerald-600'
            }`}
          >
            <Check
              className={`w-3 h-3 stroke-[2.8] transition-opacity ${
                isDone ? 'opacity-100' : 'opacity-0 group-hover/check:opacity-100'
              }`}
            />
          </button>
        ) : isDone ? (
          <div className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center shrink-0 mt-0.5 animate-pop-in">
            <Check className="w-3 h-3 text-emerald-600 stroke-[3]" />
          </div>
        ) : null}

        <h3
          className={`text-sm font-semibold leading-snug tracking-[-0.01em] text-slate-950 flex-1 min-w-0 ${
            isDone ? 'line-through text-slate-400 font-normal' : ''
          }`}
        >
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onEdit(task);
            }}
            className="text-left w-full cursor-pointer rounded-sm hover:text-purple-700 transition-colors break-words"
          >
            {displayTitle}
          </button>
        </h3>
      </div>

      {/* 3. Description Preview (if any) */}
      {task.description && (
        <p className="text-xs text-slate-500 line-clamp-2 mb-2 font-normal leading-relaxed">
          {task.description}
        </p>
      )}

      {/* Outcome / Result snippet if present */}
      {isDone && task.result && (
        <p className="text-[11px] text-emerald-800 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-200/70 line-clamp-1 mb-2 font-semibold">
          ✓ {task.result}
        </p>
      )}

      {/* Checklist / Subtasks Section directly on the card */}
      {totalSubtasks > 0 && (
        <div className="my-1.5 pt-1.5 border-t border-slate-100/90 no-card-click">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
              <CheckSquare className="w-3.5 h-3.5 text-purple-600" />
              <span>Checklist</span>
            </span>
            <span
              className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full font-bold ${
                completedSubtasks === totalSubtasks
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {completedSubtasks}/{totalSubtasks} done
            </span>
          </div>

          <div className="space-y-1">
            {visibleSubtasks.map((st) => (
              <div
                key={st.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSubtask?.(task.id, st.id);
                }}
                className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer group/item ${
                  st.completed
                    ? 'bg-emerald-50/50 text-slate-400 line-through'
                    : 'bg-slate-50/80 hover:bg-purple-50/70 text-slate-700 hover:text-purple-950'
                }`}
              >
                <div
                  className={`w-3.5 h-3.5 rounded flex items-center justify-center shrink-0 border transition-all ${
                    st.completed
                      ? 'bg-emerald-500 border-emerald-500 text-white shadow-2xs'
                      : 'border-slate-300 bg-white group-hover/item:border-purple-500'
                  }`}
                >
                  {st.completed && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </div>
                <span className="flex-1 min-w-0 truncate">{st.title}</span>
                {onDeleteSubtask && !isOverlay && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSubtask(task.id, st.id);
                    }}
                    title="Remove item"
                    className="opacity-0 group-hover/item:opacity-100 p-0.5 text-slate-400 hover:text-rose-600 transition-opacity cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* If more than 3 subtasks, toggle to view all */}
          {totalSubtasks > 3 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowAllSubtasks((prev) => !prev);
              }}
              className="mt-1 text-[11px] font-semibold text-purple-600 hover:text-purple-800 cursor-pointer"
            >
              {showAllSubtasks ? 'Show fewer items' : `+${totalSubtasks - 3} more items`}
            </button>
          )}

          {/* Celebratory banner if all items are done and task is not in DONE */}
          {completedSubtasks === totalSubtasks && totalSubtasks > 0 && !isDone && onToggleTaskDone && (
            <div className="mt-2 p-1.5 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between gap-1 text-[11px] animate-pop-in">
              <span className="text-emerald-800 font-bold flex items-center gap-1">
                <span>🎉</span> All items done!
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleTaskDone(task.id);
                }}
                className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded text-[10px] cursor-pointer transition-all active:scale-95 shadow-2xs"
              >
                Mark Done ✓
              </button>
            </div>
          )}
        </div>
      )}

      {/* Quick Add Checklist Item Form or Button */}
      {!isOverlay && !isDone && onAddSubtask && (
        isAddingSubtask ? (
          <form
            onSubmit={handleQuickAddSubtask}
            onClick={(e) => e.stopPropagation()}
            className="my-1.5 flex items-center gap-1.5 no-card-click"
          >
            <input
              type="text"
              autoFocus
              value={newSubtaskTitle}
              onChange={(e) => setNewSubtaskTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setIsAddingSubtask(false);
                }
              }}
              placeholder="Add checklist item..."
              className="flex-1 px-2.5 py-1 text-xs bg-slate-50 border border-purple-400 rounded-lg focus:outline-none focus:bg-white text-slate-800"
            />
            <button
              type="submit"
              className="px-2 py-1 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-lg cursor-pointer transition-colors"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => setIsAddingSubtask(false)}
              className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsAddingSubtask(true);
            }}
            className="text-[11px] text-purple-600 hover:text-purple-800 flex items-center gap-1 my-1 cursor-pointer no-card-click w-fit font-semibold opacity-80 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity"
          >
            <Plus className="w-3 h-3" /> Add item
          </button>
        )
      )}

      {/* 4. Bottom Row: Metadata (Left) + Actions & Drag Handle (Right) */}
      <div className="flex items-center justify-between gap-1.5 pt-1.5 mt-1 border-t border-slate-100/90 text-[11px] text-slate-500">
        {/* Left: Due Date, Completion, Subtasks Progress */}
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          {!isDone && dueInfo && (
            <div
              className={`flex items-center gap-1 font-medium ${
                dueInfo.isOverdue
                  ? 'text-rose-600 font-semibold'
                  : dueInfo.isToday
                  ? 'text-purple-700 font-semibold'
                  : 'text-slate-500'
              }`}
            >
              <Calendar className="w-3 h-3 shrink-0" />
              <span>{dueInfo.text}</span>
            </div>
          )}

          {isDone && (
            <div className="flex items-center gap-1 font-semibold text-purple-700">
              <Check className="w-3 h-3" />
              <span>Completed {completedDate}</span>
            </div>
          )}

          {totalSubtasks > 0 && (
            <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-500">
              <div className="w-10 sm:w-12 h-1.5 bg-slate-200/80 rounded-full overflow-hidden shrink-0">
                <div
                  className={`h-full rounded-full transition-all duration-500 ease-out ${completedSubtasks === totalSubtasks ? 'bg-emerald-500' : 'progress-shimmer'}`}
                  style={{ width: `${Math.round((completedSubtasks / totalSubtasks) * 100)}%` }}
                />
              </div>
              <span className={completedSubtasks === totalSubtasks ? 'text-emerald-600 font-bold' : ''}>
                {completedSubtasks}/{totalSubtasks}
              </span>
            </div>
          )}
        </div>

        {/* Right: Actions (Advance, Focus, Delete, Drag Handle) — hover on desktop, always visible on touch or while confirming delete */}
        <div
          className={`flex items-center gap-1 no-card-click shrink-0 transition-opacity ${
            confirmDelete
              ? 'opacity-100'
              : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100'
          }`}
        >
          {confirmDelete && onDelete && !isOverlay ? (
            <div
              className="flex items-center gap-1 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 rounded-xl px-1.5 py-0.5 animate-in fade-in duration-100"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => {
                  onDelete(task.id);
                  setConfirmDelete(false);
                }}
                className="px-2 py-0.5 text-[11px] font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-lg cursor-pointer transition-colors"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <>
              {/* Quick Column Advance for Mobile / Touch / Hover */}
              {onAdvance && nextColumn && !isOverlay && !isDone && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onAdvance(task.id, nextColumn);
                  }}
                  title={`Advance to ${advanceLabel}`}
                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold text-violet-700 hover:text-violet-900 bg-violet-50 hover:bg-violet-100 border border-violet-200/90 rounded-lg transition-all cursor-pointer active:scale-95"
                >
                  <span>{advanceLabel}</span>
                </button>
              )}

              {/* Focus Mode Button */}
              {!isDone && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onFocus(task);
                  }}
                  title="Start 25m Focus Session"
                  className={`group/focus flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-bold rounded-md transition-all cursor-pointer active:scale-95 ${
                    task.column === 'DOING'
                      ? 'text-white bg-violet-600 hover:bg-violet-700 border border-violet-600'
                      : 'text-violet-800 bg-white hover:bg-violet-50 border border-violet-200'
                  }`}
                >
                  <Play className="w-3 h-3 fill-current transition-transform group-hover/focus:scale-110" />
                  <span>Focus</span>
                </button>
              )}

              {/* Today's Top 3 Star Toggle */}
              {onToggleToday && !isOverlay && !isDone && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleToday(task.id);
                  }}
                  title={task.isTodayTop3 ? 'Remove from Today Focus' : 'Pin to Today Focus'}
                  aria-label={task.isTodayTop3 ? 'Remove from Today Focus' : 'Pin to Today Focus'}
                  aria-pressed={Boolean(task.isTodayTop3)}
                  className={`p-1 rounded-md transition-colors cursor-pointer ${
                    task.isTodayTop3
                      ? 'text-amber-500 bg-amber-50 hover:bg-amber-100'
                      : 'text-slate-400 hover:text-amber-500 hover:bg-amber-50/70'
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${task.isTodayTop3 ? 'fill-amber-400' : ''}`} />
                </button>
              )}

              {/* Delete Task Button */}
              {onDelete && !isOverlay && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setConfirmDelete(true);
                  }}
                  title="Delete task"
                  aria-label="Delete task"
                  className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}

              {/* Drag Handle */}
              {!isOverlay && (
                <div
                  {...attributes}
                  {...listeners}
                  title="Drag to reorder"
                  className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 active:bg-violet-100 active:text-violet-700 rounded cursor-grab active:cursor-grabbing transition-colors touch-none min-h-[26px] min-w-[26px] flex items-center justify-center"
                >
                  <GripVertical className="w-3.5 h-3.5" />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export const TaskCard = memo(TaskCardComponent);
