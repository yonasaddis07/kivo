import React, { useMemo } from 'react';
import { Task } from '../types/task';
import { getPriorityBadge, formatDueDate } from '../utils/helpers';
import {
  X,
  Target,
  Zap,
  Play,
  CheckCircle2,
  Calendar,
  Sparkles,
  ArrowRight,
  Plus,
  BarChart2,
} from 'lucide-react';

interface ParetoFocusModalProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: Task[];
  onStartFocus: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onMarkAsDone: (task: Task) => void;
  onNewTask: () => void;
  onOpenReview: () => void;
}

export const ParetoFocusModal: React.FC<ParetoFocusModalProps> = ({
  isOpen,
  onClose,
  tasks,
  onStartFocus,
  onEditTask,
  onMarkAsDone,
  onNewTask,
  onOpenReview,
}) => {
  // Filter active tasks (exclude DONE)
  const activeTasks = useMemo(() => {
    return tasks.filter((t) => t.column !== 'DONE');
  }, [tasks]);

  // Sort helper: DOING (0), TODO (1), BACKLOG (2), then priority high(0) > med(1) > low(2), then dueDate
  const sortComparator = (a: Task, b: Task) => {
    const colOrder: Record<string, number> = { DOING: 0, TODO: 1, BACKLOG: 2 };
    const prioOrder: Record<string, number> = { high: 0, medium: 1, low: 2 };

    const colDiff = (colOrder[a.column] ?? 3) - (colOrder[b.column] ?? 3);
    if (colDiff !== 0) return colDiff;

    const prioDiff = (prioOrder[a.priority] ?? 3) - (prioOrder[b.priority] ?? 3);
    if (prioDiff !== 0) return prioDiff;

    if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
    if (a.dueDate) return -1;
    if (b.dueDate) return 1;

    return a.order - b.order;
  };

  const highImpactTasks = useMemo(() => {
    return activeTasks.filter((t) => t.impact === 'high').sort(sortComparator);
  }, [activeTasks]);

  const mediumImpactTasks = useMemo(() => {
    return activeTasks.filter((t) => t.impact === 'medium').sort(sortComparator);
  }, [activeTasks]);

  const otherActiveTasks = useMemo(() => {
    return activeTasks.filter((t) => !t.impact || t.impact === 'low').sort(sortComparator);
  }, [activeTasks]);

  const completedHighImpactCount = useMemo(() => {
    return tasks.filter((t) => t.impact === 'high' && t.column === 'DONE').length;
  }, [tasks]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/50 backdrop-blur-sm overflow-y-auto">
      <div
        className="relative w-full max-w-2xl bg-white border border-amber-200/90 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden my-6 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-amber-100 bg-gradient-to-r from-amber-50/80 via-white to-purple-50/50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 shadow-2xs">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 font-sans tracking-tight">
                  🎯 80/20 Focus
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                  Pareto System
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Focus on the few things that matter most.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenReview}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-xl transition-all cursor-pointer"
            >
              <BarChart2 className="w-3.5 h-3.5" />
              <span>Weekly Review</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Core Question Guiding Banner */}
        <div className="px-6 py-2.5 bg-amber-50/50 border-b border-amber-100/60 flex items-center justify-between gap-3 text-xs text-amber-900 shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
            <span className="italic font-medium">
              &ldquo;If you could only finish 1–3 things today, which would create the biggest results?&rdquo;
            </span>
          </div>
          {completedHighImpactCount > 0 && (
            <span className="hidden md:inline-block px-2 py-0.5 rounded bg-amber-100/80 text-amber-800 text-[11px] font-bold font-mono shrink-0">
              {completedHighImpactCount} High Impact Done 🎉
            </span>
          )}
        </div>

        {/* Task Lists Body - Scrollable */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* 1. HIGH IMPACT SECTION */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5 font-mono">
                  🔥 HIGH IMPACT
                </h3>
                <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 font-mono">
                  {highImpactTasks.length} {highImpactTasks.length === 1 ? 'task' : 'tasks'}
                </span>
              </div>
              <span className="text-[11px] text-slate-400 font-medium hidden sm:inline">
                Top 20% high-leverage activities
              </span>
            </div>

            {highImpactTasks.length === 0 ? (
              <div className="p-5 rounded-2xl bg-amber-50/40 border border-dashed border-amber-300 text-center space-y-2">
                <p className="text-xs text-slate-600 font-medium">
                  No active high-impact tasks right now.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNewTask();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-amber-900 bg-amber-200/80 hover:bg-amber-300 rounded-xl transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add a High Impact Task</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {highImpactTasks.map((task) => {
                  const priorityBadge = getPriorityBadge(task.priority);
                  const dueInfo = formatDueDate(task.dueDate);
                  const isDoing = task.column === 'DOING';

                  return (
                    <div
                      key={task.id}
                      className={`p-3.5 rounded-2xl border transition-all shadow-2xs hover:shadow-xs group ${
                        isDoing
                          ? 'bg-amber-50/60 border-amber-300 ring-1 ring-amber-300/40'
                          : 'bg-white border-slate-200/90 hover:border-amber-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 flex-1 min-w-0">
                          {/* Quick Done Checkbox */}
                          <button
                            type="button"
                            onClick={() => onMarkAsDone(task)}
                            title="Mark as complete"
                            className="mt-0.5 text-slate-300 hover:text-emerald-600 transition-colors cursor-pointer shrink-0"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>

                          <div className="flex-1 min-w-0">
                            {/* Title & Column Badge */}
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4
                                onClick={() => {
                                  onClose();
                                  onEditTask(task);
                                }}
                                className="text-sm font-bold text-slate-900 hover:text-purple-700 cursor-pointer leading-snug tracking-tight"
                              >
                                {task.title}
                              </h4>
                              <span
                                className={`px-1.5 py-0.2 rounded text-[10px] font-bold font-mono uppercase ${
                                  isDoing
                                    ? 'bg-purple-100 text-purple-800 border border-purple-300 animate-pulse'
                                    : task.column === 'TODO'
                                    ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                    : 'bg-slate-100 text-slate-700 border border-slate-200'
                                }`}
                              >
                                {task.column}
                              </span>
                            </div>

                            {/* Why & Expected Outcome Visual Connectors */}
                            {(task.why || task.expectedOutcome) && (
                              <div className="mt-1.5 space-y-1 text-xs">
                                {task.why && (
                                  <div className="flex items-start gap-1.5 text-amber-900 font-medium bg-amber-100/50 px-2 py-1 rounded-lg">
                                    <span className="text-amber-600 font-bold shrink-0">→ Why:</span>
                                    <span className="leading-relaxed">{task.why}</span>
                                  </div>
                                )}
                                {task.expectedOutcome && (
                                  <div className="flex items-start gap-1.5 text-blue-900 font-medium bg-blue-50/70 px-2 py-1 rounded-lg">
                                    <span className="text-blue-600 font-bold shrink-0">→ Outcome:</span>
                                    <span className="leading-relaxed">{task.expectedOutcome}</span>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Priority, Tag, Due Date */}
                            <div className="flex items-center gap-2 mt-2 flex-wrap text-[11px]">
                              <span
                                className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded font-bold border uppercase font-mono ${priorityBadge.className}`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${priorityBadge.dotColor}`} />
                                {priorityBadge.label}
                              </span>

                              {task.tag && (
                                <span className="px-1.5 py-0.2 rounded font-medium bg-slate-50 text-slate-600 border border-slate-200">
                                  #{task.tag}
                                </span>
                              )}

                              {dueInfo && (
                                <span
                                  className={`inline-flex items-center gap-1 font-medium ${
                                    dueInfo.isOverdue
                                      ? 'text-rose-600 font-bold'
                                      : dueInfo.isToday
                                      ? 'text-purple-700 font-bold'
                                      : 'text-slate-500'
                                  }`}
                                >
                                  <Calendar className="w-3 h-3" />
                                  {dueInfo.text}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Direct Start Focus Action */}
                        <div className="shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onStartFocus(task);
                            }}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 rounded-xl shadow-xs hover:shadow-sm active:scale-95 transition-all cursor-pointer group-hover:scale-105"
                          >
                            <Play className="w-3 h-3 fill-white" />
                            <span>Start Focus</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2. MEDIUM IMPACT SECTION */}
          {mediumImpactTasks.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5 font-mono">
                  <Zap className="w-3.5 h-3.5 text-blue-500" />
                  MEDIUM IMPACT
                </h3>
                <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200 font-mono">
                  {mediumImpactTasks.length}
                </span>
              </div>

              <div className="space-y-2">
                {mediumImpactTasks.map((task) => (
                  <div
                    key={task.id}
                    className="p-3 rounded-xl bg-slate-50/70 border border-slate-200 hover:border-slate-300 transition-all flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5 flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => onMarkAsDone(task)}
                        title="Mark as complete"
                        className="text-slate-300 hover:text-emerald-600 transition-colors cursor-pointer shrink-0"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                      <div className="flex-1 min-w-0">
                        <span
                          onClick={() => {
                            onClose();
                            onEditTask(task);
                          }}
                          className="font-semibold text-slate-800 hover:text-purple-700 cursor-pointer truncate block"
                        >
                          {task.title}
                        </span>
                        {task.expectedOutcome && (
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            → Outcome: {task.expectedOutcome}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onStartFocus(task);
                      }}
                      className="px-2.5 py-1 text-[11px] font-semibold text-purple-700 hover:text-purple-900 bg-purple-50 hover:bg-purple-100 rounded-lg border border-purple-200 transition-colors cursor-pointer shrink-0"
                    >
                      Focus
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. Other Active Tasks (Compact preview) */}
          {otherActiveTasks.length > 0 && (
            <div className="pt-2 border-t border-slate-100 text-xs text-slate-500">
              <div className="flex items-center justify-between">
                <span>Other active tasks ({otherActiveTasks.length} unrated or low-impact)</span>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                  }}
                  className="text-purple-600 hover:text-purple-800 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <span>View Board</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-3.5 border-t border-slate-200 bg-slate-50 shrink-0">
          <button
            type="button"
            onClick={onOpenReview}
            className="text-xs font-semibold text-purple-700 hover:text-purple-900 flex items-center gap-1.5 cursor-pointer sm:hidden"
          >
            <BarChart2 className="w-3.5 h-3.5" />
            <span>80/20 Weekly Review</span>
          </button>
          <div className="hidden sm:block text-xs text-slate-500 font-mono">
            Do less · Do what matters · Finish it
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl transition-all cursor-pointer"
          >
            Close Focus Panel
          </button>
        </div>
      </div>
    </div>
  );
};
