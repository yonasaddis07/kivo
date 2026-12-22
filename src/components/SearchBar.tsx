import React from 'react';
import { Search, X, Tag as TagIcon, Star, AlertCircle } from 'lucide-react';
import { PriorityFilter } from '../types/task';

interface SearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  priorityFilter: PriorityFilter;
  onPriorityFilterChange: (priority: PriorityFilter) => void;
  onlyToday?: boolean;
  onToggleOnlyToday?: () => void;
  todayCount?: number;
  onlyOverdue?: boolean;
  onToggleOnlyOverdue?: () => void;
  overdueCount?: number;
  selectedTag?: string | null;
  onTagChange?: (tag: string | null) => void;
  availableTags?: string[];
  searchInputRef: React.RefObject<HTMLInputElement | null>;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  searchQuery,
  onSearchChange,
  priorityFilter,
  onPriorityFilterChange,
  onlyToday = false,
  onToggleOnlyToday,
  todayCount = 0,
  onlyOverdue = false,
  onToggleOnlyOverdue,
  overdueCount = 0,
  selectedTag,
  onTagChange,
  availableTags = [],
  searchInputRef,
}) => {
  const filterOptions: { id: PriorityFilter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'high', label: 'High' },
    { id: 'medium', label: 'Medium' },
    { id: 'low', label: 'Low' },
  ];

  return (
    <section aria-label="Task filters" className="space-y-2 py-2 shrink-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        {/* Search Input Box */}
        <div className="relative flex-1 max-w-xl">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search tasks"
            placeholder="Search tasks or #tags…"
            className="w-full pl-9 pr-9 py-2 min-h-[40px] bg-slate-50/80 border border-slate-200 focus:bg-white focus:border-violet-500 rounded-xl text-base sm:text-sm text-slate-950 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-violet-500/10 transition-all shadow-inner"
          />
          {searchQuery ? (
            <button
              aria-label="Clear search"
              onClick={() => onSearchChange('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <div className="absolute inset-y-0 right-0 pr-3 hidden sm:flex items-center pointer-events-none">
              <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-bold text-slate-400 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded">
                /
              </kbd>
            </div>
          )}
        </div>

        {/* Priority & Impact Filters */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none flex-nowrap shrink-0">
          {/* Today Focus Quick Filter */}
          {onToggleOnlyToday && (
            <button
              type="button"
              onClick={onToggleOnlyToday}
              title="Filter to Today's pinned tasks"
              aria-pressed={onlyToday}
              className={`flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl text-xs font-bold border transition-all cursor-pointer whitespace-nowrap shrink-0 active:scale-95 ${
                onlyToday
                  ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border-amber-400 ring-1 ring-amber-400/40 shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-amber-50/60 hover:text-amber-800'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${onlyToday ? 'text-amber-500 fill-amber-400' : 'text-amber-500'}`} />
              <span>Today{todayCount > 0 ? ` (${todayCount})` : ''}</span>
            </button>
          )}

          {/* Overdue Quick Filter */}
          {onToggleOnlyOverdue && overdueCount > 0 && (
            <button
              type="button"
              onClick={onToggleOnlyOverdue}
              title="Filter to overdue tasks"
              aria-pressed={onlyOverdue}
              className={`flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl text-xs font-bold border transition-all cursor-pointer whitespace-nowrap shrink-0 active:scale-95 ${
                onlyOverdue
                  ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200 border-rose-400 ring-1 ring-rose-400/40 shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/60 hover:bg-rose-50/60'
              }`}
            >
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Overdue ({overdueCount})</span>
            </button>
          )}
          {/* Priority Filters */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-xs font-bold text-slate-500 mr-0.5 uppercase tracking-wider hidden md:inline">
              Priority:
            </span>
            <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200/80 min-h-[38px] items-center">
              {filterOptions.map((opt) => {
                const isActive = priorityFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    aria-pressed={isActive}
                    onClick={() => onPriorityFilterChange(opt.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer active:scale-95 ${
                      isActive
                        ? 'bg-white text-slate-900 font-bold shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Tag Filter Chips */}
      {availableTags.length > 0 && onTagChange && (
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
          <span className="text-xs font-bold text-slate-500 mr-1 uppercase tracking-wider flex items-center gap-1 shrink-0">
            <TagIcon className="w-3 h-3 text-slate-400" />
            Tags:
          </span>
          <button
            onClick={() => onTagChange(null)}
            aria-pressed={!selectedTag}
            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-all whitespace-nowrap cursor-pointer shrink-0 ${
              !selectedTag
                ? 'bg-slate-800 text-white shadow-2xs'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200/80'
            }`}
          >
            All
          </button>
          {availableTags.map((tag) => {
            const isTagActive = selectedTag === tag;
            return (
              <button
                key={tag}
                aria-pressed={isTagActive}
                onClick={() => onTagChange(isTagActive ? null : tag)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                  isTagActive
                    ? 'bg-purple-600 text-white shadow-2xs font-semibold'
                    : 'bg-white text-slate-600 hover:bg-purple-50 hover:text-purple-800 hover:border-purple-200 border border-slate-200/80 shadow-2xs'
                }`}
              >
                #{tag}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};
