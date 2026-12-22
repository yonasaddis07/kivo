import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const STORAGE_DIR = path.dirname(fileURLToPath(import.meta.url));

export const collections = ['tasks', 'notes', 'books', 'journal', 'routines', 'checklists', 'gallery', 'reviews', 'focusSessions', 'goals', 'bookmarks', 'inbox', 'finances', 'financeAccounts', 'financeBills'];
const dailyPattern = /^clarity-daily-\d{4}-\d{2}-\d{2}\.db$/;
const beforeChangePattern = /^clarity-before-change-.*\.db$/;

function dayKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

export function storagePaths(env = process.env) {
  const dataDir = env.CLARITY_DATA_DIR || path.join(env.LOCALAPPDATA || path.join(os.homedir(), '.local', 'share'), 'Clarity');
  const oneDrive = env.OneDrive || env.OneDriveConsumer || env.OneDriveCommercial;
  let defaultBackupDir = path.join(dataDir, 'backups');
  if (oneDrive) {
    const docsDir = path.join(oneDrive, 'Documents');
    try {
      const existingLomi = fs.readdirSync(docsDir, { withFileTypes: true })
        .find((entry) => entry.isDirectory() && /^lomi\s+backups$/i.test(entry.name));
      defaultBackupDir = path.join(docsDir, existingLomi ? existingLomi.name : 'Lomi Backups');
    } catch {
      defaultBackupDir = path.join(docsDir, 'Lomi Backups');
    }
  }
  return {
    dataDir,
    backupDir: env.CLARITY_BACKUP_DIR || defaultBackupDir,
  };
}

function validateCollection(name) {
  if (!collections.includes(name)) throw new Error('Unknown collection.');
}

function validateRecords(records) {
  if (!Array.isArray(records)) throw new Error('Records must be an array.');
  const ids = new Set();
  for (const record of records) {
    if (!record || typeof record !== 'object' || Array.isArray(record) || typeof record.id !== 'string' || !record.id || ids.has(record.id)) {
      throw new Error('Every record must have a unique, nonempty ID.');
    }
    ids.add(record.id);
  }
}

