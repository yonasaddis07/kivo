export type JournalMood = 'great' | 'good' | 'neutral' | 'difficult' | 'tired';

export interface JournalMoodConfig {
  id: JournalMood;
  label: string;
  emoji: string;
  bgColor: string;
  textColor: string;
  borderColor: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
}

export const JOURNAL_MOODS: Record<JournalMood, JournalMoodConfig> = {
  great: {
    id: 'great',
    label: 'Great',
    emoji: '🌟',
    bgColor: 'bg-amber-50',
    textColor: 'text-amber-900',
    borderColor: 'border-amber-300',
    badgeBg: 'bg-amber-100',
    badgeText: 'text-amber-900',
    badgeBorder: 'border-amber-300',
  },
  good: {
    id: 'good',
    label: 'Good',
    emoji: '😊',
    bgColor: 'bg-emerald-50',
    textColor: 'text-emerald-900',
    borderColor: 'border-emerald-300',
    badgeBg: 'bg-emerald-100',
    badgeText: 'text-emerald-900',
    badgeBorder: 'border-emerald-300',
  },
  neutral: {
    id: 'neutral',
    label: 'Neutral',
    emoji: '😐',
    bgColor: 'bg-sky-50',
    textColor: 'text-sky-900',
    borderColor: 'border-sky-300',
    badgeBg: 'bg-sky-100',
    badgeText: 'text-sky-900',
    badgeBorder: 'border-sky-300',
  },
  difficult: {
    id: 'difficult',
    label: 'Difficult',
    emoji: '🌧️',
    bgColor: 'bg-indigo-50',
    textColor: 'text-indigo-900',
    borderColor: 'border-indigo-300',
    badgeBg: 'bg-indigo-100',
    badgeText: 'text-indigo-900',
    badgeBorder: 'border-indigo-300',
  },
  tired: {
    id: 'tired',
    label: 'Low Energy',
    emoji: '🔋',
    bgColor: 'bg-purple-50',
    textColor: 'text-purple-900',
    borderColor: 'border-purple-300',
    badgeBg: 'bg-purple-100',
    badgeText: 'text-purple-900',
    badgeBorder: 'border-purple-300',
  },
};

export interface JournalEntry {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  content: string;
  mood: JournalMood;
  energyLevel?: number; // 1 to 5
  tags: string[];
  gratitude?: string[]; // 3 points
  highlight?: string; // Highlight / Best win of the day
  lessonLearned?: string; // Key insight
  promptUsed?: string;
  pinned?: boolean;
  wordCount?: number;
  createdAt: number;
  updatedAt: number;
}

export interface JournalStats {
  totalEntries: number;
  currentStreak: number;
  longestStreak: number;
  totalWords: number;
  moodCounts: Record<JournalMood, number>;
  thisMonthEntries: number;
}

export const JOURNAL_PROMPTS = [
  'What is the single most important thing I learned today?',
  'What made me smile or feel grateful today?',
  'What challenge did I face today, and how did I handle it?',
  'If today was a chapter in my book, what would its title be?',
  'What did I say "no" to today in order to protect my focus?',
  'What is one small win I am proud of today?',
  'What thought or belief gave me peace or energy today?',
  'What is one thing I want to do differently or better tomorrow?',
  'What am I currently avoiding, and what is the first step through it?',
  'Who inspired me today, or who can I encourage tomorrow?',
] as const;

export interface JournalTemplate {
  id: string;
  title: string;
  description: string;
  icon: string;
  defaultTitle: string;
  defaultContent: string;
  defaultGratitude: string[];
  defaultTags: string[];
}

export const JOURNAL_TEMPLATES: JournalTemplate[] = [
  {
    id: 'evening-reflection',
    title: '🌙 Evening Reflection',
    description: 'Review your day, capture key wins, lessons, and gratitude.',
    icon: '🌙',
    defaultTitle: 'Evening Reflection & Wins',
    defaultContent: `### Today's Reflections
- **What went really well today:** 
- **What challenged me & how I responded:** 
- **Mindset check:** 

### Looking Ahead to Tomorrow
- **#1 Priority for tomorrow:** `,
    defaultGratitude: ['Grateful for ', 'Grateful for ', 'Grateful for '],
    defaultTags: ['Reflection', 'Evening', 'Wins'],
  },
  {
    id: 'morning-clarity',
    title: '🌅 Morning Clarity',
    description: 'Set clear intentions, identify your #1 focus, and clear mental fog.',
    icon: '🌅',
    defaultTitle: 'Morning Clarity & Intentions',
    defaultContent: `### Morning Mindset
- **Today I choose to focus on:** 
- **Energy & feeling entering the day:** 
- **Distractions I will deliberately avoid:** 

### Definition of a Great Day
- If I only accomplish one major thing today, it will be: `,
    defaultGratitude: ['Thankful for a fresh day and energy', '', ''],
    defaultTags: ['Morning', 'Intention', 'Focus'],
  },
  {
    id: 'deep-problem-solving',
    title: '💡 Problem Breakthrough',
    description: 'Deconstruct a tricky challenge and brainstorm creative solutions.',
    icon: '💡',
    defaultTitle: 'Solving: [Core Challenge]',
    defaultContent: `### The Problem in Simple Words
- What is actually happening?
- Why is this a bottleneck or frustration?

### Root Causes
1. 
2. 

### Potential Paths Forward
- **Option A (Fastest):** 
- **Option B (Highest Quality):** 
- **Option C (Alternative angle):** 

### Decision & Immediate Next Action
- `,
    defaultGratitude: ['', '', ''],
    defaultTags: ['Strategy', 'ProblemSolving', 'Decisions'],
  },
  {
    id: 'freeform',
    title: '✍️ Freeform Brain Dump',
    description: 'Blank canvas for open thoughts, insights, ideas, or stream of consciousness.',
    icon: '✍️',
    defaultTitle: 'Thoughts & Musings',
    defaultContent: ``,
    defaultGratitude: ['', '', ''],
    defaultTags: ['Thoughts', 'BrainDump'],
  },
];
