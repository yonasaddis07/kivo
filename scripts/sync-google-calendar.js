import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatLocalDate(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function formatLocalTime(d) {
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function convertGoogleEvent(ev) {
  if (!ev || ev.status === 'cancelled') return null;
  const isAllDay = Boolean(ev.start?.date && !ev.start?.dateTime);
  if (isAllDay) {
    return {
      id: ev.id || ev.iCalUID || `gcal-${ev.start.date}-${Math.random().toString(36).slice(2, 8)}`,
      title: ev.summary || '(No title)',
      description: ev.description || undefined,
      location: ev.location || undefined,
      date: ev.start.date,
      isAllDay: true,
      source: 'google',
    };
  }
  if (!ev.start?.dateTime) return null;
  const startDt = new Date(ev.start.dateTime);
  if (Number.isNaN(startDt.getTime())) return null;
  const endDt = ev.end?.dateTime ? new Date(ev.end.dateTime) : null;
  const durationMinutes =
    endDt && !Number.isNaN(endDt.getTime()) && endDt.getTime() > startDt.getTime()
      ? Math.max(15, Math.round((endDt.getTime() - startDt.getTime()) / 60000))
      : undefined;

  return {
    id: ev.id || ev.iCalUID || `gcal-${startDt.getTime()}`,
    title: ev.summary || '(No title)',
    description: ev.description || undefined,
    location: ev.location || undefined,
    date: formatLocalDate(startDt),
    startTime: formatLocalTime(startDt),
    endTime: endDt && !Number.isNaN(endDt.getTime()) ? formatLocalTime(endDt) : undefined,
    durationMinutes,
    isAllDay: false,
    source: 'google',
  };
}

const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);
const raw = Buffer.concat(chunks).toString('utf8').trim();
const parsed = raw ? JSON.parse(raw) : [];
const items = Array.isArray(parsed) ? parsed : Array.isArray(parsed.items) ? parsed.items : [];
const events = items.map(convertGoogleEvent).filter(Boolean);

const account = process.env.GCAL_ACCOUNT || items.find(e => e.organizer?.self)?.organizer?.email || 'Google Calendar';
const outPath = path.resolve(SCRIPT_DIR, '..', 'server', 'google-calendar-sync.json');
const payload = {
  account,
  syncedAt: new Date().toISOString(),
  events,
};
fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), 'utf8');
console.log(`Synced ${events.length} Google Calendar events (${account}) -> ${outPath}`);
