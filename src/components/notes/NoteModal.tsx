import React, { useState, useEffect, useRef } from 'react';
import { Note, NoteColor, NotePriority, NoteCategory, NOTE_COLORS, NOTE_CATEGORIES, PRESET_TAGS } from '../../types/note';
import { X, Trash2, Pin, Tag as TagIcon, Sparkles, Folder, Bold } from 'lucide-react';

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
    isBold?: boolean;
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
  const [isBold, setIsBold] = useState(false);
  const [titleError, setTitleError] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const contentRef = useRef<HTMLTextAreaElement>(null);

  const boldSelection = () => {
    const field = contentRef.current;
    if (!field) return;
    const { selectionStart: start, selectionEnd: end } = field;
    if (start === end) {
      field.focus();
      return;
    }
    const selected = content.slice(start, end);
    const alreadyBold = selected.startsWith('**') && selected.endsWith('**') && selected.length > 4;
    const wrappedByBold = content.slice(start - 2, start) === '**' && content.slice(end, end + 2) === '**';
    let next: string;
    let nextStart: number;
    let nextEnd: number;
    if (alreadyBold) {
      next = content.slice(0, start) + selected.slice(2, -2) + content.slice(end);
      nextStart = start;
      nextEnd = end - 4;
    } else if (wrappedByBold) {
      next = content.slice(0, start - 2) + selected + content.slice(end + 2);
      nextStart = start - 2;
      nextEnd = end - 2;
    } else {
      next = content.slice(0, start) + `**${selected}**` + content.slice(end);
      nextStart = start + 2;
      nextEnd = end + 2;
    }
    setContent(next);
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(nextStart, nextEnd);
    });
  };

  useEffect(() => {
    setConfirmDelete(false);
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
      setIsBold(Boolean(initialNote.isBold));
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
      setIsBold(false);
    }
    setTitleError(false);
    setShowMore(false);
  }, [initialNote, isOpen]);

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
      isBold,
    });

    onClose();
  };

  const currentColorConfig = NOTE_COLORS[color] || NOTE_COLORS.yellow;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div
        className={`relative w-full sm:max-w-lg bg-white border rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden m-0 sm:my-6 transition-all animate-in fade-in slide-in-from-bottom-6 sm:slide-in-from-bottom-0 sm:zoom-in-95 duration-150 max-h-[92vh] sm:max-h-[88vh] flex flex-col ${currentColorConfig.cardBorder}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Pull Handle */}
        <div className="sm:hidden w-12 h-1 bg-slate-300 rounded-full mx-auto my-2.5 shrink-0" />

        {/* Sticky Accent Bar */}
        <div className={`h-2.5 w-full shrink-0 ${currentColorConfig.swatchBg}`} />

        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 border-b border-slate-200/80 bg-slate-50/70 shrink-0">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className={`w-4 h-4 ${currentColorConfig.accentText}`} />
            {isEditing ? 'Edit Sticky Note' : 'Create Sticky Note'}
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1 overscroll-contain">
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
              placeholder="Give this note a title"
              className={`w-full px-3.5 py-2.5 bg-slate-50 text-slate-900 placeholder-slate-400 border rounded-xl text-sm focus:outline-none transition-all ${titleError ? 'border-rose-500 ring-2 ring-rose-500/20' : 'border-slate-300 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:bg-white'}`}
            />
            {titleError && <p className="text-xs text-rose-600 mt-1.5">Title is required</p>}
          </div>

          {/* Note Content */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">Note</label>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={boldSelection} title="Select text, then click Bold" aria-label="Bold selected text" className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"><Bold className="w-4 h-4" /></button>
            </div>
            <textarea ref={contentRef} rows={5} value={content} onChange={(e) => setContent(e.target.value)} onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); boldSelection(); } }} placeholder="Write your note..." className={`w-full px-3.5 py-2.5 bg-slate-50 placeholder-slate-400 border border-slate-300 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:bg-white rounded-xl text-sm focus:outline-none transition-all resize-y min-h-[120px] ${isBold ? 'font-bold text-slate-950' : 'text-slate-900'}`} />
          </div>

          <div>
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2">Color</span>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(NOTE_COLORS) as NoteColor[]).map((cKey) => <button key={cKey} type="button" onClick={() => setColor(cKey)} title={NOTE_COLORS[cKey].label} aria-label={NOTE_COLORS[cKey].label} aria-pressed={color === cKey} className={`w-8 h-8 rounded-full border-2 ${NOTE_COLORS[cKey].swatchBg} ${color === cKey ? 'ring-2 ring-offset-2 ring-purple-500 border-white' : 'border-white hover:ring-2 hover:ring-slate-300'}`} />)}
            </div>
          </div>

          <button type="button" onClick={() => setShowMore(!showMore)} aria-expanded={showMore} className="text-sm font-medium text-purple-700 hover:text-purple-900">{showMore ? '− Fewer options' : '+ More options'}</button>
          {showMore && <div className="space-y-4 pt-2 border-t border-slate-200">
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

            {/* Display Options: Pin & Bold */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                Display Options
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPinned(!pinned)}
                  className={`py-1.5 px-2 rounded-lg border flex items-center justify-center gap-1.5 text-xs font-semibold transition-all cursor-pointer ${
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
                  <span>{pinned ? 'Pinned' : 'Pin'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsBold(!isBold)}
                  className={`py-1.5 px-2 rounded-lg border flex items-center justify-center gap-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    isBold
                      ? 'bg-purple-600 text-white border-purple-600 shadow-2xs'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Bold className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>{isBold ? 'Bold: On' : 'Bold Text'}</span>
                </button>
              </div>
            </div>
          </div>

          </div>}

          {/* Footer Controls */}
          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-slate-200 mt-2 shrink-0">
            <div className="flex items-center gap-2 flex-wrap">
              {isEditing && onDelete && initialNote && (
                confirmDelete ? (
                  <div className="flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 rounded-xl px-2.5 py-1.5 animate-in fade-in duration-100">
                    <span className="text-xs font-bold text-rose-700 dark:text-rose-300">Delete?</span>
                    <button
                      type="button"
                      onClick={() => {
                        onDelete(initialNote.id);
                        setConfirmDelete(false);
                      }}
                      className="px-2.5 py-1 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-lg cursor-pointer transition-colors"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-2 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="px-3.5 py-2.5 min-h-[38px] text-xs font-bold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-300 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Trash2 className="w-4 h-4" /> Delete
                  </button>
                )
              )}
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 sm:flex-none px-4 py-2.5 min-h-[40px] text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl border border-slate-200 transition-all cursor-pointer flex items-center justify-center"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 sm:flex-none px-5 py-2.5 min-h-[40px] text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 rounded-xl shadow-xs hover:shadow-md active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>{isEditing ? 'Save Note' : 'Create Note'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

