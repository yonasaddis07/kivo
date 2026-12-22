# Local SQLite storage

Requires Node.js 24 or later. No separate SQLite installation is needed.

Run `npm run build`, then open `start-myflow-silent.vbs` (or run `npm start`).
For development, `npm run dev` includes the same SQLite API. Only run one server
on port 5173. `npm run preview` previews static output and does not supply storage.

## Locations

- Active database: `%LOCALAPPDATA%\Clarity\clarity.db`.
- Backups: `%OneDrive%\Documents\Clarity Backups` when OneDrive is configured;
  otherwise `%LOCALAPPDATA%\Clarity\backups`.
- Override paths with `CLARITY_DATA_DIR` and `CLARITY_BACKUP_DIR` environment variables.
- Keep the live database outside cloud-sync folders. SQLite WAL files are part of
  an open database; do not copy just the live `.db` as a backup.

The database icon beside the theme button displays paths, backup status, and a
**Back up now** action. UI preferences such as theme remain in browser storage.

## First migration

Open the app in the same browser profile and URL you previously used
(the usual launcher uses `http://127.0.0.1:5173`). Before the app mounts, it reads
all nine IndexedDB collections, saves and verifies a dated JSON migration backup,
inserts records in one SQLite transaction, and verifies every record. The original
IndexedDB data is retained. Subsequent launches use SQLite and never re-import
stale browser data. Data in a different browser profile or origin is not automatically
combined; export it from that profile before migration if necessary.

## Backups and recovery

The server checks for a daily backup on startup, after saves, and every hour while
running. Dates use Africa/Nairobi. It keeps the latest 30 daily backups. Manual,
migration, and pre-change backups are retained separately. Backups use `VACUUM INTO`
and an integrity check before copying the completed snapshot to the backup folder.
OneDrive must be running and syncing to upload these local copies.

JSON backups still work through the app menu. Replacing data or clearing an entire
collection first creates a recovery snapshot; that operation stops if the backup
cannot be created. Daily backup failures appear in storage settings and server logs.

To restore a SQLite snapshot, close the app first, then run from this project:

```powershell
npm run restore:database -- "C:\Users\YOUR_NAME\OneDrive\Documents\Clarity Backups\clarity-daily-2026-11-02.db"
```

This validates the backup, creates a pre-restore snapshot, and restores all
collections in a transaction. Reopen the app after restoring.

## Server unavailable

The app needs its local server, but does not need internet access. On a failed
save it keeps the pending write in memory and blocks editing. Keep that window
open, restart the server, and choose **Retry save**. It does not silently save to a
second database. Closing the window before a pending write succeeds loses that edit.

## Verification

`npm run test:storage` covers migration, atomic rollback, persistence, backup
integrity, retention, failure handling, and local API protections using temporary
databases. `npm run build` checks TypeScript and the production bundle.
