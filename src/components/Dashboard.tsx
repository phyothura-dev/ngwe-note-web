import { useState, useMemo } from 'react';
import { useCachedState } from '../hooks/useCachedState';
import { useCurrency } from '../contexts/CurrencyContext';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Folder,
  ArrowRight,
  Activity,
  Calendar,
  WalletCards,
  Plus,
  ArrowRightLeft,
  HandCoins,
  ArrowDownLeft,
  ArrowUpRight,
  Eye,
  EyeOff,
  Repeat,
  CheckCheck
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { Income, Expense, UserProfile, Transaction, Wallet, Transfer, Loan, Budget, RecurringTransaction, SavingsGoal, getWalletLabel } from '../types';
import { getWalletIcon } from './WalletManager';
import { calculateWalletBalances, getLocalDateString } from '../utils/finance';
import TransferModal from './TransferModal';
import DashboardPlanningWidgets from './DashboardPlanningWidgets';
import type { ResolvedTheme } from '../hooks/useTheme';
import { useLanguage } from '../contexts/LanguageContext';

type TimeFrame = 'this_month' | 'last_month' | 'this_year' | 'all' | 'custom';

interface DashboardProps {
  incomes: Income[];
  expenses: Expense[];
  wallets?: Wallet[];
  transfers?: Transfer[];
  loans?: Loan[];
  budgets?: Budget[];
  recurring?: RecurringTransaction[];
  savingsGoals?: SavingsGoal[];
  profile: UserProfile | null;
  resolvedTheme?: ResolvedTheme;
  onChangeTab: (tab: string) => void;
  onAddIncome?: (data: Omit<Income, 'id' | 'createdAt'>) => Promise<void>;
  onAddExpense?: (data: Omit<Expense, 'id' | 'createdAt'>) => Promise<void>;
  onAddTransfer?: (data: Omit<Transfer, 'id' | 'createdAt'>) => Promise<void>;
  onRecordRecurringNow?: (item: RecurringTransaction) => Promise<void>;
  onRecordAllDueRecurring?: (items: RecurringTransaction[]) => Promise<void>;
  onOpenQuickAdd?: (initialType: 'income' | 'expense') => void;
  onShowToast?: (message: string, type: 'success' | 'error' | 'info') => void;
}

