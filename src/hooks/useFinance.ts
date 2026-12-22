import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  DEFAULT_BANK_ACCOUNTS,
  DEFAULT_FIXED_BILLS,
  DEFAULT_USD_TO_ETB,
  DEFAULT_EUR_TO_ETB,
  type FinanceTransaction,
  type FinanceSettings,
  type TransactionType,
  type FinanceCategory,
  type CurrencyCode,
  type BankAccount,
  type FixedBill,
  type DueBillAlert,
  type AccountColor,
} from '../types/finance';
import { dbService } from '../services/database';
import { getLocalDateString } from '../utils/helpers';
import { soundService } from '../services/sound';

const TX_LOCAL_KEY = 'lomi_finances_v1';
const ACCOUNTS_LOCAL_KEY = 'lomi_finance_accounts_v1';
const ACCOUNTS_SEEDED_KEY = 'lomi_finance_accounts_seeded_v1';
const BILLS_LOCAL_KEY = 'lomi_finance_bills_v1';
const BILLS_SEEDED_KEY = 'lomi_finance_bills_seeded_v1';
const SETTINGS_KEY = 'lomi_finance_settings_v1';
const FINANCE_RESET_AT_KEY = 'lomi_finance_reset_at_v1';

const DEFAULT_SETTINGS: FinanceSettings = {
  currency: 'ETB',
  monthlyBudget: 25000,
  monthlySavingsGoal: 10000,
  usdToEtb: DEFAULT_USD_TO_ETB,
  eurToEtb: DEFAULT_EUR_TO_ETB,
  rateMode: 'auto',
  hideMoney: false,
  hideBalanceOnly: true,
  showBankAccounts: false,
  hideExpenseList: false,
  showPrivateExpenses: false,
  hiddenCategories: [],
  customCategories: [],
};

function readJsonArray<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore quota */
  }
}

function seedDefaultAccounts(): BankAccount[] {
  const now = Date.now();
  return DEFAULT_BANK_ACCOUNTS.map((a, idx) => ({
    ...a,
    createdAt: now + idx,
    updatedAt: now + idx,
  }));
}

function seedDefaultBills(): FixedBill[] {
  const now = Date.now();
  return DEFAULT_FIXED_BILLS.map((b, idx) => ({
    ...b,
    createdAt: now + idx,
    updatedAt: now + idx,
  }));
}

