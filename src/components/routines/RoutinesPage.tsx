import React, { useState, useMemo } from 'react';
import { Routine, RoutineCategory, RoutinePresetItem, RoutineStats } from '../../types/routine';
import {
  Repeat,
  Plus,
  Check,
  Flame,
  Trash2,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';

interface RoutinesPageProps {
  routines: Routine[];
  stats: RoutineStats;
  onAddRoutine: (params: { title: string; icon?: string; category?: RoutineCategory }) => Promise<Routine>;
  onToggleRoutine: (id: string) => void;
  onDeleteRoutine: (id: string) => void;
}

const PRESET_ROUTINES: RoutinePresetItem[] = [
  // Household & Chores
  { label: 'Washing clothes', icon: '🧺', category: 'household' },
  { label: 'Wash dishes', icon: '🍽️', category: 'household' },
  { label: 'Make bed', icon: '🛏️', category: 'household' },
  { label: 'Clean room / Vacuum', icon: '🧹', category: 'household' },
  { label: 'Take out trash', icon: '🗑️', category: 'household' },
  { label: 'Water plants', icon: '🪴', category: 'household' },
  { label: 'Wipe kitchen counters', icon: '🧽', category: 'household' },
  { label: 'Fold & put away laundry', icon: '👕', category: 'household' },

  // Health & Body
  { label: 'Drink 2L water', icon: '💧', category: 'health' },
  { label: 'Take vitamins', icon: '💊', category: 'health' },
  { label: '20-min brisk walk', icon: '🚶', category: 'health' },
  { label: '10-min morning stretch', icon: '🧘', category: 'health' },
  { label: '15-min home workout', icon: '🏋️', category: 'health' },
  { label: 'Eat fresh fruit / salad', icon: '🥗', category: 'health' },
  { label: 'Skincare routine', icon: '🧴', category: 'health' },

  // Morning Rituals
  { label: '10m morning sunlight', icon: '☀️', category: 'morning' },
  { label: 'Brush & floss teeth', icon: '🪥', category: 'morning' },
  { label: 'Mindful coffee / tea', icon: '☕', category: 'morning' },
  { label: 'Review top goal of the day', icon: '🎯', category: 'morning' },
  { label: 'Cold water face wash', icon: '🧊', category: 'morning' },

  // Evening & Sleep
  { label: 'Read 15 pages of a book', icon: '📖', category: 'evening' },
  { label: 'No screen 30m before bed', icon: '📱', category: 'evening' },
  { label: 'Write 3 gratitudes', icon: '📝', category: 'evening' },
  { label: 'Tidy room for tomorrow', icon: '🌙', category: 'evening' },
  { label: 'Sleep by target bedtime', icon: '🛌', category: 'evening' },
];

const CATEGORIES: { id: 'all' | RoutineCategory; label: string; icon: string }[] = [
  { id: 'all', label: 'All Routines', icon: '✨' },
  { id: 'household', label: 'Household & Chores', icon: '🧺' },
  { id: 'health', label: 'Health & Body', icon: '💧' },
  { id: 'morning', label: 'Morning Rituals', icon: '☀️' },
  { id: 'evening', label: 'Evening & Sleep', icon: '🌙' },
];

export const RoutinesPage: React.FC<RoutinesPageProps> = ({
  routines,
  stats,
  onAddRoutine,
  onToggleRoutine,
  onDeleteRoutine,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | RoutineCategory>('all');
  const [presetCategory, setPresetCategory] = useState<'all' | RoutineCategory>('all');
  const [customTitle, setCustomTitle] = useState('');
  const [customIcon, setCustomIcon] = useState('✨');
  const [customCategory, setCustomCategory] = useState<RoutineCategory>('household');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Filtered routines based on selected category tab
  const filteredRoutines = useMemo(() => {
    if (selectedCategory === 'all') return routines;
    return routines.filter((r) => r.category === selectedCategory);
  }, [routines, selectedCategory]);

  // Filtered presets based on preset category tab
  const filteredPresets = useMemo(() => {
    if (presetCategory === 'all') return PRESET_ROUTINES;
    return PRESET_ROUTINES.filter((p) => p.category === presetCategory);
  }, [presetCategory]);

  const handleAddPreset = async (preset: RoutinePresetItem) => {
    const existing = routines.find((r) => r.title.toLowerCase() === preset.label.toLowerCase());
    if (existing) {
      setFeedback(`"${preset.label}" is already in your daily routines!`);
      setTimeout(() => setFeedback(null), 3000);
      return;
    }

    await onAddRoutine({
      title: preset.label,
      icon: preset.icon,
      category: preset.category,
    });

    setFeedback(`Added "${preset.label}" to your daily routines! ✨`);
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleCreateCustom = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanTitle = customTitle.trim();
    if (!cleanTitle) return;

    const existing = routines.find((r) => r.title.toLowerCase() === cleanTitle.toLowerCase());
    if (existing) {
      setFeedback(`"${cleanTitle}" is already in your routines!`);
      setTimeout(() => setFeedback(null), 3000);
      return;
    }

    await onAddRoutine({
      title: cleanTitle,
      icon: customIcon,
      category: customCategory,
    });

    setCustomTitle('');
    setFeedback(`Added "${cleanTitle}" to daily routines! ✨`);
    setTimeout(() => setFeedback(null), 3000);
  };

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Hero Header & Daily Progress */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-purple-100/50 via-indigo-50/40 to-transparent rounded-full pointer-events-none blur-2xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-purple-50 border border-purple-200 text-purple-900 rounded-full text-xs font-bold mb-3 shadow-2xs">
              <Repeat className="w-3.5 h-3.5 text-purple-600" />
              <span>Standalone Daily Habits & Chores</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
              <span>↻ Daily Routines</span>
              <span className="text-xs font-bold px-2.5 py-1 bg-purple-100 text-purple-800 border border-purple-200 rounded-xl">
                {todayFormatted}
              </span>
            </h1>

            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Simple daily habits & household chores that auto-reset every morning. Separate from your work board so your TODO column stays completely focused on major goals.
            </p>
          </div>

          {/* Quick Metrics Card */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 border border-slate-200/80 rounded-2xl p-4 shrink-0 shadow-2xs">
            <div className="text-center px-2">
              <span className="text-xs font-medium text-slate-500 block">Today&apos;s Done</span>
              <span className="text-xl font-black text-slate-900 mt-0.5 block">
                {stats.completed}/{stats.total}
              </span>
            </div>
            <div className="text-center px-2 border-l border-slate-200">
              <span className="text-xs font-medium text-slate-500 block">Completion</span>
              <span className="text-xl font-black text-purple-700 mt-0.5 block">
                {stats.completionRate}%
              </span>
            </div>
            <div className="text-center px-2 border-l border-slate-200 col-span-2 sm:col-span-1">
              <span className="text-xs font-medium text-slate-500 flex items-center justify-center gap-1">
                <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                <span>Best Streak</span>
              </span>
              <span className="text-xl font-black text-amber-600 mt-0.5 block">
                {stats.bestStreak}d
              </span>
            </div>
          </div>
        </div>

        {/* Progress bar */}
        {stats.total > 0 && (
          <div className="mt-6 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1.5">
              <span>Today&apos;s Routine Progress</span>
              <span>{stats.completionRate}% completed</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-gradient-to-r from-purple-500 to-indigo-600 h-2.5 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${stats.completionRate}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Feedback Toast */}
      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-2xl flex items-center justify-between animate-in fade-in">
          <span>{feedback}</span>
          <button
            onClick={() => setFeedback(null)}
            className="text-emerald-600 hover:text-emerald-800 font-black cursor-pointer ml-2"
          >
            ✕
          </button>
        </div>
      )}

      {/* 2. 1-Click Presets Library */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>1-Click Routine Presets</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any common chore or habit to add it instantly to your daily tracker without typing or setup.
            </p>
          </div>

          {/* Preset Category Switcher */}
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none py-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setPresetCategory(cat.id)}
                className={`px-2.5 py-1 text-xs rounded-xl font-medium transition-all cursor-pointer shrink-0 ${
                  presetCategory === cat.id
                    ? 'bg-purple-600 text-white font-bold shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span>{cat.icon}</span> <span className="ml-1">{cat.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Presets Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 pt-1">
          {filteredPresets.map((preset) => {
            const isAlreadyAdded = routines.some(
              (r) => r.title.toLowerCase() === preset.label.toLowerCase()
            );

            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => handleAddPreset(preset)}
                className={`p-2.5 rounded-2xl border text-left flex items-center gap-2.5 transition-all select-none cursor-pointer active:scale-95 group ${
                  isAlreadyAdded
                    ? 'bg-purple-50/60 border-purple-200 text-purple-900 shadow-2xs'
                    : 'bg-slate-50/80 hover:bg-purple-50/30 border-slate-200 hover:border-purple-300 text-slate-800'
                }`}
              >
                <span className="text-lg shrink-0">{preset.icon}</span>
                <span className="text-xs font-semibold leading-tight line-clamp-2 flex-1">
                  {preset.label}
                </span>
                {isAlreadyAdded ? (
                  <span className="w-4 h-4 rounded-full bg-purple-600 text-white flex items-center justify-center shrink-0">
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                ) : (
                  <span className="w-4 h-4 rounded-full bg-slate-200 group-hover:bg-purple-600 text-slate-500 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                    <Plus className="w-2.5 h-2.5 stroke-[2.5]" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Custom Quick Routine Creator */}
      <form
        onSubmit={handleCreateCustom}
        className="bg-white border border-slate-200/90 rounded-3xl p-5 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
      >
        {/* Emoji Selector */}
        <select
          value={customIcon}
          onChange={(e) => setCustomIcon(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-base focus:outline-none focus:border-purple-500 cursor-pointer shrink-0"
        >
          <option value="🧺">🧺 Laundry</option>
          <option value="🍽️">🍽️ Dishes</option>
          <option value="🛏️">🛏️ Bed</option>
          <option value="🧹">🧹 Cleaning</option>
          <option value="💧">💧 Water</option>
          <option value="💊">💊 Vitamin</option>
          <option value="🚶">🚶 Walk</option>
          <option value="🏋️">🏋️ Workout</option>
          <option value="☀️">☀️ Morning</option>
          <option value="🌙">🌙 Evening</option>
          <option value="📖">📖 Reading</option>
          <option value="✨">✨ General</option>
        </select>

        {/* Input */}
        <input
          type="text"
          value={customTitle}
          onChange={(e) => setCustomTitle(e.target.value)}
          placeholder="Add custom daily chore or habit (e.g. Wash car, Water orchids, 5m plank)..."
          className="flex-1 px-4 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 focus:border-purple-500 rounded-2xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/15 transition-all"
        />

        {/* Category */}
        <select
          value={customCategory}
          onChange={(e) => setCustomCategory(e.target.value as RoutineCategory)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-purple-500 cursor-pointer shrink-0"
        >
          <option value="household">Household</option>
          <option value="health">Health</option>
          <option value="morning">Morning</option>
          <option value="evening">Evening</option>
          <option value="general">General</option>
        </select>

        {/* Button */}
        <button
          type="submit"
          disabled={!customTitle.trim()}
          className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-40 text-white rounded-2xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed shrink-0 active:scale-95"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Routine</span>
        </button>
      </form>

      {/* 4. Active Routines Checklist */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Today&apos;s Active Routines Checklist</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Check off your routines throughout the day to build consecutive streaks.
            </p>
          </div>

          {/* Filter Categories for Active List */}
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none py-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1 text-xs rounded-xl font-medium transition-all cursor-pointer shrink-0 ${
                  selectedCategory === cat.id
                    ? 'bg-slate-900 text-white font-bold shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span>{cat.icon}</span> <span className="ml-1">{cat.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Empty State */}
        {filteredRoutines.length === 0 ? (
          <div className="p-10 text-center bg-slate-50/70 border border-dashed border-slate-200 rounded-2xl space-y-2">
            <Repeat className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-sm font-bold text-slate-700">No routines added yet</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Click any of the 1-click presets above (like 🧺 Washing clothes or 🍽️ Wash dishes) or type your custom habit to start tracking!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {filteredRoutines.map((routine) => {
              const isDone = routine.completed;

              return (
                <div
                  key={routine.id}
                  className={`group relative rounded-2xl p-4 border transition-all flex items-center justify-between gap-3 shadow-2xs select-none ${
                    isDone
                      ? 'bg-emerald-50/50 border-emerald-200/90 text-slate-500'
                      : 'bg-white hover:bg-purple-50/20 border-slate-200/90 hover:border-purple-300'
                  }`}
                >
                  {/* Left Toggle & Title */}
                  <button
                    type="button"
                    onClick={() => onToggleRoutine(routine.id)}
                    className="flex items-center gap-3 flex-1 text-left min-w-0 cursor-pointer"
                  >
                    <div
                      className={`w-6 h-6 rounded-xl border-2 flex items-center justify-center transition-all shrink-0 ${
                        isDone
                          ? 'bg-emerald-600 border-emerald-600 text-white shadow-2xs scale-105'
                          : 'border-slate-300 bg-white group-hover:border-purple-500 group-hover:shadow-2xs'
                      }`}
                    >
                      {isDone && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-base shrink-0">{routine.icon}</span>
                        <h4
                          className={`text-sm font-bold truncate leading-snug ${
                            isDone ? 'line-through text-slate-400 font-normal' : 'text-slate-900'
                          }`}
                        >
                          {routine.title}
                        </h4>
                      </div>

                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-100 px-1.5 py-0.2 rounded">
                          {routine.category}
                        </span>

                        {routine.streak ? (
                          <span
                            title={`${routine.streak} consecutive days completed!`}
                            className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-100 text-amber-950 border border-amber-300"
                          >
                            <Flame className="w-2.5 h-2.5 text-amber-600 fill-amber-500" />
                            <span>{routine.streak}d streak</span>
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400">0d streak</span>
                        )}
                      </div>
                    </div>
                  </button>

                  {/* Right: Delete Action */}
                  <div className="shrink-0">
                    <button
                      type="button"
                      onClick={() => onDeleteRoutine(routine.id)}
                      title="Delete routine"
                      className="p-1.5 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