export default function Dashboard({
  incomes,
  expenses,
  wallets = [],
  transfers = [],
  loans = [],
  budgets = [],
  recurring = [],
  savingsGoals = [],
  profile: _profile,
  resolvedTheme = 'light',
  onChangeTab,
  onAddIncome: _onAddIncome,
  onAddExpense: _onAddExpense,
  onAddTransfer,
  onRecordRecurringNow,
  onRecordAllDueRecurring,
  onOpenQuickAdd,
  onShowToast
}: DashboardProps) {
  const { language, t } = useLanguage();
  const { currencySymbol, baseCurrencySymbol, convertFromBase } = useCurrency();
  const isDark = resolvedTheme === 'dark';

  // privacy balance mask state (cached)
  const [hideBalances, setHideBalances] = useCachedState<boolean>('dashboard:hideBalances', false);
  const maskValue = (val: string) => (hideBalances ? '••••••' : val);

  // time frame filter state (cached)
  const [timeFrame, setTimeFrame] = useCachedState<TimeFrame>('dashboard:timeFrame', 'this_month');
  const [customStart, setCustomStart] = useCachedState('dashboard:customStart', '');
  const [customEnd, setCustomEnd] = useCachedState('dashboard:customEnd', '');

  // quick transfer modal state
  const [isOpenTransferModal, setIsOpenTransferModal] = useState(false);
  const [selectedFromWalletId, setSelectedFromWalletId] = useState<string | undefined>(undefined);
  const [isRecordingAllDue, setIsRecordingAllDue] = useState(false);

  const dueRecurringItems = useMemo(() => {
    const today = getLocalDateString();
    return recurring.filter((item) => item.isActive && item.nextDueDate && item.nextDueDate <= today);
  }, [recurring]);

  const handleRecordAllDue = async () => {
    if (!onRecordAllDueRecurring || dueRecurringItems.length === 0) return;
    setIsRecordingAllDue(true);
    try {
      const count = dueRecurringItems.length;
      await onRecordAllDueRecurring(dueRecurringItems);
      onShowToast?.(t.recurring.recordAllSuccess.replace('{count}', String(count)), 'success');
    } catch {
      onShowToast?.(t.records.actionError, 'error');
    } finally {
      setIsRecordingAllDue(false);
    }
  };

  // date range filter
  const dateRange = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();

    if (timeFrame === 'this_month') {
      const start = `${year}-${String(month + 1).padStart(2, '0')}-01`;
      const lastDay = new Date(year, month + 1, 0).getDate();
      const end = `${year}-${String(month + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
      return { start, end, label: t.records.thisMonth };
    }
    if (timeFrame === 'last_month') {
      const prevDate = new Date(year, month - 1, 1);
      const prevYear = prevDate.getFullYear();
      const prevMonth = prevDate.getMonth();
      const start = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-01`;
      const lastDay = new Date(prevYear, prevMonth + 1, 0).getDate();
      const end = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
      return { start, end, label: t.records.lastMonth };
    }
    if (timeFrame === 'this_year') {
      return { start: `${year}-01-01`, end: `${year}-12-31`, label: language === 'mm' ? 'ဒီနှစ်' : 'This Year' };
    }
    if (timeFrame === 'custom') {
      return { start: customStart, end: customEnd, label: t.records.customRange };
    }
    return { start: '', end: '', label: t.records.allDates };
  }, [timeFrame, customStart, customEnd, language, t]);

  // filtered incomes and expenses
  const periodData = useMemo(() => {
    const filteredIncomes = incomes.filter((inc) => {
      if (dateRange.start && inc.date < dateRange.start) return false;
      if (dateRange.end && inc.date > dateRange.end) return false;
      return true;
    });

    const filteredExpenses = expenses.filter((exp) => {
      if (dateRange.start && exp.date < dateRange.start) return false;
      if (dateRange.end && exp.date > dateRange.end) return false;
      return true;
    });

    const totalIncome = filteredIncomes.reduce((sum, item) => sum + item.amount, 0);
    const totalExpense = filteredExpenses.reduce((sum, item) => sum + item.amount, 0);
    const netFlow = totalIncome - totalExpense;

    return {
      filteredIncomes,
      filteredExpenses,
      totalIncome,
      totalExpense,
      netFlow
    };
  }, [incomes, expenses, dateRange]);

  // wallet balances
  const walletBalances = useMemo(() => {
    return calculateWalletBalances(wallets, incomes, expenses, transfers, loans);
  }, [wallets, incomes, expenses, transfers, loans]);

  const openTransferModal = (defaultFromId?: string) => {
    setSelectedFromWalletId(defaultFromId);
    setIsOpenTransferModal(true);
  };

  // total net assets
  const totalAssets = useMemo(() => {
    if (walletBalances.length > 0) {
      return walletBalances.reduce((sum, w) => sum + w.currentBalance, 0);
    }
    const allInc = incomes.reduce((sum, item) => sum + item.amount, 0);
    const allExp = expenses.reduce((sum, item) => sum + item.amount, 0);
    return allInc - allExp;
  }, [walletBalances, incomes, expenses]);

  // loan stats
  const loanStats = useMemo(() => {
    let lent = 0;
    let borrowed = 0;
    let active = 0;
    for (const l of loans) {
      if (l.type === 'lent') lent += l.remainingAmount;
      else borrowed += l.remainingAmount;
      if (l.status !== 'completed') active++;
    }
    return { lent, borrowed, active };
  }, [loans]);

  // recent transactions
  const recentTransactions = useMemo(() => {
    const combined: Transaction[] = [
      ...incomes.map((inc) => ({ ...inc, type: 'income' as const })),
      ...expenses.map((exp) => ({ ...exp, type: 'expense' as const })),
    ];
    return combined
      .sort((a, b) => {
        const dateDiff = new Date(b.date).getTime() - new Date(a.date).getTime();
        if (dateDiff !== 0) return dateDiff;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      })
      .slice(0, 5);
  }, [incomes, expenses]);

  // monthly bar chart data
  const monthlyChartData = useMemo(() => {
    const months =
      language === 'mm'
        ? ['ဇန်နဝါရီ', 'ဖေဖော်ဝါရီ', 'မတ်', 'ဧပြီ', 'မေ', 'ဇွန်', 'ဇူလိုင်', 'ဩဂုတ်', 'စက်တင်ဘာ', 'အောက်တိုဘာ', 'နိုဝင်ဘာ', 'ဒီဇင်ဘာ']
        : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const chartDataMap: { [key: string]: { monthName: string; income: number; expense: number; sortKey: string } } = {};
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const year = d.getFullYear();
      const monthIndex = d.getMonth();
      const key = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
      chartDataMap[key] = {
        monthName: `${months[monthIndex]} ${String(year).substring(2)}`,
        income: 0,
        expense: 0,
        sortKey: key
      };
    }

    incomes.forEach((inc) => {
      const key = inc.date.substring(0, 7);
      if (chartDataMap[key]) {
        chartDataMap[key].income += inc.amount;
      }
    });

    expenses.forEach((exp) => {
      const key = exp.date.substring(0, 7);
      if (chartDataMap[key]) {
        chartDataMap[key].expense += exp.amount;
      }
    });

    return Object.values(chartDataMap).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  }, [incomes, expenses, language]);

  // expense category pie chart data
  const categoryChartData = useMemo(() => {
    const categoryTotals: { [key: string]: number } = {};
    periodData.filteredExpenses.forEach((exp) => {
      const cat = exp.category || 'အခြား';
      categoryTotals[cat] = (categoryTotals[cat] || 0) + exp.amount;
    });

    const totalExpense = Object.values(categoryTotals).reduce((sum, v) => sum + v, 0);

    const data = Object.entries(categoryTotals).map(([name, value]) => ({
      name,
      value,
      percentage: totalExpense > 0 ? Math.round((value / totalExpense) * 100) : 0,
    }));

    return data.sort((a, b) => b.value - a.value);
  }, [periodData.filteredExpenses]);

  const COLORS = ['#25867d', '#a63d40', '#d97706', '#4db6ac', '#716164', '#8b5cf6', '#c26d53', '#1d6b64'];

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Due Recurring Banner */}
      {dueRecurringItems.length > 0 && onRecordAllDueRecurring && (
        <div
          id="banner-due-recurring"
          className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
        >
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 flex items-center justify-center flex-shrink-0">
              <Repeat className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-ink">
                {t.recurring.dueBannerTitle.replace('{count}', String(dueRecurringItems.length))}
              </p>
              <p className="text-xs text-muted mt-0.5">
                {t.recurring.dueBannerDesc}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => onChangeTab('recurring')}
              className="px-3 py-2 rounded-lg border border-line bg-card text-xs font-semibold text-ink hover:bg-muted-surface transition-colors cursor-pointer"
            >
              {t.common.viewAll}
            </button>
            <button
              id="btn-dashboard-record-all-due"
              type="button"
              disabled={isRecordingAllDue}
              onClick={handleRecordAllDue}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 shadow-2xs"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>{isRecordingAllDue ? t.common.saving : t.recurring.recordAllDue}</span>
            </button>
          </div>
        </div>
      )}

      {/* 1. Time-Frame Filter Toolbar (Warm Editorial) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1 bg-muted-surface p-1 rounded-lg border border-line">
          {[
            { id: 'this_month', label: t.records.thisMonth },
            { id: 'last_month', label: t.records.lastMonth },
            { id: 'this_year', label: language === 'mm' ? 'ဒီနှစ်' : 'This Year' },
            { id: 'all', label: t.common.all },
            { id: 'custom', label: t.records.customRange },
          ].map((tf) => {
            const isActive = timeFrame === tf.id;
            return (
              <button
                key={tf.id}
                id={`btn-timeframe-${tf.id}`}
                onClick={() => setTimeFrame(tf.id as TimeFrame)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-card text-brand-text shadow-2xs ring-1 ring-line font-bold'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {tf.label}
              </button>
            );
          })}
        </div>

        {/* Custom date range picker if custom selected */}
        {timeFrame === 'custom' && (
          <div className="flex items-center gap-2 bg-card px-3 py-1.5 rounded-lg border border-line shadow-2xs text-xs animate-in fade-in duration-150">
            <span className="text-muted">{t.records.dateFrom}</span>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="border-0 text-ink bg-transparent focus:outline-none cursor-pointer"
            />
            <span className="text-muted">{t.records.dateTo}</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="border-0 text-ink bg-transparent focus:outline-none cursor-pointer"
            />
          </div>
        )}
      </div>

      {/* Overview Metric Cards (Hero) */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3 sm:gap-5">
        {/* Total Assets Balance Card */}
        <div id="card-total-balance" className="rounded-2xl border border-line bg-gradient-to-br from-brand-soft/60 via-card to-card p-4 sm:p-5 shadow-xs hover:shadow-md transition-all duration-200">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              {t.dashboard.totalBalance}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                id="btn-toggle-privacy-balance"
                type="button"
                onClick={() => setHideBalances((prev) => !prev)}
                aria-label={hideBalances ? (language === 'mm' ? 'လက်ကျန်ငွေ ပြမည်' : 'Show balances') : (language === 'mm' ? 'လက်ကျန်ငွေ ဖျောက်မည်' : 'Hide balances')}
                title={hideBalances ? (language === 'mm' ? 'လက်ကျန်ငွေ ပြမည်' : 'Show balances') : (language === 'mm' ? 'လက်ကျန်ငွေ ဖျောက်မည်' : 'Hide balances')}
                className="flex h-8 w-8 items-center justify-center rounded-md text-muted hover:text-ink hover:bg-muted-surface transition-colors cursor-pointer"
              >
                {hideBalances ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
              <div className={`flex h-9 w-9 items-center justify-center rounded-lg ring-1 ring-inset ${
                totalAssets >= 0 ? 'bg-brand-soft text-brand-text ring-brand-border' : 'bg-danger-soft text-danger-text ring-danger-border'
              }`}>
                <DollarSign className="h-4.5 w-4.5" />
              </div>
            </div>
          </div>
          <div className="mt-2.5 sm:mt-3">
            <p className="font-serif-display text-2xl sm:text-[26px] font-semibold tracking-tight text-ink tabular-nums break-words">
              {maskValue(
                `${totalAssets < 0 ? '-' : ''}${currencySymbol}${Math.abs(convertFromBase(totalAssets)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
              )}
            </p>
          </div>

          {/* Mobile-First Thumb-Zone Quick Actions Strip */}
          <div className="mt-3.5 pt-3 border-t border-line/70 grid grid-cols-3 gap-2 sm:hidden">
            <button
              type="button"
              onClick={() => (onOpenQuickAdd ? onOpenQuickAdd('income') : onChangeTab('incomes'))}
              className="flex items-center justify-center gap-1 min-h-[38px] rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-950 transition-colors cursor-pointer"
            >
              <ArrowDownLeft className="w-3.5 h-3.5" />
              <span>{t.transactions.incomeBadge}</span>
            </button>
            <button
              type="button"
              onClick={() => (onOpenQuickAdd ? onOpenQuickAdd('expense') : onChangeTab('expenses'))}
              className="flex items-center justify-center gap-1 min-h-[38px] rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100 dark:hover:bg-rose-950 transition-colors cursor-pointer"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>{t.transactions.expenseBadge}</span>
            </button>
            <button
              type="button"
              onClick={() => (wallets.length >= 2 && onAddTransfer ? openTransferModal() : onChangeTab('wallets'))}
              className="flex items-center justify-center gap-1 min-h-[38px] rounded-xl bg-brand-soft text-brand-text text-xs font-semibold hover:bg-brand-soft transition-colors cursor-pointer"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span>{language === 'mm' ? 'လွှဲမည်' : 'Transfer'}</span>
            </button>
          </div>
        </div>

        {/* Period Income Card */}
        <div id="card-total-income" className="rounded-2xl border border-line bg-card p-4 sm:p-5 shadow-xs hover:shadow-md hover:border-slate-300/80 dark:hover:border-slate-700 transition-all duration-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">
              {t.dashboard.incomeLabel}
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 ring-1 ring-inset ring-emerald-200/60 dark:ring-emerald-800/60">
              <TrendingUp className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="mt-2.5 sm:mt-3">
            <p className="text-xl sm:text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums break-words">
              {maskValue(
                `+${currencySymbol}${convertFromBase(periodData.totalIncome).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
              )}
            </p>
          </div>
        </div>

        {/* Period Expenses Card */}
        <div id="card-total-expenses" className="rounded-2xl border border-line bg-card p-4 sm:p-5 shadow-xs hover:shadow-md hover:border-slate-300/80 dark:hover:border-slate-700 transition-all duration-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">
              {t.dashboard.expenseLabel}
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 ring-1 ring-inset ring-rose-200/60 dark:ring-rose-800/60">
              <TrendingDown className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="mt-2.5 sm:mt-3 flex items-baseline justify-between gap-2">
            <p className="text-xl sm:text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400 tabular-nums break-words">
              {maskValue(
                `-${currencySymbol}${convertFromBase(periodData.totalExpense).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
              )}
            </p>
            <span className={`text-xs font-semibold tabular-nums ${periodData.netFlow >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
              {language === 'mm' ? 'အသားတင်:' : 'Net:'} {maskValue(`${periodData.netFlow >= 0 ? '+' : ''}${currencySymbol}${convertFromBase(periodData.netFlow).toLocaleString(undefined, { maximumFractionDigits: 2 })}`)}
            </span>
          </div>
        </div>
      </div>

      {/* Phase 2: Horizontal Swipeable Wallet Cards (Mobile) / Compact Grid (Desktop) */}
      {walletBalances.length > 0 && (
        <div id="dash-wallets-carousel" className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <div className="flex items-center gap-2">
              <WalletCards className="w-4 h-4 text-brand-text" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-muted">
                {t.nav.wallets}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onChangeTab('wallets')}
              className="flex items-center gap-1 text-xs font-semibold text-brand-text hover:underline cursor-pointer"
            >
              {t.dashboard.manageWallets} <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-1.5 -mx-1 px-1 md:grid md:grid-cols-4 md:overflow-visible md:pb-0 scrollbar-thin">
            {walletBalances.slice(0, 8).map((w) => {
              const WalletTypeIcon = getWalletIcon(w.type);
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => (wallets.length >= 2 && onAddTransfer ? openTransferModal(w.id) : onChangeTab('wallets'))}
                  className="min-w-[162px] sm:min-w-[180px] md:min-w-0 snap-start flex-shrink-0 text-left rounded-2xl border border-line bg-card p-3.5 shadow-2xs hover:shadow-sm hover:border-brand-border transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-muted-surface flex items-center justify-center text-muted flex-shrink-0 group-hover:bg-brand-soft group-hover:text-brand-text transition-colors">
                        <WalletTypeIcon className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
                        {w.displayName}
                      </span>
                    </div>
                  </div>
                  <p className={`text-sm font-bold tabular-nums truncate ${
                    w.currentBalance < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-ink'
                  }`}>
                    {maskValue(
                      `${w.currentBalance < 0 ? '-' : ''}${currencySymbol}${Math.abs(convertFromBase(w.currentBalance)).toLocaleString(undefined, { maximumFractionDigits: 2 })}`
                    )}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Loans Overview Strip (Clean & Minimalist) */}
      {loans.length > 0 && (
        <div
          id="dash-loan-overview-strip"
          onClick={() => onChangeTab('loans')}
          className="bg-card rounded-2xl border border-line px-4 py-3 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:border-brand-border transition-all cursor-pointer group"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand-text">
              <HandCoins className="h-4 w-4" />
            </div>
            <div>
              <span className="text-xs font-semibold text-ink">
                {t.nav.loans}
              </span>
              <span className="text-[11px] font-medium text-subtle ml-1.5 tabular-nums">
                ({loanStats.active} {language === 'mm' ? 'ခု ဆပ်ရန်ကျန်' : 'active'})
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 text-xs pt-1 sm:pt-0 border-t sm:border-t-0 border-line/70 tabular-nums">
            <div className="flex items-center gap-1.5">
              <span className="text-subtle font-medium">{t.dashboard.toReceive}:</span>
              <span className="font-bold text-success-text">
                {currencySymbol}{convertFromBase(loanStats.lent).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="h-3 w-px bg-line hidden sm:block" />
            <div className="flex items-center gap-1.5">
              <span className="text-subtle font-medium">{t.dashboard.toPay}:</span>
              <span className="font-bold text-amber-600 dark:text-amber-400">
                {currencySymbol}{convertFromBase(loanStats.borrowed).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-subtle group-hover:text-brand-text group-hover:translate-x-0.5 transition-all hidden sm:block" />
          </div>
        </div>
      )}

      {/* Visual Charts Section */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
        {/* Monthly Income vs Expense Chart */}
        <div id="card-monthly-chart" className="rounded-2xl border border-line bg-card p-4 sm:p-6 shadow-xs lg:col-span-2 flex flex-col min-h-[300px] sm:h-[360px]">
          <div className="mb-3 sm:mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="font-semibold text-ink text-sm">{t.dashboard.incomeVsExpense}</h2>
            <div className="flex items-center gap-3 text-xs">
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 bg-brand rounded-sm" />
                <span className="text-muted font-medium">{t.dashboard.incomeLabel}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 bg-danger rounded-sm" />
                <span className="text-muted font-medium">{t.dashboard.expenseLabel}</span>
              </div>
            </div>
          </div>
          <div className="flex-1 min-h-[220px] w-full">
            {incomes.length === 0 && expenses.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center p-4">
                <Activity className="h-10 w-10 text-subtle/60 mb-2" />
                <p className="text-sm text-muted">{t.dashboard.noTransactions}</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyChartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#1e293b' : '#f1f5f9'} />
                  <XAxis dataKey="monthName" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip
                    cursor={{ fill: isDark ? '#1e293b' : '#f8fafc' }}
                    contentStyle={{
                      background: isDark ? '#161213' : '#ffffff',
                      color: isDark ? '#f1f5f9' : '#161213',
                      borderRadius: '8px',
                      border: `1px solid ${isDark ? '#334155' : '#e2e8f0'}`,
                      boxShadow: 'none',
                      fontSize: '12px',
                    }}
                    formatter={(value: number) => [`${currencySymbol}${convertFromBase(value).toLocaleString(undefined, { maximumFractionDigits: 2 })}`, '']}
                  />
                  <Bar dataKey="income" fill="#25867d" radius={[3, 3, 0, 0]} barSize={12} />
                  <Bar dataKey="expense" fill="#a63d40" radius={[3, 3, 0, 0]} barSize={12} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Expenses by Category Pie Chart (Reflecting Period) */}
        <div id="card-category-chart" className="rounded-2xl border border-line bg-card p-4 sm:p-6 shadow-xs flex flex-col min-h-[300px] sm:h-[360px]">
          <div className="mb-3 sm:mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-ink text-sm">{t.dashboard.expenseByCategory}</h2>
            <span className="text-[10px] bg-muted-surface text-muted px-2 py-0.5 rounded-md font-medium">
              {dateRange.label}
            </span>
          </div>
          <div className="flex-1 min-h-0 flex flex-col justify-center">
            {periodData.filteredExpenses.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center p-4">
                <Folder className="h-10 w-10 text-subtle/60 mb-2" />
                <p className="text-sm text-muted">{t.dashboard.noExpenseThisMonth}</p>
              </div>
            ) : (
              <>
                <div className="h-36 sm:h-40 w-full relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={46}
                        outerRadius={66}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {categoryChartData.map((_entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: isDark ? '#161213' : '#ffffff',
                          color: isDark ? '#f1f5f9' : '#161213',
                          borderRadius: '8px',
                          border: `1px solid ${isDark ? '#334155' : '#e2e8f0'}`,
                          fontSize: '12px',
                        }}
                        itemStyle={{ color: isDark ? '#f1f5f9' : '#161213' }}
                        formatter={(value: number) => [`${currencySymbol}${convertFromBase(value).toLocaleString(undefined, { maximumFractionDigits: 2 })}`, t.common.amount]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  {/* Center Text */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-0.5">
                    <span className="text-[9px] font-semibold text-subtle uppercase tracking-wider">{t.common.total}</span>
                    <span className="text-sm sm:text-base font-bold text-ink tabular-nums">
                      {currencySymbol}
                      {convertFromBase(periodData.totalExpense).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>

                {/* Categorized list */}
                <div className="mt-3 flex-1 overflow-y-auto space-y-2 pr-1 max-h-32 scrollbar-thin">
                  {categoryChartData.slice(0, 4).map((entry, index) => (
                    <div key={entry.name} className="flex items-center justify-between text-xs font-medium">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                        <span className="truncate text-ink">{entry.name}</span>
                      </div>
                      <div className="text-muted flex-shrink-0 ml-2 tabular-nums">
                        {currencySymbol}{convertFromBase(entry.value).toLocaleString(undefined, { maximumFractionDigits: 2 })} <span className="text-subtle text-[10px]">({entry.percentage}%)</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Planning Overview: Budgets, Upcoming Recurring & Savings Goals */}
      <DashboardPlanningWidgets
        budgets={budgets}
        expenses={expenses}
        recurring={recurring}
        savingsGoals={savingsGoals}
        onChangeTab={onChangeTab}
        onRecordRecurringNow={onRecordRecurringNow}
        onShowToast={onShowToast}
      />

      {/* Recent Transactions */}
      <div id="card-recent-transactions" className="rounded-2xl border border-line bg-card p-4 sm:p-6 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold text-ink text-sm">{t.dashboard.recentTransactions}</h2>
          <button
            id="dash-btn-view-all-tx"
            onClick={() => onChangeTab('transactions')}
            className="flex items-center gap-1 text-xs font-semibold text-brand-text hover:underline cursor-pointer min-h-[36px]"
          >
            {t.common.viewAll} <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div>
          {recentTransactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-8">
              <Calendar className="h-9 w-9 text-subtle/60 mb-2" />
              <p className="text-sm text-muted">{t.dashboard.noTransactions}</p>
            </div>
          ) : (
            <div className="divide-y divide-line/70">
              {recentTransactions.map((tx) => (
                <div key={`${tx.type}-${tx.id}`} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg font-bold ${
                      tx.type === 'income'
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-success-text'
                        : 'bg-danger-soft text-danger-text'
                    }`}>
                      {tx.type === 'income' ? <TrendingUp className="h-4.5 w-4.5" /> : <TrendingDown className="h-4.5 w-4.5" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{tx.title}</p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-xs text-subtle tabular-nums">
                        <span className="bg-muted-surface px-1.5 py-0.5 rounded-md text-[10px] font-medium text-muted">
                          {tx.category}
                        </span>
                        <span className="hidden sm:inline">•</span>
                        <span className="text-[11px]">{tx.date}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className={`text-sm sm:text-base font-bold tabular-nums ${tx.type === 'income' ? 'text-success-text' : 'text-ink'}`}>
                      {tx.type === 'income' ? '+' : '-'}
                      {currencySymbol}
                      {convertFromBase(tx.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Transfer Modal */}
      <TransferModal
        isOpen={isOpenTransferModal}
        onClose={() => setIsOpenTransferModal(false)}
        wallets={wallets}
        defaultFromWalletId={selectedFromWalletId}
        currencySymbol={baseCurrencySymbol}
        onAddTransfer={onAddTransfer}
        onShowToast={onShowToast || (() => {})}
      />
    </div>
  );
}
