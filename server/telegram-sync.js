import { randomUUID } from 'node:crypto';

const BOT_TOKEN_RE = /^\d{6,15}:[A-Za-z0-9_-]{20,}$/;

const CATEGORY_KEYWORDS = [
  { category: 'food', words: ['coffee', 'buna', 'tea', 'shai', 'lunch', 'dinner', 'breakfast', 'food', 'eat', 'meal', 'burger', 'pizza', 'cafe', 'restaurant', 'snack', 'water', 'juice', 'macchiato', 'shiro', 'tibs', 'beyaynet'] },
  { category: 'groceries', words: ['grocery', 'groceries', 'market', 'supermarket', 'fruit', 'veg', 'vegetable', 'bread', 'milk', 'egg', 'eggs', 'meat', 'oil', 'sugar', 'flour'] },
  { category: 'transport', words: ['taxi', 'ride', 'feres', 'yango', 'uber', 'bus', 'bajaj', 'fuel', 'gas', 'petrol', 'parking', 'transport', 'train', 'minibus', 'lada'] },
  { category: 'bills', words: ['wifi', 'internet', 'electric', 'electricity', 'power', 'water bill', 'bill', 'airtime', 'mobile', 'data', 'package', 'ethio', 'safaricom', 'card'] },
  { category: 'housing', words: ['rent', 'house', 'home', 'apartment', 'furniture', 'repair'] },
  { category: 'health', words: ['pharmacy', 'medicine', 'doctor', 'clinic', 'hospital', 'gym', 'health', 'barber', 'haircut', 'salon'] },
  { category: 'shopping', words: ['shirt', 'shoes', 'clothes', 'shop', 'shopping', 'jacket', 'bag', 'gift', 'watch', 'perfume'] },
  { category: 'education', words: ['book', 'course', 'class', 'tuition', 'school', 'exam', 'study', 'notebook', 'pen'] },
  { category: 'family', words: ['family', 'mom', 'dad', 'mother', 'father', 'sister', 'brother', 'home support', 'send'] },
  { category: 'software', words: ['software', 'app', 'subscription', 'hosting', 'domain', 'cloud', 'ai', 'chatgpt', 'netflix', 'spotify'] },
  { category: 'equipment', words: ['laptop', 'phone', 'charger', 'cable', 'mouse', 'keyboard', 'headphone', 'earphone', 'mic', 'camera', 'ssd'] },
  { category: 'savings', words: ['save', 'saving', 'savings', 'equb', 'edir'] },
];

export function inferFinanceCategory(title, type = 'expense') {
  if (type === 'income') return 'deposit';
  const lower = title.toLowerCase();
  for (const rule of CATEGORY_KEYWORDS) {
    for (const word of rule.words) {
      if (lower.includes(word)) return rule.category;
    }
  }
  return 'other';
}

/**
 * Parse one or more lines of quick expense/income text from Telegram.
 * Supported formats:
 *   "Taxi 120" | "120 Taxi" | "Coffee 85.50" | "+5000 Salary" | "income 5000 Client" | "120"
 */
