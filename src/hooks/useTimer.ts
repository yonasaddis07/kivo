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
  const [totalDuration, setTotalDuration] = useState<number>(initialSeconds);
  const [timeLeft, setTimeLeft] = useState<number>(initialSeconds);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isFinished, setIsFinished] = useState<boolean>(false);
  const timerRef = useRef<number | null>(null);
  const endTimeRef = useRef<number | null>(null);
  const timeLeftRef = useRef<number>(initialSeconds);
  const totalDurationRef = useRef<number>(initialSeconds);
  const isRunningRef = useRef<boolean>(false);
  timeLeftRef.current = timeLeft;
  totalDurationRef.current = totalDuration;
  isRunningRef.current = isRunning;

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
        setTimeLeft((prev) => (prev === remaining ? prev : remaining));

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
    const currentLeft = timeLeftRef.current;
    const total = totalDurationRef.current;
    const duration = currentLeft === 0 ? total : currentLeft;
    if (currentLeft === 0) {
      setTimeLeft(duration);
      setIsFinished(false);
    }
    endTimeRef.current = Date.now() + duration * 1000;
    setIsRunning(true);
    soundService.playSoftTick();
  }, []);

  const pause = useCallback(() => {
    if (endTimeRef.current) {
      setTimeLeft(Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000)));
      endTimeRef.current = null;
    }
    setIsRunning(false);
    soundService.playSoftTick();
  }, []);

  const toggle = useCallback(() => {
    if (isRunningRef.current) {
      pause();
    } else {
      start();
    }
  }, [pause, start]);

  const reset = useCallback((nextSeconds?: number) => {
    const target = nextSeconds ?? totalDurationRef.current;
    if (nextSeconds !== undefined) setTotalDuration(nextSeconds);
    setIsRunning(false);
    setIsFinished(false);
    setTimeLeft(target);
    endTimeRef.current = null;
    soundService.playSoftTick();
  }, []);

  const setDuration = useCallback((seconds: number) => {
    setIsRunning(false);
    setIsFinished(false);
    setTotalDuration(seconds);
    setTimeLeft(seconds);
    endTimeRef.current = null;
    soundService.playSoftTick();
  }, []);

  const progressPercent = totalDuration > 0
    ? Math.min(100, Math.max(0, ((totalDuration - timeLeft) / totalDuration) * 100))
    : 0;

  return {
    timeLeft,
    isRunning,
    isFinished,
    totalDuration,
    progressPercent,
    formattedTime: formatTime(timeLeft),
    start,
    pause,
    toggle,
    reset,
    setDuration,
  };
}
