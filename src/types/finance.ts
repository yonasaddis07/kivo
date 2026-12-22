export type TransactionType = 'income' | 'expense' | 'transfer';

export type FinanceCategory =
  | 'project'
  | 'salary'
  | 'deposit'
  | 'transfer'
  | 'bills'
  | 'housing'
  | 'groceries'
  | 'food'
  | 'transport'
  | 'shopping'
  | 'health'
  | 'education'
  | 'family'
  | 'software'
  | 'equipment'
  | 'reward'
  | 'savings'
  | 'other';

export type ExpenseGroupKind = 'essential' | 'personal' | 'work';

export interface CustomExpenseCategory {
  id: string; // e.g. 'custom-pets'
  label: string;
  emoji: string;
  hexColor: string;
  groupKind: ExpenseGroupKind;
}

export type CurrencyCode = 'ETB' | 'USD' | 'EUR';

export type AccountColor = 'emerald' | 'blue' | 'purple' | 'amber' | 'teal' | 'rose';

export interface BankAccount {
  id: string;
  name: string;
  accountType: 'bank' | 'mobile' | 'cash' | 'savings';
  icon: string;
  color: AccountColor;
  initialBalance: number;
  accountNumber?: string;
  createdAt: number;
  updatedAt: number;
}

export interface FixedBill {
  id: string;
  title: string;
  icon: string;
  amount: number;
  dueDay: number; // 1..31
  defaultAccountId?: string;
  reminderEnabled?: boolean;
  remindDaysBefore?: number; // 0 = on due day, 1, 3, 7 days before
  category: FinanceCategory;
  active: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface DueBillAlert {
  bill: FixedBill;
  daysUntilDue: number; // < 0 overdue this month, 0 due today, > 0 due soon
  effectiveDueDay: number;
}

export interface FinanceTransaction {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: FinanceCategory;
  customCategoryId?: string; // Optional user-created expense kind ID
  isPrivate?: boolean; // Hidden from Expense List unless Private lock is unlocked
  date: string; // YYYY-MM-DD
  accountId?: string; // Source account (or target account for income)
  toAccountId?: string; // Destination account when type === 'transfer'
  linkedBillId?: string; // FixedBill.id if created via Fixed Bill payment
  billMonth?: string; // YYYY-MM period covered by this bill payment
  projectOrNote?: string;
  isRecurringMonthly?: boolean;
  createdAt: number;
  updatedAt: number;
}

export const DEFAULT_USD_TO_ETB = 161.45;
export const DEFAULT_EUR_TO_ETB = 174.05;

export interface FinanceSettings {
  currency: CurrencyCode;
  monthlyBudget: number;
  monthlySavingsGoal: number;
  usdToEtb: number; // 1 USD = X ETB
  eurToEtb: number; // 1 EUR = Y ETB
  rateMode: 'auto' | 'custom';
  rateUpdatedAt?: string;
  hideMoney?: boolean; // Masks all money amounts across the dashboard
  hideBalanceOnly?: boolean; // Masks Total Balance & Bank Account balances
  showBankAccounts?: boolean; // False by default so bank accounts stay hidden until opened
  hideExpenseList?: boolean; // Collapses/hides the entire Expense List section
  showPrivateExpenses?: boolean; // Whether locked private expenses are currently visible
  hiddenCategories?: string[]; // Specific expense kinds hidden from the list
  customCategories?: CustomExpenseCategory[]; // User-created expense kinds
}

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  ETB: 'ETB ',
  USD: '$',
  EUR: '€',
};

export function getActiveRateToEtb(
  currency: CurrencyCode,
  settings: Pick<FinanceSettings, 'usdToEtb' | 'eurToEtb'>
): number {
  if (currency === 'USD') {
    return Number.isFinite(settings.usdToEtb) && settings.usdToEtb > 0
      ? settings.usdToEtb
      : DEFAULT_USD_TO_ETB;
  }
  if (currency === 'EUR') {
    return Number.isFinite(settings.eurToEtb) && settings.eurToEtb > 0
      ? settings.eurToEtb
      : DEFAULT_EUR_TO_ETB;
  }
  return 1;
}

export function convertFromEtb(
  amountEtb: number,
  currency: CurrencyCode,
  settings: Pick<FinanceSettings, 'usdToEtb' | 'eurToEtb'>
): number {
  if (currency === 'ETB') return amountEtb;
  const rate = getActiveRateToEtb(currency, settings);
  return Math.round((amountEtb / rate) * 100) / 100;
}

