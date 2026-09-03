import { useState, useEffect, useCallback, useMemo } from 'react';
import { Task, ColumnId, Priority, BoardStats, Recurrence } from '../types/task';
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

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>(() => dbService.getCachedTasks() || []);
  const [isLoading, setIsLoading] = useState<boolean>(() => !dbService.getCachedTasks());

  // Load tasks on mount in background & auto-reset recurring tasks for new day
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const rawTasks = await dbService.getAllTasks();
        const todayStr = getLocalDateString();

        // Auto-reset recurring tasks that were completed on previous days
        let hasReset = false;
        const processedTasks = rawTasks.map((t) => {
          if (
            t.recurrence &&
            t.column === 'DONE' &&
            t.lastCompletedDate &&
            t.lastCompletedDate < todayStr
          ) {
            hasReset = true;
            return {
              ...t,
              column: 'TODO' as ColumnId,
              subtasks: (t.subtasks || []).map((st) => ({ ...st, completed: false })),
              completedAt: undefined,
              updatedAt: Date.now(),
            };
          }
          return t;
        });

        if (hasReset) {
          processedTasks.forEach((t) => {
            if (
              t.recurrence &&
              t.column === 'TODO' &&
              t.lastCompletedDate &&
              t.lastCompletedDate < todayStr
            ) {
              dbService.saveTask(t);
            }
          });
        }

        if (mounted) {
          setTasks(processedTasks);
          dbService.setCachedTasks(processedTasks);
          setIsLoading(false);
        }
      } catch (err) {
        console.error('Failed to load tasks from IndexedDB:', err);
        if (mounted) setIsLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  // Compute Dashboard Statistics
  const stats: BoardStats = useMemo(() => {
    const unarchivedTasks = tasks.filter((t) => !t.archived);
    const total = unarchivedTasks.length;
    const backlog = unarchivedTasks.filter((t) => t.column === 'BACKLOG').length;
    const todo = unarchivedTasks.filter((t) => t.column === 'TODO').length;
    const doing = unarchivedTasks.filter((t) => t.column === 'DOING').length;
    const done = unarchivedTasks.filter((t) => t.column === 'DONE').length;
    const completionRate = total > 0 ? Math.round((done / total) * 100) : 0;

    const highImpactTasks = unarchivedTasks.filter((t) => t.impact === 'high');
    const highImpactActive = highImpactTasks.filter((t) => t.column !== 'DONE').length;
    const highImpactDoing = highImpactTasks.filter((t) => t.column === 'DOING').length;
    const highImpactDone = highImpactTasks.filter((t) => t.column === 'DONE').length;

    const todayCount = unarchivedTasks.filter((t) => t.isTodayTop3 && t.column !== 'DONE').length;
    const archivedCount = tasks.filter((t) => t.archived).length;
    const totalFocusMinutes = tasks.reduce((sum, t) => sum + (t.focusMinutes || 0), 0);

    return {
      total,
      backlog,
      todo,
      doing,
      done,
      completionRate,
      highImpactActive,
      highImpactDoing,
      highImpactDone,
      todayCount,
      archivedCount,
      totalFocusMinutes,
    };
  }, [tasks]);

  // Create Task
  const createTask = useCallback(
    async (taskData: {
      title: string;
      description?: string;
      column: ColumnId;
      priority: Priority;
      impact?: Task['impact'];
      recurrence?: Recurrence;
      streak?: number;
      why?: string;
      expectedOutcome?: string;
      result?: string;
      dueDate?: string;
      tag?: string;
      subtasks?: { id: string; title: string; completed: boolean }[];
      isTodayTop3?: boolean;
    }) => {
      const now = Date.now();
      const columnTasks = tasks.filter((t) => t.column === taskData.column && !t.archived);
      const newTask: Task = {
        id: `task-${now}-${Math.random().toString(36).substr(2, 7)}`,
        title: taskData.title.trim(),
        description: taskData.description?.trim() || undefined,
        column: taskData.column,
        priority: taskData.priority,
        impact: taskData.impact || null,
        recurrence: taskData.recurrence || null,
        streak: taskData.streak || 0,
        streakHistory: [],
        why: taskData.why?.trim() || undefined,
        expectedOutcome: taskData.expectedOutcome?.trim() || undefined,
        result: taskData.result?.trim() || undefined,
        dueDate: taskData.dueDate || undefined,
        tag: taskData.tag?.trim() || undefined,
        subtasks: taskData.subtasks || [],
        order: columnTasks.length,
        isTodayTop3: taskData.isTodayTop3 || false,
        focusMinutes: 0,
        createdAt: now,
        updatedAt: now,
        completedAt: taskData.column === 'DONE' ? now : undefined,
        lastCompletedDate: taskData.column === 'DONE' ? getLocalDateString() : undefined,
      };

      setTasks((prev) => {
        const next = [...prev, newTask];
        dbService.setCachedTasks(next);
        return next;
      });
      dbService.saveTask(newTask);

      if (newTask.column === 'DONE') {
        triggerCompletionConfetti();
      }

      return newTask;
    },
    [tasks]
  );

  // Update Task
  const updateTask = useCallback(async (id: string, updates: Partial<Omit<Task, 'id' | 'createdAt'>>) => {
    const todayStr = getLocalDateString();
    const yesterdayStr = getYesterdayDateString();

    setTasks((prev) => {
      const next = prev.map((t) => {
        if (t.id === id) {
          const isMarkingDone = updates.column && updates.column === 'DONE' && t.column !== 'DONE';
          const completedAt = isMarkingDone ? Date.now() : updates.column && updates.column !== 'DONE' ? undefined : t.completedAt;

          let streakUpdate = updates.streak !== undefined ? updates.streak : t.streak;
          let lastCompletedDateUpdate = updates.lastCompletedDate !== undefined ? updates.lastCompletedDate : t.lastCompletedDate;
          let streakHistoryUpdate = updates.streakHistory || t.streakHistory || [];

          if (isMarkingDone && (t.recurrence || updates.recurrence)) {
            if (t.lastCompletedDate === todayStr) {
              streakUpdate = t.streak || 1;
            } else if (t.lastCompletedDate === yesterdayStr) {
              streakUpdate = (t.streak || 0) + 1;
            } else {
              streakUpdate = 1;
            }
            lastCompletedDateUpdate = todayStr;
            if (!streakHistoryUpdate.includes(todayStr)) {
              streakHistoryUpdate = [...streakHistoryUpdate, todayStr];
            }
          }

          const updated: Task = {
            ...t,
            ...updates,
            streak: streakUpdate,
            lastCompletedDate: lastCompletedDateUpdate,
            streakHistory: streakHistoryUpdate,
            completedAt: completedAt !== undefined ? completedAt : t.completedAt,
            updatedAt: Date.now(),
          };

          if (isMarkingDone) {
            triggerCompletionConfetti();
          }
          return updated;
        }
        return t;
      });
      dbService.setCachedTasks(next);
      return next;
    });

    const target = tasks.find((t) => t.id === id);
    if (target) {
      const isMarkingDone = updates.column && updates.column === 'DONE' && target.column !== 'DONE';
      let streakUpdate = updates.streak !== undefined ? updates.streak : target.streak;
      let lastCompletedDateUpdate = updates.lastCompletedDate !== undefined ? updates.lastCompletedDate : target.lastCompletedDate;
      let streakHistoryUpdate = updates.streakHistory || target.streakHistory || [];

      if (isMarkingDone && (target.recurrence || updates.recurrence)) {
        if (target.lastCompletedDate === todayStr) {
          streakUpdate = target.streak || 1;
        } else if (target.lastCompletedDate === yesterdayStr) {
          streakUpdate = (target.streak || 0) + 1;
        } else {
          streakUpdate = 1;
        }
        lastCompletedDateUpdate = todayStr;
        if (!streakHistoryUpdate.includes(todayStr)) {
          streakHistoryUpdate = [...streakHistoryUpdate, todayStr];
        }
      }

      const updated: Task = {
        ...target,
        ...updates,
        streak: streakUpdate,
        lastCompletedDate: lastCompletedDateUpdate,
        streakHistory: streakHistoryUpdate,
        completedAt: isMarkingDone ? Date.now() : updates.column && updates.column !== 'DONE' ? undefined : target.completedAt,
        updatedAt: Date.now(),
      };
      dbService.saveTask(updated);
    }
  }, [tasks]);

  // Delete Task
  const deleteTask = useCallback(async (id: string) => {
    setTasks((prev) => {
      const next = prev.filter((t) => t.id !== id);
      dbService.setCachedTasks(next);
      return next;
    });
    dbService.deleteTask(id);
  }, []);

  // Move Task
  const moveTask = useCallback(
    async (taskId: string, targetColumn: ColumnId, targetIndex: number) => {
      setTasks((prev) => {
        const taskToMove = prev.find((t) => t.id === taskId);
        if (!taskToMove) return prev;

        const isMovingToDone = targetColumn === 'DONE' && taskToMove.column !== 'DONE';
        if (isMovingToDone) {
          triggerCompletionConfetti();
        }

        const todayStr = getLocalDateString();
        const yesterdayStr = getYesterdayDateString();
        let streakUpdate = taskToMove.streak;
        let lastCompletedDateUpdate = taskToMove.lastCompletedDate;
        let streakHistoryUpdate = taskToMove.streakHistory || [];

        if (isMovingToDone && taskToMove.recurrence) {
          if (taskToMove.lastCompletedDate === todayStr) {
            streakUpdate = taskToMove.streak || 1;
          } else if (taskToMove.lastCompletedDate === yesterdayStr) {
            streakUpdate = (taskToMove.streak || 0) + 1;
          } else {
            streakUpdate = 1;
          }
          lastCompletedDateUpdate = todayStr;
          if (!streakHistoryUpdate.includes(todayStr)) {
            streakHistoryUpdate = [...streakHistoryUpdate, todayStr];
          }
        }

        const remaining = prev.filter((t) => t.id !== taskId);

        const targetColTasks = remaining
          .filter((t) => t.column === targetColumn)
          .sort((a, b) => a.order - b.order);

        const updatedMovedTask: Task = {
          ...taskToMove,
          column: targetColumn,
          streak: streakUpdate,
          lastCompletedDate: lastCompletedDateUpdate,
          streakHistory: streakHistoryUpdate,
          completedAt: isMovingToDone ? Date.now() : targetColumn !== 'DONE' ? undefined : taskToMove.completedAt,
          updatedAt: Date.now(),
        };

        const clampedIndex = Math.max(0, Math.min(targetIndex, targetColTasks.length));
        targetColTasks.splice(clampedIndex, 0, updatedMovedTask);

        const updatedTargetColTasks = targetColTasks.map((t, idx) => ({
          ...t,
          order: idx,
        }));

        let updatedSourceColTasks: Task[] = [];
        if (taskToMove.column !== targetColumn) {
          const sourceColTasks = remaining
            .filter((t) => t.column === taskToMove.column)
            .sort((a, b) => a.order - b.order)
            .map((t, idx) => ({ ...t, order: idx }));
          updatedSourceColTasks = sourceColTasks;
        }

        const otherColumnTasks = remaining.filter(
          (t) => t.column !== targetColumn && t.column !== taskToMove.column
        );

        const newTasksList = [
          ...otherColumnTasks,
          ...updatedSourceColTasks,
          ...updatedTargetColTasks,
        ];

        dbService.setCachedTasks(newTasksList);

        const modifiedTasksToSave = [
          ...updatedTargetColTasks,
          ...updatedSourceColTasks,
        ];
        dbService.saveTasksBulk(modifiedTasksToSave).catch((err) => {
          console.error('Failed to persist task moves:', err);
        });

        return newTasksList;
      });
    },
    []
  );

  // Toggle Subtask
  const toggleSubtask = useCallback(async (taskId: string, subtaskId: string) => {
    setTasks((prev) => {
      const next = prev.map((t) => {
        if (t.id === taskId) {
          const updatedSubtasks = t.subtasks.map((st) =>
            st.id === subtaskId ? { ...st, completed: !st.completed } : st
          );
          const updated = { ...t, subtasks: updatedSubtasks, updatedAt: Date.now() };
          dbService.saveTask(updated);
          return updated;
        }
        return t;
      });
      dbService.setCachedTasks(next);
      return next;
    });
  }, []);

  // Toggle Today's Top 3 (Max 3 active)
  const toggleTodayTop3 = useCallback(async (taskId: string) => {
    setTasks((prev) => {
      const target = prev.find((t) => t.id === taskId);
      if (!target) return prev;

      const currentlySelected = prev.filter((t) => t.isTodayTop3 && t.column !== 'DONE');
      const willBeSelected = !target.isTodayTop3;

      if (willBeSelected && currentlySelected.length >= 3) {
        // Already 3 tasks selected, cannot add more without removing one
        return prev;
      }

      const next = prev.map((t) => {
        if (t.id === taskId) {
          return {
            ...t,
            isTodayTop3: willBeSelected,
            todayOrder: willBeSelected ? currentlySelected.length : undefined,
            updatedAt: Date.now(),
          };
        }
        return t;
      });

      dbService.setCachedTasks(next);
      const updated = next.find((t) => t.id === taskId);
      if (updated) dbService.saveTask(updated);
      return next;
    });
  }, []);

  // Set specific Today Top 3 tasks with ordered positions
  const setTodayTasks = useCallback(async (taskIds: string[]) => {
    const validIds = taskIds.slice(0, 3);
    setTasks((prev) => {
      const next = prev.map((t) => {
        const index = validIds.indexOf(t.id);
        if (index !== -1) {
          return {
            ...t,
            isTodayTop3: true,
            todayOrder: index,
            updatedAt: Date.now(),
          };
        } else if (t.isTodayTop3) {
          return {
            ...t,
            isTodayTop3: false,
            todayOrder: undefined,
            updatedAt: Date.now(),
          };
        }
        return t;
      });

      dbService.setCachedTasks(next);
      const modified = next.filter((t) => validIds.includes(t.id) || prev.find((p) => p.id === t.id && p.isTodayTop3));
      dbService.saveTasksBulk(modified);
      return next;
    });
  }, []);

  // Archive Task
  const archiveTask = useCallback(async (taskId: string) => {
    setTasks((prev) => {
      const next = prev.map((t) => {
        if (t.id === taskId) {
          return {
            ...t,
            archived: true,
            archivedAt: Date.now(),
            updatedAt: Date.now(),
          };
        }
        return t;
      });
      dbService.setCachedTasks(next);
      const updated = next.find((t) => t.id === taskId);
      if (updated) dbService.saveTask(updated);
      return next;
    });
  }, []);

  // Unarchive Task
  const unarchiveTask = useCallback(async (taskId: string) => {
    setTasks((prev) => {
      const next = prev.map((t) => {
        if (t.id === taskId) {
          return {
            ...t,
            archived: false,
            archivedAt: undefined,
            updatedAt: Date.now(),
          };
        }
        return t;
      });
      dbService.setCachedTasks(next);
      const updated = next.find((t) => t.id === taskId);
      if (updated) dbService.saveTask(updated);
      return next;
    });
  }, []);

  // Archive all completed tasks
  const archiveCompletedTasks = useCallback(async () => {
    const now = Date.now();
    setTasks((prev) => {
      const next = prev.map((t) => {
        if (t.column === 'DONE' && !t.archived) {
          return {
            ...t,
            archived: true,
            archivedAt: now,
            updatedAt: now,
          };
        }
        return t;
      });
      dbService.setCachedTasks(next);
      const modified = next.filter((t) => t.column === 'DONE' && t.archivedAt === now);
      if (modified.length > 0) {
        dbService.saveTasksBulk(modified);
      }
      return next;
    });
  }, []);

  // Record Focus Session
  const recordFocusSession = useCallback(
    async (sessionData: {
      taskId: string;
      taskTitle: string;
      impact?: Task['impact'];
      durationMinutes: number;
      progressQuality: 'yes' | 'partly' | 'no';
    }) => {
      const now = Date.now();
      const session = {
        id: `focus-${now}-${Math.random().toString(36).substr(2, 6)}`,
        taskId: sessionData.taskId,
        taskTitle: sessionData.taskTitle,
        impact: sessionData.impact,
        durationMinutes: sessionData.durationMinutes,
        progressQuality: sessionData.progressQuality,
        completedAt: now,
      };

      await dbService.saveFocusSession(session);

      // Increment task focus minutes
      setTasks((prev) => {
        const next = prev.map((t) => {
          if (t.id === sessionData.taskId) {
            return {
              ...t,
              focusMinutes: (t.focusMinutes || 0) + sessionData.durationMinutes,
              updatedAt: now,
            };
          }
          return t;
        });
        dbService.setCachedTasks(next);
        const updated = next.find((t) => t.id === sessionData.taskId);
        if (updated) dbService.saveTask(updated);
        return next;
      });
    },
    []
  );

  // Clear completed tasks
  const clearCompleted = useCallback(async () => {
    setTasks((prev) => {
      const next = prev.filter((t) => t.column !== 'DONE');
      dbService.setCachedTasks(next);
      return next;
    });
    await dbService.clearCompleted();
  }, []);

  // Export board as JSON backup
  const exportBoardData = useCallback(() => {
    const dataStr = JSON.stringify(tasks, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `fetsim-backup-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }, [tasks]);

  // Import board from JSON backup
  const importBoardData = useCallback(async (jsonFile: File): Promise<boolean> => {
    try {
      const text = await jsonFile.text();
      const imported = JSON.parse(text) as Task[];
      if (Array.isArray(imported)) {
        await dbService.clearAll();
        await dbService.saveTasksBulk(imported);
        setTasks(imported);
        dbService.setCachedTasks(imported);
        return true;
      }
    } catch (err) {
      console.error('Failed to import backup JSON:', err);
    }
    return false;
  }, []);

  // Clear all tasks
  const clearAllTasks = useCallback(async () => {
    setTasks([]);
    dbService.setCachedTasks([]);
    await dbService.clearAll();
  }, []);

  return {
    tasks,
    isLoading,
    stats,
    createTask,
    updateTask,
    deleteTask,
    moveTask,
    toggleSubtask,
    toggleTodayTop3,
    setTodayTasks,
    archiveTask,
    unarchiveTask,
    archiveCompletedTasks,
    recordFocusSession,
    clearCompleted,
    clearAllTasks,
    exportBoardData,
    importBoardData,
  };
}
