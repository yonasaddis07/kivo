import React, { useState } from 'react';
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
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { Task, ColumnId, ColumnDefinition } from '../types/task';
import { COLUMNS } from '../utils/helpers';
import { Column } from './Column';
import { TaskCard } from './TaskCard';

interface BoardProps {
  tasks: Task[];
  allTasks?: Task[];
  onMoveTask: (taskId: string, targetColumn: ColumnId, targetIndex: number) => void;
  onAddTask: (columnId: ColumnId) => void;
  onEditTask: (task: Task) => void;
  onFocusTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
}

export const Board: React.FC<BoardProps> = ({
  tasks,
  allTasks = [],
  onMoveTask,
  onAddTask,
  onEditTask,
  onFocusTask,
  onDeleteTask,
}) => {
  const [activeTask, setActiveTask] = useState<Task | null>(null);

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

    const currentTask = tasks.find((t) => t.id === activeId);
    if (!currentTask) return;

    // Check if dropped directly onto a Column container
    const isOverColumn = COLUMNS.some((col) => col.id === overId);
    if (isOverColumn) {
      const targetColumn = overId as ColumnId;
      const targetColTasks = tasks
        .filter((t) => t.column === targetColumn && t.id !== activeId)
        .sort((a, b) => a.order - b.order);

      const targetIndex = targetColTasks.length;
      onMoveTask(activeId, targetColumn, targetIndex);
      return;
    }

    // Dropped over another Task
    const overTask = tasks.find((t) => t.id === overId);
    if (overTask) {
      const targetColumn = overTask.column;
      const targetColTasks = tasks
        .filter((t) => t.column === targetColumn)
        .sort((a, b) => a.order - b.order);

      const overIndex = targetColTasks.findIndex((t) => t.id === overId);
      const targetIndex = overIndex >= 0 ? overIndex : targetColTasks.length;

      onMoveTask(activeId, targetColumn, targetIndex);
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 pb-8 overflow-x-auto">
        {COLUMNS.map((column: ColumnDefinition) => {
          const columnTasks = tasks
            .filter((t) => t.column === column.id)
            .sort((a, b) => a.order - b.order);

          return (
            <Column
              key={column.id}
              column={column}
              tasks={columnTasks}
              allTasks={allTasks}
              onAddTask={onAddTask}
              onEditTask={onEditTask}
              onFocusTask={onFocusTask}
              onDeleteTask={onDeleteTask}
            />
          );
        })}
      </div>

      {/* Drag Overlay for smooth card visual */}
      <DragOverlay dropAnimation={null}>
        {activeTask ? (
          <div className="w-[280px] sm:w-[300px]">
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
  );
};
