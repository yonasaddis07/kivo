import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import type { Task } from '../types/task';
import { formatMoneyFromEtb, type DueBillAlert, type FinanceSettings } from '../types/finance';
import { parseIcalEvents, type ExternalCalendarEvent } from '../utils/ical';
import { getLocalDateString } from '../utils/helpers';
import { soundService } from '../services/sound';

const ENABLED_KEY = 'lomi_reminders_enabled_v1';
const FIRED_KEY = 'lomi_reminders_fired_v1';
const GCAL_CACHE_KEY = 'road_gcal_events_cache';
const GCAL_URL_KEY = 'road_gcal_ical_url';
const GCAL_SYNCED_AT_KEY = 'road_gcal_synced_at';
const GCAL_MODE_KEY = 'road_gcal_mode'; // 'url' | 'import' | 'disconnected'

function safeWriteGcalCache(events: ExternalCalendarEvent[]) {
  try {
    localStorage.setItem(GCAL_CACHE_KEY, JSON.stringify(events));
  } catch {
    // Fallback if huge multi-year calendar exceeds 5MB localStorage quota: keep -180d..+400d window in localStorage
    try {
      const nowMs = Date.now();
      const minDate = getLocalDateString(new Date(nowMs - 180 * 86400 * 1000));
      const maxDate = getLocalDateString(new Date(nowMs + 400 * 86400 * 1000));
      const compact = events
        .filter((ev) => ev.date >= minDate && ev.date <= maxDate)
        .map((ev) => ({
          ...ev,
          description: ev.description ? ev.description.slice(0, 240) : undefined,
        }));
      localStorage.setItem(GCAL_CACHE_KEY, JSON.stringify(compact));
    } catch {
      /* ignore */
    }
  }
}

async function persistGcalToServer(payload: {
  events?: ExternalCalendarEvent[];
  url?: string;
  account?: string | null;
  mode?: string;
  syncedAt?: string;
  disconnected?: boolean;
}) {
  try {
    await fetch('/api/calendar/synced', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    /* ignore when offline */
  }
}

function normalizePastedCalendarInput(raw: string): string {
  const cleaned = raw.trim();
  if (!cleaned) return '';
  // 1. Plain email address -> public iCal URL
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
    return `https://calendar.google.com/calendar/ical/${encodeURIComponent(cleaned)}/public/basic.ics`;
  }
  // 2. Google Calendar embed or share link (?src=... or ?cid=...)
  try {
    if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) {
      const u = new URL(cleaned);
      if (u.hostname.includes('calendar.google.com') && !u.pathname.includes('/ical/')) {
        const src = u.searchParams.get('src');
        if (src) {
          return `https://calendar.google.com/calendar/ical/${encodeURIComponent(src)}/public/basic.ics`;
        }
        const cid = u.searchParams.get('cid');
        if (cid) {
          try {
            const decoded = atob(cid.replace(/-/g, '+').replace(/_/g, '/')).trim();
            if (decoded.includes('@')) {
              return `https://calendar.google.com/calendar/ical/${encodeURIComponent(decoded)}/public/basic.ics`;
            }
          } catch {
            /* keep original */
          }
        }
      }
    }
  } catch {
    /* keep original */
  }
  return cleaned;
}

export interface UpcomingScheduleItem {
  id: string;
  title: string;
  time: string; // HH:mm
  minutesAway: number;
  source: 'task' | 'google';
}

