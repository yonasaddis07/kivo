import React, { useState, useMemo, useEffect } from 'react';
import { Task, FocusSession } from '../../types/task';
import { dbService } from '../../services/database';
import { Note } from '../../types/note';
import { Book, BOOK_STATUSES, BookStatus } from '../../types/book';
import { ChecklistItem, ChecklistStats } from '../../types/checklist';
import { JournalEntry, JournalStats } from '../../types/journal';
import { ActiveAppView } from '../Header';
import { getLocalDateString } from '../../utils/helpers';
import {
  BarChart3,
  TrendingUp,
  BookOpen,
  CheckCircle2,
  Calendar,
  Flame,
  Layers,
  ArrowUpRight,
  PieChart as PieChartIcon,
  Zap,
  RotateCw,
  Sparkles,
  Target,
  AlertTriangle,
  Award,
  Wallet,
  BookMarked,
  Clock,
} from 'lucide-react';

interface AnalyticsPageProps {
  tasks: Task[];
  notes: Note[];
  books: Book[];
  checklistItems?: ChecklistItem[];
  checklistStats?: ChecklistStats;
  journalEntries?: JournalEntry[];
  journalStats?: JournalStats;
  onNavigate: (view: ActiveAppView) => void;
}

type ChartMetric = 'tasks' | 'focus' | 'pages';