export function createStorage(options = storagePaths()) {
  const dataDir = path.resolve(options.dataDir);
  const backupDir = path.resolve(options.backupDir);
  fs.mkdirSync(dataDir, { recursive: true });
  const databasePath = path.join(dataDir, 'clarity.db');
  const db = new DatabaseSync(databasePath);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 5000;');
  db.exec('CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
  for (const name of collections) {
    db.exec(`CREATE TABLE IF NOT EXISTS "${name}" (id TEXT PRIMARY KEY, data TEXT NOT NULL CHECK(json_valid(data)))`);
  }
  const getSettingStmt = db.prepare('SELECT value FROM settings WHERE key = ?');
  const setSettingStmt = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
  const stmts = Object.fromEntries(collections.map(name => [name, {
    read: db.prepare(`SELECT data FROM "${name}" ORDER BY rowid`),
    upsert: db.prepare(`INSERT INTO "${name}" (id, data) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data`),
    del: db.prepare(`DELETE FROM "${name}" WHERE id = ?`),
    clear: db.prepare(`DELETE FROM "${name}"`),
    count: db.prepare(`SELECT count(*) AS count FROM "${name}"`),
  }]));
  const getSetting = (key) => getSettingStmt.get(key)?.value;
  const setSetting = (key, value) => setSettingStmt.run(key, value);
  if (!getSetting('databaseId')) setSetting('databaseId', randomUUID());
  let backupError = null;
  let lastAutoBackupDay = null;

  function transaction(action) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = action();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  function read(name) {
    validateCollection(name);
    return stmts[name].read.all().map(row => JSON.parse(row.data));
  }

  function readMany(names) {
    for (const name of names) validateCollection(name);
    return transaction(() => Object.fromEntries(names.map(name => [name, read(name)])));
  }

  function snapshot() {
    return transaction(() => Object.fromEntries(collections.map(name => [name, read(name)])));
  }

  function writeRecords(name, records) {
    const statement = stmts[name].upsert;
    for (const record of records) statement.run(record.id, JSON.stringify(record));
  }

  // VACUUM INTO captures committed WAL data. Never copy an open .db file directly.
  function backup(kind = 'daily', date = new Date()) {
    fs.mkdirSync(backupDir, { recursive: true });
    const filename = kind === 'daily' ? `clarity-daily-${dayKey(date)}.db` : `clarity-${kind}-${Date.now()}-${randomUUID()}.db`;
    const destination = path.join(backupDir, filename);
    if (kind === 'daily' && fs.existsSync(destination)) return destination;
    const temporary = path.join(dataDir, `backup-${randomUUID()}.tmp`);
    const incoming = `${destination}.partial`;
    try {
      db.prepare('VACUUM INTO ?').run(temporary);
      const copy = new DatabaseSync(temporary, { readOnly: true });
      try {
        if (copy.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok') throw new Error('Backup verification failed.');
      } finally { copy.close(); }
      fs.copyFileSync(temporary, incoming);
      fs.renameSync(incoming, destination);
      if (kind === 'daily') {
        const oldFiles = fs.readdirSync(backupDir).filter(name => dailyPattern.test(name)).sort().reverse().slice(30);
        for (const name of oldFiles) fs.unlinkSync(path.join(backupDir, name));
      } else if (kind === 'before-change') {
        const oldSafety = fs.readdirSync(backupDir).filter(name => beforeChangePattern.test(name)).sort().reverse().slice(10);
        for (const name of oldSafety) fs.unlinkSync(path.join(backupDir, name));
      }
      setSetting('lastBackup', new Date().toISOString());
      backupError = null;
      return destination;
    } finally {
      if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
      if (fs.existsSync(incoming)) fs.unlinkSync(incoming);
    }
  }

  function dailyBackup(date) {
    if (!getSetting('initialized')) return;
    try { backup('daily', date); }
    catch (error) { backupError = `Automatic backup failed: ${error.message}`; console.error(backupError); }
  }

  function initialize(data) {
    if (!data || typeof data !== 'object') throw new Error('Migration data is required.');
    const normalized = Object.fromEntries(collections.map(name => [name, data[name] === undefined ? [] : data[name]]));
    for (const name of collections) validateRecords(normalized[name]);
    if (getSetting('initialized')) return { migrated: false };
    fs.mkdirSync(backupDir, { recursive: true });
    const original = path.join(backupDir, `clarity-before-migration-${Date.now()}-${randomUUID()}.json`);
    // A failed backup must stop migration; the browser source remains untouched.
    fs.writeFileSync(`${original}.partial`, JSON.stringify({ version: 8, exportedAt: new Date().toISOString(), ...normalized }), { flag: 'wx' });
    fs.renameSync(`${original}.partial`, original);
    const recovered = JSON.parse(fs.readFileSync(original, 'utf8'));
    for (const name of collections) {
      if (JSON.stringify(recovered[name]) !== JSON.stringify(normalized[name])) throw new Error('Migration backup verification failed.');
    }
    transaction(() => {
      for (const name of collections) {
        writeRecords(name, normalized[name]);
        const persisted = new Map(read(name).map(record => [record.id, JSON.stringify(record)]));
        if (persisted.size !== normalized[name].length || normalized[name].some(record => persisted.get(record.id) !== JSON.stringify(record))) {
          throw new Error(`Migration verification failed for ${name}.`);
        }
      }
      setSetting('initialized', 'true');
      setSetting('migrationBackup', original);
    });
    dailyBackup();
    if (!backupError) lastAutoBackupDay = dayKey();
    return { migrated: true };
  }

  function mutate(body) {
    if (!getSetting('initialized')) throw new Error('Storage must be initialized first.');
    const { operation, collection, records, ids, data } = body || {};
    if (!['upsert', 'delete', 'clear', 'replace', 'replaceAll'].includes(operation)) throw new Error('Unknown operation.');
    if (operation === 'replaceAll') {
      if (!data || typeof data !== 'object' || Array.isArray(data) || !Object.keys(data).length) throw new Error('Collections are required.');
      for (const [name, items] of Object.entries(data)) { validateCollection(name); validateRecords(items); }
    } else {
      validateCollection(collection);
      if (operation === 'upsert' || operation === 'replace') validateRecords(records);
      if (operation === 'delete' && (!Array.isArray(ids) || ids.some(id => typeof id !== 'string' || !id))) throw new Error('Valid IDs are required.');
    }
    if (['replace', 'replaceAll', 'clear'].includes(operation)) backup('before-change');
    transaction(() => {
      if (operation === 'replaceAll') {
        for (const [name, items] of Object.entries(data)) {
          stmts[name].clear.run();
          writeRecords(name, items);
        }
      } else if (operation === 'delete') {
        const statement = stmts[collection].del;
        for (const id of ids) statement.run(id);
      } else {
        if (operation === 'clear' || operation === 'replace') stmts[collection].clear.run();
        if (operation !== 'clear') writeRecords(collection, records);
      }
    });
    const today = dayKey();
    if (lastAutoBackupDay !== today) {
      dailyBackup();
      if (!backupError) lastAutoBackupDay = today;
    }
  }

  function status() {
    return {
      engine: 'sqlite', initialized: getSetting('initialized') === 'true', databaseId: getSetting('databaseId'),
      databasePath, backupDir, lastBackup: getSetting('lastBackup') || null, backupError,
      migrationBackup: getSetting('migrationBackup') || null,
      financeResetAt: getSetting('financeResetAt') || null,
      counts: Object.fromEntries(collections.map(name => [name, stmts[name].count.get().count])),
    };
  }

  function resetFinance() {
    if (getSetting('initialized') === 'true') {
      backup('before-change');
    }
    const resetAt = new Date().toISOString();
    transaction(() => {
      stmts.finances.clear.run();
      stmts.financeAccounts.clear.run();
      stmts.financeBills.clear.run();
      setSetting('financeResetAt', resetAt);
      const tg = getTelegramConfig();
      if (tg) {
        setSetting('telegramFinanceSync', JSON.stringify({ ...tg, totalImported: 0 }));
      }
    });
    return { ok: true, financeResetAt: resetAt };
  }

  function getSyncedGoogleCalendar() {
    // 1. Check SQLite user-persisted Google Calendar connection first
    try {
      const savedJson = getSetting('googleCalendarSync');
      if (savedJson) {
        const saved = JSON.parse(savedJson);
        if (saved && saved.disconnected) {
          return { events: [], syncedAt: null, account: null, url: '', mode: 'disconnected' };
        }
        if (saved && Array.isArray(saved.events)) {
          return {
            events: saved.events,
            syncedAt: saved.syncedAt || null,
            account: saved.account || null,
            url: saved.url || '',
            mode: saved.mode || (saved.url ? 'url' : 'import'),
          };
        }
      }
    } catch { /* fallback to static file */ }

    // 2. Fallback to static google-calendar-sync.json only if user hasn't saved or disconnected
    const candidates = [
      path.join(STORAGE_DIR, 'google-calendar-sync.json'),
      path.join(dataDir, 'google-calendar-sync.json'),
    ];
    for (const syncPath of candidates) {
      try {
        if (!fs.existsSync(syncPath)) continue;
        const parsed = JSON.parse(fs.readFileSync(syncPath, 'utf8'));
        return {
          events: Array.isArray(parsed.events) ? parsed.events : [],
          syncedAt: parsed.syncedAt || null,
          account: parsed.account || null,
          url: parsed.url || '',
          mode: 'file',
        };
      } catch { /* try next candidate */ }
    }
    return { events: [], syncedAt: null, account: null, url: '', mode: 'none' };
  }

  function saveSyncedGoogleCalendar(payload) {
    if (!payload || typeof payload !== 'object') return;
    if (payload.disconnected) {
      setSetting('googleCalendarSync', JSON.stringify({ disconnected: true, updatedAt: new Date().toISOString() }));
      return;
    }
    const record = {
      events: Array.isArray(payload.events) ? payload.events : [],
      url: typeof payload.url === 'string' ? payload.url : '',
      account: typeof payload.account === 'string' ? payload.account : null,
      mode: typeof payload.mode === 'string' ? payload.mode : 'url',
      syncedAt: payload.syncedAt || new Date().toISOString(),
    };
    setSetting('googleCalendarSync', JSON.stringify(record));
  }

  function getTelegramConfig() {
    try {
      const raw = getSetting('telegramFinanceSync');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  }

  function saveTelegramConfig(cfg) {
    if (!cfg) {
      db.prepare('DELETE FROM settings WHERE key = ?').run('telegramFinanceSync');
      return;
    }
    setSetting('telegramFinanceSync', JSON.stringify(cfg));
  }

  function listBackups() {
    try {
      if (!fs.existsSync(backupDir)) return [];
      return fs.readdirSync(backupDir)
        .filter((name) => /^[a-zA-Z0-9._-]+\.db$/.test(name))
        .map((name) => {
          const stat = fs.statSync(path.join(backupDir, name));
          return { name, sizeBytes: stat.size, modifiedAt: stat.mtime.toISOString() };
        })
        .sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt))
        .slice(0, 60);
    } catch {
      return [];
    }
  }

  function restoreFromBackup(filename) {
    if (typeof filename !== 'string' || !/^[a-zA-Z0-9._-]+\.db$/.test(filename)) {
      throw new Error('Invalid backup filename.');
    }
    const targetPath = path.resolve(backupDir, filename);
    if (path.dirname(targetPath) !== backupDir || !fs.existsSync(targetPath)) {
      throw new Error('Backup file not found.');
    }
    const source = new DatabaseSync(targetPath, { readOnly: true });
    let data;
    try {
      if (source.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok') {
        throw new Error('The selected backup failed its integrity check.');
      }
      const existingTables = new Set(
        source.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((r) => r.name)
      );
      data = Object.fromEntries(
        collections.map((name) => [
          name,
          existingTables.has(name)
            ? source.prepare(`SELECT data FROM "${name}"`).all().map((row) => JSON.parse(row.data))
            : [],
        ])
      );
    } finally {
      source.close();
    }
    if (!getSetting('initialized')) initialize(data);
    else mutate({ operation: 'replaceAll', data });
    return { restored: true, filename };
  }

  return { read, readMany, snapshot, initialize, mutate, backup, dailyBackup, listBackups, restoreFromBackup, status, resetFinance, getSyncedGoogleCalendar, saveSyncedGoogleCalendar, getTelegramConfig, saveTelegramConfig, close: () => db.close() };
}
