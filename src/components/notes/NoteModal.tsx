import React, { useState, useEffect } from 'react';
import { Note, NoteColor, NotePriority, NoteCategory, NOTE_COLORS, NOTE_CATEGORIES, PRESET_TAGS } from '../../types/note';
import { X, Trash2, Pin, Palette, Tag as TagIcon, AlertCircle, Sparkles, Folder, Smartphone, CheckCircle2 } from 'lucide-react';
import { notificationService } from '../../services/notificationService';

interface NoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    title: string;
    content?: string;
    color: NoteColor;
    category?: NoteCategory;
    tag: string;
    priority: NotePriority;
    pinned: boolean;
  }) => void;
  onDelete?: (id: string) => void;
  initialNote?: Note | null;
}

export const NoteModal: React.FC<NoteModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onDelete,
  initialNote,
}) => {
  const isEditing = Boolean(initialNote);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [color, setColor] = useState<NoteColor>('yellow');
  const [category, setCategory] = useState<NoteCategory>('idea');
  const [tag, setTag] = useState('Idea');
  const [customTagInput, setCustomTagInput] = useState('');
  const [isCustomTag, setIsCustomTag] = useState(false);
  const [priority, setPriority] = useState<NotePriority>('medium');
  const [pinned, setPinned] = useState(false);
  const [titleError, setTitleError] = useState(false);
  const [isSendingToPhone, setIsSendingToPhone] = useState(false);
  const [phoneStatus, setPhoneStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleSendToPhone = async () => {
    if (!title.trim()) {
      setTitleError(true);
      return;
    }
    if (!notificationService.isConfigured()) {
      setPhoneStatus({
        type: 'error',
        message: 'Telegram Bot is not connected! Click "Phone Alerts" in the top header to connect.',
      });
      return;
    }

    setIsSendingToPhone(true);
    setPhoneStatus(null);

    const activeTag = isCustomTag ? customTagInput.trim() || 'General' : tag;
    const noteToSend: Note = {
      id: initialNote ? initialNote.id : 'temp-id',
      title: title.trim(),
      content: content.trim(),
      color,
      category,
      tag: activeTag,
      priority,
      pinned,
      createdAt: initialNote?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
    };

    const res = await notificationService.sendNoteToPhone(noteToSend);
    setIsSendingToPhone(false);

    if (res.success) {
      setPhoneStatus({ type: 'success', message: 'Note sent to your phone! 📱' });
      setTimeout(() => setPhoneStatus(null), 3500);
    } else {
      setPhoneStatus({ type: 'error', message: res.error || 'Failed to send note to phone.' });
    }
  };

  useEffect(() => {
    if (initialNote) {
      setTitle(initialNote.title);
      setContent(initialNote.content || '');
      setColor(initialNote.color);
      setCategory(initialNote.category || 'idea');
      const isPreset = PRESET_TAGS.includes(initialNote.tag as (typeof PRESET_TAGS)[number]);
      if (isPreset) {
        setTag(initialNote.tag);
        setIsCustomTag(false);
        setCustomTagInput('');
      } else {
        setTag(initialNote.tag);
        setIsCustomTag(true);
        setCustomTagInput(initialNote.tag);
      }
      setPriority(initialNote.priority);
      setPinned(initialNote.pinned);
    } else {
      setTitle('');
      setContent('');
      setColor('yellow');
      setCategory('idea');
      setTag('Idea');
      setIsCustomTag(false);
      setCustomTagInput('');
      setPriority('medium');
      setPinned(false);
    }
    setTitleError(false);
  }, [initialNote, isOpen]);

  // Keyboard shortcut: Ctrl/Cmd + Enter to save
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  if (!isOpen) return null;

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!title.trim()) {
      setTitleError(true);
      return;
    }

    const finalTag = isCustomTag
      ? customTagInput.trim() || 'General'
      : tag || 'Idea';

    onSave({
      id: initialNote?.id,
      title: title.trim(),
      content: content.trim() || undefined,
      color,
      category,
      tag: finalTag,
      priority,
      pinned,
    });

    onClose();
  };

  const currentColorConfig = NOTE_COLORS[color] || NOTE_COLORS.yellow;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto">
      <div
        className={`relative w-full max-w-lg bg-white border rounded-2xl shadow-2xl overflow-hidden my-6 transition-all animate-in fade-in zoom-in-95 duration-150 ${currentColorConfig.cardBorder}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Accent Bar */}
        <div className={`h-2.5 w-full ${currentColorConfig.swatchBg}`} />

        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-200/80 bg-slate-50/70">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className={`w-4 h-4 ${currentColorConfig.accentText}`} />
            {isEditing ? 'Edit Sticky Note' : 'Create Sticky Note'}
          </h2>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Note Category (💡 Idea, ⚠️ Improve, 📚 Learning, 💭 Thought) */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Folder className="w-3.5 h-3.5 text-slate-500" /> Note Category
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {(Object.keys(NOTE_CATEGORIES) as NoteCategory[]).map((catKey) => {
                const conf = NOTE_CATEGORIES[catKey];
                const isSelected = category === catKey;
                return (
                  <button
                    key={catKey}
                    type="button"
                    onClick={() => {
                      setCategory(catKey);
                      setTag(conf.label);
                    }}
                    className={`py-1.5 px-1 text-xs font-bold rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-purple-50 text-purple-900 border-purple-400 ring-2 ring-purple-400/20 shadow-2xs'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span className="text-sm">{conf.emoji}</span>
                    <span className="text-[11px] truncate">{conf.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Note Title (Required) */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
              Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              autoFocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (titleError && e.target.value.trim()) setTitleError(false);
              }}
              placeholder="e.g. Learn better typography or Reduce phone screen time"
              className={`w-full px-3.5 py-2.5 bg-slate-50 text-slate-900 placeholder-slate-400 border rounded-xl text-sm focus:outline-none transition-all ${
                titleError
                  ? 'border-rose-500 ring-2 ring-rose-500/20'
                  : 'border-slate-300 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:bg-white'
              }`}
            />
            {titleError && (
              <p className="flex items-center gap-1 text-xs text-rose-600 mt-1.5 font-medium">
                <AlertCircle className="w-3.5 h-3.5" /> Title is required
              </p>
            )}
          </div>

          {/* Note Content (Multiline) */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
              Content / Thought
            </label>
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Capture details, thoughts, observations, or raw ideas..."
              className="w-full px-3.5 py-2.5 bg-slate-50 text-slate-900 placeholder-slate-400 border border-slate-300 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:bg-white rounded-xl text-sm focus:outline-none transition-all resize-y min-h-[90px]"
            />
          </div>

          {/* Color Selection Palette */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-slate-500" /> Sticky Color
            </label>
            <div className="flex items-center gap-2.5 flex-wrap">
              {(Object.keys(NOTE_COLORS) as NoteColor[]).map((cKey) => {
                const conf = NOTE_COLORS[cKey];
                const isSelected = color === cKey;
                return (
                  <button
                    key={cKey}
                    type="button"
                    onClick={() => setColor(cKey)}
                    title={conf.label}
                    className={`group relative flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                      conf.cardBg
                    } ${conf.cardBorder} ${
                      isSelected
                        ? `ring-2 ${conf.swatchRing} font-bold shadow-xs scale-105`
                        : 'hover:scale-102 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <span
                      className={`w-3 h-3 rounded-full border border-black/10 ${conf.swatchBg}`}
                    />
                    <span className="capitalize text-slate-800">{conf.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tags Section */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2 flex items-center gap-1.5">
              <TagIcon className="w-3.5 h-3.5 text-slate-500" /> Category / Tag
            </label>

            <div className="flex items-center gap-1.5 flex-wrap mb-2">
              {PRESET_TAGS.map((preset) => {
                const isSelected = !isCustomTag && tag === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setIsCustomTag(false);
                      setTag(preset);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-purple-600 text-white font-semibold shadow-2xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200/80'
                    }`}
                  >
                    #{preset}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setIsCustomTag(true)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  isCustomTag
                    ? 'bg-purple-600 text-white font-semibold shadow-2xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200/80'
                }`}
              >
                + Custom Tag
              </button>
            </div>

            {isCustomTag && (
              <input
                type="text"
                value={customTagInput}
                onChange={(e) => setCustomTagInput(e.target.value)}
                placeholder="Type custom tag name..."
                className="w-full px-3 py-1.5 bg-slate-50 text-slate-900 placeholder-slate-400 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-purple-500 mt-1.5"
              />
            )}
          </div>

          {/* Priority & Pin Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            {/* Priority Selector */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                Priority
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['low', 'medium', 'high'] as NotePriority[]).map((p) => {
                  const isSelected = priority === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriority(p)}
                      className={`py-1.5 text-xs font-semibold rounded-lg capitalize border transition-all cursor-pointer ${
                        isSelected
                          ? p === 'high'
                            ? 'bg-rose-50 text-rose-700 border-rose-400 shadow-xs'
                            : p === 'medium'
                            ? 'bg-amber-50 text-amber-800 border-amber-400 shadow-xs'
                            : 'bg-slate-100 text-slate-800 border-slate-400 shadow-xs'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pin Toggle Checkbox */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                Pin to Top
              </label>
              <button
                type="button"
                onClick={() => setPinned(!pinned)}
                className={`w-full py-1.5 px-3 rounded-lg border flex items-center justify-center gap-2 text-xs font-semibold transition-all cursor-pointer ${
                  pinned
                    ? 'bg-amber-50 text-amber-900 border-amber-300 shadow-2xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Pin
                  className={`w-3.5 h-3.5 ${
                    pinned ? 'fill-amber-600 text-amber-700 rotate-45' : 'text-slate-400'
                  }`}
                />
                <span>{pinned ? 'Pinned to Top' : 'Not Pinned'}</span>
              </button>
            </div>
          </div>

          {/* Footer Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
            <div className="flex items-center gap-2 flex-wrap">
              {isEditing && onDelete && initialNote && (
                <button
                  type="button"
                  onClick={() => onDelete(initialNote.id)}
                  className="px-3.5 py-2 text-xs font-bold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-300 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Trash2 className="w-4 h-4" /> Delete
                </button>
              )}

              {/* Send to Phone (Telegram) */}
              <button
                type="button"
                onClick={handleSendToPhone}
                disabled={isSendingToPhone || !title.trim()}
                title="Send this note to your phone via Telegram"
                className="px-3.5 py-2 text-xs font-bold text-purple-700 hover:text-purple-800 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                <Smartphone className="w-3.5 h-3.5 text-purple-600" />
                <span>{isSendingToPhone ? 'Sending...' : 'Send to Phone'}</span>
              </button>
            </div>

            {/* Inline Phone Status message */}
            {phoneStatus && (
              <div
                className={`w-full text-xs font-medium px-3 py-1.5 rounded-lg flex items-center gap-1.5 ${
                  phoneStatus.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}
              >
                {phoneStatus.type === 'success' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                )}
                <span>{phoneStatus.message}</span>
              </div>
            )}

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl border border-slate-200 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 rounded-xl shadow-sm hover:shadow-md active:scale-95 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <span>{isEditing ? 'Save Note' : 'Create Note'}</span>
                <kbd className="hidden sm:inline-block px-1 py-0.2 text-[9px] font-mono bg-white/20 text-white rounded">
                  Ctrl+↵
                </kbd>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
