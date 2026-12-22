import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { verifyTelegramBotToken, syncTelegramExpenses } from './telegram-sync.js';

export function createStorageApi(storage) {
  const token = randomUUID();
  let fxCache = null; // { usdToEtb, eurToEtb, updatedAt, cachedAtMs }

  async function fetchLiveFxRates(forceRefresh = false) {
    if (!forceRefresh && fxCache && Date.now() - fxCache.cachedAtMs < 15 * 60 * 1000) {
      return fxCache;
    }
    // Primary: ExchangeRate-API Open Access (no key required)
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/USD', {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const data = await res.json();
        const etb = Number(data?.rates?.ETB);
        const eur = Number(data?.rates?.EUR);
        if (Number.isFinite(etb) && etb > 1 && Number.isFinite(eur) && eur > 0) {
          fxCache = {
            usdToEtb: Math.round(etb * 100) / 100,
            eurToEtb: Math.round((etb / eur) * 100) / 100,
            updatedAt: new Date().toISOString(),
            cachedAtMs: Date.now(),
          };
          return fxCache;
        }
      }
    } catch {
      /* try secondary source */
    }

    // Fallback: jsDelivr daily currency API
    const res2 = await fetch(
      'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json',
      {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
      }
    );
    if (!res2.ok) {
      throw new Error(`Exchange rate service returned HTTP ${res2.status}.`);
    }
    const data2 = await res2.json();
    const etb2 = Number(data2?.usd?.etb);
    const eur2 = Number(data2?.usd?.eur);
    if (!Number.isFinite(etb2) || etb2 <= 1 || !Number.isFinite(eur2) || eur2 <= 0) {
      throw new Error('Invalid exchange rate response.');
    }
    fxCache = {
      usdToEtb: Math.round(etb2 * 100) / 100,
      eurToEtb: Math.round((etb2 / eur2) * 100) / 100,
      updatedAt: new Date().toISOString(),
      cachedAtMs: Date.now(),
    };
    return fxCache;
  }

  return async function handleStorageRequest(req, res) {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    if (!url.pathname.startsWith('/api/')) return false;
    const json = (code, body) => {
      res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      res.end(JSON.stringify(body));
    };
    const host = req.headers.host || '';
    const validHost = /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i.test(host);
    const origin = req.headers.origin;
    if (!validHost || (origin && origin !== `http://${host}`) || req.headers['sec-fetch-site'] === 'cross-site') {
      json(403, { error: 'Only the local Clarity app can access storage.' });
      return true;
    }
    try {
      if (req.method === 'GET' && url.pathname === '/api/storage/status') {
        json(200, { ...storage.status(), token });
      } else if (req.method === 'GET' && url.pathname === '/api/fx/rates') {
        const force = url.searchParams.get('refresh') === '1';
        const rates = await fetchLiveFxRates(force);
        json(200, {
          ok: true,
          usdToEtb: rates.usdToEtb,
          eurToEtb: rates.eurToEtb,
          updatedAt: rates.updatedAt,
        });
      } else if (req.method === 'GET' && url.pathname === '/api/calendar/synced') {
        json(200, typeof storage.getSyncedGoogleCalendar === 'function'
          ? storage.getSyncedGoogleCalendar()
          : { events: [], syncedAt: null, account: null });
      } else if (req.method === 'POST' && url.pathname === '/api/calendar/synced') {
        if (!req.headers['content-type']?.startsWith('application/json')) {
          json(400, { error: 'Expected application/json.' });
          return true;
        }
        let size = 0;
        const chunks = [];
        for await (const chunk of req) {
          size += chunk.length;
          if (size > 16 * 1024 * 1024) {
            json(413, { error: 'Calendar payload exceeds 16 MB.' });
            return true;
          }
          chunks.push(chunk);
        }
        const payload = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
        if (typeof storage.saveSyncedGoogleCalendar === 'function') {
          storage.saveSyncedGoogleCalendar(payload);
        }
        json(200, { ok: true });
      } else if (req.method === 'GET' && url.pathname === '/api/calendar/ical') {
        const feedUrl = url.searchParams.get('url') || '';
        let parsed;
        try {
          parsed = new URL(feedUrl);
        } catch {
          json(400, { error: 'Please enter a valid https:// Google Calendar iCal (.ics) URL.' });
          return true;
        }
        const hostName = parsed.hostname.toLowerCase();
        const isPrivate =
          hostName === 'localhost' ||
          hostName === '127.0.0.1' ||
          hostName === '::1' ||
          hostName.startsWith('10.') ||
          hostName.startsWith('192.168.') ||
          /^172\.(1[6-9]|2\d|3[01])\./.test(hostName);
        if (parsed.protocol !== 'https:' || isPrivate) {
          json(400, { error: 'Only public https:// calendar feed URLs are allowed.' });
          return true;
        }
        const upstream = await fetch(parsed.toString(), {
          headers: { Accept: 'text/calendar, text/plain;q=0.9' },
          signal: AbortSignal.timeout(15000),
        });
        if (!upstream.ok) {
          json(502, { error: `Google Calendar returned HTTP ${upstream.status}. Check that your Secret iCal URL is valid.` });
          return true;
        }
        const icsText = await upstream.text();
        if (icsText.length > 10 * 1024 * 1024) {
          json(413, { error: 'Calendar feed is too large (>10 MB).' });
          return true;
        }
        if (!icsText.includes('BEGIN:VCALENDAR')) {
          json(400, { error: 'The URL did not return a valid iCal (.ics) calendar feed.' });
          return true;
        }
        json(200, { ok: true, ics: icsText });
      } else if (url.pathname.startsWith('/api/books/') && url.pathname.endsWith('/pdf')) {
        const rawId = url.pathname.slice('/api/books/'.length, -'/pdf'.length);
        const safeId = /^[a-zA-Z0-9_-]{1,120}$/.test(rawId) ? rawId : null;
        if (!safeId) {
          json(400, { error: 'Invalid book ID.' });
          return true;
        }
        const statusInfo = typeof storage.status === 'function' ? storage.status() : {};
        const baseDir = statusInfo.dbPath ? path.dirname(statusInfo.dbPath) : process.cwd();
        const pdfDir = path.join(baseDir, 'book-pdfs');
        const pdfPath = path.join(pdfDir, `${safeId}.pdf`);

        if (req.method === 'GET' || req.method === 'HEAD') {
          if (!fs.existsSync(pdfPath)) {
            json(404, { error: 'PDF not found for this book.' });
            return true;
          }
          const stat = fs.statSync(pdfPath);
          res.writeHead(200, {
            'Content-Type': 'application/pdf',
            'Content-Length': String(stat.size),
            'Content-Disposition': `inline; filename="${safeId}.pdf"`,
            'Cache-Control': 'no-store',
            'X-Content-Type-Options': 'nosniff',
            'X-Frame-Options': 'SAMEORIGIN',
            'Content-Security-Policy': "frame-ancestors 'self'",
          });
          if (req.method === 'HEAD') {
            res.end();
          } else {
            fs.createReadStream(pdfPath).pipe(res);
          }
          return true;
        }

        if (req.method === 'POST') {
          let size = 0;
          const chunks = [];
          for await (const chunk of req) {
            size += chunk.length;
            if (size > 150 * 1024 * 1024) {
              json(413, { error: 'PDF exceeds the 150 MB limit.' });
              return true;
            }
            chunks.push(chunk);
          }
          const buf = Buffer.concat(chunks);
          if (buf.length < 5 || buf.subarray(0, 5).toString('ascii') !== '%PDF-') {
            json(400, { error: 'Please upload a valid PDF file.' });
            return true;
          }
          fs.mkdirSync(pdfDir, { recursive: true });
          fs.writeFileSync(pdfPath, buf);
          json(200, { ok: true, size: buf.length, url: `/api/books/${safeId}/pdf` });
          return true;
        }

        if (req.method === 'DELETE') {
          if (fs.existsSync(pdfPath)) {
            fs.unlinkSync(pdfPath);
          }
          json(200, { ok: true });
          return true;
        }

        json(405, { error: 'Method not allowed.' });
        return true;
      } else if (url.pathname === '/api/telegram/config') {
        if (req.method === 'GET') {
          const cfg = typeof storage.getTelegramConfig === 'function' ? storage.getTelegramConfig() : null;
          json(200, {
            connected: Boolean(cfg?.botToken),
            botUsername: cfg?.botUsername || '',
            botFirstName: cfg?.botFirstName || '',
            allowedChatId: cfg?.allowedChatId || null,
            lastSyncAt: cfg?.lastSyncAt || null,
            totalImported: cfg?.totalImported || 0,
            enabled: cfg?.enabled !== false,
          });
          return true;
        }
        if (req.method === 'POST') {
          let size = 0;
          const chunks = [];
          for await (const chunk of req) {
            size += chunk.length;
            if (size > 64 * 1024) { json(413, { error: 'Payload too large.' }); return true; }
            chunks.push(chunk);
          }
          const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
          const botToken = String(body.botToken || '').trim();
          const info = await verifyTelegramBotToken(botToken);
          const prev = typeof storage.getTelegramConfig === 'function' ? storage.getTelegramConfig() : null;
          const sameBot = prev?.botToken === botToken;
          storage.saveTelegramConfig({
            botToken,
            botUsername: info.botUsername,
            botFirstName: info.botFirstName,
            allowedChatId: sameBot ? prev?.allowedChatId || null : null,
            lastUpdateId: sameBot ? prev?.lastUpdateId || 0 : 0,
            totalImported: sameBot ? prev?.totalImported || 0 : 0,
            lastSyncAt: new Date().toISOString(),
            enabled: true,
          });
          const syncRes = await syncTelegramExpenses(storage);
          json(200, {
            ok: true,
            connected: true,
            botUsername: info.botUsername,
            botFirstName: info.botFirstName,
            allowedChatId: syncRes.allowedChatId || null,
            lastSyncAt: syncRes.lastSyncAt,
            totalImported: syncRes.totalImported || 0,
            importedCount: syncRes.importedCount || 0,
          });
          return true;
        }
        if (req.method === 'DELETE') {
          if (typeof storage.saveTelegramConfig === 'function') {
            storage.saveTelegramConfig(null);
          }
          json(200, { ok: true, connected: false });
          return true;
        }
        json(405, { error: 'Method not allowed.' });
        return true;
      } else if (req.method === 'POST' && url.pathname === '/api/telegram/sync') {
        const result = await syncTelegramExpenses(storage);
        json(200, result);
        return true;
      } else if (req.method === 'POST' && url.pathname === '/api/finance/reset') {
        const result = typeof storage.resetFinance === 'function'
          ? storage.resetFinance()
          : { ok: true, financeResetAt: new Date().toISOString() };
        json(200, result);
        return true;
      } else if (req.method === 'GET' && url.pathname === '/api/storage/backups') {
        json(200, { backups: typeof storage.listBackups === 'function' ? storage.listBackups() : [] });
      } else if (req.method === 'GET' && url.pathname === '/api/storage/data') {
        if (url.searchParams.has('collection')) {
          json(200, storage.read(url.searchParams.get('collection')));
        } else if (url.searchParams.has('collections') && typeof storage.readMany === 'function') {
          const names = url.searchParams.get('collections').split(',').map(s => s.trim()).filter(Boolean);
          json(200, storage.readMany(names));
        } else {
          json(200, storage.snapshot());
        }
      } else if (req.method === 'POST' && ['/api/storage/initialize', '/api/storage/write', '/api/storage/backup', '/api/storage/restore'].includes(url.pathname)) {
        if (req.headers['x-clarity-token'] !== token || !req.headers['content-type']?.startsWith('application/json')) {
          json(403, { error: 'Reload Clarity to reconnect to local storage.' });
          return true;
        }
        let size = 0;
        const chunks = [];
        for await (const chunk of req) {
          size += chunk.length;
          if (size > 256 * 1024 * 1024) { json(413, { error: 'This request exceeds the 256 MB limit. Export a backup and reduce the batch size.' }); return true; }
          chunks.push(chunk);
        }
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
        if (url.pathname.endsWith('/initialize')) json(200, storage.initialize(body));
        else if (url.pathname.endsWith('/backup')) json(200, { path: storage.backup('manual') });
        else if (url.pathname.endsWith('/restore')) json(200, storage.restoreFromBackup(body.filename));
        else { storage.mutate(body); json(200, { saved: true }); }
      } else {
        json(404, { error: 'Storage endpoint not found.' });
      }
    } catch (error) {
      console.error('Storage request failed:', error);
      json(400, { error: error.message || 'The storage operation failed.' });
    }
    return true;
  };
}
