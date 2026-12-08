import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useCachedState } from '../hooks/useCachedState';
import { useScrollLock } from '../hooks/useScrollLock';
import { useFormDraft } from '../hooks/useFormDraft';
import {
  Plus,
  Trash2,
  Edit3,
  Calendar,
  AlertTriangle,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Search,
  Clock,
  CheckSquare,
} from 'lucide-react';
import { Category, UserProfile, Wallet, getWalletLabel } from '../types';
import { getLocalDateString, getCurrentMonthRange } from '../utils/finance';
import { useLanguage } from '../contexts/LanguageContext';
import { useCurrency } from '../contexts/CurrencyContext';
import { Modal, Input, Button } from './ui';
import CustomSelect from './CustomSelect';
import Pagination from './Pagination';

export type TransactionRecordType = 'income' | 'expense';

export interface BaseTransactionRecord {
  id: string;
  title: string;
  amount: number;
  category: string;
  walletId?: string;
  date: string;
  note?: string;
  createdAt?: string;
}

export interface TransactionRecordManagerProps<T extends BaseTransactionRecord> {
  type: TransactionRecordType;
  items: T[];
  categories: Category[];
  wallets?: Wallet[];
  profile?: UserProfile | null;
  onAddItem: (data: Omit<T, 'id' | 'createdAt'>) => Promise<void>;
  onEditItem: (id: string, data: Omit<T, 'id' | 'createdAt'>) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
  onBatchDeleteItems?: (ids: string[]) => Promise<void>;
  onShowToast: (message: string, type: 'success' | 'error') => void;
  currencySymbol?: string;
}

type SortField = 'title' | 'category' | 'date' | 'amount';
type SortOrder = 'asc' | 'desc';

