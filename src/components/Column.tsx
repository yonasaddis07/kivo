import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Task, ColumnDefinition } from '../types/task';
import { TaskCard } from './TaskCard';
import { Plus, Archive, ListTodo, Zap, CheckCircle2, Inbox } from 'lucide-react';

interface ColumnProps {
  column: ColumnDefinition;
  tasks: Task[];
  allTasks?: Task[];
  onAddTask: (columnId: ColumnDefinition['id']) => void;
  onEditTask: (task: Task) => void;
  onFocusTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
}

export const Column: React.FC<ColumnProps> = ({
  column,
  tasks,
  allTasks: _allTasks = [],
  onAddTask,
  onEditTask,
  onFocusTask,
  onDeleteTask,
}) => {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: {
      type: 'Column',
      columnId: column.id,
    },
  });

  const getColumnIcon = (iconName: string) => {
    switch (iconName) {
      case 'Archive':
        return <Archive className="w-3.5 h-3.5 text-slate-400" />;
      case 'ListTodo':
        return <ListTodo className="w-3.5 h-3.5 text-blue-500" />;
      case 'Zap':
        return <Zap className="w-3.5 h-3.5 text-purple-500" />;
      case 'CheckCircle2':
        return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />;
      default:
        return <Inbox className="w-3.5 h-3.5 text-slate-400" />;
    }
  };

  const taskIds = tasks.map((t) => t.id);

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col flex-1 min-w-[270px] sm:min-w-[280px] max-w-full bg-slate-100/60 rounded-2xl border transition-all duration-150 ${
        isOver
          ? 'border-purple-400 ring-2 ring-purple-400/20 bg-slate-100/90 shadow-sm'
          : 'border-slate-200/80 shadow-2xs'
      }`}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-200/70 bg-white/80 backdrop-blur-xs rounded-t-2xl">
        <div className="flex items-center gap-2">
          {getColumnIcon(column.iconName)}
          <h2 className="text-xs font-bold tracking-wider text-slate-800 uppercase font-mono">
            {column.title}
          </h2>
          <span className="px-2 py-0.5 text-[10px] font-semibold font-mono text-slate-600 bg-slate-100 rounded-full">
            {tasks.length}
          </span>
        </div>

        {/* Small + Button */}
        <button
          onClick={() => onAddTask(column.id)}
          title={`Add task to ${column.title}`}
          aria-label={`Add task to ${column.title}`}
          className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Task List / Drop Area */}
      <div className="flex-1 p-2.5 space-y-2.5 overflow-y-auto min-h-[380px] max-h-[calc(100vh-210px)]">
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onEdit={onEditTask}
              onFocus={onFocusTask}
              onDelete={onDeleteTask}
            />
          ))}
        </SortableContext>

        {/* Subtle Empty State: No tasks + Add task */}
        {tasks.length === 0 ? (
          <div className="h-36 flex flex-col items-center justify-center text-center p-4 border border-dashed border-slate-200/90 rounded-xl bg-white/40">
            <span className="text-xs font-medium text-slate-400">No tasks in {column.title.toLowerCase()}</span>
            <button
              onClick={() => onAddTask(column.id)}
              className="mt-2 inline-flex items-center gap-1 text-xs text-purple-700 hover:text-purple-800 font-semibold px-2.5 py-1 bg-purple-50/80 hover:bg-purple-100 rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Add task
            </button>
          </div>
        ) : (
          /* Subtle + Add task at bottom when tasks exist */
          <button
            onClick={() => onAddTask(column.id)}
            className="w-full py-1.5 px-2 text-xs font-medium text-slate-400 hover:text-slate-700 hover:bg-white/80 rounded-xl border border-transparent hover:border-slate-200/60 transition-all flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Add task</span>
          </button>
        )}
      </div>
    </div>
  );
};

