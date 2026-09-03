import React, { useState, useEffect, useMemo } from 'react';
import { Task } from '../types/task';
import {
  X,
  CheckCircle2,
  Archive,
  Trash2,
  StickyNote,
  Calendar,
  Flame,
  Check,
} from 'lucide-react';

interface BoardCleanupModalProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: Task[];
  onKeepTask: (taskId: string) => void;
  onCompleteTask: (task: Task) => void;
  onArchiveTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onMoveTaskToNote: (task: Task) => void;
}

export const BoardCleanupModal: React.FC<BoardCleanupModalProps> = ({
  isOpen,
  onClose,
  tasks,
  onKeepTask,
  onCompleteTask,
  onArchiveTask,
  onDeleteTask,
  onMoveTaskToNote,
}) => {
  // Review tasks in Backlog and older Todo items that are active
  const candidateTasks = useMemo(() => {
    return tasks
      .filter((t) => (t.column === 'BACKLOG' || t.column === 'TODO') && !t.archived)
      .sort((a, b) => a.createdAt - b.createdAt); // Oldest first
  }, [tasks]);

  const [currentIndex, setCurrentIndex] = useState(0);

  // Reset index when modal opens
  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(0);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const currentTask = candidateTasks[currentIndex];

  const handleActionOnCurrentTask = (action: () => void) => {
    if (!currentTask) return;
    action();
    // Since currentTask is removed from candidateTasks, candidateTasks.length decreases by 1.
    // If this was the last remaining task or at the end of the list, close the modal.
    if (candidateTasks.length <= 1 || currentIndex >= candidateTasks.length - 1) {
      onClose();
    }
    // Otherwise, the next candidate automatically shifts into currentIndex!
  };

  const handleKeep = () => {
    if (!currentTask) return;
    onKeepTask(currentTask.id);
    if (currentIndex < candidateTasks.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      onClose();
    }
  };

  const handleComplete = () => {
    handleActionOnCurrentTask(() => onCompleteTask(currentTask));
  };

  const handleArchive = () => {
    handleActionOnCurrentTask(() => onArchiveTask(currentTask.id));
  };

  const handleDelete = () => {
    handleActionOnCurrentTask(() => onDeleteTask(currentTask.id));
  };

  const handleMoveToNote = () => {
    handleActionOnCurrentTask(() => onMoveTaskToNote(currentTask));
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
    >
      <div
        className="relative w-full max-w-xl bg-white border border-purple-200 rounded-3xl p-6 sm:p-8 shadow-2xl animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-lg shrink-0">
            🧹
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900">
              Review Board & Declutter
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Review older backlog & todo tasks one-by-one to keep your execution system razor-sharp.
            </p>
          </div>
        </div>

        {candidateTasks.length === 0 || !currentTask ? (
          <div className="text-center py-10 space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto text-xl font-bold">
              ✓
            </div>
            <h4 className="text-base font-bold text-slate-900">Your Board is Clean!</h4>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              You have no stale or lingering backlog items waiting for review.
            </p>
            <button
              onClick={onClose}
              className="mt-4 px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl cursor-pointer"
            >
              Close Review
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Progress counter */}
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>
                Task <strong className="text-slate-900">{currentIndex + 1}</strong> of{' '}
                <strong>{candidateTasks.length}</strong>
              </span>
              <span className="text-[11px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded">
                Column: {currentTask.column}
              </span>
            </div>

            {/* Current Task Card Spotlight */}
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                {currentTask.impact === 'high' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
                    <Flame className="w-3 h-3 text-amber-600" />
                    High Impact
                  </span>
                )}
                <span className="text-[10px] font-bold uppercase tracking-wider bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-600">
                  {currentTask.priority} priority
                </span>
                {currentTask.tag && (
                  <span className="text-[11px] text-slate-600 font-medium">
                    #{currentTask.tag}
                  </span>
                )}
                {currentTask.dueDate && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 ml-auto">
                    <Calendar className="w-3 h-3" />
                    {currentTask.dueDate}
                  </span>
                )}
              </div>

              <h4 className="text-base font-extrabold text-slate-900 leading-snug">
                {currentTask.title}
              </h4>

              {currentTask.description && (
                <p className="text-xs text-slate-600 leading-relaxed">
                  {currentTask.description}
                </p>
              )}

              {currentTask.why && (
                <div className="text-xs text-slate-600 bg-white p-2.5 rounded-xl border border-slate-200">
                  <span className="font-bold text-slate-800">Why: </span>
                  <span>{currentTask.why}</span>
                </div>
              )}
            </div>

            {/* Decision Question */}
            <div className="text-center">
              <p className="text-xs sm:text-sm font-extrabold text-purple-950">
                Does this task still matter to your core outcomes?
              </p>
            </div>

            {/* Action Buttons Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2">
              <button
                onClick={handleKeep}
                className="flex flex-col items-center justify-center p-3 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-700 transition-all cursor-pointer shadow-2xs"
              >
                <Check className="w-4 h-4 text-slate-600 mb-1" />
                <span className="text-xs font-bold">Keep</span>
              </button>

              <button
                onClick={handleComplete}
                className="flex flex-col items-center justify-center p-3 rounded-2xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 transition-all cursor-pointer shadow-2xs"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mb-1" />
                <span className="text-xs font-bold">Complete</span>
              </button>

              <button
                onClick={handleMoveToNote}
                className="flex flex-col items-center justify-center p-3 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 transition-all cursor-pointer shadow-2xs"
              >
                <StickyNote className="w-4 h-4 text-amber-600 mb-1" />
                <span className="text-xs font-bold">To Notes</span>
              </button>

              <button
                onClick={handleArchive}
                className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 transition-all cursor-pointer shadow-2xs"
              >
                <Archive className="w-4 h-4 text-slate-600 mb-1" />
                <span className="text-xs font-bold">Archive</span>
              </button>

              <button
                onClick={handleDelete}
                className="flex flex-col items-center justify-center p-3 rounded-2xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 transition-all cursor-pointer shadow-2xs col-span-2 sm:col-span-1"
              >
                <Trash2 className="w-4 h-4 text-rose-600 mb-1" />
                <span className="text-xs font-bold">Delete</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
