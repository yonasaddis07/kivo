import confetti from 'canvas-confetti';
import { Priority, ColumnDefinition } from '../types/task';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { soundService } from '../services/sound';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function cleanTaskTitle(title: string): string {
  if (!title) return '';
  return title.replace(/^[\s•●▪◦·*–—\-]+/, '').trim();
}

export const COLUMNS: ColumnDefinition[] = [
  {
    id: 'BACKLOG',
    title: 'BACKLOG',
    iconName: 'Archive',
    emptyMessage: 'Nothing here yet.',
    accentColor: 'border-slate-300 text-slate-600',
  },
  {
    id: 'TODO',
    title: 'TODO',
    iconName: 'ListTodo',
    emptyMessage: 'No pending tasks.',
    accentColor: 'border-blue-400 text-blue-600',
  },
  {
    id: 'DOING',
    title: 'DOING',
    iconName: 'Zap',
    emptyMessage: 'Nothing in progress. Pick a task!',
    accentColor: 'border-purple-400 text-purple-600',
  },
  {
    id: 'DONE',
    title: 'DONE',
    iconName: 'CheckCircle2',
    emptyMessage: '🎉 No completed tasks yet.',
    accentColor: 'border-emerald-400 text-emerald-600',
  },
];

export function getPriorityBadge(priority: Priority): {
  label: string;
  className: string;
  dotColor: string;
} {
  switch (priority) {
    case 'high':
      return {
        label: 'HIGH',
        className: 'bg-rose-50 text-rose-700 border-rose-200',
        dotColor: 'bg-rose-500',
      };
    case 'medium':
      return {
        label: 'MED',
        className: 'bg-amber-50 text-amber-800 border-amber-200',
        dotColor: 'bg-amber-500',
      };
    case 'low':
    default:
      return {
        label: 'LOW',
        className: 'bg-slate-100 text-slate-700 border-slate-200',
        dotColor: 'bg-slate-400',
      };
  }
}

export function getPriorityBadgeClasses(priority: Priority): string {
  return getPriorityBadge(priority).className;
}

export function formatDueDate(dateString?: string): {
  text: string;
  isOverdue: boolean;
  isToday: boolean;
} | null {
  if (!dateString) return null;

  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [year, month, day] = dateString.split('-').map(Number);
    const dueDate = new Date(year, month - 1, day);
    dueDate.setHours(0, 0, 0, 0);

    const diffTime = dueDate.getTime() - today.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const formatted = `${monthNames[dueDate.getMonth()]} ${dueDate.getDate()}`;

    if (diffDays < 0) {
      return { text: `Overdue (${formatted})`, isOverdue: true, isToday: false };
    }
    if (diffDays === 0) {
      return { text: 'Due Today', isOverdue: false, isToday: true };
    }
    if (diffDays === 1) {
      return { text: 'Due Tomorrow', isOverdue: false, isToday: false };
    }
    return { text: `Due: ${formatted}`, isOverdue: false, isToday: false };
  } catch {
    return { text: `Due: ${dateString}`, isOverdue: false, isToday: false };
  }
}

function getThemeConfettiColors(): string[] {
  const fallback = ['#a855f7', '#9333ea', '#7e22ce', '#3b82f6'];
  try {
    const styles = getComputedStyle(document.documentElement);
    const colors = ['--color-primary-300-rgb', '--color-primary-500-rgb', '--color-primary-700-rgb']
      .map((name) => styles.getPropertyValue(name).trim())
      .filter(Boolean)
      .map((rgb) => '#' + rgb.split(/\s+/).map((n) => Number(n).toString(16).padStart(2, '0')).join(''));
    return colors.length ? [...colors, '#fbbf24', '#34d399'] : fallback;
  } catch {
    return fallback;
  }
}

export function triggerCompletionConfetti() {
  soundService.playSuccess();
  try {
    confetti({
      particleCount: 70,
      spread: 70,
      startVelocity: 38,
      ticks: 180,
      origin: { y: 0.7 },
      colors: getThemeConfettiColors(),
      disableForReducedMotion: true,
    });
  } catch {
    // Ignore
  }
}
