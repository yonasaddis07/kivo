import React, { useState, useEffect } from 'react';
import {
  X,
  Sparkles,
  Calendar,
  Tag as TagIcon,
  Heart,
  Award,
  Pin,
  Trash2,
  Send,
  HelpCircle,
  Zap,
  Check,
  ChevronDown,
} from 'lucide-react';
import {
  JournalEntry,
  JournalMood,
  JOURNAL_MOODS,
  JOURNAL_PROMPTS,
  JOURNAL_TEMPLATES,
} from '../../types/journal';
import { notificationService } from '../../services/notificationService';

interface JournalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    date: string;
    title: string;
    content: string;
    mood: JournalMood;
    energyLevel?: number;
    tags?: string[];
    gratitude?: string[];
    highlight?: string;
    lessonLearned?: string;
    promptUsed?: string;
    templateId?: string;
    pinned?: boolean;
  }) => void;
  onDelete?: (id: string) => void;
  initialEntry?: JournalEntry | null;
  initialTemplateId?: string;
}

export const JournalModal: React.FC<JournalModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onDelete,
  initialEntry,
  initialTemplateId,
}) => {
  const isEditing = Boolean(initialEntry);

  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState<JournalMood>('good');
  const [energyLevel, setEnergyLevel] = useState<number>(4);
  const [tags, setTags] = useState<string[]>([]);
  const [newTagInput, setNewTagInput] = useState('');
  const [gratitude1, setGratitude1] = useState('');
  const [gratitude2, setGratitude2] = useState('');
  const [gratitude3, setGratitude3] = useState('');
  const [highlight, setHighlight] = useState('');
  const [lessonLearned, setLessonLearned] = useState('');
  const [promptUsed, setPromptUsed] = useState('');
  const [templateId, setTemplateId] = useState<string | undefined>(initialTemplateId);
  const [pinned, setPinned] = useState(false);
  const [showPromptPicker, setShowPromptPicker] = useState(false);
  const [titleError, setTitleError] = useState(false);
  const [isSendingToPhone, setIsSendingToPhone] = useState(false);
  const [phoneStatus, setPhoneStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (initialEntry) {
      setDate(initialEntry.date);
      setTitle(initialEntry.title);
      setContent(initialEntry.content);
      setMood(initialEntry.mood);
      setEnergyLevel(initialEntry.energyLevel ?? 4);
      setTags(initialEntry.tags || []);
      setGratitude1(initialEntry.gratitude?.[0] || '');
      setGratitude2(initialEntry.gratitude?.[1] || '');
      setGratitude3(initialEntry.gratitude?.[2] || '');
      setHighlight(initialEntry.highlight || '');
      setLessonLearned(initialEntry.lessonLearned || '');
      setPromptUsed(initialEntry.promptUsed || '');
      setPinned(Boolean(initialEntry.pinned));
    } else {
      const today = new Date().toISOString().split('T')[0];
      setDate(today);
      setTitle('');
      setContent('');
      setMood('good');
      setEnergyLevel(4);
      setTags([]);
      setGratitude1('');
      setGratitude2('');
      setGratitude3('');
      setHighlight('');
      setLessonLearned('');
      setPromptUsed('');
      setPinned(false);

      if (initialTemplateId) {
        const foundTpl = JOURNAL_TEMPLATES.find((t) => t.id === initialTemplateId);
        if (foundTpl) {
          setTemplateId(foundTpl.id);
          setTitle(foundTpl.defaultTitle);
          setContent(foundTpl.defaultContent);
          if (foundTpl.defaultGratitude?.[0]) setGratitude1(foundTpl.defaultGratitude[0]);
          if (foundTpl.defaultGratitude?.[1]) setGratitude2(foundTpl.defaultGratitude[1]);
          if (foundTpl.defaultGratitude?.[2]) setGratitude3(foundTpl.defaultGratitude[2]);
          setTags(foundTpl.defaultTags || []);
        }
      } else {
        setTemplateId(undefined);
      }
    }
    setNewTagInput('');
    setTitleError(false);
    setShowPromptPicker(false);
    setPhoneStatus(null);
  }, [initialEntry, initialTemplateId, isOpen]);

  if (!isOpen) return null;

  const handleApplyTemplate = (tplId: string) => {
    const tpl = JOURNAL_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    setTemplateId(tpl.id);
    if (!title) setTitle(tpl.defaultTitle);
    if (!content.trim()) {
      setContent(tpl.defaultContent);
    } else {
      setContent((prev) => `${prev}\n\n${tpl.defaultContent}`);
    }
    if (tpl.defaultGratitude?.[0] && !gratitude1) setGratitude1(tpl.defaultGratitude[0]);
    if (tpl.defaultGratitude?.[1] && !gratitude2) setGratitude2(tpl.defaultGratitude[1]);
    if (tpl.defaultGratitude?.[2] && !gratitude3) setGratitude3(tpl.defaultGratitude[2]);
    if (tpl.defaultTags && tpl.defaultTags.length > 0) {
      setTags(Array.from(new Set([...tags, ...tpl.defaultTags])));
    }
  };

  const handleAddTag = () => {
    const trimmed = newTagInput.trim().replace(/^#/, '');
    if (trimmed && !tags.includes(trimmed)) {
      setTags((prev) => [...prev, trimmed]);
      setNewTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const handleSelectPrompt = (promptText: string) => {
    setPromptUsed(promptText);
    if (!title.trim()) {
      setTitle(promptText);
    }
    setShowPromptPicker(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setTitleError(true);
      return;
    }

    const gratitudeList = [gratitude1, gratitude2, gratitude3]
      .map((g) => g.trim())
      .filter(Boolean);

    onSave({
      id: initialEntry?.id,
      date,
      title: title.trim(),
      content: content.trim(),
      mood,
      energyLevel,
      templateId,
      tags,
      gratitude: gratitudeList,
      highlight: highlight.trim() || undefined,
      lessonLearned: lessonLearned.trim() || undefined,
      promptUsed: promptUsed.trim() || undefined,
      pinned,
    });

    onClose();
  };

  const handleSendToTelegram = async () => {
    if (!notificationService.isConfigured()) {
      setPhoneStatus({
        type: 'error',
        message: 'Telegram is not configured. Connect your bot in top header Settings!',
      });
      return;
    }

    setIsSendingToPhone(true);
    setPhoneStatus(null);

    const gratitudeList = [gratitude1, gratitude2, gratitude3].map((g) => g.trim()).filter(Boolean);

    const entryToSend: JournalEntry = {
      id: initialEntry?.id || 'temp-id',
      date,
      title: title.trim() || 'Daily Reflection',
      content: content.trim(),
      mood,
      energyLevel,
      tags,
      gratitude: gratitudeList,
      highlight: highlight.trim() || undefined,
      lessonLearned: lessonLearned.trim() || undefined,
      createdAt: initialEntry?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
    };

    const res = await notificationService.sendJournalToPhone(entryToSend);
    setIsSendingToPhone(false);

    if (res.success) {
      setPhoneStatus({ type: 'success', message: 'Reflection pushed to phone! 📱✨' });
      setTimeout(() => setPhoneStatus(null), 3500);
    } else {
      setPhoneStatus({ type: 'error', message: res.error || 'Failed to send to Telegram.' });
    }
  };

  // Word count & read time
  const currentWordCount = [title, content, highlight, lessonLearned, gratitude1, gratitude2, gratitude3]
    .filter(Boolean)
    .join(' ')
    .trim()
    .split(/\s+/).filter(Boolean).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div
        className="relative w-full max-w-2xl bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden my-6 animate-in fade-in zoom-in-95 duration-150 max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-amber-100/80 border border-amber-300 flex items-center justify-center text-lg shadow-2xs">
              ✍️
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                {isEditing ? 'Edit Journal Entry' : 'Write Daily Reflection'}
              </h2>
              <p className="text-xs text-slate-400 font-medium">
                {isEditing ? 'Update thoughts, wins & learnings' : 'Capture clarity, gratitude, and momentum'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPinned(!pinned)}
              title={pinned ? 'Unpin this entry' : 'Pin to top of Journal'}
              className={`p-2 rounded-xl transition-all cursor-pointer border ${
                pinned
                  ? 'bg-amber-100 text-amber-900 border-amber-300 shadow-2xs font-bold'
                  : 'bg-white text-slate-400 hover:text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Pin className={`w-4 h-4 ${pinned ? 'fill-amber-600 text-amber-700' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body - Scrollable */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1 text-slate-800">
          {/* Quick Template Picker (if creating new) */}
          {!isEditing && (
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                Quick Templates
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {JOURNAL_TEMPLATES.map((tmpl) => (
                  <button
                    key={tmpl.id}
                    type="button"
                    onClick={() => handleApplyTemplate(tmpl.id)}
                    className="p-2 text-left rounded-xl border border-slate-200 bg-slate-50 hover:bg-amber-50 hover:border-amber-300 transition-all cursor-pointer group shadow-2xs"
                  >
                    <div className="text-sm font-bold text-slate-800 group-hover:text-amber-950 flex items-center gap-1">
                      <span>{tmpl.icon}</span>
                      <span className="truncate text-xs">{tmpl.title.split(' ')[1] || tmpl.title}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Date, Mood & Energy Level Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Date */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-purple-600" />
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50/80 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all cursor-pointer"
              />
            </div>

            {/* Mood Selector */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                How did today feel? (Mood)
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {(Object.keys(JOURNAL_MOODS) as JournalMood[]).map((mKey) => {
                  const mConf = JOURNAL_MOODS[mKey];
                  const isSelected = mood === mKey;
                  return (
                    <button
                      key={mKey}
                      type="button"
                      onClick={() => setMood(mKey)}
                      className={`py-1.5 px-1 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                        isSelected
                          ? `${mConf.badgeBg} ${mConf.badgeText} ${mConf.badgeBorder} ring-2 ring-purple-400/20 shadow-2xs font-bold scale-[1.03]`
                          : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <span className="text-base">{mConf.emoji}</span>
                      <span className="text-[10px] font-semibold truncate leading-none">{mConf.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Energy Level Selector (1-5) */}
          <div className="p-3 bg-amber-50/50 border border-amber-200/80 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-600" />
              <span className="text-xs font-bold text-amber-950">Energy Level:</span>
            </div>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setEnergyLevel(lvl)}
                  className={`w-7 h-7 rounded-xl text-xs font-bold flex items-center justify-center transition-all cursor-pointer ${
                    energyLevel >= lvl
                      ? 'bg-amber-400 text-amber-950 shadow-2xs scale-105'
                      : 'bg-white text-slate-400 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  ⚡
                </button>
              ))}
              <span className="text-xs font-bold text-amber-900 ml-1">({energyLevel}/5)</span>
            </div>
          </div>

          {/* Reflective Prompt Helper */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-purple-600" />
                Reflective Prompt (Optional)
              </label>
              <button
                type="button"
                onClick={() => setShowPromptPicker(!showPromptPicker)}
                className="text-xs font-bold text-purple-700 hover:text-purple-900 flex items-center gap-1 cursor-pointer"
              >
                <span>{showPromptPicker ? 'Hide Prompts' : 'Choose a Prompt'}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showPromptPicker ? 'rotate-180' : ''}`} />
              </button>
            </div>

            {showPromptPicker && (
              <div className="p-3 bg-purple-50/70 border border-purple-200 rounded-2xl space-y-1.5 animate-in fade-in duration-150">
                <div className="text-[11px] font-bold text-purple-900 mb-1">Select a prompt to ignite your thoughts:</div>
                <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                  {JOURNAL_PROMPTS.map((p, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectPrompt(p)}
                      className="w-full text-left p-2 rounded-xl bg-white hover:bg-purple-100/70 text-xs text-purple-950 font-medium transition-colors border border-purple-100 cursor-pointer"
                    >
                      💡 {p}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {promptUsed && (
              <div className="p-2.5 bg-purple-50 border border-purple-200 rounded-xl text-xs text-purple-900 flex items-start justify-between gap-2">
                <span className="font-semibold">💡 "{promptUsed}"</span>
                <button
                  type="button"
                  onClick={() => setPromptUsed('')}
                  className="text-purple-400 hover:text-purple-700 font-bold shrink-0 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            )}
          </div>

          {/* Title Field */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (titleError && e.target.value.trim()) setTitleError(false);
              }}
              placeholder="e.g. Morning Clarity, Overcoming the Bug, Day of Flow..."
              className={`w-full px-3.5 py-2.5 bg-slate-50/80 border rounded-xl text-xs font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all shadow-2xs ${
                titleError
                  ? 'border-rose-400 focus:border-rose-500 bg-rose-50/20'
                  : 'border-slate-200 focus:border-purple-500'
              }`}
            />
            {titleError && (
              <p className="text-[11px] text-rose-500 mt-1">Please enter a title for your reflection</p>
            )}
          </div>

          {/* Highlight of the Day & Lesson Learned */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Highlight */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-amber-500" />
                Highlight of the Day
              </label>
              <input
                type="text"
                value={highlight}
                onChange={(e) => setHighlight(e.target.value)}
                placeholder="The #1 best moment or win..."
                className="w-full px-3 py-2 bg-slate-50/80 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all shadow-2xs"
              />
            </div>

            {/* Lesson Learned */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-purple-500" />
                Key Insight / Lesson
              </label>
              <input
                type="text"
                value={lessonLearned}
                onChange={(e) => setLessonLearned(e.target.value)}
                placeholder="What did today teach me?..."
                className="w-full px-3 py-2 bg-slate-50/80 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all shadow-2xs"
              />
            </div>
          </div>

          {/* 3 Gratitude Bullets */}
          <div className="p-3.5 bg-amber-50/60 border border-amber-200/80 rounded-2xl space-y-2">
            <label className="text-xs font-black uppercase tracking-wider text-amber-950 flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
              Daily Gratitude (3 Things)
            </label>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-amber-700">1.</span>
                <input
                  type="text"
                  value={gratitude1}
                  onChange={(e) => setGratitude1(e.target.value)}
                  placeholder="I am grateful for..."
                  className="flex-1 px-3 py-1.5 bg-white border border-amber-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-amber-400 shadow-2xs"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-amber-700">2.</span>
                <input
                  type="text"
                  value={gratitude2}
                  onChange={(e) => setGratitude2(e.target.value)}
                  placeholder="I am grateful for..."
                  className="flex-1 px-3 py-1.5 bg-white border border-amber-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-amber-400 shadow-2xs"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-amber-700">3.</span>
                <input
                  type="text"
                  value={gratitude3}
                  onChange={(e) => setGratitude3(e.target.value)}
                  placeholder="I am grateful for..."
                  className="flex-1 px-3 py-1.5 bg-white border border-amber-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-amber-400 shadow-2xs"
                />
              </div>
            </div>
          </div>

          {/* Main Journal Content Area */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Journal Content / Mind Dump (Markdown Supported)
              </label>
              <span className="text-[11px] font-mono text-slate-400">
                {currentWordCount} words (~{Math.max(1, Math.ceil(currentWordCount / 200))} min read)
              </span>
            </div>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={8}
              placeholder="Write freely... Explore what worked, clear your head, reflect on conversations, ideas, or questions."
              className="w-full p-3.5 bg-slate-50/80 border border-slate-200 rounded-2xl text-xs font-normal text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all font-mono leading-relaxed resize-y shadow-2xs"
            />
          </div>

          {/* Tags */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1 flex items-center gap-1.5">
              <TagIcon className="w-3.5 h-3.5 text-slate-500" />
              Tags
            </label>
            <div className="flex items-center gap-2 flex-wrap mb-2">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold bg-purple-50 text-purple-900 border border-purple-200"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="hover:text-rose-600 font-bold ml-0.5 cursor-pointer"
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newTagInput}
                onChange={(e) => setNewTagInput(e.target.value)}
                onKeyDown={handleAddTag}
                placeholder="Add tag and press Enter (e.g. Wins, Mindset, Health)..."
                className="flex-1 px-3 py-1.5 bg-slate-50/80 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-purple-500 shadow-2xs"
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="px-3 py-1.5 text-xs font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-xl border border-purple-200 transition-colors cursor-pointer"
              >
                + Add Tag
              </button>
            </div>
          </div>

          {/* Phone Alert Status Toast */}
          {phoneStatus && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold flex items-center justify-between ${
                phoneStatus.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                  : 'bg-rose-50 text-rose-800 border border-rose-300'
              }`}
            >
              <span>{phoneStatus.message}</span>
              <button
                type="button"
                onClick={() => setPhoneStatus(null)}
                className="text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}
        </form>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50 shrink-0">
          <div className="flex items-center gap-2">
            {isEditing && onDelete && initialEntry && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Delete this journal reflection?')) {
                    onDelete(initialEntry.id);
                    onClose();
                  }
                }}
                className="p-2 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer flex items-center gap-1 text-xs font-bold"
              >
                <Trash2 className="w-4 h-4" />
                <span className="hidden sm:inline">Delete</span>
              </button>
            )}

            {/* Send to Phone Button */}
            <button
              type="button"
              onClick={handleSendToTelegram}
              disabled={isSendingToPhone}
              className="px-3 py-2 bg-white hover:bg-purple-50 text-purple-700 border border-purple-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSendingToPhone ? 'Sending...' : 'Send to Phone 📱'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 rounded-xl border border-slate-200 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="px-5 py-2 text-xs font-black text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 rounded-xl transition-all shadow-md hover:shadow-lg cursor-pointer flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>{isEditing ? 'Update Entry' : 'Save Reflection'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