function readSettings(): FinanceSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      currency: (['ETB', 'USD', 'EUR'] as CurrencyCode[]).includes(parsed.currency)
        ? parsed.currency
        : 'ETB',
      monthlyBudget:
        Number.isFinite(Number(parsed.monthlyBudget)) && Number(parsed.monthlyBudget) > 0
          ? Number(parsed.monthlyBudget)
          : 25000,
      monthlySavingsGoal:
        Number.isFinite(Number(parsed.monthlySavingsGoal)) && Number(parsed.monthlySavingsGoal) >= 0
          ? Number(parsed.monthlySavingsGoal)
          : 10000,
      usdToEtb:
        Number.isFinite(Number(parsed.usdToEtb)) && Number(parsed.usdToEtb) > 0
          ? Math.round(Number(parsed.usdToEtb) * 100) / 100
          : DEFAULT_USD_TO_ETB,
      eurToEtb:
        Number.isFinite(Number(parsed.eurToEtb)) && Number(parsed.eurToEtb) > 0
          ? Math.round(Number(parsed.eurToEtb) * 100) / 100
          : DEFAULT_EUR_TO_ETB,
      rateMode: parsed.rateMode === 'custom' ? 'custom' : 'auto',
      rateUpdatedAt: typeof parsed.rateUpdatedAt === 'string' ? parsed.rateUpdatedAt : undefined,
      hideMoney: Boolean(parsed.hideMoney),
      hideBalanceOnly:
        parsed.hideBalanceOnly !== undefined ? Boolean(parsed.hideBalanceOnly) : true,
      showBankAccounts:
        parsed.showBankAccounts !== undefined ? Boolean(parsed.showBankAccounts) : false,
      hideExpenseList: Boolean(parsed.hideExpenseList),
      showPrivateExpenses: Boolean(parsed.showPrivateExpenses),
      hiddenCategories: Array.isArray(parsed.hiddenCategories) ? parsed.hiddenCategories : [],
      customCategories: Array.isArray(parsed.customCategories) ? parsed.customCategories : [],
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function useFinance() {
  const [transactions, setTransactions] = useState<FinanceTransaction[]>(() =>
    readJsonArray<FinanceTransaction>(TX_LOCAL_KEY)
  );
  const [accounts, setAccounts] = useState<BankAccount[]>(() => {
    const local = readJsonArray<BankAccount>(ACCOUNTS_LOCAL_KEY);
    if (local.length > 0) return local;
    try {
      if (localStorage.getItem(ACCOUNTS_SEEDED_KEY) === 'true') return [];
    } catch {
      /* ignore */
    }
    return seedDefaultAccounts();
  });
  const [bills, setBills] = useState<FixedBill[]>(() => {
    const local = readJsonArray<FixedBill>(BILLS_LOCAL_KEY);
    if (local.length > 0) return local;
    try {
      if (localStorage.getItem(BILLS_SEEDED_KEY) === 'true') return [];
    } catch {
      /* ignore */
    }
    return seedDefaultBills();
  });
  const [settings, setSettings] = useState<FinanceSettings>(readSettings);
  const [isRefreshingRates, setIsRefreshingRates] = useState(false);

  const txRef = useRef(transactions);
  txRef.current = transactions;
  const accountsRef = useRef(accounts);
  accountsRef.current = accounts;
  const billsRef = useRef(bills);
  billsRef.current = bills;

  const commitTx = useCallback((next: FinanceTransaction[]) => {
    const sorted = [...next].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
    txRef.current = sorted;
    setTransactions(sorted);
    writeJson(TX_LOCAL_KEY, sorted);
  }, []);

  const commitAccounts = useCallback((next: BankAccount[]) => {
    accountsRef.current = next;
    setAccounts(next);
    writeJson(ACCOUNTS_LOCAL_KEY, next);
    try {
      localStorage.setItem(ACCOUNTS_SEEDED_KEY, 'true');
    } catch {
      /* ignore */
    }
  }, []);

  const commitBills = useCallback((next: FixedBill[]) => {
    const sorted = [...next].sort((a, b) => a.dueDay - b.dueDay || a.createdAt - b.createdAt);
    billsRef.current = sorted;
    setBills(sorted);
    writeJson(BILLS_LOCAL_KEY, sorted);
    try {
      localStorage.setItem(BILLS_SEEDED_KEY, 'true');
    } catch {
      /* ignore */
    }
  }, []);

  // Hydrate Transactions, Bank Accounts, and Fixed Bills from SQLite
  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const statusInfo = dbService.getLastStatus() || (await dbService.storageStatus().catch(() => null));
        const serverResetAt = statusInfo?.financeResetAt || null;
        let wasResetOnServer = false;
        try {
          const seenResetAt = localStorage.getItem(FINANCE_RESET_AT_KEY);
          if (serverResetAt && seenResetAt !== serverResetAt) {
            wasResetOnServer = true;
            writeJson(TX_LOCAL_KEY, []);
            writeJson(ACCOUNTS_LOCAL_KEY, []);
            writeJson(BILLS_LOCAL_KEY, []);
            localStorage.setItem(ACCOUNTS_SEEDED_KEY, 'true');
            localStorage.setItem(BILLS_SEEDED_KEY, 'true');
            localStorage.setItem(FINANCE_RESET_AT_KEY, serverResetAt);
          }
        } catch {
          /* ignore */
        }

        const [storedTx, storedAcc, storedBills] = await Promise.all([
          dbService.getAllTransactions(),
          dbService.getAllFinanceAccounts(),
          dbService.getAllFinanceBills(),
        ]);

        if (wasResetOnServer && mounted) {
          commitTx(storedTx ?? []);
          commitAccounts(storedAcc ?? []);
          commitBills(storedBills ?? []);
          setSettings((prev) => {
            const next: FinanceSettings = {
              ...prev,
              showBankAccounts: true,
              hideExpenseList: false,
              hideMoney: false,
              hideBalanceOnly: false,
              hiddenCategories: [],
            };
            writeJson(SETTINGS_KEY, next);
            return next;
          });
          return;
        }

        // 1. Transactions
        if (storedTx !== null) {
          const alreadyReset = Boolean(serverResetAt);
          const localTx = readJsonArray<FinanceTransaction>(TX_LOCAL_KEY);
          if (!alreadyReset && storedTx.length === 0 && localTx.length > 0) {
            await dbService.saveTransactionsBulk(localTx);
            if (mounted) commitTx(localTx);
          } else if (mounted) {
            commitTx(storedTx);
          }
        }

        // 2. Bank Accounts
        if (storedAcc !== null) {
          if (storedAcc.length > 0) {
            if (mounted) commitAccounts(storedAcc);
          } else {
            const alreadySeeded = Boolean(serverResetAt) || localStorage.getItem(ACCOUNTS_SEEDED_KEY) === 'true';
            const localAcc = alreadySeeded ? [] : readJsonArray<BankAccount>(ACCOUNTS_LOCAL_KEY);
            const initial = localAcc.length > 0 ? localAcc : alreadySeeded ? [] : seedDefaultAccounts();
            if (initial.length > 0) await dbService.saveFinanceAccountsBulk(initial);
            if (mounted) commitAccounts(initial);
          }
        }

        // 3. Fixed Monthly Bills (Water, Electricity, Wi-Fi, etc.)
        if (storedBills !== null) {
          if (storedBills.length > 0) {
            if (mounted) commitBills(storedBills);
          } else {
            const alreadySeeded = Boolean(serverResetAt) || localStorage.getItem(BILLS_SEEDED_KEY) === 'true';
            const localBills = alreadySeeded ? [] : readJsonArray<FixedBill>(BILLS_LOCAL_KEY);
            const initial = localBills.length > 0 ? localBills : alreadySeeded ? [] : seedDefaultBills();
            if (initial.length > 0) await dbService.saveFinanceBillsBulk(initial);
            if (mounted) commitBills(initial);
          }
        }
      } catch {
        /* fallback to local cache */
      }
    })();
    return () => {
      mounted = false;
    };
  }, [commitTx, commitAccounts, commitBills]);

  const updateSettings = useCallback((patch: Partial<FinanceSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      writeJson(SETTINGS_KEY, next);
      return next;
    });
  }, []);

  // Fetch live USD & EUR -> ETB market price
  const refreshExchangeRates = useCallback(
    async (forceManual = false): Promise<{ usdToEtb: number; eurToEtb: number } | null> => {
      setIsRefreshingRates(true);
      try {
        let usdToEtb: number | null = null;
        let eurToEtb: number | null = null;
        let updatedAt = new Date().toISOString();

        // 1. Try local Lomi server endpoint (/api/fx/rates)
        try {
          const res = await fetch(
            forceManual ? '/api/fx/rates?refresh=1' : '/api/fx/rates',
            { cache: 'no-store' }
          );
          if (res.ok) {
            const data = await res.json();
            if (Number(data?.usdToEtb) > 1 && Number(data?.eurToEtb) > 1) {
              usdToEtb = Math.round(Number(data.usdToEtb) * 100) / 100;
              eurToEtb = Math.round(Number(data.eurToEtb) * 100) / 100;
              if (data.updatedAt) updatedAt = String(data.updatedAt);
            }
          }
        } catch {
          /* fallback to direct public endpoint */
        }

        // 2. Fallback direct client fetch if server endpoint isn't reloaded yet
        if (!usdToEtb || !eurToEtb) {
          const direct = await fetch('https://open.er-api.com/v6/latest/USD', { cache: 'no-store' });
          if (direct.ok) {
            const d = await direct.json();
            const etb = Number(d?.rates?.ETB);
            const eur = Number(d?.rates?.EUR);
            if (Number.isFinite(etb) && etb > 1 && Number.isFinite(eur) && eur > 0) {
              usdToEtb = Math.round(etb * 100) / 100;
              eurToEtb = Math.round((etb / eur) * 100) / 100;
            }
          }
        }

        if (usdToEtb && eurToEtb) {
          setSettings((prev) => {
            if (!forceManual && prev.rateMode === 'custom') return prev;
            const next: FinanceSettings = {
              ...prev,
              usdToEtb,
              eurToEtb,
              rateMode: 'auto',
              rateUpdatedAt: updatedAt,
            };
            writeJson(SETTINGS_KEY, next);
            return next;
          });
          return { usdToEtb, eurToEtb };
        }
      } catch {
        /* offline */
      } finally {
        setIsRefreshingRates(false);
      }
      return null;
    },
    []
  );

  // Auto-sync current exchange rate in background when rateMode is 'auto'
  useEffect(() => {
    if (settings.rateMode !== 'custom') {
      void refreshExchangeRates(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Bank Account Actions ---
  const addAccount = useCallback(
    (input: {
      name: string;
      accountType: BankAccount['accountType'];
      icon: string;
      color: AccountColor;
      initialBalance: number;
      accountNumber?: string;
    }) => {
      const trimmed = input.name.trim();
      if (!trimmed) return null;
      const now = Date.now();
      const acc: BankAccount = {
        id: crypto.randomUUID(),
        name: trimmed,
        accountType: input.accountType,
        icon: input.icon || '🏦',
        color: input.color || 'purple',
        initialBalance: Number.isFinite(Number(input.initialBalance))
          ? Math.round(Number(input.initialBalance) * 100) / 100
          : 0,
        accountNumber: input.accountNumber?.trim() || undefined,
        createdAt: now,
        updatedAt: now,
      };
      commitAccounts([...accountsRef.current, acc]);
      void dbService.saveFinanceAccount(acc).catch(() => {});
      soundService.playPop();
      return acc;
    },
    [commitAccounts]
  );

  const updateAccount = useCallback(
    (id: string, patch: Partial<Omit<BankAccount, 'id' | 'createdAt'>>) => {
      const target = accountsRef.current.find((a) => a.id === id);
      if (!target) return;
      const updated: BankAccount = {
        ...target,
        ...patch,
        name: patch.name !== undefined ? patch.name.trim() || target.name : target.name,
        initialBalance:
          patch.initialBalance !== undefined && Number.isFinite(Number(patch.initialBalance))
            ? Math.round(Number(patch.initialBalance) * 100) / 100
            : target.initialBalance,
        updatedAt: Date.now(),
      };
      commitAccounts(accountsRef.current.map((a) => (a.id === id ? updated : a)));
      void dbService.saveFinanceAccount(updated).catch(() => {});
    },
    [commitAccounts]
  );

  const deleteAccount = useCallback(
    (id: string) => {
      const target = accountsRef.current.find((a) => a.id === id) || null;
      commitAccounts(accountsRef.current.filter((a) => a.id !== id));
      void dbService.deleteFinanceAccount(id).catch(() => {});
      return target
        ? () => {
            commitAccounts([...accountsRef.current, target]);
            void dbService.saveFinanceAccount(target).catch(() => {});
          }
        : undefined;
    },
    [commitAccounts]
  );

  // --- Fixed Monthly Bills Actions ---
  const addFixedBill = useCallback(
    (input: {
      title: string;
      icon: string;
      amount: number;
      dueDay: number;
      defaultAccountId?: string;
      reminderEnabled?: boolean;
      remindDaysBefore?: number;
    }) => {
      const trimmed = input.title.trim();
      const numeric = Number(input.amount);
      if (!trimmed || !Number.isFinite(numeric) || numeric < 0) return null;
      const now = Date.now();
      const bill: FixedBill = {
        id: crypto.randomUUID(),
        title: trimmed,
        icon: input.icon || '⚡',
        amount: Math.round(numeric * 100) / 100,
        dueDay: Math.min(31, Math.max(1, Math.round(Number(input.dueDay) || 1))),
        defaultAccountId: input.defaultAccountId || undefined,
        reminderEnabled: input.reminderEnabled ?? true,
        remindDaysBefore:
          input.remindDaysBefore !== undefined
            ? Math.max(0, Math.min(14, Math.round(Number(input.remindDaysBefore) || 0)))
            : 3,
        category: 'bills',
        active: true,
        createdAt: now,
        updatedAt: now,
      };
      commitBills([...billsRef.current, bill]);
      void dbService.saveFinanceBill(bill).catch(() => {});
      soundService.playPop();
      return bill;
    },
    [commitBills]
  );

  const updateFixedBill = useCallback(
    (id: string, patch: Partial<Omit<FixedBill, 'id' | 'createdAt'>>) => {
      const target = billsRef.current.find((b) => b.id === id);
      if (!target) return;
      const updated: FixedBill = {
        ...target,
        ...patch,
        title: patch.title !== undefined ? patch.title.trim() || target.title : target.title,
        amount:
          patch.amount !== undefined && Number.isFinite(Number(patch.amount))
            ? Math.max(0, Math.round(Number(patch.amount) * 100) / 100)
            : target.amount,
        dueDay:
          patch.dueDay !== undefined
            ? Math.min(31, Math.max(1, Math.round(Number(patch.dueDay) || 1)))
            : target.dueDay,
        updatedAt: Date.now(),
      };
      commitBills(billsRef.current.map((b) => (b.id === id ? updated : b)));
      void dbService.saveFinanceBill(updated).catch(() => {});
    },
    [commitBills]
  );

  const deleteFixedBill = useCallback(
    (id: string) => {
      const target = billsRef.current.find((b) => b.id === id) || null;
      commitBills(billsRef.current.filter((b) => b.id !== id));
      void dbService.deleteFinanceBill(id).catch(() => {});
      return target
        ? () => {
            commitBills([...billsRef.current, target]);
            void dbService.saveFinanceBill(target).catch(() => {});
          }
        : undefined;
    },
    [commitBills]
  );

  // --- Transaction Actions ---
  const addTransaction = useCallback(
    (input: {
      title: string;
      amount: number;
      type: TransactionType;
      category: FinanceCategory;
      customCategoryId?: string;
      isPrivate?: boolean;
      date?: string;
      accountId?: string;
      toAccountId?: string;
      linkedBillId?: string;
      billMonth?: string;
      projectOrNote?: string;
      isRecurringMonthly?: boolean;
    }) => {
      const trimmed = input.title.trim();
      const numeric = Number(input.amount);
      if (!trimmed || !Number.isFinite(numeric) || numeric <= 0) return null;
      const now = Date.now();
      const tx: FinanceTransaction = {
        id: crypto.randomUUID(),
        title: trimmed,
        amount: Math.round(numeric * 100) / 100,
        type: input.type,
        category: input.type === 'transfer' ? 'transfer' : input.category,
        customCategoryId: input.customCategoryId || undefined,
        isPrivate: Boolean(input.isPrivate),
        date: input.date || getLocalDateString(),
        accountId: input.accountId || undefined,
        toAccountId: input.type === 'transfer' ? input.toAccountId || undefined : undefined,
        linkedBillId: input.linkedBillId || undefined,
        billMonth: input.billMonth || undefined,
        projectOrNote: input.projectOrNote?.trim() || undefined,
        isRecurringMonthly: Boolean(input.isRecurringMonthly),
        createdAt: now,
        updatedAt: now,
      };
      commitTx([tx, ...txRef.current]);
      void dbService.saveTransaction(tx).catch(() => {});
      soundService.playPop();
      return tx;
    },
    [commitTx]
  );

  const payFixedBill = useCallback(
    (params: {
      billId: string;
      monthKey: string; // YYYY-MM
      amount?: number;
      accountId?: string;
      date?: string;
    }) => {
      const bill = billsRef.current.find((b) => b.id === params.billId);
      if (!bill) return null;
      const payAmount = params.amount !== undefined ? params.amount : bill.amount;
      if (!Number.isFinite(payAmount) || payAmount <= 0) return null;
      const chosenAccount = params.accountId ?? bill.defaultAccountId ?? accountsRef.current[0]?.id;
      const today = getLocalDateString();
      const [mkYear, mkMonth] = params.monthKey.split('-').map(Number);
      const maxDayInMonth =
        Number.isFinite(mkYear) && Number.isFinite(mkMonth) && mkMonth >= 1 && mkMonth <= 12
          ? new Date(mkYear, mkMonth, 0).getDate()
          : 31;
      const clampedDueDay = Math.min(Math.max(1, bill.dueDay), maxDayInMonth);
      const txDate =
        params.date ||
        (today.startsWith(params.monthKey)
          ? today
          : `${params.monthKey}-${String(clampedDueDay).padStart(2, '0')}`);

      // Also update bill's default amount & preferred account if user adjusted them
      if (payAmount !== bill.amount || (chosenAccount && chosenAccount !== bill.defaultAccountId)) {
        updateFixedBill(bill.id, { amount: payAmount, defaultAccountId: chosenAccount });
      }

      return addTransaction({
        title: bill.title,
        amount: payAmount,
        type: 'expense',
        category: 'bills',
        date: txDate,
        accountId: chosenAccount,
        linkedBillId: bill.id,
        billMonth: params.monthKey,
        projectOrNote: `Fixed monthly bill (${params.monthKey})`,
        isRecurringMonthly: true,
      });
    },
    [addTransaction, updateFixedBill]
  );

  const updateTransaction = useCallback(
    (id: string, patch: Partial<Omit<FinanceTransaction, 'id' | 'createdAt'>>) => {
      const target = txRef.current.find((t) => t.id === id);
      if (!target) return;
      const updated: FinanceTransaction = {
        ...target,
        ...patch,
        updatedAt: Date.now(),
      };
      commitTx(txRef.current.map((t) => (t.id === id ? updated : t)));
      void dbService.saveTransaction(updated).catch(() => {});
    },
    [commitTx]
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      const target = txRef.current.find((t) => t.id === id) || null;
      commitTx(txRef.current.filter((t) => t.id !== id));
      void dbService.deleteTransaction(id).catch(() => {});
      return target
        ? () => {
            commitTx([target, ...txRef.current]);
            void dbService.saveTransaction(target).catch(() => {});
          }
        : undefined;
    },
    [commitTx]
  );

  // --- Computed Live Bank Account Balances ---
  const { accountBalances, totalAccountsBalance } = useMemo(() => {
    const balances: Record<string, number> = {};
    for (const acc of accounts) {
      balances[acc.id] = acc.initialBalance || 0;
    }
    for (const tx of transactions) {
      if (tx.type === 'income' && tx.accountId && balances[tx.accountId] !== undefined) {
        balances[tx.accountId] += tx.amount;
      } else if (tx.type === 'expense' && tx.accountId && balances[tx.accountId] !== undefined) {
        balances[tx.accountId] -= tx.amount;
      } else if (tx.type === 'transfer') {
        if (tx.accountId && balances[tx.accountId] !== undefined) {
          balances[tx.accountId] -= tx.amount;
        }
        if (tx.toAccountId && balances[tx.toAccountId] !== undefined) {
          balances[tx.toAccountId] += tx.amount;
        }
      }
    }
    for (const id of Object.keys(balances)) {
      balances[id] = Math.round(balances[id] * 100) / 100;
    }
    const total = Object.values(balances).reduce((sum, v) => sum + v, 0);
    return { accountBalances: balances, totalAccountsBalance: Math.round(total * 100) / 100 };
  }, [accounts, transactions]);

  // --- Computed Due / Upcoming Bill Reminders for Current Month ---
  const dueBills = useMemo<DueBillAlert[]>(() => {
    const now = new Date();
    const todayStr = getLocalDateString(now);
    const currentYm = todayStr.slice(0, 7);
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const todayDay = now.getDate();
    const daysInMonth = new Date(year, month, 0).getDate();

    const paidIds = new Set<string>();
    for (const tx of transactions) {
      if (tx.type !== 'expense' || !tx.linkedBillId) continue;
      const matchesMonth =
        tx.billMonth === currentYm || (!tx.billMonth && tx.date.startsWith(currentYm));
      if (matchesMonth) paidIds.add(tx.linkedBillId);
    }

    const alerts: DueBillAlert[] = [];
    for (const bill of bills) {
      if (!bill.active || paidIds.has(bill.id)) continue;
      if (bill.reminderEnabled === false) continue;
      const effectiveDueDay = Math.min(Math.max(1, bill.dueDay), daysInMonth);
      const daysUntilDue = effectiveDueDay - todayDay;
      const leadDays = bill.remindDaysBefore ?? 3;
      if (daysUntilDue <= leadDays) {
        alerts.push({ bill, daysUntilDue, effectiveDueDay });
      }
    }

    return alerts.sort((a, b) => a.daysUntilDue - b.daysUntilDue);
  }, [bills, transactions]);

  const reloadTransactions = useCallback(async (): Promise<number> => {
    try {
      const storedTx = await dbService.getAllTransactions();
      if (storedTx !== null) {
        const existingIds = new Set(txRef.current.map((t) => t.id));
        const newItems = storedTx.filter((t) => !existingIds.has(t.id));
        if (newItems.length > 0 || storedTx.length !== txRef.current.length) {
          commitTx(storedTx);
        }
        return newItems.length;
      }
    } catch {
      /* ignore */
    }
    return 0;
  }, [commitTx]);

  const resetAllFinanceData = useCallback(async () => {
    try {
      const res = await fetch('/api/finance/reset', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      const resetAt = data?.financeResetAt || new Date().toISOString();
      try {
        localStorage.setItem(FINANCE_RESET_AT_KEY, resetAt);
        localStorage.setItem(ACCOUNTS_SEEDED_KEY, 'true');
        localStorage.setItem(BILLS_SEEDED_KEY, 'true');
      } catch {
        /* ignore */
      }
    } catch {
      /* ignore */
    }
    commitTx([]);
    commitAccounts([]);
    commitBills([]);
    setSettings((prev) => {
      const next: FinanceSettings = {
        ...prev,
        showBankAccounts: true,
        hideExpenseList: false,
        hideMoney: false,
        hideBalanceOnly: false,
        hiddenCategories: [],
      };
      writeJson(SETTINGS_KEY, next);
      return next;
    });
  }, [commitTx, commitAccounts, commitBills]);

  return {
    transactions,
    accounts,
    accountBalances,
    totalAccountsBalance,
    bills,
    dueBills,
    settings,
    isRefreshingRates,
    refreshExchangeRates,
    reloadTransactions,
    resetAllFinanceData,
    updateSettings,
    addAccount,
    updateAccount,
    deleteAccount,
    addFixedBill,
    updateFixedBill,
    deleteFixedBill,
    payFixedBill,
    addTransaction,
    updateTransaction,
    deleteTransaction,
  };
}
