import React, { useState, useMemo } from 'react';
import { Task } from '../../types/task';
import { Note } from '../../types/note';
import { Book, BOOK_STATUSES, BookStatus } from '../../types/book';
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
  Sparkles,
  Zap,
} from 'lucide-react';

interface AnalyticsPageProps {
  tasks: Task[];
  notes: Note[];
  books: Book[];
  onNavigate: (view: 'board' | 'notes' | 'books') => void;
}

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({
  tasks,
  notes,
  books,
  onNavigate,
}) => {
  const [timeRange, setTimeRange] = useState<'7d' | '14d' | '30d'>('7d');
  const [hoveredBarIndex, setHoveredBarIndex] = useState<number | null>(null);

  const daysCount = timeRange === '7d' ? 7 : timeRange === '14d' ? 14 : 30;

  // 1. Generate Daily Reading Activity Data
  const dailyReadingData = useMemo(() => {
    const result: { dateStr: string; label: string; dayName: string; pages: number }[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const dayName = dayNames[d.getDay()];
      const label = `${d.getMonth() + 1}/${d.getDate()}`;

      // Sum pages read from reading sessions on this date
      let pages = 0;
      books.forEach((b) => {
        b.sessions?.forEach((s) => {
          if (s.date === dateStr) {
            pages += s.pagesRead;
          }
        });
      });

      result.push({ dateStr, label, dayName, pages });
    }

    return result;
  }, [books, daysCount]);

  const maxPages = useMemo(() => {
    const max = Math.max(...dailyReadingData.map((d) => d.pages), 10);
    return Math.ceil(max / 10) * 10;
  }, [dailyReadingData]);

  const totalPagesInRange = useMemo(() => {
    return dailyReadingData.reduce((acc, curr) => acc + curr.pages, 0);
  }, [dailyReadingData]);

  const avgPagesPerDay = useMemo(() => {
    return Math.round(totalPagesInRange / daysCount);
  }, [totalPagesInRange, daysCount]);

  // 2. Book Status Breakdown
  const bookStatusDistribution = useMemo(() => {
    const counts: Record<BookStatus, number> = {
      'reading': 0,
      'finished': 0,
      'want-to-read': 0,
      'paused': 0,
      'abandoned': 0,
    };
    books.forEach((b) => {
      counts[b.status] = (counts[b.status] || 0) + 1;
    });

    const total = books.length || 1;
    return (Object.keys(BOOK_STATUSES) as BookStatus[]).map((status) => {
      const count = counts[status] || 0;
      const percentage = Math.round((count / total) * 100);
      return {
        status,
        config: BOOK_STATUSES[status],
        count,
        percentage,
      };
    });
  }, [books]);

  // 3. Category Breakdown
  const categoryDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    books.forEach((b) => {
      const cat = b.category || 'Other';
      counts[cat] = (counts[cat] || 0) + 1;
    });

    const entries = Object.entries(counts)
      .map(([name, count]) => ({
        name,
        count,
        percentage: Math.round((count / (books.length || 1)) * 100),
      }))
      .sort((a, b) => b.count - a.count);

    return entries.slice(0, 6);
  }, [books]);

  // 4. Task Column Breakdown
  const taskColumnDistribution = useMemo(() => {
    const total = tasks.length || 1;
    const backlog = tasks.filter((t) => t.column === 'BACKLOG').length;
    const todo = tasks.filter((t) => t.column === 'TODO').length;
    const doing = tasks.filter((t) => t.column === 'DOING').length;
    const done = tasks.filter((t) => t.column === 'DONE').length;

    return {
      total: tasks.length,
      backlog: { count: backlog, pct: Math.round((backlog / total) * 100) },
      todo: { count: todo, pct: Math.round((todo / total) * 100) },
      doing: { count: doing, pct: Math.round((doing / total) * 100) },
      done: { count: done, pct: Math.round((done / total) * 100) },
    };
  }, [tasks]);

  // High-Impact Work Statistics (Pareto 80/20 Metric)
  const paretoAnalytics = useMemo(() => {
    const completed = tasks.filter((t) => t.column === 'DONE' && !t.archived);
    const completedHigh = completed.filter((t) => t.impact === 'high');
    const completedMed = completed.filter((t) => t.impact === 'medium');
    const completedLow = completed.filter((t) => !t.impact || t.impact === 'low');

    const highImpactRatio = completed.length > 0
      ? Math.round((completedHigh.length / completed.length) * 100)
      : 0;

    const totalFocusMinutes = tasks.reduce((sum, t) => sum + (t.focusMinutes || 0), 0);
    const highImpactFocusMinutes = completedHigh.reduce((sum, t) => sum + (t.focusMinutes || 0), 0);

    return {
      completedTotal: completed.length,
      completedHigh: completedHigh.length,
      completedMed: completedMed.length,
      completedLow: completedLow.length,
      highImpactRatio,
      totalFocusMinutes,
      highImpactFocusMinutes,
    };
  }, [tasks]);

  // 5. Task Priority Breakdown
  const taskPriorityDistribution = useMemo(() => {
    const total = tasks.length || 1;
    const high = tasks.filter((t) => t.priority === 'high').length;
    const medium = tasks.filter((t) => t.priority === 'medium').length;
    const low = tasks.filter((t) => t.priority === 'low').length;

    return {
      high: { count: high, pct: Math.round((high / total) * 100) },
      medium: { count: medium, pct: Math.round((medium / total) * 100) },
      low: { count: low, pct: Math.round((low / total) * 100) },
    };
  }, [tasks]);

  // 6. 28-Day Activity Heatmap Grid
  const activityHeatmap = useMemo(() => {
    const days = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 27; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];

      let activityCount = 0;
      // Reading sessions
      books.forEach((b) => {
        b.sessions?.forEach((s) => {
          if (s.date === dateStr) activityCount += 1;
        });
      });
      // Task updates
      tasks.forEach((t) => {
        if (new Date(t.updatedAt).toISOString().split('T')[0] === dateStr) {
          activityCount += 1;
        }
      });
      // Notes
      notes.forEach((n) => {
        if (new Date(n.createdAt).toISOString().split('T')[0] === dateStr) {
          activityCount += 1;
        }
      });

      days.push({
        dateStr,
        day: d.getDate(),
        activityCount,
      });
    }

    return days;
  }, [books, tasks, notes]);

  // SVG Chart Geometry
  const chartHeight = 160;
  const chartWidth = 540;
  const barWidth = Math.max(10, Math.floor((chartWidth - 40) / daysCount) - 6);

  return (
    <div className="space-y-6 pb-16">
      {/* Top Header & Timeframe Selector */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white/80 backdrop-blur-xs border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-center">
              <BarChart3 className="w-4 h-4 text-purple-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 leading-none">
                Execution & Focus Analytics
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Visual insights across your high-impact work, focus sessions, and board execution.
              </p>
            </div>
          </div>
        </div>

        {/* Timeframe Pill Selector */}
        <div className="inline-flex p-1 bg-slate-100/90 rounded-xl border border-slate-200/80 self-end sm:self-auto">
          {(['7d', '14d', '30d'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setTimeRange(r)}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                timeRange === r
                  ? 'bg-white text-purple-700 shadow-2xs font-bold'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {r === '7d' ? '7 Days' : r === '14d' ? '14 Days' : '30 Days'}
            </button>
          ))}
        </div>
      </div>

      {/* High-Impact Work Showcase Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-amber-200 bg-amber-50/20 p-5 rounded-2xl shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-amber-900">
            <span>High-Impact Work %</span>
            <Flame className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-3xl font-black text-amber-950">
            {paretoAnalytics.highImpactRatio}%
          </div>
          <p className="text-xs text-amber-800 font-medium leading-relaxed">
            {paretoAnalytics.completedHigh} of {paretoAnalytics.completedTotal} completed tasks were high impact.
          </p>
        </div>

        <div className="bg-white border border-purple-200 p-5 rounded-2xl shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-purple-900">
            <span>Deep Work Logged</span>
            <Zap className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-3xl font-black text-purple-950">
            {paretoAnalytics.totalFocusMinutes}m
          </div>
          <p className="text-xs text-purple-700 font-medium leading-relaxed">
            Across 25-minute Pomodoro sprints.
          </p>
        </div>

        <div className="bg-white border border-emerald-200 p-5 rounded-2xl shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-900">
            <span>Total Delivered</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-3xl font-black text-emerald-950">
            {paretoAnalytics.completedTotal}
          </div>
          <p className="text-xs text-emerald-700 font-medium leading-relaxed">
            Tasks finished and moved to Done.
          </p>
        </div>
      </div>

      {/* Metric Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Metric 1: Reading Velocity */}
        <div className="bg-white/90 border border-purple-200/80 rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Pages Read
            </span>
            <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center">
              <BookOpen className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="my-2">
            <div className="text-2xl font-bold text-purple-700 font-mono">
              {totalPagesInRange.toLocaleString()}
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              ~{avgPagesPerDay} pages / day ({timeRange})
            </p>
          </div>
          <button
            onClick={() => onNavigate('books')}
            className="flex items-center gap-1 text-[11px] font-semibold text-purple-700 hover:text-purple-900 cursor-pointer pt-1"
          >
            <span>View Library</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>

        {/* Metric 2: Task Completion Rate */}
        <div className="bg-white/90 border border-emerald-200/80 rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Completion Rate
            </span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="my-2">
            <div className="text-2xl font-bold text-emerald-700 font-mono">
              {taskColumnDistribution.done.pct}%
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              {taskColumnDistribution.done.count} of {taskColumnDistribution.total} tasks completed
            </p>
          </div>
          <button
            onClick={() => onNavigate('board')}
            className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 cursor-pointer pt-1"
          >
            <span>Open Board</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>

        {/* Metric 3: Active Streak */}
        <div className="bg-white/90 border border-orange-200/80 rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Daily Streak
            </span>
            <div className="w-7 h-7 rounded-lg bg-orange-50 text-orange-700 flex items-center justify-center">
              <Flame className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="my-2">
            <div className="text-2xl font-bold text-orange-700 font-mono">
              {books.some((b) => b.sessions && b.sessions.length > 0) ? 'Active' : 'Starting'}
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Consistent daily habit loops
            </p>
          </div>
          <div className="flex items-center gap-1 text-[11px] text-orange-800 font-medium pt-1">
            <Sparkles className="w-3 h-3" />
            <span>Keep your momentum</span>
          </div>
        </div>

        {/* Metric 4: Ideas & Notes Captured */}
        <div className="bg-white/90 border border-amber-200/80 rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Captured Insights
            </span>
            <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <Zap className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="my-2">
            <div className="text-2xl font-bold text-amber-800 font-mono">
              {notes.length + books.reduce((acc, b) => acc + (b.notes?.length || 0) + (b.ideas?.length || 0), 0)}
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              {notes.length} sticky notes · {books.reduce((acc, b) => acc + (b.ideas?.length || 0), 0)} book ideas
            </p>
          </div>
          <button
            onClick={() => onNavigate('notes')}
            className="flex items-center gap-1 text-[11px] font-semibold text-amber-800 hover:text-amber-950 cursor-pointer pt-1"
          >
            <span>View Notes</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Main Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Chart 1: Daily Reading Velocity Bar Chart (Takes 2 Columns) */}
        <div className="lg:col-span-2 bg-white/90 border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-purple-600" />
                Reading Activity Trend
              </h3>
              <p className="text-xs text-slate-500">
                Pages read per day over the selected timeframe
              </p>
            </div>
            <span className="text-xs font-bold text-purple-700 font-mono bg-purple-50 px-2.5 py-1 rounded-lg border border-purple-200">
              {totalPagesInRange} pages total
            </span>
          </div>

          {/* Pure SVG Bar Chart */}
          <div className="relative pt-2">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="w-full h-44 overflow-visible"
            >
              {/* Grid Lines */}
              {[0, 0.33, 0.66, 1].map((pct) => {
                const y = chartHeight - 24 - pct * (chartHeight - 40);
                const value = Math.round(pct * maxPages);
                return (
                  <g key={pct}>
                    <line
                      x1={30}
                      y1={y}
                      x2={chartWidth - 10}
                      y2={y}
                      stroke="#f1f5f9"
                      strokeWidth="1"
                      strokeDasharray={pct > 0 ? '3 3' : undefined}
                    />
                    <text
                      x={22}
                      y={y + 3}
                      textAnchor="end"
                      fontSize="9"
                      fill="#94a3b8"
                      className="font-mono font-medium select-none"
                    >
                      {value}
                    </text>
                  </g>
                );
              })}

              {/* Bars */}
              {dailyReadingData.map((item, idx) => {
                const spacing = (chartWidth - 50) / daysCount;
                const x = 38 + idx * spacing;
                const barH = item.pages > 0 ? (item.pages / maxPages) * (chartHeight - 40) : 3;
                const y = chartHeight - 24 - barH;
                const isHovered = hoveredBarIndex === idx;

                return (
                  <g
                    key={item.dateStr}
                    onMouseEnter={() => setHoveredBarIndex(idx)}
                    onMouseLeave={() => setHoveredBarIndex(null)}
                    className="cursor-pointer transition-opacity"
                  >
                    {/* Bar Background Glow / Hover */}
                    <rect
                      x={x - 2}
                      y={chartHeight - 24 - (chartHeight - 40)}
                      width={barWidth + 4}
                      height={chartHeight - 40}
                      fill={isHovered ? '#f3e8ff' : 'transparent'}
                      rx="6"
                    />

                    {/* Bar */}
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={barH}
                      fill={
                        item.pages > 0
                          ? isHovered
                            ? '#7e22ce'
                            : 'url(#purpleGradient)'
                          : '#e2e8f0'
                      }
                      rx="3"
                      className="transition-all duration-200"
                    />

                    {/* X-axis Day Label */}
                    <text
                      x={x + barWidth / 2}
                      y={chartHeight - 8}
                      textAnchor="middle"
                      fontSize={daysCount > 14 ? '7' : '9'}
                      fill={isHovered ? '#9333ea' : '#64748b'}
                      className="font-medium select-none"
                    >
                      {daysCount <= 7 ? item.dayName : item.label}
                    </text>
                  </g>
                );
              })}

              {/* Gradients */}
              <defs>
                <linearGradient id="purpleGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#9333ea" />
                  <stop offset="100%" stopColor="#c084fc" />
                </linearGradient>
              </defs>
            </svg>

            {/* Interactive Tooltip Card */}
            {hoveredBarIndex !== null && dailyReadingData[hoveredBarIndex] && (
              <div className="absolute top-2 right-4 bg-slate-900 text-white px-3 py-1.5 rounded-xl text-xs shadow-lg animate-in fade-in duration-100 flex items-center gap-2 pointer-events-none">
                <span className="font-semibold">
                  {dailyReadingData[hoveredBarIndex].dayName},{' '}
                  {dailyReadingData[hoveredBarIndex].label}
                </span>
                <span className="text-purple-300 font-mono font-bold">
                  {dailyReadingData[hoveredBarIndex].pages} pages read
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Chart 2: Book Status Segmented Breakdown */}
        <div className="bg-white/90 border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <PieChartIcon className="w-4 h-4 text-purple-600" />
                Library Distribution
              </h3>
              <p className="text-xs text-slate-500">
                Books segmented by reading status
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-slate-700">
              {books.length} Books
            </span>
          </div>

          {/* Visual Stacked Status Bar */}
          <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden flex shadow-2xs">
            {bookStatusDistribution.map((item) => {
              if (item.count === 0) return null;
              const colorMap: Record<BookStatus, string> = {
                'reading': 'bg-purple-600',
                'finished': 'bg-emerald-500',
                'want-to-read': 'bg-amber-500',
                'paused': 'bg-slate-400',
                'abandoned': 'bg-rose-500',
              };
              return (
                <div
                  key={item.status}
                  style={{ width: `${item.percentage}%` }}
                  className={`${colorMap[item.status]} h-full transition-all duration-300`}
                  title={`${item.config.label}: ${item.count} (${item.percentage}%)`}
                />
              );
            })}
          </div>

          {/* Status Breakdown Legend */}
          <div className="space-y-2 pt-1">
            {bookStatusDistribution.map((item) => (
              <div
                key={item.status}
                className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200/60 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span>{item.config.icon}</span>
                  <span className="font-semibold text-slate-800">
                    {item.config.label}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-slate-900">
                    {item.count}
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono w-9 text-right">
                    {item.percentage}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 3: Category Breakdown & Kanban Flow Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Reading by Category */}
        <div className="bg-white/90 border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-600" />
                Reading by Category / Genre
              </h3>
              <p className="text-xs text-slate-500">
                Top reading subjects & tags
              </p>
            </div>
          </div>

          {categoryDistribution.length > 0 ? (
            <div className="space-y-2.5">
              {categoryDistribution.map((cat) => (
                <div key={cat.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-slate-800 font-semibold">#{cat.name}</span>
                    <span className="text-slate-500 font-mono">
                      {cat.count} {cat.count === 1 ? 'book' : 'books'} ({cat.percentage}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full"
                      style={{ width: `${cat.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-6 text-center">
              Add categories to your books to see genre breakdown.
            </p>
          )}
        </div>

        {/* Kanban Board Task Flow Distribution */}
        <div className="bg-white/90 border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Kanban Execution Flow
              </h3>
              <p className="text-xs text-slate-500">
                Current task pipeline and priority breakdown
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-slate-700">
              {taskColumnDistribution.total} Tasks
            </span>
          </div>

          {/* Column Progress Breakdown */}
          <div className="grid grid-cols-4 gap-2 text-center text-xs">
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="text-slate-400 font-medium text-[10px] uppercase">Backlog</div>
              <div className="text-base font-bold font-mono text-slate-700 mt-0.5">
                {taskColumnDistribution.backlog.count}
              </div>
            </div>

            <div className="p-2.5 bg-blue-50/60 border border-blue-200 rounded-xl">
              <div className="text-blue-700 font-medium text-[10px] uppercase">To Do</div>
              <div className="text-base font-bold font-mono text-blue-700 mt-0.5">
                {taskColumnDistribution.todo.count}
              </div>
            </div>

            <div className="p-2.5 bg-purple-50/60 border border-purple-200 rounded-xl">
              <div className="text-purple-700 font-medium text-[10px] uppercase">Doing</div>
              <div className="text-base font-bold font-mono text-purple-700 mt-0.5">
                {taskColumnDistribution.doing.count}
              </div>
            </div>

            <div className="p-2.5 bg-emerald-50/60 border border-emerald-200 rounded-xl">
              <div className="text-emerald-700 font-medium text-[10px] uppercase">Done</div>
              <div className="text-base font-bold font-mono text-emerald-700 mt-0.5">
                {taskColumnDistribution.done.count}
              </div>
            </div>
          </div>

          {/* Task Priority Breakdown */}
          <div className="space-y-1.5 pt-1">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Priority Split
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800">
                <span className="font-semibold">High</span>
                <span className="font-mono font-bold">{taskPriorityDistribution.high.count}</span>
              </div>
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800">
                <span className="font-semibold">Medium</span>
                <span className="font-mono font-bold">{taskPriorityDistribution.medium.count}</span>
              </div>
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-700">
                <span className="font-semibold">Low</span>
                <span className="font-mono font-bold">{taskPriorityDistribution.low.count}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 4: 28-Day Activity Heatmap Grid */}
      <div className="bg-white/90 border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-purple-600" />
            <h3 className="text-sm font-bold text-slate-900">
              4-Week Activity Heatmap
            </h3>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <span>Less</span>
            <span className="w-2.5 h-2.5 rounded bg-slate-100 border border-slate-200" />
            <span className="w-2.5 h-2.5 rounded bg-purple-200" />
            <span className="w-2.5 h-2.5 rounded bg-purple-400" />
            <span className="w-2.5 h-2.5 rounded bg-purple-600" />
            <span>More</span>
          </div>
        </div>

        {/* Heatmap Squares Grid */}
        <div className="grid grid-cols-7 sm:grid-cols-14 md:grid-cols-28 gap-1.5 pt-2">
          {activityHeatmap.map((cell) => {
            let bgClass = 'bg-slate-100 border border-slate-200';
            if (cell.activityCount >= 4) bgClass = 'bg-purple-600 text-white';
            else if (cell.activityCount >= 2) bgClass = 'bg-purple-400 text-white';
            else if (cell.activityCount === 1) bgClass = 'bg-purple-200 text-purple-900';

            return (
              <div
                key={cell.dateStr}
                title={`${cell.dateStr}: ${cell.activityCount} actions`}
                className={`h-8 rounded-lg flex items-center justify-center font-mono text-[10px] font-semibold transition-transform hover:scale-110 cursor-pointer shadow-2xs ${bgClass}`}
              >
                {cell.day}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
