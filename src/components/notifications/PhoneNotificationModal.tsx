import React, { useState, useEffect } from 'react';
import {
  X,
  Send,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Clock,
  Key,
  MessageSquare,
  Sparkles,
  ExternalLink,
  RefreshCw,
  Eye,
  EyeOff,
  SunMedium,
  Check,
} from 'lucide-react';
import { notificationService, NotificationSettings } from '../../services/notificationService';
import { Task } from '../../types/task';

interface PhoneNotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: Task[];
  onShowToast?: (message: string, type?: 'success' | 'error') => void;
}

export const PhoneNotificationModal: React.FC<PhoneNotificationModalProps> = ({
  isOpen,
  onClose,
  tasks,
  onShowToast,
}) => {
  const [settings, setSettings] = useState<NotificationSettings>(notificationService.getSettings());
  const [botToken, setBotToken] = useState(settings.telegramBotToken);
  const [chatId, setChatId] = useState(settings.telegramChatId);
  const [showToken, setShowToken] = useState(false);
  const [morningBriefingEnabled, setMorningBriefingEnabled] = useState(settings.morningBriefingEnabled);
  const [morningBriefingTime, setMorningBriefingTime] = useState(settings.morningBriefingTime || '09:00');
  const [includeSubtasks, setIncludeSubtasks] = useState(settings.includeSubtasksInPush);

  const [isDetecting, setIsDetecting] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [isSendingBriefing, setIsSendingBriefing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      const current = notificationService.loadSettings();
      setSettings(current);
      setBotToken(current.telegramBotToken);
      setChatId(current.telegramChatId);
      setMorningBriefingEnabled(current.morningBriefingEnabled);
      setMorningBriefingTime(current.morningBriefingTime || '09:00');
      setIncludeSubtasks(current.includeSubtasksInPush);
      setStatusMessage(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isConfigured = Boolean(botToken?.trim() && chatId?.trim());

  const handleSave = () => {
    const updated = notificationService.saveSettings({
      telegramBotToken: botToken.trim(),
      telegramChatId: chatId.trim(),
      telegramEnabled: Boolean(botToken.trim() && chatId.trim()),
      morningBriefingEnabled,
      morningBriefingTime,
      includeSubtasksInPush: includeSubtasks,
    });
    setSettings(updated);
    if (onShowToast) {
      onShowToast('Notification settings saved successfully! 📱', 'success');
    }
  };

  const handleDetectChatId = async () => {
    if (!botToken.trim()) {
      setStatusMessage({
        type: 'error',
        text: 'Please enter your Telegram Bot Token before detecting Chat ID.',
      });
      return;
    }

    setIsDetecting(true);
    setStatusMessage(null);

    const res = await notificationService.detectChatId(botToken.trim());
    setIsDetecting(false);

    if (res.success && res.chatId) {
      setChatId(res.chatId);
      // Auto-save
      notificationService.saveSettings({
        telegramBotToken: botToken.trim(),
        telegramChatId: res.chatId,
        telegramEnabled: true,
      });
      setStatusMessage({
        type: 'success',
        text: `Found your chat! Connected to ${res.senderName || 'Telegram account'} (ID: ${res.chatId}). Settings saved!`,
      });
      if (onShowToast) {
        onShowToast(`Connected to Telegram! Chat ID detected. 🎉`, 'success');
      }
    } else {
      setStatusMessage({
        type: 'error',
        text: res.error || 'Failed to detect Chat ID.',
      });
    }
  };

  const handleTestConnection = async () => {
    if (!botToken.trim() || !chatId.trim()) {
      setStatusMessage({
        type: 'error',
        text: 'Please enter both Bot Token and Chat ID to test.',
      });
      return;
    }

    setIsTesting(true);
    setStatusMessage(null);

    // Save first
    handleSave();

    const res = await notificationService.testConnection(botToken.trim(), chatId.trim());
    setIsTesting(false);

    if (res.success) {
      setStatusMessage({
        type: 'success',
        text: 'Test message delivered to your Telegram! Check your phone. 📱✨',
      });
      if (onShowToast) {
        onShowToast('Test message sent to your phone! 📱', 'success');
      }
    } else {
      setStatusMessage({
        type: 'error',
        text: `Failed to send test message: ${res.error}`,
      });
    }
  };

  const handleSendBriefingNow = async () => {
    if (!isConfigured) {
      setStatusMessage({
        type: 'error',
        text: 'Please configure and save your Telegram bot details first.',
      });
      return;
    }

    setIsSendingBriefing(true);
    setStatusMessage(null);

    // Ensure settings saved
    handleSave();

    const res = await notificationService.sendTodayBriefingToPhone(tasks);
    setIsSendingBriefing(false);

    if (res.success) {
      setStatusMessage({
        type: 'success',
        text: "Today's Morning Briefing sent to your phone! 🌅📱",
      });
      if (onShowToast) {
        onShowToast("Daily Briefing sent to your phone! 🌅", 'success');
      }
    } else {
      setStatusMessage({
        type: 'error',
        text: `Failed to send briefing: ${res.error}`,
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-200/80 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-purple-50/50 via-white to-blue-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-600/10 border border-purple-200/60 flex items-center justify-center text-purple-600 shadow-2xs">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 leading-tight">Phone Notifications</h2>
                {isConfigured ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Connected
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                    Not Configured
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Receive instant daily briefings & pushed tasks directly via Telegram
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-slate-700">
          {/* Status Message Banner */}
          {statusMessage && (
            <div
              className={`p-3.5 rounded-xl border flex items-start gap-2.5 text-xs font-medium leading-relaxed ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div className="flex-1">{statusMessage.text}</div>
            </div>
          )}

          {/* Quick Setup Guide Accordion */}
          <div className="bg-slate-50/80 border border-slate-200/80 rounded-xl p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-purple-600" />
              30-Second Quick Setup Guide
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="bg-white p-3 rounded-lg border border-slate-200/70 space-y-1">
                <div className="font-bold text-purple-700 flex items-center justify-between">
                  <span>1. Create Bot</span>
                  <span className="text-[10px] bg-purple-50 px-1.5 py-0.5 rounded text-purple-600">Free</span>
                </div>
                <p className="text-slate-600">
                  Open Telegram, search for{' '}
                  <a
                    href="https://t.me/BotFather"
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-purple-600 hover:underline inline-flex items-center gap-0.5"
                  >
                    @BotFather <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                  , send <code className="bg-slate-100 px-1 rounded text-purple-700">/newbot</code> and copy the HTTP API token.
                </p>
              </div>

              <div className="bg-white p-3 rounded-lg border border-slate-200/70 space-y-1">
                <div className="font-bold text-purple-700">2. Paste Token</div>
                <p className="text-slate-600">
                  Paste the API Token into the field below.
                </p>
              </div>

              <div className="bg-white p-3 rounded-lg border border-slate-200/70 space-y-1">
                <div className="font-bold text-purple-700">3. Start & Detect</div>
                <p className="text-slate-600">
                  Open your bot in Telegram, tap <b>Start</b> (or send any text), then click <b>Auto-Detect Chat ID</b>!
                </p>
              </div>
            </div>
          </div>

          {/* Credentials Inputs */}
          <div className="space-y-4">
            {/* Bot Token */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Telegram Bot Token
              </label>
              <div className="relative flex items-center">
                <div className="absolute left-3 text-slate-400">
                  <Key className="w-4 h-4" />
                </div>
                <input
                  type={showToken ? 'text' : 'password'}
                  value={botToken}
                  onChange={(e) => setBotToken(e.target.value)}
                  placeholder="e.g. 7123456789:AAFxAbcDeFgHiJkLmNoPqRsTuVwXyZ"
                  className="w-full pl-9 pr-10 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all text-slate-800 placeholder-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setShowToken(!showToken)}
                  className="absolute right-3 text-slate-400 hover:text-slate-600"
                >
                  {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Chat ID + Auto Detect Button */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Your Telegram Chat ID
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1 flex items-center">
                  <div className="absolute left-3 text-slate-400">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={chatId}
                    onChange={(e) => setChatId(e.target.value)}
                    placeholder="e.g. 123456789"
                    className="w-full pl-9 pr-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all text-slate-800 placeholder-slate-400"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleDetectChatId}
                  disabled={isDetecting}
                  className="px-3.5 py-2 rounded-xl bg-purple-50 border border-purple-200 text-purple-700 hover:bg-purple-100 font-semibold text-xs transition-all flex items-center gap-1.5 shrink-0 disabled:opacity-50"
                  title="Detect your Chat ID automatically after sending a message to your bot"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isDetecting ? 'animate-spin' : ''}`} />
                  {isDetecting ? 'Detecting...' : 'Auto-Detect Chat ID'}
                </button>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Tip: After starting your bot in Telegram, click &quot;Auto-Detect Chat ID&quot; to fetch your ID automatically.
              </p>
            </div>

            {/* Test Connection Action Button */}
            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={isTesting || !botToken.trim() || !chatId.trim()}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 font-semibold text-xs shadow-xs transition-all flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Send className="w-3.5 h-3.5" />
                {isTesting ? 'Sending test message...' : 'Send Test Notification'}
              </button>

              <button
                type="button"
                onClick={handleSave}
                className="px-4 py-2 rounded-xl bg-purple-600 text-white hover:bg-purple-700 font-semibold text-xs shadow-xs transition-all flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                Save Settings
              </button>
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* Morning Daily Briefing Automation */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center">
                  <SunMedium className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Morning Daily Briefing</h4>
                  <p className="text-xs text-slate-500">
                    Automatically sends Today&apos;s Top 3 priorities &amp; due tasks to your phone
                  </p>
                </div>
              </div>

              {/* Toggle switch */}
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={morningBriefingEnabled}
                  onChange={(e) => setMorningBriefingEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
              </label>
            </div>

            {morningBriefingEnabled && (
              <div className="bg-amber-50/50 border border-amber-200/60 rounded-xl p-4 space-y-3 animate-in fade-in-50 duration-150">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-700" />
                    <span className="text-xs font-semibold text-amber-900">Delivery Time:</span>
                    <input
                      type="time"
                      value={morningBriefingTime}
                      onChange={(e) => setMorningBriefingTime(e.target.value)}
                      className="px-2.5 py-1 text-xs font-semibold bg-white border border-amber-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleSendBriefingNow}
                    disabled={isSendingBriefing || !isConfigured}
                    className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold shadow-2xs transition-all flex items-center gap-1.5 disabled:opacity-40"
                  >
                    <Send className="w-3 h-3" />
                    {isSendingBriefing ? 'Sending...' : "Send Today's Briefing Now"}
                  </button>
                </div>
                <p className="text-[11px] text-amber-800/80">
                  When Clarity is open, it automatically delivers your morning briefing once per day at your selected time.
                </p>
              </div>
            )}
          </div>

          <hr className="border-slate-100" />

          {/* Quick Push Preferences */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Quick &apos;Send to Phone&apos; Preferences
            </h4>
            <label className="flex items-center gap-2.5 cursor-pointer text-xs text-slate-700 select-none">
              <input
                type="checkbox"
                checked={includeSubtasks}
                onChange={(e) => setIncludeSubtasks(e.target.checked)}
                className="w-4 h-4 rounded text-purple-600 border-slate-300 focus:ring-purple-500"
              />
              <span>Include subtasks checklist when pushing a task to Telegram</span>
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
          <div className="text-[11px] text-slate-400">
            Powered by Telegram Bot API • 100% Free &amp; Secure
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-200/70 font-semibold text-xs transition-colors"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                handleSave();
                onClose();
              }}
              className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs shadow-xs transition-colors flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              Save &amp; Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
