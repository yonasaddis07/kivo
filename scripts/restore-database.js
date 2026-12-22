import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { createStorage, collections } from '../server/storage.js';

const filename = process.argv[2];
if (!filename) {
  console.error('Usage: npm run restore:database -- "C:\\path\\to\\backup.db"');
  process.exit(1);
}
const source = new DatabaseSync(path.resolve(filename), { readOnly: true });
let data;
try {
  if (source.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok') throw new Error('The backup failed its integrity check.');
  data = Object.fromEntries(collections.map(name => [name, source.prepare(`SELECT data FROM "${name}"`).all().map(row => JSON.parse(row.data))]));
} finally { source.close(); }
const storage = createStorage();
try {
  if (!storage.status().initialized) storage.initialize(data);
  else storage.mutate({ operation: 'replaceAll', data });
  console.log('Restored all collections. A recovery backup was saved before replacing existing data. Reopen Lomi to load the restored records.');
} finally { storage.close(); }
