import React, { useState, useMemo } from 'react';
import { Note, NoteColor, NOTE_COLORS, NotePriority, NoteSortOption, PRESET_TAGS } from '../../types/note';
import { NoteCard } from './NoteCard';
import {
  Search,
  X,
  Plus,
  Pin,
  ArrowUpDown,
  Filter,
  Palette,
  Layers,
  StickyNote,
  LayoutGrid,
  List,
  Sparkles,
} from 'lucide-react';

interface NotesPageProps {
  notes: Note[];
  onNewNote: () => void;
  onQuickCreateNote?: (title: string, color: NoteColor) => void;
  onOpenNote: (note: Note) => void;
  onEditNote: (note: Note) => void;
  onDeleteNote: (id: string) => void;
  onTogglePinNote: (id: string) => void;
  onToggleBoldNote?: (id: string) => void;
  onConvertToTask: (note: Note) => void;
}

export const NotesPage: React.FC<NotesPageProps> = ({
  notes,
  onNewNote,
  onQuickCreateNote,
  onOpenNote,
  onEditNote,
  onDeleteNote,
  onTogglePinNote,
  onToggleBoldNote,
  onConvertToTask,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [priorityFilter, setPriorityFilter] = useState<'all' | NotePriority>('all');
  const [colorFilter, setColorFilter] = useState<'all' | NoteColor>('all');
  const [onlyPinned, setOnlyPinned] = useState(false);
  const [sortBy, setSortBy] = useState<NoteSortOption>('pinned-updated');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [quickText, setQuickText] = useState('');
  const [quickColor, setQuickColor] = useState<NoteColor>('yellow');

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickText.trim();
    if (!trimmed || !onQuickCreateNote) return;
    onQuickCreateNote(trimmed, quickColor);
    setQuickText('');
  };

  // Extract all unique tags present across existing notes + standard presets
  const availableTags = useMemo(() => {
    const set = new Set<string>(PRESET_TAGS);
    notes.forEach((n) => {
      if (n.tag && n.tag.trim()) set.add(n.tag.trim());
    });
    return Array.from(set);
  }, [notes]);

  // Filter notes
  const filteredNotes = useMemo(() => {
    return notes.filter((note) => {
      // Pinned filter
      if (onlyPinned && !note.pinned) return false;

      // Color filter
      if (colorFilter !== 'all' && note.color !== colorFilter) return false;

      // Search match (title, content, tag)
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        note.title.toLowerCase().includes(q) ||
        note.content.toLowerCase().includes(q) ||
        note.tag.toLowerCase().includes(q);

      if (!matchesSearch) return false;

      // Tag filter
      if (selectedTag && note.tag.toLowerCase() !== selectedTag.toLowerCase()) {
        return false;
      }

      // Priority filter
      if (priorityFilter !== 'all' && note.priority !== priorityFilter) {
        return false;
      }

      return true;
    });
  }, [notes, onlyPinned, colorFilter, searchQuery, selectedTag, priorityFilter]);

  // Sort notes
  const sortedNotes = useMemo(() => {
    const priorityWeight: Record<NotePriority, number> = {
      high: 3,
      medium: 2,
      low: 1,
    };

    return [...filteredNotes].sort((a, b) => {
      switch (sortBy) {
        case 'pinned-updated': {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return b.updatedAt - a.updatedAt;
        }
        case 'updated-desc': {
          return b.updatedAt - a.updatedAt;
        }
        case 'created-desc': {
          return b.createdAt - a.createdAt;
        }
        case 'created-asc': {
          return a.createdAt - b.createdAt;
        }
        case 'priority': {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return priorityWeight[b.priority] - priorityWeight[a.priority];
        }
        default:
          return 0;
      }
    });
  }, [filteredNotes, sortBy]);

  const clearAllFilters = () => {
    setSearchQuery('');
    setSelectedTag(null);
    setPriorityFilter('all');
    setColorFilter('all');
    setOnlyPinned(false);
  };

  const hasActiveFilters =
    Boolean(searchQuery) || Boolean(selectedTag) || priorityFilter !== 'all' || colorFilter !== 'all' || onlyPinned;

  return (
    <div className="notes-studio studio-page max-w-7xl mx-auto space-y-5 animate-in fade-in duration-200 pb-20">
      {/* Hero Header (2026 Liquid Glass) */}
      <div className="studio-heading glass-panel rounded-3xl p-5 sm:p-6 relative overflow-hidden space-y-4">
        <div className="absolute -top-16 right-0 w-80 h-80 bg-gradient-to-bl from-amber-300/25 via-purple-400/20 to-transparent rounded-full pointer-events-none blur-3xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-amber-500/12 text-amber-800 dark:text-amber-300 border border-amber-400/30 mb-2">
              <StickyNote className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Digital Sticky Notes</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Quick <span className="purple-gradient-text">Notes</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Capture ideas, reminders, and reflections in crisp frosted color cards.
            </p>
          </div>

          {/* Quick Stats & Action Button */}
          <div className="flex items-center gap-3 shrink-0 flex-wrap">
            <div className="glass-subcard flex items-center gap-2 p-2 rounded-2xl text-xs">
              <div className="px-2.5 py-0.5 text-center">
                <div className="text-[10px] uppercase font-bold text-slate-400">Total</div>
                <div className="font-extrabold text-slate-900 dark:text-white font-mono text-sm">{notes.length}</div>
              </div>
              <div className="h-6 w-px bg-slate-300/50 dark:bg-white/10" />
              <div className="px-2.5 py-0.5 text-center">
                <div className="text-[10px] uppercase font-bold text-violet-500">Pinned</div>
                <div className="font-extrabold text-violet-700 dark:text-violet-400 font-mono text-sm">{notes.filter(n => n.pinned).length}</div>
              </div>
              <div className="h-6 w-px bg-slate-300/50 dark:bg-white/10" />
              <div className="px-2.5 py-0.5 text-center">
                <div className="text-[10px] uppercase font-bold text-slate-400">Tags</div>
                <div className="font-extrabold text-slate-900 dark:text-white font-mono text-sm">{availableTags.length}</div>
              </div>
            </div>

            <button
              onClick={onNewNote}
              className="glass-btn-primary flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-2xl cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>New Note</span>
            </button>
          </div>
        </div>

        {/* Inline Quick Note Composer */}
        {onQuickCreateNote && (
          <form
            onSubmit={handleQuickAddSubmit}
            className="relative z-10 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 p-2 rounded-2xl glass-subcard"
          >
            <div className="flex items-center gap-1.5 flex-1 min-w-0 px-2">
              <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
              <input
                type="text"
                value={quickText}
                onChange={(e) => setQuickText(e.target.value)}
                placeholder="Jot a quick idea and press Enter…"
                className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none py-1.5"
              />
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2 px-1">
              <div className="flex items-center gap-1">
                {(Object.keys(NOTE_COLORS) as NoteColor[]).map((cKey) => {
                  const conf = NOTE_COLORS[cKey];
                  const active = quickColor === cKey;
                  return (
                    <button
                      key={cKey}
                      type="button"
                      onClick={() => setQuickColor(cKey)}
                      title={conf.label}
                      aria-label={`Color ${conf.label}`}
                      className={`w-4 h-4 rounded-full transition-transform cursor-pointer ${conf.swatchBg} ${
                        active ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900 scale-110' : 'opacity-65 hover:opacity-100'
                      }`}
                    />
                  );
                })}
              </div>
              <button
                type="submit"
                disabled={!quickText.trim()}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold glass-btn-primary disabled:opacity-40 cursor-pointer shrink-0"
              >
                Add
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Top Filter & Action Bar */}
      <div className="notes-toolbar library-toolbar glass-panel rounded-2xl p-4 space-y-3.5">
        {/* Row 1: Search Box & Sort Selector */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes by title, content, or tag..."
              className="w-full pl-9.5 pr-8 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-purple-500 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all shadow-2xs focus:bg-white dark:focus:bg-slate-900"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Right Controls (View Switcher + Sort Selector) */}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <div className="inline-flex items-center p-0.5 rounded-xl glass-subcard">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                title="Grid view"
                aria-label="Grid view"
                className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                  viewMode === 'grid'
                    ? 'glass-btn-primary'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                title="List view"
                aria-label="List view"
                className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                  viewMode === 'list'
                    ? 'glass-btn-primary'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="glass-subcard flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs text-slate-700 dark:text-slate-300">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as NoteSortOption)}
                className="bg-transparent text-xs text-slate-800 dark:text-slate-200 font-medium focus:outline-none cursor-pointer pr-1"
              >
                <option value="pinned-updated" className="dark:bg-slate-800">Pinned First (Recent)</option>
                <option value="updated-desc" className="dark:bg-slate-800">Recently Updated</option>
                <option value="created-desc" className="dark:bg-slate-800">Newest First</option>
                <option value="created-asc" className="dark:bg-slate-800">Oldest First</option>
                <option value="priority" className="dark:bg-slate-800">Priority (High to Low)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Row 2: Tag Pills & Priority Filters */}
        <div className="flex items-center justify-between gap-3 flex-wrap pt-1 border-t border-slate-100 dark:border-slate-800">
          {/* Tag Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1 mr-1">
              <Filter className="w-3 h-3 text-slate-400" />
              Category:
            </span>

            <button
              onClick={() => {
                setSelectedTag(null);
                setOnlyPinned(false);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                !selectedTag && !onlyPinned
                  ? 'bg-violet-700 text-white shadow-2xs font-semibold'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700/80'
              }`}
            >
              All ({notes.length})
            </button>

            {/* Pinned Quick Filter */}
            <button
              aria-pressed={onlyPinned}
              onClick={() => setOnlyPinned(!onlyPinned)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                onlyPinned
                  ? 'bg-violet-600 text-white shadow-2xs font-semibold'
                  : 'bg-violet-50 dark:bg-violet-950/40 text-violet-900 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/40 border border-violet-200 dark:border-violet-800/60'
              }`}
            >
              <Pin className="w-3 h-3 fill-current rotate-45" />
              <span>Pinned ({notes.filter((n) => n.pinned).length})</span>
            </button>

            {availableTags.map((tag) => {
              const isActive = selectedTag === tag;
              const count = notes.filter((n) => n.tag.toLowerCase() === tag.toLowerCase()).length;
              return (
                <button
                  key={tag}
                  aria-pressed={isActive}
                  onClick={() => {
                    setSelectedTag(isActive ? null : tag);
                    setOnlyPinned(false);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-purple-600 text-white font-semibold shadow-2xs'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-purple-50 dark:hover:bg-purple-950/50 hover:text-purple-900 dark:hover:text-purple-300 border border-slate-200/80 dark:border-slate-700/80'
                  }`}
                >
                  #{tag} {count > 0 && <span className="opacity-70 text-[10px]">({count})</span>}
                </button>
              );
            })}
          </div>

          {/* Priority Quick Filter */}
          <div className="flex items-center gap-1 shrink-0">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mr-1">
              Priority:
            </span>
            <div className="inline-flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200/70 dark:border-slate-700/70">
              {(['all', 'high', 'medium', 'low'] as const).map((p) => {
                const isActive = priorityFilter === p;
                return (
                  <button
                    key={p}
                    aria-pressed={isActive}
                    onClick={() => setPriorityFilter(p)}
                    className={`px-2.5 py-0.5 rounded-md text-[11px] font-medium capitalize transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-2xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Row 3: Color Palette Filter */}
        <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 overflow-x-auto scrollbar-none">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1 mr-0.5 shrink-0">
            <Palette className="w-3 h-3 text-slate-400" />
            Color:
          </span>

          <button
            aria-pressed={colorFilter === 'all'}
            onClick={() => setColorFilter('all')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all whitespace-nowrap cursor-pointer shrink-0 ${
              colorFilter === 'all'
                ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 shadow-2xs font-semibold'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            All Colors
          </button>

          {(Object.keys(NOTE_COLORS) as NoteColor[]).map((cKey) => {
            const conf = NOTE_COLORS[cKey];
            const isSelected = colorFilter === cKey;
            const count = notes.filter((n) => n.color === cKey).length;
            return (
              <button
                key={cKey}
                aria-pressed={isSelected}
                onClick={() => setColorFilter(isSelected ? 'all' : cKey)}
                title={`${conf.label} (${count})`}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all whitespace-nowrap cursor-pointer shrink-0 border ${
                  conf.cardBorder
                } ${
                  isSelected
                    ? `ring-2 ${conf.swatchRing} font-bold ${conf.badgeBg} ${conf.badgeText} shadow-xs scale-102`
                    : 'bg-white/80 dark:bg-slate-800/80 hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 opacity-80 hover:opacity-100'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full ${conf.swatchBg} shadow-2xs shrink-0`} />
                <span>{conf.label.split(' ')[0]}</span>
                {count > 0 && <span className="opacity-60 text-[10px]">({count})</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Zero Notes - Initial Empty State */}
      {notes.length === 0 ? (
        <div className="road-page-surface flex flex-col items-center justify-center py-16 px-4 bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-3xl text-center space-y-4 shadow-2xs">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-3xl shadow-xs">
            📝
          </div>
          <div className="max-w-md space-y-1">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">No notes yet</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Capture your thoughts, ideas, reminders, and things you want to improve without
              cluttering your Kanban workflow.
            </p>
          </div>
          <button
            onClick={onNewNote}
            className="flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 rounded-xl shadow-md shadow-purple-600/20 active:scale-95 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Create Your First Note</span>
          </button>
        </div>
      ) : sortedNotes.length === 0 ? (
        /* Zero Filter/Search Results */
        <div className="road-page-surface flex flex-col items-center justify-center py-12 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl text-center space-y-3 shadow-2xs">
          <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">No notes found</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              No sticky notes match your current search or filter criteria.
            </p>
          </div>
          {hasActiveFilters && (
            <button
              onClick={clearAllFilters}
              className="px-3.5 py-1.5 text-xs font-semibold text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/50 hover:bg-purple-100 dark:hover:bg-purple-900/50 border border-purple-200 dark:border-purple-800 rounded-xl transition-colors cursor-pointer"
            >
              Clear All Filters
            </button>
          )}
        </div>
      ) : (
        /* Responsive Digital Sticky Notes — Pinned section + Others */
        (() => {
          const gridClass =
            viewMode === 'list'
              ? 'flex flex-col gap-2.5'
              : 'studio-note-grid grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5';
          const showSections = sortBy === 'pinned-updated' && !onlyPinned;
          const pinnedList = showSections ? sortedNotes.filter((n) => n.pinned) : [];
          const otherList = showSections ? sortedNotes.filter((n) => !n.pinned) : sortedNotes;

          const renderCards = (items: Note[]) => (
            <div className={gridClass}>
              {items.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  layout={viewMode}
                  onEdit={onEditNote}
                  onOpen={onOpenNote}
                  onDelete={onDeleteNote}
                  onTogglePin={onTogglePinNote}
                  onToggleBold={onToggleBoldNote}
                  onConvertToTask={onConvertToTask}
                />
              ))}
            </div>
          );

          return (
            <div className="space-y-6">
              {pinnedList.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-violet-600 dark:text-violet-400 px-1">
                    <Pin className="w-3.5 h-3.5 fill-current rotate-45" />
                    <span>Pinned ({pinnedList.length})</span>
                  </div>
                  {renderCards(pinnedList)}
                </div>
              )}

              {otherList.length > 0 && (
                <div className="space-y-3">
                  {pinnedList.length > 0 && (
                    <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400 px-1">
                      Other Notes ({otherList.length})
                    </div>
                  )}
                  {renderCards(otherList)}
                </div>
              )}
            </div>
          );
        })()
      )}
    </div>
  );
};
