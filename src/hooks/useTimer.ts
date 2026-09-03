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
  const endTimeRef = useRef<number | null>(null);

  const formatTime = useCallback((seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }, []);

  const handleFinish = useCallback(() => {
    endTimeRef.current = null;
    setIsRunning(false);
    setIsFinished(true);
    soundService.playCompletionChime();
  }, []);

  useEffect(() => {
    if (isRunning && endTimeRef.current) {
      const updateRemainingTime = () => {
        if (!endTimeRef.current) return;

        const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
        setTimeLeft(remaining);

        if (remaining === 0) {
          if (timerRef.current) clearInterval(timerRef.current);
          timerRef.current = null;
          handleFinish();
        }
      };

      updateRemainingTime();
      timerRef.current = window.setInterval(() => {
        updateRemainingTime();
      }, 250);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isRunning, handleFinish]);

  const start = useCallback(() => {
    const duration = timeLeft === 0 ? initialSeconds : timeLeft;
    if (timeLeft === 0) {
      setTimeLeft(duration);
      setIsFinished(false);
    }
    endTimeRef.current = Date.now() + duration * 1000;
    setIsRunning(true);
    soundService.playSoftTick();
  }, [timeLeft, initialSeconds]);

  const pause = useCallback(() => {
    if (endTimeRef.current) {
      setTimeLeft(Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000)));
      endTimeRef.current = null;
    }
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
    endTimeRef.current = null;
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

