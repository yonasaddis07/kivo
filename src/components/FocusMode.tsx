import React, { useState, useEffect } from 'react';
import { Task, Impact } from '../types/task';
import { useTimer } from '../hooks/useTimer';
import {
  Play,
  Pause,
  RotateCcw,
  X,
  CheckCircle,
  Tag,
  Sparkles,
  CheckSquare,
  Flame,
  ThumbsUp,
  Meh,
  ThumbsDown,
} from 'lucide-react';
import { triggerCompletionConfetti } from '../utils/helpers';
import { soundService } from '../services/sound';

interface FocusModeProps {
  task: Task;
  onClose: () => void;
  onMarkAsDone: (task: Task) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onRecordSession?: (data: {
    taskId: string;
    taskTitle: string;
    impact?: Impact;
    durationMinutes: number;
    progressQuality: 'yes' | 'partly' | 'no';
  }) => void;
}

export const FocusMode: React.FC<FocusModeProps> = ({
  task,
  onClose,
  onMarkAsDone,
  onToggleSubtask,
  onRecordSession,
}) => {
  const [progressFeedback, setProgressFeedback] = useState<'yes' | 'partly' | 'no' | null>(null);
  const [sessionLogged, setSessionLogged] = useState(false);

  const {
    isRunning,
    isFinished,
    progressPercent,
    formattedTime,
    start,
    pause,
    reset,
  } = useTimer(25 * 60);

  // Auto trigger confetti and bell chime when focus timer finishes
  useEffect(() => {
    if (isFinished) {
      triggerCompletionConfetti();
      soundService.playCompletionChime();
    }
  }, [isFinished]);

  const handleProgressChoice = (quality: 'yes' | 'partly' | 'no') => {
    setProgressFeedback(quality);
    if (!sessionLogged && onRecordSession) {
      onRecordSession({
        taskId: task.id,
        taskTitle: task.title,
        impact: task.impact,
        durationMinutes: 25,
        progressQuality: quality,
      });
      setSessionLogged(true);
    }
  };

  const completedSubtasks = task.subtasks?.filter((st) => st.completed).length || 0;
  const totalSubtasks = task.subtasks?.length || 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/50 backdrop-blur-xl animate-in fade-in duration-200">
      {/* Ambient glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-purple-500/15 rounded-full blur-[140px] pointer-events-none" />

      {/* Main Focus Container */}
      <div className="relative w-full max-w-xl bg-white/95 border border-purple-200/90 rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col items-center text-center max-h-[95vh] overflow-y-auto">
        {/* Top bar */}
        <div className="w-full flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-purple-700 font-mono">
            <span className="w-2 h-2 rounded-full bg-purple-500 animate-ping" />
            <span>FOCUS MODE</span>
          </div>

          <button
            onClick={onClose}
            title="Exit Focus Mode (Esc)"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl transition-all cursor-pointer"
          >
            <span>Exit</span>
            <kbd className="text-[10px] font-mono bg-white px-1 py-0.5 rounded border border-slate-300">Esc</kbd>
            <X className="w-3.5 h-3.5 ml-0.5" />
          </button>
        </div>

        {/* Task Title, Impact & Tags */}
        <div className="mb-4 max-w-md">
          <div className="flex items-center justify-center gap-1.5 flex-wrap mb-2">
            {task.impact === 'high' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-extrabold rounded-lg bg-amber-100 text-amber-900 border border-amber-300">
                <Flame className="w-3.5 h-3.5 text-amber-600" />
                HIGH IMPACT
              </span>
            )}
            {task.tag && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-lg bg-purple-50 text-purple-800 border border-purple-200">
                <Tag className="w-3 h-3" />
                {task.tag}
              </span>
            )}
          </div>

          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight leading-snug">
            {task.title}
          </h2>

          {/* Why it matters & Expected Outcome connectors */}
          {task.why && (
            <div className="mt-2 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-150 text-left">
              <span className="font-bold text-slate-800">Why: </span>
              <span>{task.why}</span>
            </div>
          )}

          {task.expectedOutcome && (
            <div className="mt-1.5 text-xs text-purple-950 bg-purple-50/80 p-2.5 rounded-xl border border-purple-100 text-left flex items-start gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-purple-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-purple-900">Outcome: </span>
                <span>{task.expectedOutcome}</span>
              </div>
            </div>
          )}
        </div>

        {/* Circular Timer Visual */}
        <div className="relative w-52 h-52 sm:w-60 sm:h-60 flex items-center justify-center mb-6">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r="44"
              className="stroke-slate-100"
              strokeWidth="5"
              fill="transparent"
            />
            <circle
              cx="50"
              cy="50"
              r="44"
              className="stroke-purple-600 transition-all duration-1000 ease-linear"
              strokeWidth="5"
              strokeDasharray={276.46}
              strokeDashoffset={276.46 - (276.46 * progressPercent) / 100}
              strokeLinecap="round"
              fill="transparent"
            />
          </svg>

          <div className="absolute flex flex-col items-center justify-center">
            <span className="text-4xl sm:text-5xl font-extrabold font-mono tracking-tight text-slate-900">
              {formattedTime}
            </span>
            <span className="text-xs font-semibold uppercase tracking-widest text-slate-500 mt-2 font-mono">
              {isFinished
                ? '🎉 Session Finished'
                : isRunning
                ? 'Deep Work in progress'
                : 'Paused'}
            </span>
          </div>
        </div>

        {/* Post-Session Evaluation Banner */}
        {isFinished && (
          <div className="w-full mb-6 p-4 rounded-2xl bg-purple-50 border border-purple-200 text-slate-900 animate-in fade-in zoom-in-95 duration-200 text-left">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-purple-600" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-purple-900">
                Focus session complete 🎉 Did you make progress?
              </h4>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleProgressChoice('yes')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  progressFeedback === 'yes'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50 hover:border-emerald-300'
                }`}
              >
                <ThumbsUp className="w-3.5 h-3.5" />
                <span>Yes</span>
              </button>

              <button
                type="button"
                onClick={() => handleProgressChoice('partly')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  progressFeedback === 'partly'
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-amber-50 hover:border-amber-300'
                }`}
              >
                <Meh className="w-3.5 h-3.5" />
                <span>Partly</span>
              </button>

              <button
                type="button"
                onClick={() => handleProgressChoice('no')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  progressFeedback === 'no'
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-rose-50 hover:border-rose-300'
                }`}
              >
                <ThumbsDown className="w-3.5 h-3.5" />
                <span>No</span>
              </button>
            </div>
          </div>
        )}

        {/* Timer Control Buttons */}
        <div className="flex items-center gap-3 mb-4">
          <button
            onClick={() => {
              soundService.playSoftTick();
              reset();
            }}
            title="Reset timer"
            className="p-3 text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-2xl transition-all cursor-pointer active:scale-95"
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          {isRunning ? (
            <button
              onClick={() => {
                soundService.playSoftTick();
                pause();
              }}
              className="flex items-center gap-2.5 px-8 py-3.5 text-sm font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-2xl shadow-md active:scale-95 transition-all cursor-pointer group"
            >
              <Pause className="w-4 h-4 fill-white" />
              <span>PAUSE</span>
              <kbd className="hidden sm:inline-block text-[10px] font-mono bg-white/20 text-white px-1.5 py-0.5 rounded font-bold">Space</kbd>
            </button>
          ) : (
            <button
              onClick={() => {
                soundService.playSoftTick();
                start();
              }}
              className="flex items-center gap-2.5 px-8 py-3.5 text-sm font-bold text-white bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 rounded-2xl shadow-md active:scale-95 transition-all cursor-pointer group"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>START FOCUS</span>
              <kbd className="hidden sm:inline-block text-[10px] font-mono bg-white/20 text-white px-1.5 py-0.5 rounded font-bold">Space</kbd>
            </button>
          )}

          {/* Mark as Done action */}
          {task.column !== 'DONE' && (
            <button
              onClick={() => {
                onMarkAsDone(task);
                onClose();
              }}
              title="Mark task as complete"
              className="flex items-center gap-2 px-4 py-3.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-2xl transition-all cursor-pointer active:scale-95"
            >
              <CheckCircle className="w-4 h-4" />
              <span className="hidden sm:inline">Finish Task</span>
            </button>
          )}
        </div>

        {/* Subtask Quick Checklist */}
        {totalSubtasks > 0 && (
          <div className="w-full pt-4 border-t border-slate-200 text-left">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-2 font-medium">
              <span className="flex items-center gap-1.5">
                <CheckSquare className="w-3.5 h-3.5 text-purple-600" /> Check off steps
              </span>
              <span className="font-mono font-bold">{completedSubtasks}/{totalSubtasks}</span>
            </div>
            <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
              {task.subtasks.map((st) => (
                <label
                  key={st.id}
                  className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 border border-slate-200 hover:border-purple-300 cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={st.completed}
                    onChange={() => onToggleSubtask(task.id, st.id)}
                    className="w-4 h-4 rounded bg-white border-slate-300 text-purple-600 accent-purple-600 cursor-pointer"
                  />
                  <span
                    className={`text-xs text-slate-800 ${
                      st.completed ? 'line-through text-slate-400' : ''
                    }`}
                  >
                    {st.title}
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

