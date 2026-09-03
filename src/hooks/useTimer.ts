import { useState, useEffect, useCallback, useRef } from 'react';
import { soundService } from '../services/sound';

export const FOCUS_DURATION_SECONDS = 25 * 60; // 25 minutes

export interface TimerState {
  timeLeft: number;
  isRunning: boolean;
  isFinished: boolean;
  totalDuration: number;
  progressPercent: number;
  formattedTime: string;
}

export function useTimer(initialSeconds: number = FOCUS_DURATION_SECONDS) {
  const [timeLeft, setTimeLeft] = useState<number>(initialSeconds);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isFinished, setIsFinished] = useState<boolean>(false);
  const timerRef = useRef<number | null>(null);

  const formatTime = useCallback((seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }, []);

  const handleFinish = useCallback(() => {
    setIsRunning(false);
    setIsFinished(true);
    soundService.playCompletionChime();
  }, []);

  useEffect(() => {
    if (isRunning && timeLeft > 0) {
      timerRef.current = window.setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            handleFinish();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isRunning, timeLeft, handleFinish]);

  const start = useCallback(() => {
    if (timeLeft === 0) {
      setTimeLeft(initialSeconds);
      setIsFinished(false);
    }
    setIsRunning(true);
    soundService.playSoftTick();
  }, [timeLeft, initialSeconds]);

  const pause = useCallback(() => {
    setIsRunning(false);
    soundService.playSoftTick();
  }, []);

  const toggle = useCallback(() => {
    if (isRunning) {
      pause();
    } else {
      start();
    }
  }, [isRunning, pause, start]);

  const reset = useCallback(() => {
    setIsRunning(false);
    setIsFinished(false);
    setTimeLeft(initialSeconds);
    soundService.playSoftTick();
  }, [initialSeconds]);

  const progressPercent = Math.min(100, Math.max(0, ((initialSeconds - timeLeft) / initialSeconds) * 100));

  return {
    timeLeft,
    isRunning,
    isFinished,
    totalDuration: initialSeconds,
    progressPercent,
    formattedTime: formatTime(timeLeft),
    start,
    pause,
    toggle,
    reset,
  };
}