export function parseTelegramFinanceLines(rawText) {
  if (!rawText || typeof rawText !== 'string') return [];
  const results = [];
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('/'));

  for (const line of lines) {
    let working = line;
    let type = 'expense';

    if (/^\+\s*/.test(working)) {
      type = 'income';
      working = working.replace(/^\+\s*/, '').trim();
    } else if (/^(?:income|in|earned|received|salary)\b/i.test(working)) {
      const rest = working.replace(/^(?:income|in|earned|received)\b\s*/i, '').trim();
      if (rest && /\d/.test(rest)) {
        type = 'income';
        working = rest;
      } else if (/^salary\b/i.test(working)) {
        type = 'income';
      }
    }

    // Remove currency words like "etb", "birr", "br" and separators like ":" or "-"
    working = working
      .replace(/\b(?:etb|birr|br)\b/gi, '')
      .replace(/[:=—–-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    let title = '';
    let amount = 0;
    const trailing = /^(.+?)\s+(\d+(?:,\d{3})*(?:\.\d{1,2})?)$/.exec(working);
    const leading = /^(\d+(?:,\d{3})*(?:\.\d{1,2})?)\s+(.+)$/.exec(working);
    const bareNumber = /^(\d+(?:,\d{3})*(?:\.\d{1,2})?)$/.exec(working);

    if (trailing) {
      title = trailing[1].trim();
      amount = Number(trailing[2].replace(/,/g, ''));
    } else if (leading) {
      amount = Number(leading[1].replace(/,/g, ''));
      title = leading[2].trim();
    } else if (bareNumber) {
      amount = Number(bareNumber[1].replace(/,/g, ''));
      title = type === 'income' ? 'Income' : 'Quick Expense';
    }

    if (title && Number.isFinite(amount) && amount > 0) {
      results.push({
        type,
        title,
        amount: Math.round(amount * 100) / 100,
        category: inferFinanceCategory(title, type),
      });
    }
  }

  return results;
}

function localDateFromUnix(unixSeconds) {
  const dt = unixSeconds ? new Date(unixSeconds * 1000) : new Date();
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(dt);
}

async function telegramCall(botToken, method, body, fetchImpl = fetch) {
  const cleaned = String(botToken || '').trim();
  if (!BOT_TOKEN_RE.test(cleaned)) {
    throw new Error('Invalid Telegram Bot Token format. Copy the full token from @BotFather.');
  }
  const res = await fetchImpl(`https://api.telegram.org/bot${cleaned}/${method}`, {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.ok) {
    throw new Error(data?.description || `Telegram API error (HTTP ${res.status})`);
  }
  return data.result;
}

export async function verifyTelegramBotToken(botToken, fetchImpl = fetch) {
  const cleaned = String(botToken || '').trim();
  if (!BOT_TOKEN_RE.test(cleaned)) {
    throw new Error('Invalid Telegram Bot Token format. Copy the full token from @BotFather.');
  }
  const me = await telegramCall(cleaned, 'getMe', undefined, fetchImpl);
  // Ensure no leftover webhook blocks getUpdates polling (keep pending messages!)
  await telegramCall(cleaned, 'deleteWebhook', { drop_pending_updates: false }, fetchImpl).catch(() => {});
  return {
    botId: me.id,
    botUsername: me.username || '',
    botFirstName: me.first_name || 'Kivo Bot',
  };
}

let syncInFlight = null;

export async function syncTelegramExpenses(storage, fetchImpl = fetch) {
  if (syncInFlight) return syncInFlight;

  syncInFlight = (async () => {
    const cfg = typeof storage.getTelegramConfig === 'function' ? storage.getTelegramConfig() : null;
    if (!cfg || !cfg.botToken || cfg.enabled === false) {
      return { ok: true, connected: false, importedCount: 0, imported: [] };
    }

    // Ensure SQLite storage is initialized before mutating
    if (typeof storage.status === 'function' && !storage.status().initialized) {
      storage.initialize({});
    }

    const offset = Number.isInteger(cfg.lastUpdateId) && cfg.lastUpdateId > 0 ? cfg.lastUpdateId + 1 : 0;
    const updates = await telegramCall(
      cfg.botToken,
      `getUpdates?offset=${offset}&limit=100&timeout=0`,
      undefined,
      fetchImpl
    );

    let maxUpdateId = cfg.lastUpdateId || 0;
    let allowedChatId = cfg.allowedChatId || null;
    const imported = [];

    // Default account to attach imported expenses to (first bank/wallet account if available)
    const accounts = storage.read('financeAccounts') || [];
    const defaultAccountId = accounts[0]?.id;

    for (const upd of Array.isArray(updates) ? updates : []) {
      if (typeof upd.update_id === 'number' && upd.update_id > maxUpdateId) {
        maxUpdateId = upd.update_id;
      }
      const msg = upd.message || upd.edited_message || upd.channel_post;
      const rawContent = msg && (typeof msg.text === 'string' ? msg.text : typeof msg.caption === 'string' ? msg.caption : null);
      if (!msg || !msg.chat || rawContent === null) continue;

      const chatId = String(msg.chat.id);
      if (!allowedChatId) {
        allowedChatId = chatId;
      } else if (allowedChatId !== chatId) {
        // Ignore messages from any other Telegram user for privacy
        continue;
      }

      const text = rawContent.trim();
      if (text === '/start' || text === '/help') {
        await telegramCall(
          cfg.botToken,
          'sendMessage',
          {
            chat_id: chatId,
            text: '👋 Kivo Finance Sync is ready!\n\nSend any expense while you are out:\n• Taxi 120\n• Coffee 85\n• Groceries 1200\n• +5000 Salary (for income)\n\nYou can also send multiple lines in one message.',
          },
          fetchImpl
        ).catch(() => {});
        continue;
      }

      const parsedItems = parseTelegramFinanceLines(text);
      if (parsedItems.length === 0) {
        await telegramCall(
          cfg.botToken,
          'sendMessage',
          {
            chat_id: chatId,
            text: '🤔 I couldn’t find an amount in that message.\nTry: Taxi 120  or  Coffee 85  or  +5000 Salary',
          },
          fetchImpl
        ).catch(() => {});
        continue;
      }

      const dateStr = localDateFromUnix(msg.date);
      const now = Date.now();
      const batchRecords = [];
      const replyLines = [];

      for (let i = 0; i < parsedItems.length; i++) {
        const p = parsedItems[i];
        const tx = {
          id: randomUUID(),
          title: p.title,
          amount: p.amount,
          type: p.type,
          category: p.category,
          date: dateStr,
          accountId: defaultAccountId,
          projectOrNote: 'Logged via Telegram',
          isPrivate: false,
          isRecurringMonthly: false,
          createdAt: now + i,
          updatedAt: now + i,
        };
        batchRecords.push(tx);
        replyLines.push(
          `${p.type === 'income' ? '+' : '−'}${p.amount.toLocaleString()} ETB · ${p.title} (${p.category})`
        );
      }

      storage.mutate({ operation: 'upsert', collection: 'finances', records: batchRecords });
      imported.push(...batchRecords);

      await telegramCall(
        cfg.botToken,
        'sendMessage',
        {
          chat_id: chatId,
          text: `✅ Saved in Kivo (${dateStr}):\n${replyLines.join('\n')}`,
        },
        fetchImpl
      ).catch(() => {});
    }

    const nextCfg = {
      ...cfg,
      allowedChatId,
      lastUpdateId: maxUpdateId,
      lastSyncAt: new Date().toISOString(),
      totalImported: (cfg.totalImported || 0) + imported.length,
    };
    storage.saveTelegramConfig(nextCfg);

    return {
      ok: true,
      connected: true,
      importedCount: imported.length,
      imported,
      lastSyncAt: nextCfg.lastSyncAt,
      totalImported: nextCfg.totalImported,
      allowedChatId: nextCfg.allowedChatId,
    };
  })();

  try {
    return await syncInFlight;
  } finally {
    syncInFlight = null;
  }
}
