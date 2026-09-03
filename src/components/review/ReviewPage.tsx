import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Task, WeeklyReview } from '../../types/task';
import {
  Award,
  Save,
  Check,
  CheckCircle2,
  TrendingUp,
  Target,
  Sparkles,
  HelpCircle,
  Clock,
  Flame,
} from 'lucide-react';

interface ReviewPageProps {
  tasks: Task[];
  reviews: WeeklyReview[];
  onSaveReview: (review: Omit<WeeklyReview, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<WeeklyReview>;
  onDeleteReview?: (id: string) => Promise<boolean | void>;
  onUpdateTaskResult: (taskId: string, result: string) => Promise<void>;
  onOpenFocus?: () => void;
  onOpenToday?: () => void;
}

const getWeekKey = (d = new Date()) => {
  const date = new Date(d.getTime());
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + 3 - ((date.getDay() + 6) % 7));
  const week1 = new Date(date.getFullYear(), 0, 4);
  const weekNum = 1 + Math.round(((date.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7);
  return `${date.getFullYear()}-W${String(weekNum).padStart(2, '0')}`;
};

export const ReviewPage: React.FC<ReviewPageProps> = ({
  tasks,
  reviews,
  onSaveReview,
  onDeleteReview: _onDeleteReview,
  onUpdateTaskResult,
  onOpenFocus,
  onOpenToday: _onOpenToday,
}) => {
  const currentWeekKey = useMemo(() => getWeekKey(), []);
  const [selectedWeekKey, _setSelectedWeekKey] = useState<string>(currentWeekKey);

  // Review Answers State
  const [createdValue, setCreatedValue] = useState('');
  const [wastedTime, setWastedTime] = useState('');
  const [doMoreOf, setDoMoreOf] = useState('');
  const [doLessOf, setDoLessOf] = useState('');
  const [stopDoing, setStopDoing] = useState('');
  const [nextWeekFocus, setNextWeekFocus] = useState('');
  const [isSaved, setIsSaved] = useState(false);

  // Inline Result Editing
  const [editingResultTaskId, setEditingResultTaskId] = useState<string | null>(null);
  const [tempResultText, setTempResultText] = useState('');

  // Load existing review for the selected week
  const isInitialOrWeekChange = useRef(true);

  useEffect(() => {
    isInitialOrWeekChange.current = true;
  }, [selectedWeekKey]);

  useEffect(() => {
    const existing = reviews.find((r) => r.weekKey === selectedWeekKey);
    if (existing && isInitialOrWeekChange.current) {
      setCreatedValue(existing.createdValue || '');
      setWastedTime(existing.wastedTime || '');
      setDoMoreOf(existing.doMoreOf || '');
      setDoLessOf(existing.doLessOf || '');
      setStopDoing(existing.stopDoing || '');
      setNextWeekFocus(existing.nextWeekFocus || '');
      isInitialOrWeekChange.current = false;
    }
  }, [selectedWeekKey, reviews]);

  // Filter completed tasks for this week (or overall last 7 days if matching current week)
  const completedTasks = useMemo(() => {
    const now = Date.now();
    const sevenDaysAgo = now - 7 * 86400000;
    return tasks.filter((t) => t.column === 'DONE' && (t.completedAt || t.updatedAt) >= sevenDaysAgo);
  }, [tasks]);

  const highImpactCompleted = useMemo(() => {
    return completedTasks.filter((t) => t.impact === 'high');
  }, [completedTasks]);

  const activeCarriedOver = useMemo(() => {
    return tasks.filter((t) => t.column !== 'DONE' && !t.archived);
  }, [tasks]);

  const totalFocusMinutesThisWeek = useMemo(() => {
    return completedTasks.reduce((sum, t) => sum + (t.focusMinutes || 0), 0);
  }, [completedTasks]);

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    await onSaveReview({
      weekKey: selectedWeekKey,
      createdValue,
      wastedTime,
      doMoreOf,
      doLessOf,
      stopDoing,
      nextWeekFocus,
      completedTaskIds: completedTasks.map((t) => t.id),
    });

    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  const handleSaveResult = async (taskId: string) => {
    if (tempResultText.trim()) {
      await onUpdateTaskResult(taskId, tempResultText.trim());
    }
    setEditingResultTaskId(null);
    setTempResultText('');
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Review Hero Header */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-linear-to-bl from-purple-100/50 via-amber-50/40 to-transparent rounded-full pointer-events-none blur-2xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-purple-50 border border-purple-200 text-purple-900 rounded-full text-xs font-bold mb-3 shadow-2xs">
              <Award className="w-3.5 h-3.5 text-purple-600" />
              <span>Weekly Reflection & Calibration</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
              <span>📊 Weekly Review</span>
              <span className="text-xs font-bold px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg border border-slate-200">
                {selectedWeekKey}
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
              "What created the most value this week, and what should change next week?"
            </p>
          </div>

          {/* Action & Week Selector */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => handleSave()}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold transition-all shadow-xs cursor-pointer ${
                isSaved
                  ? 'bg-emerald-600 text-white'
                  : 'bg-purple-600 hover:bg-purple-700 text-white active:scale-95'
              }`}
            >
              {isSaved ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Review Saved!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Review</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Finished This Week</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{completedTasks.length}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Tasks delivered</div>
        </div>

        <div className="bg-white border border-amber-200/90 bg-amber-50/20 p-4 rounded-2xl shadow-2xs">
          <div className="flex items-center justify-between text-xs text-amber-900 mb-1">
            <span>High Impact Work</span>
            <Flame className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-950">{highImpactCompleted.length}</div>
          <div className="text-[11px] text-amber-700 mt-0.5">Vital few finished</div>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Focus Time</span>
            <Clock className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{totalFocusMinutesThisWeek}m</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Deep work logged</div>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Carried Over</span>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{activeCarriedOver.length}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Active backlog/todo</div>
        </div>
      </div>

      {/* 80/20 Value Audit: Completed Work Showcase */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Target className="w-4 h-4 text-amber-600" />
              <span>80/20 Value Audit: Finished Work</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              "Which of these activities produced the best result?" (Record tangible outcomes).
            </p>
          </div>

          <button
            onClick={onOpenFocus}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-xl transition-colors cursor-pointer self-start sm:self-auto"
          >
            <span>Go to 80/20 Focus</span>
          </button>
        </div>

        {completedTasks.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 border border-slate-100 rounded-2xl">
            <CheckCircle2 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-semibold text-slate-600">No tasks completed in the last 7 days.</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Complete tasks on your Board or Today list to audit their outcomes here.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {completedTasks.map((task) => (
              <div
                key={task.id}
                className={`p-3 rounded-2xl border transition-all ${
                  task.impact === 'high'
                    ? 'bg-amber-50/40 border-amber-200'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-1">
                      {task.impact === 'high' && (
                        <span className="text-[11px] font-black text-amber-900 bg-amber-100 px-1.5 py-0.2 rounded border border-amber-300">
                          🔥 High
                        </span>
                      )}
                      {task.impact === 'medium' && (
                        <span className="text-[11px] font-bold text-blue-800 bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200">
                          ⚡ Med
                        </span>
                      )}
                      <span className="text-xs font-bold text-slate-800 truncate">
                        {task.title}
                      </span>
                    </div>

                    {task.expectedOutcome && (
                      <p className="text-[11px] text-slate-500">
                        <span className="font-semibold text-slate-600">Expected: </span>
                        {task.expectedOutcome}
                      </p>
                    )}

                    {/* Result Line / Edit Form */}
                    {editingResultTaskId === task.id ? (
                      <div className="mt-2 flex items-center gap-2">
                        <input
                          type="text"
                          value={tempResultText}
                          onChange={(e) => setTempResultText(e.target.value)}
                          placeholder="What was the actual tangible result?"
                          className="flex-1 px-3 py-1 bg-white border border-purple-400 rounded-lg text-xs focus:outline-none"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveResult(task.id);
                            if (e.key === 'Escape') setEditingResultTaskId(null);
                          }}
                        />
                        <button
                          onClick={() => handleSaveResult(task.id)}
                          className="px-2.5 py-1 bg-purple-600 text-white rounded-lg text-xs font-bold cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingResultTaskId(null)}
                          className="px-2 py-1 text-slate-500 hover:bg-slate-100 rounded-lg text-xs cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : task.result ? (
                      <div className="mt-1.5 flex items-center justify-between text-xs text-emerald-900 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                        <span>
                          <strong className="text-emerald-950">Result: </strong> {task.result}
                        </span>
                        <button
                          onClick={() => {
                            setEditingResultTaskId(task.id);
                            setTempResultText(task.result || '');
                          }}
                          className="text-[11px] text-emerald-700 hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setEditingResultTaskId(task.id);
                          setTempResultText('');
                        }}
                        className="mt-1.5 text-[11px] font-semibold text-purple-700 hover:text-purple-900 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3 text-purple-500" />
                        <span>+ Record Result</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 6 Core Reflection Questions Form */}
      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-600" />
            <span>Core Reflection & Execution Adjustments</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Answer honestly to refine your habits and double down on high-leverage activities.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* 1. What created the most value? */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-600" />
              <span>1. What created the most value?</span>
            </label>
            <textarea
              rows={3}
              value={createdValue}
              onChange={(e) => setCreatedValue(e.target.value)}
              placeholder="e.g. Reaching out to 5 target clients directly brought 2 calls."
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:border-purple-500 rounded-2xl text-xs text-slate-900 focus:outline-none resize-none leading-relaxed"
            />
          </div>

          {/* 2. What wasted my time? */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-rose-900 flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-rose-500" />
              <span>2. What wasted my time?</span>
            </label>
            <textarea
              rows={3}
              value={wastedTime}
              onChange={(e) => setWastedTime(e.target.value)}
              placeholder="e.g. Tinkering with font choices instead of drafting core copy."
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:border-purple-500 rounded-2xl text-xs text-slate-900 focus:outline-none resize-none leading-relaxed"
            />
          </div>

          {/* 3. What should I do more of? */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
              <span>3. What should I do MORE of?</span>
            </label>
            <textarea
              rows={3}
              value={doMoreOf}
              onChange={(e) => setDoMoreOf(e.target.value)}
              placeholder="e.g. Morning 25-minute Pomodoro sprints on high-impact work."
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:border-purple-500 rounded-2xl text-xs text-slate-900 focus:outline-none resize-none leading-relaxed"
            />
          </div>

          {/* 4. What should I do less of? */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-orange-900 flex items-center gap-1.5">
              <span className="text-sm font-black text-orange-600">−</span>
              <span>4. What should I do LESS of?</span>
            </label>
            <textarea
              rows={3}
              value={doLessOf}
              onChange={(e) => setDoLessOf(e.target.value)}
              placeholder="e.g. Checking notifications during deep focus blocks."
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:border-purple-500 rounded-2xl text-xs text-slate-900 focus:outline-none resize-none leading-relaxed"
            />
          </div>

          {/* 5. What should I stop? */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-rose-900 flex items-center gap-1.5">
              <span className="text-sm font-black text-rose-600">🛑</span>
              <span>5. What should I STOP?</span>
            </label>
            <textarea
              rows={3}
              value={stopDoing}
              onChange={(e) => setStopDoing(e.target.value)}
              placeholder="e.g. Committing to low-leverage non-urgent meetings."
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:border-purple-500 rounded-2xl text-xs text-slate-900 focus:outline-none resize-none leading-relaxed"
            />
          </div>

          {/* 6. What matters next week? */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-purple-900 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-purple-600" />
              <span>6. What matters most NEXT week?</span>
            </label>
            <textarea
              rows={3}
              value={nextWeekFocus}
              onChange={(e) => setNextWeekFocus(e.target.value)}
              placeholder="e.g. Complete and ship client proposal; launch beta test."
              className="w-full px-3.5 py-2.5 bg-purple-50/40 border border-purple-200 focus:border-purple-500 rounded-2xl text-xs text-slate-900 focus:outline-none resize-none leading-relaxed"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <p className="text-xs text-slate-400">
            Reviews are saved to your local database and accessible anytime.
          </p>

          <button
            type="submit"
            className="flex items-center gap-2 px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-2xl shadow-xs active:scale-95 transition-all cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Weekly Review</span>
          </button>
        </div>
      </form>
    </div>
  );
};
