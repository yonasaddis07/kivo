import React, { useState, useEffect, useMemo } from 'react';
import { Task } from '../types/task';
import {
  X,
  Target,
  Award,
  CheckCircle2,
  Calendar,
  Save,
  Check,
  TrendingUp,
  MinusCircle,
  HelpCircle,
} from 'lucide-react';

interface ParetoReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: Task[];
  onUpdateTaskResult: (taskId: string, result: string) => Promise<void> | void;
  onOpenFocus: () => void;
}

export const ParetoReviewModal: React.FC<ParetoReviewModalProps> = ({
  isOpen,
  onClose,
  tasks,
  onUpdateTaskResult,
  onOpenFocus,
}) => {
  const [timeFilter, setTimeFilter] = useState<'7d' | '30d' | 'all'>('7d');
  const [doMoreOf, setDoMoreOf] = useState('');
  const [stopOrReduce, setStopOrReduce] = useState('');
  const [isSavedReflections, setIsSavedReflections] = useState(false);
  const [editingResultId, setEditingResultId] = useState<string | null>(null);
  const [tempResultText, setTempResultText] = useState('');

  // Load saved reflections from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('fetsim_pareto_review_reflections');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.doMoreOf) setDoMoreOf(parsed.doMoreOf);
        if (parsed.stopOrReduce) setStopOrReduce(parsed.stopOrReduce);
      }
    } catch {
      // Ignore
    }
  }, [isOpen]);

  const handleSaveReflections = () => {
    try {
      localStorage.setItem(
        'fetsim_pareto_review_reflections',
        JSON.stringify({
          doMoreOf,
          stopOrReduce,
          savedAt: Date.now(),
        })
      );
      setIsSavedReflections(true);
      setTimeout(() => setIsSavedReflections(false), 2000);
    } catch (err) {
      console.error('Failed to save review reflections:', err);
    }
  };

  // Filter completed tasks
  const completedTasks = useMemo(() => {
    const done = tasks.filter((t) => t.column === 'DONE');
    const now = Date.now();
    const cutoff =
      timeFilter === '7d'
        ? now - 7 * 24 * 3600 * 1000
        : timeFilter === '30d'
        ? now - 30 * 24 * 3600 * 1000
        : 0;

    return done.filter((t) => (t.updatedAt || t.createdAt) >= cutoff);
  }, [tasks, timeFilter]);

  const highImpactCompleted = useMemo(() => {
    return completedTasks.filter((t) => t.impact === 'high');
  }, [completedTasks]);

  const mediumImpactCompleted = useMemo(() => {
    return completedTasks.filter((t) => t.impact === 'medium');
  }, [completedTasks]);

  if (!isOpen) return null;

  const handleSaveInlineResult = async (taskId: string) => {
    if (tempResultText.trim()) {
      await onUpdateTaskResult(taskId, tempResultText.trim());
    }
    setEditingResultId(null);
    setTempResultText('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/50 backdrop-blur-sm overflow-y-auto">
      <div
        className="relative w-full max-w-2xl bg-white border border-purple-200/90 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden my-6 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-purple-100 bg-gradient-to-r from-purple-50/80 via-white to-amber-50/50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-600 shadow-2xs">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 font-sans tracking-tight">
                  🎯 80/20 Weekly Review
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-900 border border-purple-300">
                  Value Audit
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                What created the most value? What was just busy work?
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenFocus}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-900 bg-amber-100/70 hover:bg-amber-200 border border-amber-300 rounded-xl transition-all cursor-pointer"
            >
              <Target className="w-3.5 h-3.5 text-amber-700" />
              <span>80/20 Focus</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Time Period Filter Row */}
        <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-200/70 flex items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-1.5 text-slate-600">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-semibold uppercase tracking-wider text-[10px] text-slate-400">
              Period:
            </span>
            <div className="inline-flex p-0.5 bg-white border border-slate-200 rounded-lg shadow-2xs">
              {(
                [
                  { id: '7d', label: 'Last 7 days' },
                  { id: '30d', label: 'Last 30 days' },
                  { id: 'all', label: 'All Time' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTimeFilter(tab.id)}
                  className={`px-2.5 py-0.5 rounded-md text-[11px] font-medium transition-all cursor-pointer ${
                    timeFilter === tab.id
                      ? 'bg-purple-600 text-white font-semibold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="text-[11px] font-mono text-slate-500">
            {completedTasks.length} completed total ·{' '}
            <span className="font-bold text-amber-700">
              {highImpactCompleted.length} high-impact
            </span>
          </div>
        </div>

        {/* Body Content - Scrollable */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* SECTION 1: Highest-impact completed work */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5 font-mono">
                <span>🔥</span>
                <span>Highest-Impact Completed Work</span>
              </h3>
              <span className="text-[11px] text-slate-500">
                {highImpactCompleted.length} {highImpactCompleted.length === 1 ? 'task' : 'tasks'}
              </span>
            </div>

            {highImpactCompleted.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                No completed high-impact tasks recorded in this period.
              </div>
            ) : (
              <div className="space-y-2.5">
                {highImpactCompleted.map((task) => (
                  <div
                    key={task.id}
                    className="p-3.5 rounded-xl bg-amber-50/40 border border-amber-200/80 space-y-1.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="font-bold text-slate-900">{task.title}</span>
                      </div>
                      {task.tag && (
                        <span className="px-1.5 py-0.2 rounded text-[10px] font-medium bg-white text-slate-600 border border-amber-200 shrink-0">
                          #{task.tag}
                        </span>
                      )}
                    </div>

                    {/* Result / Outcome Tracking */}
                    {editingResultId === task.id ? (
                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={tempResultText}
                          onChange={(e) => setTempResultText(e.target.value)}
                          placeholder="What result did this create? (e.g. 2 people responded)"
                          className="flex-1 px-2.5 py-1 bg-white text-slate-900 border border-purple-300 rounded-lg text-xs focus:outline-none"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveInlineResult(task.id);
                            if (e.key === 'Escape') setEditingResultId(null);
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveInlineResult(task.id)}
                          className="px-2.5 py-1 bg-purple-600 text-white rounded-lg text-xs font-bold hover:bg-purple-700 cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingResultId(null)}
                          className="px-2 py-1 text-slate-500 hover:text-slate-800 text-xs cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <p className="text-[11px] text-slate-700 font-medium flex items-center gap-1.5">
                          <span className="text-amber-700 font-bold">→ Result:</span>
                          <span className={task.result ? 'text-slate-900 font-semibold' : 'text-slate-400 italic'}>
                            {task.result || 'No result recorded yet.'}
                          </span>
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingResultId(task.id);
                            setTempResultText(task.result || '');
                          }}
                          className="text-[11px] font-semibold text-purple-600 hover:text-purple-800 underline cursor-pointer shrink-0"
                        >
                          {task.result ? 'Edit Result' : '+ Add Result'}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SECTION 2: Medium impact completed summary if any */}
          {mediumImpactCompleted.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5 font-mono">
                <span>⚡</span>
                <span>Medium-Impact Completed Work ({mediumImpactCompleted.length})</span>
              </h3>
              <div className="space-y-1.5">
                {mediumImpactCompleted.map((task) => (
                  <div
                    key={task.id}
                    className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <span className="text-slate-800 font-medium truncate">{task.title}</span>
                    {task.result && (
                      <span className="text-[11px] text-emerald-700 truncate max-w-[200px] ml-2">
                        → {task.result}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 3: Reflection Questions */}
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-purple-50/80 via-white to-amber-50/60 border border-purple-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-purple-900 flex items-center gap-1.5 font-mono">
                <HelpCircle className="w-4 h-4 text-purple-600" />
                80/20 Weekly Reflection
              </h3>
              {isSavedReflections && (
                <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                  <Check className="w-3.5 h-3.5" /> Saved!
                </span>
              )}
            </div>

            {/* Prompt 1: What should I do more of? */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                What created the most value? (What should I do MORE of?)
              </label>
              <textarea
                rows={2}
                value={doMoreOf}
                onChange={(e) => setDoMoreOf(e.target.value)}
                placeholder="e.g. Cold outreach to design agencies, focused coding blocks, shipping weekly updates..."
                className="w-full px-3 py-2 bg-white text-slate-900 placeholder-slate-400 border border-slate-300 focus:border-purple-500 rounded-xl text-xs focus:outline-none transition-all resize-none shadow-2xs"
              />
            </div>

            {/* Prompt 2: What should I stop or reduce? */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                <MinusCircle className="w-3.5 h-3.5 text-rose-600" />
                What was busy work with little return? (What should I STOP or reduce?)
              </label>
              <textarea
                rows={2}
                value={stopOrReduce}
                onChange={(e) => setStopOrReduce(e.target.value)}
                placeholder="e.g. Endless tweaking of fonts, checking analytics every hour, organizing backlog without taking action..."
                className="w-full px-3 py-2 bg-white text-slate-900 placeholder-slate-400 border border-slate-300 focus:border-purple-500 rounded-xl text-xs focus:outline-none transition-all resize-none shadow-2xs"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSaveReflections}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-xs hover:shadow-sm active:scale-95 transition-all cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Reflections</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-3.5 border-t border-slate-200 bg-slate-50 shrink-0">
          <button
            type="button"
            onClick={onOpenFocus}
            className="text-xs font-bold text-amber-900 hover:text-amber-950 flex items-center gap-1.5 cursor-pointer sm:hidden"
          >
            <Target className="w-3.5 h-3.5 text-amber-700" />
            <span>Open 80/20 Focus</span>
          </button>
          <div className="hidden sm:block text-xs text-slate-500 font-mono">
            Distinguish important work from busy work
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl transition-all cursor-pointer"
          >
            Close Review
          </button>
        </div>
      </div>
    </div>
  );
};
