import React from 'react';
import { Search, X, Tag as TagIcon, Flame } from 'lucide-react';
import { PriorityFilter, ImpactFilter } from '../types/task';

interface SearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  priorityFilter: PriorityFilter;
  onPriorityFilterChange: (priority: PriorityFilter) => void;
  impactFilter?: ImpactFilter;
  onImpactFilterChange?: (impact: ImpactFilter) => void;
  onOpenParetoFocus?: () => void;
  selectedTag?: string | null;
  onTagChange?: (tag: string | null) => void;
  availableTags?: string[];
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  highImpactCount?: number;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  searchQuery,
  onSearchChange,
  priorityFilter,
  onPriorityFilterChange,
  impactFilter = 'all',
  onImpactFilterChange,
  onOpenParetoFocus: _onOpenParetoFocus,
  selectedTag,
  onTagChange,
  availableTags = [],
  searchInputRef,
  highImpactCount: _highImpactCount,
}) => {
  const filterOptions: { id: PriorityFilter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'high', label: 'High' },
    { id: 'medium', label: 'Medium' },
    { id: 'low', label: 'Low' },
  ];

  return (
    <div className="space-y-1.5 py-1">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        {/* Search Input Box */}
        <div className="relative flex-1 max-w-md">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Search className="w-3.5 h-3.5" />
          </div>
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search tasks by title, description, or tag..."
            className="w-full pl-9 pr-8 py-2 bg-white border border-slate-200/90 focus:border-purple-500 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all font-normal shadow-2xs"
          />
          {searchQuery ? (
            <button
              onClick={() => onSearchChange('')}
              className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center pointer-events-none">
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-slate-50 border border-slate-200 rounded">
                /
              </kbd>
            </div>
          )}
        </div>

        {/* Priority & Impact Filters */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none flex-wrap sm:flex-nowrap">
          {/* Impact Quick Filter (High only toggle) */}
          {onImpactFilterChange && (
            <button
              type="button"
              onClick={() => onImpactFilterChange(impactFilter === 'high' ? 'all' : 'high')}
              title="Filter to high impact tasks only"
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer whitespace-nowrap shadow-2xs shrink-0 ${
                impactFilter === 'high'
                  ? 'bg-amber-100 text-amber-900 border-amber-400 ring-1 ring-amber-400/40'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-amber-50/50 hover:text-amber-800'
              }`}
            >
              <Flame className={`w-3 h-3 ${impactFilter === 'high' ? 'text-amber-600 fill-amber-500' : 'text-slate-400'}`} />
              <span>High Impact</span>
            </button>
          )}

          {/* Priority Filters */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-medium text-slate-400 mr-0.5 uppercase tracking-wider hidden md:inline">
              Priority:
            </span>
            <div className="inline-flex p-0.5 bg-slate-100/90 rounded-lg border border-slate-200/60">
              {filterOptions.map((opt) => {
                const isActive = priorityFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => onPriorityFilterChange(opt.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-white text-slate-900 font-semibold shadow-2xs'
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
          <span className="text-[11px] font-medium text-slate-400 mr-0.5 uppercase tracking-wider flex items-center gap-1 shrink-0">
            <TagIcon className="w-3 h-3 text-slate-400" />
            Tags:
          </span>
          <button
            onClick={() => onTagChange(null)}
            className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-all whitespace-nowrap cursor-pointer shrink-0 ${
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
                onClick={() => onTagChange(isTagActive ? null : tag)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-all whitespace-nowrap cursor-pointer shrink-0 ${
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
    </div>
  );
};

