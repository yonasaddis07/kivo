import React, { useState, useMemo } from 'react';
import {
  Sun,
  Sunset,
  Moon,
  Clock,
  Star,
  Play,
  Plus,
  Check,
  BookOpen,
  StickyNote,
  Bell,
  BellOff,
  Sparkles,
  CalendarDays,
  RefreshCw,
  Flame,
  ArrowRight,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import type { Task } from '../../types/task';
import type { Book } from '../../types/book';
import type { DueBillAlert } from '../../types/finance';
import type { ExternalCalendarEvent } from '../../utils/ical';
import { buildGoogleCalendarUrl, getGcalEventSyncKey } from '../../utils/ical';
import type { UpcomingScheduleItem } from '../../hooks/useSmartReminders';
import type { ActiveAppView } from '../Header';
import { getLocalDateString } from '../../utils/helpers';
import { formatEthiopianDate, formatEthiopianDateAm } from '../../utils/ethiopianDate';

interface TodayPageProps {
  tasks: Task[];
  books: Book[];
  dueBills?: DueBillAlert[];
  todayGcalEvents: ExternalCalendarEvent[];
  nextUpcoming: UpcomingScheduleItem | null;
  remindersEnabled: boolean;
  notificationPermission: NotificationPermission;
  onToggleReminders: () => void;
  onRequestNotificationPermission: () => void;
  isRefreshingGcal: boolean;
  onRefreshGcal: () => void;
  dailyStreak: number;
  isStreakActiveToday: boolean;
  hasReviewedThisWeek: boolean;
  onOpenWeeklyReview: () => void;
  onQuickAddTodayTask: (rawTitle: string) => void;
  onQuickSaveNote: (title: string) => void;
  onToggleTaskDone: (id: string) => void;
  onToggleTodayStar: (id: string) => void;
  onStartFocus: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onNewScheduledTask: (date: string, time?: string) => void;
  onLogBookPages: (bookId: string, newCurrentPage: number) => void;
  onConvertGcalEventsToBoard?: (
    events: ExternalCalendarEvent[],
    options?: { starForToday?: boolean }
  ) => void;
  onNavigate: (view: ActiveAppView) => void;
}

export const TodayPage: React.FC<TodayPageProps> = ({
  tasks,
  books,
  dueBills = [],
  todayGcalEvents,
  nextUpcoming,
  remindersEnabled,
  notificationPermission,
  onToggleReminders,
  onRequestNotificationPermission,
  isRefreshingGcal,
  onRefreshGcal,
  dailyStreak,
  isStreakActiveToday,
  hasReviewedThisWeek,
  onOpenWeeklyReview,
  onQuickAddTodayTask,
  onQuickSaveNote,
  onToggleTaskDone,
  onToggleTodayStar,
  onStartFocus,
  onEditTask,
  onNewScheduledTask,
  onLogBookPages,
  onConvertGcalEventsToBoard,
  onNavigate,
}) => {
  const [quickTaskInput, setQuickTaskInput] = useState('');
  const [quickNoteInput, setQuickNoteInput] = useState('');

  const now = new Date();
  const todayStr = getLocalDateString(now);
  const hour = now.getHours();

  const greetingMeta = useMemo(() => {
    if (hour < 12) return { greeting: 'Good morning', icon: <Sun className="w-5 h-5 text-amber-500" />, phase: 'Morning Flow' };
    if (hour < 18) return { greeting: 'Good afternoon', icon: <Sunset className="w-5 h-5 text-orange-500" />, phase: 'Deep Execution' };
    return { greeting: 'Good evening', icon: <Moon className="w-5 h-5 text-indigo-400" />, phase: 'Evening Wind-Down' };
  }, [hour]);

  const activeTasks = useMemo(() => tasks.filter((t) => !t.archived), [tasks]);

  const convertedGcalKeys = useMemo(() => {
    const map = new Map<string, Task>();
    for (const t of activeTasks) {
      if (t.sourceGcalId) map.set(t.sourceGcalId, t);
    }
    return map;
  }, [activeTasks]);

  const overdueTasks = useMemo(
    () =>
      activeTasks.filter(
        (t) => t.column !== 'DONE' && t.dueDate && t.dueDate < todayStr
      ),
    [activeTasks, todayStr]
  );

  const scheduleItems = useMemo(() => {
    type TimelineRow =
      | { kind: 'gcal'; timeKey: string; isAllDay: boolean; event: ExternalCalendarEvent }
      | { kind: 'task'; timeKey: string; isAllDay: boolean; task: Task };

    const rows: TimelineRow[] = [];
    for (const ev of todayGcalEvents) {
      // Strictly keep only today's events and skip duplicates already converted to a Board task
      if (ev.date !== todayStr) continue;
      if (convertedGcalKeys.has(getGcalEventSyncKey(ev))) continue;
      rows.push({
        kind: 'gcal',
        isAllDay: Boolean(ev.isAllDay || !ev.startTime),
        timeKey: ev.startTime || '00:00',
        event: ev,
      });
    }
    for (const t of activeTasks) {
      // Strictly show only unfinished tasks scheduled for today so completed/empty days stay clean
      if (t.dueDate !== todayStr || t.column === 'DONE') continue;
      rows.push({
        kind: 'task',
        isAllDay: !t.dueTime,
        timeKey: t.dueTime || '23:59',
        task: t,
      });
    }
    return rows.sort((a, b) => {
      if (a.isAllDay !== b.isAllDay) return a.isAllDay ? -1 : 1;
      return a.timeKey.localeCompare(b.timeKey);
    });
  }, [todayGcalEvents, activeTasks, todayStr, convertedGcalKeys]);

  const todayPriorities = useMemo(() => {
    return activeTasks
      .filter((t) => t.isTodayTop3 || t.column === 'DOING')
      .sort((a, b) => {
        if ((a.column === 'DONE') !== (b.column === 'DONE')) return a.column === 'DONE' ? 1 : -1;
        if (Boolean(a.isTodayTop3) !== Boolean(b.isTodayTop3)) return a.isTodayTop3 ? -1 : 1;
        return (a.todayOrder ?? a.order) - (b.todayOrder ?? b.order);
      });
  }, [activeTasks]);

  const suggestedTasks = useMemo(() => {
    const priorityWeight = { high: 0, medium: 1, low: 2 };
    return activeTasks
      .filter((t) => t.column === 'TODO' && !t.isTodayTop3)
      .sort((a, b) => priorityWeight[a.priority] - priorityWeight[b.priority])
      .slice(0, 4);
  }, [activeTasks]);

  const completedTodayCount = useMemo(() => {
    return activeTasks.filter(
      (t) =>
        t.column === 'DONE' &&
        (t.lastCompletedDate === todayStr ||
          (t.completedAt && getLocalDateString(new Date(t.completedAt)) === todayStr))
    ).length;
  }, [activeTasks, todayStr]);

  const currentBook = useMemo(() => {
    return (
      books.find((b) => b.status === 'reading' && b.pinned) ||
      books.find((b) => b.status === 'reading') ||
      null
    );
  }, [books]);

  const handleAddTodaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTaskInput.trim()) return;
    onQuickAddTodayTask(quickTaskInput.trim());
    setQuickTaskInput('');
  };

  const handleSaveNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickNoteInput.trim()) return;
    onQuickSaveNote(quickNoteInput.trim());
    setQuickNoteInput('');
  };

  return (
    <div className="studio-page max-w-7xl mx-auto space-y-5 animate-in fade-in duration-200 pb-20">
      {/* 1. Executive Morning / Daily Command Hero */}
      <section className="studio-heading studio-surface road-page-surface relative overflow-hidden bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-7 shadow-xs">
        <div
          className="absolute -top-24 -right-12 w-96 h-96 rounded-full blur-3xl opacity-25 pointer-events-none"
          style={{ background: 'radial-gradient(circle, var(--color-primary-glow, rgba(245,158,11,0.3)), transparent 70%)' }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60">
                {greetingMeta.icon}
                <span>{greetingMeta.phase}</span>
              </span>
              <span className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                {now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
              </span>
              <span
                title={formatEthiopianDate(now)}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/12 text-amber-800 dark:text-amber-200 border border-amber-400/30"
              >
                <span>🇪🇹</span>
                <span>{formatEthiopianDateAm(now)}</span>
                <span className="hidden sm:inline font-normal opacity-75">· {formatEthiopianDate(now)}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">
                ✓ {completedTodayCount} done today
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              {greetingMeta.greeting}. <span className="purple-gradient-text">Own Today’s Flow.</span>
            </h1>

            {nextUpcoming ? (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold shadow-2xs">
                <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>
                  {nextUpcoming.minutesAway === 0
                    ? 'Starting right now:'
                    : `Next in ${nextUpcoming.minutesAway}m (${nextUpcoming.time}):`}
                </span>
                <strong className="font-extrabold text-amber-300 truncate max-w-[260px]">
                  {nextUpcoming.title}
                </strong>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/15 uppercase font-mono">
                  {nextUpcoming.source === 'google' ? 'GCal' : 'Task'}
                </span>
              </div>
            ) : (
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                No imminent meetings—pick one starred priority below and launch a Focus sprint.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenWeeklyReview}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl text-xs font-extrabold border transition-all cursor-pointer active:scale-95 ${
                hasReviewedThisWeek
                  ? 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  : 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-700/60'
              }`}
              title="Guided 3-Step Weekly Review & Overdue Triage"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Weekly Reset</span>
              {!hasReviewedThisWeek && (
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                if (!remindersEnabled && notificationPermission === 'default') {
                  onRequestNotificationPermission();
                } else {
                  onToggleReminders();
                }
              }}
              title={
                remindersEnabled
                  ? 'Smart reminders active (10m before tasks & meetings)'
                  : 'Enable smart desktop reminders'
              }
              className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
                remindersEnabled
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
              }`}
            >
              {remindersEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
              <span>{remindersEnabled ? 'Alerts On' : 'Alerts Off'}</span>
            </button>

            <div
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-2xl text-xs font-extrabold border bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300 border-amber-200 dark:border-amber-800/60"
              title={isStreakActiveToday ? 'Activity logged today!' : 'Complete a task or reading session today'}
            >
              <Flame className={`w-3.5 h-3.5 ${isStreakActiveToday ? 'text-orange-500 fill-orange-500' : 'text-slate-400'}`} />
              <span>{dailyStreak}d Streak</span>
            </div>
          </div>
        </div>

        {overdueTasks.length > 0 && (
          <div className="relative z-10 mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
              <span>
                You have <strong>{overdueTasks.length}</strong> overdue {overdueTasks.length === 1 ? 'task' : 'tasks'} waiting for triage.
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenWeeklyReview}
              className="inline-flex items-center gap-1 text-xs font-extrabold text-rose-700 dark:text-rose-300 hover:underline cursor-pointer"
            >
              <span>Clean up in 1 click</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {dueBills.length > 0 && (
          <div className="relative z-10 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
              <Bell className="w-4 h-4 text-amber-500 shrink-0" />
              <span>
                <strong>Bill Reminder:</strong>{' '}
                {dueBills
                  .map(({ bill, daysUntilDue }) =>
                    daysUntilDue < 0
                      ? `${bill.icon} ${bill.title} (${Math.abs(daysUntilDue)}d overdue)`
                      : daysUntilDue === 0
                      ? `${bill.icon} ${bill.title} (due today)`
                      : `${bill.icon} ${bill.title} (in ${daysUntilDue}d)`
                  )
                  .join(' · ')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('finance')}
              className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-800 dark:text-amber-300 hover:underline cursor-pointer"
            >
              <span>Pay in Finance</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* 2. Main 3-Column Daily Cockpit */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT (4 cols): Today's Timeline & Google Calendar */}
        <section className="lg:col-span-4 studio-surface road-page-surface bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">Today’s Schedule</h2>
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {scheduleItems.length}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onRefreshGcal}
                disabled={isRefreshingGcal}
                title="Refresh Google Calendar"
                className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingGcal ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => onNewScheduledTask(todayStr, '09:00')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Block</span>
              </button>
            </div>
          </div>

          {scheduleItems.length === 0 ? (
            <div className="py-8 px-4 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                All clear — nothing scheduled for today.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('calendar')}
                className="text-xs font-extrabold text-purple-600 dark:text-purple-400 hover:underline cursor-pointer"
              >
                Open full Calendar timeline →
              </button>
            </div>
          ) : (
            <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
              {scheduleItems.map((row) => {
                if (row.kind === 'gcal') {
                  const ev = row.event;
                  const linkedTask = convertedGcalKeys.get(getGcalEventSyncKey(ev));
                  return (
                    <div
                      key={`gcal-${ev.id}`}
                      className="p-3 rounded-2xl border border-emerald-200/80 dark:border-emerald-800/50 bg-emerald-50/50 dark:bg-emerald-950/25 flex items-center gap-3"
                    >
                      <span className="px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-black font-mono shrink-0">
                        GCal
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{ev.title}</p>
                        <p className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300 mt-0.5 truncate">
                          {ev.isAllDay ? 'All day' : `${ev.startTime}${ev.endTime ? ` – ${ev.endTime}` : ''}`}
                          {ev.location ? ` · ${ev.location}` : ''}
                        </p>
                      </div>
                      {linkedTask ? (
                        <button
                          type="button"
                          onClick={() => onEditTask(linkedTask)}
                          className="px-2 py-1 rounded-lg text-[10px] font-extrabold bg-emerald-600/15 text-emerald-800 dark:text-emerald-300 shrink-0 cursor-pointer"
                          title="Already on Board — click to edit task"
                        >
                          ✓ Board
                        </button>
                      ) : (
                        onConvertGcalEventsToBoard && (
                          <button
                            type="button"
                            onClick={() => onConvertGcalEventsToBoard([ev], { starForToday: true })}
                            className="px-2.5 py-1 rounded-lg text-[10px] font-extrabold glass-btn-primary shrink-0 cursor-pointer"
                            title="Convert this Google Calendar event into a Board task"
                          >
                            + Board
                          </button>
                        )
                      )}
                    </div>
                  );
                }

                const t = row.task;
                const isDone = t.column === 'DONE';
                return (
                  <div
                    key={`sched-${t.id}`}
                    className={`p-3 rounded-2xl border transition-all flex items-center gap-2.5 ${
                      isDone
                        ? 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/60 dark:border-slate-800 opacity-65'
                        : 'bg-slate-50/90 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 hover:border-purple-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTaskDone(t.id)}
                      className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                        isDone
                          ? 'bg-emerald-500 border-emerald-500 text-white'
                          : 'border-slate-300 dark:border-slate-600 hover:border-emerald-500'
                      }`}
                      aria-label={`Mark ${t.title} done`}
                    >
                      {isDone && <Check className="w-3 h-3 stroke-[3]" />}
                    </button>

                    <div
                      onClick={() => onEditTask(t)}
                      className="min-w-0 flex-1 cursor-pointer"
                    >
                      <p className={`text-xs font-bold truncate ${isDone ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                        {t.title}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {t.dueTime || 'All day'}
                        {t.tag ? ` · #${t.tag}` : ''}
                      </p>
                    </div>

                    {!isDone && (
                      <div className="flex items-center gap-1 shrink-0">
                        <a
                          href={buildGoogleCalendarUrl(t)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Push to Google Calendar"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-white dark:hover:bg-slate-700"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => onStartFocus(t)}
                          title="Start Focus Sprint"
                          className="p-1.5 rounded-lg bg-purple-600 text-white hover:bg-purple-700 cursor-pointer"
                        >
                          <Play className="w-3 h-3 fill-current" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* CENTER (5 cols): Today's Starred Focus Queue */}
        <section className="lg:col-span-5 studio-surface road-page-surface bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">Today’s Priorities</h2>
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                {todayPriorities.filter((t) => t.column !== 'DONE').length} active
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('board')}
              className="text-xs font-bold text-slate-500 hover:text-purple-600 dark:text-slate-400 cursor-pointer"
            >
              Full Board →
            </button>
          </div>

          <form onSubmit={handleAddTodaySubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={quickTaskInput}
              onChange={(e) => setQuickTaskInput(e.target.value)}
              placeholder="Add priority for today… (#tag !high)"
              className="flex-1 px-3.5 py-2.5 text-xs rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/40"
            />
            <button
              type="submit"
              className="px-3.5 py-2.5 rounded-2xl text-xs font-extrabold bg-purple-600 hover:bg-purple-700 text-white shrink-0 cursor-pointer active:scale-95 transition-all"
            >
              + Today
            </button>
          </form>

          {todayPriorities.length === 0 ? (
            <div className="py-7 px-4 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 space-y-1.5">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                No tasks starred for Today yet.
              </p>
              <p className="text-[11px] text-slate-400">
                Add one above or star tasks from the suggestions below.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {todayPriorities.map((task) => {
                const isDone = task.column === 'DONE';
                const subDone = task.subtasks?.filter((s) => s.completed).length || 0;
                const subTotal = task.subtasks?.length || 0;
                return (
                  <div
                    key={task.id}
                    className={`p-3.5 rounded-2xl border transition-all flex items-center gap-3 ${
                      isDone
                        ? 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200/60 dark:border-slate-800 opacity-60'
                        : 'bg-white dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 shadow-2xs hover:border-purple-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTaskDone(task.id)}
                      className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                        isDone
                          ? 'bg-emerald-500 border-emerald-500 text-white'
                          : 'border-slate-300 dark:border-slate-600 hover:border-emerald-500'
                      }`}
                      aria-label={`Complete ${task.title}`}
                    >
                      {isDone && <Check className="w-3 h-3 stroke-[3]" />}
                    </button>

                    <div onClick={() => onEditTask(task)} className="min-w-0 flex-1 cursor-pointer">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`text-xs sm:text-sm font-bold ${isDone ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                          {task.title}
                        </span>
                        {task.priority === 'high' && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-extrabold bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300">
                            High
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                        {task.tag && <span>#{task.tag}</span>}
                        {subTotal > 0 && <span>☑ {subDone}/{subTotal}</span>}
                        {(task.focusMinutes || 0) > 0 && <span>⏱ {task.focusMinutes}m</span>}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleTodayStar(task.id)}
                        title={task.isTodayTop3 ? 'Remove from Today' : 'Star for Today'}
                        className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            task.isTodayTop3 ? 'text-amber-500 fill-amber-500' : 'text-slate-300'
                          }`}
                        />
                      </button>
                      {!isDone && (
                        <button
                          type="button"
                          onClick={() => onStartFocus(task)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold bg-purple-600 hover:bg-purple-700 text-white cursor-pointer active:scale-95 transition-all"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>Focus</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {suggestedTasks.length > 0 && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Pull into Today from To-Do
              </p>
              <div className="space-y-1.5">
                {suggestedTasks.map((t) => (
                  <div
                    key={t.id}
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2"
                  >
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
                      {t.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleTodayStar(t.id)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60 hover:brightness-95 shrink-0 cursor-pointer"
                    >
                      <Star className="w-3 h-3 text-amber-500" />
                      <span>+ Today</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* RIGHT (3 cols): Quick Note Capture & Current Book */}
        <div className="lg:col-span-3 space-y-5">
          {/* Quick Sticky Note Capture Card */}
          <section className="studio-surface road-page-surface bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <StickyNote className="w-4 h-4 text-amber-500" />
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">Quick Note</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('notes')}
                className="text-[11px] font-bold text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                Notes →
              </button>
            </div>

            <form onSubmit={handleSaveNoteSubmit} className="space-y-2">
              <input
                type="text"
                value={quickNoteInput}
                onChange={(e) => setQuickNoteInput(e.target.value)}
                placeholder="Jot an idea to Sticky Notes…"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={!quickNoteInput.trim()}
                className="w-full py-1.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white cursor-pointer"
              >
                + Save Sticky Note
              </button>
            </form>
          </section>

          {/* Current Reading Card */}
          {currentBook && (
            <section className="studio-surface road-page-surface bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-blue-600" />
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Reading Now
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('books')}
                  className="text-[11px] font-bold text-blue-600 cursor-pointer"
                >
                  Library →
                </button>
              </div>
              <div>
                <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                  {currentBook.title}
                </p>
                <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Page {currentBook.currentPage || 0}
                  {currentBook.totalPages ? ` / ${currentBook.totalPages}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onLogBookPages(
                    currentBook.id,
                    Math.min(
                      currentBook.totalPages || (currentBook.currentPage || 0) + 10,
                      (currentBook.currentPage || 0) + 10
                    )
                  )
                }
                className="w-full py-2 rounded-xl text-xs font-extrabold bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/60 hover:brightness-95 cursor-pointer"
              >
                📖 Log +10 Pages Read
              </button>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
