import React from 'react';
import {
  X,
  Calendar,
  Heart,
  Award,
  Sparkles,
  Tag as TagIcon,
  Edit,
  Trash2,
  Send,
  Pin,
  Clock,
  BookOpen,
} from 'lucide-react';
import { JournalEntry, JOURNAL_MOODS } from '../../types/journal';
import { notificationService } from '../../services/notificationService';

interface JournalDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  entry: JournalEntry | null;
  onEdit: (entry: JournalEntry) => void;
  onDelete?: (id: string) => void;
  onTogglePin?: (id: string) => void;
}

export const JournalDetailModal: React.FC<JournalDetailModalProps> = ({
  isOpen,
  onClose,
  entry,
  onEdit,
  onDelete,
  onTogglePin,
}) => {
  if (!isOpen || !entry) return null;

  const moodConfig = JOURNAL_MOODS[entry.mood] || JOURNAL_MOODS.good;
  const wordCount = entry.wordCount || 0;
  const readingTime = Math.max(1, Math.ceil(wordCount / 200));

  const handleSendToTelegram = async () => {
    if (!notificationService.isConfigured()) {
      alert('Telegram is not configured. Connect your bot in top header Settings!');
      return;
    }

    const res = await notificationService.sendJournalToPhone(entry);
    if (res.success) {
      alert('Journal entry pushed to Telegram! 📱');
    } else {
      alert(`Failed to send: ${res.error}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div
        className="relative w-full max-w-2xl bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden my-6 animate-in fade-in zoom-in-95 duration-150 max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Ribbon */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/90 shrink-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border shadow-2xs ${moodConfig.badgeBg} ${moodConfig.badgeText} ${moodConfig.badgeBorder}`}
            >
              <span className="text-sm">{moodConfig.emoji}</span>
              <span>{moodConfig.label} Mood</span>
            </span>

            {entry.energyLevel && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-900 border border-amber-200">
                ⚡ Energy: {entry.energyLevel}/5
              </span>
            )}

            {entry.pinned && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                📌 Pinned
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {onTogglePin && (
              <button
                type="button"
                onClick={() => onTogglePin(entry.id)}
                title={entry.pinned ? 'Unpin' : 'Pin'}
                className="p-2 text-slate-400 hover:text-amber-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                <Pin className={`w-4 h-4 ${entry.pinned ? 'fill-amber-600 text-amber-600' : ''}`} />
              </button>
            )}
            <button
              onClick={() => {
                onClose();
                onEdit(entry);
              }}
              title="Edit Entry"
              className="p-2 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-xl transition-colors cursor-pointer"
            >
              <Edit className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 sm:p-8 space-y-6 overflow-y-auto flex-1">
          {/* Date & Title */}
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
              <Calendar className="w-3.5 h-3.5 text-purple-600" />
              <span>{entry.date}</span>
              <span>•</span>
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>{wordCount} words (~{readingTime} min read)</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-snug">
              {entry.title}
            </h1>
          </div>

          {/* Prompt banner if used */}
          {entry.promptUsed && (
            <div className="p-3 bg-purple-50/80 border border-purple-200 rounded-2xl text-xs text-purple-950 font-medium flex items-center gap-2">
              <span className="text-base">💡</span>
              <span className="italic font-serif text-slate-700">Prompt: "{entry.promptUsed}"</span>
            </div>
          )}

          {/* Highlight Callout Box */}
          {entry.highlight && (
            <div className="p-4 bg-gradient-to-r from-amber-50 to-amber-100/60 border border-amber-200/90 rounded-2xl shadow-2xs space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-amber-600" />
                Highlight of the Day
              </div>
              <p className="text-sm font-bold text-amber-950 leading-relaxed font-sans">
                "{entry.highlight}"
              </p>
            </div>
          )}

          {/* 3 Gratitudes */}
          {entry.gratitude && entry.gratitude.length > 0 && (
            <div className="p-4 bg-rose-50/50 border border-rose-200/70 rounded-2xl space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-rose-900 flex items-center gap-1.5">
                <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
                Daily Gratitude
              </div>
              <ul className="space-y-1.5">
                {entry.gratitude.map((g, idx) => (
                  <li key={idx} className="text-xs text-slate-800 flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-400 mt-1.5 shrink-0" />
                    <span>{g}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Lesson Learned */}
          {entry.lessonLearned && (
            <div className="p-3.5 bg-indigo-50/60 border border-indigo-200/70 rounded-2xl space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-900 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                Key Insight / Lesson
              </div>
              <p className="text-xs font-semibold text-indigo-950 leading-relaxed">
                {entry.lessonLearned}
              </p>
            </div>
          )}

          {/* Written Reflection / Content */}
          {entry.content && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-slate-500" />
                Reflection Notes
              </h3>
              <div className="prose prose-slate max-w-none text-xs sm:text-sm text-slate-800 leading-relaxed font-sans whitespace-pre-wrap bg-slate-50/50 p-4 rounded-2xl border border-slate-200/70 font-normal">
                {entry.content}
              </div>
            </div>
          )}

          {/* Tags */}
          {entry.tags && entry.tags.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-slate-100">
              <TagIcon className="w-3.5 h-3.5 text-slate-400" />
              {entry.tags.map((t) => (
                <span
                  key={t}
                  className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50 shrink-0">
          <div className="flex items-center gap-2">
            {onDelete && (
              <button
                onClick={() => {
                  if (window.confirm('Delete this journal reflection?')) {
                    onDelete(entry.id);
                    onClose();
                  }
                }}
                className="p-2 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer text-xs font-bold flex items-center gap-1"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete</span>
              </button>
            )}

            <button
              onClick={handleSendToTelegram}
              className="px-3 py-2 bg-white hover:bg-purple-50 text-purple-700 border border-purple-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send to Phone 📱</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onClose();
                onEdit(entry);
              }}
              className="px-4 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl transition-all shadow-sm cursor-pointer flex items-center gap-1.5"
            >
              <Edit className="w-4 h-4" />
              <span>Edit Reflection</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
