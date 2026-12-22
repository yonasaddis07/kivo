import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
  Pencil,
  Bell,
  BellOff,
  RefreshCw,
  X,
  ArrowRight,
  Eye,
  EyeOff,
  Landmark,
  Search,
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  PieChart,
  BarChart3,
  Lock,
  Unlock,
  Layers,
  CalendarDays,
  ListFilter,
  Calculator,
  Download,
  Repeat,
  Send,
} from 'lucide-react';
import { FinanceCalculator } from './FinanceCalculator';
import { TelegramSyncPanel } from './TelegramSyncPanel';
import {
  CURRENCY_SYMBOLS,
  FINANCE_CATEGORY_META,
  convertFromEtb,
  convertToEtb,
  formatMoneyFromEtb,
  type FinanceTransaction,
  type FinanceSettings,
  type TransactionType,
  type FinanceCategory,
  type ExpenseGroupKind,
  type CustomExpenseCategory,
  type CurrencyCode,
  type BankAccount,
  type FixedBill,
  type DueBillAlert,
  type AccountColor,
} from '../../types/finance';
import { getLocalDateString } from '../../utils/helpers';

interface FinancePageProps {
  transactions: FinanceTransaction[];
  accounts: BankAccount[];
  accountBalances: Record<string, number>;
  totalAccountsBalance: number;
  bills: FixedBill[];
  dueBills?: DueBillAlert[];
  remindersEnabled?: boolean;
  onToggleReminders?: () => void;
  isRefreshingRates?: boolean;
  onRefreshExchangeRates?: () => void;
  onReloadTransactions?: () => Promise<void> | void;
  settings: FinanceSettings;
  onUpdateSettings: (patch: Partial<FinanceSettings>) => void;
  onAddAccount: (input: {
    name: string;
    accountType: BankAccount['accountType'];
    icon: string;
    color: AccountColor;
    initialBalance: number;
    accountNumber?: string;
  }) => void;
  onUpdateAccount: (id: string, patch: Partial<Omit<BankAccount, 'id' | 'createdAt'>>) => void;
  onDeleteAccount: (id: string) => void;
  onAddFixedBill: (input: {
    title: string;
    icon: string;
    amount: number;
    dueDay: number;
    defaultAccountId?: string;
    reminderEnabled?: boolean;
    remindDaysBefore?: number;
  }) => void;
  onUpdateFixedBill: (id: string, patch: Partial<Omit<FixedBill, 'id' | 'createdAt'>>) => void;
  onDeleteFixedBill: (id: string) => void;
  onPayFixedBill: (params: {
    billId: string;
    monthKey: string;
    amount?: number;
    accountId?: string;
  }) => void;
  onAddTransaction: (input: {
    title: string;
    amount: number;
    type: TransactionType;
    category: FinanceCategory;
    customCategoryId?: string;
    isPrivate?: boolean;
    date?: string;
    accountId?: string;
    toAccountId?: string;
    projectOrNote?: string;
    isRecurringMonthly?: boolean;
  }) => void;
  onUpdateTransaction?: (
    id: string,
    patch: Partial<Omit<FinanceTransaction, 'id' | 'createdAt'>>
  ) => void;
  onDeleteTransaction: (id: string) => void;
  onResetAllFinance?: () => Promise<void> | void;
}

interface ResolvedCategoryMeta {
  key: string; // built-in FinanceCategory or customCategoryId
  baseCategory: FinanceCategory;
  customCategoryId?: string;
  label: string;
  shortLabel: string;
  emoji: string;
  hexColor: string;
  groupKind: ExpenseGroupKind;
  isCustom?: boolean;
}

const BUILTIN_EXPENSE_ORDER: FinanceCategory[] = [
  'food',
  'groceries',
  'transport',
  'housing',
  'bills',
  'shopping',
  'health',
  'education',
  'reward',
  'family',
  'software',
  'equipment',
  'savings',
  'other',
];

const CUSTOM_KIND_EMOJIS = ['☕', '🐾', '💇', '🏋️', '✈️', '⛪', '🎮', '🧺', '🍼', '🛠️'];
const CUSTOM_KIND_COLORS = ['#f59e0b', '#ec4899', '#8b5cf6', '#0ea5e9', '#10b981', '#f43f5e'];

const GROUP_KIND_LABELS: Record<ExpenseGroupKind, { label: string; emoji: string }> = {
  essential: { label: 'Essential', emoji: '🏠' },
  personal: { label: 'Personal', emoji: '🛍️' },
  work: { label: 'Work & Growth', emoji: '💼' },
};

const ACCOUNT_ICONS = ['🏦', '📱', '💵', '💳', '💎'];

const BILL_QUICK_PRESETS = [
  { icon: '💧', title: 'Water Bill' },
  { icon: '⚡', title: 'Electricity Bill' },
  { icon: '📶', title: 'Wi-Fi Bill' },
  { icon: '🏠', title: 'Rent' },
  { icon: '📱', title: 'Mobile Plan' },
];

const REMINDER_OPTIONS = [
  { value: 'off', label: 'Off' },
  { value: '0', label: 'On due day' },
  { value: '1', label: '1d before' },
  { value: '3', label: '3d before' },
  { value: '7', label: '7d before' },
];

