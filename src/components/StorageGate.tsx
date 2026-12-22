import { useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { Database, X, RotateCcw, AlertTriangle } from 'lucide-react';
import { dbService } from '../services/database';
import type { StorageStatus, BackupFileEntry } from '../services/sqliteDatabase';
import { KivoLogo } from './RoadLogo';

export function StorageButton() {
  return (
    <button
      type="button"
      title="Local database & backups"
      aria-label="Local database and backups"
      className="p-2 min-h-[38px] min-w-[38px] lg:min-w-0 flex items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 cursor-pointer"
      onClick={() => window.dispatchEvent(new Event('clarity-storage-open'))}
    >
      <Database size={16} />
    </button>
  );
}

export function StorageGate({ children }: PropsWithChildren) {
  const [ready, setReady] = useState(false);
  const [startupError, setStartupError] = useState('');
  const [failure, setFailure] = useState<{ message: string; retrySave: boolean } | null>(null);
  const [status, setStatus] = useState<StorageStatus | null>(null);
  const [backups, setBackups] = useState<BackupFileEntry[]>([]);
  const [selectedBackup, setSelectedBackup] = useState('');
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const errorDialog = useRef<HTMLDialogElement>(null);

  const connect = async (allowEmpty = false) => {
    setStartupError('');
    try {
      await dbService.initialize(allowEmpty);
      await dbService.preloadCoreCollections();
      setStatus(dbService.getLastStatus() || (await dbService.storageStatus()));
      setReady(true);
    } catch (error) {
      setStartupError(error instanceof Error ? error.message : String(error));
    }
  };

  const refreshBackupsList = async () => {
    try {
      const list = await dbService.listBackups();
      setBackups(list);
      if (list.length > 0 && !selectedBackup) setSelectedBackup(list[0].name);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    void connect();
  }, []);

  useEffect(() => {
    if (ready || !startupError || startupError.startsWith('No existing data')) return;
    const timer = window.setInterval(() => {
      void dbService
        .storageStatus()
        .then(() => connect())
        .catch(() => {
          /* Server still starting; keep polling quietly */
        });
    }, 1500);
    return () => window.clearInterval(timer);
  }, [ready, startupError]);

  useEffect(() => {
    const failed = (event: Event) => setFailure((event as CustomEvent).detail);
    const recovered = () => setFailure(null);
    const show = () => {
      setOpen(true);
      setMessage('');
      setConfirmRestore(false);
      void dbService
        .storageStatus()
        .then(setStatus)
        .catch((error) => setMessage(String(error)));
      void refreshBackupsList();
    };
    window.addEventListener('clarity-storage-error', failed);
    window.addEventListener('clarity-storage-recovered', recovered);
    window.addEventListener('clarity-storage-open', show);
    return () => {
      window.removeEventListener('clarity-storage-error', failed);
      window.removeEventListener('clarity-storage-recovered', recovered);
      window.removeEventListener('clarity-storage-open', show);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);

  useEffect(() => {
    if (failure) errorDialog.current?.showModal();
    else errorDialog.current?.close();
  }, [failure]);

  if (!ready) {
    return (
      <main
        className="min-h-screen w-full flex items-center justify-center p-6 relative overflow-hidden bg-[#eef2f9] dark:bg-[#050811] text-slate-900 dark:text-slate-100 select-none"
        aria-busy={!startupError}
        aria-live="polite"
      >
        {/* Soft 2026 ambient aurora glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-[460px] h-[460px] rounded-full blur-3xl opacity-35 dark:opacity-25"
          style={{
            background:
              'radial-gradient(circle, rgb(var(--color-primary-500-rgb, 139 92 246) / 0.65), transparent 68%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-24 w-[420px] h-[420px] rounded-full blur-3xl opacity-30 dark:opacity-20"
          style={{
            background: 'radial-gradient(circle, rgba(56, 189, 248, 0.55), transparent 68%)',
          }}
        />

        {!startupError ? (
          <div className="relative z-10 flex flex-col items-center text-center gap-6 animate-in fade-in duration-200">
            {/* Animated Kivo emblem with orbital ring */}
            <div className="relative flex items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute -inset-3 rounded-[26px] opacity-60 blur-xl animate-pulse"
                style={{
                  background:
                    'radial-gradient(circle, rgb(var(--color-primary-500-rgb, 139 92 246) / 0.55), transparent 70%)',
                }}
              />
              <div
                aria-hidden="true"
                className="absolute -inset-1.5 rounded-[22px] border border-slate-900/10 dark:border-white/15 border-t-violet-500 dark:border-t-violet-400 animate-spin"
                style={{ animationDuration: '2.2s' }}
              />
              <KivoLogo size={64} className="relative drop-shadow-xl" />
            </div>

            <div className="space-y-1.5">
              <h1 className="text-2xl font-black tracking-tight text-slate-950 dark:text-white">
                Kivo
              </h1>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tracking-wide">
                Preparing your workspace…
              </p>
            </div>

            {/* Sleek indeterminate glass progress bar */}
            <div className="w-44 h-1 rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
              <div className="kivo-loader-bar h-full w-2/5 rounded-full bg-gradient-to-r from-transparent via-violet-500 dark:via-violet-400 to-transparent" />
            </div>
          </div>
        ) : (
          <div className="relative z-10 w-full max-w-md glass-panel rounded-3xl p-6 sm:p-7 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-400/30 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-base font-extrabold text-slate-950 dark:text-white">
                  Connecting to Kivo
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Local storage needs attention
                </p>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {startupError}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Your existing data is safe. Make sure Kivo is started with its launcher, then retry.
            </p>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                className="px-4 py-2 rounded-xl text-xs font-bold glass-btn-primary cursor-pointer"
                onClick={() => void connect()}
              >
                Retry connection
              </button>
              {startupError.startsWith('No existing data') && (
                <button
                  type="button"
                  className="px-4 py-2 rounded-xl text-xs font-bold glass-subcard text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-white/10 cursor-pointer"
                  onClick={() => void connect(true)}
                >
                  Start empty
                </button>
              )}
            </div>
          </div>
        )}
      </main>
    );
  }

  return (
    <>
      {children}
      <dialog
        ref={dialog}
        onCancel={() => setOpen(false)}
        onClose={() => setOpen(false)}
        className="w-[min(560px,calc(100%-32px))] rounded-2xl p-6 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 backdrop:bg-black/40"
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-bold">Local database &amp; backups</h2>
          <button aria-label="Close storage settings" onClick={() => setOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4 text-sm">
          <p>Your data is stored locally in SQLite on this computer, with automatic OneDrive backups.</p>
          <div>
            <strong>Database</strong>
            <p className="break-all mt-1 text-slate-500 text-xs font-mono">{status?.databasePath}</p>
          </div>
          <div>
            <strong>Backup folder</strong>
            <p className="break-all mt-1 text-slate-500 text-xs font-mono">{status?.backupDir}</p>
          </div>
          <div>
            <strong>Last backup</strong>
            <p className="mt-1">{status?.lastBackup ? new Date(status.lastBackup).toLocaleString() : 'No completed backup yet'}</p>
          </div>
          <p className="text-xs text-slate-500">
            Keeps the latest 30 daily copies and latest 10 pre-change snapshots automatically.
          </p>

          {status?.backupError && (
            <p role="alert" className="text-red-600">
              {status.backupError}
            </p>
          )}
          {message && (
            <p role="status" className="break-all text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              {message}
            </p>
          )}

          <div className="flex items-center gap-2">
            <button
              disabled={busy}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 cursor-pointer"
              onClick={async () => {
                setBusy(true);
                setMessage('');
                try {
                  const result = await dbService.backupNow();
                  setStatus(await dbService.storageStatus());
                  await refreshBackupsList();
                  setMessage(`Backup saved: ${result.path}`);
                } catch (error) {
                  setMessage(`Backup failed: ${String(error)}`);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? 'Working…' : 'Back up now'}
            </button>
          </div>

          {/* 1-Click Restore from SQLite Backup */}
          {backups.length > 0 && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <strong className="block text-xs uppercase tracking-wider text-slate-500">
                Restore from SQLite Snapshot ({backups.length} available)
              </strong>
              <select
                value={selectedBackup}
                onChange={(e) => {
                  setSelectedBackup(e.target.value);
                  setConfirmRestore(false);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
              >
                {backups.map((b) => (
                  <option key={b.name} value={b.name}>
                    {b.name} ({(b.sizeBytes / (1024 * 1024)).toFixed(2)} MB · {new Date(b.modifiedAt).toLocaleDateString()})
                  </option>
                ))}
              </select>

              {confirmRestore ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy || !selectedBackup}
                    onClick={async () => {
                      setBusy(true);
                      setMessage('');
                      try {
                        await dbService.restoreBackup(selectedBackup);
                        window.location.reload();
                      } catch (error) {
                        setMessage(`Restore failed: ${String(error)}`);
                        setBusy(false);
                        setConfirmRestore(false);
                      }
                    }}
                    className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                  >
                    Confirm Restore &amp; Reload
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmRestore(false)}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={busy || !selectedBackup}
                  onClick={() => setConfirmRestore(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RotateCcw size={13} />
                  <span>Restore Selected Backup</span>
                </button>
              )}
              <p className="text-[11px] text-slate-400">
                A safety snapshot of your current database is saved automatically before restoring.
              </p>
            </div>
          )}
        </div>
      </dialog>

      <dialog
        ref={errorDialog}
        onCancel={(event) => event.preventDefault()}
        className="max-w-lg rounded-2xl p-6 bg-white text-slate-900 backdrop:bg-black/50"
      >
        <h2 className="text-xl font-bold mb-3">
          {failure?.retrySave ? 'Your latest change has not been saved' : 'Cannot read the local database'}
        </h2>
        <p className="mb-3">{failure?.message}</p>
        <p className="mb-4">
          {failure?.retrySave
            ? 'Keep this window open. Restart the local Kivo server, then retry to save the pending change.'
            : 'Restart the local Kivo server, then reload the app.'}
        </p>
        <button
          className="px-4 py-2 rounded-lg bg-blue-600 text-white"
          onClick={() =>
            failure?.retrySave
              ? window.dispatchEvent(new Event('clarity-storage-retry'))
              : window.location.reload()
          }
        >
          {failure?.retrySave ? 'Retry save' : 'Reload Kivo'}
        </button>
      </dialog>
    </>
  );
}
