import http from 'http';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createStorage } from './server/storage.js';
import { createStorageApi } from './server/storage-api.js';
import { syncTelegramExpenses } from './server/telegram-sync.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const configuredPort = Number.parseInt(process.env.PORT || '5173', 10);
const PORT = Number.isInteger(configuredPort) && configuredPort > 0 && configuredPort <= 65535
  ? configuredPort
  : 5173;
const DIST_DIR = path.join(__dirname, 'dist');
const storage = createStorage();
const handleStorageRequest = createStorageApi(storage);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

async function getFile(filePath) {
  try {
    const stats = await fs.stat(filePath);
    if (!stats.isDirectory()) {
      return await fs.readFile(filePath);
    }
  } catch {
    return null;
  }
  return null;
}

const requestHandler = async (req, res) => {
  if (await handleStorageRequest(req, res)) return;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    res.end();
    return;
  }

  let reqPath;
  try {
    const rawPath = (req.url || '/').split('?')[0];
    const decodedPath = decodeURIComponent(rawPath);
    if (decodedPath.split(/[\\/]/).includes('..')) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('403 Forbidden');
      return;
    }
    reqPath = new URL(decodedPath, 'http://127.0.0.1').pathname;
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('400 Bad Request');
    return;
  }
  if (reqPath === '/') reqPath = '/index.html';

  let filePath = path.resolve(DIST_DIR, `.${reqPath}`);
  if (filePath !== DIST_DIR && !filePath.startsWith(`${DIST_DIR}${path.sep}`)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('403 Forbidden');
    return;
  }

  let content = await getFile(filePath);

  // If file doesn't exist (SPA routing), fallback to index.html
  if (!content && !path.extname(reqPath) && !reqPath.startsWith('/assets/')) {
    filePath = path.join(DIST_DIR, 'index.html');
    content = await getFile(filePath);
  }

  if (!content) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('404 Not Found');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  const headers = {
    'Content-Type': contentType,
    'Connection': 'keep-alive',
    'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self' https://api.telegram.org https://open.er-api.com https://cdn.jsdelivr.net; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Permissions-Policy': 'camera=(), microphone=(self), geolocation=()',
  };

  if (reqPath.startsWith('/assets/')) {
    headers['Cache-Control'] = 'public, max-age=31536000, immutable';
  } else {
    headers['Cache-Control'] = 'no-cache, no-store, must-revalidate';
    headers['Pragma'] = 'no-cache';
    headers['Expires'] = '0';
  }

  res.writeHead(200, headers);
  res.end(req.method === 'HEAD' ? undefined : content);
};

const server = http.createServer(requestHandler);

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log(`Lomi is already running on http://127.0.0.1:${PORT} (stop the existing node process first if you updated server code).`);
    process.exit(0);
  } else {
    console.error('Server error:', err);
    process.exit(1);
  }
});

server.listen(PORT, '127.0.0.1', () => {
  const ipv6Server = http.createServer(requestHandler);
  ipv6Server.on('error', () => { /* Ignore if IPv6 loopback is unavailable */ });
  ipv6Server.listen({ port: PORT, host: '::1', ipv6Only: true });

  storage.dailyBackup();
  const timer = setInterval(() => storage.dailyBackup(), 60 * 60 * 1000);
  timer.unref();

  // Auto-sync Telegram expenses on startup & every 60 seconds when configured
  const pollTelegram = () => {
    void syncTelegramExpenses(storage).catch(() => { /* offline or not configured */ });
  };
  pollTelegram();
  const tgTimer = setInterval(pollTelegram, 60 * 1000);
  tgTimer.unref();

  console.log(`Kivo running at http://localhost:${PORT} and http://127.0.0.1:${PORT}`);
});
