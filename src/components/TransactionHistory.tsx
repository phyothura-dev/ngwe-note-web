import { useState, useMemo, useEffect } from 'react';
import { useCachedState } from '../hooks/useCachedState';
import {
  Search,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  FileSpreadsheet,
  ChevronDown
} from 'lucide-react';
import { Income, Expense, Category, UserProfile, Transaction, Wallet, getWalletLabel } from '../types';
import Pagination from './Pagination';
import { exportTransactionsToCSV } from '../utils/export';
import { getCurrentMonthRange } from '../utils/finance';
import { useLanguage } from '../contexts/LanguageContext';
import { useCurrency } from '../contexts/CurrencyContext';
import CustomSelect from './CustomSelect';

type TxSortField = 'type' | 'title' | 'category' | 'wallet' | 'date' | 'amount';
type SortOrder = 'asc' | 'desc';

interface TransactionHistoryProps {
  incomes: Income[];
  expenses: Expense[];
  categories: Category[];
  wallets?: Wallet[];
  profile: UserProfile | null;
  onShowToast?: (message: string, type: 'success' | 'error' | 'info') => void;
}

export default function TransactionHistory({
  incomes,
  expenses,
  categories: _categories,
  wallets = [],
  profile: _profile,
  onShowToast,
}: TransactionHistoryProps) {
  const { language, t } = useLanguage();
  const { currencySymbol, convertFromBase } = useCurrency();

  // default date range to current month
  const currentMonth = useMemo(() => getCurrentMonthRange(), []);

  // filter state (cached)
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useCachedState<'all' | 'income' | 'expense'>('history:type', 'all');
  const [walletFilter, setWalletFilter] = useCachedState('history:wallet', 'all');
  const [startDate, setStartDate] = useCachedState('history:startDate', currentMonth.start);
  const [endDate, setEndDate] = useCachedState('history:endDate', currentMonth.end);

  // pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useCachedState('history:itemsPerPage', 80);

  // sort state (cached)
  const [sortField, setSortField] = useCachedState<TxSortField>('history:sortField', 'date');
  const [sortOrder, setSortOrder] = useCachedState<SortOrder>('history:sortOrder', 'desc');

  // unified list
  const allTransactions = useMemo(() => {
    const list: Transaction[] = [
      ...incomes.map((inc) => ({ ...inc, type: 'income' as const })),
      ...expenses.map((exp) => ({ ...exp, type: 'expense' as const })),
    ];
    return list;
  }, [incomes, expenses]);

  const getWalletName = (wId?: string) => {
    if (!wId) {
      const def = wallets[0];
      return def ? getWalletLabel(def.type, def.name) : null;
    }
    const found = wallets.find((w) => w.id === wId);
    return found ? getWalletLabel(found.type, found.name) : null;
  };

  // column sorting
  const handleSort = (field: TxSortField) => {
    setCurrentPage(1);
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder(field === 'amount' || field === 'date' ? 'desc' : 'asc');
    }
  };

  const renderSortIcon = (field: TxSortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 opacity-40 group-hover:opacity-100 transition-opacity" />;
    }
    return sortOrder === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-brand-text" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-brand-text" />
    );
  };

  // apply filters and sorting
  const filteredTransactions = useMemo(() => {
    let list = [...allTransactions];

    // search filter
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (tx) =>
          tx.title.toLowerCase().includes(q) ||
          (tx.note && tx.note.toLowerCase().includes(q))
      );
    }

    // type filter
    if (typeFilter !== 'all') {
      list = list.filter((tx) => tx.type === typeFilter);
    }

    // wallet filter
    if (walletFilter !== 'all') {
      list = list.filter((tx) => {
        const effectiveWalletId = tx.walletId || wallets[0]?.id;
        return effectiveWalletId === walletFilter;
      });
    }

    // date range filter
    if (startDate) {
      list = list.filter((tx) => tx.date >= startDate);
    }
    if (endDate) {
      list = list.filter((tx) => tx.date <= endDate);
    }

    // dynamic sort
    list.sort((a, b) => {
      let result = 0;
      if (sortField === 'type') {
        result = a.type.localeCompare(b.type);
      } else if (sortField === 'title') {
        result = a.title.localeCompare(b.title);
      } else if (sortField === 'category') {
        result = a.category.localeCompare(b.category);
      } else if (sortField === 'wallet') {
        const wA = getWalletName(a.walletId) || '';
        const wB = getWalletName(b.walletId) || '';
        result = wA.localeCompare(wB);
      } else if (sortField === 'date') {
        result = new Date(a.date).getTime() - new Date(b.date).getTime();
        if (result === 0) {
          result = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        }
      } else if (sortField === 'amount') {
        result = a.amount - b.amount;
      }
      return sortOrder === 'asc' ? result : -result;
    });

    return list;
  }, [allTransactions, search, typeFilter, walletFilter, startDate, endDate, wallets, sortField, sortOrder]);

  // reset page on filter change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, typeFilter, walletFilter, startDate, endDate]);

  // paginated transactions
  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / itemsPerPage));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);

  const paginatedTransactions = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredTransactions.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredTransactions, currentPage, itemsPerPage]);

  // filtered totals
  const { totalIncome, totalExpense, netTotal } = useMemo(() => {
    let inc = 0;
    let exp = 0;
    for (const tx of filteredTransactions) {
      if (tx.type === 'income') {
        inc += tx.amount;
      } else {
        exp += tx.amount;
      }
    }
    return {
      totalIncome: inc,
      totalExpense: exp,
      netTotal: inc - exp,
    };
  }, [filteredTransactions]);

  // clear filters
  const handleClearFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setWalletFilter('all');
    setStartDate(currentMonth.start);
    setEndDate(currentMonth.end);
    setCurrentPage(1);
  };

  const handleExportExcel = () => {
    if (filteredTransactions.length === 0) {
      if (onShowToast) onShowToast(t.transactions.noTransactions, 'error');
      return;
    }
    try {
      const convertedRows = filteredTransactions.map((tx) => ({
        ...tx,
        amount: convertFromBase(tx.amount),
      }));
      exportTransactionsToCSV(convertedRows, wallets, currencySymbol);
      if (onShowToast) {
        onShowToast(t.transactions.exportSuccess, 'success');
      }
    } catch {
      if (onShowToast) {
        onShowToast(t.records.actionError, 'error');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Search & Filter Header Container */}
      <div className="bg-card rounded-2xl border border-line p-4 sm:p-5 space-y-3.5 shadow-xs">
        {/* Title & Export Action Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-bold text-ink text-base">{t.transactions.title}</h3>

          <button
            id="btn-export-excel"
            type="button"
            onClick={handleExportExcel}
            disabled={filteredTransactions.length === 0}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition-all focus:outline-none disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-xs self-stretch sm:self-auto"
            title={t.common.exportCsv}
          >
            <FileSpreadsheet className="w-3.5 h-3.5 flex-shrink-0" />
            <span>{t.common.exportCsv}</span>
          </button>
        </div>

        {/* Filter Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
          {/* Search */}
          <div className={`relative sm:col-span-2 ${wallets.length > 0 ? 'lg:col-span-4' : 'lg:col-span-5'}`}>
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-subtle" />
            <input
              id="tx-search-input"
              type="text"
              placeholder={t.common.search}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-9 pl-9 pr-3 bg-input hover:bg-muted-surface focus:bg-input border border-line rounded-lg text-ink placeholder:text-subtle focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand/30 text-xs font-medium transition-all"
            />
          </div>

          {/* Type Filter Select */}
          <div className={wallets.length > 0 ? 'lg:col-span-2' : 'lg:col-span-3'}>
            <CustomSelect
              id="tx-filter-type"
              size="sm"
              value={typeFilter}
              onChange={(val) => setTypeFilter(val as 'all' | 'income' | 'expense')}
              options={[
                { value: 'all', label: `${t.transactions.typeLabel}: ${t.common.all}` },
                { value: 'income', label: t.transactions.incomeBadge },
                { value: 'expense', label: t.transactions.expenseBadge },
              ]}
            />
          </div>

          {/* Wallet Filter Select */}
          {wallets.length > 0 && (
            <div className="lg:col-span-3">
              <CustomSelect
                id="tx-filter-wallet"
                size="sm"
                value={walletFilter}
                onChange={setWalletFilter}
                options={[
                  { value: 'all', label: t.records.allWallets },
                  ...wallets.map((w) => ({
                    value: w.id,
                    label: getWalletLabel(w.type, w.name),
                  })),
                ]}
              />
            </div>
          )}

          {/* Date Range Inputs */}
          <div className={`flex items-center gap-1.5 sm:col-span-2 ${wallets.length > 0 ? 'lg:col-span-3' : 'lg:col-span-4'}`}>
            <div className="relative flex-1 min-w-0">
              <input
                id="tx-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                title="စတင်ရက်"
                className="w-full h-9 min-w-0 px-2.5 bg-input hover:bg-muted-surface focus:bg-input border border-line rounded-lg text-ink focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand/30 text-xs font-medium transition-all cursor-pointer"
              />
            </div>
            <span className="text-subtle text-xs font-semibold select-none flex-shrink-0">–</span>
            <div className="relative flex-1 min-w-0">
              <input
                id="tx-end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                title="ပြီးဆုံးရက်"
                className="w-full h-9 min-w-0 px-2.5 bg-input hover:bg-muted-surface focus:bg-input border border-line rounded-lg text-ink focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand/30 text-xs font-medium transition-all cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Transactions Data Table */}
      <div className="bg-card rounded-2xl border border-line overflow-hidden shadow-xs">
        {filteredTransactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-20 px-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted-surface text-muted mb-4">
              <Clock className="w-6 h-6" />
            </div>
            <h4 className="font-semibold text-ink text-base">{t.transactions.noTransactions}</h4>
            {allTransactions.length > 0 && (
              <button
                id="btn-reset-filters-empty-state"
                onClick={handleClearFilters}
                className="mt-4 rounded-lg border border-line px-4 py-2 text-xs font-medium text-ink bg-card hover:bg-muted-surface transition-colors cursor-pointer"
              >
                {t.common.clearFilters}
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-muted-surface border-b border-line text-[11px] font-semibold tracking-wider text-muted uppercase">
                    <th
                      onClick={() => handleSort('type')}
                      className="py-3.5 px-6 cursor-pointer select-none hover:bg-line/30 transition-colors group"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>{t.transactions.typeLabel}</span>
                        {renderSortIcon('type')}
                      </div>
                    </th>
                    <th
                      onClick={() => handleSort('title')}
                      className="py-3.5 px-4 cursor-pointer select-none hover:bg-line/30 transition-colors group"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>{t.common.title}</span>
                        {renderSortIcon('title')}
                      </div>
                    </th>
                    <th
                      onClick={() => handleSort('category')}
                      className="py-3.5 px-4 cursor-pointer select-none hover:bg-line/30 transition-colors group"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>{t.common.category}</span>
                        {renderSortIcon('category')}
                      </div>
                    </th>
                    {wallets.length > 0 && (
                      <th
                        onClick={() => handleSort('wallet')}
                        className="py-3.5 px-4 cursor-pointer select-none hover:bg-line/30 transition-colors group"
                      >
                        <div className="flex items-center gap-1.5">
                          <span>{t.common.wallet}</span>
                          {renderSortIcon('wallet')}
                        </div>
                      </th>
                    )}
                    <th
                      onClick={() => handleSort('date')}
                      className="py-3.5 px-4 cursor-pointer select-none hover:bg-line/30 transition-colors group"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>{t.common.date}</span>
                        {renderSortIcon('date')}
                      </div>
                    </th>
                    <th
                      onClick={() => handleSort('amount')}
                      className="py-3.5 px-6 text-right cursor-pointer select-none hover:bg-line/30 transition-colors group"
                    >
                      <div className="flex items-center justify-end gap-1.5">
                        <span>{t.common.amount}</span>
                        {renderSortIcon('amount')}
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {paginatedTransactions.map((tx) => (
                    <tr key={`${tx.type}-${tx.id}`} className="hover:bg-muted-surface/50 transition-colors text-sm text-ink">
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${
                          tx.type === 'income'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-success-text'
                            : 'bg-danger-soft text-danger-text'
                        }`}>
                          {tx.type === 'income' ? (
                            <>
                              <ArrowUpRight className="w-3.5 h-3.5 text-success-text" />
                              {t.transactions.incomeBadge}
                            </>
                          ) : (
                            <>
                              <ArrowDownRight className="w-3.5 h-3.5 text-danger-text" />
                              {t.transactions.expenseBadge}
                            </>
                          )}
                        </span>
                      </td>
                      <td className="py-4 px-4 font-semibold text-ink">
                        <div>{tx.title}</div>
                        {tx.note && (
                          <p className="text-xs font-normal text-muted mt-0.5 line-clamp-1">{tx.note}</p>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <span className="text-xs font-medium text-muted bg-muted-surface border border-line px-2 py-0.5 rounded">
                          {tx.category}
                        </span>
                      </td>
                      {wallets.length > 0 && (
                        <td className="py-4 px-4">
                          {getWalletName(tx.walletId) ? (
                            <span className="text-[11px] font-medium bg-muted-surface text-muted px-2 py-0.5 rounded border border-line">
                              {getWalletName(tx.walletId)}
                            </span>
                          ) : (
                            <span className="text-subtle text-xs">-</span>
                          )}
                        </td>
                      )}
                      <td className="py-4 px-4 text-xs text-muted tabular-nums">{tx.date}</td>
                      <td className={`py-4 px-6 text-right font-semibold tabular-nums ${
                        tx.type === 'income' ? 'text-success-text' : 'text-danger-text'
                      }`}>
                        {tx.type === 'income' ? '+' : '-'}
                        {currencySymbol}
                        {convertFromBase(tx.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-muted-surface border-t-2 border-line font-semibold text-ink text-sm">
                  {typeFilter === 'income' && (
                    <tr>
                      <td colSpan={wallets.length > 0 ? 5 : 4} className="py-3.5 px-6">
                        {t.common.total} {t.transactions.incomeBadge} ({filteredTransactions.length} {t.common.recordsCount})
                      </td>
                      <td className="py-3.5 px-6 text-right font-bold text-base text-success-text tabular-nums">
                        +{currencySymbol}{convertFromBase(totalIncome).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  )}
                  {typeFilter === 'expense' && (
                    <tr>
                      <td colSpan={wallets.length > 0 ? 5 : 4} className="py-3.5 px-6">
                        {t.common.total} {t.transactions.expenseBadge} ({filteredTransactions.length} {t.common.recordsCount})
                      </td>
                      <td className="py-3.5 px-6 text-right font-bold text-base text-danger-text tabular-nums">
                        -{currencySymbol}{convertFromBase(totalExpense).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  )}
                  {typeFilter === 'all' && (
                    <tr>
                      <td colSpan={wallets.length > 0 ? 5 : 4} className="py-3.5 px-6">
                        <div className="flex items-center gap-3.5 flex-wrap">
                          <span className="font-bold text-ink">{t.common.total} ({filteredTransactions.length} {t.common.recordsCount}):</span>
                          <span className="text-xs font-semibold text-success-text bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-900">
                            {t.transactions.incomeBadge}: +{currencySymbol}{convertFromBase(totalIncome).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                          <span className="text-xs font-semibold text-danger-text bg-danger-soft px-2 py-0.5 rounded border border-danger-border">
                            {t.transactions.expenseBadge}: -{currencySymbol}{convertFromBase(totalExpense).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <div className="flex flex-col items-end">
                          <span className="text-[10px] text-muted font-medium">{language === 'mm' ? 'အသားတင်' : 'Net'}</span>
                          <span className={`font-bold text-base tabular-nums ${netTotal >= 0 ? 'text-success-text' : 'text-danger-text'}`}>
                            {netTotal >= 0 ? '+' : '-'}{currencySymbol}{Math.abs(convertFromBase(netTotal)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </div>
                      </td>
                    </tr>
                  )}
                </tfoot>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-line/70">
              {paginatedTransactions.map((tx) => (
                <div key={`${tx.type}-${tx.id}`} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium ${
                          tx.type === 'income'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-success-text'
                            : 'bg-danger-soft text-danger-text'
                        }`}>
                          {tx.type === 'income' ? (
                            <>
                              <ArrowUpRight className="w-3 h-3 text-success-text" />
                              {t.transactions.incomeBadge}
                            </>
                          ) : (
                            <>
                              <ArrowDownRight className="w-3 h-3 text-danger-text" />
                              {t.transactions.expenseBadge}
                            </>
                          )}
                        </span>
                        <span className="text-muted bg-muted-surface px-2 py-0.5 rounded text-[11px] font-medium">
                          {tx.category}
                        </span>
                        {getWalletName(tx.walletId) && (
                          <span className="text-muted bg-muted-surface px-2 py-0.5 rounded text-[11px] font-medium border border-line">
                            {getWalletName(tx.walletId)}
                          </span>
                        )}
                      </div>
                      <p className="font-semibold text-ink text-sm break-words">{tx.title}</p>
                      {tx.note && (
                        <p className="text-xs text-muted mt-0.5 line-clamp-2 break-words">{tx.note}</p>
                      )}
                      <p className="text-subtle text-xs mt-0.5 tabular-nums">{tx.date}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className={`font-bold text-base tabular-nums ${
                        tx.type === 'income' ? 'text-success-text' : 'text-danger-text'
                      }`}>
                        {tx.type === 'income' ? '+' : '-'}
                        {currencySymbol}
                        {convertFromBase(tx.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {/* Mobile Total Footer */}
              <div className="p-4 bg-muted-surface border-t-2 border-line space-y-2 font-semibold text-xs">
                {typeFilter === 'income' && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-ink">{t.common.total} {t.transactions.incomeBadge} ({filteredTransactions.length} {t.common.recordsCount}):</span>
                    <span className="font-bold text-success-text text-base tabular-nums">
                      +{currencySymbol}{convertFromBase(totalIncome).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                )}
                {typeFilter === 'expense' && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-ink">{t.common.total} {t.transactions.expenseBadge} ({filteredTransactions.length} {t.common.recordsCount}):</span>
                    <span className="font-bold text-danger-text text-base tabular-nums">
                      -{currencySymbol}{convertFromBase(totalExpense).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                )}
                {typeFilter === 'all' && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-muted">
                      <span>{t.common.total} {t.transactions.incomeBadge}:</span>
                      <span className="font-bold text-success-text tabular-nums">
                        +{currencySymbol}{convertFromBase(totalIncome).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-muted">
                      <span>{t.common.total} {t.transactions.expenseBadge}:</span>
                      <span className="font-bold text-danger-text tabular-nums">
                        -{currencySymbol}{convertFromBase(totalExpense).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-line text-sm font-bold">
                      <span className="text-ink">{t.dashboard.netCashflow}:</span>
                      <span className={`tabular-nums ${netTotal >= 0 ? 'text-success-text' : 'text-danger-text'}`}>
                        {netTotal >= 0 ? '+' : '-'}{currencySymbol}{Math.abs(convertFromBase(netTotal)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Pagination Component */}
            <Pagination
              currentPage={currentPage}
              totalItems={filteredTransactions.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
              onItemsPerPageChange={setItemsPerPage}
              pageSizeOptions={[80, 160, 240]}
            />
          </>
        )}
      </div>
    </div>
  );
}
