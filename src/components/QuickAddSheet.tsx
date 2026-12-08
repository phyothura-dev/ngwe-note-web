import React, { useState, useEffect, useMemo } from 'react';
import { X, ArrowDownLeft, ArrowUpRight, Plus } from 'lucide-react';
import type { Category, Wallet, Income, Expense } from '../types';
import { getWalletLabel } from '../types';
import { getLocalDateString } from '../utils/finance';
import { useLanguage } from '../contexts/LanguageContext';
import { useCurrency } from '../contexts/CurrencyContext';
import { useScrollLock } from '../hooks/useScrollLock';
import { useFormDraft } from '../hooks/useFormDraft';
import { Input, Button } from './ui';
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
  const [date, setDate] = useState(() => getLocalDateString());
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { loadDraft, saveDraft, clearDraft } = useFormDraft<{
    txType: 'income' | 'expense';
    title: string;
    amount: string;
    category: string;
    walletId: string;
    date: string;
    note: string;
  }>('quick-add');

  const relevantCategories = useMemo(
    () => categories.filter((c) => c.type === txType),
    [categories, txType]
  );

  useEffect(() => {
    if (isOpen) {
      const draft = loadDraft();
      if (draft && (draft.title.trim() || draft.amount.trim() || draft.note?.trim())) {
        setTxType(draft.txType || initialType);
        setTitle(draft.title || '');
        setAmount(draft.amount || '');
        setCategory(draft.category || '');
        setDate(draft.date || getLocalDateString());
        setWalletId(draft.walletId || wallets[0]?.id || '');
        setNote(draft.note || '');
      } else {
        setTxType(initialType);
        setTitle('');
        setAmount('');
        setDate(getLocalDateString());
        setWalletId(wallets[0]?.id || '');
        setNote('');
      }
    }
  }, [isOpen, initialType, wallets, loadDraft]);

  useEffect(() => {
    if (!isOpen) return;
    saveDraft(
      { txType, title, amount, category, walletId, date, note },
      Boolean(title.trim() || amount.trim() || note.trim())
    );
  }, [isOpen, txType, title, amount, category, walletId, date, note, saveDraft]);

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
      const trimmedNote = note.trim();
      const payload = {
        title: title.trim(),
        amount: parsedAmount,
        category,
        ...(walletId ? { walletId } : {}),
        ...(trimmedNote ? { note: trimmedNote } : {}),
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/40 dark:bg-black/60 backdrop-blur-xs overscroll-contain"
    >
      <div className="relative w-full sm:max-w-md bg-card rounded-t-3xl sm:rounded-2xl border-t sm:border border-line px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:p-6 shadow-2xl max-h-[90dvh] overflow-y-auto overscroll-contain animate-in fade-in duration-150">
        {/* Mobile Drag Handle */}
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line sm:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h3 id="quick-add-sheet-title" className="text-base font-bold text-ink">
            {isIncome ? t.records.addIncome : t.records.addExpense}
          </h3>
          <button
            type="button"
            aria-label={t.common.close}
            onClick={onClose}
            className="p-2 rounded-xl text-muted hover:text-ink hover:bg-muted-surface transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Income / Expense Segmented Toggle */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-muted-surface mb-4">
          <button
            type="button"
            onClick={() => setTxType('expense')}
            className={`flex items-center justify-center gap-1.5 min-h-[40px] rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              !isIncome
                ? 'bg-card text-danger-text shadow-xs'
                : 'text-muted'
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
                ? 'bg-card text-success-text shadow-xs'
                : 'text-muted'
            }`}
          >
            <ArrowDownLeft className="w-4 h-4" />
            <span>{t.transactions.incomeBadge}</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* Amount + Preset Chips */}
          <div>
            <Input
              id="quick-add-amount"
              label={`${t.common.amount} (${baseCurrencySymbol.trim()})`}
              type="number"
              inputMode="decimal"
              step="0.01"
              required
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="h-12 rounded-xl text-lg font-bold"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {PRESET_AMOUNTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handlePresetTap(preset)}
                  className="px-2.5 py-1 rounded-lg bg-muted-surface hover:bg-brand-soft text-ink hover:text-brand-text text-xs font-semibold tabular-nums transition-colors cursor-pointer"
                >
                  +{preset.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          {/* Title */}
          <Input
            id="quick-add-title"
            label={t.common.title}
            type="text"
            required
            placeholder={isIncome ? t.records.titlePlaceholderIncome : t.records.titlePlaceholderExpense}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-xl"
          />

          {/* Category & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted mb-1.5">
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

            <Input
              id="quick-add-date"
              label={t.common.date}
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-xl cursor-pointer"
            />
          </div>

          {/* Wallet */}
          {wallets.length > 0 && (
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted mb-1.5">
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

          {/* Note */}
          <Input
            id="quick-add-note"
            label={t.common.note}
            type="text"
            maxLength={500}
            placeholder={t.records.notePlaceholder}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="rounded-xl"
          />

          {/* Submit */}
          <Button
            id="btn-quick-add-submit"
            type="submit"
            isLoading={isSubmitting}
            leftIcon={<Plus className="w-4 h-4" />}
            className={`w-full min-h-[46px] mt-2 rounded-xl shadow-sm ${
              isIncome ? 'bg-emerald-600 hover:bg-emerald-700' : ''
            }`}
          >
            {isSubmitting ? t.common.saving : (language === 'mm' ? 'မှတ်တမ်းတင်မည်' : t.common.save)}
          </Button>
        </form>
      </div>
    </div>
  );
}
