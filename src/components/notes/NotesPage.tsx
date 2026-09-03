import React, { useState, useMemo } from 'react';
import { Note, NotePriority, NoteSortOption, PRESET_TAGS } from '../../types/note';
import { NoteCard } from './NoteCard';
import {
  Search,
  X,
  Plus,
  Pin,
  ArrowUpDown,
  Filter,
  Layers,
} from 'lucide-react';

interface NotesPageProps {
  notes: Note[];
  onNewNote: () => void;
  onEditNote: (note: Note) => void;
  onDeleteNote: (id: string) => void;
  onTogglePinNote: (id: string) => void;
  onConvertToTask: (note: Note) => void;
}

export const NotesPage: React.FC<NotesPageProps> = ({
  notes,
  onNewNote,
  onEditNote,
  onDeleteNote,
  onTogglePinNote,
  onConvertToTask,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [priorityFilter, setPriorityFilter] = useState<'all' | NotePriority>('all');
  const [onlyPinned, setOnlyPinned] = useState(false);
  const [sortBy, setSortBy] = useState<NoteSortOption>('pinned-updated');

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
  }, [notes, onlyPinned, searchQuery, selectedTag, priorityFilter]);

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
    setOnlyPinned(false);
  };

  const hasActiveFilters =
    Boolean(searchQuery) || Boolean(selectedTag) || priorityFilter !== 'all' || onlyPinned;

  return (
    <div className="space-y-5 pb-12">
      {/* Top Filter & Action Bar */}
      <div className="bg-white/80 backdrop-blur-xs border border-slate-200/90 rounded-2xl p-4 shadow-2xs space-y-3.5">
        {/* Row 1: Search, Sort & + New Note button */}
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
              className="w-full pl-9.5 pr-8 py-2 bg-slate-50 border border-slate-200 focus:border-purple-500 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all shadow-2xs focus:bg-white"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Right Controls (Sort + New Note) */}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            {/* Sort Selector */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-xl text-xs text-slate-700">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as NoteSortOption)}
                className="bg-transparent text-xs text-slate-800 font-medium focus:outline-none cursor-pointer pr-1"
              >
                <option value="pinned-updated">Pinned First (Recent)</option>
                <option value="updated-desc">Recently Updated</option>
                <option value="created-desc">Newest First</option>
                <option value="created-asc">Oldest First</option>
                <option value="priority">Priority (High to Low)</option>
              </select>
            </div>

            {/* + New Note Primary Action */}
            <button
              onClick={onNewNote}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 active:scale-95 rounded-xl shadow-xs hover:shadow transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>New Note</span>
            </button>
          </div>
        </div>

        {/* Row 2: Tag Pills & Priority Filters */}
        <div className="flex items-center justify-between gap-3 flex-wrap pt-1 border-t border-slate-100">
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
                  ? 'bg-slate-800 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200/80'
              }`}
            >
              All ({notes.length})
            </button>

            {/* Pinned Quick Filter */}
            <button
              onClick={() => setOnlyPinned(!onlyPinned)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                onlyPinned
                  ? 'bg-amber-500 text-white shadow-2xs font-semibold'
                  : 'bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200'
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
                  onClick={() => {
                    setSelectedTag(isActive ? null : tag);
                    setOnlyPinned(false);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-purple-600 text-white font-semibold shadow-2xs'
                      : 'bg-slate-50 text-slate-600 hover:bg-purple-50 hover:text-purple-900 border border-slate-200/80'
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
            <div className="inline-flex p-0.5 bg-slate-100 rounded-lg border border-slate-200/70">
              {(['all', 'high', 'medium', 'low'] as const).map((p) => {
                const isActive = priorityFilter === p;
                return (
                  <button
                    key={p}
                    onClick={() => setPriorityFilter(p)}
                    className={`px-2.5 py-0.5 rounded-md text-[11px] font-medium capitalize transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Zero Notes - Initial Empty State */}
      {notes.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 px-4 bg-white border border-dashed border-slate-300 rounded-2xl text-center space-y-4 shadow-2xs">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-3xl shadow-xs">
            📝
          </div>
          <div className="max-w-md space-y-1">
            <h3 className="text-lg font-bold text-slate-900">No notes yet</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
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
        <div className="flex flex-col items-center justify-center py-12 px-4 bg-white border border-slate-200 rounded-2xl text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">No notes found</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              No sticky notes match your current search or filter criteria.
            </p>
          </div>
          {hasActiveFilters && (
            <button
              onClick={clearAllFilters}
              className="px-3.5 py-1.5 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-xl transition-colors cursor-pointer"
            >
              Clear All Filters
            </button>
          )}
        </div>
      ) : (
        /* Responsive Digital Sticky Notes Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {sortedNotes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onEdit={onEditNote}
              onDelete={onDeleteNote}
              onTogglePin={onTogglePinNote}
              onConvertToTask={onConvertToTask}
            />
          ))}
        </div>
      )}
    </div>
  );
};
