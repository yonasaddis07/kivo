import { Task } from '../types/task';
import { Note } from '../types/note';
import { JournalEntry, JOURNAL_MOODS } from '../types/journal';

export interface NotificationSettings {
  telegramEnabled: boolean;
  telegramBotToken: string;
  telegramChatId: string;
  morningBriefingEnabled: boolean;
  morningBriefingTime: string; // "HH:MM" 24-hour format, e.g. "09:00"
  lastBriefingDate?: string; // "YYYY-MM-DD"
  includeSubtasksInPush: boolean;
}

const SETTINGS_KEY = 'clarity_notification_settings';

const DEFAULT_SETTINGS: NotificationSettings = {
  telegramEnabled: true,
  telegramBotToken: '8853667807:AAFd2SLnBYRmFQWP9eVgQSqnVMGeH0buWE8',
  telegramChatId: '380898682',
  morningBriefingEnabled: true,
  morningBriefingTime: '09:00',
  includeSubtasksInPush: true,
};

class NotificationService {
  private settings: NotificationSettings;

  constructor() {
    this.settings = this.loadSettings();
  }

  public loadSettings(): NotificationSettings {
    try {
      const stored = localStorage.getItem(SETTINGS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        const merged = { ...DEFAULT_SETTINGS, ...parsed };
        if (!merged.telegramChatId) merged.telegramChatId = DEFAULT_SETTINGS.telegramChatId;
        if (!merged.telegramBotToken) merged.telegramBotToken = DEFAULT_SETTINGS.telegramBotToken;
        if (merged.telegramBotToken && merged.telegramChatId) merged.telegramEnabled = true;
        return merged;
      }
    } catch {
      // ignore
    }
    return { ...DEFAULT_SETTINGS };
  }

