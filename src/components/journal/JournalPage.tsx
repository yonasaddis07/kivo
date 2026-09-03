import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  X,
  Calendar,
  Sparkles,
  Heart,
  Award,
  Pin,
  Tag as TagIcon,
  Trash2,
  Edit,
  ArrowRight,
} from 'lucide-react';
import {
  JournalEntry,
  JournalMood,
  JournalStats,
  JOURNAL_MOODS,
  JOURNAL_PROMPTS,
} from '../../types/journal';

interface JournalPageProps {
  entries: JournalEntry[];
  stats: JournalStats;
  onNewEntry: (templateId?: string, prompt?: string) => void;
  onOpenEntry: (entry: JournalEntry) => void;
  onEditEntry: (entry: JournalEntry) => void;
  onDeleteEntry: (id: string) => void;
  onTogglePin: (id: string) => void;
}

export const JournalPage: React.FC<JournalPageProps> = ({
  entries,
  stats,
  onNewEntry,
  onOpenEntry,
  onEditEntry,
  onDeleteEntry,
  onTogglePin,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMoodFilter, setSelectedMoodFilter] = useState<JournalMood | 'all'>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  // Daily Rotating Prompt based on current day
  const dailyPrompt = useMemo(() => {
    const dayOfYear = Math.floor(
      (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 1000 / 60 / 60 / 24
    );
    const index = Math.abs(dayOfYear) % JOURNAL_PROMPTS.length;
    return JOURNAL_PROMPTS[index];
  }, []);

  // Available Tags across all entries
  const availableTags = useMemo(() => {
    const set = new Set<string>();
    entries.forEach((e) => {
      e.tags?.forEach((t) => {
        if (t.trim()) set.add(t.trim());
      });
    });
    return Array.from(set).sort();
  }, [entries]);

  // Filtered Entries
  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        entry.title.toLowerCase().includes(q) ||
        entry.content.toLowerCase().includes(q) ||
        (entry.highlight && entry.highlight.toLowerCase().includes(q)) ||
        (entry.lessonLearned && entry.lessonLearned.toLowerCase().includes(q)) ||
        entry.tags.some((t) => t.toLowerCase().includes(q)) ||
        entry.gratitude?.some((g) => g.toLowerCase().includes(q));

      const matchesMood = selectedMoodFilter === 'all' || entry.mood === selectedMoodFilter;
      const matchesTag = !selectedTag || entry.tags.includes(selectedTag);

      return matchesSearch && matchesMood && matchesTag;
    });
  }, [entries, searchQuery, selectedMoodFilter, selectedTag]);

  // Pinned vs Regular entries
  const pinnedEntries = useMemo(() => {
    return filteredEntries.filter((e) => e.pinned);
  }, [filteredEntries]);

  const regularEntries = useMemo(() => {
    return filteredEntries.filter((e) => !e.pinned);
  }, [filteredEntries]);

  // Check if today already has an entry
  const todayStr = new Date().toISOString().split('T')[0];
  const hasEntryToday = useMemo(() => {
    return entries.some((e) => e.date === todayStr);
  }, [entries, todayStr]);

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-16">
      {/* 1. Header & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/80 backdrop-blur-md p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <span className="text-2xl">📓</span>
            <h1 className="text-2xl font-black tracking-tight text-slate-900">
              Daily Journal & Mindset
            </h1>
          </div>
          <p className="text-xs font-medium text-slate-500">
            Cultivate clarity, reflect on wins, capture insights, and maintain unstoppable momentum.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Quick Morning Template */}
          <button
            onClick={() => onNewEntry('morning-clarity')}
            className="px-3.5 py-2 rounded-2xl text-xs font-bold bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100 transition-all cursor-pointer shadow-2xs flex items-center gap-1.5"
          >
            <span>🌅</span>
            <span>Morning Clarity</span>
          </button>

          {/* Quick Evening Template */}
          <button
            onClick={() => onNewEntry('evening-reflection')}
            className="px-3.5 py-2 rounded-2xl text-xs font-bold bg-indigo-50 text-indigo-900 border border-indigo-300 hover:bg-indigo-100 transition-all cursor-pointer shadow-2xs flex items-center gap-1.5"
          >
            <span>🌙</span>
            <span>Evening Reflection</span>
          </button>

          {/* Main New Entry Button */}
          <button
            onClick={() => onNewEntry()}
            className="px-4 py-2 rounded-2xl text-xs font-black text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 transition-all shadow-sm hover:shadow-md cursor-pointer flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Write Entry</span>
          </button>
        </div>
      </div>

      {/* 2. Key Metrics & Daily Streak Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Streak */}
        <div className="bg-white border border-slate-200/80 p-4 rounded-2xl shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center text-xl shrink-0 shadow-2xs">
            🔥
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Current Streak</div>
            <div className="text-xl font-black text-slate-900 leading-tight">
              {stats.currentStreak} <span className="text-xs font-normal text-slate-500">days</span>
            </div>
            {stats.longestStreak > 0 && (
              <div className="text-[10px] text-amber-700 font-semibold mt-0.5">Best: {stats.longestStreak} days</div>
            )}
          </div>
        </div>

        {/* Total Entries */}
        <div className="bg-white border border-slate-200/80 p-4 rounded-2xl shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center text-xl shrink-0 shadow-2xs">
            📚
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Entries</div>
            <div className="text-xl font-black text-slate-900 leading-tight">
              {stats.totalEntries} <span className="text-xs font-normal text-slate-500">logged</span>
            </div>
            <div className="text-[10px] text-purple-700 font-semibold mt-0.5">{stats.thisMonthEntries} this month</div>
          </div>
        </div>

        {/* Total Words */}
        <div className="bg-white border border-slate-200/80 p-4 rounded-2xl shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-xl shrink-0 shadow-2xs">
            ✍️
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Words Written</div>
            <div className="text-xl font-black text-slate-900 leading-tight">
              {stats.totalWords.toLocaleString()}
            </div>
            <div className="text-[10px] text-emerald-700 font-semibold mt-0.5">Mental clarity logged</div>
          </div>
        </div>

        {/* Status of Today */}
        <div
          className={`border p-4 rounded-2xl shadow-2xs flex items-center gap-3 ${
            hasEntryToday
              ? 'bg-emerald-50/70 border-emerald-300/80'
              : 'bg-amber-50/70 border-amber-300/80'
          }`}
        >
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center text-xl shrink-0 shadow-2xs ${
              hasEntryToday ? 'bg-emerald-200 text-emerald-900' : 'bg-amber-200 text-amber-900'
            }`}
          >
            {hasEntryToday ? '✅' : '⏳'}
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600">Today's Entry</div>
            <div className="text-sm font-black text-slate-900 leading-tight">
              {hasEntryToday ? 'Logged Today! ✨' : 'Not Logged Yet'}
            </div>
            {!hasEntryToday && (
              <button
                onClick={() => onNewEntry()}
                className="text-[10px] text-purple-700 hover:text-purple-900 font-bold underline mt-0.5 cursor-pointer"
              >
                Write now →
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 3. Daily Inspiration / Prompt Banner */}
      <div className="p-5 bg-gradient-to-r from-purple-50 via-indigo-50/60 to-purple-50 border border-purple-200/80 rounded-3xl shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-[11px] font-black uppercase tracking-wider text-purple-800 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-purple-600" />
            Today's Reflection Prompt
          </div>
          <p className="text-sm font-bold text-slate-800 italic">
            "{dailyPrompt}"
          </p>
        </div>
        <button
          onClick={() => onNewEntry(undefined, dailyPrompt)}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-white text-purple-900 border border-purple-300 hover:bg-purple-100 transition-all cursor-pointer shadow-2xs shrink-0 flex items-center gap-1.5 self-start sm:self-auto"
        >
          <span>Write About This</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 4. Search & Filters Bar */}
      <div className="space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search className="w-3.5 h-3.5" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search entries by title, text, gratitude, insights..."
              className="w-full pl-9 pr-8 py-2 bg-white border border-slate-200 focus:border-purple-500 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all font-medium shadow-2xs"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Mood Filter Buttons */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            <span className="text-[11px] font-bold text-slate-400 mr-1 uppercase tracking-wider hidden md:inline">
              Mood:
            </span>
            <button
              onClick={() => setSelectedMoodFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                selectedMoodFilter === 'all'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              All Moods
            </button>
            {(Object.keys(JOURNAL_MOODS) as JournalMood[]).map((mKey) => {
              const m = JOURNAL_MOODS[mKey];
              const count = stats.moodCounts[mKey] || 0;
              const isSelected = selectedMoodFilter === mKey;
              return (
                <button
                  key={mKey}
                  onClick={() => setSelectedMoodFilter(isSelected ? 'all' : mKey)}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 ${
                    isSelected
                      ? `${m.badgeBg} ${m.badgeText} ${m.badgeBorder} ring-2 ring-purple-400/20 font-bold shadow-2xs`
                      : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
                  }`}
                >
                  <span>{m.emoji}</span>
                  <span className="hidden sm:inline">{m.label}</span>
                  {count > 0 && <span className="text-[10px] opacity-70">({count})</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tag Filters */}
        {availableTags.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-1">
            <TagIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <button
              onClick={() => setSelectedTag(null)}
              className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                !selectedTag
                  ? 'bg-purple-700 text-white shadow-2xs'
                  : 'bg-white text-slate-600 hover:bg-purple-50 border border-slate-200'
              }`}
            >
              All Tags
            </button>
            {availableTags.map((tag) => (
              <button
                key={tag}
                onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                  selectedTag === tag
                    ? 'bg-purple-600 text-white shadow-2xs font-bold'
                    : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
                }`}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 5. Entries Grid / Timeline */}
      {filteredEntries.length === 0 ? (
        /* Empty State */
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200/80 shadow-2xs space-y-4 max-w-lg mx-auto my-8">
          <div className="w-16 h-16 rounded-3xl bg-purple-50 border border-purple-200 flex items-center justify-center text-3xl mx-auto shadow-2xs">
            ✍️
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-900">
              {searchQuery || selectedMoodFilter !== 'all' || selectedTag
                ? 'No matching journal reflections'
                : 'Your Journal is Empty'}
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {searchQuery || selectedMoodFilter !== 'all' || selectedTag
                ? 'Try clearing your search query or filters.'
                : 'Start your daily reflection ritual to record your lessons, gratitude, and wins.'}
            </p>
          </div>

          <div className="flex items-center justify-center gap-2 pt-2">
            {searchQuery || selectedMoodFilter !== 'all' || selectedTag ? (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedMoodFilter('all');
                  setSelectedTag(null);
                }}
                className="px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            ) : (
              <button
                onClick={() => onNewEntry()}
                className="px-5 py-2.5 text-xs font-black text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 rounded-2xl transition-all shadow-md cursor-pointer flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Write First Reflection</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Pinned Entries Section */}
          {pinnedEntries.length > 0 && (
            <div className="space-y-3">
              <div className="text-xs font-black uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                <Pin className="w-3.5 h-3.5 fill-amber-600 text-amber-600" />
                Pinned Reflections ({pinnedEntries.length})
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pinnedEntries.map((entry) => (
                  <JournalCard
                    key={entry.id}
                    entry={entry}
                    onOpen={() => onOpenEntry(entry)}
                    onEdit={() => onEditEntry(entry)}
                    onDelete={() => onDeleteEntry(entry.id)}
                    onTogglePin={() => onTogglePin(entry.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Regular Entries Section */}
          {regularEntries.length > 0 && (
            <div className="space-y-3">
              {pinnedEntries.length > 0 && (
                <div className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5 pt-2">
                  <Calendar className="w-3.5 h-3.5" />
                  Timeline ({regularEntries.length})
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {regularEntries.map((entry) => (
                  <JournalCard
                    key={entry.id}
                    entry={entry}
                    onOpen={() => onOpenEntry(entry)}
                    onEdit={() => onEditEntry(entry)}
                    onDelete={() => onDeleteEntry(entry.id)}
                    onTogglePin={() => onTogglePin(entry.id)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Journal Card Component
interface JournalCardProps {
  entry: JournalEntry;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onTogglePin: () => void;
}

const JournalCard: React.FC<JournalCardProps> = ({
  entry,
  onOpen,
  onEdit,
  onDelete,
  onTogglePin,
}) => {
  const moodConfig = JOURNAL_MOODS[entry.mood] || JOURNAL_MOODS.good;

  return (
    <div
      onClick={onOpen}
      className={`group relative bg-white border rounded-3xl p-5 transition-all duration-200 shadow-2xs hover:shadow-md hover:border-slate-300 cursor-pointer flex flex-col justify-between ${
        entry.pinned
          ? 'border-amber-300/90 bg-amber-50/20 ring-1 ring-amber-300/40'
          : 'border-slate-200/80'
      }`}
    >
      <div className="space-y-3">
        {/* Card Header: Date, Mood & Pin */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border shadow-2xs ${moodConfig.badgeBg} ${moodConfig.badgeText} ${moodConfig.badgeBorder}`}
            >
              <span>{moodConfig.emoji}</span>
              <span>{moodConfig.label}</span>
            </span>

            <span className="text-xs font-bold text-slate-500 font-mono flex items-center gap-1">
              <Calendar className="w-3 h-3 text-slate-400" />
              {entry.date}
            </span>

            {entry.energyLevel && (
              <span className="text-xs text-amber-700 font-bold" title={`Energy: ${entry.energyLevel}/5`}>
                {'⚡'.repeat(entry.energyLevel)}
              </span>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onTogglePin();
              }}
              title={entry.pinned ? 'Unpin' : 'Pin'}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                entry.pinned
                  ? 'text-amber-600 bg-amber-100 hover:bg-amber-200'
                  : 'text-slate-300 hover:text-amber-600 hover:bg-amber-50'
              }`}
            >
              <Pin className={`w-3.5 h-3.5 ${entry.pinned ? 'fill-amber-600' : ''}`} />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              title="Edit"
              className="p-1.5 text-slate-300 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors cursor-pointer"
            >
              <Edit className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (window.confirm('Delete this reflection?')) {
                  onDelete();
                }
              }}
              title="Delete"
              className="p-1.5 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Title */}
        <h3 className="text-sm font-black text-slate-900 group-hover:text-purple-900 transition-colors leading-snug">
          {entry.title}
        </h3>

        {/* Highlight Callout if any */}
        {entry.highlight && (
          <div className="p-2.5 bg-amber-50/80 border border-amber-200/70 rounded-xl text-xs text-amber-950 font-medium flex items-start gap-1.5">
            <Award className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
            <span className="line-clamp-2">"{entry.highlight}"</span>
          </div>
        )}

        {/* Gratitude snippet */}
        {entry.gratitude && entry.gratitude.length > 0 && !entry.highlight && (
          <div className="p-2.5 bg-rose-50/50 border border-rose-200/60 rounded-xl text-xs text-rose-950 flex items-start gap-1.5">
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 shrink-0 mt-0.5" />
            <span className="line-clamp-1 truncate">
              {entry.gratitude[0]}
              {entry.gratitude.length > 1 && ` (+${entry.gratitude.length - 1} more)`}
            </span>
          </div>
        )}

        {/* Content excerpt */}
        {entry.content && (
          <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed font-sans font-normal">
            {entry.content}
          </p>
        )}
      </div>

      {/* Card Footer: Tags & Word Count */}
      <div className="flex items-center justify-between gap-2 pt-3 mt-3 border-t border-slate-100">
        <div className="flex items-center gap-1.5 flex-wrap">
          {entry.tags.slice(0, 3).map((t) => (
            <span
              key={t}
              className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200/80"
            >
              #{t}
            </span>
          ))}
          {entry.tags.length > 3 && (
            <span className="text-[10px] text-slate-400 font-semibold">
              +{entry.tags.length - 3}
            </span>
          )}
        </div>

        <span className="text-[10px] font-mono text-slate-400 shrink-0">
          {entry.wordCount || 0} words
        </span>
      </div>
    </div>
  );
};
