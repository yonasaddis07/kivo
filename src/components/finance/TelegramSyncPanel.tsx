import React, { useEffect, useState } from 'react';
import { Send, RefreshCw, Unlink, Check, X, ExternalLink } from 'lucide-react';

interface TelegramConfigState {
  connected: boolean;
  botUsername: string;
  botFirstName: string;
  allowedChatId: string | null;
  lastSyncAt: string | null;
  totalImported: number;
}

interface TelegramSyncPanelProps {
  onSyncedTransactions?: (importedCount: number) => void;
  onClose?: () => void;
}

export const TelegramSyncPanel: React.FC<TelegramSyncPanelProps> = ({
  onSyncedTransactions,
  onClose,
}) => {
  const [config, setConfig] = useState<TelegramConfigState | null>(null);
  const [tokenInput, setTokenInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadConfig = async () => {
    try {
      const res = await fetch('/api/telegram/config', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setConfig(data);
      }
    } catch {
      /* offline */
    }
  };

  useEffect(() => {
    void loadConfig();
  }, []);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = tokenInput.trim();
    if (!trimmed) return;
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/telegram/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ botToken: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not connect Telegram bot.');
      setConfig({
        connected: true,
        botUsername: data.botUsername || '',
        botFirstName: data.botFirstName || '',
        allowedChatId: data.allowedChatId || null,
        lastSyncAt: data.lastSyncAt || null,
        totalImported: data.totalImported || 0,
      });
      setTokenInput('');
      setStatusMsg(
        data.importedCount > 0
          ? `Connected @${data.botUsername} and imported ${data.importedCount} item(s)!`
          : `Connected @${data.botUsername}! Text it "Taxi 120" anytime while you're out.`
      );
      if (data.importedCount > 0) onSyncedTransactions?.(data.importedCount);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to connect.');
    } finally {
      setBusy(false);
    }
  };

  const handleSyncNow = async () => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/telegram/sync', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Sync failed.');
      await loadConfig();
      onSyncedTransactions?.(data.importedCount || 0);
      if (data.importedCount > 0) {
        setStatusMsg(`Imported ${data.importedCount} new transaction${data.importedCount === 1 ? '' : 's'} from Telegram!`);
      } else {
        setStatusMsg('Synced — Finance list is up to date.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnect = async () => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await fetch('/api/telegram/config', { method: 'DELETE' });
      setConfig({
        connected: false,
        botUsername: '',
        botFirstName: '',
        allowedChatId: null,
        lastSyncAt: null,
        totalImported: 0,
      });
      setStatusMsg('Telegram sync disconnected.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-4 rounded-2xl glass-subcard space-y-3 animate-in fade-in duration-150">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-600 dark:text-sky-300 flex items-center justify-center shrink-0">
            <Send className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <span>Telegram Quick-Log</span>
              {config?.connected && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                  <Check className="w-2.5 h-2.5" />
                  @{config.botUsername}
                </span>
              )}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Text your bot while you’re out — Kivo auto-imports every expense when your laptop is on.
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Telegram sync panel"
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {config?.connected ? (
        <div className="space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-white/60 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10">
            <div className="space-y-0.5">
              <div className="font-semibold text-slate-800 dark:text-slate-100">
                Bot:{' '}
                <a
                  href={`https://t.me/${config.botUsername}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center gap-0.5 font-mono"
                >
                  @{config.botUsername}
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {config.totalImported} synced total
                {config.lastSyncAt
                  ? ` · Last checked ${new Date(config.lastSyncAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}`
                  : ''}
                {config.allowedChatId ? ' · Private chat locked' : ' · Send your first message to lock to your chat'}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSyncNow()}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold glass-btn-primary disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
                <span>Sync Now</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDisconnect()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
              >
                <Unlink className="w-3.5 h-3.5" />
                <span>Disconnect</span>
              </button>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-700 dark:text-slate-300">Examples to text:</span>
            <code className="px-1.5 py-0.5 rounded bg-slate-900/5 dark:bg-white/10 font-mono">Taxi 120</code>
            <code className="px-1.5 py-0.5 rounded bg-slate-900/5 dark:bg-white/10 font-mono">Coffee 85</code>
            <code className="px-1.5 py-0.5 rounded bg-slate-900/5 dark:bg-white/10 font-mono">Groceries 1200</code>
            <code className="px-1.5 py-0.5 rounded bg-slate-900/5 dark:bg-white/10 font-mono">+5000 Salary</code>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5 text-xs">
          <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
            <li>
              Open{' '}
              <a
                href="https://t.me/BotFather"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-sky-600 dark:text-sky-400 hover:underline"
              >
                @BotFather
              </a>{' '}
              in Telegram, send <code className="font-mono">/newbot</code>, and copy the Bot Token.
            </li>
            <li>Paste the token below and click Connect. Then text your bot anytime while you’re out!</li>
          </ol>

          <form onSubmit={handleConnect} className="flex flex-wrap items-center gap-2">
            <input
              type="password"
              required
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Paste Bot Token (e.g. 123456789:ABCdef...)"
              className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
            />
            <button
              type="submit"
              disabled={busy || !tokenInput.trim()}
              className="px-3.5 py-2 rounded-xl text-xs font-bold glass-btn-primary disabled:opacity-40 cursor-pointer"
            >
              {busy ? 'Connecting…' : 'Connect & Sync'}
            </button>
          </form>
        </div>
      )}

      {statusMsg && (
        <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
          {statusMsg}
        </p>
      )}
      {errorMsg && (
        <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">{errorMsg}</p>
      )}
    </div>
  );
};
