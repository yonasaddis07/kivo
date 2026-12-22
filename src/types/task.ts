export type ColumnId = 'BACKLOG' | 'TODO' | 'DOING' | 'DONE';

export type Priority = 'low' | 'medium' | 'high';

export type Impact = 'high' | 'medium' | 'low' | null;

export type Recurrence = 'daily' | 'weekdays' | 'weekly' | null;

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  column: ColumnId;
  priority: Priority;
  impact?: Impact;
  recurrence?: Recurrence; // 'daily' | 'weekdays' | 'weekly' | null
  streak?: number; // Current streak count
  lastCompletedDate?: string; // YYYY-MM-DD
  streakHistory?: string[]; // Array of YYYY-MM-DD completion dates
  why?: string;
  expectedOutcome?: string;
  result?: string;
  dueDate?: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm, local time on dueDate; omitted for all-day tasks
  tag?: string;
  subtasks: Subtask[];
  order: number;
  createdAt: number;
  updatedAt: number;
  completedAt?: number;
  archived?: boolean;
  archivedAt?: number;
  focusMinutes?: number;
  isTodayTop3?: boolean;
  todayOrder?: number;
  sourceGcalId?: string; // Deduplication key when converted from a Google Calendar event
}

export interface ColumnDefinition {
  id: ColumnId;
  title: string;
  iconName: string;
  emptyMessage: string;
  accentColor: string;
}

export type PriorityFilter = 'all' | 'high' | 'medium' | 'low';

export type ImpactFilter = 'all' | 'high' | 'medium' | 'low' | 'unrated';

export interface BoardStats {
  total: number;
  backlog: number;
  todo: number;
  doing: number;
  done: number;
  completionRate: number;
  highImpactActive: number;
  highImpactDoing: number;
  highImpactDone: number;
  todayCount: number;
  archivedCount: number;
  totalFocusMinutes: number;
}

export interface WeeklyReview {
  id: string;
  weekKey: string; // e.g. "2026-W35"
  createdValue: string; // What created the most value?
  wastedTime: string; // What wasted my time?
  doMoreOf: string; // What should I do more of?
  doLessOf: string; // What should I do less of?
  stopDoing: string; // What should I stop?
  nextWeekFocus: string; // What matters next week?
  completedTaskIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface FocusSession {
  id: string;
  taskId: string;
  taskTitle: string;
  impact?: Impact;
  durationMinutes: number;
  progressQuality: 'yes' | 'partly' | 'no';
  completedAt: number;
}


