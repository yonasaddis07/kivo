import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Search, PanelRight, X, RefreshCw, Download, Upload, ExternalLink, CalendarCheck2, MapPin, Clock, Unlink, ClipboardPaste, LayoutDashboard, Check, Star, ArrowRight } from 'lucide-react';
import { Task } from '../../types/task';
import { layoutTimeline, timeMinutes } from './timeline';
import {
  exportTasksToIcal,
  buildGoogleCalendarUrl,
  getGcalEventSyncKey,
  type ExternalCalendarEvent,
} from '../../utils/ical';
import { formatEthiopianDate, formatEthiopianDateAm, toEthiopianDate } from '../../utils/ethiopianDate';
import './calendar.css';

interface CalendarPageProps {
  tasks: Task[];
  gcalEvents?: ExternalCalendarEvent[];
  gcalUrl?: string;
  gcalAccount?: string | null;
  gcalSyncedAt?: string | null;
  gcalError?: string | null;
  isSyncingGcal?: boolean;
  onConnectGoogleCalendar?: (rawInput: string) => Promise<boolean>;
  onImportIcsText?: (icsText: string) => Promise<boolean>;
  onDisconnectGoogleCalendar?: () => Promise<void> | void;
  onRefreshGoogleCalendar?: () => Promise<boolean>;
  onConvertEventsToBoard?: (
    events: ExternalCalendarEvent[],
    options?: { starForToday?: boolean }
  ) => Promise<void> | void;
  onNavigateToBoard?: () => void;
  onEditTask: (task: Task) => void;
  onNewTask: (date: string, time?: string) => void;
  onRescheduleTask?: (taskId: string, dueDate: string, dueTime?: string) => void;
  onDeleteTask?: (taskId: string) => void;
}

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function timeLabel(minutes: number) {
  return new Date(2000, 0, 1, Math.floor(minutes / 60), minutes % 60).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}
function taskTime(task: Task) {
  const minutes = timeMinutes(task.dueTime);
  return minutes === null ? 'All day' : timeLabel(minutes);
}
const CALENDAR_TONES = ['tone-green', 'tone-blue', 'tone-purple', 'tone-amber', 'tone-rose'] as const;
function taskToneClass(task: Task): string {
  if (task.column === 'DONE') return 'tone-gray';
  if (task.priority === 'high') return 'tone-rose';
  if (task.column === 'DOING') return 'tone-blue';
  if (task.column === 'BACKLOG') return 'tone-amber';
  const seed = task.tag?.trim().toLowerCase() || task.id;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return CALENDAR_TONES[hash % CALENDAR_TONES.length];
}
const hours = Array.from({ length: 24 }, (_, hour) => hour);