  public saveSettings(newSettings: Partial<NotificationSettings>): NotificationSettings {
    this.settings = { ...this.settings, ...newSettings };
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      // ignore
    }
    return this.settings;
  }

  public getSettings(): NotificationSettings {
    return { ...this.settings };
  }

  public isConfigured(): boolean {
    return Boolean(this.settings.telegramBotToken?.trim() && this.settings.telegramChatId?.trim());
  }

  /**
   * Send a formatted HTML text message via Telegram Bot API
   */
  public async sendTelegramMessage(
    text: string,
    customToken?: string,
    customChatId?: string
  ): Promise<{ success: boolean; error?: string }> {
    const token = (customToken || this.settings.telegramBotToken || '').trim();
    const chatId = (customChatId || this.settings.telegramChatId || '').trim();

    if (!token) {
      return { success: false, error: 'Telegram Bot Token is missing.' };
    }
    if (!chatId) {
      return { success: false, error: 'Telegram Chat ID is missing.' };
    }

    try {
      const url = `https://api.telegram.org/bot${token}/sendMessage`;
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
      });

      const data = await response.json();
      if (data.ok) {
        return { success: true };
      } else {
        return {
          success: false,
          error: data.description || 'Telegram API returned an error.',
        };
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Network error connecting to Telegram.';
      return { success: false, error: message };
    }
  }

  /**
   * Auto-detect the latest Chat ID by querying Telegram Bot getUpdates endpoint
   */
  public async detectChatId(
    botToken: string
  ): Promise<{ success: boolean; chatId?: string; senderName?: string; error?: string }> {
    const token = botToken.trim();
    if (!token) {
      return { success: false, error: 'Please enter your Telegram Bot Token first.' };
    }

    try {
      const url = `https://api.telegram.org/bot${token}/getUpdates`;
      const response = await fetch(url);
      const data = await response.json();

      if (!data.ok) {
        return {
          success: false,
          error: data.description || 'Failed to connect to bot with provided token.',
        };
      }

      const updates = data.result;
      if (!Array.isArray(updates) || updates.length === 0) {
        return {
          success: false,
          error:
            'No messages found yet! Open Telegram, search for your bot, click "Start" (or send a message like "hello"), then click Detect again.',
        };
      }

      // Find the most recent message with chat details
      for (let i = updates.length - 1; i >= 0; i--) {
        const update = updates[i];
        const msg = update.message || update.channel_post || update.edited_message || update.callback_query?.message;
        if (msg && msg.chat && msg.chat.id) {
          const chatId = String(msg.chat.id);
          const from = msg.from;
          const senderName = from ? [from.first_name, from.last_name].filter(Boolean).join(' ') || from.username : 'User';
          return { success: true, chatId, senderName };
        }
      }

      return {
        success: false,
        error: 'Could not find a valid message in bot updates. Please send /start to your bot in Telegram.',
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Network error querying Telegram updates.';
      return { success: false, error: message };
    }
  }

  /**
   * Send a test ping to verify Telegram connection
   */
  public async testConnection(
    customToken?: string,
    customChatId?: string
  ): Promise<{ success: boolean; error?: string }> {
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const message = [
      `🚀 <b>Clarity Connected!</b>`,
      ``,
      `Your Telegram bot is successfully connected to <b>Clarity Execution System</b>.`,
      `⏰ <i>Verified at ${timeStr}</i>`,
      ``,
      `You will receive your daily briefings and pushed tasks right here! 📱✨`,
    ].join('\n');

    return this.sendTelegramMessage(message, customToken, customChatId);
  }

  /**
   * Send a specific Task to phone
   */
  public async sendTaskToPhone(
    task: Task
  ): Promise<{ success: boolean; error?: string }> {
    const priorityEmoji =
      task.priority === 'high' ? '🔴 High' : task.priority === 'medium' ? '🟡 Medium' : '🟢 Low';
    const impactBadge =
      task.impact === 'high' ? '🔥 [High Impact]' : task.impact === 'medium' ? '⚡ [Medium Impact]' : '';
    const statusText =
      task.column === 'DONE' ? '✅ Completed' : task.column === 'DOING' ? '⏳ In Progress' : '📋 To Do';

    const lines: string[] = [
      `📌 <b>TASK: ${this.escapeHtml(task.title)}</b>`,
      ``,
      `<b>Status:</b> ${statusText}`,
      `<b>Priority:</b> ${priorityEmoji} ${impactBadge}`,
    ];

    if (task.dueDate) {
      lines.push(`📅 <b>Due Date:</b> ${task.dueDate}`);
    }

    if (task.tag) {
      lines.push(`🏷️ <b>Tag:</b> #${this.escapeHtml(task.tag)}`);
    }

    if (task.description?.trim()) {
      lines.push(``, `<b>Description:</b>\n${this.escapeHtml(task.description.trim())}`);
    }

    if (task.why?.trim()) {
      lines.push(``, `💡 <b>Why this matters:</b>\n${this.escapeHtml(task.why.trim())}`);
    }

    if (task.expectedOutcome?.trim()) {
      lines.push(``, `🎯 <b>Expected Outcome:</b>\n${this.escapeHtml(task.expectedOutcome.trim())}`);
    }

    if (this.settings.includeSubtasksInPush && task.subtasks && task.subtasks.length > 0) {
      lines.push(``, `<b>Subtasks (${task.subtasks.filter((s) => s.completed).length}/${task.subtasks.length}):</b>`);
      task.subtasks.forEach((st) => {
        lines.push(`${st.completed ? '☑️' : '◻️'} ${this.escapeHtml(st.title)}`);
      });
    }

    lines.push(``, `<i>Sent from Clarity</i> ⚡`);

    return this.sendTelegramMessage(lines.join('\n'));
  }

  /**
   * Send a Note to phone
   */
  public async sendNoteToPhone(note: Note): Promise<{ success: boolean; error?: string }> {
    const categoryIcons: Record<string, string> = {
      idea: '💡 Idea',
      action: '⚡ Action',
      insight: '🔍 Insight',
      question: '❓ Question',
      resource: '📚 Resource',
      quote: '💬 Quote',
      decision: '⚖️ Decision',
    };

    const catName = note.category ? categoryIcons[note.category] || note.category : '📝 Note';
    const lines: string[] = [
      `📝 <b>NOTE: ${this.escapeHtml(note.title)}</b>`,
      ``,
      `<b>Category:</b> ${catName}`,
      `🏷️ <b>Tag:</b> #${this.escapeHtml(note.tag || 'General')}`,
    ];

    if (note.content?.trim()) {
      lines.push(``, `<b>Content:</b>\n${this.escapeHtml(note.content.trim())}`);
    }

    lines.push(``, `<i>Sent from Clarity Notes</i> 📌`);

    return this.sendTelegramMessage(lines.join('\n'));
  }

  /**
   * Send Today's Daily Briefing & Top 3 Tasks to phone
   */
  public async sendTodayBriefingToPhone(
    tasks: Task[]
  ): Promise<{ success: boolean; error?: string }> {
    const todayStr = new Date().toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });

    const activeTasks = tasks.filter((t) => !t.archived && t.column !== 'DONE');
    const todayTop3 = tasks
      .filter((t) => t.isTodayTop3 && !t.archived)
      .sort((a, b) => (a.todayOrder ?? 99) - (b.todayOrder ?? 99))
      .slice(0, 3);

    const todayDateIso = new Date().toISOString().split('T')[0];
    const dueTodayTasks = activeTasks.filter(
      (t) => t.dueDate === todayDateIso && !todayTop3.some((top) => top.id === t.id)
    );

    const motivationalQuotes = [
      'Focus on the 20% that produces 80% of your results.',
      'Action precedes clarity. Take the first bold step today.',
      'Discipline is choosing between what you want now and what you want most.',
      'Small daily disciplines compound into extraordinary results.',
      'Protect your focus. Execute one vital priority at a time.',
    ];
    const quote = motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)];

    const lines: string[] = [
      `🌅 <b>CLARITY MORNING BRIEFING</b>`,
      `📅 <b>${todayStr}</b>`,
      `━━━━━━━━━━━━━━━━━━━━`,
      ``,
      `🎯 <b>TODAY'S TOP 3 PRIORITIES:</b>`,
    ];

    if (todayTop3.length === 0) {
      lines.push(`<i>No Top 3 selected yet. Open Clarity and star your top priorities for today!</i>`);
    } else {
      todayTop3.forEach((t, idx) => {
        const isDone = t.column === 'DONE';
        const impactBadge = t.impact === 'high' ? '🔥 [High Impact]' : '';
        const status = isDone ? '✅ [Done]' : '';
        lines.push(`${idx + 1}. ${isDone ? '<s>' : '<b>'}${this.escapeHtml(t.title)}${isDone ? '</s>' : '</b>'} ${impactBadge} ${status}`.trim());
        if (t.expectedOutcome) {
          lines.push(`   ↳ <i>Outcome: ${this.escapeHtml(t.expectedOutcome)}</i>`);
        }
      });
    }

    if (dueTodayTasks.length > 0) {
      lines.push(``, `⏰ <b>OTHER TASKS DUE TODAY (${dueTodayTasks.length}):</b>`);
      dueTodayTasks.slice(0, 5).forEach((t) => {
        lines.push(`• ${this.escapeHtml(t.title)}`);
      });
      if (dueTodayTasks.length > 5) {
        lines.push(`<i>+ ${dueTodayTasks.length - 5} more due today</i>`);
      }
    }

    lines.push(
      ``,
      `💡 <i>"${quote}"</i>`,
      ``,
      `💪 <b>Let's make today count!</b>`
    );

    const result = await this.sendTelegramMessage(lines.join('\n'));
    if (result.success) {
      this.saveSettings({ lastBriefingDate: todayDateIso });
    }
    return result;
  }

  /**
   * Check if morning briefing should trigger automatically
   */
  public async checkAndTriggerMorningBriefing(tasks: Task[]): Promise<boolean> {
    if (!this.isConfigured() || !this.settings.morningBriefingEnabled) {
      return false;
    }

    const now = new Date();
    const todayIso = now.toISOString().split('T')[0];

    // If already sent today, skip
    if (this.settings.lastBriefingDate === todayIso) {
      return false;
    }

    // Check if current time has reached or passed scheduled briefing time
    const [targetHour, targetMinute] = (this.settings.morningBriefingTime || '09:00')
      .split(':')
      .map(Number);
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();

    const isTimeReached =
      currentHour > targetHour || (currentHour === targetHour && currentMinute >= targetMinute);

    if (isTimeReached) {
      const result = await this.sendTodayBriefingToPhone(tasks);
      return result.success;
    }

    return false;
  }

  /**
   * Send a Journal Entry to phone
   */
  public async sendJournalToPhone(entry: JournalEntry): Promise<{ success: boolean; error?: string }> {
    const moodConfig = JOURNAL_MOODS[entry.mood];
    const energyStars = entry.energyLevel ? '⚡'.repeat(entry.energyLevel) : '';

    const lines: string[] = [
      `📓 <b>JOURNAL: ${this.escapeHtml(entry.title || 'Daily Reflection')}</b>`,
      `📅 <i>${entry.date}</i> • Mood: ${moodConfig.emoji} ${moodConfig.label} ${energyStars ? `(${energyStars})` : ''}`,
      ``,
    ];

    if (entry.highlight?.trim()) {
      lines.push(`🌟 <b>Highlight:</b> ${this.escapeHtml(entry.highlight.trim())}`, ``);
    }

    if (entry.gratitude && entry.gratitude.length > 0) {
      lines.push(`🙏 <b>Gratitude:</b>`);
      entry.gratitude.forEach((g) => {
        lines.push(` • ${this.escapeHtml(g)}`);
      });
      lines.push(``);
    }

    if (entry.lessonLearned?.trim()) {
      lines.push(`💡 <b>Lesson Learned:</b> ${this.escapeHtml(entry.lessonLearned.trim())}`, ``);
    }

    if (entry.content?.trim()) {
      lines.push(`<b>Reflection:</b>\n${this.escapeHtml(entry.content.trim())}`, ``);
    }

    lines.push(`<i>Sent from Clarity Journal</i> 📓`);

    return this.sendTelegramMessage(lines.join('\n'));
  }

  public escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}

export const notificationService = new NotificationService();
