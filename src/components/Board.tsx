import React, { useState, useRef, useEffect, useCallback, useMemo, memo } from 'react';
import {
  DndContext,
  DragOverlay,
  DragStartEvent,
  DragOverEvent,
  DragEndEvent,
  useSensor,
  useSensors,
  PointerSensor,
  KeyboardSensor,
  closestCorners,
  defaultDropAnimationSideEffects,
  DropAnimation,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { Task, ColumnId, ColumnDefinition } from '../types/task';
import { COLUMNS } from '../utils/helpers';
import { Column } from './Column';
import { TaskCard } from './TaskCard';
import { Trash2, CheckSquare, X } from 'lucide-react';

interface BoardProps {
  tasks: Task[];
  allTasks?: Task[];
  onMoveTask: (taskId: string, targetColumn: ColumnId, targetIndex: number) => void;
  onAddTask: (columnId: ColumnId) => void;
  onQuickAddTask?: (columnId: ColumnId, rawInput: string) => void;
  onEditTask: (task: Task) => void;
  onFocusTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onToggleTaskDone?: (taskId: string) => void;
  onToggleToday?: (taskId: string) => void;
  onToggleSubtask?: (taskId: string, subtaskId: string) => void;
  onAddSubtask?: (taskId: string, title: string) => void;
  onDeleteSubtask?: (taskId: string, subtaskId: string) => void;
  onDeleteTasksBulk?: (taskIds: string[]) => Promise<void> | void;
  onClearDone?: () => void;
}

const dropAnimation: DropAnimation = {
  duration: 220,
  easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
  sideEffects: defaultDropAnimationSideEffects({
    styles: { active: { opacity: '0.35' } },
  }),
};

const BoardComponent: React.FC<BoardProps> = ({
  tasks,
  allTasks = [],
  onMoveTask,
  onAddTask,
  onQuickAddTask,
  onEditTask,
  onFocusTask,
  onDeleteTask,
  onToggleTaskDone,
  onToggleToday,
  onToggleSubtask,
  onAddSubtask,
  onDeleteSubtask,
  onDeleteTasksBulk,
  onClearDone,
}) => {
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [activeMobileColumn, setActiveMobileColumn] = useState<ColumnId>('TODO');
  const activeMobileColumnRef = useRef<ColumnId>(activeMobileColumn);
  activeMobileColumnRef.current = activeMobileColumn;
  const columnRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  // Group & sort once per tasks change so each memoized Column gets a stable array
  const tasksByColumn = useMemo(() => {
    const groups: Record<string, Task[]> = {};
    COLUMNS.forEach((col) => {
      groups[col.id] = [];
    });
    tasks.forEach((t) => {
      if (!groups[t.column]) groups[t.column] = [];
      groups[t.column].push(t);
    });
    Object.values(groups).forEach((list) => list.sort((a, b) => a.order - b.order));
    return groups;
  }, [tasks]);

  const otherColumnsEmpty = useMemo(() => {
    return (
      (tasksByColumn['TODO']?.length || 0) === 0 &&
      (tasksByColumn['DOING']?.length || 0) === 0 &&
      (tasksByColumn['DONE']?.length || 0) === 0
    );
  }, [tasksByColumn]);

  // Configure sensors for smooth click vs drag detection
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const task = tasks.find((t) => t.id === active.id);
    if (task) {
      setActiveTask(task);
    }
  };

  const handleDragOver = (_event: DragOverEvent) => {};

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveTask(null);

    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;
    if (activeId === overId) return;

    // Indices must be computed against the full task list (same list moveTask uses),
    // not the filtered view, otherwise cards land in the wrong slot when filters are active.
    const sourceTasks = allTasks.length > 0 ? allTasks : tasks;
    const currentTask = sourceTasks.find((t) => t.id === activeId);
    if (!currentTask) return;

    const columnTasksWithoutActive = (col: ColumnId) =>
      sourceTasks
        .filter((t) => t.column === col && t.id !== activeId)
        .sort((a, b) => a.order - b.order);

    // Check if dropped directly onto a Column container
    const isOverColumn = COLUMNS.some((col) => col.id === overId);
    if (isOverColumn) {
      const targetColumn = overId as ColumnId;
      onMoveTask(activeId, targetColumn, columnTasksWithoutActive(targetColumn).length);
      return;
    }

    // Dropped over another Task
    const overTask = sourceTasks.find((t) => t.id === overId);
    if (overTask) {
      const targetColumn = overTask.column;
      const remaining = columnTasksWithoutActive(targetColumn);
      const overIndex = remaining.findIndex((t) => t.id === overId);
      if (overIndex < 0) {
        onMoveTask(activeId, targetColumn, remaining.length);
        return;
      }

      // When moving down within the same column, place the card *after* the hovered one
      const movingDown =
        currentTask.column === targetColumn && currentTask.order < overTask.order;
      onMoveTask(activeId, targetColumn, movingDown ? overIndex + 1 : overIndex);
    }
  };

  const handleAdvanceTask = useCallback((taskId: string, targetCol: ColumnId) => {
    // moveTask clamps the index, so a large value appends to the end of the column
    onMoveTask(taskId, targetCol, Number.MAX_SAFE_INTEGER);
  }, [onMoveTask]);

  const handleToggleSelectMode = useCallback(() => {
    setIsSelectionMode((prev) => {
      if (prev) setSelectedIds(new Set());
      return !prev;
    });
  }, []);

  const handleToggleSelectTask = useCallback((taskId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(taskId)) next.delete(taskId);
      else next.add(taskId);
      return next;
    });
  }, []);

  const doneColumnTasks = tasksByColumn['DONE'] ?? [];

  const handleSelectAllDone = useCallback(() => {
    setSelectedIds(new Set(doneColumnTasks.map((t) => t.id)));
  }, [doneColumnTasks]);

  const handleConfirmDeleteSelected = useCallback(async () => {
    if (selectedIds.size === 0 || !onDeleteTasksBulk) return;
    const ids = Array.from(selectedIds);
    await onDeleteTasksBulk(ids);
    setSelectedIds(new Set());
    setIsSelectionMode(false);
  }, [selectedIds, onDeleteTasksBulk]);

  // Keep mobile pill synced when user scrolls horizontally
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    let timeoutId: number;
    const handleScroll = () => {
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        const containerLeft = container.getBoundingClientRect().left;
        let closestCol: ColumnId = activeMobileColumnRef.current;
        let minDiff = Infinity;

        COLUMNS.forEach((col) => {
          const el = columnRefs.current[col.id];
          if (el) {
            const diff = Math.abs(el.getBoundingClientRect().left - containerLeft);
            if (diff < minDiff) {
              minDiff = diff;
              closestCol = col.id;
            }
          }
        });

        if (closestCol !== activeMobileColumnRef.current) {
          setActiveMobileColumn(closestCol);
        }
      }, 60);
    };

    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      container.removeEventListener('scroll', handleScroll);
      window.clearTimeout(timeoutId);
    };
  }, []);

  return (
    <div className="h-full min-h-0 flex flex-col">
      {/* Mobile & Tablet Column Selector Segment */}
      <div className="xl:hidden flex items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl overflow-x-auto scrollbar-none mb-2.5 shrink-0">
        {COLUMNS.map((col) => {
          const count = tasksByColumn[col.id]?.length ?? 0;
          const isActive = activeMobileColumn === col.id;
          const dotColor =
            col.id === 'BACKLOG'
              ? 'bg-slate-400'
              : col.id === 'TODO'
              ? 'bg-indigo-500'
              : col.id === 'DOING'
              ? 'bg-amber-500'
              : 'bg-emerald-500';

          return (
            <button
              key={col.id}
              type="button"
              onClick={() => {
                setActiveMobileColumn(col.id);
                columnRefs.current[col.id]?.scrollIntoView({
                  behavior: 'smooth',
                  inline: 'center',
                  block: 'nearest',
                });
              }}
              className={`flex-1 min-w-[76px] py-1.5 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer active:scale-95 ${
                isActive
                  ? 'bg-white text-slate-950 shadow-xs ring-1 ring-slate-200/90 font-extrabold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/40'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${dotColor}`} />
              <span>{col.title}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                  isActive ? 'bg-violet-100 text-violet-800' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div
          ref={scrollContainerRef}
          className={`flex-1 min-h-0 flex xl:grid ${
            otherColumnsEmpty ? 'xl:grid-cols-[1.6fr_1fr_1fr_1fr]' : 'xl:grid-cols-4'
          } xl:grid-rows-[minmax(0,1fr)] gap-3 items-stretch overflow-x-auto overflow-y-hidden xl:overflow-hidden kanban-snap-container pb-2 xl:pb-0`}
        >
          {COLUMNS.map((column: ColumnDefinition) => {
            const columnTasks = tasksByColumn[column.id] ?? [];

            return (
              <div
                key={column.id}
                ref={(el) => {
                  columnRefs.current[column.id] = el;
                }}
                className="w-[86vw] sm:w-[350px] md:w-[380px] xl:w-auto shrink-0 xl:shrink kanban-snap-column h-full min-h-0 flex flex-col"
              >
                <Column
                  column={column}
                  tasks={columnTasks}
                  onAddTask={onAddTask}
                  onQuickAddTask={onQuickAddTask}
                  onEditTask={onEditTask}
                  onFocusTask={onFocusTask}
                  onDeleteTask={onDeleteTask}
                  onAdvanceTask={handleAdvanceTask}
                  onToggleTaskDone={onToggleTaskDone}
                  onToggleToday={onToggleToday}
                  onToggleSubtask={onToggleSubtask}
                  onAddSubtask={onAddSubtask}
                  onDeleteSubtask={onDeleteSubtask}
                  onClearDone={onClearDone}
                  isSelectionMode={isSelectionMode}
                  selectedIds={selectedIds}
                  onToggleSelectMode={onDeleteTasksBulk ? handleToggleSelectMode : undefined}
                  onToggleSelectTask={handleToggleSelectTask}
                />
              </div>
            );
          })}
        </div>

        {/* Drag Overlay for smooth card visual */}
        <DragOverlay dropAnimation={dropAnimation}>
          {activeTask ? (
            <div className="w-[280px] sm:w-[320px] pointer-events-none drag-overlay-lift rounded-xl">
              <TaskCard
                task={activeTask}
                onEdit={() => {}}
                onFocus={() => {}}
                isOverlay
              />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Floating Bulk Delete Toolbar when selecting cards */}
      {isSelectionMode && (
        <div className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-3.5 py-2 rounded-2xl glass-panel shadow-2xl border border-rose-300/60 dark:border-rose-500/40 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <span className="text-xs font-extrabold text-slate-800 dark:text-white px-1">
            {selectedIds.size} selected
          </span>
          {doneColumnTasks.length > 0 && (
            <button
              type="button"
              onClick={handleSelectAllDone}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>All Done ({doneColumnTasks.length})</span>
            </button>
          )}
          <button
            type="button"
            disabled={selectedIds.size === 0}
            onClick={() => void handleConfirmDeleteSelected()}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete{selectedIds.size > 0 ? ` (${selectedIds.size})` : ''}</span>
          </button>
          <button
            type="button"
            onClick={handleToggleSelectMode}
            aria-label="Cancel selection"
            className="p-1.5 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export const Board = memo(BoardComponent);
