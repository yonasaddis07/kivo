import React, { useState } from 'react';
import { Task } from '../types/task';
import {
  Repeat,
  Plus,
  Check,
  Flame,
  Trash2,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from 'lucide-react';

interface QuickRoutineBarProps {
  tasks: Task[];
  onAddRoutine: (title: string) => Promise<Task | void>;
  onToggleRoutineDone: (task: Task) => void;
  onDeleteRoutine?: (taskId: string) => void;
  onEditRoutine?: (task: Task) => void;
}

interface RoutinePreset {
  label: string;
  icon: string;
}

const ROUTINE_PRESETS: RoutinePreset[] = [
  { label: 'Washing clothes', icon: '🧺' },
  { label: 'Wash dishes', icon: '🍽️' },
  { label: 'Make bed', icon: '🛏️' },
  { label: 'Drink 2L water', icon: '💧' },
  { label: '15-min walk', icon: '🚶' },
  { label: 'Clean room', icon: '🧹' },
  { label: '5-min stretch', icon: '🧘' },
  { label: 'Take vitamins', icon: '💊' },
];

export const QuickRoutineBar: React.FC<QuickRoutineBarProps> = ({
  tasks,
  onAddRoutine,
  onToggleRoutineDone,
  onDeleteRoutine,
  onEditRoutine: _onEditRoutine,
}) => {
  const [customTitle, setCustomTitle] = useState('');
  const [isExpanded, setIsExpanded] = useState(true);
  const [addedFeedback, setAddedFeedback] = useState<string | null>(null);

  // Filter daily recurring tasks that are not archived
  const dailyRoutines = tasks.filter((t) => t.recurrence === 'daily' && !t.archived);
  const completedCount = dailyRoutines.filter((t) => t.column === 'DONE').length;
  const totalCount = dailyRoutines.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const handleCreate = async (titleToAdd: string) => {
    const cleanTitle = titleToAdd.trim();
    if (!cleanTitle) return;

    // Check if a routine with this exact title already exists
    const existing = dailyRoutines.find(
      (t) => t.title.toLowerCase() === cleanTitle.toLowerCase()
    );

    if (existing) {
      setAddedFeedback(`"${cleanTitle}" is already in your daily routines!`);
      setTimeout(() => setAddedFeedback(null), 3000);
      return;
    }

    await onAddRoutine(cleanTitle);
    setCustomTitle('');
    setAddedFeedback(`Added "${cleanTitle}" to daily routines! ✨`);
    setTimeout(() => setAddedFeedback(null), 3000);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleCreate(customTitle);
    }
  };

  return (
    <div className="bg-white/90 backdrop-blur-xs border border-purple-200/80 rounded-2xl p-4 shadow-xs transition-all mb-4">
      {/* Header bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="w-8 h-8 rounded-xl bg-purple-100/80 flex items-center justify-center text-purple-700 shrink-0">
            <Repeat className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1.5 font-mono">
                <span>Daily Routines & Chores</span>
              </h2>
              {totalCount > 0 && (
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    completedCount === totalCount
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : 'bg-purple-50 text-purple-700 border-purple-200'
                  }`}
                >
                  {completedCount}/{totalCount} Done
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 font-normal">
              Simple recurring daily tasks (no description needed) • Auto-resets every morning
            </p>
          </div>
        </div>

        {/* Action / Toggle Collapse */}
        <div className="flex items-center gap-2 shrink-0">
          {addedFeedback && (
            <span className="hidden sm:inline-block text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 animate-in fade-in">
              {addedFeedback}
            </span>
          )}
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            title={isExpanded ? 'Collapse Daily Routines' : 'Expand Daily Routines'}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="mt-3.5 space-y-3.5 pt-3 border-t border-slate-100">
          {/* Quick Presets Pills */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-500" />
                <span>1-Click Presets:</span>
              </span>
              <span className="text-[10px] text-slate-400">Click to add instantly</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ROUTINE_PRESETS.map((preset) => {
                const isAlreadyAdded = dailyRoutines.some(
                  (t) => t.title.toLowerCase() === preset.label.toLowerCase()
                );
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleCreate(preset.label)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-xl border transition-all cursor-pointer select-none active:scale-95 ${
                      isAlreadyAdded
                        ? 'bg-purple-50/70 text-purple-800 border-purple-200 shadow-2xs font-semibold'
                        : 'bg-slate-50 hover:bg-purple-50 text-slate-700 hover:text-purple-900 border-slate-200 hover:border-purple-300'
                    }`}
                  >
                    <span>{preset.icon}</span>
                    <span>{preset.label}</span>
                    {isAlreadyAdded ? (
                      <Check className="w-3 h-3 text-purple-600 stroke-[3]" />
                    ) : (
                      <Plus className="w-3 h-3 text-slate-400 group-hover:text-purple-600" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Custom Routine Input */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type a custom daily task (e.g. Wash clothes, Fold laundry, Water plants)..."
                className="w-full pl-3 pr-8 py-2 bg-slate-50 focus:bg-white border border-slate-200 focus:border-purple-500 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/15 transition-all shadow-2xs"
              />
            </div>
            <button
              type="button"
              onClick={() => handleCreate(customTitle)}
              disabled={!customTitle.trim()}
              className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-40 disabled:hover:bg-purple-600 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed shrink-0 active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Routine</span>
            </button>
          </div>

          {/* Active Routines Today Checklist */}
          {dailyRoutines.length > 0 && (
            <div className="pt-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider font-mono">
                  Today&apos;s Checklist ({completedCount}/{totalCount})
                </span>
                {totalCount > 0 && (
                  <div className="w-32 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-purple-600 h-1.5 rounded-full transition-all duration-300"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                {dailyRoutines.map((routine) => {
                  const isDone = routine.column === 'DONE';
                  return (
                    <div
                      key={routine.id}
                      className={`group flex items-center justify-between gap-2 p-2 rounded-xl border transition-all ${
                        isDone
                          ? 'bg-emerald-50/60 border-emerald-200 text-slate-500'
                          : 'bg-white border-slate-200 hover:border-purple-300 hover:shadow-2xs text-slate-800'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleRoutineDone(routine)}
                        className="flex items-center gap-2 flex-1 text-left min-w-0 cursor-pointer select-none"
                      >
                        <div
                          className={`w-4 h-4 rounded-md border flex items-center justify-center transition-colors shrink-0 ${
                            isDone
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-slate-300 bg-white group-hover:border-purple-500'
                          }`}
                        >
                          {isDone && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <span
                          className={`text-xs truncate font-medium ${
                            isDone ? 'line-through text-slate-400' : 'text-slate-800'
                          }`}
                        >
                          {routine.title}
                        </span>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        {routine.streak ? (
                          <span
                            title={`${routine.streak} day completion streak!`}
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-100 text-amber-950 border border-amber-300"
                          >
                            <Flame className="w-2.5 h-2.5 text-amber-600 fill-amber-500" />
                            {routine.streak}d
                          </span>
                        ) : null}

                        {onDeleteRoutine && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteRoutine(routine.id);
                            }}
                            title="Remove routine"
                            className="text-slate-300 hover:text-rose-600 p-1 opacity-0 group-hover:opacity-100 transition-opacity rounded cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
