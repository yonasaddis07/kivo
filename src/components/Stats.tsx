import React from 'react';
import { BoardStats } from '../types/task';
import { Flame } from 'lucide-react';

interface StatsProps {
  stats: BoardStats;
  onOpenParetoFocus?: () => void;
}

export const Stats: React.FC<StatsProps> = ({ stats, onOpenParetoFocus }) => {
  const {
    total,
    backlog,
    todo,
    doing,
    done,
    completionRate,
    highImpactActive = 0,
    highImpactDoing = 0,
    highImpactDone = 0,
  } = stats;

  if (total === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-y-2 gap-x-4 text-xs text-slate-600 py-2 px-3.5 bg-white/90 backdrop-blur-xs border border-slate-200/80 rounded-2xl shadow-2xs">
      {/* Stats Breakdown */}
      <div className="flex items-center gap-2.5 flex-wrap">
        <span className="font-bold text-slate-900 font-mono bg-slate-100 px-2 py-0.5 rounded-lg">
          {total} {total === 1 ? 'Task' : 'Tasks'}
        </span>

        <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-50 border border-slate-200/60">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            <span>{backlog} Backlog</span>
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-50/70 border border-blue-200/60 text-blue-800">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            <span>{todo} To Do</span>
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-purple-50/70 border border-purple-200/60 text-purple-800">
            <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
            <span>{doing} Doing</span>
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50/70 border border-emerald-200/60 text-emerald-800">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>{done} Done</span>
          </span>
        </div>

        {/* 80/20 Compact Summary Badge */}
        {(highImpactActive > 0 || highImpactDone > 0) && (
          <button
            type="button"
            onClick={onOpenParetoFocus}
            title={`Open 80/20 High-Impact Focus view${highImpactDoing > 0 ? ` (${highImpactDoing} in progress)` : ''}`}
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-[11px] font-semibold transition-all cursor-pointer group shadow-2xs"
          >
            <Flame className="w-3 h-3 text-amber-600 fill-amber-500 group-hover:scale-110 transition-transform" />
            <span>
              {highImpactActive > 0
                ? `${highImpactActive} high-impact active`
                : `${highImpactDone} high-impact done`}
            </span>
          </button>
        )}
      </div>

      {/* Completion Progress Metric */}
      <div className="flex items-center gap-2.5 shrink-0 ml-auto">
        <span className="text-xs font-bold text-slate-700 font-mono">
          {completionRate}%
        </span>
        <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200/50">
          <div
            className="h-full bg-gradient-to-r from-purple-500 to-emerald-500 rounded-full transition-all duration-300"
            style={{ width: `${completionRate}%` }}
          />
        </div>
      </div>
    </div>
  );
};



