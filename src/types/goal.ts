export type GoalCategory = 'work' | 'learning' | 'health' | 'personal';

export interface GoalMilestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface Goal {
  id: string;
  title: string;
  description?: string;
  category: GoalCategory;
  targetDate?: string;
  linkedTaskIds: string[];
  linkedBookIds: string[];
  milestones: GoalMilestone[];
  createdAt: number;
  updatedAt: number;
}