export function convertToEtb(
  amountInCurrency: number,
  currency: CurrencyCode,
  settings: Pick<FinanceSettings, 'usdToEtb' | 'eurToEtb'>
): number {
  if (currency === 'ETB') return Math.round(amountInCurrency * 100) / 100;
  const rate = getActiveRateToEtb(currency, settings);
  return Math.round(amountInCurrency * rate * 100) / 100;
}

export function formatMoneyFromEtb(
  amountEtb: number,
  currency: CurrencyCode,
  settings: Pick<FinanceSettings, 'usdToEtb' | 'eurToEtb'>
): string {
  const sym = CURRENCY_SYMBOLS[currency];
  const converted = convertFromEtb(amountEtb, currency, settings);
  const minFrac = currency === 'ETB' ? 0 : 2;
  return `${sym}${converted.toLocaleString(undefined, {
    minimumFractionDigits: minFrac,
    maximumFractionDigits: 2,
  })}`;
}

export const ACCOUNT_COLOR_STYLES: Record<
  AccountColor,
  { card: string; pill: string; accent: string }
> = {
  emerald: {
    card: 'from-emerald-50/90 to-teal-50/50 dark:from-emerald-950/40 dark:to-slate-900 border-emerald-200/90 dark:border-emerald-800/60',
    pill: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
    accent: 'text-emerald-700 dark:text-emerald-300',
  },
  blue: {
    card: 'from-blue-50/90 to-sky-50/50 dark:from-blue-950/40 dark:to-slate-900 border-blue-200/90 dark:border-blue-800/60',
    pill: 'bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300',
    accent: 'text-blue-700 dark:text-blue-300',
  },
  purple: {
    card: 'from-purple-50/90 to-indigo-50/50 dark:from-purple-950/40 dark:to-slate-900 border-purple-200/90 dark:border-purple-800/60',
    pill: 'bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300',
    accent: 'text-purple-700 dark:text-purple-300',
  },
  amber: {
    card: 'from-amber-50/90 to-yellow-50/50 dark:from-amber-950/40 dark:to-slate-900 border-amber-200/90 dark:border-amber-800/60',
    pill: 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300',
    accent: 'text-amber-800 dark:text-amber-300',
  },
  teal: {
    card: 'from-teal-50/90 to-cyan-50/50 dark:from-teal-950/40 dark:to-slate-900 border-teal-200/90 dark:border-teal-800/60',
    pill: 'bg-teal-100 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300',
    accent: 'text-teal-700 dark:text-teal-300',
  },
  rose: {
    card: 'from-rose-50/90 to-pink-50/50 dark:from-rose-950/40 dark:to-slate-900 border-rose-200/90 dark:border-rose-800/60',
    pill: 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300',
    accent: 'text-rose-700 dark:text-rose-300',
  },
};

export const DEFAULT_BANK_ACCOUNTS: Omit<BankAccount, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'acc-main-bank',
    name: 'Main Bank (CBE)',
    accountType: 'bank',
    icon: '🏦',
    color: 'purple',
    initialBalance: 0,
  },
  {
    id: 'acc-mobile',
    name: 'Telebirr / Mobile',
    accountType: 'mobile',
    icon: '📱',
    color: 'emerald',
    initialBalance: 0,
  },
  {
    id: 'acc-cash',
    name: 'Cash Wallet',
    accountType: 'cash',
    icon: '💵',
    color: 'amber',
    initialBalance: 0,
  },
];

export const DEFAULT_FIXED_BILLS: Omit<FixedBill, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'bill-water',
    title: 'Water Bill',
    icon: '💧',
    amount: 300,
    dueDay: 10,
    defaultAccountId: 'acc-mobile',
    reminderEnabled: true,
    remindDaysBefore: 3,
    category: 'bills',
    active: true,
  },
  {
    id: 'bill-electric',
    title: 'Electricity Bill',
    icon: '⚡',
    amount: 600,
    dueDay: 15,
    defaultAccountId: 'acc-mobile',
    reminderEnabled: true,
    remindDaysBefore: 3,
    category: 'bills',
    active: true,
  },
  {
    id: 'bill-wifi',
    title: 'Wi-Fi / Internet Bill',
    icon: '📶',
    amount: 1200,
    dueDay: 1,
    defaultAccountId: 'acc-main-bank',
    reminderEnabled: true,
    remindDaysBefore: 3,
    category: 'bills',
    active: true,
  },
];

export const FINANCE_CATEGORY_META: Record<
  FinanceCategory,
  {
    label: string;
    shortLabel: string;
    emoji: string;
    defaultType: 'income' | 'expense';
    groupKind: ExpenseGroupKind;
    hexColor: string;
    badge: string;
  }
