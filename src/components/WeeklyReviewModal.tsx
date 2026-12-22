import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  X,
  Trophy,
  AlertCircle,
  Star,
  Check,
  ArrowRight,
  ArrowLeft,
  Archive,
  Calendar,
  Plus,
} from 'lucide-react';
import type { Task, WeeklyReview } from '../types/task';
import type { Book } from '../types/book';
import { getLocalDateString } from '../utils/helpers';

interface WeeklyReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: Task[];
  books: Book[];
  pastReviews: WeeklyReview[];
  currentWeekKey: string;
  onRescheduleTask: (taskId: string, newDate: string) => void;
  onMoveToBacklog: (taskId: string) => void;
  onArchiveTask: (taskId: string) => void;
  onStarTaskForToday: (taskId: string) => void;
  onCompleteReview: (input: {
    createdValue: string;
    wastedTime: string;
    nextWeekFocus: string;
    completedTaskIds: string[];
  }) => void;
}

function getNextMondayDateString(): string {
  const d = new Date();
  const day = d.getDay();
  const daysUntilMonday = day === 0 ? 1 : 8 - day;
  d.setDate(d.getDate() + daysUntilMonday);
  return getLocalDateString(d);
}

export const WeeklyReviewModal: React.FC<WeeklyReviewModalProps> = ({
  isOpen,
  onClose,
  tasks,
  books,
  pastReviews,
  currentWeekKey,
  onRescheduleTask,
  onMoveToBacklog,
  onArchiveTask,
  onStarTaskForToday,
  onCompleteReview,
}) => {
  const existingThisWeek = useMemo(
    () => pastReviews.find((r) => r.weekKey === currentWeekKey) || null,
    [pastReviews, currentWeekKey]
  );

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [createdValue, setCreatedValue] = useState(existingThisWeek?.createdValue || '');
  const [wastedTime, setWastedTime] = useState(existingThisWeek?.wastedTime || '');
  const [nextWeekFocus, setNextWeekFocus] = useState(existingThisWeek?.nextWeekFocus || '');
  const [pulledMilestoneIds, setPulledMilestoneIds] = useState<Record<string, boolean>>({});

  const todayStr = getLocalDateString();
  const nextMonStr = getNextMondayDateString();

  const weekTelemetry = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 86400 * 1000;
    const sevenDaysAgoDate = getLocalDateString(new Date(sevenDaysAgo));

    const completedThisWeek = tasks.filter(
      (t) =>
        t.column === 'DONE' &&
        ((t.completedAt && t.completedAt >= sevenDaysAgo) ||
          (t.lastCompletedDate && t.lastCompletedDate >= sevenDaysAgoDate))
    );
    const highImpactWins = completedThisWeek.filter((t) => t.impact === 'high').length;
    const focusMins = tasks.reduce((s, t) => s + (t.focusMinutes || 0), 0);

    let pagesThisWeek = 0;
    books.forEach((b) => {
      b.sessions?.forEach((sess) => {
        if (sess.date >= sevenDaysAgoDate) pagesThisWeek += sess.pagesRead || 0;
      });
    });

    const triageList = tasks.filter((t) => {
      if (t.archived || t.column === 'DONE') return false;
      const isOverdue = Boolean(t.dueDate && t.dueDate < todayStr);
      const isStaleDoing = t.column === 'DOING' && t.updatedAt < sevenDaysAgo;
      return isOverdue || isStaleDoing;
    });

    return {
      completedThisWeek,
      highImpactWins,
      focusMins,
      pagesThisWeek,
      triageList,
    };
  }, [tasks, books, todayStr]);

  const backlogCandidates = useMemo(() => {
    return tasks
      .filter((t) => !t.archived && t.column !== 'DONE' && !t.isTodayTop3)
      .slice(0, 8);
  }, [tasks]);

  if (!isOpen) return null;

  const handleFinish = () => {
    onCompleteReview({
      createdValue: createdValue || `Completed ${weekTelemetry.completedThisWeek.length} tasks`,
      wastedTime,
      nextWeekFocus: nextWeekFocus || 'Execute Top 3 High-Impact priorities',
      completedTaskIds: weekTelemetry.completedThisWeek.map((t) => t.id),
    });
    setStep(1);
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Weekly Review and Reset Wizard"
        className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-slate-900 dark:text-white">Weekly Review &amp; Reset</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {currentWeekKey}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Step {step} of 3 · Close open loops and align next week (+30🪙 · +50 XP)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stepper Pills */}
        <div className="px-6 pt-4 flex items-center gap-2">
          {[
            { n: 1 as const, label: '1. Celebrate Wins' },
            { n: 2 as const, label: `2. Triage (${weekTelemetry.triageList.length})` },
            { n: 3 as const, label: '3. Next Week Focus' },
          ].map((s) => (
            <button
              key={s.n}
              type="button"
              onClick={() => setStep(s.n)}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                step === s.n
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50">
                  <div className="text-[10px] font-extrabold uppercase text-emerald-700 dark:text-emerald-300">
                    Tasks Done (7d)
                  </div>
                  <div className="text-2xl font-black font-mono text-emerald-950 dark:text-emerald-200 mt-1">
                    {weekTelemetry.completedThisWeek.length}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50">
                  <div className="text-[10px] font-extrabold uppercase text-amber-800 dark:text-amber-300">
                    High-Impact
                  </div>
                  <div className="text-2xl font-black font-mono text-amber-950 dark:text-amber-200 mt-1">
                    {weekTelemetry.highImpactWins}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200/70 dark:border-purple-800/50">
                  <div className="text-[10px] font-extrabold uppercase text-purple-800 dark:text-purple-300">
                    Focus Logged
                  </div>
                  <div className="text-2xl font-black font-mono text-purple-950 dark:text-purple-200 mt-1">
                    {weekTelemetry.focusMins}m
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-800/50">
                  <div className="text-[10px] font-extrabold uppercase text-blue-800 dark:text-blue-300">
                    Pages Read (7d)
                  </div>
                  <div className="text-2xl font-black font-mono text-blue-950 dark:text-blue-200 mt-1">
                    {weekTelemetry.pagesThisWeek}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-200 mb-1.5">
                    🏆 What created the biggest impact or proudest win this week?
                  </label>
                  <textarea
                    rows={2}
                    value={createdValue}
                    onChange={(e) => setCreatedValue(e.target.value)}
                    placeholder="e.g., Finished 3D animation scene, stayed consistent on deep work…"
                    className="w-full p-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/40 resize-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-200 mb-1.5">
                    🧹 What distracted you or should be dropped next week? (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={wastedTime}
                    onChange={(e) => setWastedTime(e.target.value)}
                    placeholder="e.g., Context-switching before noon…"
                    className="w-full p-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/40 resize-none"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-500" />
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    Overdue &amp; Stale Tasks ({weekTelemetry.triageList.length})
                  </h3>
                </div>
                {weekTelemetry.triageList.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      weekTelemetry.triageList.forEach((t) => onRescheduleTask(t.id, todayStr));
                    }}
                    className="px-3 py-1 rounded-xl text-[11px] font-extrabold bg-purple-600 text-white hover:bg-purple-700 cursor-pointer"
                  >
                    Move All to Today
                  </button>
                )}
              </div>

              {weekTelemetry.triageList.length === 0 ? (
                <div className="py-10 text-center rounded-2xl border border-dashed border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-1">
                  <p className="text-sm font-black text-emerald-700 dark:text-emerald-300">
                    Zero overdue or stale tasks! 🎉
                  </p>
                  <p className="text-xs text-slate-500">Your board is completely clean and up to date.</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                  {weekTelemetry.triageList.map((t) => (
                    <div
                      key={t.id}
                      className="p-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{t.title}</p>
                        <p className="text-[10px] font-mono text-rose-600 dark:text-rose-400">
                          {t.dueDate && t.dueDate < todayStr ? `Overdue (${t.dueDate})` : 'Stale in Doing (>7d)'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                        <button
                          type="button"
                          onClick={() => onRescheduleTask(t.id, todayStr)}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-purple-600 text-white cursor-pointer"
                        >
                          Today
                        </button>
                        <button
                          type="button"
                          onClick={() => onRescheduleTask(t.id, nextMonStr)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60 cursor-pointer"
                        >
                          <Calendar className="w-3 h-3" />
                          <span>Next Mon</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveToBacklog(t.id)}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          Backlog
                        </button>
                        <button
                          type="button"
                          onClick={() => onArchiveTask(t.id)}
                          title="Archive task"
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-200 mb-1.5">
                  🎯 What is your #1 North Star outcome for next week?
                </label>
                <input
                  type="text"
                  value={nextWeekFocus}
                  onChange={(e) => setNextWeekFocus(e.target.value)}
                  placeholder="e.g., Ship client render + read 50 pages"
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Star Priorities into Your Today Page
                  </h3>
                </div>
                {backlogCandidates.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3">
                    All active tasks are already starred on your Today page!
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-[210px] overflow-y-auto pr-1">
                    {backlogCandidates.map((t) => {
                      const pulled = Boolean(pulledMilestoneIds[t.id]);
                      return (
                        <div
                          key={t.id}
                          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{t.title}</p>
                            <p className="text-[10px] text-slate-500 truncate">{t.column}{t.tag ? ` · #${t.tag}` : ''}</p>
                          </div>
                          <button
                            type="button"
                            disabled={pulled}
                            onClick={() => {
                              onStarTaskForToday(t.id);
                              setPulledMilestoneIds((prev) => ({ ...prev, [t.id]: true }));
                            }}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold shrink-0 cursor-pointer ${
                              pulled
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                                : 'bg-purple-600 text-white hover:bg-purple-700'
                            }`}
                          >
                            {pulled ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                            <span>{pulled ? 'Starred' : 'Star for Today'}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-slate-950/40">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          ) : (
            <span className="text-[11px] font-mono text-slate-400">
              {pastReviews.length} past {pastReviews.length === 1 ? 'review' : 'reviews'} saved
            </span>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-extrabold bg-purple-600 hover:bg-purple-700 text-white cursor-pointer"
            >
              <span>Next Step</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-extrabold bg-gradient-to-r from-amber-500 to-purple-600 hover:brightness-105 text-white shadow-sm cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Complete Weekly Reset (+30🪙)</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
