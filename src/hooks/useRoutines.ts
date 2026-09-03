import { useState, useEffect, useCallback, useMemo } from 'react';
import { Routine, RoutineCategory, RoutineStats } from '../types/routine';
import { dbService } from '../services/database';
import { triggerCompletionConfetti } from '../utils/helpers';

function getLocalDateString(d: Date = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getYesterdayDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getLocalDateString(d);
}

export function useRoutines() {
  const [routines, setRoutines] = useState<Routine[]>(() => dbService.getCachedRoutines() || []);
  const [isLoading, setIsLoading] = useState<boolean>(() => !dbService.getCachedRoutines());

  // Load routines on mount & auto-reset completed status for a new day
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const rawRoutines = await dbService.getAllRoutines();
        const todayStr = getLocalDateString();

        let hasReset = false;
        const processed = rawRoutines.map((r) => {
          if (r.completed && r.lastCompletedDate && r.lastCompletedDate < todayStr) {
            hasReset = true;
            return {
              ...r,
              completed: false,
              updatedAt: Date.now(),
            };
          }
          return r;
        });

        if (hasReset) {
          processed.forEach((r) => {
            if (r.lastCompletedDate && r.lastCompletedDate < todayStr) {
              dbService.saveRoutine(r);
            }
          });
        }

        if (mounted) {
          setRoutines(processed);
          dbService.setCachedRoutines(processed);
          setIsLoading(false);
        }
      } catch (err) {
        console.error('Failed to load routines:', err);
        if (mounted) setIsLoading(false);
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, []);

  // Compute Statistics
  const stats: RoutineStats = useMemo(() => {
    const total = routines.length;
    const completed = routines.filter((r) => r.completed).length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    const bestStreak = routines.reduce((max, r) => Math.max(max, r.streak || 0), 0);

    return {
      total,
      completed,
      completionRate,
      bestStreak,
    };
  }, [routines]);

  // Create Routine
  const addRoutine = useCallback(
    async (params: {
      title: string;
      icon?: string;
      category?: RoutineCategory;
    }): Promise<Routine> => {
      const now = Date.now();
      const newRoutine: Routine = {
        id: `routine-${now}-${Math.random().toString(36).substr(2, 6)}`,
        title: params.title.trim(),
        icon: params.icon || '✨',
        category: params.category || 'general',
        completed: false,
        streak: 0,
        streakHistory: [],
        order: routines.length,
        createdAt: now,
        updatedAt: now,
      };

      setRoutines((prev) => {
        const next = [...prev, newRoutine];
        dbService.setCachedRoutines(next);
        return next;
      });

      await dbService.saveRoutine(newRoutine);
      return newRoutine;
    },
    [routines.length]
  );

  // Toggle Routine Completion
  const toggleRoutine = useCallback(
    async (id: string) => {
      const todayStr = getLocalDateString();
      const yesterdayStr = getYesterdayDateString();

      setRoutines((prev) => {
        const next = prev.map((r) => {
          if (r.id === id) {
            const nextCompleted = !r.completed;
            let streakUpdate = r.streak || 0;
            let lastCompletedDateUpdate = r.lastCompletedDate;
            let streakHistoryUpdate = r.streakHistory || [];

            if (nextCompleted) {
              // Marking as completed
              if (r.lastCompletedDate === todayStr) {
                streakUpdate = r.streak || 1;
              } else if (r.lastCompletedDate === yesterdayStr) {
                streakUpdate = (r.streak || 0) + 1;
              } else {
                streakUpdate = 1;
              }
              lastCompletedDateUpdate = todayStr;
              if (!streakHistoryUpdate.includes(todayStr)) {
                streakHistoryUpdate = [...streakHistoryUpdate, todayStr];
              }
              triggerCompletionConfetti();
            } else {
              // Unmarking
              streakUpdate = Math.max(0, (r.streak || 1) - 1);
            }

            const updated: Routine = {
              ...r,
              completed: nextCompleted,
              streak: streakUpdate,
              lastCompletedDate: lastCompletedDateUpdate,
              streakHistory: streakHistoryUpdate,
              updatedAt: Date.now(),
            };

            dbService.saveRoutine(updated);
            return updated;
          }
          return r;
        });

        dbService.setCachedRoutines(next);
        return next;
      });
    },
    []
  );

  // Delete Routine
  const deleteRoutine = useCallback(async (id: string) => {
    setRoutines((prev) => {
      const next = prev.filter((r) => r.id !== id);
      dbService.setCachedRoutines(next);
      return next;
    });
    await dbService.deleteRoutine(id);
  }, []);

  // Clear All Routines
  const clearAllRoutines = useCallback(async () => {
    setRoutines([]);
    dbService.setCachedRoutines([]);
    await dbService.clearAllRoutines();
  }, []);

  return {
    routines,
    stats,
    isLoading,
    addRoutine,
    toggleRoutine,
    deleteRoutine,
    clearAllRoutines,
  };
}
