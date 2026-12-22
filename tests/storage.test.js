import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import { spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { createStorage, collections } from '../server/storage.js';
import { createStorageApi } from '../server/storage-api.js';

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-storage-test-'));
  const options = { dataDir: path.join(root, 'data'), backupDir: path.join(root, 'backups') };
  const storage = createStorage(options);
  t.after(() => {
    storage.close();
    assert.ok(path.resolve(root).startsWith(`${path.resolve(os.tmpdir())}${path.sep}clarity-storage-test-`));
    fs.rmSync(root, { recursive: true, force: true });
  });
  return { storage, options, root };
}

function sample() {
  return Object.fromEntries(collections.map(name => [name, [{ id: `${name}-1`, title: 'Original — ሰላም', nested: { checked: true }, imageUrl: 'data:image/png;base64,AAAA' }]]));
}

test('migration preserves every collection and verifies an independent JSON recovery file', t => {
  const { storage } = fixture(t);
  const data = sample();
  assert.equal(storage.status().initialized, false);
  assert.equal(storage.initialize(data).migrated, true);
  assert.deepEqual(storage.snapshot(), data);
  const original = JSON.parse(fs.readFileSync(storage.status().migrationBackup, 'utf8'));
  for (const name of collections) assert.deepEqual(original[name], data[name]);
  storage.mutate({ operation: 'delete', collection: 'tasks', ids: ['tasks-1'] });
  assert.equal(storage.initialize(data).migrated, false);
  assert.deepEqual(storage.read('tasks'), []); // Reload must not resurrect browser records.
});

test('migration accepts legacy payloads omitting newer optional collections and readMany batches reads', t => {
  const { storage } = fixture(t);
  const legacy = sample();
  delete legacy.goals;
  delete legacy.bookmarks;
  assert.equal(storage.initialize(legacy).migrated, true);
  assert.deepEqual(storage.read('goals'), []);
  assert.deepEqual(storage.read('bookmarks'), []);
  const batch = storage.readMany(['tasks', 'notes']);
  assert.deepEqual(Object.keys(batch), ['tasks', 'notes']);
  assert.equal(batch.tasks.length, 1);
});

test('upsert, delete, clear and partial restore persist independently of a connection', t => {
  const { storage } = fixture(t);
  storage.initialize(sample());
  storage.mutate({ operation: 'upsert', collection: 'tasks', records: [{ id: 'tasks-1', title: 'Edited', dueDate: '2026-11-02', dueTime: '00:00' }, { id: 'new', title: 'New' }] });
  const timeCheck = new DatabaseSync(storage.status().databasePath, { readOnly: true });
  try { assert.equal(JSON.parse(timeCheck.prepare('SELECT data FROM tasks WHERE id = ?').get('tasks-1').data).dueTime, '00:00'); }
  finally { timeCheck.close(); }
  storage.mutate({ operation: 'upsert', collection: 'tasks', records: [{ id: 'tasks-1', title: 'All day', dueDate: '2026-11-02' }] });
  assert.equal(storage.read('tasks').find(task => task.id === 'tasks-1').dueTime, undefined);
  storage.mutate({ operation: 'delete', collection: 'tasks', ids: ['new'] });
  storage.mutate({ operation: 'replaceAll', data: { tasks: [{ id: 'restored', title: 'Restored' }] } });
  assert.equal(storage.read('notes').length, 1);
  const reopened = new DatabaseSync(storage.status().databasePath, { readOnly: true });
  try { assert.equal(JSON.parse(reopened.prepare('SELECT data FROM tasks').get().data).id, 'restored'); }
  finally { reopened.close(); }
  storage.mutate({ operation: 'clear', collection: 'tasks' });
  assert.deepEqual(storage.read('tasks'), []);
});

test('invalid migration and invalid multi-collection restore never partially change data', t => {
  const { storage } = fixture(t);
  const invalid = sample(); invalid.notes.push(invalid.notes[0]);
  assert.throws(() => storage.initialize(invalid), /unique/);
  assert.equal(storage.status().initialized, false);
  assert.deepEqual(storage.read('tasks'), []);
  storage.initialize(sample());
  const before = storage.snapshot();
  assert.throws(() => storage.mutate({ operation: 'replaceAll', data: { tasks: [], notes: [{ id: '' }] } }));
  assert.deepEqual(storage.snapshot(), before);
  assert.throws(() => storage.read('tasks; DROP TABLE notes;'));
  assert.throws(() => storage.mutate({ operation: 'upsert', collection: 'settings', records: [] }));
});

test('SQLite transaction rolls back an earlier collection if a later insert fails', t => {
  const { storage } = fixture(t);
  storage.initialize(sample());
  const connection = new DatabaseSync(storage.status().databasePath);
  connection.exec("CREATE TRIGGER fail_note BEFORE INSERT ON notes BEGIN SELECT RAISE(ABORT, 'simulated disk write failure'); END;");
  connection.close();
  assert.throws(() => storage.mutate({ operation: 'replaceAll', data: { tasks: [], notes: [{ id: 'new' }] } }), /simulated/);
  assert.deepEqual(storage.snapshot(), sample());
});

