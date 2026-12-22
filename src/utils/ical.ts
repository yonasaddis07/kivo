import type { Task } from '../types/task';

export interface ExternalCalendarEvent {
  id: string;
  title: string;
  description?: string;
  location?: string;
  date: string; // YYYY-MM-DD (local)
  startTime?: string; // HH:MM (local), omitted for all-day events
  endTime?: string; // HH:MM (local)
  durationMinutes?: number;
  isAllDay: boolean;
  source: 'google';
}

export function getGcalEventSyncKey(ev: ExternalCalendarEvent): string {
  const baseUid = (ev.id.split('::')[0] || ev.title).trim();
  return `${baseUid}::${ev.date}::${ev.startTime || 'allday'}`;
}

function unescapeIcalText(value: string): string {
  return value
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim();
}

function formatLocalDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatLocalTime(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function parseIcalDate(raw: string): { date: string; time?: string; timestamp: number; isAllDay: boolean } | null {
  const cleaned = raw.trim();
  // All-day: YYYYMMDD
  const dateOnly = /^(\d{4})(\d{2})(\d{2})$/.exec(cleaned);
  if (dateOnly) {
    const [, y, m, d] = dateOnly;
    const dt = new Date(Number(y), Number(m) - 1, Number(d), 0, 0, 0);
    return { date: `${y}-${m}-${d}`, timestamp: dt.getTime(), isAllDay: true };
  }

  // Date-time: YYYYMMDDTHHMMSS(Z)?
  const dateTime = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/i.exec(cleaned);
  if (dateTime) {
    const [, y, m, d, hh, mm, ss = '00', z] = dateTime;
    const dt = z
      ? new Date(Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss)))
      : new Date(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss));
    if (Number.isNaN(dt.getTime())) return null;
    return {
      date: formatLocalDate(dt),
      time: formatLocalTime(dt),
      timestamp: dt.getTime(),
      isAllDay: false,
    };
  }

  return null;
}

export function parseIcalEvents(icsText: string): ExternalCalendarEvent[] {
  if (!icsText || typeof icsText !== 'string') return [];

  // Unfold RFC 5545 folded lines (CRLF or LF followed by space/tab)
  const unfolded = icsText.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '');
  const lines = unfolded.split('\n');

  const events: ExternalCalendarEvent[] = [];
  let inEvent = false;
  let uid = '';
  let summary = '';
  let description = '';
  let location = '';
  let dtStart = '';
  let dtEnd = '';
  let status = '';

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === 'BEGIN:VEVENT') {
      inEvent = true;
      uid = '';
      summary = '';
      description = '';
      location = '';
      dtStart = '';
      dtEnd = '';
      status = '';
      continue;
    }

    if (trimmed === 'END:VEVENT') {
      inEvent = false;
      if (status.toUpperCase() === 'CANCELLED') continue;
      const startParsed = parseIcalDate(dtStart);
      if (!startParsed) continue;

      const endParsed = dtEnd ? parseIcalDate(dtEnd) : null;
      const durationMinutes =
        !startParsed.isAllDay && endParsed && endParsed.timestamp > startParsed.timestamp
          ? Math.max(15, Math.round((endParsed.timestamp - startParsed.timestamp) / 60000))
          : undefined;

      const trimmedDesc = description ? unescapeIcalText(description) : undefined;
      events.push({
        id: uid
          ? `${uid}::${startParsed.date}::${startParsed.time || 'allday'}::${events.length}`
          : `gcal-${startParsed.date}-${startParsed.time || 'allday'}-${events.length}`,
        title: summary ? unescapeIcalText(summary) : '(No title)',
        description:
          trimmedDesc && trimmedDesc.length > 1200
            ? `${trimmedDesc.slice(0, 1200)}…`
            : trimmedDesc,
        location: location ? unescapeIcalText(location) : undefined,
        date: startParsed.date,
        startTime: startParsed.time,
        endTime: endParsed?.time,
        durationMinutes,
        isAllDay: startParsed.isAllDay,
        source: 'google',
      });
      continue;
    }

    if (!inEvent) continue;

    const colonIndex = line.indexOf(':');
    if (colonIndex <= 0) continue;
    const keyPart = line.slice(0, colonIndex).toUpperCase();
    const keyName = keyPart.split(';')[0];
    const value = line.slice(colonIndex + 1);

    switch (keyName) {
      case 'UID':
        uid = value.trim();
        break;
      case 'SUMMARY':
        summary = value;
        break;
      case 'DESCRIPTION':
        description = value;
        break;
      case 'LOCATION':
        location = value;
        break;
      case 'DTSTART':
        dtStart = value.trim();
        break;
      case 'DTEND':
        dtEnd = value.trim();
        break;
      case 'STATUS':
        status = value.trim();
        break;
      default:
        break;
    }
  }

  return events;
}

function escapeIcalText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function toCompactDate(dateStr: string): string {
  return dateStr.replace(/-/g, '');
}

function addMinutesToTime(timeStr: string, minutesToAdd: number): string {
  const [h, m] = timeStr.split(':').map(Number);
  const total = Math.min(23 * 60 + 59, h * 60 + m + minutesToAdd);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}${String(total % 60).padStart(2, '0')}00`;
}

export function exportTasksToIcal(tasks: Task[]): string {
  const scheduled = tasks.filter((t) => !t.archived && Boolean(t.dueDate));
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Road Productivity//Calendar Export//EN',
    'CALSCALE:GREGORIAN',
  ];

  for (const task of scheduled) {
    if (!task.dueDate) continue;
    const compactDate = toCompactDate(task.dueDate);
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:road-${task.id}@local`);
    lines.push(`DTSTAMP:${nowStamp}`);

    if (task.dueTime && /^\d{2}:\d{2}$/.test(task.dueTime)) {
      const startCompact = `${compactDate}T${task.dueTime.replace(':', '')}00`;
      const endCompact = `${compactDate}T${addMinutesToTime(task.dueTime, 60)}`;
      lines.push(`DTSTART:${startCompact}`);
      lines.push(`DTEND:${endCompact}`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${compactDate}`);
    }

    lines.push(`SUMMARY:${escapeIcalText(task.title)}`);
    if (task.description) {
      lines.push(`DESCRIPTION:${escapeIcalText(task.description)}`);
    }
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function buildGoogleCalendarUrl(task: Task): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: task.title,
  });

  if (task.description) {
    params.set('details', task.description);
  }

  if (task.dueDate) {
    const compactDate = toCompactDate(task.dueDate);
    if (task.dueTime && /^\d{2}:\d{2}$/.test(task.dueTime)) {
      const start = `${compactDate}T${task.dueTime.replace(':', '')}00`;
      const end = `${compactDate}T${addMinutesToTime(task.dueTime, 60)}`;
      params.set('dates', `${start}/${end}`);
    } else {
      const [y, m, d] = task.dueDate.split('-').map(Number);
      const nextDay = new Date(y, m - 1, d + 1);
      params.set('dates', `${compactDate}/${toCompactDate(formatLocalDate(nextDay))}`);
    }
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
