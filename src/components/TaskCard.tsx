import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Task } from '../types/task';
import { getPriorityBadge, formatDueDate } from '../utils/helpers';
import { Calendar, CheckSquare, Play, GripVertical, Trash2, Check, Smartphone } from 'lucide-react';
import { notificationService } from '../services/notificationService';

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onFocus: (task: Task) => void;
  onDelete?: (taskId: string) => void;
  isOverlay?: boolean;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  onEdit,
  onFocus,
  onDelete,
  isOverlay = false,
}) => {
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
    disabled: isOverlay,
  });

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  };

  const isDone = task.column === 'DONE';
  const priorityBadge = getPriorityBadge(task.priority);
  const dueInfo = formatDueDate(task.dueDate);
  const totalSubtasks = task.subtasks?.length || 0;
  const completedSubtasks = task.subtasks?.filter((st) => st.completed).length || 0;

  const [isSendingPhone, setIsSendingPhone] = React.useState(false);
  const [sentPhone, setSentPhone] = React.useState(false);

  const handleQuickSendToPhone = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isSendingPhone) return;
    setIsSendingPhone(true);
    const res = await notificationService.sendTaskToPhone(task);
    setIsSendingPhone(false);
    if (res.success) {
      setSentPhone(true);
      setTimeout(() => setSentPhone(false), 2000);
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group relative bg-white border rounded-2xl p-3.5 transition-all duration-150 shadow-2xs hover:shadow-xs hover:border-purple-200 select-none ${
        isDone
          ? 'opacity-75 bg-slate-50/60 border-slate-200/70'
          : 'border-slate-200/80'
      } ${
        isOverlay ? 'ring-2 ring-purple-500 shadow-lg scale-105 cursor-grabbing z-50' : 'cursor-pointer'
      }`}
      onClick={(e) => {
        // Prevent modal opening when clicking action buttons
        if ((e.target as HTMLElement).closest('.no-card-click')) return;
        onEdit(task);
      }}
    >
      {/* Top: Title & Hover Actions */}
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <div className="flex items-start gap-1.5 flex-1 min-w-0">
          {isDone && (
            <div className="w-4 h-4 rounded-full bg-emerald-100 flex items-center justify-center shrink-0 mt-0.5">
              <Check className="w-2.5 h-2.5 text-emerald-600 stroke-[3]" />
            </div>
          )}
          {task.impact === 'high' && (
            <span
              title="80/20 High Impact Task"
              className="inline-flex items-center text-xs shrink-0 select-none cursor-help"
            >
              🔥
            </span>
          )}
          <h3
            className={`text-xs font-semibold leading-snug tracking-tight text-slate-900 line-clamp-2 ${
              isDone ? 'line-through text-slate-400 font-normal' : ''
            }`}
          >
            {task.title}
          </h3>
        </div>

        {/* Hover Secondary Actions */}
        <div className="flex items-center gap-0.5 no-card-click opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          {/* Send to Phone Quick Action */}
          {!isOverlay && (
            <button
              onClick={handleQuickSendToPhone}
              disabled={isSendingPhone}
              title={sentPhone ? 'Sent to Phone! 📱' : 'Send to Phone (Telegram)'}
              aria-label="Send to phone"
              className={`p-1 rounded transition-colors cursor-pointer ${
                sentPhone
                  ? 'text-emerald-600 bg-emerald-50'
                  : 'text-slate-300 hover:text-purple-600 hover:bg-purple-50'
              }`}
            >
              {sentPhone ? <Check className="w-3 h-3 text-emerald-600" /> : <Smartphone className="w-3 h-3" />}
            </button>
          )}

          {onDelete && !isOverlay && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(task.id);
              }}
              title="Delete task"
              aria-label="Delete task"
              className="p-1 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}

          {!isOverlay && (
            <div
              {...attributes}
              {...listeners}
              title="Drag to reorder"
              className="p-1 text-slate-300 hover:text-slate-600 hover:bg-slate-100 rounded cursor-grab active:cursor-grabbing transition-colors"
            >
              <GripVertical className="w-3 h-3" />
            </div>
          )}
        </div>
      </div>

      {/* Description Preview (if any) */}
      {task.description && (
        <p className="text-[11px] text-slate-500 line-clamp-2 mb-2 font-normal leading-relaxed">
          {task.description}
        </p>
      )}

      {/* Outcome / Result snippet if present */}
      {isDone && task.result && (
        <p className="text-[11px] text-emerald-700 bg-emerald-50/80 px-2 py-0.5 rounded-md border border-emerald-200/60 line-clamp-1 mb-2 font-medium">
          ✓ {task.result}
        </p>
      )}

      {/* Middle: Priority, Recurrence & Streak Badges */}
      <div className="flex items-center gap-1.5 flex-wrap my-1.5">
        <span
          className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-bold border tracking-wider uppercase font-mono ${priorityBadge.className}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${priorityBadge.dotColor}`} />
          {priorityBadge.label}
        </span>

        {/* Recurrence & Streak Badges */}
        {task.recurrence && (
          <span
            title={`Recurring ${task.recurrence} habit (auto-resets in TODO)`}
            className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80"
          >
            <span>↻</span>
            <span className="capitalize">{task.recurrence}</span>
          </span>
        )}

        {task.streak ? (
          <span
            title={`Current streak: ${task.streak} consecutive completions!`}
            className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-100 text-amber-950 border border-amber-300"
          >
            🔥 {task.streak}d
          </span>
        ) : null}

        {task.isTodayTop3 && (
          <span
            title="Selected for Today's Top 3 Focus"
            className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-50 text-amber-900 border border-amber-300 select-none"
          >
            ⭐ Today
          </span>
        )}

        {task.tag && (
          <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-medium bg-slate-50 text-slate-600 border border-slate-200/70 max-w-[120px] truncate">
            {task.tag}
          </span>
        )}

        {task.focusMinutes ? (
          <span
            title={`Total deep focus logged: ${task.focusMinutes} minutes`}
            className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200/60"
          >
            ⏱ {task.focusMinutes}m
          </span>
        ) : null}
      </div>

      {/* Bottom: Due Date, Subtasks Progress, Focus Button */}
      <div className="flex items-center justify-between gap-2 pt-1.5 mt-1 border-t border-slate-100/90 text-[11px] text-slate-400">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          {dueInfo && (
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

          {totalSubtasks > 0 && (
            <div className="flex items-center gap-1 font-mono text-[10px] text-slate-500">
              <CheckSquare className="w-3 h-3 text-slate-400" />
              <span className={completedSubtasks === totalSubtasks ? 'text-emerald-600 font-bold' : ''}>
                {completedSubtasks}/{totalSubtasks}
              </span>
            </div>
          )}
        </div>

        {/* Focus Mode Button (kept visible as core feature) */}
        {!isDone && (
          <div className="no-card-click shrink-0">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onFocus(task);
              }}
              title="Start 25m Focus Session"
              className="flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-medium text-purple-800 bg-purple-50 hover:bg-purple-100/80 border border-purple-200/80 rounded transition-colors cursor-pointer"
            >
              <Play className="w-2.5 h-2.5 fill-purple-600 text-purple-600" />
              <span>Focus</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