function buildSmoothAreaPaths(points: { x: number; y: number }[], baselineY: number): { line: string; area: string } {
  if (points.length === 0) return { line: '', area: '' };
  if (points.length === 1) {
    const p = points[0];
    return {
      line: `M ${p.x} ${p.y}`,
      area: `M ${p.x} ${baselineY} L ${p.x} ${p.y} L ${p.x} ${baselineY} Z`,
    };
  }
  let line = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const curr = points[i];
    const next = points[i + 1];
    const midX = (curr.x + next.x) / 2;
    line += ` C ${midX} ${curr.y}, ${midX} ${next.y}, ${next.x} ${next.y}`;
  }
  const first = points[0];
  const last = points[points.length - 1];
  const area = `${line} L ${last.x} ${baselineY} L ${first.x} ${baselineY} Z`;
  return { line, area };
}

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({
  tasks,
  notes,
  books,
  checklistItems = [],
  checklistStats: _checklistStats,
  journalEntries = [],
  journalStats: _journalStats,
  onNavigate,
}) => {
  const [timeRange, setTimeRange] = useState<'7d' | '14d' | '30d'>('7d');
  const [chartMode, setChartMode] = useState<ChartMetric>('tasks');
  const [isScoreFlipped, setIsScoreFlipped] = useState(false);
  const [hoveredBarIndex, setHoveredBarIndex] = useState<number | null>(null);
  const [hoveredSegment, setHoveredSegment] = useState<string | null>(null);
  const [selectedHeatDate, setSelectedHeatDate] = useState<string | null>(null);
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>([]);

  const totalFocusMinutes = useMemo(
    () => tasks.reduce((sum, t) => sum + (t.focusMinutes || 0), 0),
    [tasks]
  );

  useEffect(() => {
    let mounted = true;
    dbService.getAllFocusSessions().then((sessions) => {
      if (mounted) {
        setFocusSessions([...sessions].sort((a, b) => b.completedAt - a.completedAt));
      }
    }).catch(() => {});
    return () => { mounted = false; };
  }, [totalFocusMinutes]);

  const daysCount = timeRange === '7d' ? 7 : timeRange === '14d' ? 14 : 30;
  const todayStr = useMemo(() => getLocalDateString(), []);

  // Pre-indexed O(N) daily maps across all modules
  const dailyMaps = useMemo(() => {
    const pagesByDate = new Map<string, number>();
    const readingSessionsByDate = new Map<string, number>();
    books.forEach((b) => {
      b.sessions?.forEach((s) => {
        if (s.date) {
          pagesByDate.set(s.date, (pagesByDate.get(s.date) || 0) + s.pagesRead);
          readingSessionsByDate.set(s.date, (readingSessionsByDate.get(s.date) || 0) + 1);
        }
      });
    });

    const tasksDoneByDate = new Map<string, number>();
    const tasksTouchedByDate = new Map<string, number>();
    tasks.forEach((t) => {
      if (t.updatedAt) {
        const uKey = getLocalDateString(new Date(t.updatedAt));
        tasksTouchedByDate.set(uKey, (tasksTouchedByDate.get(uKey) || 0) + 1);
      }
      if (t.column !== 'DONE') return;
      const dateKey = t.lastCompletedDate || (t.completedAt ? getLocalDateString(new Date(t.completedAt)) : null);
      if (dateKey) {
        tasksDoneByDate.set(dateKey, (tasksDoneByDate.get(dateKey) || 0) + 1);
      }
    });

    const focusMinutesByDate = new Map<string, number>();
    focusSessions.forEach((s) => {
      if (s.completedAt) {
        const dKey = getLocalDateString(new Date(s.completedAt));
        focusMinutesByDate.set(dKey, (focusMinutesByDate.get(dKey) || 0) + (s.durationMinutes || 0));
      }
    });

    const checklistByDate = new Map<string, number>();
    checklistItems.forEach((c) => {
      if (c.completedAt) {
        const dKey = getLocalDateString(new Date(c.completedAt));
        checklistByDate.set(dKey, (checklistByDate.get(dKey) || 0) + 1);
      }
    });

    const journalByDate = new Map<string, number>();
    journalEntries.forEach((j) => {
      if (j.date) journalByDate.set(j.date, (journalByDate.get(j.date) || 0) + 1);
    });

    const notesByDate = new Map<string, number>();
    notes.forEach((n) => {
      if (n.createdAt) {
        const dKey = getLocalDateString(new Date(n.createdAt));
        notesByDate.set(dKey, (notesByDate.get(dKey) || 0) + 1);
      }
    });

    return {
      pagesByDate,
      readingSessionsByDate,
      tasksDoneByDate,
      tasksTouchedByDate,
      focusMinutesByDate,
      checklistByDate,
      journalByDate,
      notesByDate,
    };
  }, [books, tasks, focusSessions, checklistItems, journalEntries, notes]);

  // 1. Daily Telemetry Series + Prior Window Delta
  const { dailySeries, priorTotalTasks, priorTotalFocus, priorTotalPages } = useMemo(() => {
    const result: {
      dateStr: string;
      label: string;
      dayName: string;
      pages: number;
      tasksDone: number;
      focusMinutes: number;
    }[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = getLocalDateString(d);
      result.push({
        dateStr,
        label: `${d.getMonth() + 1}/${d.getDate()}`,
        dayName: dayNames[d.getDay()],
        pages: dailyMaps.pagesByDate.get(dateStr) || 0,
        tasksDone: dailyMaps.tasksDoneByDate.get(dateStr) || 0,
        focusMinutes: dailyMaps.focusMinutesByDate.get(dateStr) || 0,
      });
    }

    let pTasks = 0;
    let pFocus = 0;
    let pPages = 0;
    for (let i = daysCount * 2 - 1; i >= daysCount; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = getLocalDateString(d);
      pTasks += dailyMaps.tasksDoneByDate.get(dateStr) || 0;
      pFocus += dailyMaps.focusMinutesByDate.get(dateStr) || 0;
      pPages += dailyMaps.pagesByDate.get(dateStr) || 0;
    }

    return {
      dailySeries: result,
      priorTotalTasks: pTasks,
      priorTotalFocus: pFocus,
      priorTotalPages: pPages,
    };
  }, [dailyMaps, daysCount]);

  const metricValue = (d: (typeof dailySeries)[number]) =>
    chartMode === 'pages' ? d.pages : chartMode === 'focus' ? d.focusMinutes : d.tasksDone;

  const maxChartValue = useMemo(() => {
    const values = dailySeries.map(metricValue);
    if (chartMode === 'pages') return Math.ceil(Math.max(...values, 10) / 10) * 10;
    if (chartMode === 'focus') return Math.ceil(Math.max(...values, 25) / 15) * 15;
    return Math.ceil(Math.max(...values, 4) / 2) * 2;
  }, [dailySeries, chartMode]);

  const totalTasksInRange = useMemo(() => dailySeries.reduce((s, d) => s + d.tasksDone, 0), [dailySeries]);
  const totalPagesInRange = useMemo(() => dailySeries.reduce((s, d) => s + d.pages, 0), [dailySeries]);
  const totalFocusInRange = useMemo(() => dailySeries.reduce((s, d) => s + d.focusMinutes, 0), [dailySeries]);
  const avgPagesPerDay = useMemo(() => Math.round(totalPagesInRange / daysCount), [totalPagesInRange, daysCount]);

  const activeTotal = chartMode === 'pages' ? totalPagesInRange : chartMode === 'focus' ? totalFocusInRange : totalTasksInRange;
  const activePrior = chartMode === 'pages' ? priorTotalPages : chartMode === 'focus' ? priorTotalFocus : priorTotalTasks;
  const activeAvg = +(activeTotal / daysCount).toFixed(1);
  const deltaPct = activePrior > 0 ? Math.round(((activeTotal - activePrior) / activePrior) * 100) : activeTotal > 0 ? 100 : 0;

  const peakIndex = useMemo(() => {
    let bestIdx = -1;
    let bestVal = 0;
    dailySeries.forEach((d, idx) => {
      const v = metricValue(d);
      if (v > bestVal) {
        bestVal = v;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }, [dailySeries, chartMode]);

  // 2. Book Status & Category Breakdown
  const bookStatusDistribution = useMemo(() => {
    const counts: Record<BookStatus, number> = {
      reading: 0,
      finished: 0,
      'want-to-read': 0,
      paused: 0,
      abandoned: 0,
    };
    books.forEach((b) => {
      counts[b.status] = (counts[b.status] || 0) + 1;
    });
    const total = books.length || 1;
    return (Object.keys(BOOK_STATUSES) as BookStatus[]).map((status) => ({
      status,
      config: BOOK_STATUSES[status],
      count: counts[status] || 0,
      percentage: Math.round(((counts[status] || 0) / total) * 100),
    }));
  }, [books]);

  const categoryDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    books.forEach((b) => {
      const cat = b.category || 'Other';
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, count]) => ({
        name,
        count,
        percentage: Math.round((count / (books.length || 1)) * 100),
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
  }, [books]);

  // 3. Task Pipeline & Overdue Health
  const taskStats = useMemo(() => {
    const activeTasks = tasks.filter((t) => !t.archived);
    const total = activeTasks.length || 1;
    const backlog = activeTasks.filter((t) => t.column === 'BACKLOG').length;
    const todo = activeTasks.filter((t) => t.column === 'TODO').length;
    const doing = activeTasks.filter((t) => t.column === 'DOING').length;
    const done = activeTasks.filter((t) => t.column === 'DONE').length;
    const overdue = activeTasks.filter((t) => t.column !== 'DONE' && Boolean(t.dueDate && t.dueDate < todayStr)).length;

    const high = activeTasks.filter((t) => t.priority === 'high').length;
    const medium = activeTasks.filter((t) => t.priority === 'medium').length;
    const low = activeTasks.filter((t) => t.priority === 'low').length;

    return {
      total: activeTasks.length,
      overdue,
      backlog: { count: backlog, pct: Math.round((backlog / total) * 100) },
      todo: { count: todo, pct: Math.round((todo / total) * 100) },
      doing: { count: doing, pct: Math.round((doing / total) * 100) },
      done: { count: done, pct: Math.round((done / total) * 100) },
      priority: {
        high: { count: high, pct: Math.round((high / total) * 100) },
        medium: { count: medium, pct: Math.round((medium / total) * 100) },
        low: { count: low, pct: Math.round((low / total) * 100) },
      },
    };
  }, [tasks, todayStr]);

  // 4. Pareto 80/20 Metric
  const paretoAnalytics = useMemo(() => {
    const completed = tasks.filter((t) => t.column === 'DONE' && !t.archived);
    const completedHigh = completed.filter((t) => t.impact === 'high');
    const highImpactRatio = completed.length > 0 ? Math.round((completedHigh.length / completed.length) * 100) : 0;
    const highImpactFocusMinutes = completedHigh.reduce((sum, t) => sum + (t.focusMinutes || 0), 0);

    return {
      completedTotal: completed.length,
      completedHigh: completedHigh.length,
      highImpactRatio,
      totalFocusMinutes,
      highImpactFocusMinutes,
    };
  }, [tasks, totalFocusMinutes]);

  // 5. 28-Day Heatmap with Full Per-Day Telemetry
  const activityHeatmap = useMemo(() => {
    const days: {
      dateStr: string;
      day: number;
      weekday: string;
      activityCount: number;
      tasksDone: number;
      pages: number;
      focusMin: number;
      checklistDone: number;
      journals: number;
    }[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const shortDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (let i = 27; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = getLocalDateString(d);

      const readCount = dailyMaps.readingSessionsByDate.get(dateStr) || 0;
      const taskCount = dailyMaps.tasksTouchedByDate.get(dateStr) || 0;
      const checkCount = dailyMaps.checklistByDate.get(dateStr) || 0;
      const journalCount = dailyMaps.journalByDate.get(dateStr) || 0;
      const noteCount = dailyMaps.notesByDate.get(dateStr) || 0;

      days.push({
        dateStr,
        day: d.getDate(),
        weekday: shortDays[d.getDay()],
        activityCount: readCount + taskCount + checkCount + journalCount + noteCount,
        tasksDone: dailyMaps.tasksDoneByDate.get(dateStr) || 0,
        pages: dailyMaps.pagesByDate.get(dateStr) || 0,
        focusMin: dailyMaps.focusMinutesByDate.get(dateStr) || 0,
        checklistDone: checkCount,
        journals: journalCount,
      });
    }
    return days;
  }, [dailyMaps]);

  // 6. Overall Streak
  const overallStreakDays = useMemo(() => {
    const activeDates = new Set<string>();
    dailyMaps.readingSessionsByDate.forEach((_v, k) => activeDates.add(k));
    dailyMaps.tasksTouchedByDate.forEach((_v, k) => activeDates.add(k));
    dailyMaps.checklistByDate.forEach((_v, k) => activeDates.add(k));
    dailyMaps.journalByDate.forEach((_v, k) => activeDates.add(k));

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = getLocalDateString(yesterday);

    let streak = 0;
    const startFrom = activeDates.has(todayStr) ? new Date() : activeDates.has(yesterdayStr) ? yesterday : null;
    if (startFrom) {
      const check = new Date(startFrom);
      while (true) {
        const dStr = getLocalDateString(check);
        if (activeDates.has(dStr)) {
          streak += 1;
          check.setDate(check.getDate() - 1);
        } else {
          break;
        }
      }
    }
    return streak;
  }, [dailyMaps, todayStr]);

  // 7. Today Focus Queue Summary
  const todayPriorities = useMemo(() => {
    return tasks.filter((t) => !t.archived && (t.isTodayTop3 || t.column === 'DOING'));
  }, [tasks]);

  // Momentum Score
  const momentumScore = Math.min(100, Math.round(
    taskStats.done.pct * 0.35 +
    paretoAnalytics.highImpactRatio * 0.3 +
    Math.min(100, (paretoAnalytics.totalFocusMinutes / 120) * 100) * 0.2 +
    Math.min(100, overallStreakDays * 15) * 0.15
  ));

  // Smart Executive Coach Insight
  const coachInsight = useMemo(() => {
    if (taskStats.overdue > 0) {
      return {
        tone: 'amber' as const,
        title: `${taskStats.overdue} overdue task${taskStats.overdue > 1 ? 's' : ''} need rescheduling`,
        detail: 'Clearing or rescheduling overdue items prevents attention drag and sharpens daily focus.',
        cta: 'Review on Board',
        target: 'board' as ActiveAppView,
      };
    }
    if (taskStats.doing.count > 4) {
      return {
        tone: 'purple' as const,
        title: `WIP Bottleneck: ${taskStats.doing.count} tasks in "Doing"`,
        detail: 'Finishing 1–2 in-progress tasks before starting new ones dramatically boosts completion velocity.',
        cta: 'Focus on Board',
        target: 'board' as ActiveAppView,
      };
    }
    if (paretoAnalytics.totalFocusMinutes < 50) {
      return {
        tone: 'purple' as const,
        title: 'Unlock Deep Focus Momentum',
        detail: 'Run two 25-minute Focus Sprints on a High-Impact task today to lift your Momentum Index.',
        cta: 'Pick a Task',
        target: 'board' as ActiveAppView,
      };
    }
    return {
      tone: 'emerald' as const,
      title: 'Strong Execution Rhythm',
      detail: `You're maintaining a ${overallStreakDays}-day streak with ${taskStats.done.pct}% board completion.`,
      cta: 'Open Today',
      target: 'today' as ActiveAppView,
    };
  }, [taskStats, paretoAnalytics.totalFocusMinutes, overallStreakDays]);

  // SVG Chart Geometry
  const chartHeight = 185;
  const chartWidth = 580;
  const plotTop = 18;
  const plotBottom = chartHeight - 28;
  const plotHeight = plotBottom - plotTop;
  const barWidth = Math.max(8, Math.min(28, Math.floor((chartWidth - 60) / daysCount) - (daysCount > 14 ? 4 : 10)));

  const chartPoints = useMemo(() => {
    const spacing = (chartWidth - 54) / daysCount;
    return dailySeries.map((item, idx) => {
      const val = metricValue(item);
      const xCenter = 40 + idx * spacing + barWidth / 2;
      const barH = val > 0 ? Math.max(5, (val / maxChartValue) * plotHeight) : 3;
      const yTop = plotBottom - (val > 0 ? (val / maxChartValue) * plotHeight : 0);
      return { item, idx, val, x: 40 + idx * spacing, xCenter, yTop, barH };
    });
  }, [dailySeries, chartMode, daysCount, barWidth, maxChartValue, plotBottom, plotHeight]);

  const { line: trendLinePath, area: trendAreaPath } = useMemo(
    () => buildSmoothAreaPaths(chartPoints.map((p) => ({ x: p.xCenter, y: p.yTop })), plotBottom),
    [chartPoints, plotBottom]
  );

  // SVG Donut Geometry for Pipeline Split
  const donutSegments = useMemo(() => {
    const raw = [
      { id: 'DONE', label: 'Done', count: taskStats.done.count, pct: taskStats.done.pct, stroke: '#10b981', badge: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500' },
      { id: 'DOING', label: 'Doing', count: taskStats.doing.count, pct: taskStats.doing.pct, stroke: 'rgb(var(--color-primary-500-rgb, 139 92 246))', badge: 'text-purple-600 dark:text-purple-400', dot: 'bg-purple-500' },
      { id: 'TODO', label: 'To Do', count: taskStats.todo.count, pct: taskStats.todo.pct, stroke: '#3b82f6', badge: 'text-blue-600 dark:text-blue-400', dot: 'bg-blue-500' },
      { id: 'BACKLOG', label: 'Backlog', count: taskStats.backlog.count, pct: taskStats.backlog.pct, stroke: '#94a3b8', badge: 'text-slate-500 dark:text-slate-400', dot: 'bg-slate-400' },
    ];
    const radius = 40;
    const circumference = 2 * Math.PI * radius;
    const total = taskStats.total || 1;
    let cumulative = 0;
    return raw.map((seg) => {
      const fraction = taskStats.total > 0 ? seg.count / total : 0;
      const dash = fraction * circumference;
      const offset = -cumulative * circumference;
      cumulative += fraction;
      return { ...seg, radius, circumference, dash, offset };
    });
  }, [taskStats]);

  const inspectedDay = useMemo(() => {
    const target = selectedHeatDate || todayStr;
    return activityHeatmap.find((d) => d.dateStr === target) || activityHeatmap[activityHeatmap.length - 1] || null;
  }, [activityHeatmap, selectedHeatDate, todayStr]);

  const avgLineY = activeAvg > 0 ? plotBottom - Math.min(1, activeAvg / maxChartValue) * plotHeight : null;

  return (
    <div className="studio-page analytics-page max-w-7xl mx-auto space-y-5 animate-in fade-in duration-200 pb-20">
      {/* 1. Executive Telemetry Hero Banner */}
      <div className="studio-heading studio-surface road-page-surface relative overflow-hidden bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-7 shadow-xs">
        <div
          className="absolute -top-24 -right-16 w-96 h-96 rounded-full blur-3xl opacity-30 pointer-events-none"
          style={{ background: 'radial-gradient(circle, var(--color-primary-glow, rgba(139,92,246,0.35)), transparent 70%)' }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800/60">
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Executive Telemetry</span>
              <span className="opacity-40">•</span>
              <span className="font-mono">{daysCount}D Window</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              Performance &amp; <span className="purple-gradient-text">Intelligence</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
              Live cross-workspace telemetry uniting Today’s flow, Kanban execution, deep-work sprints, reading velocity, and daily habits.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            <div className="hidden xl:flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span>☀️ {todayPriorities.length} today</span>
              <span className="opacity-30">|</span>
              <span>📚 {books.length} books</span>
              <span className="opacity-30">|</span>
              <span>📝 {notes.length} notes</span>
            </div>

            {/* 7D / 14D / 30D Window Switcher */}
            <div className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl border border-slate-200/80 dark:border-slate-700">
              {(['7d', '14d', '30d'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setTimeRange(r)}
                  className={`px-3.5 py-1.5 text-xs font-extrabold rounded-xl transition-all cursor-pointer ${
                    timeRange === r
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {r.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Smart Executive Coach Insight Strip */}
        <div
          className={`relative z-10 mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
        >
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <span
              className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                coachInsight.tone === 'amber'
                  ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400'
                  : coachInsight.tone === 'emerald'
                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                  : 'bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400'
              }`}
            >
              {coachInsight.tone === 'amber' ? (
                <AlertTriangle className="w-3.5 h-3.5" />
              ) : coachInsight.tone === 'emerald' ? (
                <Award className="w-3.5 h-3.5" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
            </span>
            <div className="min-w-0 text-xs">
              <span className="font-extrabold text-slate-900 dark:text-white mr-1.5">{coachInsight.title} —</span>
              <span className="text-slate-500 dark:text-slate-400">{coachInsight.detail}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate(coachInsight.target)}
            className="self-start sm:self-auto shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800/60 hover:bg-purple-100 transition-colors cursor-pointer"
          >
            <span>{coachInsight.cta}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2. Hero Bento Grid: 3D Momentum Ring (5 cols) + 2x2 KPI Matrix (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: 3D Flip Momentum Gauge Card */}
        <div
          className={`lg:col-span-5 card-3d-flip cursor-pointer select-none ${isScoreFlipped ? 'is-flipped' : ''}`}
          onClick={() => setIsScoreFlipped((prev) => !prev)}
          role="button"
          tabIndex={0}
          aria-label="Flip 3D Momentum Score card"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsScoreFlipped((prev) => !prev);
            }
          }}
        >
          <div className="card-3d-flip-inner grid h-full">
            {/* Front */}
            <div className="card-3d-face col-start-1 row-start-1 studio-surface road-page-surface bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 shadow-xs flex flex-col justify-between gap-5 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  Momentum Index
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-xl border border-slate-200/60 dark:border-slate-700">
                  <RotateCw className="w-3 h-3" /> Formula
                </span>
              </div>

              <div className="flex items-center gap-5 sm:gap-6 my-auto">
                <div className="stage-3d relative w-32 h-32 flex items-center justify-center shrink-0">
                  <div
                    className="orbit-3d-ring absolute inset-0 rounded-full border-2 border-dashed opacity-60 pointer-events-none"
                    style={{ borderColor: 'rgb(var(--color-primary-400-rgb, 167 139 250))' }}
                  />
                  <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                    <circle cx="50" cy="50" r="42" stroke="currentColor" className="text-slate-100 dark:text-slate-800" strokeWidth="7" fill="transparent" />
                    <circle
                      cx="50"
                      cy="50"
                      r="33"
                      stroke="currentColor"
                      className="text-slate-100/70 dark:text-slate-800/70"
                      strokeWidth="3"
                      strokeDasharray="3 3"
                      fill="transparent"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      stroke="url(#momentumRingGrad)"
                      strokeWidth="7.5"
                      strokeLinecap="round"
                      strokeDasharray={263.89}
                      strokeDashoffset={263.89 - (263.89 * momentumScore) / 100}
                      fill="transparent"
                      className="transition-all duration-700 ease-out"
                    />
                    <defs>
                      <linearGradient id="momentumRingGrad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="rgb(var(--color-primary-400-rgb, 167 139 250))" />
                        <stop offset="100%" stopColor="rgb(var(--color-primary-600-rgb, 124 58 237))" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-black font-mono text-slate-900 dark:text-white tracking-tight">{momentumScore}</span>
                    <span className="text-[9px] uppercase tracking-widest text-slate-400 font-bold">SCORE</span>
                  </div>
                </div>

                <div className="space-y-2 min-w-0">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
                    {momentumScore >= 75 ? 'Elite Flow' : momentumScore >= 40 ? 'Steady Velocity' : 'Building Base'}
                  </span>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                    {momentumScore >= 75
                      ? 'Peak Execution Zone'
                      : momentumScore >= 40
                      ? 'Consistent Forward Motion'
                      : 'Ready for Lift-Off'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Click to flip card and inspect your 4-pillar score weights.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 pt-3.5 border-t border-slate-100 dark:border-slate-800 text-center text-xs">
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Done</div>
                  <div className="font-mono font-black text-slate-900 dark:text-white">{taskStats.done.pct}%</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-bold">80/20</div>
                  <div className="font-mono font-black text-amber-600 dark:text-amber-400">{paretoAnalytics.highImpactRatio}%</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Focus</div>
                  <div className="font-mono font-black text-purple-600 dark:text-purple-400">{paretoAnalytics.totalFocusMinutes}m</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Streak</div>
                  <div className="font-mono font-black text-orange-600 dark:text-orange-400">{overallStreakDays}d</div>
                </div>
              </div>
            </div>

            {/* Back */}
            <div className="card-3d-face-back col-start-1 row-start-1 studio-surface road-page-surface bg-slate-900 text-white border border-slate-700 rounded-3xl p-6 shadow-md flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-purple-300">Weighted Score Formula</span>
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                  <RotateCw className="w-3 h-3" /> Flip Back
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs my-auto">
                <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                  <div className="text-slate-400 text-[10px] uppercase">Delivery (35%)</div>
                  <div className="text-xl font-black font-mono mt-0.5">{taskStats.done.pct}%</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{paretoAnalytics.completedTotal} completed</div>
                </div>
                <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                  <div className="text-slate-400 text-[10px] uppercase">80/20 Impact (30%)</div>
                  <div className="text-xl font-black font-mono text-amber-300 mt-0.5">{paretoAnalytics.highImpactRatio}%</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{paretoAnalytics.completedHigh} high-impact</div>
                </div>
                <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                  <div className="text-slate-400 text-[10px] uppercase">Focus Time (20%)</div>
                  <div className="text-xl font-black font-mono text-purple-300 mt-0.5">{paretoAnalytics.totalFocusMinutes}m</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Target: 120m+</div>
                </div>
                <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                  <div className="text-slate-400 text-[10px] uppercase">Streak (15%)</div>
                  <div className="text-xl font-black font-mono text-orange-300 mt-0.5">{overallStreakDays}d</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Active days</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: 2x2 Bento KPI Matrix */}
        <div className="lg:col-span-7 stage-3d grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Tile 1: 80/20 High-Impact */}
          <div className="card-3d-tilt studio-surface road-page-surface bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-xs flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">80/20 High-Impact</span>
              <span className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-200/60 dark:border-amber-800/40">
                <Flame className="w-4 h-4" />
              </span>
            </div>
            <div>
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-black font-mono text-slate-900 dark:text-white">{paretoAnalytics.highImpactRatio}%</span>
                <span className="text-[11px] font-mono font-semibold text-amber-600 dark:text-amber-400">
                  {paretoAnalytics.highImpactFocusMinutes}m focused
                </span>
              </div>
              <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mt-2.5">
                <div className="h-full bg-gradient-to-r from-amber-400 to-orange-500 rounded-full transition-all duration-500" style={{ width: `${paretoAnalytics.highImpactRatio}%` }} />
              </div>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>{paretoAnalytics.completedHigh} of {paretoAnalytics.completedTotal} done tasks</span>
              <button type="button" onClick={() => onNavigate('board')} className="font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer inline-flex items-center gap-0.5">
                <span>Board</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Tile 2: Deep Work & Reading */}
          <div className="card-3d-tilt studio-surface road-page-surface bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-xs flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Deep Work &amp; Reading</span>
              <span className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center border border-purple-200/60 dark:border-purple-800/40">
                <Zap className="w-4 h-4" />
              </span>
            </div>
            <div>
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-black font-mono text-slate-900 dark:text-white">{paretoAnalytics.totalFocusMinutes}m</span>
                <span className="text-xs font-mono font-bold text-purple-600 dark:text-purple-400">
                  {totalPagesInRange} pages ({avgPagesPerDay}/d)
                </span>
              </div>
              <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mt-2.5">
                <div className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full transition-all duration-500" style={{ width: `${Math.min(100, Math.round((paretoAnalytics.totalFocusMinutes / 120) * 100))}%` }} />
              </div>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>{focusSessions.length} sprints logged</span>
              <button type="button" onClick={() => onNavigate('books')} className="font-bold text-purple-600 dark:text-purple-400 hover:underline cursor-pointer inline-flex items-center gap-0.5">
                <span>Library</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Tile 3: Delivery & Schedule Health */}
          <div className="card-3d-tilt studio-surface road-page-surface bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-xs flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Delivery Health</span>
              <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-200/60 dark:border-emerald-800/40">
                <CheckCircle2 className="w-4 h-4" />
              </span>
            </div>
            <div>
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-black font-mono text-slate-900 dark:text-white">
                  {taskStats.done.count}<span className="text-base font-semibold text-slate-400">/{taskStats.total}</span>
                </span>
                <span className={`text-xs font-mono font-bold ${taskStats.overdue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                  {taskStats.overdue > 0 ? `${taskStats.overdue} overdue` : '0 overdue ✓'}
                </span>
              </div>
              <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mt-2.5">
                <div className="h-full bg-emerald-500 rounded-full transition-all duration-500" style={{ width: `${taskStats.done.pct}%` }} />
              </div>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>{taskStats.doing.count} active in Doing</span>
              <button type="button" onClick={() => onNavigate('calendar')} className="font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer inline-flex items-center gap-0.5">
                <span>Calendar</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Tile 4: Consistency Streak & Notes */}
          <div className="card-3d-tilt studio-surface road-page-surface bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-xs flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Consistency &amp; Notes</span>
              <span className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400 flex items-center justify-center border border-teal-200/60 dark:border-teal-800/40">
                <Target className="w-4 h-4" />
              </span>
            </div>
            <div>
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-black font-mono text-slate-900 dark:text-white">
                  {overallStreakDays}d
                </span>
                <span className="text-xs font-mono font-bold text-orange-600 dark:text-orange-400">
                  🔥 Active streak
                </span>
              </div>
              <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mt-2.5">
                <div
                  className="h-full bg-gradient-to-r from-teal-400 to-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, overallStreakDays * 14)}%` }}
                />
              </div>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>{notes.length} sticky notes saved</span>
              <button type="button" onClick={() => onNavigate('today')} className="font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer inline-flex items-center gap-0.5">
                <span>Open Today</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Middle Bento Row: Dual-Layer Area+Bar Telemetry Chart (8 cols) + SVG Donut Pipeline (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Dual-Layer Area + Bar Chart */}
        <div className="lg:col-span-8 studio-surface road-page-surface bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-purple-600" />
                  {chartMode === 'tasks'
                    ? 'Task Completion Velocity'
                    : chartMode === 'focus'
                    ? 'Deep Focus Minutes'
                    : 'Reading Velocity (Pages)'}
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-extrabold ${
                    deltaPct >= 0
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
                      : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60'
                  }`}
                  title="Change vs previous period of equal length"
                >
                  {deltaPct >= 0 ? `+${deltaPct}%` : `${deltaPct}%`} vs prior {daysCount}d
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Daily total: <strong className="font-mono text-slate-700 dark:text-slate-200">{activeTotal}</strong> · Daily avg:{' '}
                <strong className="font-mono text-slate-700 dark:text-slate-200">{activeAvg}</strong>/day
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-700 text-xs font-bold">
                {([
                  { id: 'tasks' as const, label: 'Tasks' },
                  { id: 'focus' as const, label: 'Focus Min' },
                  { id: 'pages' as const, label: 'Pages' },
                ]).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setChartMode(tab.id)}
                    className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                      chartMode === tab.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="relative pt-2">
            <svg key={`${timeRange}-${chartMode}`} viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-56 overflow-visible">
              <defs>
                <linearGradient id="bentoBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgb(var(--color-primary-500-rgb, 139 92 246))" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="rgb(var(--color-primary-700-rgb, 109 40 217))" stopOpacity="0.55" />
                </linearGradient>
                <linearGradient id="bentoAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgb(var(--color-primary-400-rgb, 167 139 250))" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="rgb(var(--color-primary-400-rgb, 167 139 250))" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid Lines */}
              {[0, 0.33, 0.66, 1].map((pct) => {
                const y = plotBottom - pct * plotHeight;
                const value = Math.round(pct * maxChartValue);
                return (
                  <g key={pct}>
                    <line
                      x1={32}
                      y1={y}
                      x2={chartWidth - 8}
                      y2={y}
                      stroke="currentColor"
                      className="text-slate-100 dark:text-slate-800"
                      strokeWidth="1"
                      strokeDasharray={pct > 0 ? '3 3' : undefined}
                    />
                    <text x={25} y={y + 3} textAnchor="end" fontSize="9" fill="#94a3b8" className="font-mono font-medium select-none">
                      {value}
                    </text>
                  </g>
                );
              })}

              {/* Smooth Area + Trend Curve */}
              {trendAreaPath && <path d={trendAreaPath} fill="url(#bentoAreaGrad)" className="pointer-events-none" />}
              {trendLinePath && (
                <path
                  d={trendLinePath}
                  fill="none"
                  stroke="rgb(var(--color-primary-400-rgb, 167 139 250))"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="pointer-events-none opacity-85"
                />
              )}

              {/* Daily Average Reference Line */}
              {avgLineY !== null && (
                <g className="pointer-events-none">
                  <line
                    x1={32}
                    y1={avgLineY}
                    x2={chartWidth - 8}
                    y2={avgLineY}
                    stroke="#f59e0b"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                    opacity="0.7"
                  />
                  <text x={chartWidth - 10} y={avgLineY - 4} textAnchor="end" fontSize="8.5" fill="#f59e0b" className="font-mono font-bold">
                    Avg {activeAvg}
                  </text>
                </g>
              )}

              {/* Bars + Nodes + Labels */}
              {chartPoints.map(({ item, idx, val, x, xCenter, yTop, barH }) => {
                const isHovered = hoveredBarIndex === idx;
                const isPeak = idx === peakIndex && val > 0;
                const showLabel = daysCount <= 14 || idx % 2 === 0 || idx === daysCount - 1;
                return (
                  <g
                    key={item.dateStr}
                    onMouseEnter={() => setHoveredBarIndex(idx)}
                    onMouseLeave={() => setHoveredBarIndex(null)}
                    className="cursor-pointer"
                  >
                    {/* Hover column highlight */}
                    <rect
                      x={x - 3}
                      y={plotTop}
                      width={barWidth + 6}
                      height={plotHeight}
                      rx="6"
                      className={isHovered ? 'fill-purple-100/60 dark:fill-purple-900/25' : 'fill-transparent'}
                    />
                    {/* Rounded bar */}
                    <rect
                      x={x}
                      y={plotBottom - barH}
                      width={barWidth}
                      height={barH}
                      rx={Math.min(6, barWidth / 2)}
                      fill={val > 0 ? (isHovered ? 'rgb(var(--color-primary-400-rgb, 167 139 250))' : 'url(#bentoBarGrad)') : undefined}
                      className={`analytics-bar transition-all duration-200 ${val > 0 ? '' : 'fill-slate-200/80 dark:fill-slate-800'}`}
                      style={{ animationDelay: `${Math.min(idx * 24, 360)}ms` }}
                    />
                    {/* Data node dot */}
                    {val > 0 && (
                      <circle
                        cx={xCenter}
                        cy={yTop}
                        r={isHovered || isPeak ? 3.5 : 2}
                        fill={isPeak ? '#fbbf24' : '#ffffff'}
                        stroke="rgb(var(--color-primary-600-rgb, 124 58 237))"
                        strokeWidth="1.5"
                      />
                    )}
                    {/* Peak crown marker */}
                    {isPeak && (
                      <text x={xCenter} y={Math.max(10, yTop - 7)} textAnchor="middle" fontSize="8.5" fill="#f59e0b" className="font-mono font-extrabold select-none">
                        ★ {val}
                      </text>
                    )}
                    {/* X-axis label */}
                    {showLabel && (
                      <text
                        x={xCenter}
                        y={chartHeight - 8}
                        textAnchor="middle"
                        fontSize={daysCount > 14 ? '8' : '9.5'}
                        fill={isHovered ? 'rgb(var(--color-primary-500-rgb, 139 92 246))' : '#64748b'}
                        className="font-semibold select-none"
                      >
                        {daysCount <= 7 ? item.dayName : item.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Floating Hover Tooltip */}
            {hoveredBarIndex !== null && dailySeries[hoveredBarIndex] && (
              <div className="absolute top-1 left-12 sm:left-auto sm:right-4 bg-slate-900/95 text-white px-3.5 py-2 rounded-2xl text-xs shadow-xl border border-white/10 flex items-center gap-3 pointer-events-none">
                <span className="font-bold text-slate-200">
                  {dailySeries[hoveredBarIndex].dayName}, {dailySeries[hoveredBarIndex].label}
                </span>
                <span className="font-mono font-extrabold text-amber-300">
                  ✓ {dailySeries[hoveredBarIndex].tasksDone} tasks
                </span>
                <span className="font-mono font-bold text-purple-300">
                  ⏱ {dailySeries[hoveredBarIndex].focusMinutes}m
                </span>
                <span className="font-mono font-bold text-sky-300">
                  📖 {dailySeries[hoveredBarIndex].pages}p
                </span>
              </div>
            )}
          </div>
        </div>

        {/* SVG Donut Pipeline Split + Priority Mix */}
        <div className="lg:col-span-4 studio-surface road-page-surface bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <PieChartIcon className="w-4 h-4 text-emerald-600" />
                Pipeline Donut
              </h3>
              <p className="text-xs text-slate-500">{taskStats.total} active board tasks</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('board')}
              className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:underline cursor-pointer inline-flex items-center gap-0.5"
            >
              <span>Board</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Interactive SVG Donut + Legend */}
          <div className="flex items-center gap-4 my-auto">
            <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
              <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100" aria-label="Task pipeline donut chart">
                <circle cx="50" cy="50" r="40" stroke="currentColor" className="text-slate-100 dark:text-slate-800" strokeWidth="12" fill="transparent" />
                {donutSegments.map((seg) =>
                  seg.dash > 0 ? (
                    <circle
                      key={seg.id}
                      cx="50"
                      cy="50"
                      r={seg.radius}
                      stroke={seg.stroke}
                      strokeWidth={hoveredSegment === seg.id ? 14.5 : 12}
                      strokeDasharray={`${seg.dash} ${seg.circumference}`}
                      strokeDashoffset={seg.offset}
                      fill="transparent"
                      className="transition-all duration-300 cursor-pointer"
                      onMouseEnter={() => setHoveredSegment(seg.id)}
                      onMouseLeave={() => setHoveredSegment(null)}
                    />
                  ) : null
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-lg font-black font-mono text-slate-900 dark:text-white">
                  {hoveredSegment
                    ? `${donutSegments.find((s) => s.id === hoveredSegment)?.pct ?? 0}%`
                    : `${taskStats.done.pct}%`}
                </span>
                <span className="text-[9px] uppercase tracking-wider font-bold text-slate-400">
                  {hoveredSegment ? donutSegments.find((s) => s.id === hoveredSegment)?.label : 'Done'}
                </span>
              </div>
            </div>

            <div className="flex-1 space-y-1.5 text-xs min-w-0">
              {donutSegments.map((seg) => (
                <div
                  key={seg.id}
                  onMouseEnter={() => setHoveredSegment(seg.id)}
                  onMouseLeave={() => setHoveredSegment(null)}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl border transition-colors cursor-pointer ${
                    hoveredSegment === seg.id
                      ? 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600'
                      : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/60 dark:border-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200 truncate">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${seg.dot}`} />
                    <span>{seg.label}</span>
                  </span>
                  <span className={`font-mono font-bold ${seg.badge}`}>
                    {seg.count} <span className="text-[10px] opacity-70">({seg.pct}%)</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Stacked Priority Bar */}
          <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <span>Priority Distribution</span>
              <span className="font-mono">
                H:{taskStats.priority.high.count} · M:{taskStats.priority.medium.count} · L:{taskStats.priority.low.count}
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
              {taskStats.priority.high.pct > 0 && (
                <div style={{ width: `${taskStats.priority.high.pct}%` }} className="bg-rose-500 h-full" title={`High: ${taskStats.priority.high.count}`} />
              )}
              {taskStats.priority.medium.pct > 0 && (
                <div style={{ width: `${taskStats.priority.medium.pct}%` }} className="bg-amber-500 h-full" title={`Medium: ${taskStats.priority.medium.count}`} />
              )}
              {taskStats.priority.low.pct > 0 && (
                <div style={{ width: `${taskStats.priority.low.pct}%` }} className="bg-slate-400 h-full" title={`Low: ${taskStats.priority.low.count}`} />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Activity Heatmap with Interactive Day Inspector (7 cols) + Goals & Mindset Pulse (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Interactive 28-Day Heatmap */}
        <div className="lg:col-span-7 studio-surface road-page-surface bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-purple-600" />
                28-Day Consistency Matrix
              </h3>
              <p className="text-xs text-slate-500">Click any date tile to inspect that day's activity</p>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <span>Less</span>
              <span className="w-3 h-3 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
              <span className="w-3 h-3 rounded bg-purple-200 dark:bg-purple-900/70" />
              <span className="w-3 h-3 rounded bg-purple-400" />
              <span className="w-3 h-3 rounded bg-purple-600" />
              <span>More</span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {activityHeatmap.map((cell, index) => {
              const isSelected = inspectedDay?.dateStr === cell.dateStr;
              let bgClass = 'bg-slate-100 dark:bg-slate-800/80 border-slate-200/90 dark:border-slate-700/80 text-slate-500 dark:text-slate-400';
              if (cell.activityCount >= 5) bgClass = 'bg-purple-600 text-white border-purple-500 shadow-xs';
              else if (cell.activityCount >= 3) bgClass = 'bg-purple-500/85 text-white border-purple-400';
              else if (cell.activityCount >= 1) bgClass = 'bg-purple-100 dark:bg-purple-950/70 text-purple-900 dark:text-purple-200 border-purple-300 dark:border-purple-700';

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedHeatDate(cell.dateStr)}
                  title={`${cell.weekday} ${cell.dateStr}: ${cell.activityCount} actions`}
                  style={{ animationDelay: `${index * 12}ms` }}
                  className={`analytics-heat-cell h-11 rounded-xl border flex flex-col items-center justify-center transition-all hover:scale-105 cursor-pointer ${bgClass} ${
                    isSelected ? 'ring-2 ring-amber-400 scale-105' : ''
                  }`}
                >
                  <span className="text-[9px] uppercase opacity-70 leading-none">{cell.weekday.slice(0, 2)}</span>
                  <span className="font-mono text-xs font-extrabold leading-tight mt-0.5">{cell.day}</span>
                </button>
              );
            })}
          </div>

          {/* Selected Day Telemetry Inspector */}
          {inspectedDay && (
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-purple-500" />
                <span>
                  {inspectedDay.dateStr === todayStr ? 'Today' : `${inspectedDay.weekday}, ${inspectedDay.dateStr}`}
                </span>
                <span className="px-2 py-0.5 rounded-full font-mono text-[10px] bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                  {inspectedDay.activityCount} actions
                </span>
              </div>
              <div className="flex items-center gap-3 flex-wrap font-mono text-[11px] text-slate-600 dark:text-slate-300">
                <span>✓ {inspectedDay.tasksDone} done</span>
                <span>⏱ {inspectedDay.focusMin}m</span>
                <span>📖 {inspectedDay.pages}p</span>
              </div>
            </div>
          )}
        </div>

        {/* Right: Today's Priorities + Mindset & Vault Pulse */}
        <div className="lg:col-span-5 studio-surface road-page-surface bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
          {/* Today's Priorities */}
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Target className="w-4 h-4 text-purple-600" />
                Today’s Active Priorities
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('today')}
                className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:underline cursor-pointer inline-flex items-center gap-0.5"
              >
                <span>Today ({todayPriorities.length})</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {todayPriorities.length === 0 ? (
              <p className="text-xs text-slate-400 py-2">
                No tasks starred for Today yet. Open Today to queue your top priorities.
              </p>
            ) : (
              <div className="space-y-2">
                {todayPriorities.slice(0, 4).map((t) => (
                  <div key={t.id} className="flex items-center justify-between text-xs gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                    <span className={`font-bold truncate ${t.column === 'DONE' ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-100'}`}>
                      {t.title}
                    </span>
                    <span className="font-mono text-[10px] font-bold text-purple-600 dark:text-purple-400 shrink-0">
                      {t.column}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sticky Notes & Knowledge Vault Summary */}
          <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 text-xs">
              <span className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
                <BookMarked className="w-3.5 h-3.5 text-amber-500" />
                <span>Sticky Notes &amp; Ideas</span>
              </span>
              <button
                type="button"
                onClick={() => onNavigate('notes')}
                className="font-mono font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
              >
                {notes.length} notes →
              </button>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 text-xs">
              <span className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
                <Wallet className="w-3.5 h-3.5 text-emerald-500" />
                <span>Money Tracker &amp; Monthly Bills</span>
              </span>
              <button
                type="button"
                onClick={() => onNavigate('finance')}
                className="font-mono font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                Open Finance →
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Bottom Bento Row: Library Shelf Breakdown (5 cols) + Focus Sprint History (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Library & Genres */}
        <div className="lg:col-span-5 studio-surface road-page-surface bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-600" />
              Reading Room Breakdown
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('books')}
              className="text-xs font-mono font-bold text-purple-600 dark:text-purple-400 hover:underline cursor-pointer"
            >
              {books.length} books →
            </button>
          </div>

          <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
            {bookStatusDistribution.map((item) => {
              if (item.count === 0) return null;
              const colorMap: Record<BookStatus, string> = {
                reading: 'bg-purple-600',
                finished: 'bg-emerald-500',
                'want-to-read': 'bg-amber-500',
                paused: 'bg-slate-400',
                abandoned: 'bg-rose-500',
              };
              return (
                <div
                  key={item.status}
                  style={{ width: `${item.percentage}%` }}
                  className={`${colorMap[item.status]} h-full`}
                  title={`${item.config.label}: ${item.count} (${item.percentage}%)`}
                />
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
            {bookStatusDistribution.filter((i) => i.count > 0).map((item) => (
              <span key={item.status} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold">
                <span>{item.config.icon}</span>
                <span>{item.config.label}: {item.count}</span>
              </span>
            ))}
          </div>

          <div className="space-y-2 pt-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Layers className="w-3 h-3" /> Top Categories
            </div>
            {categoryDistribution.length > 0 ? (
              <div className="space-y-2">
                {categoryDistribution.map((cat) => (
                  <div key={cat.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">#{cat.name}</span>
                      <span className="font-mono text-slate-500">{cat.count} ({cat.percentage}%)</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full" style={{ width: `${cat.percentage}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 py-2">Add books to see genre telemetry.</p>
            )}
          </div>
        </div>

        {/* Focus Sprint History Log */}
        <div className="lg:col-span-7 studio-surface road-page-surface bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-purple-600" />
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">Deep Focus Sprint Log</h3>
            </div>
            <span className="text-xs font-mono font-bold text-slate-500">
              {focusSessions.length} sprint{focusSessions.length === 1 ? '' : 's'} · {paretoAnalytics.totalFocusMinutes}m total
            </span>
          </div>
          {focusSessions.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-xs text-slate-400">
                Complete a Focus Mode sprint on any Board task to build your deep-work telemetry log.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('board')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-purple-600 text-white hover:bg-purple-700 cursor-pointer transition-colors"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Start a Focus Sprint</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {focusSessions.slice(0, 6).map((s) => (
                <div key={s.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-800 dark:text-slate-100 truncate">{s.taskTitle}</div>
                    <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                      ⏱ {s.durationMinutes}m · {new Date(s.completedAt).toLocaleDateString()}
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                    s.progressQuality === 'yes'
                      ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                      : s.progressQuality === 'partly'
                      ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                      : 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                  }`}>
                    {s.progressQuality === 'yes' ? '✓ Flow' : s.progressQuality}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