> = {
  project: {
    label: 'Creative / Client Project',
    shortLabel: 'Project',
    emoji: '🎬',
    defaultType: 'income',
    groupKind: 'work',
    hexColor: '#10b981',
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60',
  },
  salary: {
    label: 'Salary / Retainer',
    shortLabel: 'Salary',
    emoji: '💼',
    defaultType: 'income',
    groupKind: 'work',
    hexColor: '#14b8a6',
    badge: 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800/60',
  },
  deposit: {
    label: 'Bank Deposit / Top-Up',
    shortLabel: 'Deposit',
    emoji: '🏦',
    defaultType: 'income',
    groupKind: 'essential',
    hexColor: '#0ea5e9',
    badge: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60',
  },
  transfer: {
    label: 'Account Transfer',
    shortLabel: 'Transfer',
    emoji: '⇄',
    defaultType: 'expense',
    groupKind: 'essential',
    hexColor: '#6366f1',
    badge: 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/60',
  },
  food: {
    label: 'Food & Dining',
    shortLabel: 'Food',
    emoji: '🍔',
    defaultType: 'expense',
    groupKind: 'essential',
    hexColor: '#f59e0b',
    badge: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60',
  },
  groceries: {
    label: 'Groceries & Market',
    shortLabel: 'Groceries',
    emoji: '🛒',
    defaultType: 'expense',
    groupKind: 'essential',
    hexColor: '#84cc16',
    badge: 'bg-lime-50 text-lime-800 border-lime-200 dark:bg-lime-950/40 dark:text-lime-300 dark:border-lime-800/60',
  },
  transport: {
    label: 'Transport & Fuel',
    shortLabel: 'Transport',
    emoji: '🚕',
    defaultType: 'expense',
    groupKind: 'essential',
    hexColor: '#0ea5e9',
    badge: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60',
  },
  housing: {
    label: 'Home & Rent',
    shortLabel: 'Home',
    emoji: '🏠',
    defaultType: 'expense',
    groupKind: 'essential',
    hexColor: '#f97316',
    badge: 'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800/60',
  },
  bills: {
    label: 'Bills & Utilities',
    shortLabel: 'Bills',
    emoji: '⚡',
    defaultType: 'expense',
    groupKind: 'essential',
    hexColor: '#f43f5e',
    badge: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60',
  },
  shopping: {
    label: 'Shopping & Clothes',
    shortLabel: 'Shopping',
    emoji: '🛍️',
    defaultType: 'expense',
    groupKind: 'personal',
    hexColor: '#ec4899',
    badge: 'bg-pink-50 text-pink-800 border-pink-200 dark:bg-pink-950/40 dark:text-pink-300 dark:border-pink-800/60',
  },
  health: {
    label: 'Health & Pharmacy',
    shortLabel: 'Health',
    emoji: '💊',
    defaultType: 'expense',
    groupKind: 'essential',
    hexColor: '#06b6d4',
    badge: 'bg-cyan-50 text-cyan-800 border-cyan-200 dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-800/60',
  },
  education: {
    label: 'Education & Books',
    shortLabel: 'Education',
    emoji: '🎓',
    defaultType: 'expense',
    groupKind: 'work',
    hexColor: '#3b82f6',
    badge: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/60',
  },
  family: {
    label: 'Family & Gifts',
    shortLabel: 'Family',
    emoji: '🎁',
    defaultType: 'expense',
    groupKind: 'personal',
    hexColor: '#e11d48',
    badge: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60',
  },
  reward: {
    label: 'Fun & Entertainment',
    shortLabel: 'Fun',
    emoji: '🎬',
    defaultType: 'expense',
    groupKind: 'personal',
    hexColor: '#d946ef',
    badge: 'bg-fuchsia-50 text-fuchsia-800 border-fuchsia-200 dark:bg-fuchsia-950/40 dark:text-fuchsia-300 dark:border-fuchsia-800/60',
  },
  software: {
    label: 'Apps & Subscriptions',
    shortLabel: 'Apps',
    emoji: '💻',
    defaultType: 'expense',
    groupKind: 'work',
    hexColor: '#8b5cf6',
    badge: 'bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800/60',
  },
  equipment: {
    label: 'Work & Studio Gear',
    shortLabel: 'Studio',
    emoji: '🎥',
    defaultType: 'expense',
    groupKind: 'work',
    hexColor: '#6366f1',
    badge: 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/60',
  },
  savings: {
    label: 'Savings & Investing',
    shortLabel: 'Savings',
    emoji: '💎',
    defaultType: 'expense',
    groupKind: 'essential',
    hexColor: '#10b981',
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60',
  },
  other: {
    label: 'Other Expense',
    shortLabel: 'Other',
    emoji: '📌',
    defaultType: 'expense',
    groupKind: 'personal',
    hexColor: '#64748b',
    badge: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  },
};