export default function TransactionRecordManager<T extends BaseTransactionRecord>({
  type,
  items,
  categories,
  wallets = [],
  onAddItem,
  onEditItem,
  onDeleteItem,
  onBatchDeleteItems,
  onShowToast,
  currencySymbol: _currencySymbolProp,
}: TransactionRecordManagerProps<T>) {
  const { language, t } = useLanguage();
  const { currencySymbol, baseCurrencySymbol, convertFromBase } = useCurrency();
  const isIncome = type === 'income';
  const idPrefix = isIncome ? 'income' : 'expense';

  // config texts and colors
  const config = {
    title: isIncome ? t.nav.incomes : t.nav.expenses,
    desc: '',
    addBtn: t.common.add,
    emptyTitle: isIncome ? t.records.noIncomes : t.records.noExpenses,
    modalTitleAdd: isIncome ? t.records.addIncome : t.records.addExpense,
    modalTitleEdit: isIncome ? t.records.editIncome : t.records.editExpense,
    deleteModalTitle: t.records.deleteConfirm,
    deleteModalDesc: language === 'mm' ? 'ဤမှတ်တမ်းကို ဖျက်ပစ်ပါမည်။' : 'This record will be permanently deleted.',
    totalLabel: (count: number) =>
      `${t.records.totalFiltered} ${isIncome ? t.nav.incomes : t.nav.expenses} (${count} ${t.common.recordsCount})`,
    toastSuccessAdd: t.records.addSuccess,
    toastSuccessEdit: t.records.editSuccess,
    toastSuccessDelete: t.records.deleteSuccess,
    sign: isIncome ? '+' : '-',
    textColor: isIncome ? 'text-success-text' : 'text-danger-text',
    badgeClass: isIncome
      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-success-text'
      : 'bg-danger-soft text-danger-text',
    placeholderTitle: isIncome ? t.records.titlePlaceholderIncome : t.records.titlePlaceholderExpense,
  };

  // default date range to current month
  const currentMonth = useMemo(() => getCurrentMonthRange(), []);

  // filter state (cached per transaction type)
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useCachedState(`${type}:category`, 'all');
  const [walletFilter, setWalletFilter] = useCachedState(`${type}:wallet`, 'all');
  const [startDate, setStartDate] = useCachedState(`${type}:startDate`, currentMonth.start);
  const [endDate, setEndDate] = useCachedState(`${type}:endDate`, currentMonth.end);

  // sort state (cached)
  const [sortField, setSortField] = useCachedState<SortField>(`${type}:sortField`, 'date');
  const [sortOrder, setSortOrder] = useCachedState<SortOrder>(`${type}:sortOrder`, 'desc');

  // pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useCachedState(`${type}:itemsPerPage`, 80);

  // form state
  const [isOpenForm, setIsOpenForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // form values
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [walletId, setWalletId] = useState('');
  const [date, setDate] = useState(getLocalDateString());
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // delete confirmation state
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // multi-select state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const selectAllCheckboxRef = useRef<HTMLInputElement>(null);

  useScrollLock(isOpenForm || Boolean(deletingId) || isBulkDeleteOpen);

  const { loadDraft, saveDraft, clearDraft } = useFormDraft<{
    title: string;
    amount: string;
    category: string;
    walletId: string;
    date: string;
    note: string;
  }>(`record:${type}`);

  useEffect(() => {
    if (!isOpenForm || editingId) return;
    saveDraft(
      { title, amount, category, walletId, date, note },
      Boolean(title.trim() || amount.trim() || note.trim())
    );
  }, [isOpenForm, editingId, title, amount, category, walletId, date, note, saveDraft]);

  // filtered categories
  const relevantCategories = useMemo(() => {
    return categories.filter((cat) => cat.type === type);
  }, [categories, type]);

  const getWalletName = (wId?: string) => {
    if (!wId) {
      const def = wallets[0];
      return def ? getWalletLabel(def.type, def.name) : null;
    }
    const found = wallets.find((w) => w.id === wId);
    return found ? getWalletLabel(found.type, found.name) : null;
  };

  const handleSort = (field: SortField) => {
    setCurrentPage(1);
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder(field === 'amount' || field === 'date' ? 'desc' : 'asc');
    }
  };

  // clear filters
  const handleClearFilters = () => {
    setSearch('');
    setCategoryFilter('all');
    setWalletFilter('all');
    setStartDate(currentMonth.start);
    setEndDate(currentMonth.end);
    setCurrentPage(1);
  };

  // apply filters
  const filteredItems = useMemo(() => {
    let list = [...items];

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          (item.note && item.note.toLowerCase().includes(q))
      );
    }

    if (categoryFilter !== 'all') {
      list = list.filter((item) => item.category === categoryFilter);
    }

    if (walletFilter !== 'all') {
      list = list.filter((item) => {
        if (item.walletId) {
          return item.walletId === walletFilter;
        }
        return wallets[0]?.id === walletFilter;
      });
    }

    if (startDate) {
      list = list.filter((item) => item.date >= startDate);
    }
    if (endDate) {
      list = list.filter((item) => item.date <= endDate);
    }

    return list;
  }, [items, search, categoryFilter, walletFilter, startDate, endDate, wallets]);

  const sortedItems = useMemo(() => {
    return [...filteredItems].sort((a, b) => {
      let result = 0;
      if (sortField === 'title') {
        result = a.title.localeCompare(b.title);
      } else if (sortField === 'category') {
        result = a.category.localeCompare(b.category);
      } else if (sortField === 'date') {
        result = new Date(a.date).getTime() - new Date(b.date).getTime();
      } else if (sortField === 'amount') {
        result = a.amount - b.amount;
      }
      return sortOrder === 'asc' ? result : -result;
    });
  }, [filteredItems, sortField, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(sortedItems.length / itemsPerPage));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);

  const paginatedItems = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return sortedItems.slice(startIndex, startIndex + itemsPerPage);
  }, [sortedItems, currentPage, itemsPerPage]);

  // prune selected IDs when items change
  useEffect(() => {
    setSelectedIds((prev) => {
      if (prev.size === 0) return prev;
      const validIds = new Set(items.map((item) => item.id));
      const next = new Set<string>();
      for (const id of prev) {
        if (validIds.has(id)) next.add(id);
      }
      return next.size === prev.size ? prev : next;
    });
  }, [items]);

  const allPageSelected =
    paginatedItems.length > 0 && paginatedItems.every((item) => selectedIds.has(item.id));
  const somePageSelected =
    paginatedItems.some((item) => selectedIds.has(item.id)) && !allPageSelected;

  useEffect(() => {
    if (selectAllCheckboxRef.current) {
      selectAllCheckboxRef.current.indeterminate = somePageSelected;
    }
  }, [somePageSelected]);

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleSelectPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allPageSelected) {
        for (const item of paginatedItems) {
          next.delete(item.id);
        }
      } else {
        for (const item of paginatedItems) {
          next.add(item.id);
        }
      }
      return next;
    });
  };

  const selectAllFiltered = () => {
    setSelectedIds(new Set(filteredItems.map((item) => item.id)));
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
  };

  const totalAmount = useMemo(() => {
    return filteredItems.reduce((sum, item) => sum + item.amount, 0);
  }, [filteredItems]);

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 opacity-40 group-hover:opacity-100 transition-opacity" />;
    }
    return sortOrder === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-brand-text" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-brand-text" />
    );
  };

  const openAddModal = () => {
    const draft = loadDraft();
    if (draft && (draft.title.trim() || draft.amount.trim() || draft.note?.trim())) {
      setTitle(draft.title || '');
      setAmount(draft.amount || '');
      setCategory(draft.category || relevantCategories[0]?.name || '');
      setWalletId(draft.walletId || wallets[0]?.id || '');
      setDate(draft.date || getLocalDateString());
      setNote(draft.note || '');
    } else {
      setTitle('');
      setAmount('');
      setCategory(relevantCategories[0]?.name || '');
      setWalletId(wallets[0]?.id || '');
      setDate(getLocalDateString());
      setNote('');
    }
    setEditingId(null);
    setIsOpenForm(true);
  };

  const openEditModal = (item: T) => {
    setTitle(item.title);
    setAmount(item.amount.toString());
    setCategory(item.category);
    setWalletId(item.walletId || wallets[0]?.id || '');
    setDate(item.date);
    setNote(item.note || '');
    setEditingId(item.id);
    setIsOpenForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      onShowToast(t.records.fillRequired, 'error');
      return;
    }
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      onShowToast(t.records.invalidAmount, 'error');
      return;
    }
    if (!category) {
      onShowToast(t.records.selectCategory, 'error');
      return;
    }
    if (!date) {
      onShowToast(t.records.fillRequired, 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const trimmedNote = note.trim();
      const dataPayload = {
        title: title.trim(),
        amount: parsedAmount,
        category,
        ...(walletId ? { walletId } : {}),
        ...(trimmedNote ? { note: trimmedNote } : editingId ? { note: '' } : {}),
        date,
      } as Omit<T, 'id' | 'createdAt'>;

      if (editingId) {
        await onEditItem(editingId, dataPayload);
        onShowToast(config.toastSuccessEdit, 'success');
      } else {
        await onAddItem(dataPayload);
        clearDraft();
        onShowToast(config.toastSuccessAdd, 'success');
      }
      setIsOpenForm(false);
    } catch {
      onShowToast(t.records.actionError, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    try {
      await onDeleteItem(deletingId);
      onShowToast(config.toastSuccessDelete, 'success');
    } catch {
      onShowToast(t.records.actionError, 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const handleBulkDeleteConfirm = async () => {
    const idsToDelete = Array.from(selectedIds);
    if (idsToDelete.length === 0) return;

    setIsBulkDeleting(true);
    try {
      if (onBatchDeleteItems) {
        await onBatchDeleteItems(idsToDelete);
      } else {
        await Promise.all(idsToDelete.map((id) => onDeleteItem(id)));
      }
      onShowToast(
        t.records.bulkDeleteSuccess.replace('{count}', String(idsToDelete.length)),
        'success'
      );
      setSelectedIds(new Set());
      setIsBulkDeleteOpen(false);
    } catch {
      onShowToast(t.records.actionError, 'error');
    } finally {
      setIsBulkDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* table container */}
      <div className="bg-card rounded-2xl border border-line overflow-hidden shadow-xs">
        {/* header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-6 pt-4 sm:pt-5 pb-3">
          <h3 className="font-semibold text-ink text-sm">{config.title}</h3>
          <Button
            id={`btn-open-add-${idPrefix}`}
            size="sm"
            onClick={openAddModal}
            leftIcon={<Plus className="w-4 h-4 sm:w-3.5 sm:h-3.5" />}
            className="w-full sm:w-auto min-h-[40px] sm:min-h-0"
          >
            {config.addBtn}
          </Button>
        </div>

        {/* Filter Controls Row */}
        {items.length > 0 && (
          <div className="border-b border-line/70 px-4 sm:px-6 pb-4 sm:pb-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
              {/* Search */}
              <div className={`relative sm:col-span-2 ${wallets.length > 0 ? 'lg:col-span-4' : 'lg:col-span-5'}`}>
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-subtle" />
                <input
                  id={`${idPrefix}-search-input`}
                  type="text"
                  placeholder={t.common.search}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full h-9 pl-9 pr-3 bg-input hover:bg-muted-surface focus:bg-input border border-line rounded-lg text-ink placeholder:text-subtle focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand/30 text-xs font-medium transition-all"
                />
              </div>

              {/* Category Select */}
              <div className={wallets.length > 0 ? 'lg:col-span-2' : 'lg:col-span-3'}>
                <CustomSelect
                  id={`${idPrefix}-filter-category`}
                  size="sm"
                  value={categoryFilter}
                  onChange={setCategoryFilter}
                  options={[
                    { value: 'all', label: t.records.allCategories },
                    ...relevantCategories.map((c) => ({
                      value: c.name,
                      label: c.name,
                    })),
                  ]}
                />
              </div>

              {/* Wallet Select */}
              {wallets.length > 0 && (
                <div className="lg:col-span-3">
                  <CustomSelect
                    id={`${idPrefix}-filter-wallet`}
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
                    id={`${idPrefix}-start-date`}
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
                    id={`${idPrefix}-end-date`}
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
        )}

        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-16 px-4 border-t border-line/70">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-brand-soft text-brand-text mb-4">
              <Calendar className="w-7 h-7" />
            </div>
            <h4 className="font-bold text-ink text-base">{config.emptyTitle}</h4>

            <Button
              id={`btn-empty-state-add-${idPrefix}`}
              variant="outline"
              size="sm"
              onClick={openAddModal}
              className="mt-4 text-brand-text"
            >
              {config.addBtn}
            </Button>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-16 px-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted-surface text-muted mb-3">
              <Clock className="w-6 h-6" />
            </div>
            <h4 className="font-semibold text-ink text-sm">{t.records.noFilteredResults}</h4>
            <Button
              id={`btn-reset-filters-${idPrefix}`}
              variant="outline"
              size="sm"
              onClick={handleClearFilters}
              className="mt-4"
            >
              {t.common.clearFilters}
            </Button>
          </div>
        ) : (
          <>
            {/* Bulk Selection Action Bar */}
            {selectedIds.size > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-6 py-3 bg-brand-soft border-b border-brand-border">
                <div className="flex items-center gap-2.5 text-xs font-semibold text-brand-text">
                  <CheckSquare className="w-4 h-4 text-brand-text flex-shrink-0" />
                  <span>
                    {selectedIds.size} {t.records.selectedCount}
                  </span>
                  {selectedIds.size < filteredItems.length && (
                    <button
                      id={`btn-select-all-filtered-${idPrefix}`}
                      type="button"
                      onClick={selectAllFiltered}
                      className="text-brand-text hover:underline font-medium cursor-pointer"
                    >
                      ({t.records.selectAll} {filteredItems.length})
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    id={`btn-clear-selection-${idPrefix}`}
                    variant="outline"
                    size="sm"
                    onClick={clearSelection}
                  >
                    {t.records.clearSelection}
                  </Button>
                  <Button
                    id={`btn-bulk-delete-${idPrefix}`}
                    variant="danger"
                    size="sm"
                    onClick={() => setIsBulkDeleteOpen(true)}
                    leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                  >
                    {t.records.deleteSelected} ({selectedIds.size})
                  </Button>
                </div>
              </div>
            )}

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-muted-surface border-b border-line text-[11px] font-semibold tracking-wider text-muted uppercase">
                    <th className="py-3 pl-5 pr-2 w-10">
                      <input
                        id={`checkbox-select-all-${idPrefix}`}
                        ref={selectAllCheckboxRef}
                        type="checkbox"
                        checked={allPageSelected}
                        onChange={toggleSelectPage}
                        aria-label={t.records.selectAll}
                        className="h-4 w-4 rounded border-line text-brand-text focus:ring-brand/30 bg-input cursor-pointer accent-brand"
                      />
                    </th>
                    <th
                      onClick={() => handleSort('title')}
                      className="py-3 px-4 cursor-pointer select-none hover:bg-line/30 transition-colors group"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>{t.common.title}</span>
                        {renderSortIcon('title')}
                      </div>
                    </th>
                    <th
                      onClick={() => handleSort('category')}
                      className="py-3 px-4 cursor-pointer select-none hover:bg-line/30 transition-colors group"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>{t.common.category}</span>
                        {renderSortIcon('category')}
                      </div>
                    </th>
                    <th
                      onClick={() => handleSort('date')}
                      className="py-3 px-4 cursor-pointer select-none hover:bg-line/30 transition-colors group"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>{t.common.date}</span>
                        {renderSortIcon('date')}
                      </div>
                    </th>
                    <th
                      onClick={() => handleSort('amount')}
                      className="py-3 px-4 text-right cursor-pointer select-none hover:bg-line/30 transition-colors group"
                    >
                      <div className="flex items-center justify-end gap-1.5">
                        <span>{t.common.amount}</span>
                        {renderSortIcon('amount')}
                      </div>
                    </th>
                    <th className="py-3 px-6 text-center">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {paginatedItems.map((item) => {
                    const isSelected = selectedIds.has(item.id);
                    return (
                    <tr
                      key={item.id}
                      className={`transition-colors text-sm text-ink ${
                        isSelected
                          ? 'bg-brand-soft'
                          : 'hover:bg-muted-surface/50'
                      }`}
                    >
                      <td className="py-4 pl-5 pr-2 w-10">
                        <input
                          id={`checkbox-${idPrefix}-${item.id}`}
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectOne(item.id)}
                          aria-label={item.title}
                          className="h-4 w-4 rounded border-line text-brand-text focus:ring-brand/30 bg-input cursor-pointer accent-brand"
                        />
                      </td>
                      <td className="py-4 px-4 font-semibold text-ink">
                        <div className="flex items-center gap-2">
                          <span>{item.title}</span>
                          {getWalletName(item.walletId) && (
                            <span className="text-[10px] font-medium bg-muted-surface text-muted px-1.5 py-0.5 rounded border border-line">
                              {getWalletName(item.walletId)}
                            </span>
                          )}
                        </div>
                        {item.note && (
                          <p className="text-xs font-normal text-muted mt-0.5 line-clamp-1">
                            {item.note}
                          </p>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${config.badgeClass}`}>
                          {item.category}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-muted text-xs tabular-nums">{item.date}</td>
                      <td className={`py-4 px-4 font-semibold ${config.textColor} text-right tabular-nums`}>
                        {config.sign}{currencySymbol}{convertFromBase(item.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-4 px-6 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            id={`btn-edit-${idPrefix}-${item.id}`}
                            onClick={() => openEditModal(item)}
                            title={t.common.edit}
                            aria-label={t.common.edit}
                            className="rounded-lg p-1.5 text-muted hover:bg-muted-surface hover:text-ink transition-colors focus:outline-none cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            id={`btn-delete-${idPrefix}-${item.id}`}
                            onClick={() => setDeletingId(item.id)}
                            title={t.common.delete}
                            aria-label={t.common.delete}
                            className="rounded-lg p-1.5 text-muted hover:bg-danger-soft hover:text-danger-text transition-colors focus:outline-none cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-muted-surface border-t-2 border-line font-semibold text-ink text-sm">
                  <tr>
                    <td colSpan={4} className="py-3.5 px-6">
                      {config.totalLabel(filteredItems.length)}
                    </td>
                    <td className={`py-3.5 px-4 text-right ${config.textColor} font-bold text-base tabular-nums`}>
                      {config.sign}{currencySymbol}{convertFromBase(totalAmount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-6"></td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-line/70">
              <div className="px-4 py-2.5 bg-muted-surface/50 flex items-center justify-between">
                <label className="inline-flex items-center gap-2.5 text-xs font-medium text-muted cursor-pointer select-none min-h-[32px]">
                  <input
                    id={`checkbox-select-all-mobile-${idPrefix}`}
                    type="checkbox"
                    checked={allPageSelected}
                    onChange={toggleSelectPage}
                    className="h-4 w-4 rounded border-line text-brand-text focus:ring-brand/30 bg-input cursor-pointer accent-brand"
                  />
                  <span>{t.records.selectAll}</span>
                </label>
                {selectedIds.size > 0 && (
                  <span className="text-xs font-semibold text-brand-text">
                    {selectedIds.size} {t.records.selectedCount}
                  </span>
                )}
              </div>

              {paginatedItems.map((item) => {
                const isSelected = selectedIds.has(item.id);
                return (
                <div
                  key={item.id}
                  className={`p-4 space-y-2.5 transition-colors ${
                    isSelected ? 'bg-brand-soft' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="pt-0.5 flex-shrink-0">
                      <input
                        id={`checkbox-${idPrefix}-mobile-${item.id}`}
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectOne(item.id)}
                        aria-label={item.title}
                        className="h-4 w-4 rounded border-line text-brand-text focus:ring-brand/30 bg-input cursor-pointer accent-brand"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-ink text-sm break-words">{item.title}</p>
                      {item.note && (
                        <p className="text-xs text-muted mt-0.5 line-clamp-2 break-words">{item.note}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium ${config.badgeClass}`}>
                          {item.category}
                        </span>
                        {getWalletName(item.walletId) && (
                          <span className="text-[11px] font-medium bg-muted-surface text-muted px-1.5 py-0.5 rounded">
                            {getWalletName(item.walletId)}
                          </span>
                        )}
                        <span className="text-muted text-xs tabular-nums">{item.date}</span>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className={`font-bold ${config.textColor} text-base tabular-nums`}>
                        {config.sign}{currencySymbol}{convertFromBase(item.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1 border-t border-line/50">
                    <button
                      id={`btn-edit-${idPrefix}-mobile-${item.id}`}
                      onClick={() => openEditModal(item)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line text-xs font-medium text-ink hover:bg-muted-surface transition-colors cursor-pointer min-h-[36px]"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> {t.common.edit}
                    </button>
                    <button
                      id={`btn-delete-${idPrefix}-mobile-${item.id}`}
                      onClick={() => setDeletingId(item.id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-danger-border bg-danger-soft text-xs font-medium text-danger-text hover:opacity-90 transition-colors cursor-pointer min-h-[36px]"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> {t.common.delete}
                    </button>
                  </div>
                </div>
                );
              })}

              {/* Mobile Total Footer */}
              <div className="p-4 bg-muted-surface border-t-2 border-line flex items-center justify-between font-semibold text-sm">
                <span className="text-ink">{config.totalLabel(filteredItems.length)}</span>
                <span className={`${config.textColor} text-base font-bold tabular-nums`}>
                  {config.sign}{currencySymbol}{convertFromBase(totalAmount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Pagination Component */}
            <Pagination
              currentPage={currentPage}
              totalItems={sortedItems.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
              onItemsPerPageChange={setItemsPerPage}
              pageSizeOptions={[80, 160, 240]}
            />
          </>
        )}
      </div>

      {/* Slide-over / Modal Form */}
      <Modal
        id={`${idPrefix}-form-modal`}
        titleId={`${idPrefix}-form-modal-title`}
        title={editingId ? config.modalTitleEdit : config.modalTitleAdd}
        isOpen={isOpenForm}
        onClose={() => setIsOpenForm(false)}
        closeLabel={t.common.close}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          <Input
            id={`${idPrefix}-input-title`}
            label={t.common.title}
            type="text"
            required
            placeholder={config.placeholderTitle}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id={`${idPrefix}-input-amount`}
              label={`${t.common.amount} (${baseCurrencySymbol.trim()})`}
              type="number"
              step="0.01"
              required
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted mb-1.5">
                {t.common.category} *
              </label>
              <CustomSelect
                id={`${idPrefix}-input-category`}
                value={category}
                onChange={setCategory}
                placeholder={t.records.selectCategory}
                options={relevantCategories.map((cat) => ({
                  value: cat.name,
                  label: cat.name,
                }))}
              />
            </div>
          </div>

          {wallets.length > 0 && (
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted mb-1.5">
                {t.common.wallet} *
              </label>
              <CustomSelect
                id={`${idPrefix}-input-wallet`}
                value={walletId}
                onChange={setWalletId}
                options={wallets.map((w) => ({
                  value: w.id,
                  label: getWalletLabel(w.type, w.name),
                }))}
              />
            </div>
          )}

          <Input
            id={`${idPrefix}-input-date`}
            label={t.common.date}
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="cursor-pointer"
          />

          <Input
            id={`${idPrefix}-input-note`}
            label={t.common.note}
            type="text"
            maxLength={500}
            placeholder={t.records.notePlaceholder}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />

          <div className="flex gap-3 justify-end pt-4 border-t border-line/70">
            <Button
              id={`btn-cancel-${idPrefix}-form`}
              variant="outline"
              onClick={() => setIsOpenForm(false)}
              className="min-h-[44px] sm:min-h-0"
            >
              {t.common.cancel}
            </Button>
            <Button
              id={`btn-save-${idPrefix}-form`}
              type="submit"
              isLoading={isSubmitting}
              className="min-h-[44px] sm:min-h-0"
            >
              {isSubmitting ? t.common.saving : t.common.save}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirmation Dialog */}
      {deletingId && (
        <div id={`delete-${idPrefix}-confirm-modal`} className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-ink/40 dark:bg-black/60 backdrop-blur-xs animate-fade-in" onClick={() => setDeletingId(null)} />
          <div className="relative bg-card rounded-xl max-w-sm w-full p-6 border border-line flex flex-col items-center text-center gap-4 animate-in fade-in zoom-in-95 duration-150 shadow-lg">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-danger-soft text-danger-text">
              <AlertTriangle className="w-5 h-5" />
            </div>
            
            <div>
              <h3 className="text-base font-semibold text-ink">{config.deleteModalTitle}</h3>
              <p className="text-xs text-muted mt-1.5 leading-relaxed">
                {config.deleteModalDesc}
              </p>
            </div>

            <div className="flex gap-3 w-full justify-center mt-2">
              <Button
                id={`btn-delete-${idPrefix}-abort`}
                variant="outline"
                onClick={() => setDeletingId(null)}
                className="flex-1"
              >
                {t.common.cancel}
              </Button>
              <Button
                id={`btn-delete-${idPrefix}-confirm`}
                variant="danger"
                onClick={handleDeleteConfirm}
                className="flex-1"
              >
                {t.common.delete}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation Dialog */}
      {isBulkDeleteOpen && (
        <div id={`bulk-delete-${idPrefix}-confirm-modal`} className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-ink/40 dark:bg-black/60 backdrop-blur-xs animate-fade-in"
            onClick={() => !isBulkDeleting && setIsBulkDeleteOpen(false)}
          />
          <div className="relative bg-card rounded-xl max-w-sm w-full p-6 border border-line flex flex-col items-center text-center gap-4 animate-in fade-in zoom-in-95 duration-150 shadow-lg">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-danger-soft text-danger-text">
              <AlertTriangle className="w-5 h-5" />
            </div>

            <div>
              <h3 className="text-base font-semibold text-ink">
                {t.records.bulkDeleteConfirm}
              </h3>
              <p className="text-xs text-muted mt-1.5 leading-relaxed">
                {t.records.bulkDeleteDesc.replace('{count}', String(selectedIds.size))}
              </p>
            </div>

            <div className="flex gap-3 w-full justify-center mt-2">
              <Button
                id={`btn-bulk-delete-${idPrefix}-abort`}
                variant="outline"
                disabled={isBulkDeleting}
                onClick={() => setIsBulkDeleteOpen(false)}
                className="flex-1"
              >
                {t.common.cancel}
              </Button>
              <Button
                id={`btn-bulk-delete-${idPrefix}-confirm`}
                variant="danger"
                disabled={isBulkDeleting}
                isLoading={isBulkDeleting}
                onClick={handleBulkDeleteConfirm}
                className="flex-1"
              >
                {isBulkDeleting ? t.records.deleting : `${t.common.delete} (${selectedIds.size})`}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
