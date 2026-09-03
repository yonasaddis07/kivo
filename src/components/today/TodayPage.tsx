import React, { useMemo } from 'react';
import { Task } from '../../types/task';
import {
  Star,
  Play,
  CheckCircle2,
  Plus,
  ArrowUp,
  ArrowDown,
  X,
  Target,
  Sparkles,
  Calendar,
  Layers,
  Smartphone,
} from 'lucide-react';
import { getPriorityBadgeClasses } from '../../utils/helpers';
import { notificationService } from '../../services/notificationService';

interface TodayPageProps {
  tasks: Task[];
  onStartFocus: (task: Task) => void;
  onMarkAsDone: (task: Task) => void;
  onToggleTodayTop3: (taskId: string) => void;
  onSetTodayTasks?: (taskIds: string[]) => void;
  onNewTask: () => void;
  onEditTask: (task: Task) => void;
}

export const TodayPage: React.FC<TodayPageProps> = ({
  tasks,
  onStartFocus,
  onMarkAsDone,
  onToggleTodayTop3,
  onSetTodayTasks,
  onNewTask,
  onEditTask,
}) => {
  // Selected Top 3 Tasks (Ordered)
  const todayTasks = useMemo(() => {
    return tasks
      .filter((t) => t.isTodayTop3 && !t.archived)
      .sort((a, b) => {
        // If one is done, put it lower
        if (a.column === 'DONE' && b.column !== 'DONE') return 1;
        if (a.column !== 'DONE' && b.column === 'DONE') return -1;
        return (a.todayOrder ?? 99) - (b.todayOrder ?? 99);
      })
      .slice(0, 3);
  }, [tasks]);

  const activeTodayTasks = useMemo(() => {
    return todayTasks.filter((t) => t.column !== 'DONE');
  }, [todayTasks]);

  const completedTodayTasks = useMemo(() => {
    return todayTasks.filter((t) => t.column === 'DONE');
  }, [todayTasks]);

  // Smart Suggestions (Active tasks not in Today Top 3)
  const suggestedTasks = useMemo(() => {
    const todayIds = new Set(todayTasks.map((t) => t.id));
    const available = tasks.filter((t) => !todayIds.has(t.id) && t.column !== 'DONE' && !t.archived);

    // Score based on Impact (High = 40, Med = 20), Column (DOING = 30, TODO = 15), Priority (High = 20, Med = 10), Due Date
    return available
      .map((task) => {
        let score = 0;
        if (task.impact === 'high') score += 40;
        else if (task.impact === 'medium') score += 20;

        if (task.column === 'DOING') score += 30;
        else if (task.column === 'TODO') score += 15;

        if (task.priority === 'high') score += 20;
        else if (task.priority === 'medium') score += 10;

        if (task.dueDate) {
          const due = new Date(task.dueDate).getTime();
          const today = new Date().setHours(0, 0, 0, 0);
          if (due <= today + 86400000) score += 25; // Due today or overdue
        }

        return { task, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((item) => item.task);
  }, [tasks, todayTasks]);

  const handleMoveUp = (index: number) => {
    if (index <= 0) return;
    const ids = todayTasks.map((t) => t.id);
    const temp = ids[index];
    ids[index] = ids[index - 1];
    ids[index - 1] = temp;
    if (onSetTodayTasks) {
      onSetTodayTasks(ids);
    }
  };

  const handleMoveDown = (index: number) => {
    if (index >= todayTasks.length - 1) return;
    const ids = todayTasks.map((t) => t.id);
    const temp = ids[index];
    ids[index] = ids[index + 1];
    ids[index + 1] = temp;
    if (onSetTodayTasks) {
      onSetTodayTasks(ids);
    }
  };

  const [isSendingPhone, setIsSendingPhone] = React.useState(false);
  const [phoneFeedback, setPhoneFeedback] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSendTodayToPhone = async () => {
    if (!notificationService.isConfigured()) {
      setPhoneFeedback({
        type: 'error',
        text: 'Connect Telegram Bot first via "Phone Alerts" in the top bar!',
      });
      setTimeout(() => setPhoneFeedback(null), 4000);
      return;
    }

    setIsSendingPhone(true);
    setPhoneFeedback(null);
    const res = await notificationService.sendTodayBriefingToPhone(tasks);
    setIsSendingPhone(false);

    if (res.success) {
      setPhoneFeedback({ type: 'success', text: "Today's Plan sent to your Telegram! 📱" });
      setTimeout(() => setPhoneFeedback(null), 3500);
    } else {
      setPhoneFeedback({ type: 'error', text: res.error || 'Failed to send to Telegram' });
      setTimeout(() => setPhoneFeedback(null), 5000);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Hero Header */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-linear-to-bl from-amber-100/40 via-purple-50/30 to-transparent rounded-full pointer-events-none blur-2xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-50 border border-amber-200 text-amber-900 rounded-full text-xs font-bold mb-3 shadow-2xs">
              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              <span>Daily Execution Filter</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
              <span>⭐ Today&apos;s Focus</span>
              <span className="text-xs font-semibold px-2.5 py-1 bg-purple-50 text-purple-700 border border-purple-200 rounded-lg">
                {activeTodayTasks.length} / 3 Active
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
              &quot;If I could only finish three things today, what would matter most?&quot;
            </p>

            <p className="text-xs text-slate-400 mt-1">
              Pick at most 3 high-leverage tasks. Finish them before touching busy work.
            </p>
          </div>

          {/* Quick Actions & Send to Phone */}
          <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
            <button
              onClick={handleSendTodayToPhone}
              disabled={isSendingPhone}
              className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Smartphone className="w-4 h-4" />
              <span>{isSendingPhone ? 'Sending to Phone...' : "Send Today's Plan to Phone"}</span>
            </button>

            {phoneFeedback && (
              <span
                className={`text-xs font-medium px-2.5 py-1 rounded-lg border ${
                  phoneFeedback.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}
              >
                {phoneFeedback.text}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Top 3 Focus Slots Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
            <Target className="w-4 h-4 text-purple-600" />
            <span>Top 3 Priority Focus</span>
          </h2>
          <span className="text-xs text-slate-500 font-medium">
            {completedTodayTasks.length > 0 && `${completedTodayTasks.length} of ${todayTasks.length} finished`}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[0, 1, 2].map((slotIndex) => {
            const task = todayTasks[slotIndex];

            if (!task) {
              return (
                <div
                  key={`slot-empty-${slotIndex}`}
                  onClick={onNewTask}
                  className="group relative border-2 border-dashed border-slate-200 hover:border-purple-300 bg-white/50 hover:bg-purple-50/30 rounded-2xl p-6 min-h-[220px] flex flex-col items-center justify-center text-center transition-all cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-full bg-slate-100 group-hover:bg-purple-100 flex items-center justify-center mb-3 transition-colors">
                    <span className="text-xs font-bold text-slate-400 group-hover:text-purple-600">
                      #{slotIndex + 1}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-700 group-hover:text-purple-900">
                    Slot #{slotIndex + 1} Open
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 max-w-[200px]">
                    Select from smart suggestions below or click to create a new task.
                  </p>
                  <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-purple-600 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Task</span>
                  </div>
                </div>
              );
            }

            const isDone = task.column === 'DONE';

            return (
              <div
                key={task.id}
                className={`relative rounded-2xl p-5 border transition-all flex flex-col justify-between shadow-xs ${
                  isDone
                    ? 'bg-emerald-50/50 border-emerald-200'
                    : task.impact === 'high'
                    ? 'bg-white border-amber-300 ring-2 ring-amber-400/20'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                {/* Top metadata & position header */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1.5">
                      <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-black flex items-center justify-center">
                        {slotIndex + 1}
                      </span>
                      {task.impact === 'high' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
                          🔥 High Impact
                        </span>
                      )}
                      {task.impact === 'medium' && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                          ⚡ Med Impact
                        </span>
                      )}
                    </div>

                    {/* Controls */}
                    <div className="flex items-center gap-0.5">
                      {slotIndex > 0 && (
                        <button
                          onClick={() => handleMoveUp(slotIndex)}
                          title="Move Up"
                          className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {slotIndex < todayTasks.length - 1 && (
                        <button
                          onClick={() => handleMoveDown(slotIndex)}
                          title="Move Down"
                          className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => onToggleTodayTop3(task.id)}
                        title="Remove from Today"
                        className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Title */}
                  <h3
                    onClick={() => onEditTask(task)}
                    className={`text-base font-bold text-slate-900 hover:text-purple-600 transition-colors cursor-pointer leading-snug line-clamp-2 ${
                      isDone ? 'line-through text-slate-500' : ''
                    }`}
                  >
                    {task.title}
                  </h3>

                  {/* Why & Outcome Snippets */}
                  {task.why && (
                    <div className="mt-2 text-xs text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100">
                      <span className="font-bold text-slate-700">Why: </span>
                      <span>{task.why}</span>
                    </div>
                  )}

                  {task.expectedOutcome && (
                    <div className="mt-1.5 text-xs text-purple-900 bg-purple-50/70 p-2 rounded-lg border border-purple-100 flex items-start gap-1">
                      <Sparkles className="w-3 h-3 text-purple-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-purple-800">Outcome: </span>
                        <span>{task.expectedOutcome}</span>
                      </div>
                    </div>
                  )}

                  {/* Tags, Priority, Due Date */}
                  <div className="flex flex-wrap items-center gap-1.5 mt-3">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${getPriorityBadgeClasses(task.priority)}`}>
                      {task.priority}
                    </span>
                    {task.tag && (
                      <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">
                        #{task.tag}
                      </span>
                    )}
                    {task.dueDate && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <Calendar className="w-3 h-3" />
                        {task.dueDate}
                      </span>
                    )}
                    {task.focusMinutes ? (
                      <span className="text-[11px] font-semibold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded">
                        ⏱ {task.focusMinutes}m focus
                      </span>
                    ) : null}
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="flex items-center gap-2 pt-4 mt-3 border-t border-slate-100">
                  {!isDone ? (
                    <>
                      <button
                        onClick={() => onStartFocus(task)}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow-xs active:scale-95 transition-all cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-white" />
                        <span>Focus</span>
                      </button>
                      <button
                        onClick={() => onMarkAsDone(task)}
                        title="Mark as Done"
                        className="p-2 border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 rounded-xl transition-all cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <div className="w-full py-1.5 text-center text-xs font-bold text-emerald-800 bg-emerald-100/80 rounded-xl">
                      ✓ Finished Today
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Smart Today Suggestions */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Smart Today Suggestions</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ranked by high impact, active status, priority, and upcoming due dates.
            </p>
          </div>

          <button
            onClick={onNewTask}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-xl transition-colors cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Task</span>
          </button>
        </div>

        {suggestedTasks.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 border border-slate-100 rounded-2xl">
            <Layers className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-semibold text-slate-600">No additional suggested tasks found.</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              All your top tasks are already on your Today list, or your board is clear!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {suggestedTasks.map((task) => (
              <div
                key={task.id}
                className="group p-3.5 bg-slate-50 hover:bg-purple-50/40 border border-slate-200/80 hover:border-purple-200 rounded-2xl transition-all flex items-start justify-between gap-3"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-1">
                    {task.impact === 'high' && (
                      <span className="text-xs font-black text-amber-800 bg-amber-100 px-1.5 py-0.2 rounded border border-amber-300">
                        🔥 High
                      </span>
                    )}
                    {task.impact === 'medium' && (
                      <span className="text-xs font-bold text-blue-800 bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200">
                        ⚡ Med
                      </span>
                    )}
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                      {task.column}
                    </span>
                    <span className={`text-[10px] font-bold uppercase px-1.5 py-0.2 rounded ${getPriorityBadgeClasses(task.priority)}`}>
                      {task.priority}
                    </span>
                  </div>

                  <h4
                    onClick={() => onEditTask(task)}
                    className="text-xs sm:text-sm font-bold text-slate-900 truncate group-hover:text-purple-900 cursor-pointer"
                  >
                    {task.title}
                  </h4>

                  {task.why && (
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      Why: {task.why}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => onStartFocus(task)}
                    title="Start Focus"
                    className="p-1.5 text-slate-500 hover:text-purple-700 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 transition-colors cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onToggleTodayTop3(task.id)}
                    disabled={activeTodayTasks.length >= 3}
                    className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                      activeTodayTasks.length >= 3
                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        : 'bg-white hover:bg-purple-600 text-slate-700 hover:text-white border border-slate-200 hover:border-purple-600 shadow-2xs'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
