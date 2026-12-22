import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import ts from 'typescript';
import { createStorage } from '../server/storage.js';
import { syncTelegramExpenses } from '../server/telegram-sync.js';

const compiled = ts.transpileModule(fs.readFileSync(new URL('../src/services/sqliteDatabase.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { SQLiteDatabaseService } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);

test('client migrates once, refuses an accidental empty migration, and serializes retries', async t => {
  const originalFetch = globalThis.fetch;
  const originalWindow = globalThis.window;
  globalThis.window = new EventTarget();
  t.after(() => { globalThis.fetch = originalFetch; globalThis.window = originalWindow; });
  const data = { tasks: [{ id: 'one', title: 'Original' }], notes: [], books: [], journal: [], routines: [], checklists: [], gallery: [], reviews: [], focusSessions: [] };
  let initialized = false;
  let offline = false;
  const operations = [];
  globalThis.fetch = async (url, options) => {
    if (offline) throw new Error('Server stopped');
    let result;
    if (url.endsWith('/status')) result = { initialized, token: 'local-token', engine: 'sqlite' };
    else if (url.endsWith('/initialize')) { initialized = true; operations.push('initialize'); result = { migrated: true }; }
    else if (url.endsWith('/write')) { operations.push(JSON.parse(options.body)); result = { saved: true }; }
    else result = data.tasks;
    return new Response(JSON.stringify(result), { headers: { 'Content-Type': 'application/json' } });
  };
  const empty = new SQLiteDatabaseService(async () => ({ ...data, tasks: [] }));
  await assert.rejects(empty.initialize(), /No existing data/);
  assert.equal(initialized, false);
  let snapshots = 0;
  const service = new SQLiteDatabaseService(async () => { snapshots++; return data; });
  await Promise.all([service.initialize(), service.initialize()]);
  assert.equal(snapshots, 1);
  assert.deepEqual(operations, ['initialize']);
  offline = true;
  const failed = new Promise(resolve => window.addEventListener('clarity-storage-error', resolve, { once: true }));
  const first = service.saveTask({ id: 'one', title: 'Edited' });
  const second = service.saveTask({ id: 'two', title: 'Second' });
  const event = await failed;
  assert.equal(event.detail.retrySave, true);
  assert.equal(operations.length, 1);
  offline = false;
  window.dispatchEvent(new Event('clarity-storage-retry'));
  await Promise.all([first, second]);
  assert.deepEqual(operations.slice(1).map(operation => operation.records[0].id), ['one', 'two']);
  assert.equal(snapshots, 1);
  assert.deepEqual(await service.getAllTasks(), data.tasks);
});

test('syncTelegramExpenses upserts parsed expenses into real SQLite storage and locks private chat', async (t) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kivo-tg-test-'));
  const storage = createStorage({
    dataDir: path.join(tmpDir, 'data'),
    backupDir: path.join(tmpDir, 'backups'),
  });
  t.after(() => {
    storage.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  storage.initialize({
    financeAccounts: [{ id: 'acc-1', name: 'Main Bank', accountType: 'bank', icon: '🏦', color: 'purple', initialBalance: 1000, createdAt: 1, updatedAt: 1 }],
  });
  storage.saveTelegramConfig({
    botToken: '123456789:AAHtestToken_1234567890abcdef',
    botUsername: 'Kivofinbot',
    lastUpdateId: 0,
    totalImported: 0,
    enabled: true,
  });

  const calledUrls = [];
  const sentReplies = [];
  const fakeFetch = async (url, opts) => {
    calledUrls.push(url);
    if (url.includes('/getUpdates')) {
      return new Response(
        JSON.stringify({
          ok: true,
          result: [
            {
              update_id: 101,
              message: { chat: { id: 777 }, date: 1797920000, text: '/start' },
            },
            {
              update_id: 102,
              message: { chat: { id: 777 }, date: 1797920100, text: 'Taxi 120\nBuna 85' },
            },
            {
              update_id: 103,
              message: { chat: { id: 999 }, date: 1797920200, text: 'Hacker 99999' },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (url.includes('/sendMessage')) {
      sentReplies.push(JSON.parse(opts.body));
      return new Response(JSON.stringify({ ok: true, result: {} }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    throw new Error(`Unexpected URL: ${url}`);
  };

  const res = await syncTelegramExpenses(storage, fakeFetch);
  assert.equal(res.ok, true);
  assert.equal(res.importedCount, 2);
  assert.equal(res.allowedChatId, '777');
  assert.ok(calledUrls[0].includes('/bot123456789:AAHtestToken_1234567890abcdef/getUpdates'));

  const savedFinances = storage.read('finances');
  assert.equal(savedFinances.length, 2);
  assert.equal(savedFinances[0].title, 'Taxi');
  assert.equal(savedFinances[0].amount, 120);
  assert.equal(savedFinances[0].category, 'transport');
  assert.equal(savedFinances[0].accountId, 'acc-1');
  assert.equal(savedFinances[1].title, 'Buna');
  assert.equal(savedFinances[1].amount, 85);
  assert.equal(savedFinances[1].category, 'food');
  assert.equal(sentReplies.length, 2);
  assert.match(sentReplies[1].text, /Saved in Kivo/);
});