function formatDayGroupLabel(dateStr: string, todayStr: string): string {
  if (dateStr === todayStr) return 'Today';
  const [ty, tm, td] = todayStr.split('-').map(Number);
  const yesterday = new Date(ty, tm - 1, td - 1);
  const yStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(
    yesterday.getDate()
  ).padStart(2, '0')}`;
  if (dateStr === yStr) return 'Yesterday';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export const FinancePage: React.FC<FinancePageProps> = ({
  transactions,
  accounts,
  accountBalances,
  totalAccountsBalance,
  bills,
  dueBills = [],
  remindersEnabled = true,
  onToggleReminders,
  isRefreshingRates = false,
  onRefreshExchangeRates,
  onReloadTransactions,
  settings,
  onUpdateSettings,
  onAddAccount,
  onUpdateAccount,
  onDeleteAccount,
  onAddFixedBill,
  onUpdateFixedBill,
  onDeleteFixedBill,
  onPayFixedBill,
  onAddTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
  onResetAllFinance,
}) => {
  const now = new Date();
  const todayStr = getLocalDateString(now);
  const currentYm = todayStr.slice(0, 7);
  const todayDay = now.getDate();

  const hideAllMoney = Boolean(settings.hideMoney);
  const hideVaultBalance = hideAllMoney || Boolean(settings.hideBalanceOnly);
  const showBankAccounts = Boolean(settings.showBankAccounts);
  const hideExpenseList = Boolean(settings.hideExpenseList);
  const showPrivateExpenses = Boolean(settings.showPrivateExpenses);
  const hiddenCategories = useMemo(
    () => settings.hiddenCategories || [],
    [settings.hiddenCategories]
  );
  const customCategories = useMemo(
    () => settings.customCategories || [],
    [settings.customCategories]
  );

  const maskStr = `${CURRENCY_SYMBOLS[settings.currency]}••••••`;

  const displayMoney = (amountEtb: number, isVaultBalance = false): string => {
    if (hideAllMoney || (isVaultBalance && hideVaultBalance)) {
      return maskStr;
    }
    return formatMoneyFromEtb(amountEtb, settings.currency, settings);
  };

  // All available Expense Kinds (14 built-in + user custom kinds)
  const expenseKindOptions = useMemo<ResolvedCategoryMeta[]>(() => {
    const builtins: ResolvedCategoryMeta[] = BUILTIN_EXPENSE_ORDER.map((id) => {
      const m = FINANCE_CATEGORY_META[id];
      return {
        key: id,
        baseCategory: id,
        label: m.label,
        shortLabel: m.shortLabel,
        emoji: m.emoji,
        hexColor: m.hexColor,
        groupKind: m.groupKind,
      };
    });
    const customs: ResolvedCategoryMeta[] = customCategories.map((c) => ({
      key: c.id,
      baseCategory: 'other',
      customCategoryId: c.id,
      label: c.label,
      shortLabel: c.label,
      emoji: c.emoji,
      hexColor: c.hexColor,
      groupKind: c.groupKind,
      isCustom: true,
    }));
    return [...builtins, ...customs];
  }, [customCategories]);

  const resolveTxKind = useMemo(() => {
    const customMap = new Map<string, CustomExpenseCategory>();
    for (const c of customCategories) customMap.set(c.id, c);

    return (tx: FinanceTransaction): ResolvedCategoryMeta => {
      if (tx.customCategoryId && customMap.has(tx.customCategoryId)) {
        const c = customMap.get(tx.customCategoryId)!;
        return {
          key: c.id,
          baseCategory: 'other',
          customCategoryId: c.id,
          label: c.label,
          shortLabel: c.label,
          emoji: c.emoji,
          hexColor: c.hexColor,
          groupKind: c.groupKind,
          isCustom: true,
        };
      }
      const m = FINANCE_CATEGORY_META[tx.category] || FINANCE_CATEGORY_META.other;
      return {
        key: tx.category,
        baseCategory: tx.category,
        label: m.label,
        shortLabel: m.shortLabel,
        emoji: m.emoji,
        hexColor: m.hexColor,
        groupKind: m.groupKind,
      };
    };
  }, [customCategories]);

  const [selectedMonth, setSelectedMonth] = useState<string>(currentYm);
  const [selectedAccountFilter, setSelectedAccountFilter] = useState<string>('all');

  // Exchange rate bar states
  const activeFxCurrency: 'USD' | 'EUR' = settings.currency === 'EUR' ? 'EUR' : 'USD';
  const activeFxRate = activeFxCurrency === 'EUR' ? settings.eurToEtb : settings.usdToEtb;
  const [showRateBarOnEtb, setShowRateBarOnEtb] = useState(false);
  const [rateInput, setRateInput] = useState<string>(() => String(activeFxRate));
  const [checkCalcAmount, setCheckCalcAmount] = useState<string>('1');

  useEffect(() => {
    setRateInput(String(activeFxRate));
  }, [activeFxRate, activeFxCurrency]);

  // Bank Account Vault states
  const [isAddingAccount, setIsAddingAccount] = useState(false);
  const [newAccIcon, setNewAccIcon] = useState('🏦');
  const [newAccName, setNewAccName] = useState('');
  const [newAccBalance, setNewAccBalance] = useState('');
  const [depositAccId, setDepositAccId] = useState<string | null>(null);
  const [depositAmount, setDepositAmount] = useState('');
  const [editingAccId, setEditingAccId] = useState<string | null>(null);
  const [editAccName, setEditAccName] = useState('');
  const [editAccBalance, setEditAccBalance] = useState('');
  const [confirmDeleteAccId, setConfirmDeleteAccId] = useState<string | null>(null);

  // Bills states
  const [isAddingBill, setIsAddingBill] = useState(false);
  const [newBillIcon, setNewBillIcon] = useState('💧');
  const [newBillTitle, setNewBillTitle] = useState('');
  const [newBillAmount, setNewBillAmount] = useState('');
  const [newBillDueDay, setNewBillDueDay] = useState('10');
  const [newBillRemindDays, setNewBillRemindDays] = useState('3');
  const [showBillCalendar, setShowBillCalendar] = useState(true);
  const [selectedBillDay, setSelectedBillDay] = useState<number | null>(null);
  const [billAmountDrafts, setBillAmountDrafts] = useState<Record<string, string>>({});
  const [billAccountDrafts, setBillAccountDrafts] = useState<Record<string, string>>({});
  const [editingDueDayBillId, setEditingDueDayBillId] = useState<string | null>(null);
  const [confirmDeleteBillId, setConfirmDeleteBillId] = useState<string | null>(null);

  // Money Tracker Quick Entry & Custom Kind states
  const [entryType, setEntryType] = useState<TransactionType>('expense');
  const [selectedKindKey, setSelectedKindKey] = useState<string>('food');
  const [showAllKindsPicker, setShowAllKindsPicker] = useState(false);
  const [isCreatingCustomKind, setIsCreatingCustomKind] = useState(false);
  const [customKindEmoji, setCustomKindEmoji] = useState('☕');
  const [customKindLabel, setCustomKindLabel] = useState('');
  const [customKindGroup, setCustomKindGroup] = useState<ExpenseGroupKind>('personal');
  const [customKindColor, setCustomKindColor] = useState(CUSTOM_KIND_COLORS[0]);

  const [entryTitle, setEntryTitle] = useState('');
  const [entryAmount, setEntryAmount] = useState('');
  const [entryDate, setEntryDate] = useState(todayStr);
  const [entryIsPrivate, setEntryIsPrivate] = useState(false);
  const [entryIsRecurring, setEntryIsRecurring] = useState(false);
  const [showCalculator, setShowCalculator] = useState(false);
  const [showTelegramPanel, setShowTelegramPanel] = useState(false);
  const [confirmResetFinance, setConfirmResetFinance] = useState(false);

  // Inline transaction edit state
  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [editTxTitle, setEditTxTitle] = useState('');
  const [editTxAmount, setEditTxAmount] = useState('');
  const [editTxDate, setEditTxDate] = useState('');
  const [editTxKindKey, setEditTxKindKey] = useState('');

  // Editable monthly budget bar state
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState('');
  const [entryAccountId, setEntryAccountId] = useState<string>(() => accounts[0]?.id || '');
  const [entryToAccountId, setEntryToAccountId] = useState<string>(
    () => accounts[1]?.id || accounts[0]?.id || ''
  );

  // Multi-View Expense List & Hide States
  const [trackerView, setTrackerView] = useState<'daily' | 'kinds' | 'calendar'>('daily');
  const [listTab, setListTab] = useState<'expense' | 'all' | 'income'>('all');
  const [groupKindFilter, setGroupKindFilter] = useState<'all' | ExpenseGroupKind>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [calendarDayFilter, setCalendarDayFilter] = useState<string | null>(null);
  const [collapsedDays, setCollapsedDays] = useState<Record<string, boolean>>({});
  const [expandedKindKeys, setExpandedKindKeys] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteTxId, setConfirmDeleteTxId] = useState<string | null>(null);

  // Pie & Trend states
  const [pieMode, setPieMode] = useState<'category' | 'flow'>('category');
  const [hoveredPieId, setHoveredPieId] = useState<string | null>(null);
  const [hoveredTrendYm, setHoveredTrendYm] = useState<string | null>(null);

  useEffect(() => {
    if (!entryAccountId && accounts[0]) setEntryAccountId(accounts[0].id);
    if (accounts.length === 0 && entryAccountId) setEntryAccountId('');
    if (!entryToAccountId && accounts.length > 0) {
      setEntryToAccountId(accounts[1]?.id || accounts[0].id);
    }
  }, [accounts, entryAccountId, entryToAccountId]);

  useEffect(() => {
    setBillAmountDrafts({});
  }, [settings.currency, settings.usdToEtb, settings.eurToEtb]);

  useEffect(() => {
    if (!showBankAccounts && selectedAccountFilter !== 'all') {
      setSelectedAccountFilter('all');
    }
  }, [showBankAccounts, selectedAccountFilter]);

  useEffect(() => {
    setCalendarDayFilter(null);
    setSelectedBillDay(null);
  }, [selectedMonth]);

  // Auto-sync Telegram expenses while Finance is open (and pick up items synced by the 60s server timer)
  useEffect(() => {
    if (!onReloadTransactions) return;
    let active = true;
    const checkTelegram = async () => {
      try {
        await fetch('/api/telegram/sync', { method: 'POST' }).catch(() => null);
        if (active) {
          await onReloadTransactions();
        }
      } catch {
        /* offline or not connected */
      }
    };
    void checkTelegram();
    const id = window.setInterval(() => {
      void checkTelegram();
    }, 12000);
    const onFocus = () => {
      void checkTelegram();
    };
    window.addEventListener('focus', onFocus);
    return () => {
      active = false;
      window.clearInterval(id);
      window.removeEventListener('focus', onFocus);
    };
  }, [onReloadTransactions]);

  const accountsById = useMemo(() => {
    const map = new Map<string, BankAccount>();
    for (const a of accounts) map.set(a.id, a);
    return map;
  }, [accounts]);

  const shiftMonth = (delta: number) => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    setSelectedMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  const monthLabel = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
  }, [selectedMonth]);

  const daysInSelectedMonth = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    return new Date(y, m, 0).getDate();
  }, [selectedMonth]);

  const monthTransactions = useMemo(
    () => transactions.filter((t) => t.date.startsWith(selectedMonth)),
    [transactions, selectedMonth]
  );

  // Count how many private expenses exist in this month
  const privateCountInMonth = useMemo(
    () => monthTransactions.filter((t) => t.isPrivate).length,
    [monthTransactions]
  );

  // Visible month transactions after respecting Private lock & Hidden Expense Kinds
  const privacyFilteredMonthTx = useMemo(() => {
    return monthTransactions.filter((t) => {
      if (t.isPrivate && !showPrivateExpenses) return false;
      const kind = resolveTxKind(t);
      if (hiddenCategories.includes(kind.key)) return false;
      return true;
    });
  }, [monthTransactions, showPrivateExpenses, hiddenCategories, resolveTxKind]);

  // Analytics & Category Spend Breakdown
  const monthSummary = useMemo(() => {
    let added = 0;
    let spent = 0;
    let expenseCount = 0;
    const kindMap = new Map<
      string,
      { meta: ResolvedCategoryMeta; amount: number; count: number; items: FinanceTransaction[] }
    >();

    for (const tx of privacyFilteredMonthTx) {
      if (tx.type === 'income') {
        added += tx.amount;
      } else if (tx.type === 'expense') {
        spent += tx.amount;
        expenseCount += 1;
        const meta = resolveTxKind(tx);
        const existing = kindMap.get(meta.key);
        if (existing) {
          existing.amount += tx.amount;
          existing.count += 1;
          existing.items.push(tx);
        } else {
          kindMap.set(meta.key, { meta, amount: tx.amount, count: 1, items: [tx] });
        }
      }
    }

    const breakdown = Array.from(kindMap.values())
      .map((entry) => ({
        ...entry,
        pct: spent > 0 ? Math.max(1, Math.round((entry.amount / spent) * 100)) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    const elapsedDays =
      selectedMonth === currentYm
        ? Math.max(1, todayDay)
        : selectedMonth < currentYm
        ? daysInSelectedMonth
        : 1;
    const dailyAvg = spent / elapsedDays;
    const savingsRate = added > 0 ? Math.round(((added - spent) / added) * 100) : null;

    return { added, spent, net: added - spent, expenseCount, dailyAvg, savingsRate, breakdown };
  }, [
    privacyFilteredMonthTx,
    resolveTxKind,
    selectedMonth,
    currentYm,
    todayDay,
    daysInSelectedMonth,
  ]);

  // Interactive Pie / Donut Chart Data
  const pieData = useMemo(() => {
    const rawSlices =
      pieMode === 'category'
        ? monthSummary.breakdown.map((b) => ({
            id: b.meta.key,
            label: b.meta.label,
            emoji: b.meta.emoji,
            amount: b.amount,
            color: b.meta.hexColor,
          }))
        : [
            {
              id: 'inflow',
              label: 'Money In',
              emoji: '↗',
              amount: monthSummary.added,
              color: '#10b981',
            },
            {
              id: 'outflow',
              label: 'Expenses',
              emoji: '↘',
              amount: monthSummary.spent,
              color: '#f43f5e',
            },
          ].filter((s) => s.amount > 0);

    const total = rawSlices.reduce((sum, s) => sum + s.amount, 0);
    const radius = 62;
    const circumference = 2 * Math.PI * radius;
    const gap = rawSlices.length > 1 ? 3 : 0;
    let cumulative = 0;

    const slices = rawSlices.map((s) => {
      const fraction = total > 0 ? s.amount / total : 0;
      const pct = total > 0 ? Math.round(fraction * 100) : 0;
      const segLen = Math.max(
        rawSlices.length > 1 ? 2 : circumference,
        fraction * circumference - gap
      );
      const dashOffset = -(cumulative * circumference);
      cumulative += fraction;
      return {
        ...s,
        pct,
        segLen,
        circumference,
        dashOffset,
      };
    });

    return { slices, total, radius, circumference };
  }, [pieMode, monthSummary]);

  // 6-Month Cashflow Bar Graph Data
  const sixMonthFlow = useMemo(() => {
    const [selY, selM] = selectedMonth.split('-').map(Number);
    const buckets: {
      ym: string;
      shortLabel: string;
      fullLabel: string;
      added: number;
      spent: number;
    }[] = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(selY, selM - 1 - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      buckets.push({
        ym,
        shortLabel: d.toLocaleDateString(undefined, { month: 'short' }),
        fullLabel: d.toLocaleDateString(undefined, { month: 'short', year: 'numeric' }),
        added: 0,
        spent: 0,
      });
    }

    const byYm = new Map(buckets.map((b) => [b.ym, b]));
    for (const tx of transactions) {
      if (tx.isPrivate && !showPrivateExpenses) continue;
      if (hiddenCategories.includes(resolveTxKind(tx).key)) continue;
      const ym = tx.date.slice(0, 7);
      const bucket = byYm.get(ym);
      if (!bucket) continue;
      if (tx.type === 'income') bucket.added += tx.amount;
      else if (tx.type === 'expense') bucket.spent += tx.amount;
    }

    const peak = Math.max(1, ...buckets.map((b) => Math.max(b.added, b.spent)));
    return { buckets, peak };
  }, [transactions, selectedMonth, showPrivateExpenses, hiddenCategories, resolveTxKind]);

  const paidBillsMap = useMemo(() => {
    const map = new Map<string, FinanceTransaction>();
    for (const tx of transactions) {
      if (tx.type !== 'expense' || !tx.linkedBillId) continue;
      const matches =
        tx.billMonth === selectedMonth || (!tx.billMonth && tx.date.startsWith(selectedMonth));
      if (matches && !map.has(tx.linkedBillId)) {
        map.set(tx.linkedBillId, tx);
      }
    }
    return map;
  }, [transactions, selectedMonth]);

  // Filtered items for Daily / Calendar / By-Kind views
  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return privacyFilteredMonthTx.filter((t) => {
      if (listTab !== 'all' && t.type !== listTab) return false;
      const kind = resolveTxKind(t);
      if (groupKindFilter !== 'all' && kind.groupKind !== groupKindFilter) return false;
      if (categoryFilter !== 'all' && kind.key !== categoryFilter) return false;
      if (calendarDayFilter && t.date !== calendarDayFilter) return false;
      if (
        selectedAccountFilter !== 'all' &&
        t.accountId !== selectedAccountFilter &&
        t.toAccountId !== selectedAccountFilter
      ) {
        return false;
      }
      if (q) {
        if (!`${t.title} ${kind.label}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [
    privacyFilteredMonthTx,
    listTab,
    groupKindFilter,
    categoryFilter,
    calendarDayFilter,
    selectedAccountFilter,
    searchQuery,
    resolveTxKind,
  ]);

  // Grouped by Day (Daily view)
  const groupedByDay = useMemo(() => {
    const groups: {
      date: string;
      label: string;
      dayNetExpense: number;
      items: FinanceTransaction[];
    }[] = [];
    const byDate = new Map<string, FinanceTransaction[]>();
    for (const item of filteredItems) {
      const list = byDate.get(item.date);
      if (list) list.push(item);
      else byDate.set(item.date, [item]);
    }
    for (const [date, items] of byDate.entries()) {
      const dayNetExpense = items.reduce(
        (sum, tx) => (tx.type === 'expense' ? sum + tx.amount : sum),
        0
      );
      groups.push({
        date,
        label: formatDayGroupLabel(date, todayStr),
        dayNetExpense,
        items,
      });
    }
    return groups;
  }, [filteredItems, todayStr]);

  // Grouped by Expense Kind (By-Kind Accordion view)
  const groupedByKind = useMemo(() => {
    const map = new Map<
      string,
      { meta: ResolvedCategoryMeta; total: number; items: FinanceTransaction[] }
    >();
    let grandTotal = 0;
    for (const tx of filteredItems) {
      if (tx.type !== 'expense') continue;
      const meta = resolveTxKind(tx);
      grandTotal += tx.amount;
      const cur = map.get(meta.key);
      if (cur) {
        cur.total += tx.amount;
        cur.items.push(tx);
      } else {
        map.set(meta.key, { meta, total: tx.amount, items: [tx] });
      }
    }
    return Array.from(map.values())
      .map((g) => ({
        ...g,
        pct: grandTotal > 0 ? Math.round((g.total / grandTotal) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total);
  }, [filteredItems, resolveTxKind]);

  // Monthly Spend Calendar Grid Data (Money Manager / Spendee style)
  const calendarCells = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const firstWeekday = new Date(y, m - 1, 1).getDay(); // 0=Sun
    const dailySpend = new Map<string, { spent: number; added: number; count: number }>();
    for (const tx of privacyFilteredMonthTx) {
      const entry = dailySpend.get(tx.date) || { spent: 0, added: 0, count: 0 };
      if (tx.type === 'expense') entry.spent += tx.amount;
      else if (tx.type === 'income') entry.added += tx.amount;
      entry.count += 1;
      dailySpend.set(tx.date, entry);
    }
    const maxDaySpend = Math.max(
      1,
      ...Array.from(dailySpend.values()).map((v) => v.spent)
    );

    const cells: (
      | { empty: true; key: string }
      | {
          empty: false;
          key: string;
          day: number;
          dateStr: string;
          spent: number;
          added: number;
          count: number;
          intensity: number;
        }
    )[] = [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ empty: true, key: `pad-${i}` });
    }
    for (let d = 1; d <= daysInSelectedMonth; d++) {
      const dateStr = `${selectedMonth}-${String(d).padStart(2, '0')}`;
      const stat = dailySpend.get(dateStr) || { spent: 0, added: 0, count: 0 };
      cells.push({
        empty: false,
        key: dateStr,
        day: d,
        dateStr,
        spent: stat.spent,
        added: stat.added,
        count: stat.count,
        intensity: stat.spent > 0 ? stat.spent / maxDaySpend : 0,
      });
    }
    return cells;
  }, [selectedMonth, daysInSelectedMonth, privacyFilteredMonthTx]);

  const toggleHideCategory = (kindKey: string) => {
    const next = hiddenCategories.includes(kindKey)
      ? hiddenCategories.filter((k) => k !== kindKey)
      : [...hiddenCategories, kindKey];
    onUpdateSettings({ hiddenCategories: next });
    if (categoryFilter === kindKey) setCategoryFilter('all');
  };

  const handleCreateCustomKind = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customKindLabel.trim();
    if (!trimmed) return;
    const newKind: CustomExpenseCategory = {
      id: `custom-${Date.now().toString(36)}`,
      label: trimmed,
      emoji: customKindEmoji,
      hexColor: customKindColor,
      groupKind: customKindGroup,
    };
    onUpdateSettings({ customCategories: [...customCategories, newKind] });
    setSelectedKindKey(newKind.id);
    setCustomKindLabel('');
    setIsCreatingCustomKind(false);
  };

  const handleDeleteCustomKind = (customId: string) => {
    onUpdateSettings({
      customCategories: customCategories.filter((c) => c.id !== customId),
    });
    if (selectedKindKey === customId) setSelectedKindKey('food');
  };

  const handleSaveCustomRate = (e?: React.FormEvent) => {
    e?.preventDefault();
    const num = Number(rateInput);
    if (!Number.isFinite(num) || num <= 0) {
      setRateInput(String(activeFxRate));
      return;
    }
    const rounded = Math.round(num * 100) / 100;
    if (activeFxCurrency === 'EUR') {
      onUpdateSettings({ eurToEtb: rounded, rateMode: 'custom' });
    } else {
      onUpdateSettings({ usdToEtb: rounded, rateMode: 'custom' });
    }
  };

  const handleAddAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccName.trim()) return;
    const rawBal = Number(newAccBalance) || 0;
    onAddAccount({
      name: newAccName.trim(),
      accountType: newAccIcon === '📱' ? 'mobile' : newAccIcon === '💵' ? 'cash' : 'bank',
      icon: newAccIcon,
      color: 'purple',
      initialBalance: convertToEtb(rawBal, settings.currency, settings),
    });
    setNewAccName('');
    setNewAccBalance('');
    setIsAddingAccount(false);
  };

  const handleQuickAddMoney = (e: React.FormEvent, acc: BankAccount) => {
    e.preventDefault();
    const num = Number(depositAmount);
    if (!Number.isFinite(num) || num <= 0) return;
    onAddTransaction({
      title: `Added to ${acc.name}`,
      amount: convertToEtb(num, settings.currency, settings),
      type: 'income',
      category: 'deposit',
      accountId: acc.id,
      date: todayStr,
    });
    setDepositAmount('');
    setDepositAccId(null);
  };

  const handleAddBillSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(newBillAmount);
    if (!newBillTitle.trim() || !Number.isFinite(num) || num < 0) return;
    const remindEnabled = newBillRemindDays !== 'off';
    onAddFixedBill({
      title: newBillTitle.trim(),
      icon: newBillIcon,
      amount: convertToEtb(num, settings.currency, settings),
      dueDay: Math.min(31, Math.max(1, Number(newBillDueDay) || 1)),
      defaultAccountId: accounts[0]?.id,
      reminderEnabled: remindEnabled,
      remindDaysBefore: remindEnabled ? Number(newBillRemindDays) : 3,
    });
    setNewBillTitle('');
    setNewBillAmount('');
    setIsAddingBill(false);
  };

  const activeKindMeta = useMemo(
    () => expenseKindOptions.find((k) => k.key === selectedKindKey) || expenseKindOptions[0],
    [expenseKindOptions, selectedKindKey]
  );

  const handleQuickEntrySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(entryAmount);
    if (!Number.isFinite(num) || num <= 0) return;
    const amountInEtb = convertToEtb(num, settings.currency, settings);

    if (entryType === 'transfer') {
      if (!entryAccountId || !entryToAccountId || entryAccountId === entryToAccountId) return;
      const fromName = accountsById.get(entryAccountId)?.name || 'Account';
      const toName = accountsById.get(entryToAccountId)?.name || 'Account';
      onAddTransaction({
        title: `${fromName} → ${toName}`,
        amount: amountInEtb,
        type: 'transfer',
        category: 'transfer',
        accountId: entryAccountId,
        toAccountId: entryToAccountId,
        date: entryDate || todayStr,
        isPrivate: entryIsPrivate,
      });
      setListTab('all');
    } else if (entryType === 'income') {
      const titleToUse = entryTitle.trim() || 'Income / Deposit';
      onAddTransaction({
        title: titleToUse,
        amount: amountInEtb,
        type: 'income',
        category: 'deposit',
        accountId: entryAccountId || accounts[0]?.id,
        date: entryDate || todayStr,
        isPrivate: entryIsPrivate,
        isRecurringMonthly: entryIsRecurring,
      });
      if (listTab === 'expense') setListTab('all');
    } else {
      // Fast 2-tap Money Tracker logging: if title is empty, uses the chosen Expense Kind label!
      const titleToUse = entryTitle.trim() || activeKindMeta.label;
      onAddTransaction({
        title: titleToUse,
        amount: amountInEtb,
        type: 'expense',
        category: activeKindMeta.baseCategory,
        customCategoryId: activeKindMeta.customCategoryId,
        isPrivate: entryIsPrivate,
        accountId: entryAccountId || accounts[0]?.id,
        date: entryDate || todayStr,
      });
      if (entryIsPrivate && !showPrivateExpenses) {
        // Keep private hidden quietly
      } else if (listTab === 'income') {
        setListTab('expense');
      }
    }
    setEntryTitle('');
    setEntryAmount('');
    setEntryIsPrivate(false);
    setEntryIsRecurring(false);
  };

  // Export selected month's transactions to CSV (Excel-ready with UTF-8 BOM)
  const handleExportCsv = () => {
    const csvCell = (val: string | number) => {
      const s = String(val ?? '');
      return `"${s.replace(/"/g, '""')}"`;
    };
    const rows: string[] = [
      ['Date', 'Type', 'Title', 'Category', 'Amount (ETB)', `Amount (${settings.currency})`, 'Account', 'Recurring', 'Private']
        .map(csvCell)
        .join(','),
    ];
    for (const tx of filteredItems) {
      const meta = resolveTxKind(tx);
      const accName = tx.accountId ? accountsById.get(tx.accountId)?.name || '' : '';
      const displayAmt = convertFromEtb(tx.amount, settings.currency, settings);
      rows.push(
        [
          tx.date,
          tx.type,
          tx.title,
          meta.label,
          tx.amount.toFixed(2),
          displayAmt.toFixed(2),
          accName,
          tx.isRecurringMonthly ? 'Yes' : 'No',
          tx.isPrivate ? 'Yes' : 'No',
        ]
          .map(csvCell)
          .join(',')
      );
    }
    const blob = new Blob([`\uFEFF${rows.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lomi-finance-${selectedMonth}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Recurring monthly incomes from prior months not yet logged in selectedMonth
  const missingRecurringIncomes = useMemo(() => {
    const seen = new Map<string, FinanceTransaction>();
    const existingThisMonth = new Set(
      monthTransactions
        .filter((t) => t.type === 'income')
        .map((t) => t.title.trim().toLowerCase())
    );
    for (const tx of transactions) {
      if (tx.type !== 'income' || !tx.isRecurringMonthly) continue;
      if (tx.date.slice(0, 7) >= selectedMonth) continue;
      const key = tx.title.trim().toLowerCase();
      if (existingThisMonth.has(key)) continue;
      const prev = seen.get(key);
      if (!prev || tx.date > prev.date) seen.set(key, tx);
    }
    return Array.from(seen.values());
  }, [transactions, monthTransactions, selectedMonth]);

  const startEditTx = (tx: FinanceTransaction) => {
    const meta = resolveTxKind(tx);
    setEditingTxId(tx.id);
    setEditTxTitle(tx.title);
    setEditTxAmount(String(convertFromEtb(tx.amount, settings.currency, settings)));
    setEditTxDate(tx.date);
    setEditTxKindKey(meta.key);
    setConfirmDeleteTxId(null);
  };

  const handleSaveEditTx = (tx: FinanceTransaction) => {
    if (!onUpdateTransaction) return;
    const num = Number(editTxAmount);
    if (!Number.isFinite(num) || num <= 0) return;
    const kindMeta = expenseKindOptions.find((k) => k.key === editTxKindKey);
    onUpdateTransaction(tx.id, {
      title: editTxTitle.trim() || tx.title,
      amount: convertToEtb(num, settings.currency, settings),
      date: editTxDate || tx.date,
      ...(tx.type === 'expense' && kindMeta
        ? { category: kindMeta.baseCategory, customCategoryId: kindMeta.customCategoryId }
        : {}),
    });
    setEditingTxId(null);
  };

  const paidBillsCount = bills.filter((b) => paidBillsMap.has(b.id)).length;
  const billsProgressPct = bills.length > 0 ? Math.round((paidBillsCount / bills.length) * 100) : 0;

  const visiblePickerKinds = showAllKindsPicker
    ? expenseKindOptions
    : expenseKindOptions.slice(0, 8);

  const renderExpenseRow = (tx: FinanceTransaction) => {
    const meta = resolveTxKind(tx);
    const fromAcc = tx.accountId ? accountsById.get(tx.accountId) : undefined;
    const toAcc = tx.toAccountId ? accountsById.get(tx.toAccountId) : undefined;
    const groupMeta = GROUP_KIND_LABELS[meta.groupKind];

    if (editingTxId === tx.id && onUpdateTransaction) {
      return (
        <div
          key={tx.id}
          className="px-5 py-3 bg-purple-500/8 dark:bg-purple-500/10 flex flex-wrap items-center gap-2"
        >
          <input
            type="text"
            autoFocus
            value={editTxTitle}
            onChange={(e) => setEditTxTitle(e.target.value)}
            aria-label="Edit title"
            className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-semibold"
          />
          {tx.type === 'expense' && (
            <select
              value={editTxKindKey}
              onChange={(e) => setEditTxKindKey(e.target.value)}
              aria-label="Edit category"
              className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs cursor-pointer"
            >
              {expenseKindOptions.map((k) => (
                <option key={k.key} value={k.key}>
                  {k.emoji} {k.shortLabel}
                </option>
              ))}
            </select>
          )}
          <input
            type="number"
            min="0.01"
            step="any"
            value={editTxAmount}
            onChange={(e) => setEditTxAmount(e.target.value)}
            aria-label="Edit amount"
            className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono font-bold"
          />
          <input
            type="date"
            value={editTxDate}
            onChange={(e) => setEditTxDate(e.target.value)}
            aria-label="Edit date"
            className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono"
          />
          <button
            type="button"
            onClick={() => handleSaveEditTx(tx)}
            className="px-2.5 py-1.5 rounded-lg text-xs font-bold glass-btn-primary cursor-pointer"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setEditingTxId(null)}
            className="px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
          >
            Cancel
          </button>
        </div>
      );
    }

    return (
      <div
        key={tx.id}
        className="group px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/35 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-2xl flex items-center justify-center text-base shrink-0 border border-black/5 dark:border-white/5"
            style={{ backgroundColor: `${meta.hexColor}18` }}
          >
            {meta.emoji}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                {tx.title}
              </span>
              {tx.isPrivate && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 shrink-0">
                  <Lock className="w-2.5 h-2.5" />
                  <span>Private</span>
                </span>
              )}
              {tx.isRecurringMonthly && tx.type === 'income' && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 shrink-0">
                  <Repeat className="w-2.5 h-2.5" />
                  <span>Monthly</span>
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5 truncate">
              <span
                className="font-semibold"
                style={{ color: meta.hexColor }}
              >
                {meta.label}
              </span>
              {tx.type === 'expense' && (
                <span>· {groupMeta.label}</span>
              )}
              {showBankAccounts && (
                <>
                  {tx.type === 'transfer' && fromAcc && toAcc ? (
                    <span>
                      · {fromAcc.name} → {toAcc.name}
                    </span>
                  ) : fromAcc ? (
                    <span>· {fromAcc.name}</span>
                  ) : null}
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`text-xs sm:text-sm font-extrabold font-mono tabular-nums ${
              tx.type === 'income'
                ? 'text-emerald-600 dark:text-emerald-400'
                : tx.type === 'transfer'
                ? 'text-slate-500 dark:text-slate-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {hideAllMoney
              ? maskStr
              : `${tx.type === 'income' ? '+' : tx.type === 'expense' ? '−' : '⇄ '}${displayMoney(
                  tx.amount
                )}`}
          </span>

          {/* 1-Click Edit Transaction */}
          {onUpdateTransaction && (
            <button
              type="button"
              onClick={() => startEditTx(tx)}
              title="Edit transaction"
              aria-label={`Edit ${tx.title}`}
              className="p-1 text-slate-300 opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-purple-600 dark:text-slate-600 dark:hover:text-purple-400 transition-opacity cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          )}

          {/* 1-Click Hide / Mark Private Lock */}
          {onUpdateTransaction && (
            <button
              type="button"
              onClick={() => onUpdateTransaction(tx.id, { isPrivate: !tx.isPrivate })}
              title={
                tx.isPrivate
                  ? 'Remove from Private (make visible)'
                  : 'Hide this item as Private'
              }
              className={`p-1 rounded-lg transition-opacity cursor-pointer ${
                tx.isPrivate
                  ? 'text-amber-600 dark:text-amber-400 opacity-100'
                  : 'text-slate-300 opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-amber-600 dark:text-slate-600'
              }`}
            >
              {tx.isPrivate ? <Lock className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            </button>
          )}

          {confirmDeleteTxId === tx.id ? (
            <span className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  onDeleteTransaction(tx.id);
                  setConfirmDeleteTxId(null);
                }}
                className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-600 text-white cursor-pointer"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteTxId(null)}
                className="px-1.5 py-0.5 rounded text-[11px] text-slate-500 cursor-pointer"
              >
                Cancel
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDeleteTxId(tx.id)}
              className="p-1 text-slate-300 opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-rose-600 dark:text-slate-600 dark:hover:text-rose-400 transition-opacity cursor-pointer"
              aria-label={`Delete ${tx.title}`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5 pb-20 animate-in fade-in duration-150">
      {/* 1. Top Money Tracker Command Bar & Smart Insights */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl glass-btn-primary flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Money Tracker
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Smart expense categories, cashflow charts, and one-click privacy.
              </p>
            </div>
          </div>

          {/* Unified Top-App Controls */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Month Switcher */}
            <div className="inline-flex items-center rounded-xl glass-subcard p-0.5">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="p-1.5 rounded-lg hover:bg-white/70 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedMonth(currentYm)}
                className="px-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
                title="Jump to current month"
              >
                {monthLabel}
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="p-1.5 rounded-lg hover:bg-white/70 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Currency Switcher */}
            <div className="inline-flex items-center rounded-xl glass-subcard p-0.5 text-xs font-bold">
              {(['ETB', 'USD', 'EUR'] as CurrencyCode[]).map((cur) => (
                <button
                  key={cur}
                  type="button"
                  onClick={() => onUpdateSettings({ currency: cur })}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer transition-all ${
                    settings.currency === cur
                      ? 'glass-btn-primary'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {cur}
                </button>
              ))}
            </div>

            {settings.currency === 'ETB' && (
              <button
                type="button"
                onClick={() => setShowRateBarOnEtb((v) => !v)}
                title="Check or edit live USD / ETB exchange price"
                className="px-2.5 py-1.5 rounded-xl glass-subcard text-xs font-mono font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/75 dark:hover:bg-white/10 cursor-pointer"
              >
                1$ = {settings.usdToEtb}
              </button>
            )}

            {/* Telegram Quick-Log Toggle */}
            <button
              type="button"
              onClick={() => setShowTelegramPanel((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                showTelegramPanel
                  ? 'glass-btn-primary'
                  : 'glass-subcard text-slate-700 dark:text-slate-200 hover:bg-white/75 dark:hover:bg-white/10'
              }`}
              title="Log expenses from your phone via Telegram"
            >
              <Send className="w-3.5 h-3.5 text-sky-500" />
              <span>Telegram</span>
            </button>

            {/* Toggle Bank Accounts Vault */}
            <button
              type="button"
              onClick={() => onUpdateSettings({ showBankAccounts: !showBankAccounts })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                showBankAccounts
                  ? 'glass-btn-primary'
                  : 'glass-subcard text-slate-700 dark:text-slate-200 hover:bg-white/75 dark:hover:bg-white/10'
              }`}
              title={showBankAccounts ? 'Hide bank accounts' : 'Show bank accounts'}
            >
              <Landmark className="w-3.5 h-3.5" />
              <span>{showBankAccounts ? 'Hide Banks' : 'Banks'}</span>
            </button>

            {/* 1-Click Hide / Show Expense List */}
            <button
              type="button"
              onClick={() => onUpdateSettings({ hideExpenseList: !hideExpenseList })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                hideExpenseList
                  ? 'glass-btn-primary'
                  : 'glass-subcard text-slate-700 dark:text-slate-200 hover:bg-white/75 dark:hover:bg-white/10'
              }`}
              title="Collapse and hide your entire Expense List"
            >
              <ListFilter className="w-3.5 h-3.5" />
              <span>{hideExpenseList ? 'Show List' : 'Hide List'}</span>
            </button>

            {/* 1-Click Global Hide Money Shield */}
            <button
              type="button"
              onClick={() => onUpdateSettings({ hideMoney: !hideAllMoney })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                hideAllMoney
                  ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-400/50 backdrop-blur-md'
                  : 'glass-subcard text-slate-700 dark:text-slate-200 hover:bg-white/75 dark:hover:bg-white/10'
              }`}
              title="Mask or reveal all money amounts"
            >
              {hideAllMoney ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{hideAllMoney ? 'Money Hidden' : 'Hide Money'}</span>
            </button>
          </div>
        </div>

        {/* Live USD / EUR Exchange Rate Bar */}
        {showTelegramPanel && (
          <TelegramSyncPanel
            onSyncedTransactions={() => {
              void onReloadTransactions?.();
            }}
            onClose={() => setShowTelegramPanel(false)}
          />
        )}

        {(settings.currency !== 'ETB' || showRateBarOnEtb) && (
          <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 text-xs">
            <form onSubmit={handleSaveCustomRate} className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                1 {activeFxCurrency} =
              </span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={rateInput}
                onChange={(e) => setRateInput(e.target.value)}
                onBlur={() => handleSaveCustomRate()}
                aria-label={`${activeFxCurrency} to ETB rate`}
                className="w-24 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono font-bold text-slate-900 dark:text-white"
              />
              <span className="font-semibold text-slate-700 dark:text-slate-200">ETB</span>

              {Number(rateInput) !== activeFxRate && Number(rateInput) > 0 && (
                <button
                  type="submit"
                  className="px-2.5 py-1 rounded-lg font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-900 cursor-pointer"
                >
                  Apply
                </button>
              )}

              {onRefreshExchangeRates && (
                <button
                  type="button"
                  onClick={onRefreshExchangeRates}
                  disabled={isRefreshingRates}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-400 cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${isRefreshingRates ? 'animate-spin' : ''}`} />
                  <span>{isRefreshingRates ? 'Checking…' : 'Check Current Price'}</span>
                </button>
              )}

              <span className="text-[11px] text-slate-400">
                {settings.rateMode === 'custom' ? 'Custom rate' : 'Live market rate'}
              </span>
            </form>

            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span className="text-[11px] text-slate-400">Check:</span>
              <input
                type="number"
                min="0"
                step="any"
                value={checkCalcAmount}
                onChange={(e) => setCheckCalcAmount(e.target.value)}
                aria-label={`Quick convert ${activeFxCurrency} to ETB`}
                className="w-20 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs text-right"
              />
              <span className="font-semibold">{activeFxCurrency}</span>
              <span>=</span>
              <strong className="font-mono text-slate-900 dark:text-white">
                ETB{' '}
                {(
                  (Number(checkCalcAmount) || 0) *
                  (Number(rateInput) > 0 ? Number(rateInput) : activeFxRate)
                ).toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </strong>
            </div>
          </div>
        )}

        {/* 4 Money Tracker KPI Cards (Frosted Glass Tiles) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5">
          {/* 1. Total Expenses + Color Spend Strip (4 cols) */}
          <div className="lg:col-span-4 p-4 rounded-2xl glass-subcard flex flex-col justify-between gap-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <ArrowDownRight className="w-3.5 h-3.5 text-rose-500" />
                  <span>Spent ({monthLabel})</span>
                </div>
                <div className="text-2xl font-black font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                  {displayMoney(monthSummary.spent)}
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold glass-subcard text-slate-600 dark:text-slate-300">
                {monthSummary.expenseCount} items
              </span>
            </div>

            <div className="h-2 w-full rounded-full bg-slate-200/70 dark:bg-white/10 overflow-hidden flex gap-0.5">
              {monthSummary.breakdown.map((seg) => (
                <div
                  key={seg.meta.key}
                  style={{ width: `${seg.pct}%`, backgroundColor: seg.meta.hexColor }}
                  title={`${seg.meta.label}: ${seg.pct}%`}
                  className="h-full first:rounded-l-full last:rounded-r-full transition-all"
                />
              ))}
            </div>
          </div>

          {/* 2. Daily Average & Top Kind (3 cols) */}
          <div className="lg:col-span-3 p-4 rounded-2xl glass-subcard flex flex-col justify-between gap-2">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Daily Avg Spend
              </div>
              <div className="text-xl font-black font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                {displayMoney(monthSummary.dailyAvg)}
                <span className="text-xs font-semibold text-slate-400">/day</span>
              </div>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {monthSummary.breakdown[0] ? (
                <span>
                  Top:{' '}
                  <strong className="text-slate-700 dark:text-slate-200">
                    {monthSummary.breakdown[0].meta.emoji}{' '}
                    {monthSummary.breakdown[0].meta.shortLabel} ({monthSummary.breakdown[0].pct}%)
                  </strong>
                </span>
              ) : (
                <span>No expenses logged yet</span>
              )}
            </div>
          </div>

          {/* 3. Money In & Savings Rate (2 cols) */}
          <div className="lg:col-span-2 p-4 rounded-2xl glass-subcard flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500" />
                <span>Money In</span>
              </div>
              <div className="text-lg sm:text-xl font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1 truncate">
                {hideAllMoney ? maskStr : `+${displayMoney(monthSummary.added)}`}
              </div>
            </div>
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
              {monthSummary.savingsRate !== null && !hideAllMoney ? (
                <span>
                  Saved:{' '}
                  <strong
                    className={
                      monthSummary.savingsRate >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }
                  >
                    {monthSummary.savingsRate}%
                  </strong>
                </span>
              ) : (
                <span>Net cashflow</span>
              )}
            </div>
          </div>

          {/* 4. Private Frosted-Prism Bank Vault (3 cols — Light & Dark adaptive!) */}
          <div className="lg:col-span-3 p-4 rounded-2xl glass-vault flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Bank Vault
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (hideAllMoney) {
                      onUpdateSettings({ hideMoney: false, hideBalanceOnly: false });
                    } else {
                      onUpdateSettings({ hideBalanceOnly: !settings.hideBalanceOnly });
                    }
                  }}
                  title={hideVaultBalance ? 'Peek bank balance' : 'Hide bank balance'}
                  className="p-1 rounded-lg text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  {hideVaultBalance ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              <div className="text-xl font-black font-mono tabular-nums text-slate-900 dark:text-white mt-1 truncate">
                {displayMoney(totalAccountsBalance, true)}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onUpdateSettings({ showBankAccounts: !showBankAccounts })}
              className="inline-flex items-center justify-between text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white cursor-pointer pt-1.5 border-t border-slate-900/10 dark:border-white/10"
            >
              <span>
                {showBankAccounts ? 'Hide bank accounts' : `${accounts.length} accounts hidden`}
              </span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Monthly Budget Limit & Warning Bar */}
        {(() => {
          const budgetEtb = settings.monthlyBudget > 0 ? settings.monthlyBudget : 25000;
          const usedPct = Math.round((monthSummary.spent / budgetEtb) * 100);
          const barPct = Math.min(100, Math.max(0, usedPct));
          const remainingEtb = budgetEtb - monthSummary.spent;
          const status = usedPct >= 100 ? 'over' : usedPct >= 80 ? 'warn' : 'ok';
          const barColor =
            status === 'over'
              ? 'bg-rose-500'
              : status === 'warn'
              ? 'bg-amber-500'
              : 'bg-emerald-500';
          return (
            <div className="px-4 py-3 rounded-2xl glass-subcard space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-800 dark:text-slate-100">
                    Monthly Budget ({monthLabel})
                  </span>
                  {status === 'over' && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300">
                      Over budget
                    </span>
                  )}
                  {status === 'warn' && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300">
                      {usedPct}% used — slow down
                    </span>
                  )}
                </div>

                {isEditingBudget ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const val = Number(budgetDraft);
                      if (Number.isFinite(val) && val > 0) {
                        onUpdateSettings({
                          monthlyBudget: convertToEtb(val, settings.currency, settings),
                        });
                      }
                      setIsEditingBudget(false);
                    }}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      type="number"
                      min="1"
                      step="any"
                      autoFocus
                      value={budgetDraft}
                      onChange={(e) => setBudgetDraft(e.target.value)}
                      className="w-28 px-2 py-0.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono font-bold"
                    />
                    <button
                      type="submit"
                      className="px-2 py-0.5 rounded-lg text-[11px] font-bold glass-btn-primary cursor-pointer"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingBudget(false)}
                      className="text-[11px] text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center gap-2 font-mono tabular-nums">
                    <span className="text-slate-600 dark:text-slate-300">
                      {displayMoney(monthSummary.spent)} / {displayMoney(budgetEtb)}
                    </span>
                    <span
                      className={`font-bold ${
                        status === 'over'
                          ? 'text-rose-600 dark:text-rose-400'
                          : status === 'warn'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {hideAllMoney
                        ? '•••'
                        : remainingEtb >= 0
                        ? `${displayMoney(remainingEtb)} left`
                        : `${displayMoney(Math.abs(remainingEtb))} over`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setBudgetDraft(
                          String(convertFromEtb(budgetEtb, settings.currency, settings))
                        );
                        setIsEditingBudget(true);
                      }}
                      title="Edit monthly budget"
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
              <div className="h-2 w-full rounded-full bg-slate-200/70 dark:bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                  style={{ width: `${barPct}%` }}
                />
              </div>
            </div>
          );
        })()}

        {/* Active Bill Due Reminder Strip */}
        {dueBills.length > 0 && (
          <div className="flex items-center justify-between gap-3 flex-wrap px-4 py-2.5 rounded-2xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-200/80 dark:border-amber-800/60 text-xs">
            <div className="flex items-center gap-2 text-amber-950 dark:text-amber-200">
              <Bell className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                <strong>Upcoming Bill Alert:</strong>{' '}
                {dueBills
                  .map(({ bill, daysUntilDue }) =>
                    daysUntilDue < 0
                      ? `${bill.icon} ${bill.title} (${Math.abs(daysUntilDue)}d overdue)`
                      : daysUntilDue === 0
                      ? `${bill.icon} ${bill.title} (due today)`
                      : `${bill.icon} ${bill.title} (in ${daysUntilDue}d)`
                  )
                  .join(' · ')}
              </span>
            </div>
            {onToggleReminders && !remindersEnabled && (
              <button
                type="button"
                onClick={onToggleReminders}
                className="font-bold underline text-amber-800 dark:text-amber-300 cursor-pointer"
              >
                Enable alerts
              </button>
            )}
          </div>
        )}
        {/* Recurring Monthly Income Quick-Repeat Strip */}
        {missingRecurringIncomes.length > 0 && (
          <div className="flex items-center justify-between gap-2 flex-wrap px-4 py-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/30 text-xs">
            <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200">
              <Repeat className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                <strong>Recurring Income ready for {monthLabel.split(' ')[0]}:</strong>{' '}
                {missingRecurringIncomes
                  .map((inc) => `${inc.title} (${displayMoney(inc.amount)})`)
                  .join(' · ')}
              </span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {missingRecurringIncomes.map((inc) => (
                <button
                  key={inc.id}
                  type="button"
                  onClick={() =>
                    onAddTransaction({
                      title: inc.title,
                      amount: inc.amount,
                      type: 'income',
                      category: inc.category,
                      accountId: inc.accountId || accounts[0]?.id,
                      date: todayStr.startsWith(selectedMonth)
                        ? todayStr
                        : `${selectedMonth}-01`,
                      isRecurringMonthly: true,
                    })
                  }
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                >
                  + Log {inc.title}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 1.5. Money Flow Visuals: Interactive Pie Chart + 6-Month Cashflow Graph */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT (6 cols): Interactive Money Flow Pie / Donut Chart */}
        <div className="lg:col-span-6 glass-panel rounded-3xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <PieChart className="w-4 h-4 text-slate-700 dark:text-slate-300" />
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Money Flow Pie ({monthLabel})
              </h2>
            </div>

            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => {
                  setPieMode('category');
                  setHoveredPieId(null);
                }}
                className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                  pieMode === 'category'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                By Kind
              </button>
              <button
                type="button"
                onClick={() => {
                  setPieMode('flow');
                  setHoveredPieId(null);
                }}
                className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                  pieMode === 'flow'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                In vs Out
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="relative w-44 h-44 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 168 168" className="w-full h-full overflow-visible">
                <circle
                  cx="84"
                  cy="84"
                  r={pieData.radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="26"
                  className="text-slate-100 dark:text-slate-800"
                />

                {pieData.slices.map((slice) => {
                  const isHovered = hoveredPieId === slice.id;
                  const isFiltered =
                    pieMode === 'category' &&
                    categoryFilter !== 'all' &&
                    categoryFilter === slice.id;
                  const dimmed =
                    (hoveredPieId !== null && !isHovered) ||
                    (pieMode === 'category' && categoryFilter !== 'all' && !isFiltered);

                  return (
                    <circle
                      key={slice.id}
                      cx="84"
                      cy="84"
                      r={pieData.radius}
                      fill="none"
                      stroke={slice.color}
                      strokeWidth={isHovered || isFiltered ? 31 : 26}
                      strokeDasharray={`${slice.segLen} ${slice.circumference}`}
                      strokeDashoffset={slice.dashOffset}
                      transform="rotate(-90 84 84)"
                      onMouseEnter={() => setHoveredPieId(slice.id)}
                      onMouseLeave={() => setHoveredPieId(null)}
                      onClick={() => {
                        if (pieMode === 'category') {
                          setListTab('expense');
                          setCategoryFilter(categoryFilter === slice.id ? 'all' : slice.id);
                          if (hideExpenseList) onUpdateSettings({ hideExpenseList: false });
                        }
                      }}
                      className={`transition-all duration-200 ${
                        pieMode === 'category' ? 'cursor-pointer' : ''
                      } ${dimmed ? 'opacity-35' : 'opacity-100'}`}
                    />
                  );
                })}
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5 pointer-events-none">
                {(() => {
                  const activeSlice =
                    pieData.slices.find((s) => s.id === hoveredPieId) ||
                    (pieMode === 'category' && categoryFilter !== 'all'
                      ? pieData.slices.find((s) => s.id === categoryFilter)
                      : undefined);

                  if (activeSlice) {
                    return (
                      <>
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate max-w-[105px]">
                          {activeSlice.emoji} {activeSlice.label.split(' ')[0]}
                        </span>
                        <span className="text-sm font-black font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                          {displayMoney(activeSlice.amount)}
                        </span>
                        <span className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400">
                          {activeSlice.pct}%
                        </span>
                      </>
                    );
                  }

                  if (pieMode === 'flow') {
                    return (
                      <>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Net Flow
                        </span>
                        <span
                          className={`text-sm font-black font-mono tabular-nums mt-0.5 ${
                            monthSummary.net >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {hideAllMoney
                            ? maskStr
                            : `${monthSummary.net >= 0 ? '+' : '−'}${displayMoney(
                                Math.abs(monthSummary.net)
                              )}`}
                        </span>
                      </>
                    );
                  }

                  return (
                    <>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Total Spent
                      </span>
                      <span className="text-sm font-black font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                        {displayMoney(monthSummary.spent)}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-400">
                        {monthSummary.breakdown.length} kinds
                      </span>
                    </>
                  );
                })()}
              </div>
            </div>

            <div className="flex-1 w-full space-y-1.5 max-h-44 overflow-y-auto pr-1">
              {pieData.slices.length === 0 ? (
                <p className="text-xs text-slate-400 text-center sm:text-left">
                  Add an expense below to see your spending pie chart across different categories.
                </p>
              ) : (
                pieData.slices.map((slice) => {
                  const isSelected = pieMode === 'category' && categoryFilter === slice.id;
                  return (
                    <button
                      key={slice.id}
                      type="button"
                      onMouseEnter={() => setHoveredPieId(slice.id)}
                      onMouseLeave={() => setHoveredPieId(null)}
                      onClick={() => {
                        if (pieMode === 'category') {
                          setListTab('expense');
                          setCategoryFilter(isSelected ? 'all' : slice.id);
                          if (hideExpenseList) onUpdateSettings({ hideExpenseList: false });
                        }
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-xs transition-all cursor-pointer ${
                        isSelected
                          ? 'glass-btn-primary font-bold'
                          : 'hover:bg-white/60 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: slice.color }}
                        />
                        <span className="truncate font-semibold">
                          {slice.emoji} {slice.label}
                        </span>
                      </span>
                      <span className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                        <span
                          className={`text-[11px] ${
                            isSelected ? 'opacity-80' : 'text-slate-400'
                          }`}
                        >
                          {slice.pct}%
                        </span>
                        <span className="font-bold">{displayMoney(slice.amount)}</span>
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* RIGHT (6 cols): 6-Month Cashflow Bar Graph */}
        <div className="lg:col-span-6 glass-panel rounded-3xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-slate-700 dark:text-slate-300" />
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                6-Month Money Flow
              </h2>
            </div>

            <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span>Money In</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                <span>Expenses</span>
              </span>
            </div>
          </div>

          {(() => {
            const activeBucket =
              sixMonthFlow.buckets.find((b) => b.ym === (hoveredTrendYm || selectedMonth)) ||
              sixMonthFlow.buckets[sixMonthFlow.buckets.length - 1];
            return (
              <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs">
                <span className="font-bold text-slate-700 dark:text-slate-200">
                  {activeBucket.fullLabel}
                </span>
                <div className="flex items-center gap-3 font-mono tabular-nums font-bold">
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {hideAllMoney ? maskStr : `+${displayMoney(activeBucket.added)}`}
                  </span>
                  <span className="text-rose-600 dark:text-rose-400">
                    {hideAllMoney ? maskStr : `−${displayMoney(activeBucket.spent)}`}
                  </span>
                </div>
              </div>
            );
          })()}

          <div className="grid grid-cols-6 gap-2 items-end h-36 pt-2">
            {sixMonthFlow.buckets.map((bucket) => {
              const isCurrent = bucket.ym === selectedMonth;
              const inPct =
                bucket.added > 0
                  ? Math.max(8, Math.round((bucket.added / sixMonthFlow.peak) * 100))
                  : 3;
              const outPct =
                bucket.spent > 0
                  ? Math.max(8, Math.round((bucket.spent / sixMonthFlow.peak) * 100))
                  : 3;

              return (
                <button
                  key={bucket.ym}
                  type="button"
                  onClick={() => setSelectedMonth(bucket.ym)}
                  onMouseEnter={() => setHoveredTrendYm(bucket.ym)}
                  onMouseLeave={() => setHoveredTrendYm(null)}
                  title={`Switch to ${bucket.fullLabel}`}
                  className={`h-full flex flex-col justify-end items-center gap-1.5 px-1.5 py-2 rounded-2xl transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-slate-100/90 dark:bg-slate-800/80 ring-1 ring-slate-300 dark:ring-slate-700'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="w-full flex-1 flex items-end justify-center gap-1">
                    <div
                      style={{ height: `${inPct}%` }}
                      className={`w-2.5 sm:w-3 rounded-t-full transition-all duration-300 ${
                        bucket.added > 0 ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700'
                      }`}
                    />
                    <div
                      style={{ height: `${outPct}%` }}
                      className={`w-2.5 sm:w-3 rounded-t-full transition-all duration-300 ${
                        bucket.spent > 0 ? 'bg-rose-500' : 'bg-slate-200 dark:bg-slate-700'
                      }`}
                    />
                  </div>
                  <span
                    className={`text-[11px] font-bold ${
                      isCurrent
                        ? 'text-slate-900 dark:text-white'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {bucket.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. Collapsible Bank Accounts Vault (Hidden by Default) */}
      {showBankAccounts && (
        <section className="glass-panel rounded-3xl p-5 space-y-4 animate-in fade-in duration-150">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Landmark className="w-4 h-4 text-slate-700 dark:text-slate-300" />
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Bank Accounts &amp; Wallets
              </h2>
              {selectedAccountFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedAccountFilter('all')}
                  className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Filtered · Show all ×
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setIsAddingAccount((v) => !v)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Account</span>
              </button>
              {onResetAllFinance &&
                (confirmResetFinance ? (
                  <span className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={async () => {
                        await onResetAllFinance();
                        setConfirmResetFinance(false);
                        setIsAddingAccount(true);
                      }}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-rose-600 text-white cursor-pointer"
                    >
                      Confirm Reset All
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetFinance(false)}
                      className="px-2 py-1.5 rounded-xl text-xs text-slate-500 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmResetFinance(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    title="Clear all bank accounts, bills, and transactions"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Reset All</span>
                  </button>
                ))}
              <button
                type="button"
                onClick={() => onUpdateSettings({ showBankAccounts: false })}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>Hide</span>
              </button>
            </div>
          </div>

          {isAddingAccount && (
            <form
              onSubmit={handleAddAccountSubmit}
              className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-2"
            >
              <div className="inline-flex items-center gap-1">
                {ACCOUNT_ICONS.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setNewAccIcon(ic)}
                    className={`w-8 h-8 rounded-lg text-sm flex items-center justify-center cursor-pointer ${
                      newAccIcon === ic
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {ic}
                  </button>
                ))}
              </div>
              <input
                type="text"
                required
                autoFocus
                value={newAccName}
                onChange={(e) => setNewAccName(e.target.value)}
                placeholder="Account name (e.g. CBE, Awash, Telebirr)"
                className="flex-1 min-w-[180px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
              <input
                type="number"
                step="any"
                value={newAccBalance}
                onChange={(e) => setNewAccBalance(e.target.value)}
                placeholder={`Starting balance (${settings.currency})`}
                className="w-40 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 dark:bg-white text-white dark:text-slate-900 cursor-pointer"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setIsAddingAccount(false)}
                className="p-2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          )}

          {accounts.length === 0 && !isAddingAccount && (
            <div className="p-5 rounded-2xl glass-subcard flex items-center justify-between gap-3 flex-wrap">
              <div>
                <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                  No bank account yet — start fresh with one merged account
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Add a single main account (with your combined total balance) and every expense, income, and Telegram log will use it automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddingAccount(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold glass-btn-primary cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Main Account</span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {accounts.map((acc) => {
              const balance = accountBalances[acc.id] ?? acc.initialBalance;
              const isSelected = selectedAccountFilter === acc.id;
              const isDepositing = depositAccId === acc.id;
              const isEditing = editingAccId === acc.id;

              return (
                <div
                  key={acc.id}
                  className={`rounded-2xl p-4 transition-all flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'glass-vault ring-2 ring-purple-500/40'
                      : 'glass-subcard'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedAccountFilter(isSelected ? 'all' : acc.id)}
                      className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
                    >
                      <span className="w-8 h-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-base shrink-0">
                        {acc.icon}
                      </span>
                      <span className="text-xs font-bold truncate text-slate-900 dark:text-slate-100">
                        {acc.name}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (isEditing) {
                          setEditingAccId(null);
                          setConfirmDeleteAccId(null);
                        } else {
                          setEditingAccId(acc.id);
                          setEditAccName(acc.name);
                          setEditAccBalance(
                            String(convertFromEtb(acc.initialBalance, settings.currency, settings))
                          );
                          setDepositAccId(null);
                        }
                      }}
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {isEditing ? (
                    <div className="space-y-2 pt-1 border-t border-slate-200/60 dark:border-slate-700">
                      <input
                        type="text"
                        value={editAccName}
                        onChange={(e) => setEditAccName(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs"
                      />
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="any"
                          value={editAccBalance}
                          onChange={(e) => setEditAccBalance(e.target.value)}
                          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateAccount(acc.id, {
                              name: editAccName.trim() || acc.name,
                              initialBalance: convertToEtb(
                                Number(editAccBalance) || 0,
                                settings.currency,
                                settings
                              ),
                            });
                            setEditingAccId(null);
                          }}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-900 dark:bg-white text-white dark:text-slate-900 cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                      <div className="pt-1">
                        {confirmDeleteAccId === acc.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteAccount(acc.id);
                                setConfirmDeleteAccId(null);
                                setEditingAccId(null);
                                if (selectedAccountFilter === acc.id) {
                                  setSelectedAccountFilter('all');
                                }
                              }}
                              className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-600 text-white cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAccId(null)}
                              className="px-2 py-0.5 rounded text-[11px] text-slate-500 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteAccId(acc.id)}
                            className="text-[11px] text-rose-600 hover:underline cursor-pointer"
                          >
                            Remove account
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-baseline justify-between gap-2">
                        <div
                          className={`text-lg font-black font-mono tabular-nums ${
                            balance < 0 && !hideVaultBalance
                              ? 'text-rose-500'
                              : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {displayMoney(balance, true)}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setDepositAccId(isDepositing ? null : acc.id);
                            setDepositAmount('');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add Money</span>
                        </button>
                      </div>

                      {isDepositing && (
                        <form
                          onSubmit={(e) => handleQuickAddMoney(e, acc)}
                          className="flex items-center gap-1.5 pt-2 border-t border-slate-200/60 dark:border-slate-700"
                        >
                          <input
                            type="number"
                            required
                            autoFocus
                            min="0.01"
                            step="any"
                            value={depositAmount}
                            onChange={(e) => setDepositAmount(e.target.value)}
                            placeholder={`Amount (${settings.currency})`}
                            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-mono"
                          />
                          <button
                            type="submit"
                            className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white cursor-pointer"
                          >
                            Add
                          </button>
                          <button
                            type="button"
                            onClick={() => setDepositAccId(null)}
                            className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </form>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
      </section>
      )}

      {/* 3. Main 2-Column Workspace: Money Tracker Expense Feed (8 cols) + Monthly Bills (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT (8 cols): Tactile Expense Logger + Multi-View Hideable Expense List */}
        <section className="lg:col-span-8 glass-panel rounded-3xl overflow-hidden">
          {/* A. Top-App Tactile Quick Logger */}
          <div className="p-5 border-b border-slate-100 dark:border-slate-800 space-y-3.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 text-xs font-bold">
                {(
                  [
                    { id: 'expense', label: '− Expense' },
                    { id: 'income', label: '+ Income' },
                    ...(showBankAccounts && accounts.length >= 2
                      ? ([{ id: 'transfer', label: '⇄ Transfer' }] as const)
                      : []),
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setEntryType(tab.id)}
                    className={`px-3 py-1.5 rounded-lg cursor-pointer transition-all ${
                      entryType === tab.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Private toggle + Expand Kinds */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setEntryIsPrivate((v) => !v)}
                  title="Mark this entry as Private (hidden from list until unlocked)"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                    entryIsPrivate
                      ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700/70'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {entryIsPrivate ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                  <span>{entryIsPrivate ? 'Private On' : 'Private'}</span>
                </button>

                {entryType === 'income' && (
                  <button
                    type="button"
                    onClick={() => setEntryIsRecurring((v) => !v)}
                    title="Repeat this income every month"
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                      entryIsRecurring
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700/70'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Repeat className="w-3 h-3" />
                    <span>{entryIsRecurring ? 'Monthly On' : 'Monthly'}</span>
                  </button>
                )}

                {entryType === 'expense' && (
                  <button
                    type="button"
                    onClick={() => setIsCreatingCustomKind((v) => !v)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>New Kind</span>
                  </button>
                )}
              </div>
            </div>

            {/* Custom Expense Kind Creator */}
            {entryType === 'expense' && isCreatingCustomKind && (
              <form
                onSubmit={handleCreateCustomKind}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    Create Custom Expense Kind
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsCreatingCustomKind(false)}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {CUSTOM_KIND_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setCustomKindEmoji(em)}
                      className={`w-7 h-7 rounded-lg text-sm flex items-center justify-center cursor-pointer ${
                        customKindEmoji === em
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {em}
                    </button>
                  ))}

                  <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1" />

                  {CUSTOM_KIND_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setCustomKindColor(hex)}
                      style={{ backgroundColor: hex }}
                      className={`w-5 h-5 rounded-full cursor-pointer ${
                        customKindColor === hex ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white' : ''
                      }`}
                    />
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    required
                    autoFocus
                    value={customKindLabel}
                    onChange={(e) => setCustomKindLabel(e.target.value)}
                    placeholder="Kind name (e.g. Buna, Pets, Salon, Gym)…"
                    className="flex-1 min-w-[160px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                  <select
                    value={customKindGroup}
                    onChange={(e) => setCustomKindGroup(e.target.value as ExpenseGroupKind)}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold cursor-pointer"
                  >
                    <option value="essential">🏠 Essential</option>
                    <option value="personal">🛍️ Personal</option>
                    <option value="work">💼 Work &amp; Growth</option>
                  </select>
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 dark:bg-white text-white dark:text-slate-900 cursor-pointer"
                  >
                    Add Kind
                  </button>
                </div>
              </form>
            )}

            {/* Tactile Money Tracker Expense Kind Grid (14+ categories) */}
            {entryType === 'expense' && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {visiblePickerKinds.map((kind) => {
                  const active = selectedKindKey === kind.key;
                  return (
                    <div key={kind.key} className="inline-flex items-center">
                      <button
                        type="button"
                        onClick={() => setSelectedKindKey(kind.key)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          active
                            ? 'glass-btn-primary'
                            : 'glass-subcard text-slate-700 dark:text-slate-200 hover:bg-white/75 dark:hover:bg-white/10'
                        }`}
                      >
                        <span>{kind.emoji}</span>
                        <span>{kind.shortLabel}</span>
                      </button>
                      {kind.isCustom && active && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomKind(kind.key)}
                          title={`Delete custom kind "${kind.label}"`}
                          className="ml-0.5 p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}

                {expenseKindOptions.length > 8 && (
                  <button
                    type="button"
                    onClick={() => setShowAllKindsPicker((v) => !v)}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                  >
                    {showAllKindsPicker
                      ? 'Less ↑'
                      : `+${expenseKindOptions.length - 8} more kinds`}
                  </button>
                )}
              </div>
            )}

            {/* 1-Row Fast Amount + Optional Note + Date Composer */}
            <form onSubmit={handleQuickEntrySubmit} className="flex flex-wrap items-center gap-2">
              {entryType === 'transfer' ? (
                <div className="flex items-center gap-1.5 flex-1 min-w-[210px]">
                  <select
                    value={entryAccountId}
                    onChange={(e) => setEntryAccountId(e.target.value)}
                    className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        From: {a.icon} {a.name}
                      </option>
                    ))}
                  </select>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <select
                    value={entryToAccountId}
                    onChange={(e) => setEntryToAccountId(e.target.value)}
                    className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        To: {a.icon} {a.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <input
                  type="text"
                  value={entryTitle}
                  onChange={(e) => setEntryTitle(e.target.value)}
                  placeholder={
                    entryType === 'income'
                      ? 'Note (optional — e.g. Salary, Project)…'
                      : `${activeKindMeta.emoji} ${activeKindMeta.label} — add note (optional)…`
                  }
                  className="flex-1 min-w-[180px] px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm"
                />
              )}

              <div className="relative flex items-center gap-1">
                <input
                  type="number"
                  required
                  min="0.01"
                  step="any"
                  value={entryAmount}
                  onChange={(e) => setEntryAmount(e.target.value)}
                  placeholder={`Amount (${settings.currency})`}
                  className="w-32 sm:w-36 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-mono font-bold"
                />
                <button
                  type="button"
                  data-finance-calc-toggle
                  onClick={() => setShowCalculator((v) => !v)}
                  title="Open calculator"
                  aria-label="Open calculator"
                  className={`p-2.5 rounded-xl border cursor-pointer transition-colors ${
                    showCalculator
                      ? 'glass-btn-primary border-transparent'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Calculator className="w-4 h-4" />
                </button>
                {showCalculator && (
                  <div className="absolute right-0 top-full mt-2 z-40">
                    <FinanceCalculator
                      initialValue={entryAmount}
                      currencyLabel={settings.currency}
                      onUse={(value) => {
                        setEntryAmount(String(value));
                        setShowCalculator(false);
                      }}
                      onClose={() => setShowCalculator(false)}
                    />
                  </div>
                )}
              </div>

              <input
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                aria-label="Transaction date"
                className="px-2.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono text-slate-600 dark:text-slate-300 cursor-pointer"
              />

              {showBankAccounts && entryType !== 'transfer' && accounts.length > 1 && (
                <select
                  value={entryAccountId}
                  onChange={(e) => setEntryAccountId(e.target.value)}
                  className="max-w-[135px] px-2.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs truncate cursor-pointer"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.icon} {a.name}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold glass-btn-primary cursor-pointer"
              >
                Log
              </button>
            </form>
          </div>

          {/* B. Hideable Multi-View Expense List */}
          {hideExpenseList ? (
            <div className="p-8 flex items-center justify-between gap-4 flex-wrap bg-slate-50/50 dark:bg-slate-900">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500">
                  <EyeOff className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Expense List Hidden
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Your expense history is tucked away for privacy. You can still log new expenses
                    above.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onUpdateSettings({ hideExpenseList: false })}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold glass-btn-primary cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Show Expense List</span>
              </button>
            </div>
          ) : (
            <>
              {/* View Switcher (Daily | By Kind | Calendar) + Group Filters + Hide Controls */}
              <div className="px-5 py-3 bg-slate-50/70 dark:bg-slate-800/30 border-b border-slate-100 dark:border-slate-800 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {/* 3 Money Tracker Views */}
                  <div className="inline-flex items-center rounded-xl bg-slate-200/70 dark:bg-slate-800 p-0.5 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setTrackerView('daily')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                        trackerView === 'daily'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <ListFilter className="w-3.5 h-3.5" />
                      <span>Daily</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTrackerView('kinds');
                        setListTab('expense');
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                        trackerView === 'kinds'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>By Kind</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTrackerView('calendar')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                        trackerView === 'calendar'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <CalendarDays className="w-3.5 h-3.5" />
                      <span>Calendar</span>
                    </button>
                  </div>

                  {/* Search + Quick Hide List button */}
                  <div className="flex items-center gap-2">
                    <div className="relative w-40 sm:w-48">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search…"
                        className="w-full pl-8 pr-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleExportCsv}
                      disabled={filteredItems.length === 0}
                      title="Export visible month transactions to CSV / Excel"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">CSV</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ hideExpenseList: true })}
                      title="Hide Expense List"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Hide</span>
                    </button>
                  </div>
                </div>

                {/* Second Filter Row: Expense Kind Groups (Essential / Personal / Work) + Private Vault Lock + Hidden Kinds */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1 flex-wrap">
                    {trackerView !== 'kinds' && (
                      <>
                        {(
                          [
                            { id: 'expense', label: 'Expenses' },
                            { id: 'all', label: 'All' },
                            { id: 'income', label: 'Income' },
                          ] as const
                        ).map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setListTab(t.id)}
                            className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                              listTab === t.id
                                ? 'glass-btn-primary'
                                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                            }`}
                          >
                            {t.label}
                          </button>
                        ))}
                        <span className="text-slate-300 dark:text-slate-700 mx-0.5">|</span>
                      </>
                    )}

                    {(
                      [
                        { id: 'all', label: 'All Kinds' },
                        { id: 'essential', label: '🏠 Essential' },
                        { id: 'personal', label: '🛍️ Personal' },
                        { id: 'work', label: '💼 Work' },
                      ] as const
                    ).map((gk) => (
                      <button
                        key={gk.id}
                        type="button"
                        onClick={() => setGroupKindFilter(gk.id)}
                        className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                          groupKindFilter === gk.id
                            ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300'
                            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {gk.label}
                      </button>
                    ))}

                    {categoryFilter !== 'all' && (
                      <button
                        type="button"
                        onClick={() => setCategoryFilter('all')}
                        className="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 cursor-pointer"
                      >
                        Filtered kind ×
                      </button>
                    )}
                  </div>

                  {/* Private Items Lock & Hidden Kinds Restore */}
                  <div className="flex items-center gap-1.5">
                    {hiddenCategories.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ hiddenCategories: [] })}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
                        title="Click to unhide all hidden expense kinds"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Unhide {hiddenCategories.length} kind{hiddenCategories.length > 1 ? 's' : ''}</span>
                      </button>
                    )}

                    {privateCountInMonth > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSettings({ showPrivateExpenses: !showPrivateExpenses })
                        }
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                          showPrivateExpenses
                            ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                            : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {showPrivateExpenses ? (
                          <Unlock className="w-3 h-3" />
                        ) : (
                          <Lock className="w-3 h-3" />
                        )}
                        <span>
                          {showPrivateExpenses
                            ? `Hide Private (${privateCountInMonth})`
                            : `Private (${privateCountInMonth})`}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* VIEW 1: DAILY TIMELINE (with collapsible day headers) */}
              {trackerView === 'daily' &&
                (groupedByDay.length === 0 ? (
                  <div className="p-12 text-center space-y-1">
                    <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
                      No matching entries in {monthLabel}
                    </div>
                    <p className="text-xs text-slate-400">
                      Pick an expense kind above, type an amount, and hit Log.
                    </p>
                  </div>
                ) : (
                  <div className="max-h-[560px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {groupedByDay.map((group) => {
                      const isDayCollapsed = Boolean(collapsedDays[group.date]);
                      return (
                        <div key={group.date}>
                          <button
                            type="button"
                            onClick={() =>
                              setCollapsedDays((prev) => ({
                                ...prev,
                                [group.date]: !prev[group.date],
                              }))
                            }
                            className="w-full px-5 py-2 bg-slate-50/90 dark:bg-slate-900/95 flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <ChevronDown
                                className={`w-3.5 h-3.5 transition-transform ${
                                  isDayCollapsed ? '-rotate-90' : ''
                                }`}
                              />
                              <span>{group.label}</span>
                              <span className="text-[10px] font-normal opacity-75">
                                ({group.items.length})
                              </span>
                            </span>
                            {group.dayNetExpense > 0 && (
                              <span className="font-mono tabular-nums">
                                −{displayMoney(group.dayNetExpense)}
                              </span>
                            )}
                          </button>

                          {!isDayCollapsed && (
                            <div className="divide-y divide-slate-100/70 dark:divide-slate-800/60">
                              {group.items.map(renderExpenseRow)}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}

              {/* VIEW 2: BY KIND (Different Kinds of Expenses Accordion + 1-Click Hide Kind) */}
              {trackerView === 'kinds' &&
                (groupedByKind.length === 0 ? (
                  <div className="p-12 text-center space-y-1">
                    <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
                      No expense kinds recorded in {monthLabel}
                    </div>
                    <p className="text-xs text-slate-400">
                      Log expenses above to group and inspect them by kind.
                    </p>
                  </div>
                ) : (
                  <div className="p-4 space-y-2.5 max-h-[560px] overflow-y-auto">
                    {groupedByKind.map((group) => {
                      const isOpen = Boolean(expandedKindKeys[group.meta.key]);
                      const groupInfo = GROUP_KIND_LABELS[group.meta.groupKind];

                      return (
                        <div
                          key={group.meta.key}
                          className="rounded-2xl glass-subcard overflow-hidden"
                        >
                          <div className="px-4 py-3 flex items-center justify-between gap-3">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedKindKeys((prev) => ({
                                  ...prev,
                                  [group.meta.key]: !prev[group.meta.key],
                                }))
                              }
                              className="flex-1 flex items-center gap-3 min-w-0 text-left cursor-pointer"
                            >
                              <div
                                className="w-10 h-10 rounded-2xl flex items-center justify-center text-lg shrink-0"
                                style={{ backgroundColor: `${group.meta.hexColor}20` }}
                              >
                                {group.meta.emoji}
                              </div>
                              <div className="flex-1 min-w-0 space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">
                                    {group.meta.label}
                                  </span>
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 text-slate-500 border border-slate-200/70 dark:border-slate-700">
                                    {groupInfo.label}
                                  </span>
                                  <span className="text-[11px] text-slate-400">
                                    ({group.items.length})
                                  </span>
                                </div>
                                <div className="h-1.5 w-full rounded-full bg-slate-200/70 dark:bg-slate-700/60 overflow-hidden">
                                  <div
                                    style={{
                                      width: `${Math.max(3, group.pct)}%`,
                                      backgroundColor: group.meta.hexColor,
                                    }}
                                    className="h-full rounded-full"
                                  />
                                </div>
                              </div>
                            </button>

                            <div className="flex items-center gap-2.5 shrink-0">
                              <div className="text-right">
                                <div className="text-xs sm:text-sm font-black font-mono tabular-nums text-slate-900 dark:text-white">
                                  {displayMoney(group.total)}
                                </div>
                                <div className="text-[10px] font-bold text-slate-400">
                                  {group.pct}% of month
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => toggleHideCategory(group.meta.key)}
                                title={`Hide all "${group.meta.label}" expenses`}
                                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                              >
                                <EyeOff className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedKindKeys((prev) => ({
                                    ...prev,
                                    [group.meta.key]: !prev[group.meta.key],
                                  }))
                                }
                                className="p-1 text-slate-400 cursor-pointer"
                              >
                                <ChevronDown
                                  className={`w-4 h-4 transition-transform ${
                                    isOpen ? 'rotate-180' : ''
                                  }`}
                                />
                              </button>
                            </div>
                          </div>

                          {isOpen && (
                            <div className="bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                              {group.items.map(renderExpenseRow)}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}

              {/* VIEW 3: MONTHLY SPEND CALENDAR (Spendee / Money Manager style) */}
              {trackerView === 'calendar' && (
                <div className="p-4 space-y-4">
                  <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((w) => (
                      <div key={w}>{w}</div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1.5">
                    {calendarCells.map((cell) => {
                      if (cell.empty) {
                        return <div key={cell.key} className="h-14" />;
                      }
                      const isSelected = calendarDayFilter === cell.dateStr;
                      const isToday = cell.dateStr === todayStr;
                      const hasSpend = cell.spent > 0;

                      return (
                        <button
                          key={cell.key}
                          type="button"
                          onClick={() =>
                            setCalendarDayFilter(isSelected ? null : cell.dateStr)
                          }
                          className={`h-14 p-1.5 rounded-2xl border flex flex-col justify-between items-start text-left transition-all cursor-pointer ${
                            isSelected
                              ? 'glass-btn-primary'
                              : hasSpend
                              ? 'bg-rose-500/10 border-rose-400/30 hover:border-rose-400/60'
                              : 'glass-subcard hover:bg-white/70 dark:hover:bg-white/10'
                          }`}
                        >
                          <span
                            className={`text-[11px] font-bold ${
                              isSelected
                                ? ''
                                : isToday
                                ? 'text-purple-600 dark:text-purple-400 underline'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {cell.day}
                          </span>
                          {hasSpend ? (
                            <span
                              className={`text-[10px] font-mono font-extrabold truncate w-full ${
                                isSelected
                                  ? ''
                                  : 'text-rose-600 dark:text-rose-400'
                              }`}
                            >
                              {hideAllMoney
                                ? '•••'
                                : convertFromEtb(
                                    cell.spent,
                                    settings.currency,
                                    settings
                                  ).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                            </span>
                          ) : cell.added > 0 ? (
                            <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400 truncate w-full">
                              +{hideAllMoney ? '••' : 'in'}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>

                  {calendarDayFilter && (
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                      <div className="px-4 py-2 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between text-xs font-bold">
                        <span>{formatDayGroupLabel(calendarDayFilter, todayStr)}</span>
                        <button
                          type="button"
                          onClick={() => setCalendarDayFilter(null)}
                          className="text-purple-600 dark:text-purple-400 hover:underline cursor-pointer"
                        >
                          Show whole month ×
                        </button>
                      </div>
                      {filteredItems.length === 0 ? (
                        <div className="p-5 text-center text-xs text-slate-400">
                          No entries on this day.
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800">
                          {filteredItems.map(renderExpenseRow)}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
      </section>

        {/* RIGHT (4 cols): Scheduled Monthly Bills & Reminders */}
        <section className="lg:col-span-4 glass-panel rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Monthly Bills
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {paidBillsCount} of {bills.length} paid in {monthLabel.split(' ')[0]}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowBillCalendar((v) => !v)}
                title={showBillCalendar ? 'Hide bill calendar' : 'Show bill calendar'}
                aria-label={showBillCalendar ? 'Hide bill calendar' : 'Show bill calendar'}
                className={`p-1.5 rounded-xl border cursor-pointer transition-colors ${
                  showBillCalendar
                    ? 'glass-btn-primary border-transparent'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-300'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5" />
              </button>

              {onToggleReminders && (
                <button
                  type="button"
                  onClick={onToggleReminders}
                  title="Toggle desktop & sound bill reminders"
                  className={`p-1.5 rounded-xl border cursor-pointer ${
                    remindersEnabled
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60 text-amber-700 dark:text-amber-300'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400'
                  }`}
                >
                  {remindersEnabled ? (
                    <Bell className="w-3.5 h-3.5" />
                  ) : (
                    <BellOff className="w-3.5 h-3.5" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsAddingBill((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Bill</span>
              </button>
            </div>
          </div>

          {bills.length > 0 && (
            <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${billsProgressPct}%` }}
              />
            </div>
          )}

          {/* Mini Monthly Bills Calendar (shows due days & end-of-month quickly) */}
          {showBillCalendar && (() => {
            const [y, m] = selectedMonth.split('-').map(Number);
            const firstWeekday = new Date(y, m - 1, 1).getDay();
            const isCurrentMonth = selectedMonth === currentYm;
            const billsByDay = new Map<number, FixedBill[]>();
            for (const b of bills) {
              const clamped = Math.min(Math.max(1, b.dueDay), daysInSelectedMonth);
              const list = billsByDay.get(clamped) || [];
              list.push(b);
              billsByDay.set(clamped, list);
            }
            const cells: (number | null)[] = [
              ...Array.from({ length: firstWeekday }, () => null),
              ...Array.from({ length: daysInSelectedMonth }, (_, i) => i + 1),
            ];
            return (
              <div className="p-3 rounded-2xl glass-subcard space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  <span>{monthLabel} Schedule</span>
                  <div className="flex items-center gap-1.5">
                    {selectedBillDay !== null && (
                      <button
                        type="button"
                        onClick={() => setSelectedBillDay(null)}
                        className="text-[10px] font-bold text-purple-600 dark:text-purple-400 hover:underline cursor-pointer"
                      >
                        Show all
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setNewBillDueDay('31');
                        setIsAddingBill(true);
                      }}
                      title="Schedule a bill for the last day of every month"
                      className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-900/5 dark:bg-white/10 hover:bg-slate-900/10 dark:hover:bg-white/15 cursor-pointer"
                    >
                      + End of month
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400">
                  {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, idx) => (
                    <div key={`${d}-${idx}`}>{d}</div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {cells.map((day, idx) => {
                    if (day === null) return <div key={`empty-${idx}`} className="h-7" />;
                    const dayBills = billsByDay.get(day) || [];
                    const hasBills = dayBills.length > 0;
                    const allPaid = hasBills && dayBills.every((b) => paidBillsMap.has(b.id));
                    const hasOverdue =
                      isCurrentMonth &&
                      day < todayDay &&
                      dayBills.some((b) => !paidBillsMap.has(b.id));
                    const isToday = isCurrentMonth && day === todayDay;
                    const isSelected = selectedBillDay === day;
                    const isLastDay = day === daysInSelectedMonth;

                    const dotColor = allPaid
                      ? 'bg-emerald-500'
                      : hasOverdue
                      ? 'bg-rose-500'
                      : 'bg-amber-500';

                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => {
                          if (hasBills) {
                            setSelectedBillDay(isSelected ? null : day);
                          } else {
                            setNewBillDueDay(isLastDay ? '31' : String(day));
                            setIsAddingBill(true);
                          }
                        }}
                        title={
                          hasBills
                            ? dayBills.map((b) => `${b.icon} ${b.title}`).join(', ')
                            : `Add bill on day ${day}${isLastDay ? ' (End of month)' : ''}`
                        }
                        className={`h-7 rounded-lg text-[11px] font-mono font-bold flex flex-col items-center justify-center relative transition-colors cursor-pointer ${
                          isSelected
                            ? 'glass-btn-primary'
                            : hasBills
                            ? allPaid
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : hasOverdue
                              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                              : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                            : isToday
                            ? 'ring-1 ring-purple-500 text-purple-600 dark:text-purple-400'
                            : isLastDay
                            ? 'bg-slate-900/5 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-900/10'
                            : 'text-slate-500 dark:text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10'
                        }`}
                      >
                        <span className="leading-none">{day}</span>
                        {hasBills && (
                          <span
                            className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                              isSelected ? 'bg-white' : dotColor
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      Paid
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      Due
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                      Overdue
                    </span>
                  </div>
                  <span>Click any day to add</span>
                </div>
              </div>
            );
          })()}

          {isAddingBill && (
            <form
              onSubmit={handleAddBillSubmit}
              className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5"
            >
              <div className="flex items-center gap-1 flex-wrap">
                {BILL_QUICK_PRESETS.map((preset) => (
                  <button
                    key={preset.title}
                    type="button"
                    onClick={() => {
                      setNewBillIcon(preset.icon);
                      setNewBillTitle(preset.title);
                    }}
                    className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-slate-400 cursor-pointer"
                  >
                    {preset.icon} {preset.title.split(' ')[0]}
                  </button>
                ))}
              </div>

              <input
                type="text"
                required
                value={newBillTitle}
                onChange={(e) => setNewBillTitle(e.target.value)}
                placeholder="Bill name (e.g. Water, Wi-Fi)"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  required
                  min="0"
                  step="any"
                  value={newBillAmount}
                  onChange={(e) => setNewBillAmount(e.target.value)}
                  placeholder={`Amount (${settings.currency})`}
                  className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
                />
                <div className="inline-flex items-center justify-between px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs gap-1">
                  <span className="text-slate-400">Day</span>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={newBillDueDay}
                    onChange={(e) => setNewBillDueDay(e.target.value)}
                    className="w-9 text-right font-mono font-bold bg-transparent focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setNewBillDueDay('31')}
                    title="Set to end of every month"
                    className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    End
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
                  <Bell className="w-3.5 h-3.5 text-amber-500" />
                  <select
                    value={newBillRemindDays}
                    onChange={(e) => setNewBillRemindDays(e.target.value)}
                    className="bg-transparent font-medium focus:outline-none cursor-pointer"
                  >
                    {REMINDER_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.value === 'off' ? 'No reminder' : opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 dark:bg-white text-white dark:text-slate-900 cursor-pointer"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddingBill(false)}
                    className="p-1.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="space-y-2.5">
            {bills.length === 0 && !isAddingBill && (
              <div className="p-4 rounded-2xl glass-subcard text-center text-xs text-slate-500 dark:text-slate-400">
                No monthly bills yet — click <strong>+ Bill</strong> or any day on the calendar above to add one.
              </div>
            )}
            {bills
              .filter((bill) => {
                if (selectedBillDay === null) return true;
                const clamped = Math.min(Math.max(1, bill.dueDay), daysInSelectedMonth);
                return clamped === selectedBillDay;
              })
              .map((bill) => {
              const paidTx = paidBillsMap.get(bill.id);
              const isPaid = Boolean(paidTx);
              const effectiveDueDay = Math.min(Math.max(1, bill.dueDay), daysInSelectedMonth);
              const isCurrentMonth = selectedMonth === currentYm;
              const daysUntil = effectiveDueDay - todayDay;
              const remindOn = bill.reminderEnabled !== false;
              const leadDays = bill.remindDaysBefore ?? 3;
              const remindValue = !remindOn ? 'off' : String(leadDays);

              const amountValue =
                billAmountDrafts[bill.id] !== undefined
                  ? billAmountDrafts[bill.id]
                  : String(convertFromEtb(bill.amount, settings.currency, settings));
              const chosenAccountId =
                billAccountDrafts[bill.id] || bill.defaultAccountId || accounts[0]?.id || '';

              let dueBadge: { text: string; style: string } | null = null;
              if (!isPaid && isCurrentMonth) {
                if (daysUntil < 0) {
                  dueBadge = {
                    text: `${Math.abs(daysUntil)}d overdue`,
                    style: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
                  };
                } else if (daysUntil === 0) {
                  dueBadge = {
                    text: 'Due today',
                    style: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
                  };
                } else if (daysUntil <= leadDays && remindOn) {
                  dueBadge = {
                    text: `In ${daysUntil}d`,
                    style: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
                  };
                }
              }

              return (
                <div
                  key={bill.id}
                  className={`p-3.5 rounded-2xl transition-colors space-y-2.5 ${
                    isPaid
                      ? 'bg-emerald-500/10 border border-emerald-400/35 backdrop-blur-md'
                      : 'glass-subcard'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-lg shrink-0">{bill.icon}</span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                            {bill.title}
                          </span>
                          {dueBadge && (
                            <span
                              className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${dueBadge.style}`}
                            >
                              {dueBadge.text}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {editingDueDayBillId === bill.id ? (
                            <input
                              type="number"
                              min={1}
                              max={31}
                              autoFocus
                              defaultValue={bill.dueDay}
                              onBlur={(e) => {
                                const d = Number(e.target.value);
                                if (Number.isFinite(d) && d >= 1 && d <= 31) {
                                  onUpdateFixedBill(bill.id, { dueDay: d });
                                }
                                setEditingDueDayBillId(null);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                              }}
                              className="w-11 px-1 py-0.5 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono text-[11px]"
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => setEditingDueDayBillId(bill.id)}
                              className="hover:underline cursor-pointer"
                            >
                              {bill.dueDay >= 31
                                ? `End of month (Day ${effectiveDueDay})`
                                : `Day ${bill.dueDay}`}
                            </button>
                          )}

                          <span>·</span>

                          <label
                            className={`inline-flex items-center gap-1 cursor-pointer ${
                              remindOn
                                ? 'text-amber-700 dark:text-amber-400 font-semibold'
                                : 'text-slate-400'
                            }`}
                          >
                            {remindOn ? (
                              <Bell className="w-3 h-3 shrink-0" />
                            ) : (
                              <BellOff className="w-3 h-3 shrink-0" />
                            )}
                            <select
                              value={remindValue}
                              onChange={(e) => {
                                const val = e.target.value;
                                if (val === 'off') {
                                  onUpdateFixedBill(bill.id, { reminderEnabled: false });
                                } else {
                                  onUpdateFixedBill(bill.id, {
                                    reminderEnabled: true,
                                    remindDaysBefore: Number(val),
                                  });
                                }
                              }}
                              className="bg-transparent focus:outline-none cursor-pointer text-[11px]"
                            >
                              {REMINDER_OPTIONS.map((opt) => (
                                <option
                                  key={opt.value}
                                  value={opt.value}
                                  className="text-slate-900 bg-white"
                                >
                                  {opt.value === 'off' ? 'Off' : opt.label}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                      </div>
                    </div>

                    {confirmDeleteBillId === bill.id ? (
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteFixedBill(bill.id);
                            setConfirmDeleteBillId(null);
                          }}
                          className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-600 text-white cursor-pointer"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteBillId(null)}
                          className="px-1 py-0.5 rounded text-[10px] text-slate-500 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteBillId(bill.id)}
                        className="p-1 text-slate-300 hover:text-rose-600 dark:text-slate-600 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {isPaid && paidTx ? (
                    <div className="flex items-center justify-between text-xs font-bold text-emerald-700 dark:text-emerald-300 pt-1">
                      <span className="inline-flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" />
                        <span>Paid for {monthLabel.split(' ')[0]}</span>
                      </span>
                      <span className="font-mono tabular-nums">{displayMoney(paidTx.amount)}</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 pt-0.5">
                      {hideAllMoney ? (
                        <div className="flex-1 px-2.5 py-1.5 rounded-xl bg-white/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-500">
                          {maskStr}
                        </div>
                      ) : (
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={amountValue}
                          onChange={(e) =>
                            setBillAmountDrafts((prev) => ({ ...prev, [bill.id]: e.target.value }))
                          }
                          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold"
                        />
                      )}

                      {showBankAccounts && accounts.length > 1 && (
                        <select
                          value={chosenAccountId}
                          onChange={(e) => {
                            const nextAcc = e.target.value;
                            setBillAccountDrafts((prev) => ({ ...prev, [bill.id]: nextAcc }));
                            onUpdateFixedBill(bill.id, { defaultAccountId: nextAcc });
                          }}
                          className="max-w-[110px] px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] truncate cursor-pointer"
                        >
                          {accounts.map((acc) => (
                            <option key={acc.id} value={acc.id}>
                              {acc.icon} {acc.name}
                            </option>
                          ))}
                        </select>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          const num = Number(amountValue);
                          if (!Number.isFinite(num) || num <= 0) return;
                          onPayFixedBill({
                            billId: bill.id,
                            monthKey: selectedMonth,
                            amount: convertToEtb(num, settings.currency, settings),
                            accountId: chosenAccountId || undefined,
                          });
                        }}
                        className="px-3.5 py-1.5 rounded-xl text-xs font-bold glass-btn-primary cursor-pointer shrink-0"
                      >
                        Pay
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
      </section>
      </div>
    </div>
  );
};
