import React, { useMemo, useState } from 'react';
import { Task } from '../../types/task';
import {
  Target,
  Zap,
  Play,
  CheckCircle2,
  Calendar,
  Sparkles,
  Star,
  Plus,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { getPriorityBadgeClasses } from '../../utils/helpers';

interface ParetoPageProps {
  tasks: Task[];
  onStartFocus: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onMarkAsDone: (task: Task) => void;
  onToggleTodayTop3: (taskId: string) => void;
  onNewTask: () => void;
  onOpenReview: () => void;
}

export const ParetoPage: React.FC<ParetoPageProps> = ({
  tasks,
  onStartFocus,
  onEditTask,
  onMarkAsDone,
  onToggleTodayTop3,
  onNewTask,
  onOpenReview,
}) => {
  const [filterMode, setFilterMode] = useState<'active' | 'all' | 'done'>('active');

  // Filter tasks
  const filteredTasks = useMemo(() => {
    const unarchived = tasks.filter((t) => !t.archived);
    if (filterMode === 'active') {
      return unarchived.filter((t) => t.column !== 'DONE');
    }
    if (filterMode === 'done') {
      return unarchived.filter((t) => t.column === 'DONE');
    }
    return unarchived;
  }, [tasks, filterMode]);

  // Sorter: DOING > TODO > BACKLOG > High Priority > Due date
  const sortTasks = (taskList: Task[]) => {
    const columnWeight = { DOING: 3, TODO: 2, BACKLOG: 1, DONE: 0 };
    const priorityWeight = { high: 3, medium: 2, low: 1 };

    return [...taskList].sort((a, b) => {
      if (a.column !== b.column) {
        return (columnWeight[b.column] || 0) - (columnWeight[a.column] || 0);
      }
      if (a.priority !== b.priority) {
        return (priorityWeight[b.priority] || 0) - (priorityWeight[a.priority] || 0);
      }
      if (a.dueDate && b.dueDate) {
        return a.dueDate.localeCompare(b.dueDate);
      }
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return b.createdAt - a.createdAt;
    });
  };

  const highImpactTasks = useMemo(() => {
    return sortTasks(filteredTasks.filter((t) => t.impact === 'high'));
  }, [filteredTasks]);

  const mediumImpactTasks = useMemo(() => {
    return sortTasks(filteredTasks.filter((t) => t.impact === 'medium'));
  }, [filteredTasks]);

  const lowImpactTasks = useMemo(() => {
    return sortTasks(filteredTasks.filter((t) => !t.impact || t.impact === 'low'));
  }, [filteredTasks]);

  // Overall 80/20 Ratio Calculation
  const stats = useMemo(() => {
    const completed = tasks.filter((t) => t.column === 'DONE' && !t.archived);
    const completedHigh = completed.filter((t) => t.impact === 'high');
    const ratio = completed.length > 0 ? Math.round((completedHigh.length / completed.length) * 100) : 0;

    const activeHigh = tasks.filter((t) => t.impact === 'high' && t.column !== 'DONE' && !t.archived).length;
    const activeTotal = tasks.filter((t) => t.column !== 'DONE' && !t.archived).length;

    return {
      completedTotal: completed.length,
      completedHigh: completedHigh.length,
      ratio,
      activeHigh,
      activeTotal,
    };
  }, [tasks]);

  const renderTaskCard = (task: Task) => {
    const isDone = task.column === 'DONE';
    const isHigh = task.impact === 'high';

    return (
      <div
        key={task.id}
        className={`group p-4 rounded-2xl border transition-all flex flex-col justify-between ${
          isDone
            ? 'bg-slate-50 border-slate-200 opacity-75'
            : isHigh
            ? 'bg-white border-amber-300 shadow-xs hover:shadow-md hover:border-amber-400'
            : 'bg-white border-slate-200 hover:border-slate-300 shadow-xs'
        }`}
      >
        <div>
          {/* Header Badges */}
          <div className="flex items-center justify-between mb-2 gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              {isHigh && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
                  🔥 High Impact
                </span>
              )}
              {task.impact === 'medium' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-50 text-blue-900 border border-blue-200">
                  ⚡ Med Impact
                </span>
              )}
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                {task.column}
              </span>
              <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${getPriorityBadgeClasses(task.priority)}`}>
                {task.priority}
              </span>
            </div>

            {task.isTodayTop3 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 rounded-md">
                ⭐ Today
              </span>
            )}
          </div>

          {/* Title */}
          <h3
            onClick={() => onEditTask(task)}
            className={`text-sm sm:text-base font-bold text-slate-900 hover:text-purple-600 transition-colors cursor-pointer leading-snug ${
              isDone ? 'line-through text-slate-500' : ''
            }`}
          >
            {task.title}
          </h3>

          {/* Description */}
          {task.description && (
            <p className="text-xs text-slate-500 line-clamp-2 mt-1">
              {task.description}
            </p>
          )}

          {/* Why it matters */}
          {task.why && (
            <div className="mt-2 text-xs text-slate-700 bg-slate-50/80 p-2 rounded-xl border border-slate-150">
              <span className="font-bold text-slate-900">Why it matters: </span>
              <span>{task.why}</span>
            </div>
          )}

          {/* Expected Outcome */}
          {task.expectedOutcome && (
            <div className="mt-1.5 text-xs text-purple-950 bg-purple-50/80 p-2 rounded-xl border border-purple-100 flex items-start gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-purple-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-purple-900">Expected Outcome: </span>
                <span>{task.expectedOutcome}</span>
              </div>
            </div>
          )}

          {/* Result (if Done) */}
          {isDone && task.result && (
            <div className="mt-1.5 text-xs text-emerald-950 bg-emerald-50/80 p-2 rounded-xl border border-emerald-200">
              <span className="font-bold text-emerald-900">✓ Actual Result: </span>
              <span>{task.result}</span>
            </div>
          )}

          {/* Metadata chips */}
          <div className="flex flex-wrap items-center gap-2 mt-3 text-[11px] text-slate-500">
            {task.tag && (
              <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-medium">
                #{task.tag}
              </span>
            )}
            {task.dueDate && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {task.dueDate}
              </span>
            )}
            {task.focusMinutes ? (
              <span className="font-semibold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded">
                ⏱ {task.focusMinutes}m
              </span>
            ) : null}
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center justify-between gap-2 pt-3 mt-3 border-t border-slate-100">
          <div className="flex items-center gap-1">
            <button
              onClick={() => onToggleTodayTop3(task.id)}
              className={`p-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                task.isTodayTop3
                  ? 'bg-purple-100 text-purple-800 border-purple-300'
                  : 'bg-white hover:bg-slate-100 text-slate-600 border-slate-200'
              }`}
              title={task.isTodayTop3 ? 'Remove from Today Top 3' : 'Add to Today Top 3'}
            >
              <Star className={`w-3.5 h-3.5 ${task.isTodayTop3 ? 'fill-purple-600 text-purple-600' : ''}`} />
            </button>
          </div>

          <div className="flex items-center gap-2">
            {!isDone ? (
              <>
                <button
                  onClick={() => onStartFocus(task)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-2xs active:scale-95 transition-all cursor-pointer"
                >
                  <Play className="w-3 h-3 fill-white" />
                  <span>Focus</span>
                </button>
                <button
                  onClick={() => onMarkAsDone(task)}
                  title="Mark as Done"
                  className="p-1.5 border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 text-slate-500 hover:text-emerald-700 rounded-xl transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                </button>
              </>
            ) : (
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg">
                ✓ Completed
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* 80/20 Hero Header */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-linear-to-bl from-amber-100/50 via-purple-50/40 to-transparent rounded-full pointer-events-none blur-2xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-50 border border-amber-200 text-amber-900 rounded-full text-xs font-bold mb-3 shadow-2xs">
              <Target className="w-3.5 h-3.5 text-amber-600" />
              <span>Pareto Principle Execution</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              🎯 80/20 Focus
            </h1>

            <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
              "Which few tasks will create the biggest results?"
            </p>

            <p className="text-xs text-slate-400 mt-1">
              Focus on the vital few high-impact tasks. Cut through busy work and drive real outcomes.
            </p>
          </div>

          {/* Quick Metrics Badge */}
          <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 sm:p-5 shrink-0 flex flex-col gap-2 min-w-[220px]">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>High-Impact Ratio</span>
              <TrendingUp className="w-4 h-4 text-amber-600" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900">{stats.ratio}%</span>
              <span className="text-xs font-semibold text-slate-500">of finished work</span>
            </div>
            <div className="text-[11px] text-slate-500">
              🔥 <span className="font-bold text-slate-800">{stats.activeHigh}</span> high-impact active / {stats.activeTotal} total
            </div>

            <button
              onClick={onOpenReview}
              className="mt-1 inline-flex items-center justify-between text-xs font-bold text-purple-700 hover:text-purple-900 hover:underline pt-2 border-t border-slate-200"
            >
              <span>Weekly Value Audit</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Filter and Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl w-fit">
          <button
            onClick={() => setFilterMode('active')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              filterMode === 'active'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Active Work
          </button>
          <button
            onClick={() => setFilterMode('all')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              filterMode === 'all'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Work
          </button>
          <button
            onClick={() => setFilterMode('done')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              filterMode === 'done'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Completed
          </button>
        </div>

        <button
          onClick={onNewTask}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-xs active:scale-95 transition-all cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New High Impact Task</span>
        </button>
      </div>

      {/* Section 1: 🔥 High Impact Work */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-amber-500 animate-pulse" />
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
              🔥 High Impact Work ({highImpactTasks.length})
            </h2>
          </div>
          <span className="text-xs text-amber-800 font-semibold bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
            Top 20% Leverage
          </span>
        </div>

        {highImpactTasks.length === 0 ? (
          <div className="p-8 text-center bg-white border border-dashed border-amber-200 rounded-3xl">
            <Target className="w-8 h-8 text-amber-400 mx-auto mb-2" />
            <h3 className="text-xs font-bold text-slate-700">No high impact tasks yet</h3>
            <p className="text-[11px] text-slate-500 mt-1 max-w-md mx-auto">
              Ask yourself: "What 1-2 tasks would make everything else easier or unnecessary?"
            </p>
            <button
              onClick={onNewTask}
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 rounded-xl transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create High-Impact Task</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {highImpactTasks.map(renderTaskCard)}
          </div>
        )}
      </div>

      {/* Section 2: ⚡ Medium Impact Work */}
      {mediumImpactTasks.length > 0 && (
        <div className="space-y-3 pt-4 border-t border-slate-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                ⚡ Medium Impact Supporting Work ({mediumImpactTasks.length})
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {mediumImpactTasks.map(renderTaskCard)}
          </div>
        </div>
      )}

      {/* Section 3: ○ Low Impact / Maintenance Work */}
      {lowImpactTasks.length > 0 && filterMode !== 'done' && (
        <div className="space-y-3 pt-4 border-t border-slate-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-400">○</span>
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600">
                Low Impact / Routine Maintenance ({lowImpactTasks.length})
              </h2>
            </div>
            <span className="text-xs text-slate-400">Batch or automate when possible</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {lowImpactTasks.map(renderTaskCard)}
          </div>
        </div>
      )}
    </div>
  );
};
