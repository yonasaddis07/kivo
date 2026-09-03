export type RoutineCategory = 'household' | 'health' | 'morning' | 'evening' | 'general';

export interface Routine {
  id: string;
  title: string;
  icon: string;
  category: RoutineCategory;
  completed: boolean; // completed for current date
  streak: number; // consecutive day streak
  lastCompletedDate?: string; // YYYY-MM-DD
  streakHistory?: string[]; // array of completed dates (YYYY-MM-DD)
  order: number;
  createdAt: number;
  updatedAt: number;
}

export interface RoutinePresetItem {
  label: string;
  icon: string;
  category: RoutineCategory;
}

export interface RoutineStats {
  total: number;
  completed: number;
  completionRate: number;
  bestStreak: number;
}
