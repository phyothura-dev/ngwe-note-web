import React, { useState, useEffect, useMemo } from 'react';
import { X, ArrowDownLeft, ArrowUpRight, Plus } from 'lucide-react';
import type { Category, Wallet, Income, Expense } from '../types';
import { getWalletLabel } from '../types';
import { getLocalDateString } from '../utils/finance';
import { useLanguage } from '../contexts/LanguageContext';
import { useCurrency } from '../contexts/CurrencyContext';
import { useScrollLock } from '../hooks/useScrollLock';
import { useFormDraft } from '../hooks/useFormDraft';
import CustomSelect from './CustomSelect';

interface QuickAddSheetProps {
  isOpen: boolean;
  initialType: 'income' | 'expense';
  onClose: () => void;
  categories: Category[];
  wallets: Wallet[];
  onAddIncome: (data: Omit<Income, 'id' | 'createdAt'>) => Promise<void>;
  onAddExpense: (data: Omit<Expense, 'id' | 'createdAt'>) => Promise<void>;
  onShowToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

const PRESET_AMOUNTS = [1000, 5000, 10000, 50000];

export default function QuickAddSheet({
  isOpen,
  initialType,
  onClose,
  categories,
  wallets,
  onAddIncome,
  onAddExpense,
  onShowToast,
}: QuickAddSheetProps) {
  const { language, t } = useLanguage();
  const { baseCurrencySymbol } = useCurrency();
  useScrollLock(isOpen);

  const [txType, setTxType] = useState<'income' | 'expense'>(initialType);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [walletId, setWalletId] = useState('');
  const [date, setDate] = useState(getLocalDateString());
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { loadDraft, saveDraft, clearDraft } = useFormDraft<{
    txType: 'income' | 'expense';
    title: string;
    amount: string;
    category: string;
    walletId: string;
    date: string;
  }>('quick-add');

  const relevantCategories = useMemo(
    () => categories.filter((c) => c.type === txType),
    [categories, txType]
  );

  useEffect(() => {
    if (isOpen) {
      const draft = loadDraft();
      if (draft && (draft.title.trim() || draft.amount.trim())) {
        setTxType(draft.txType || initialType);
        setTitle(draft.title || '');
        setAmount(draft.amount || '');
        setCategory(draft.category || '');
        setDate(draft.date || getLocalDateString());
        setWalletId(draft.walletId || wallets[0]?.id || '');
      } else {
        setTxType(initialType);
        setTitle('');
        setAmount('');
        setDate(getLocalDateString());
        setWalletId(wallets[0]?.id || '');
      }
    }
  }, [isOpen, initialType, wallets, loadDraft]);

  useEffect(() => {
    if (!isOpen) return;
    saveDraft(
      { txType, title, amount, category, walletId, date },
      Boolean(title.trim() || amount.trim())
    );
  }, [isOpen, txType, title, amount, category, walletId, date, saveDraft]);

  useEffect(() => {
    if (isOpen) {
      setCategory((prev) => {
        if (relevantCategories.some((c) => c.name === prev)) return prev;
        return relevantCategories[0]?.name || '';
      });
    }
  }, [isOpen, relevantCategories]);

  if (!isOpen) return null;

  const isIncome = txType === 'income';

  const handlePresetTap = (preset: number) => {
    const current = parseFloat(amount);
    const next = (isNaN(current) ? 0 : current) + preset;
    setAmount(String(next));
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

    setIsSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        amount: parsedAmount,
        category,
        walletId: walletId || undefined,
        date: date || getLocalDateString(),
      };
      if (isIncome) {
        await onAddIncome(payload);
      } else {
        await onAddExpense(payload);
      }
      clearDraft();
      onShowToast(t.records.addSuccess, 'success');
      onClose();
    } catch {
      onShowToast(t.records.actionError, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      id="quick-add-sheet-dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-add-sheet-title"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !isSubmitting) onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs overscroll-contain"
    >
      <div className="relative w-full sm:max-w-md bg-[#fffdfc] dark:bg-[#1f191b] rounded-t-3xl sm:rounded-2xl border-t sm:border border-[#ecdeda] dark:border-[#33292c] px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:p-6 shadow-2xl max-h-[90dvh] overflow-y-auto overscroll-contain animate-in fade-in duration-150">
        {/* Mobile Drag Handle */}
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700 sm:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h3 id="quick-add-sheet-title" className="text-base font-bold text-[#2b2024] dark:text-[#f5ece9]">
            {isIncome ? t.records.addIncome : t.records.addExpense}
          </h3>
          <button
            type="button"
            aria-label={t.common.close}
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Income / Expense Segmented Toggle */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#faf6f4] dark:bg-[#261f22] mb-4">
          <button
            type="button"
            onClick={() => setTxType('expense')}
            className={`flex items-center justify-center gap-1.5 min-h-[40px] rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              !isIncome
                ? 'bg-[#fffdfc] dark:bg-[#1f191b] text-rose-600 dark:text-rose-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <ArrowUpRight className="w-4 h-4" />
            <span>{t.transactions.expenseBadge}</span>
          </button>
          <button
            type="button"
            onClick={() => setTxType('income')}
            className={`flex items-center justify-center gap-1.5 min-h-[40px] rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              isIncome
                ? 'bg-[#fffdfc] dark:bg-[#1f191b] text-emerald-600 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <ArrowDownLeft className="w-4 h-4" />
            <span>{t.transactions.incomeBadge}</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* Amount + Preset Chips */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#716164] dark:text-[#b0a2a5] mb-1.5">
              {t.common.amount} ({baseCurrencySymbol.trim()}) *
            </label>
            <input
              id="quick-add-amount"
              type="number"
              inputMode="decimal"
              step="0.01"
              required
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="block w-full h-12 px-3.5 border border-[#ecdeda] dark:border-[#33292c] rounded-xl text-[#2b2024] dark:text-[#f5ece9] placeholder-slate-400 focus:outline-none focus:border-[#25867d] focus:ring-2 focus:ring-[#25867d]/30 text-lg font-bold tabular-nums bg-slate-50/50 dark:bg-slate-800/80 transition-all"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {PRESET_AMOUNTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handlePresetTap(preset)}
                  className="px-2.5 py-1 rounded-lg bg-[#faf6f4] dark:bg-[#261f22] hover:bg-[#e4eeea] dark:hover:bg-[#25867d]/30/50 text-slate-700 dark:text-slate-200 hover:text-[#25867d] dark:hover:text-[#4db6ac] text-xs font-semibold tabular-nums transition-colors cursor-pointer"
                >
                  +{preset.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#716164] dark:text-[#b0a2a5] mb-1.5">
              {t.common.title} *
            </label>
            <input
              id="quick-add-title"
              type="text"
              required
              placeholder={isIncome ? t.records.titlePlaceholderIncome : t.records.titlePlaceholderExpense}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="block w-full h-10 px-3.5 border border-[#ecdeda] dark:border-[#33292c] rounded-xl text-[#2b2024] dark:text-[#f5ece9] placeholder-slate-400 focus:outline-none focus:border-[#25867d] focus:ring-2 focus:ring-[#25867d]/30 text-sm bg-white dark:bg-slate-800 transition-all"
            />
          </div>

          {/* Category & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#716164] dark:text-[#b0a2a5] mb-1.5">
                {t.common.category} *
              </label>
              <CustomSelect
                id="quick-add-category"
                value={category}
                onChange={setCategory}
                placeholder={t.records.selectCategory}
                options={relevantCategories.map((c) => ({ value: c.name, label: c.name }))}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#716164] dark:text-[#b0a2a5] mb-1.5">
                {t.common.date} *
              </label>
              <input
                id="quick-add-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="block w-full h-10 px-3 border border-[#ecdeda] dark:border-[#33292c] rounded-xl text-[#2b2024] dark:text-[#f5ece9] focus:outline-none focus:border-[#25867d] focus:ring-2 focus:ring-[#25867d]/30 text-sm bg-white dark:bg-slate-800 cursor-pointer"
              />
            </div>
          </div>

          {/* Wallet */}
          {wallets.length > 0 && (
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#716164] dark:text-[#b0a2a5] mb-1.5">
                {t.common.wallet}
              </label>
              <CustomSelect
                id="quick-add-wallet"
                value={walletId}
                onChange={setWalletId}
                options={wallets.map((w) => ({
                  value: w.id,
                  label: getWalletLabel(w.type, w.name),
                }))}
              />
            </div>
          )}

          {/* Submit */}
          <button
            id="btn-quick-add-submit"
            type="submit"
            disabled={isSubmitting}
            className={`w-full min-h-[46px] mt-2 rounded-xl text-sm font-semibold text-white transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-sm ${
              isIncome
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-[#25867d] hover:bg-[#1d6b64]'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>{isSubmitting ? t.common.saving : (language === 'mm' ? 'မှတ်တမ်းတင်မည်' : t.common.save)}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
