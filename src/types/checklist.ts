export type ChecklistCategory = 'general' | 'work' | 'personal' | 'shopping' | 'packing' | 'errands';

export interface ChecklistCategoryConfig {
  id: ChecklistCategory;
  label: string;
  icon: string;
  color: string;
}

export const CHECKLIST_CATEGORIES: Record<ChecklistCategory, ChecklistCategoryConfig> = {
  general: { id: 'general', label: 'General', icon: '📋', color: 'bg-slate-100 text-slate-700 border-slate-200' },
  work: { id: 'work', label: 'Work & Projects', icon: '💼', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  personal: { id: 'personal', label: 'Personal & Life', icon: '🧘', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  shopping: { id: 'shopping', label: 'Shopping & Buy', icon: '🛒', color: 'bg-amber-50 text-amber-800 border-amber-200' },
  packing: { id: 'packing', label: 'Packing & Travel', icon: '🧳', color: 'bg-sky-50 text-sky-700 border-sky-200' },
  errands: { id: 'errands', label: 'Errands & Quick', icon: '⚡', color: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export type ChecklistPriority = 'low' | 'medium' | 'high';

export interface ChecklistItem {
  id: string;
  title: string;
  completed: boolean;
  category: ChecklistCategory;
  priority?: ChecklistPriority;
  dueDate?: string; // YYYY-MM-DD
  notes?: string;
  order: number;
  completedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export interface ChecklistStats {
  total: number;
  completed: number;
  pending: number;
  completionRate: number;
}

export interface ChecklistPreset {
  title: string;
  category: ChecklistCategory;
  icon: string;
  items: string[];
}
