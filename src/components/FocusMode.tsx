import React, { useState, useEffect } from 'react';
import { Task, Impact } from '../types/task';
import { useTimer } from '../hooks/useTimer';
import {
  Play,
  Pause,
  RotateCcw,
  X,
  Minimize2,
  CheckCircle,
  Tag,
  Sparkles,
  CheckSquare,
  Flame,
  ThumbsUp,
  Meh,
  ThumbsDown,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { triggerCompletionConfetti } from '../utils/helpers';
import { soundService, type AmbientSoundscape } from '../services/sound';

export type FocusTimerController = ReturnType<typeof useTimer>;

const PRESET_MINUTES = [5, 15, 25, 50, 90] as const;

interface FocusModeProps {
  task: Task;
  timer?: FocusTimerController;
  onClose: () => void;
  onMinimize?: () => void;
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
  timer: externalTimer,
  onClose,
  onMinimize,
  onMarkAsDone,
  onToggleSubtask,
  onRecordSession,
}) => {
  const [progressFeedback, setProgressFeedback] = useState<'yes' | 'partly' | 'no' | null>(null);
  const [sessionLogged, setSessionLogged] = useState(false);
  const [ambient, setAmbient] = useState<AmbientSoundscape>('off');

  useEffect(() => {
    return () => {
      soundService.stopAmbient();
    };
  }, []);

  const handleAmbientChange = (mode: AmbientSoundscape) => {
    setAmbient(mode);
    soundService.startAmbient(mode);
  };

  const fallbackTimer = useTimer(25 * 60);
  const {
    isRunning,
    isFinished,
    totalDuration,
    progressPercent,
    formattedTime,
    start,
    pause,
    reset,
    setDuration,
  } = externalTimer ?? fallbackTimer;

  const durationMinutes = Math.max(1, Math.round(totalDuration / 60));

  // Auto trigger confetti when focus timer finishes (useTimer handles completion chime)
  useEffect(() => {
    if (isFinished) {
      triggerCompletionConfetti();
    }
  }, [isFinished]);

  const handleStart = () => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      void Notification.requestPermission().catch(() => {});
    }
    start();
  };

  const handleProgressChoice = (quality: 'yes' | 'partly' | 'no') => {
    setProgressFeedback(quality);
    if (!sessionLogged && onRecordSession) {
      onRecordSession({
        taskId: task.id,
        taskTitle: task.title,
        impact: task.impact,
        durationMinutes,
        progressQuality: quality,
      });
      setSessionLogged(true);
    }
  };

  const completedSubtasks = task.subtasks?.filter((st) => st.completed).length || 0;
  const totalSubtasks = task.subtasks?.length || 0;

  return (
    <div className="road-focus-overlay fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/80 backdrop-blur-xl animate-in fade-in duration-200">
      {/* Ambient glow */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full blur-[140px] pointer-events-none opacity-25"
        style={{ backgroundColor: 'var(--color-primary-glow, rgba(124, 58, 237, 0.4))' }}
      />

      {/* Main Focus Container */}
      <div className="road-focus-panel relative w-full max-w-xl bg-slate-900/95 border border-white/15 rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col items-center text-center max-h-[95vh] overflow-y-auto text-white">
        {/* Top bar */}
        <div className="road-focus-header w-full flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest font-mono" style={{ color: 'rgb(var(--color-primary-400-rgb, 167 139 250))' }}>
            <span className="w-2 h-2 rounded-full animate-ping" style={{ backgroundColor: 'rgb(var(--color-primary-400-rgb, 167 139 250))' }} />
            <span>FOCUS MODE</span>
          </div>

          <div className="flex items-center gap-2">
            {onMinimize && (
              <button
                onClick={onMinimize}
                title="Minimize to header bar"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white bg-white/10 hover:bg-white/15 border border-white/10 rounded-xl transition-all cursor-pointer backdrop-blur-xs"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Minimize</span>
              </button>
            )}
            <button
              onClick={onClose}
              title="Exit Focus Mode (Esc)"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white bg-white/10 hover:bg-white/15 border border-white/10 rounded-xl transition-all cursor-pointer backdrop-blur-xs"
            >
              <span>Exit</span>
              <X className="w-3.5 h-3.5 ml-0.5" />
            </button>
          </div>
        </div>

        {/* Task Title, Impact & Tags */}
        <div className="road-focus-heading mb-4 max-w-md">
          <div className="flex items-center justify-center gap-1.5 flex-wrap mb-2.5">
            {task.impact === 'high' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-extrabold rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40">
                <Flame className="w-3.5 h-3.5 text-amber-400" />
                HIGH IMPACT
              </span>
            )}
            {task.tag && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-lg bg-white/10 text-slate-200 border border-white/15">
                <Tag className="w-3 h-3" />
                {task.tag}
              </span>
            )}
          </div>

          <p className="road-focus-eyebrow text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-2 font-mono">
            ONE TASK. YOUR FULL ATTENTION.
          </p>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight leading-snug">
            {task.title}
          </h2>

          {/* Why it matters & Expected Outcome connectors */}
          {task.why && (
            <div className="mt-3 text-xs text-slate-300 bg-white/5 p-3 rounded-2xl border border-white/10 text-left">
              <span className="font-bold text-white">Why: </span>
              <span>{task.why}</span>
            </div>
          )}

          {task.expectedOutcome && (
            <div className="mt-2 text-xs text-slate-200 bg-white/5 p-3 rounded-2xl border border-white/10 text-left flex items-start gap-2">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-white">Outcome: </span>
                <span>{task.expectedOutcome}</span>
              </div>
            </div>
          )}
        </div>

        {/* Duration Presets & Ambient Soundscapes */}
        <div className="flex items-center justify-center gap-2 flex-wrap mb-4">
          <div className="flex items-center gap-1">
            {PRESET_MINUTES.map((mins) => {
              const isSelected = durationMinutes === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  disabled={isRunning}
                  onClick={() => {
                    setDuration(mins * 60);
                    setSessionLogged(false);
                    setProgressFeedback(null);
                  }}
                  className={`px-2.5 py-1 text-[11px] font-mono font-bold rounded-lg border transition-all ${
                    isSelected
                      ? 'bg-white/20 text-white border-white/40 shadow-xs'
                      : 'bg-white/5 text-slate-400 border-white/10 hover:text-white hover:bg-white/10'
                  } disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer`}
                >
                  {mins === 5 ? '5m Break' : `${mins}m`}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 pl-2 border-l border-white/15">
            {ambient === 'off' ? <VolumeX className="w-3.5 h-3.5 text-slate-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
            {(['off', 'brown', 'rain'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => handleAmbientChange(mode)}
                className={`px-2 py-1 text-[10px] font-bold rounded-lg border transition-all cursor-pointer ${
                  ambient === mode
                    ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                    : 'bg-white/5 text-slate-400 border-white/10 hover:text-white'
                }`}
              >
                {mode === 'off' ? 'Mute' : mode === 'brown' ? 'Brown' : 'Rain'}
              </button>
            ))}
          </div>
        </div>

        {/* Circular Timer Visual */}
        <div className="road-focus-clock relative w-52 h-52 sm:w-60 sm:h-60 flex items-center justify-center mb-6">
          <svg aria-hidden="true" className="w-full h-full -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r="44"
              className="stroke-white/10"
              strokeWidth="2"
              fill="transparent"
            />
            <circle
              cx="50"
              cy="50"
              r="44"
              className="transition-all duration-1000 ease-linear"
              style={{ stroke: 'rgb(var(--color-primary-400-rgb, 167 139 250))' }}
              strokeWidth="2"
              strokeDasharray={276.46}
              strokeDashoffset={276.46 - (276.46 * progressPercent) / 100}
              strokeLinecap="round"
              fill="transparent"
            />
          </svg>

          <div className="absolute flex flex-col items-center justify-center">
            <span className="text-4xl sm:text-5xl font-extrabold font-mono tracking-tight text-white drop-shadow-sm">
              {formattedTime}
            </span>
            <span className="text-xs font-semibold uppercase tracking-widest text-slate-400 mt-2 font-mono">
              {isFinished
                ? '🎉 Session Finished'
                : isRunning
                ? 'Deep Work in progress'
                : progressPercent === 0 ? 'Ready when you are' : 'Paused'}
            </span>
          </div>
        </div>

        {/* Post-Session Evaluation Banner */}
        {isFinished && (
          <div className="w-full mb-6 p-4 rounded-2xl bg-white/5 border border-purple-500/30 text-white animate-in fade-in zoom-in-95 duration-200 text-left">
            <div className="flex items-center gap-2 mb-2.5">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-purple-200">
                Focus session complete 🎉 Did you make progress?
              </h4>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleProgressChoice('yes')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  progressFeedback === 'yes'
                    ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-900/30'
                    : 'bg-white/5 text-slate-300 border-white/10 hover:bg-emerald-500/20 hover:text-emerald-200 hover:border-emerald-500/40'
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
                    ? 'bg-amber-600 text-white border-amber-500 shadow-md shadow-amber-900/30'
                    : 'bg-white/5 text-slate-300 border-white/10 hover:bg-amber-500/20 hover:text-amber-200 hover:border-amber-500/40'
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
                    ? 'bg-rose-600 text-white border-rose-500 shadow-md shadow-rose-900/30'
                    : 'bg-white/5 text-slate-300 border-white/10 hover:bg-rose-500/20 hover:text-rose-200 hover:border-rose-500/40'
                }`}
              >
                <ThumbsDown className="w-3.5 h-3.5" />
                <span>No</span>
              </button>
            </div>
          </div>
        )}

        {/* Timer Control Buttons */}
        <div className="road-focus-controls flex items-center gap-3 mb-4">
          <button
            onClick={() => {
              reset();
              setSessionLogged(false);
              setProgressFeedback(null);
            }}
            title="Reset timer" aria-label="Reset timer"
            className="p-3.5 text-slate-300 hover:text-white bg-white/10 hover:bg-white/15 border border-white/15 rounded-2xl transition-all cursor-pointer active:scale-95 backdrop-blur-xs"
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          {isRunning ? (
            <button
              onClick={pause}
              style={{ background: 'linear-gradient(135deg, rgb(var(--color-primary-600-rgb, 124 58 237)), rgb(var(--color-primary-700-rgb, 109 40 217)))' }}
              className="flex items-center gap-2.5 px-8 py-3.5 text-sm font-bold text-white rounded-2xl shadow-lg active:scale-95 transition-all cursor-pointer group"
            >
              <Pause className="w-4 h-4 fill-white" />
              <span>Pause focus</span>
            </button>
          ) : (
            <button
              onClick={handleStart}
              style={{ background: 'linear-gradient(135deg, rgb(var(--color-primary-600-rgb, 124 58 237)), rgb(var(--color-primary-700-rgb, 109 40 217)))' }}
              className="flex items-center gap-2.5 px-8 py-3.5 text-sm font-bold text-white rounded-2xl shadow-lg active:scale-95 transition-all cursor-pointer group"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>{progressPercent > 0 ? 'Resume focus' : 'Start focus'}</span>
            </button>
          )}

          {/* Mark as Done action */}
          {task.column !== 'DONE' && (
            <button
              onClick={() => {
                onMarkAsDone(task);
                onClose();
              }}
              title="Mark task as complete" aria-label="Finish task"
              className="flex items-center gap-2 px-5 py-3.5 text-xs font-bold text-emerald-300 hover:text-emerald-200 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 rounded-2xl transition-all cursor-pointer active:scale-95"
            >
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              <span className="hidden sm:inline">Finish Task</span>
            </button>
          )}
        </div>

        {/* Subtask Quick Checklist */}
        {totalSubtasks > 0 && (
          <div className="w-full pt-4 border-t border-white/10 text-left">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2 font-medium">
              <span className="flex items-center gap-1.5">
                <CheckSquare className="w-3.5 h-3.5" style={{ color: 'rgb(var(--color-primary-400-rgb, 167 139 250))' }} /> Check off steps
              </span>
              <span className="font-mono font-bold text-slate-300">{completedSubtasks}/{totalSubtasks}</span>
            </div>
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {task.subtasks.map((st) => (
                <label
                  key={st.id}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={st.completed}
                    onChange={() => onToggleSubtask(task.id, st.id)}
                    className="w-4 h-4 rounded bg-slate-900 border-white/20 cursor-pointer"
                    style={{ accentColor: 'rgb(var(--color-primary-500-rgb, 139 92 246))' }}
                  />
                  <span
                    className={`text-xs text-slate-200 ${
                      st.completed ? 'line-through text-slate-500' : ''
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
