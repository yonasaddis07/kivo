import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Task, ColumnId, Priority, BoardStats, Recurrence, Subtask } from '../types/task';
import { dbService } from '../services/database';
import { parseBackupText } from '../services/backup';
import { getGcalEventSyncKey, type ExternalCalendarEvent } from '../utils/ical';
import { triggerCompletionConfetti, cleanTaskTitle } from '../utils/helpers';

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
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;

  const commitTasks = useCallback((next: Task[]) => {
    tasksRef.current = next;
    setTasks(next);
    dbService.setCachedTasks(next);
  }, []);

  // Load tasks on mount in background & auto-reset recurring tasks for new day
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const rawTasks = await dbService.getAllTasks();
        const todayStr = getLocalDateString();

        // Auto-clean any leading bullets/symbols on existing tasks & auto-reset recurring tasks
        const changedTasks: Task[] = [];
        const processedTasks = rawTasks.map((t) => {
          let updatedTask = t;
          let modified = false;
          const cleaned = cleanTaskTitle(t.title);
          if (cleaned && cleaned !== t.title) {
            modified = true;
            updatedTask = { ...updatedTask, title: cleaned, updatedAt: Date.now() };
          }
          if (
            updatedTask.recurrence &&
            updatedTask.column === 'DONE' &&
            updatedTask.lastCompletedDate &&
            updatedTask.lastCompletedDate < todayStr
          ) {
            modified = true;
            updatedTask = {
              ...updatedTask,
              column: 'TODO' as ColumnId,
              subtasks: (updatedTask.subtasks || []).map((st) => ({ ...st, completed: false })),
              completedAt: undefined,
              updatedAt: Date.now(),
            };
          }
          if (modified) changedTasks.push(updatedTask);
          return updatedTask;
        });

        if (changedTasks.length > 0) {
          await dbService.saveTasksBulk(changedTasks);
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
      dueTime?: string;
      tag?: string;
      subtasks?: { id: string; title: string; completed: boolean }[];
      isTodayTop3?: boolean;
      sourceGcalId?: string;
    }) => {
      const now = Date.now();
      const currentTasks = tasksRef.current;
      const columnTasks = currentTasks.filter((t) => t.column === taskData.column && !t.archived);
      const newTask: Task = {
        id: crypto.randomUUID(),
        title: cleanTaskTitle(taskData.title) || taskData.title.trim(),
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
        dueTime: taskData.dueDate ? taskData.dueTime || undefined : undefined,
        tag: taskData.tag?.trim() || undefined,
        subtasks: taskData.subtasks || [],
        order: columnTasks.length,
        isTodayTop3: taskData.isTodayTop3 || false,
        sourceGcalId: taskData.sourceGcalId || undefined,
        focusMinutes: 0,
        createdAt: now,
        updatedAt: now,
        completedAt: taskData.column === 'DONE' ? now : undefined,
        lastCompletedDate: taskData.column === 'DONE' ? getLocalDateString() : undefined,
      };

      commitTasks([...currentTasks, newTask]);
      await dbService.saveTask(newTask);

      if (newTask.column === 'DONE') {
        triggerCompletionConfetti();
      }

      return newTask;
    },
    [commitTasks]
  );

  // Update Task
  const updateTask = useCallback(async (id: string, updates: Partial<Omit<Task, 'id' | 'createdAt'>>) => {
    const target = tasksRef.current.find((task) => task.id === id);
    if (!target) return;

    const now = Date.now();
    const todayStr = getLocalDateString();
    const yesterdayStr = getYesterdayDateString();
    const isMarkingDone = updates.column === 'DONE' && target.column !== 'DONE';
    let streak = updates.streak !== undefined ? updates.streak : target.streak;
    let lastCompletedDate = updates.lastCompletedDate !== undefined ? updates.lastCompletedDate : target.lastCompletedDate;
    let streakHistory = updates.streakHistory || target.streakHistory || [];

    if (isMarkingDone && (target.recurrence || updates.recurrence)) {
      streak = target.lastCompletedDate === todayStr
        ? target.streak || 1
        : target.lastCompletedDate === yesterdayStr
          ? (target.streak || 0) + 1
          : 1;
      lastCompletedDate = todayStr;
      if (!streakHistory.includes(todayStr)) streakHistory = [...streakHistory, todayStr];
    }

    const sanitizedTitle = updates.title !== undefined
      ? cleanTaskTitle(updates.title) || updates.title.trim()
      : undefined;

    const mergedDueDate = updates.dueDate !== undefined ? updates.dueDate || undefined : target.dueDate;
    const mergedDueTime = mergedDueDate
      ? (updates.dueTime !== undefined ? updates.dueTime || undefined : target.dueTime)
      : undefined;

    const updated: Task = {
      ...target,
      ...updates,
      ...(sanitizedTitle !== undefined ? { title: sanitizedTitle } : {}),
      dueDate: mergedDueDate,
      dueTime: mergedDueTime,
      streak,
      lastCompletedDate,
      streakHistory,
      completedAt: isMarkingDone ? now : updates.column && updates.column !== 'DONE' ? undefined : target.completedAt,
      updatedAt: now,
    };

    commitTasks(tasksRef.current.map((task) => task.id === id ? updated : task));
    await dbService.saveTask(updated);
    if (isMarkingDone) triggerCompletionConfetti();
  }, [commitTasks]);

  // Delete Task
  const deleteTask = useCallback(async (id: string) => {
    commitTasks(tasksRef.current.filter((task) => task.id !== id));
    await dbService.deleteTask(id);
  }, [commitTasks]);

  // Move Task
  const moveTask = useCallback(
    async (taskId: string, targetColumn: ColumnId, targetIndex: number) => {
      const currentTasks = tasksRef.current;
      const taskToMove = currentTasks.find((task) => task.id === taskId);
      if (!taskToMove) return;

      const isMovingToDone = targetColumn === 'DONE' && taskToMove.column !== 'DONE';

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
        if (!streakHistoryUpdate.includes(todayStr)) streakHistoryUpdate = [...streakHistoryUpdate, todayStr];
      }

      const remaining = currentTasks.filter((task) => task.id !== taskId);
      const targetColTasks = remaining
        .filter((task) => task.column === targetColumn)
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
      const updatedTargetColTasks = targetColTasks.map((task, index) => ({ ...task, order: index }));

      const updatedSourceColTasks = taskToMove.column === targetColumn
        ? []
        : remaining
          .filter((task) => task.column === taskToMove.column)
          .sort((a, b) => a.order - b.order)
          .map((task, index) => ({ ...task, order: index }));

      const otherColumnTasks = remaining.filter(
        (task) => task.column !== targetColumn && task.column !== taskToMove.column
      );
      const next = [...otherColumnTasks, ...updatedSourceColTasks, ...updatedTargetColTasks];
      commitTasks(next);
      await dbService.saveTasksBulk([...updatedTargetColTasks, ...updatedSourceColTasks]);
      if (isMovingToDone) triggerCompletionConfetti();
    },
    [commitTasks]
  );

  // Toggle Subtask
  const toggleSubtask = useCallback(async (taskId: string, subtaskId: string) => {
    const target = tasksRef.current.find((task) => task.id === taskId);
    if (!target) return;
    const nextSubtasks = (target.subtasks || []).map((subtask) =>
      subtask.id === subtaskId ? { ...subtask, completed: !subtask.completed } : subtask
    );
    await updateTask(taskId, {
      subtasks: nextSubtasks,
    });
    const allDone = nextSubtasks.length > 0 && nextSubtasks.every((st) => st.completed);
    if (allDone) {
      triggerCompletionConfetti();
    }
  }, [updateTask]);

  // Add Subtask
  const addSubtask = useCallback(async (taskId: string, title: string) => {
    const target = tasksRef.current.find((task) => task.id === taskId);
    if (!target || !title.trim()) return;
    const newSub: Subtask = {
      id: crypto.randomUUID(),
      title: title.trim(),
      completed: false,
    };
    await updateTask(taskId, {
      subtasks: [...(target.subtasks || []), newSub],
    });
  }, [updateTask]);

  // Delete Subtask
  const deleteSubtask = useCallback(async (taskId: string, subtaskId: string) => {
    const target = tasksRef.current.find((task) => task.id === taskId);
    if (!target) return;
    await updateTask(taskId, {
      subtasks: (target.subtasks || []).filter((s) => s.id !== subtaskId),
    });
  }, [updateTask]);

  // Toggle Task Done
  const toggleTaskDone = useCallback(async (taskId: string) => {
    const target = tasksRef.current.find((task) => task.id === taskId);
    if (!target) return;
    if (target.column === 'DONE') {
      await moveTask(taskId, 'TODO', 0);
    } else {
      await moveTask(taskId, 'DONE', 0);
    }
  }, [moveTask]);

  // Toggle Today's Top 3 (Max 3 active)
  const toggleTodayTop3 = useCallback(async (taskId: string) => {
    const target = tasksRef.current.find((task) => task.id === taskId);
    if (!target) return;
    const selected = tasksRef.current.filter((task) => task.isTodayTop3 && task.column !== 'DONE' && !task.archived);
    const willBeSelected = !target.isTodayTop3;
    if (willBeSelected && selected.length >= 3) return;
    await updateTask(taskId, {
      isTodayTop3: willBeSelected,
      todayOrder: willBeSelected ? selected.length : undefined,
    });
  }, [updateTask]);

  // Set specific Today Top 3 tasks with ordered positions
  const setTodayTasks = useCallback(async (taskIds: string[]) => {
    const validIds = taskIds.slice(0, 3);
    const currentTasks = tasksRef.current;
    const now = Date.now();
    const next = currentTasks.map((task) => {
        const index = validIds.indexOf(task.id);
        if (index !== -1) {
          return {
            ...task,
            isTodayTop3: true,
            todayOrder: index,
            updatedAt: now,
          };
        } else if (task.isTodayTop3) {
          return {
            ...task,
            isTodayTop3: false,
            todayOrder: undefined,
            updatedAt: now,
          };
        }
        return task;
      });
    const modified = next.filter((task) => validIds.includes(task.id) || currentTasks.some((current) => current.id === task.id && current.isTodayTop3));
    commitTasks(next);
    await dbService.saveTasksBulk(modified);
  }, [commitTasks]);

  // Archive Task
  const archiveTask = useCallback(async (taskId: string) => {
    const now = Date.now();
    await updateTask(taskId, { archived: true, archivedAt: now });
  }, [updateTask]);

  // Unarchive Task
  const unarchiveTask = useCallback(async (taskId: string) => {
    await updateTask(taskId, { archived: false, archivedAt: undefined });
  }, [updateTask]);

  // Archive all completed tasks
  const archiveCompletedTasks = useCallback(async () => {
    const now = Date.now();
    const next = tasksRef.current.map((task) => {
        if (task.column === 'DONE' && !task.archived) {
          return {
            ...task,
            archived: true,
            archivedAt: now,
            updatedAt: now,
          };
        }
        return task;
      });
    const modified = next.filter((task) => task.column === 'DONE' && task.archivedAt === now);
    commitTasks(next);
    await dbService.saveTasksBulk(modified);
  }, [commitTasks]);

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
        id: crypto.randomUUID(),
        taskId: sessionData.taskId,
        taskTitle: sessionData.taskTitle,
        impact: sessionData.impact,
        durationMinutes: sessionData.durationMinutes,
        progressQuality: sessionData.progressQuality,
        completedAt: now,
      };

      await dbService.saveFocusSession(session);

      const target = tasksRef.current.find((task) => task.id === sessionData.taskId);
      if (target) {
        const updated = { ...target, focusMinutes: (target.focusMinutes || 0) + sessionData.durationMinutes, updatedAt: now };
        commitTasks(tasksRef.current.map((task) => task.id === target.id ? updated : task));
        await dbService.saveTask(updated);
      }
    },
    [commitTasks]
  );

  // Clear completed tasks (returns removed tasks so Undo can restore them)
  const clearCompleted = useCallback(async () => {
    const removed = tasksRef.current.filter((task) => task.column === 'DONE');
    commitTasks(tasksRef.current.filter((task) => task.column !== 'DONE'));
    await dbService.clearCompleted();
    return removed;
  }, [commitTasks]);

  // Bulk delete selected tasks (returns removed tasks for Undo)
  const deleteTasksBulk = useCallback(
    async (ids: string[]) => {
      if (ids.length === 0) return [];
      const idSet = new Set(ids);
      const removed = tasksRef.current.filter((task) => idSet.has(task.id));
      if (removed.length === 0) return [];
      commitTasks(tasksRef.current.filter((task) => !idSet.has(task.id)));
      await Promise.all(removed.map((task) => dbService.deleteTask(task.id)));
      return removed;
    },
    [commitTasks]
  );

  // Restore tasks (used by Undo after bulk delete or Clear Done)
  const restoreTasksBulk = useCallback(
    async (tasksToRestore: Task[]) => {
      if (tasksToRestore.length === 0) return;
      const existingIds = new Set(tasksRef.current.map((t) => t.id));
      const missing = tasksToRestore.filter((t) => !existingIds.has(t.id));
      if (missing.length === 0) return;
      commitTasks([...tasksRef.current, ...missing]);
      await Promise.all(missing.map((task) => dbService.saveTask(task)));
    },
    [commitTasks]
  );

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
      const backup = parseBackupText(text);
      const imported = 'legacyTasks' in backup ? backup.legacyTasks : backup.tasks;
      await dbService.replaceTasks(imported);
      commitTasks(imported);
      return true;
    } catch (err) {
      console.error('Failed to import backup JSON:', err);
    }
    return false;
  }, [commitTasks]);

  // Bulk / Single Convert Google Calendar Events -> Kanban Board Tasks (duplicate-safe)
  const convertCalendarEventsToBoard = useCallback(
    async (
      events: ExternalCalendarEvent[],
      options?: { column?: ColumnId; starForToday?: boolean }
    ): Promise<{ addedCount: number; skippedCount: number; undo?: () => void }> => {
      if (!events || events.length === 0) return { addedCount: 0, skippedCount: 0 };
      const targetColumn: ColumnId = options?.column || 'TODO';
      const starForToday = Boolean(options?.starForToday);

      const currentTasks = tasksRef.current;
      const existingKeys = new Set<string>();
      for (const t of currentTasks) {
        if (!t.archived && t.sourceGcalId) {
          existingKeys.add(t.sourceGcalId);
        }
      }

      const baseOrder = currentTasks.filter((t) => t.column === targetColumn && !t.archived).length;
      const now = Date.now();
      const newTasks: Task[] = [];
      let skippedCount = 0;

      for (const ev of events) {
        const syncKey = getGcalEventSyncKey(ev);
        if (existingKeys.has(syncKey)) {
          skippedCount += 1;
          continue;
        }
        existingKeys.add(syncKey);

        const descParts = [
          ev.location ? `📍 ${ev.location}` : '',
          ev.description?.trim() || '',
        ].filter(Boolean);

        newTasks.push({
          id: crypto.randomUUID(),
          title: cleanTaskTitle(ev.title) || ev.title.trim() || '(Calendar Event)',
          description: descParts.join('\n\n') || undefined,
          column: targetColumn,
          priority: 'medium',
          impact: null,
          recurrence: null,
          streak: 0,
          streakHistory: [],
          dueDate: ev.date,
          dueTime: ev.isAllDay ? undefined : ev.startTime,
          tag: 'Calendar',
          subtasks: [],
          order: baseOrder + newTasks.length,
          isTodayTop3: starForToday,
          sourceGcalId: syncKey,
          focusMinutes: 0,
          createdAt: now + newTasks.length,
          updatedAt: now + newTasks.length,
        });
      }

      if (newTasks.length === 0) {
        return { addedCount: 0, skippedCount };
      }

      const addedIds = new Set(newTasks.map((t) => t.id));
      commitTasks([...currentTasks, ...newTasks]);
      await dbService.saveTasksBulk(newTasks);

      const undo = () => {
        commitTasks(tasksRef.current.filter((t) => !addedIds.has(t.id)));
        for (const id of addedIds) {
          void dbService.deleteTask(id).catch(() => {});
        }
      };

      return { addedCount: newTasks.length, skippedCount, undo };
    },
    [commitTasks]
  );

  // Clear all tasks
  const clearAllTasks = useCallback(async () => {
    commitTasks([]);
    await dbService.clearAll();
  }, [commitTasks]);

  return {
    tasks,
    isLoading,
    stats,
    createTask,
    updateTask,
    deleteTask,
    moveTask,
    toggleSubtask,
    addSubtask,
    deleteSubtask,
    toggleTaskDone,
    toggleTodayTop3,
    setTodayTasks,
    archiveTask,
    unarchiveTask,
    archiveCompletedTasks,
    recordFocusSession,
    clearCompleted,
    deleteTasksBulk,
    restoreTasksBulk,
    clearAllTasks,
    exportBoardData,
    importBoardData,
    convertCalendarEventsToBoard,
  };
}