function parseMinutes(hhmm?: string): number | null {
  if (!hhmm) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

function readFiredMap(): Record<string, number> {
  try {
    const raw = localStorage.getItem(FIRED_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeFiredMap(map: Record<string, number>) {
  try {
    // Prune entries older than 36h so storage stays tiny
    const cutoff = Date.now() - 36 * 3600 * 1000;
    const pruned: Record<string, number> = {};
    for (const [k, ts] of Object.entries(map)) {
      if (ts >= cutoff) pruned[k] = ts;
    }
    localStorage.setItem(FIRED_KEY, JSON.stringify(pruned));
  } catch {
    /* ignore */
  }
}

interface UseSmartRemindersParams {
  tasks: Task[];
  dailyStreak: number;
  isStreakActiveToday: boolean;
  dueBills?: DueBillAlert[];
  financeSettings?: FinanceSettings;
  onInAppAlert?: (text: string) => void;
}

export function useSmartReminders({
  tasks,
  dailyStreak,
  isStreakActiveToday,
  dueBills,
  financeSettings,
  onInAppAlert,
}: UseSmartRemindersParams) {
  const [enabled, setEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ENABLED_KEY) !== 'false';
    } catch {
      return true;
    }
  });

  const [permission, setPermission] = useState<NotificationPermission>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'denied';
    return Notification.permission;
  });

  const [gcalEvents, setGcalEvents] = useState<ExternalCalendarEvent[]>(() => {
    try {
      const raw = localStorage.getItem(GCAL_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [gcalUrl, setGcalUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(GCAL_URL_KEY) || '';
    } catch {
      return '';
    }
  });
  const [gcalAccount, setGcalAccount] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(() => {
    try {
      return localStorage.getItem(GCAL_SYNCED_AT_KEY) || null;
    } catch {
      return null;
    }
  });
  const [gcalError, setGcalError] = useState<string | null>(null);
  const [isRefreshingGcal, setIsRefreshingGcal] = useState(false);
  const [tick, setTick] = useState(() => Date.now());
  const alertCallbackRef = useRef(onInAppAlert);
  alertCallbackRef.current = onInAppAlert;

  const importIcsText = useCallback(async (icsText: string, label = 'Imported') => {
    const parsed = parseIcalEvents(icsText);
    if (parsed.length === 0) {
      setGcalError('No calendar events found in that calendar data.');
      return false;
    }
    const syncedTime = `${label} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    setGcalEvents(parsed);
    setGcalUrl('');
    setGcalAccount(null);
    setLastSyncedAt(syncedTime);
    setGcalError(null);
    try {
      localStorage.removeItem(GCAL_URL_KEY);
      localStorage.setItem(GCAL_MODE_KEY, 'import');
      localStorage.setItem(GCAL_SYNCED_AT_KEY, syncedTime);
    } catch {
      /* ignore */
    }
    safeWriteGcalCache(parsed);
    await persistGcalToServer({
      events: parsed,
      url: '',
      mode: 'import',
      syncedAt: new Date().toISOString(),
    });
    return true;
  }, []);

  const connectGoogleCalendar = useCallback(
    async (rawInput: string): Promise<boolean> => {
      const trimmed = rawInput.trim();
      if (!trimmed) return false;

      // Support pasting raw BEGIN:VCALENDAR text directly!
      if (trimmed.includes('BEGIN:VCALENDAR')) {
        return importIcsText(trimmed, 'Pasted');
      }

      const cleaned = normalizePastedCalendarInput(trimmed);
      setIsRefreshingGcal(true);
      setGcalError(null);
      try {
        const res = await fetch(`/api/calendar/ical?url=${encodeURIComponent(cleaned)}`, {
          cache: 'no-store',
        });
        const data = await res.json();
        if (!res.ok || !data?.ics) {
          if (cleaned.includes('/public/basic.ics')) {
            throw new Error(
              'This Google Calendar is private. Click "1. Open Google Settings", copy "Secret address in iCal format", then click "2. Paste & Connect".'
            );
          }
          throw new Error(data?.error || 'Could not fetch Google Calendar feed.');
        }
        const parsed = parseIcalEvents(data.ics);
        const syncedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setGcalUrl(cleaned);
        setGcalAccount(null);
        setGcalEvents(parsed);
        setLastSyncedAt(syncedAt);
        setGcalError(null);
        try {
          localStorage.setItem(GCAL_URL_KEY, cleaned);
          localStorage.setItem(GCAL_MODE_KEY, 'url');
          localStorage.setItem(GCAL_SYNCED_AT_KEY, syncedAt);
        } catch {
          /* ignore */
        }
        safeWriteGcalCache(parsed);
        await persistGcalToServer({
          events: parsed,
          url: cleaned,
          mode: 'url',
          syncedAt: new Date().toISOString(),
        });
        return true;
      } catch (err) {
        setGcalError(err instanceof Error ? err.message : 'Failed to sync Google Calendar.');
        return false;
      } finally {
        setIsRefreshingGcal(false);
      }
    },
    [importIcsText]
  );

  const disconnectGoogleCalendar = useCallback(async () => {
    setGcalUrl('');
    setGcalEvents([]);
    setGcalAccount(null);
    setLastSyncedAt(null);
    setGcalError(null);
    try {
      localStorage.removeItem(GCAL_URL_KEY);
      localStorage.removeItem(GCAL_CACHE_KEY);
      localStorage.removeItem(GCAL_SYNCED_AT_KEY);
      localStorage.setItem(GCAL_MODE_KEY, 'disconnected');
    } catch {
      /* ignore */
    }
    await persistGcalToServer({ disconnected: true });
  }, []);

  const refreshCalendarEvents = useCallback(async () => {
    let savedMode = '';
    let savedUrl = '';
    try {
      savedMode = localStorage.getItem(GCAL_MODE_KEY) || '';
      savedUrl = localStorage.getItem(GCAL_URL_KEY) || '';
    } catch {
      /* ignore */
    }

    // 1. Respect explicit disconnect
    if (savedMode === 'disconnected') return false;

    setIsRefreshingGcal(true);
    try {
      // 2. HIGHEST PRIORITY: If user pasted/connected a live .ics URL, ALWAYS refresh that URL (never overwrite with static file!)
      if (savedUrl) {
        const icsRes = await fetch(`/api/calendar/ical?url=${encodeURIComponent(savedUrl)}`, {
          cache: 'no-store',
        });
        if (icsRes.ok) {
          const icsData = await icsRes.json();
          if (icsData?.ics) {
            const parsed = parseIcalEvents(icsData.ics);
            const syncedAt = new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            });
            setGcalUrl(savedUrl);
            setGcalEvents(parsed);
            setLastSyncedAt(syncedAt);
            setGcalError(null);
            try {
              localStorage.setItem(GCAL_SYNCED_AT_KEY, syncedAt);
            } catch {
              /* ignore */
            }
            safeWriteGcalCache(parsed);
            await persistGcalToServer({
              events: parsed,
              url: savedUrl,
              mode: 'url',
              syncedAt: new Date().toISOString(),
            });
            return true;
          }
        }
        // Offline or temporary network issue: keep existing cached events intact!
        return false;
      }

      // 3. SECOND PRIORITY: Check SQLite persisted calendar sync (or imported events)
      const res = await fetch('/api/calendar/synced', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data?.mode === 'disconnected') return false;

        // If user previously imported an .ics file in localStorage, do NOT overwrite with old static 'file' fallback!
        if (savedMode === 'import' && data?.mode === 'file') {
          return true;
        }

        if (data?.url && typeof data.url === 'string') {
          setGcalUrl(data.url);
          try {
            localStorage.setItem(GCAL_URL_KEY, data.url);
            localStorage.setItem(GCAL_MODE_KEY, 'url');
          } catch {
            /* ignore */
          }
          if (Array.isArray(data.events) && data.events.length > 0) {
            setGcalEvents(data.events);
            safeWriteGcalCache(data.events);
          }
          // Also refresh live feed from that saved URL
          const liveRes = await fetch(
            `/api/calendar/ical?url=${encodeURIComponent(data.url)}`,
            { cache: 'no-store' }
          );
          if (liveRes.ok) {
            const liveData = await liveRes.json();
            if (liveData?.ics) {
              const parsed = parseIcalEvents(liveData.ics);
              const syncedAt = new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              });
              setGcalEvents(parsed);
              setLastSyncedAt(syncedAt);
              safeWriteGcalCache(parsed);
              await persistGcalToServer({
                events: parsed,
                url: data.url,
                mode: 'url',
                syncedAt: new Date().toISOString(),
              });
            }
          }
          return true;
        }

        if (data && Array.isArray(data.events) && (data.events.length > 0 || data.account)) {
          setGcalEvents(data.events);
          setGcalAccount(data.account || null);
          if (data.syncedAt) {
            const dt = new Date(data.syncedAt);
            setLastSyncedAt(
              Number.isNaN(dt.getTime())
                ? String(data.syncedAt)
                : dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            );
          }
          safeWriteGcalCache(data.events);
          return true;
        }
      }
    } catch {
      /* offline or unavailable */
    } finally {
      setIsRefreshingGcal(false);
    }
    return false;
  }, []);

  // Refresh Google Calendar on mount & every 10 minutes automatically
  useEffect(() => {
    void refreshCalendarEvents();
    const id = window.setInterval(() => {
      void refreshCalendarEvents();
    }, 10 * 60 * 1000);
    return () => window.clearInterval(id);
  }, [refreshCalendarEvents]);

  const toggleReminders = useCallback(async () => {
    if (!enabled) {
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
        try {
          const res = await Notification.requestPermission();
          setPermission(res);
        } catch {
          /* ignore */
        }
      }
      setEnabled(true);
      try {
        localStorage.setItem(ENABLED_KEY, 'true');
      } catch {
        /* ignore */
      }
    } else {
      setEnabled(false);
      try {
        localStorage.setItem(ENABLED_KEY, 'false');
      } catch {
        /* ignore */
      }
    }
  }, [enabled]);

  const requestDesktopPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'denied' as NotificationPermission;
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      setEnabled(true);
      localStorage.setItem(ENABLED_KEY, 'true');
      return result;
    } catch {
      return permission;
    }
  }, [permission]);

  // 30-second heartbeat for upcoming reminders & live countdowns
  useEffect(() => {
    const check = () => {
      setTick(Date.now());
      if (!enabled) return;

      const now = new Date();
      const todayStr = getLocalDateString(now);
      const nowMins = now.getHours() * 60 + now.getMinutes();
      const fired = readFiredMap();
      let changed = false;

      const sendAlert = (key: string, title: string, body: string) => {
        if (fired[key]) return;
        fired[key] = Date.now();
        changed = true;
        soundService.playCompletionChime();
        alertCallbackRef.current?.(`🔔 ${title} — ${body}`);
        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification(`Lomi · ${title}`, {
              body,
              icon: '/road-icon-192.png',
            });
          } catch {
            /* ignore in restricted webviews */
          }
        }
      };

      // 1. Check scheduled tasks due today
      for (const task of tasks) {
        if (task.archived || task.column === 'DONE' || task.dueDate !== todayStr || !task.dueTime) continue;
        const targetMins = parseMinutes(task.dueTime);
        if (targetMins === null) continue;
        const diff = targetMins - nowMins;
        if (diff > 0 && diff <= 10) {
          sendAlert(
            `task-10m:${todayStr}:${task.id}:${task.dueTime}`,
            `Starting in ${diff} min (${task.dueTime})`,
            task.title
          );
        } else if (diff <= 0 && diff >= -1) {
          sendAlert(
            `task-now:${todayStr}:${task.id}:${task.dueTime}`,
            `Time now (${task.dueTime})`,
            task.title
          );
        }
      }

      // 2. Check synced Google Calendar timed events today
      for (const ev of gcalEvents) {
        if (ev.isAllDay || ev.date !== todayStr || !ev.startTime) continue;
        const targetMins = parseMinutes(ev.startTime);
        if (targetMins === null) continue;
        const diff = targetMins - nowMins;
        if (diff > 0 && diff <= 10) {
          sendAlert(
            `gcal-10m:${todayStr}:${ev.id}:${ev.startTime}`,
            `Calendar event in ${diff} min (${ev.startTime})`,
            ev.title
          );
        } else if (diff <= 0 && diff >= -1) {
          sendAlert(
            `gcal-now:${todayStr}:${ev.id}:${ev.startTime}`,
            `Calendar event starting (${ev.startTime})`,
            ev.title
          );
        }
      }

      // 3. Monthly Bill Due & Overdue Reminders (once per day per unpaid bill)
      if (dueBills && dueBills.length > 0) {
        for (const { bill, daysUntilDue, effectiveDueDay } of dueBills) {
          const amtText = financeSettings
            ? formatMoneyFromEtb(bill.amount, financeSettings.currency, financeSettings)
            : `ETB ${bill.amount.toLocaleString()}`;
          const body = `${bill.icon} ${bill.title} (${amtText})`;
          if (daysUntilDue < 0) {
            const lateDays = Math.abs(daysUntilDue);
            sendAlert(
              `bill-due:${todayStr}:${bill.id}`,
              `Bill overdue (${lateDays}d late)`,
              body
            );
          } else if (daysUntilDue === 0) {
            sendAlert(`bill-due:${todayStr}:${bill.id}`, 'Bill due TODAY', body);
          } else {
            sendAlert(
              `bill-due:${todayStr}:${bill.id}`,
              `Bill due in ${daysUntilDue} ${daysUntilDue === 1 ? 'day' : 'days'} (Day ${effectiveDueDay})`,
              body
            );
          }
        }
      }

      // 4. Evening Streak Saver Nudge (20:00 - 21:45)
      if (dailyStreak > 0 && !isStreakActiveToday && nowMins >= 20 * 60 && nowMins <= 21 * 60 + 45) {
        sendAlert(
          `streak-nudge:${todayStr}`,
          `Keep your ${dailyStreak}-day streak alive!`,
          'Complete 1 task, habit, or reading session before midnight.'
        );
      }

      if (changed) writeFiredMap(fired);
    };

    check();
    const timer = window.setInterval(check, 30000);
    return () => window.clearInterval(timer);
  }, [enabled, tasks, gcalEvents, dailyStreak, isStreakActiveToday, dueBills, financeSettings]);

  const { todayGcalEvents, nextUpcoming } = useMemo(() => {
    const now = new Date(tick);
    const todayStr = getLocalDateString(now);
    const nowMins = now.getHours() * 60 + now.getMinutes();

    const todaysEvents = gcalEvents
      .filter((ev) => ev.date === todayStr)
      .sort((a, b) => (a.startTime || '00:00').localeCompare(b.startTime || '00:00'));

    const candidates: UpcomingScheduleItem[] = [];
    for (const t of tasks) {
      if (t.archived || t.column === 'DONE' || t.dueDate !== todayStr || !t.dueTime) continue;
      const mins = parseMinutes(t.dueTime);
      if (mins !== null && mins >= nowMins - 5) {
        candidates.push({
          id: t.id,
          title: t.title,
          time: t.dueTime,
          minutesAway: Math.max(0, mins - nowMins),
          source: 'task',
        });
      }
    }
    for (const ev of todaysEvents) {
      if (ev.isAllDay || !ev.startTime) continue;
      const mins = parseMinutes(ev.startTime);
      if (mins !== null && mins >= nowMins - 5) {
        candidates.push({
          id: ev.id,
          title: ev.title,
          time: ev.startTime,
          minutesAway: Math.max(0, mins - nowMins),
          source: 'google',
        });
      }
    }
    candidates.sort((a, b) => a.minutesAway - b.minutesAway);

    return {
      todayGcalEvents: todaysEvents,
      nextUpcoming: candidates[0] || null,
    };
  }, [tasks, gcalEvents, tick]);

  return {
    remindersEnabled: enabled,
    notificationPermission: permission,
    toggleReminders,
    requestDesktopPermission,
    gcalEvents,
    gcalUrl,
    todayGcalEvents,
    gcalAccount,
    lastSyncedAt,
    gcalError,
    isRefreshingGcal,
    connectGoogleCalendar,
    importIcsText,
    disconnectGoogleCalendar,
    refreshCalendarEvents,
    nextUpcoming,
  };
}