test('backups include committed WAL changes and retain only 30 daily copies', t => {
  const { storage, options } = fixture(t);
  storage.initialize(sample());
  storage.mutate({ operation: 'upsert', collection: 'tasks', records: [{ id: 'after-migration', title: 'Committed to WAL' }] });
  const manual = storage.backup('manual');
  const copy = new DatabaseSync(manual, { readOnly: true });
  try {
    assert.equal(copy.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    assert.equal(copy.prepare('SELECT count(*) AS count FROM tasks').get().count, 2);
  } finally { copy.close(); }
  for (let day = 1; day <= 35; day++) storage.dailyBackup(new Date(Date.UTC(2027, 0, day)));
  const daily = fs.readdirSync(options.backupDir).filter(name => /^clarity-daily-.*\.db$/.test(name));
  assert.equal(daily.length, 30);
  assert.equal(fs.existsSync(manual), true);
  assert.equal(fs.existsSync(storage.status().migrationBackup), true);
  const before = daily.length;
  storage.dailyBackup(new Date(Date.UTC(2027, 0, 35)));
  assert.equal(fs.readdirSync(options.backupDir).filter(name => /^clarity-daily-.*\.db$/.test(name)).length, before);
});

test('backup folder failures stop migration and destructive restore', t => {
  const { storage, options } = fixture(t);
  fs.writeFileSync(options.backupDir, 'not a directory');
  assert.throws(() => storage.initialize(sample()));
  assert.equal(storage.status().initialized, false);
  fs.unlinkSync(options.backupDir);
  storage.initialize(sample());
  fs.renameSync(options.backupDir, `${options.backupDir}-saved`);
  fs.writeFileSync(options.backupDir, 'not a directory');
  assert.throws(() => storage.mutate({ operation: 'clear', collection: 'tasks' }));
  assert.deepEqual(storage.read('tasks'), sample().tasks);
  storage.dailyBackup();
  assert.match(storage.status().backupError, /failed/);
});

test('restore command recovers a snapshot and backs up the data it replaces', t => {
  const { storage, options } = fixture(t);
  storage.initialize(sample());
  const snapshot = storage.backup('manual');
  storage.mutate({ operation: 'upsert', collection: 'tasks', records: [{ id: 'newer', title: 'Recover me if restore was accidental' }] });
  const result = spawnSync(process.execPath, ['scripts/restore-database.js', snapshot], {
    encoding: 'utf8', env: { ...process.env, CLARITY_DATA_DIR: options.dataDir, CLARITY_BACKUP_DIR: options.backupDir },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(storage.snapshot(), sample());
  const recoveryPath = fs.readdirSync(options.backupDir).find(name => name.startsWith('clarity-before-change-'));
  assert.ok(recoveryPath);
  const recovery = new DatabaseSync(path.join(options.backupDir, recoveryPath), { readOnly: true });
  try { assert.equal(recovery.prepare('SELECT count(*) AS count FROM tasks').get().count, 2); }
  finally { recovery.close(); }
});

test('HTTP API requires a local origin and token, and returns uncached persisted data', async t => {
  const { storage } = fixture(t);
  const handle = createStorageApi(storage);
  const server = http.createServer(async (req, res) => { if (!await handle(req, res)) { res.writeHead(404); res.end(); } });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  const base = `http://127.0.0.1:${server.address().port}`;
  const status = await fetch(`${base}/api/storage/status`);
  assert.equal(status.headers.get('cache-control'), 'no-store');
  const { token } = await status.json();
  const headers = { 'Content-Type': 'application/json', 'X-Clarity-Token': token, Origin: base };
  assert.equal((await fetch(`${base}/api/storage/status`, { headers: { Origin: 'https://attacker.example' } })).status, 403);
  const invalidHostStatus = await new Promise((resolve, reject) => {
    http.get(`${base}/api/storage/status`, { headers: { Host: 'attacker.example' } }, response => {
      response.resume(); resolve(response.statusCode);
    }).on('error', reject);
  });
  assert.equal(invalidHostStatus, 403);
  assert.equal((await fetch(`${base}/api/storage/initialize`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sample()) })).status, 403);
  assert.equal((await fetch(`${base}/api/storage/initialize`, { method: 'POST', headers, body: JSON.stringify(sample()) })).status, 200);
  assert.equal((await fetch(`${base}/api/storage/write`, { method: 'POST', headers, body: JSON.stringify({ operation: 'delete', collection: 'tasks', ids: ['tasks-1'] }) })).status, 200);
  assert.deepEqual(await (await fetch(`${base}/api/storage/data?collection=tasks`)).json(), []);
  assert.equal((await fetch(`${base}/api/storage/write`, { method: 'POST', headers, body: '{bad' })).status, 400);
});
