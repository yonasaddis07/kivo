import test from 'node:test';
import assert from 'node:assert/strict';
import { parseBackupText } from '../src/services/backup.ts';
import { timeMinutes, layoutTimeline } from '../src/components/calendar/timeline.ts';
import { convertFromEtb, convertToEtb, formatMoneyFromEtb } from '../src/types/finance.ts';
import { parseIcalEvents, getGcalEventSyncKey } from '../src/utils/ical.ts';
import { evaluateCalcExpression } from '../src/utils/calc.ts';
import { toEthiopianDate } from '../src/utils/ethiopianDate.ts';
import { parseTelegramFinanceLines } from '../server/telegram-sync.js';
import type { Task } from '../src/types/task.ts';

test('parseTelegramFinanceLines parses multi-line expenses, incomes, and categories', () => {
  const parsed = parseTelegramFinanceLines('Taxi 120\nBuna 85 ETB\n+5000 Salary\n350 Lunch');
  assert.equal(parsed.length, 4);
  assert.deepEqual(parsed[0], { type: 'expense', title: 'Taxi', amount: 120, category: 'transport' });
  assert.deepEqual(parsed[1], { type: 'expense', title: 'Buna', amount: 85, category: 'food' });
  assert.deepEqual(parsed[2], { type: 'income', title: 'Salary', amount: 5000, category: 'deposit' });
  assert.deepEqual(parsed[3], { type: 'expense', title: 'Lunch', amount: 350, category: 'food' });
});

test('toEthiopianDate converts known Gregorian dates accurately', () => {
  // Sep 11, 2024 is Meskerem 1, 2017 (Enkutatash)
  const enk = toEthiopianDate(new Date(2024, 8, 11));
  assert.equal(enk.year, 2017);
  assert.equal(enk.month, 1);
  assert.equal(enk.day, 1);
  assert.equal(enk.monthName, 'Meskerem');
  // Dec 18, 2026 is Tahsas 9, 2019
  const dec = toEthiopianDate(new Date(2026, 11, 18));
  assert.equal(dec.year, 2019);
  assert.equal(dec.month, 4);
  assert.equal(dec.day, 9);
  assert.equal(dec.monthName, 'Tahsas');
});

test('evaluateCalcExpression adds expenses and respects operator precedence', () => {
  assert.equal(evaluateCalcExpression('120+45+35'), 200);
  assert.equal(evaluateCalcExpression('100+20×3'), 160);
  assert.equal(evaluateCalcExpression('500−120÷4'), 470);
  assert.equal(evaluateCalcExpression('0.1+0.2'), 0.3);
  assert.equal(evaluateCalcExpression('5÷0'), null);
  assert.equal(evaluateCalcExpression('12+'), null);
  assert.equal(evaluateCalcExpression('alert(1)'), null);
});

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 't1',
    title: 'Sample task',
    column: 'TODO',
    priority: 'medium',
    subtasks: [],
    order: 0,
    createdAt: 1000,
    updatedAt: 1000,
    ...overrides,
  };
}

test('parseBackupText accepts valid backup collections and legacy task arrays', () => {
  const task = makeTask({ dueDate: '2026-11-17', dueTime: '09:30' });
  const legacy = parseBackupText(JSON.stringify([task]));
  assert.ok('legacyTasks' in legacy);
  assert.equal(legacy.legacyTasks.length, 1);

  const full = parseBackupText(JSON.stringify({
    tasks: [task],
    notes: [],
    books: [],
    journal: [],
    routines: [],
    goals: [{
      id: 'g1',
      title: 'Ship Road',
      category: 'work',
      linkedTaskIds: ['t1'],
      linkedBookIds: [],
      milestones: [{ id: 'm1', title: 'Beta', completed: false }],
      createdAt: 1000,
      updatedAt: 1000,
    }],
    bookmarks: [{
      id: 'bm1',
      url: 'https://youtu.be/dQw4w9WgXcQ',
      title: 'Demo Video',
      type: 'youtube',
      tags: ['video'],
      isFavorite: false,
      isWatched: false,
      createdAt: 1000,
      updatedAt: 1000,
    }],
  }));
  assert.ok(!('legacyTasks' in full));
  assert.equal(full.tasks.length, 1);
  assert.equal(full.goals?.length, 1);
  assert.equal(full.bookmarks?.length, 1);
});

test('parseBackupText rejects orphaned dueTime without dueDate and duplicate task IDs', () => {
  const orphaned = makeTask({ dueTime: '14:00', dueDate: undefined });
  assert.throws(() => parseBackupText(JSON.stringify({ tasks: [orphaned] })));

  const dupA = makeTask({ id: 'dup' });
  const dupB = makeTask({ id: 'dup', title: 'Duplicate' });
  assert.throws(() => parseBackupText(JSON.stringify({ tasks: [dupA, dupB] })));
});

test('timeMinutes parses valid 24h times and rejects invalid strings', () => {
  assert.equal(timeMinutes('00:00'), 0);
  assert.equal(timeMinutes('09:15'), 555);
  assert.equal(timeMinutes('23:59'), 1439);
  assert.equal(timeMinutes('24:00'), null);
  assert.equal(timeMinutes('9:15'), null);
  assert.equal(timeMinutes(undefined), null);
});

test('layoutTimeline assigns separate lanes for overlapping tasks', () => {
  const t1 = makeTask({ id: '1', dueTime: '10:00', order: 0 });
  const t2 = makeTask({ id: '2', dueTime: '10:15', order: 1 });
  const t3 = makeTask({ id: '3', dueTime: '12:00', order: 2 });

  const layout = layoutTimeline([t1, t2, t3]);
  assert.equal(layout.length, 3);
  assert.equal(layout[0].lanes, 2);
  assert.equal(layout[1].lanes, 2);
  assert.notEqual(layout[0].lane, layout[1].lane);
  assert.equal(layout[2].lanes, 1);
  assert.equal(layout[2].lane, 0);
});

test('convertFromEtb and convertToEtb convert accurately between ETB, USD, and EUR', () => {
  const rates = { usdToEtb: 161.45, eurToEtb: 174.05 };
  assert.equal(convertFromEtb(16145, 'USD', rates), 100);
  assert.equal(convertToEtb(100, 'USD', rates), 16145);
  assert.equal(convertFromEtb(17405, 'EUR', rates), 100);
  assert.equal(convertToEtb(10, 'EUR', rates), 1740.5);
  assert.equal(convertFromEtb(1200, 'ETB', rates), 1200);
  assert.equal(formatMoneyFromEtb(16145, 'USD', rates), '$100.00');
});

test('parseIcalEvents generates unique IDs even when recurring VEVENTs share a UID', () => {
  const sampleIcs = [
    'BEGIN:VCALENDAR',
    'BEGIN:VEVENT',
    'UID:recurring-standup@google.com',
    'DTSTART:20261218T090000',
    'DTEND:20261218T093000',
    'SUMMARY:Team Standup',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'UID:recurring-standup@google.com',
    'DTSTART:20261219T090000',
    'DTEND:20261219T093000',
    'SUMMARY:Team Standup',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const parsed = parseIcalEvents(sampleIcs);
  assert.equal(parsed.length, 2);
  assert.notEqual(parsed[0].id, parsed[1].id);
  assert.notEqual(getGcalEventSyncKey(parsed[0]), getGcalEventSyncKey(parsed[1]));
  assert.equal(
    getGcalEventSyncKey(parsed[0]),
    'recurring-standup@google.com::2026-12-18::09:00'
  );
});