export function CalendarPage({
  tasks,
  gcalEvents = [],
  gcalUrl = '',
  gcalAccount = null,
  gcalSyncedAt = '',
  gcalError = null,
  isSyncingGcal = false,
  onConnectGoogleCalendar,
  onImportIcsText,
  onDisconnectGoogleCalendar,
  onRefreshGoogleCalendar,
  onConvertEventsToBoard,
  onNavigateToBoard,
  onEditTask,
  onNewTask,
  onRescheduleTask,
  onDeleteTask,
}: CalendarPageProps) {
  const [anchor, setAnchor] = useState(() => new Date());
  const [view, setView] = useState<'day' | 'month' | 'week'>('week');
  const [query, setQuery] = useState('');
  const [hideDone, setHideDone] = useState(false);
  const [showUndated, setShowUndated] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const scrollRef = useRef<HTMLDivElement>(null);
  const icsInputRef = useRef<HTMLInputElement>(null);
  const today = dateKey(now);

  const [gcalUrlDraft, setGcalUrlDraft] = useState(gcalUrl);
  const [localGcalError, setLocalGcalError] = useState<string | null>(null);
  const [isGcalModalOpen, setIsGcalModalOpen] = useState(false);
  const [isToBoardMenuOpen, setIsToBoardMenuOpen] = useState(false);
  const [selectedGcalEvent, setSelectedGcalEvent] = useState<ExternalCalendarEvent | null>(null);
  const toBoardMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isToBoardMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (toBoardMenuRef.current && !toBoardMenuRef.current.contains(e.target as Node)) {
        setIsToBoardMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isToBoardMenuOpen]);

  useEffect(() => {
    setGcalUrlDraft(gcalUrl);
  }, [gcalUrl]);

  const activeGcalError = localGcalError || gcalError;

  const syncGoogleCalendar = async (rawInput: string) => {
    setLocalGcalError(null);
    await onConnectGoogleCalendar?.(rawInput);
  };

  const handlePasteAndConnect = async () => {
    setLocalGcalError(null);
    try {
      const clip = (await navigator.clipboard.readText()).trim();
      if (!clip) {
        setLocalGcalError('Clipboard is empty. Copy your Secret iCal URL from Google Calendar first.');
        return;
      }
      setGcalUrlDraft(clip);
      await syncGoogleCalendar(clip);
    } catch {
      setLocalGcalError('Clipboard blocked — paste your link into the box below (it connects automatically).');
    }
  };

  const handleImportIcsFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLocalGcalError(null);
    try {
      const text = await file.text();
      await onImportIcsText?.(text);
    } catch {
      setLocalGcalError('Could not read the .ics file.');
    } finally {
      if (icsInputRef.current) icsInputRef.current.value = '';
    }
  };

  const handleExportIcs = () => {
    const ics = exportTasksToIcal(tasks);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lomi-calendar-${today}.ics`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDisconnectGcal = () => {
    setGcalUrlDraft('');
    setLocalGcalError(null);
    void onDisconnectGoogleCalendar?.();
  };

  const gcalByDate = useMemo(() => {
    const map = new Map<string, ExternalCalendarEvent[]>();
    const q = query.trim().toLowerCase();
    for (const ev of gcalEvents) {
      if (q && !`${ev.title} ${ev.location || ''} ${ev.description || ''}`.toLowerCase().includes(q)) continue;
      const list = map.get(ev.date) || [];
      list.push(ev);
      map.set(ev.date, list);
    }
    map.forEach((list) => list.sort((a, b) => (a.startTime || '').localeCompare(b.startTime || '')));
    return map;
  }, [gcalEvents, query]);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if ((view === 'week' || view === 'day') && scrollRef.current) scrollRef.current.scrollTop = 8 * 60;
  }, [view]);
  const visibleTasks = useMemo(() => tasks.filter(task => !task.archived
    && (!hideDone || task.column !== 'DONE')
    && `${task.title} ${task.tag || ''}`.toLowerCase().includes(query.trim().toLowerCase())), [tasks, query, hideDone]);
  const byDate = useMemo(() => {
    const groups = new Map<string, Task[]>();
    visibleTasks.forEach(task => {
      const key = task.dueDate || 'unscheduled';
      groups.set(key, [...(groups.get(key) || []), task]);
    });
    groups.forEach(items => items.sort((a, b) => (a.dueTime || '').localeCompare(b.dueTime || '') || a.order - b.order));
    return groups;
  }, [visibleTasks]);
  // Map already-converted Board tasks by Google Calendar sync key
  const tasksByGcalKey = useMemo(() => {
    const map = new Map<string, Task>();
    for (const t of tasks) {
      if (!t.archived && t.sourceGcalId) {
        map.set(t.sourceGcalId, t);
      }
    }
    return map;
  }, [tasks]);

  const start = new Date(anchor.getFullYear(), anchor.getMonth(), view === 'month' ? 1 : anchor.getDate());
  if (view === 'week' || view === 'month') start.setDate(start.getDate() - start.getDay());
  const lastDay = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
  const cellCount = view === 'day' ? 1 : view === 'week' ? 7 : Math.ceil((new Date(anchor.getFullYear(), anchor.getMonth(), 1).getDay() + lastDay.getDate()) / 7) * 7;
  const days = Array.from({ length: cellCount }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index));

  // Unconverted Google Calendar event buckets for 1-click Bulk Send to Board
  const bulkConvertBuckets = useMemo(() => {
    const visibleDates = new Set(days.map(dateKey));
    const unconvertedToday: ExternalCalendarEvent[] = [];
    const unconvertedVisible: ExternalCalendarEvent[] = [];
    const unconvertedUpcoming: ExternalCalendarEvent[] = [];

    for (const ev of gcalEvents) {
      if (tasksByGcalKey.has(getGcalEventSyncKey(ev))) continue;
      if (ev.date === today) unconvertedToday.push(ev);
      if (visibleDates.has(ev.date)) unconvertedVisible.push(ev);
      if (ev.date >= today) unconvertedUpcoming.push(ev);
    }
    return { unconvertedToday, unconvertedVisible, unconvertedUpcoming };
  }, [gcalEvents, days, today, tasksByGcalKey]);
  const navigate = (direction: number) => setAnchor(view === 'month'
    ? new Date(anchor.getFullYear(), anchor.getMonth() + direction, 1)
    : view === 'day'
    ? new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + direction)
    : new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + direction * 7));
  const goToday = () => {
    const current = new Date();
    setNow(current); setAnchor(current);
    if ((view === 'week' || view === 'day') && scrollRef.current) scrollRef.current.scrollTop = Math.max(0, current.getHours() * 60 - 120);
  };
  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };
  const handleDragOver = (e: React.DragEvent) => {
    if (!onRescheduleTask) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };
  const handleDrop = (e: React.DragEvent, dueDate: string, dueTime?: string) => {
    if (!onRescheduleTask) return;
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain');
    if (taskId) onRescheduleTask(taskId, dueDate, dueTime);
  };
  const handleCardKeyDown = (e: React.KeyboardEvent, task: Task) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onEditTask(task);
    }
  };
  const renderGcalEvent = (ev: ExternalCalendarEvent) => {
    const linkedTask = tasksByGcalKey.get(getGcalEventSyncKey(ev));
    return (
      <div
        key={ev.id}
        role="button"
        tabIndex={0}
        className="calendar-task tone-gcal"
        onClick={() => setSelectedGcalEvent(ev)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setSelectedGcalEvent(ev);
          }
        }}
        title={`Google Calendar: ${ev.title}${ev.startTime ? ` · ${ev.startTime}` : ' · All day'}`}
      >
        <span className="calendar-gcal-badge">G</span>
        <span className="calendar-task-title">{ev.title}</span>
        {ev.startTime && <span className="calendar-task-time">{ev.startTime}</span>}
        {linkedTask ? (
          <button
            type="button"
            className="calendar-board-done"
            title="On Board — click to edit task"
            onClick={(e) => {
              e.stopPropagation();
              onEditTask(linkedTask);
            }}
          >
            ✓
          </button>
        ) : (
          onConvertEventsToBoard && (
            <button
              type="button"
              className="calendar-to-board"
              title="Convert to Board task"
              onClick={(e) => {
                e.stopPropagation();
                void onConvertEventsToBoard([ev]);
              }}
            >
              + Board
            </button>
          )
        )}
      </div>
    );
  };

  const renderTask = (task: Task) => (
    <div key={task.id} role="button" tabIndex={0} draggable={Boolean(onRescheduleTask)} onDragStart={(e) => handleDragStart(e, task.id)} className={`calendar-task status-${task.column.toLowerCase()} ${taskToneClass(task)} ${task.column === 'DONE' ? 'is-complete' : ''}`} onClick={() => onEditTask(task)} onKeyDown={(e) => handleCardKeyDown(e, task)} title={`${task.title} · ${taskTime(task)}`}>
      <span className="calendar-task-title">{task.title}</span>
      {task.dueDate && <span className="calendar-task-time">{taskTime(task)}</span>}
      {task.dueDate && (
        <a
          href={buildGoogleCalendarUrl(task)}
          target="_blank"
          rel="noopener noreferrer"
          className="calendar-delete"
          aria-label={`Add ${task.title} to Google Calendar`}
          title="Add to Google Calendar"
          onClick={(e) => e.stopPropagation()}
        >
          <ExternalLink size={11} />
        </a>
      )}
      {onDeleteTask && (
        <button type="button" className="calendar-delete" aria-label={`Delete ${task.title}`} title="Delete task" onClick={(e) => { e.stopPropagation(); onDeleteTask(task.id); }}>
          <X size={12} />
        </button>
      )}
    </div>
  );
  const offset = -now.getTimezoneOffset();
  const zone = `GMT${offset >= 0 ? '+' : '−'}${Math.floor(Math.abs(offset) / 60)}${Math.abs(offset) % 60 ? ':' + String(Math.abs(offset) % 60).padStart(2, '0') : ''}`;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const todayIndex = days.findIndex(date => dateKey(date) === today);
  const undated = byDate.get('unscheduled') || [];

  return (
    <section className="calendar-page" aria-label="Calendar">
      <header className="calendar-toolbar">
        <div className="flex flex-col min-w-0">
          <h1 aria-live="polite">{anchor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h1>
          <span
            title={formatEthiopianDate(anchor)}
            className="text-[11px] font-semibold text-amber-700 dark:text-amber-300/90 leading-tight truncate"
          >
            {formatEthiopianDateAm(anchor)} · {formatEthiopianDate(anchor)}
          </span>
        </div>
        <div className="calendar-controls">
          <label className="calendar-search"><Search size={15} /><input aria-label="Search calendar tasks" placeholder="Search tasks…" value={query} onChange={event => setQuery(event.target.value)} /></label>
          <label className="calendar-filter"><input type="checkbox" checked={hideDone} onChange={event => setHideDone(event.target.checked)} /> Hide done</label>
          <select aria-label="Calendar view" value={view} onChange={event => setView(event.target.value as 'day' | 'week' | 'month')}><option value="day">Day</option><option value="week">Week</option><option value="month">Month</option></select>
          <button className="calendar-today-button" onClick={goToday}>Today</button>
          <button aria-label={`Previous ${view}`} onClick={() => navigate(-1)}><ChevronLeft size={18} /></button>
          <button aria-label={`Next ${view}`} onClick={() => navigate(1)}><ChevronRight size={18} /></button>
          <button aria-label="Show undated tasks" aria-pressed={showUndated} title={`Undated tasks (${undated.length})`} onClick={() => setShowUndated(!showUndated)}><PanelRight size={17} /><span className="calendar-count">{undated.length}</span></button>
          <button
            type="button"
            className="calendar-today-button"
            onClick={() => {
              setGcalUrlDraft(gcalUrl);
              setIsGcalModalOpen(true);
            }}
            title={gcalAccount ? `Connected as ${gcalAccount} (${gcalEvents.length} events)` : gcalUrl ? `Google Calendar synced (${gcalEvents.length} events)` : 'Connect Google Calendar'}
          >
            <CalendarCheck2 size={14} className={gcalEvents.length > 0 ? 'text-emerald-600 dark:text-emerald-400' : ''} />
            <span>{gcalEvents.length > 0 ? `Google (${gcalEvents.length})` : 'Google Calendar'}</span>
          </button>
          {(gcalEvents.length > 0 || gcalUrl || gcalAccount) && (
            <button
              type="button"
              className="calendar-today-button"
              disabled={isSyncingGcal}
              onClick={async () => {
                if (gcalUrl) {
                  await syncGoogleCalendar(gcalUrl);
                } else {
                  await onRefreshGoogleCalendar?.();
                }
              }}
              title={gcalSyncedAt ? `Refresh Google Calendar (last synced ${gcalSyncedAt})` : 'Refresh Google Calendar'}
              aria-label="Refresh Google Calendar"
            >
              <RefreshCw size={14} className={isSyncingGcal ? 'animate-spin' : ''} />
            </button>
          )}
          {gcalEvents.length > 0 && onConvertEventsToBoard && (
            <div className="relative" ref={toBoardMenuRef}>
              <button
                type="button"
                className="calendar-today-button"
                onClick={() => setIsToBoardMenuOpen((v) => !v)}
                title="Convert Google Calendar events into Kanban Board tasks"
              >
                <LayoutDashboard size={14} className="text-purple-600 dark:text-purple-400" />
                <span>To Board</span>
              </button>

              {isToBoardMenuOpen && (
                <div className="glass-panel absolute right-0 mt-2 w-64 rounded-2xl p-2 z-50 text-xs space-y-1 shadow-xl">
                  <div className="px-2.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Convert Calendar → Board
                  </div>

                  <button
                    type="button"
                    disabled={bulkConvertBuckets.unconvertedToday.length === 0}
                    onClick={() => {
                      void onConvertEventsToBoard(bulkConvertBuckets.unconvertedToday, {
                        starForToday: true,
                      });
                      setIsToBoardMenuOpen(false);
                    }}
                    className="w-full px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                  >
                    <span>Today’s Events (★ Today)</span>
                    <span className="font-mono font-bold text-purple-600 dark:text-purple-400">
                      {bulkConvertBuckets.unconvertedToday.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={bulkConvertBuckets.unconvertedVisible.length === 0}
                    onClick={() => {
                      void onConvertEventsToBoard(bulkConvertBuckets.unconvertedVisible);
                      setIsToBoardMenuOpen(false);
                    }}
                    className="w-full px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                  >
                    <span>
                      This {view === 'month' ? 'Month' : view === 'day' ? 'Day' : 'Week'}
                    </span>
                    <span className="font-mono font-bold text-purple-600 dark:text-purple-400">
                      {bulkConvertBuckets.unconvertedVisible.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={bulkConvertBuckets.unconvertedUpcoming.length === 0}
                    onClick={() => {
                      void onConvertEventsToBoard(bulkConvertBuckets.unconvertedUpcoming);
                      setIsToBoardMenuOpen(false);
                    }}
                    className="w-full px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                  >
                    <span>All Upcoming Events</span>
                    <span className="font-mono font-bold text-purple-600 dark:text-purple-400">
                      {bulkConvertBuckets.unconvertedUpcoming.length}
                    </span>
                  </button>

                  {onNavigateToBoard && (
                    <div className="pt-1 border-t border-slate-200/70 dark:border-white/10">
                      <button
                        type="button"
                        onClick={() => {
                          setIsToBoardMenuOpen(false);
                          onNavigateToBoard();
                        }}
                        className="w-full px-3 py-2 rounded-xl text-left flex items-center justify-between font-bold text-purple-700 dark:text-purple-300 hover:bg-white/70 dark:hover:bg-white/10 cursor-pointer"
                      >
                        <span>Open Kanban Board</span>
                        <ArrowRight size={13} />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          <button className="calendar-new" onClick={() => onNewTask(today)}><Plus size={16} /><span>New</span></button>
        </div>
      </header>
      <div className="calendar-body">
        {view === 'week' || view === 'day' ? <div className="calendar-week-scroll" ref={scrollRef} aria-label={view === 'day' ? 'Daily timeline' : 'Weekly timeline'}>
          <div className={`calendar-week-canvas ${view === 'day' ? 'is-day-view' : ''}`}>
            <div className="calendar-week-sticky">
              <div className="calendar-week-header">
                <span className="calendar-timezone" title={Intl.DateTimeFormat().resolvedOptions().timeZone}>{zone}</span>
                {days.map(date => {
              const eth = toEthiopianDate(date);
              return (
                <div key={dateKey(date)} className={`calendar-week-date ${dateKey(date) === today ? 'is-today' : ''}`}>
                  <span>{date.toLocaleDateString(undefined, { weekday: 'short' })}</span>
                  <time dateTime={dateKey(date)} aria-current={dateKey(date) === today ? 'date' : undefined}>{date.getDate()}</time>
                  <span className="text-[10px] opacity-65 font-normal" title={`${eth.monthName} ${eth.day}, ${eth.year}`}>
                    {eth.monthNameAm} {eth.day}
                  </span>
                </div>
              );
            })}
              </div>
              <div className="calendar-all-day-row">
                <span className="calendar-axis-label">All-day</span>
                {days.map(date => <div className="calendar-all-day-cell" key={dateKey(date)} onDragOver={handleDragOver} onDrop={(e) => handleDrop(e, dateKey(date))}>
                  {(byDate.get(dateKey(date)) || []).filter(task => timeMinutes(task.dueTime) === null).map(renderTask)}
                  {(gcalByDate.get(dateKey(date)) || []).filter(ev => ev.isAllDay || timeMinutes(ev.startTime) === null).map(renderGcalEvent)}
                  <button className="calendar-all-day-add" aria-label={`Add all-day task on ${dateKey(date)}`} onClick={() => onNewTask(dateKey(date))}><Plus size={12} /></button>
                </div>)}
              </div>
            </div>
            <div className="calendar-time-grid">
              <div className="calendar-hours">{hours.map(hour => <span key={hour} style={{ top: hour * 60 }}>{hour === 0 ? '12 AM' : `${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`}</span>)}</div>
              {days.map(date => <div key={dateKey(date)} className="calendar-time-day">
                {hours.flatMap(hour => [0, 30].map(minute => {
                  const time = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
                  return <button key={time} className={`calendar-time-slot ${minute === 0 ? 'hour-start' : ''}`} aria-label={`Add task on ${dateKey(date)} at ${time}`} title={`Add task · ${timeLabel(hour * 60 + minute)}`} onClick={() => onNewTask(dateKey(date), time)} onDragOver={handleDragOver} onDrop={(e) => handleDrop(e, dateKey(date), time)} />;
                }))}
                {(gcalByDate.get(dateKey(date)) || [])
                  .filter((ev) => !ev.isAllDay && timeMinutes(ev.startTime) !== null)
                  .map((ev) => {
                    const startMin = timeMinutes(ev.startTime) ?? 0;
                    const heightPx = Math.max(26, Math.min(240, ev.durationMinutes || 45));
                    const linkedTask = tasksByGcalKey.get(getGcalEventSyncKey(ev));
                    return (
                      <div
                        key={ev.id}
                        role="button"
                        tabIndex={0}
                        className="calendar-event tone-gcal"
                        style={{ top: startMin, height: heightPx, left: '2px', width: 'calc(100% - 5px)' }}
                        title={`Google Calendar: ${ev.title} · ${ev.startTime}`}
                        onClick={() => setSelectedGcalEvent(ev)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedGcalEvent(ev);
                          }
                        }}
                      >
                        <span className="calendar-gcal-badge">G</span>
                        <span className="calendar-event-title">{ev.title}</span>
                        <span className="calendar-event-time">{ev.startTime}</span>
                        {linkedTask ? (
                          <button
                            type="button"
                            className="calendar-board-done"
                            title="On Board — click to edit task"
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditTask(linkedTask);
                            }}
                          >
                            ✓
                          </button>
                        ) : (
                          onConvertEventsToBoard && (
                            <button
                              type="button"
                              className="calendar-to-board"
                              title="Convert to Board task"
                              onClick={(e) => {
                                e.stopPropagation();
                                void onConvertEventsToBoard([ev]);
                              }}
                            >
                              + Board
                            </button>
                          )
                        )}
                      </div>
                    );
                  })}
                {layoutTimeline(byDate.get(dateKey(date)) || []).map(({ task, start: minute, lane, lanes }) => <div key={task.id} role="button" tabIndex={0} draggable={Boolean(onRescheduleTask)} onDragStart={(e) => handleDragStart(e, task.id)} className={`calendar-event status-${task.column.toLowerCase()} ${taskToneClass(task)} ${task.column === 'DONE' ? 'is-complete' : ''}`} style={{ top: minute, left: `calc(${lane / lanes * 100}% + 2px)`, width: `calc(${100 / lanes}% - 5px)` }} title={`${task.title} · ${taskTime(task)}`} onClick={() => onEditTask(task)} onKeyDown={(e) => handleCardKeyDown(e, task)}>
                  <span className="calendar-event-title">{task.title}</span><span className="calendar-event-time">{taskTime(task)}</span>
                  <a
                    href={buildGoogleCalendarUrl(task)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="calendar-delete"
                    aria-label={`Add ${task.title} to Google Calendar`}
                    title="Add to Google Calendar"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <ExternalLink size={11} />
                  </a>
                  {onDeleteTask && (
                    <button type="button" className="calendar-delete" aria-label={`Delete ${task.title}`} title="Delete task" onClick={(e) => { e.stopPropagation(); onDeleteTask(task.id); }}>
                      <X size={12} />
                    </button>
                  )}
                </div>)}
              </div>)}
              {todayIndex >= 0 && <div className="calendar-now-line" style={{ top: nowMinutes }} aria-label={`Current time ${timeLabel(nowMinutes)}`}><span className="calendar-now-label">{timeLabel(nowMinutes)}</span><span className="calendar-now-active" style={{ left: `calc(72px + (100% - 72px) * ${todayIndex / days.length})`, width: `calc((100% - 72px) / ${days.length})` }} /></div>}
            </div>
          </div>
        </div> : <div className="calendar-month-scroll"><div className="calendar-month-grid">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => <div key={day} className="calendar-weekday">{day}</div>)}
          {days.map(date => <div key={dateKey(date)} className={`calendar-month-day ${date.getMonth() !== anchor.getMonth() ? 'outside-month' : ''}`} onDragOver={handleDragOver} onDrop={(e) => handleDrop(e, dateKey(date))}>
            <div className="calendar-day-heading"><time dateTime={dateKey(date)} className={dateKey(date) === today ? 'calendar-today' : ''}>{date.getDate()}</time><button aria-label={`Add task on ${dateKey(date)}`} onClick={() => onNewTask(dateKey(date))}><Plus size={14} /></button></div>
            {(byDate.get(dateKey(date)) || []).map(renderTask)}
            {(gcalByDate.get(dateKey(date)) || []).map(renderGcalEvent)}
          </div>)}
        </div></div>}
        {view === 'day' && !showUndated && (
          <aside className="calendar-undated">
            <div className="calendar-undated-heading"><h2>Daily Agenda</h2></div>
            <p>Drag tasks onto time slots to schedule your day.</p>
            <div className="space-y-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Top 3 Focus</div>
                {tasks.filter((t) => !t.archived && t.isTodayTop3 && t.column !== 'DONE').length === 0 ? (
                  <p className="!my-1">No Top 3 tasks pinned yet.</p>
                ) : (
                  tasks.filter((t) => !t.archived && t.isTodayTop3 && t.column !== 'DONE').map(renderTask)
                )}
              </div>
            </div>
          </aside>
        )}
        {showUndated && <aside className="calendar-undated"><div className="calendar-undated-heading"><h2>No date <span>{undated.length}</span></h2><button aria-label="Close undated tasks" onClick={() => setShowUndated(false)}><X size={16} /></button></div><p>Open a task to schedule it.</p>{undated.map(renderTask)}{!undated.length && <p>No undated tasks{query ? ' match your search' : ''}.</p>}</aside>}
      </div>

      {/* Hidden .ics file import input */}
      <input
        ref={icsInputRef}
        type="file"
        accept=".ics,text/calendar"
        onChange={handleImportIcsFile}
        className="hidden"
      />

      {/* Google Calendar Connect & Sync Modal */}
      {isGcalModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setIsGcalModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Connect Google Calendar"
            className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                  <CalendarCheck2 className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">Google Calendar Sync</h2>
                  <p className="text-[11px] text-slate-500">Show live Google events & export Road tasks</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsGcalModalOpen(false)}
                aria-label="Close"
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {/* Super-simple 2-step buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <a
                  href="https://calendar.google.com/calendar/u/0/r/settings"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl font-bold text-slate-800 dark:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                  <span>1. Open Google Settings</span>
                </a>

                <button
                  type="button"
                  disabled={isSyncingGcal}
                  onClick={() => void handlePasteAndConnect()}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl font-bold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 shadow-sm transition-all cursor-pointer active:scale-98"
                >
                  {isSyncingGcal ? (
                    <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <ClipboardPaste className="w-4 h-4 shrink-0" />
                  )}
                  <span>{isSyncingGcal ? 'Connecting…' : '2. Paste & Connect'}</span>
                </button>
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
                In Google Settings: pick your calendar → copy <strong>Secret address in iCal format</strong> → click <strong>Paste &amp; Connect</strong>.
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void syncGoogleCalendar(gcalUrlDraft);
                }}
                className="space-y-2.5"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={gcalUrlDraft}
                    onChange={(e) => setGcalUrlDraft(e.target.value)}
                    onPaste={(e) => {
                      const pasted = e.clipboardData.getData('text').trim();
                      if (
                        pasted.startsWith('https://') ||
                        pasted.includes('@') ||
                        pasted.includes('BEGIN:VCALENDAR')
                      ) {
                        e.preventDefault();
                        setGcalUrlDraft(pasted);
                        void syncGoogleCalendar(pasted);
                      }
                    }}
                    placeholder="Or paste .ics link / Gmail here (auto-connects)…"
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
                  />
                  {gcalUrlDraft.trim() && (
                    <button
                      type="submit"
                      disabled={isSyncingGcal}
                      title="Connect / Refresh Google Calendar"
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl font-bold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-40 cursor-pointer shrink-0"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isSyncingGcal ? 'animate-spin' : ''}`} />
                      <span>Sync</span>
                    </button>
                  )}
                </div>

                {activeGcalError && (
                  <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">{activeGcalError}</p>
                )}

                {gcalEvents.length > 0 && !activeGcalError && (
                  <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    ✓ Connected{gcalAccount ? ` (${gcalAccount})` : ''} · {gcalEvents.length} events loaded{gcalSyncedAt ? ` (synced ${gcalSyncedAt})` : ''}
                  </p>
                )}

                <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => icsInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Import .ics file</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportIcs}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export Road .ics</span>
                  </button>

                  {(gcalUrl || gcalEvents.length > 0) && (
                    <button
                      type="button"
                      onClick={handleDisconnectGcal}
                      className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Unlink className="w-3.5 h-3.5" />
                      <span>Disconnect</span>
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Google Calendar Event Detail Popover */}
      {selectedGcalEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setSelectedGcalEvent(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Google Calendar event details"
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                  Google Calendar
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{selectedGcalEvent.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedGcalEvent(null)}
                aria-label="Close event details"
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                <span>
                  {selectedGcalEvent.date}
                  {selectedGcalEvent.isAllDay
                    ? ' · All day'
                    : ` · ${selectedGcalEvent.startTime}${selectedGcalEvent.endTime ? ` – ${selectedGcalEvent.endTime}` : ''}`}
                </span>
              </div>
              {selectedGcalEvent.location && (
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                  <span className="break-words">{selectedGcalEvent.location}</span>
                </div>
              )}
              {selectedGcalEvent.description && (
                <p className="pt-2 border-t border-slate-100 dark:border-slate-800 whitespace-pre-wrap text-slate-600 dark:text-slate-300 leading-relaxed max-h-48 overflow-y-auto">
                  {selectedGcalEvent.description}
                </p>
              )}
            </div>

            {/* Convert Calendar Event -> Board Actions */}
            {onConvertEventsToBoard && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                {(() => {
                  const linkedTask = tasksByGcalKey.get(getGcalEventSyncKey(selectedGcalEvent));
                  if (linkedTask) {
                    return (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedGcalEvent(null);
                            onEditTask(linkedTask);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/35 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>On Board · Edit Task</span>
                        </button>
                        {onNavigateToBoard && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedGcalEvent(null);
                              onNavigateToBoard();
                            }}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold text-purple-700 dark:text-purple-300 hover:underline cursor-pointer"
                          >
                            <span>Open Board</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </>
                    );
                  }

                  return (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          void onConvertEventsToBoard([selectedGcalEvent]);
                          setSelectedGcalEvent(null);
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold glass-btn-primary cursor-pointer"
                      >
                        <LayoutDashboard className="w-3.5 h-3.5" />
                        <span>Convert to Board</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          void onConvertEventsToBoard([selectedGcalEvent], { starForToday: true });
                          setSelectedGcalEvent(null);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold glass-subcard text-amber-700 dark:text-amber-300 hover:bg-white/75 dark:hover:bg-white/10 cursor-pointer"
                        title="Add to Board and pin to Today's priorities"
                      >
                        <Star className="w-3.5 h-3.5" />
                        <span>+ Pin Today</span>
                      </button>
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
