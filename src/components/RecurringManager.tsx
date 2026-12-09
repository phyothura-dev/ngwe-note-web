import { useState, useMemo } from 'react';
import { RecurringTransaction, RecurringFrequency, Category, Wallet, getWalletLabel } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useCurrency } from '../contexts/CurrencyContext';
import {
  Button,
  Input,
  Select,
  Modal,
  ConfirmDialog,
  Card,
  StatCard,
  Badge,
  PageHeader,
  EmptyState,
} from './ui';
import { Plus, Pencil, Trash2, Repeat, Play, Pause, CheckCircle2, CalendarClock, CheckCheck } from 'lucide-react';

interface RecurringManagerProps {
  recurring: RecurringTransaction[];
  categories: Category[];
  wallets: Wallet[];
  onAddRecurring: (data: Omit<RecurringTransaction, 'id' | 'createdAt'>) => Promise<void>;
  onEditRecurring: (id: string, data: Partial<Omit<RecurringTransaction, 'id' | 'createdAt'>>) => Promise<void>;
  onDeleteRecurring: (id: string) => Promise<void>;
  onRecordRecurringNow: (item: RecurringTransaction) => Promise<void>;
  onRecordAllDueRecurring?: (items: RecurringTransaction[]) => Promise<void>;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
}

export default function RecurringManager({
  recurring,
  categories,
  wallets,
  onAddRecurring,
  onEditRecurring,
  onDeleteRecurring,
  onRecordRecurringNow,
  onRecordAllDueRecurring,
  onShowToast,
}: RecurringManagerProps) {
  const { t } = useLanguage();
  const { formatAmount, baseCurrencySymbol } = useCurrency();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<RecurringTransaction | null>(null);
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [walletId, setWalletId] = useState('');
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [nextDueDate, setNextDueDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [recordingId, setRecordingId] = useState<string | null>(null);
  const [isRecordingAll, setIsRecordingAll] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const relevantCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  const sortedItems = useMemo(() => {
    return [...recurring].sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate));
  }, [recurring]);

  const summary = useMemo(() => {
    let monthlyBills = 0;
    let monthlyIncome = 0;
    let activeCount = 0;

    recurring.forEach((item) => {
      if (!item.isActive) return;
      activeCount++;
      const monthlyEquivalent =
        item.frequency === 'weekly'
          ? item.amount * 4.33
          : item.frequency === 'yearly'
          ? item.amount / 12
          : item.amount;

      if (item.type === 'expense') monthlyBills += monthlyEquivalent;
      else monthlyIncome += monthlyEquivalent;
    });

    return { monthlyBills, monthlyIncome, activeCount };
  }, [recurring]);

  const dueItems = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return recurring.filter((item) => item.isActive && item.nextDueDate && item.nextDueDate <= today);
  }, [recurring]);

  const handleRecordAllDue = async () => {
    if (!onRecordAllDueRecurring || dueItems.length === 0) return;
    setIsRecordingAll(true);
    try {
      const count = dueItems.length;
      await onRecordAllDueRecurring(dueItems);
      onShowToast(t.recurring.recordAllSuccess.replace('{count}', String(count)), 'success');
    } catch {
      onShowToast(t.records.actionError, 'error');
    } finally {
      setIsRecordingAll(false);
    }
  };

  const getDueStatus = (dateStr: string) => {
    const today = new Date().toISOString().split('T')[0];
    if (dateStr < today) return { label: t.recurring.overdue, cls: 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900' };
    if (dateStr === today) return { label: t.recurring.dueToday, cls: 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900' };
    const diffDays = Math.ceil((new Date(dateStr + 'T00:00:00').getTime() - new Date(today + 'T00:00:00').getTime()) / 86400000);
    if (diffDays <= 7) return { label: t.recurring.dueSoon, cls: 'bg-brand-soft text-brand-text border-brand-border' };
    return null;
  };

  const getFrequencyLabel = (freq: RecurringFrequency) => {
    if (freq === 'weekly') return t.recurring.weekly;
    if (freq === 'yearly') return t.recurring.yearly;
    return t.recurring.monthly;
  };

  const getWalletName = (id: string) => {
    const found = wallets.find((w) => w.id === id) || wallets[0];
    return found ? getWalletLabel(found.type, found.name) : '-';
  };

  const openAddModal = () => {
    setEditingItem(null);
    setType('expense');
    setTitle('');
    setAmount('');
    const expCats = categories.filter((c) => c.type === 'expense');
    setCategory(expCats[0]?.name || '');
    setWalletId(wallets[0]?.id || '');
    setFrequency('monthly');
    setNextDueDate(new Date().toISOString().split('T')[0]);
    setNote('');
    setIsModalOpen(true);
  };

  const openEditModal = (item: RecurringTransaction) => {
    setEditingItem(item);
    setType(item.type);
    setTitle(item.title);
    setAmount(String(item.amount));
    setCategory(item.category);
    setWalletId(item.walletId);
    setFrequency(item.frequency);
    setNextDueDate(item.nextDueDate);
    setNote(item.note || '');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (!title.trim() || isNaN(numAmount) || numAmount <= 0 || !category || !nextDueDate) {
      onShowToast(t.records.fillRequired, 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingItem) {
        await onEditRecurring(editingItem.id, {
          type,
          title: title.trim(),
          amount: numAmount,
          category,
          walletId: walletId || wallets[0]?.id || '',
          frequency,
          nextDueDate,
          note: note.trim(),
        });
        onShowToast(t.recurring.editSuccess, 'success');
      } else {
        await onAddRecurring({
          type,
          title: title.trim(),
          amount: numAmount,
          category,
          walletId: walletId || wallets[0]?.id || '',
          frequency,
          nextDueDate,
          isActive: true,
          note: note.trim(),
        });
        onShowToast(t.recurring.addSuccess, 'success');
      }
      setIsModalOpen(false);
    } catch {
      onShowToast(t.records.actionError, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRecordNow = async (item: RecurringTransaction) => {
    setRecordingId(item.id);
    try {
      await onRecordRecurringNow(item);
      onShowToast(t.recurring.recordedSuccess, 'success');
    } catch {
      onShowToast(t.records.actionError, 'error');
    } finally {
      setRecordingId(null);
    }
  };

  const handleToggleActive = async (item: RecurringTransaction) => {
    try {
      await onEditRecurring(item.id, { isActive: !item.isActive });
    } catch {
      onShowToast(t.records.actionError, 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deletingId) return;
    setIsDeleting(true);
    try {
      await onDeleteRecurring(deletingId);
      onShowToast(t.recurring.deleteSuccess, 'info');
      setDeletingId(null);
    } catch {
      onShowToast(t.records.actionError, 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.recurring.title}
        action={
          <Button
            id="btn-add-recurring"
            size="sm"
            onClick={openAddModal}
            leftIcon={<Plus className="w-4 h-4" />}
            className="w-full sm:w-auto"
          >
            {t.recurring.addRecurring}
          </Button>
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label={t.recurring.monthlyIncome}
          value={`+${formatAmount(summary.monthlyIncome)}`}
          valueClassName="text-success-text"
        />
        <StatCard
          label={t.recurring.monthlyBills}
          value={`-${formatAmount(summary.monthlyBills)}`}
          valueClassName="text-danger-text"
        />
        <StatCard label={t.recurring.activeCount} value={summary.activeCount} />
      </div>

      {/* Due Items Batch Banner */}
      {dueItems.length > 0 && onRecordAllDueRecurring && (
        <div
          id="recurring-due-banner"
          className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
        >
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 flex items-center justify-center flex-shrink-0">
              <Repeat className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-ink">
                {t.recurring.dueBannerTitle.replace('{count}', String(dueItems.length))}
              </p>
              <p className="text-xs text-muted mt-0.5">{t.recurring.dueBannerDesc}</p>
            </div>
          </div>
          <Button
            id="btn-recurring-record-all-due"
            size="sm"
            isLoading={isRecordingAll}
            onClick={handleRecordAllDue}
            leftIcon={<CheckCheck className="w-4 h-4" />}
            className="flex-shrink-0"
          >
            {isRecordingAll ? t.common.saving : t.recurring.recordAllDue}
          </Button>
        </div>
      )}

      {/* List */}
      {sortedItems.length === 0 ? (
        <EmptyState
          icon={<Repeat className="w-6 h-6" />}
          title={t.recurring.noRecurring}
        />
      ) : (
        <div className="space-y-3">
          {sortedItems.map((item) => {
            const dueBadge = item.isActive ? getDueStatus(item.nextDueDate) : null;
            return (
              <Card
                key={item.id}
                padding="none"
                className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  !item.isActive ? 'opacity-60' : ''
                }`}
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant={item.type === 'income' ? 'success' : 'danger'} shape="tag">
                      {item.type === 'income' ? t.dashboard.incomeLabel : t.dashboard.expenseLabel}
                    </Badge>
                    <h3 className="text-sm font-bold text-ink truncate">{item.title}</h3>
                    <Badge variant="neutral" shape="tag">
                      {getFrequencyLabel(item.frequency)}
                    </Badge>
                    {!item.isActive && (
                      <Badge variant="neutral" shape="tag">
                        {t.recurring.paused}
                      </Badge>
                    )}
                    {dueBadge && (
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${dueBadge.cls}`}>
                        {dueBadge.label}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted flex-wrap">
                    <span>{item.category}</span>
                    <span className="hidden sm:inline">•</span>
                    <span>{getWalletName(item.walletId)}</span>
                    <span className="hidden sm:inline">•</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <CalendarClock className="w-3.5 h-3.5" />
                      {item.nextDueDate}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 flex-shrink-0">
                  <span
                    className={`text-base font-bold tabular-nums ${
                      item.type === 'income' ? 'text-success-text' : 'text-danger-text'
                    }`}
                  >
                    {item.type === 'income' ? '+' : '-'}
                    {formatAmount(item.amount)}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {item.isActive && (
                      <Button
                        variant="soft"
                        size="sm"
                        onClick={() => handleRecordNow(item)}
                        disabled={recordingId === item.id}
                        isLoading={recordingId === item.id}
                        leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                        className="h-8 px-3"
                      >
                        {t.recurring.recordNow}
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleToggleActive(item)}
                      title={item.isActive ? t.recurring.pause : t.recurring.resume}
                      aria-label={item.isActive ? t.recurring.pause : t.recurring.resume}
                      className="hover:text-ink"
                    >
                      {item.isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEditModal(item)}
                      aria-label={t.common.edit}
                      className="hover:text-brand-text"
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeletingId(item.id)}
                      aria-label={t.common.delete}
                      className="hover:text-danger-text"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        id="modal-recurring-form"
        titleId="modal-recurring-title"
        title={editingItem ? t.recurring.editRecurring : t.recurring.addRecurring}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        closeLabel={t.common.cancel}
      >
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          {/* Type Toggle */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-muted-surface">
            <button
              type="button"
              onClick={() => {
                setType('expense');
                const first = categories.find((c) => c.type === 'expense');
                if (first) setCategory(first.name);
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                type === 'expense'
                  ? 'bg-card text-danger-text shadow-2xs'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {t.dashboard.expenseLabel}
            </button>
            <button
              type="button"
              onClick={() => {
                setType('income');
                const first = categories.find((c) => c.type === 'income');
                if (first) setCategory(first.name);
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                type === 'income'
                  ? 'bg-card text-success-text shadow-2xs'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {t.dashboard.incomeLabel}
            </button>
          </div>

          <Input
            id="recurring-title"
            label={t.common.title}
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={type === 'income' ? t.records.titlePlaceholderIncome : t.records.titlePlaceholderExpense}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              id="recurring-amount"
              label={`${t.common.amount} (${baseCurrencySymbol.trim()})`}
              type="number"
              step="any"
              min="1"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
            />
            <Select
              id="recurring-category"
              label={t.common.category}
              required
              value={category}
              onChange={setCategory}
              options={relevantCategories.map((c) => ({ value: c.name, label: c.name }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Select
              id="recurring-frequency"
              label={t.recurring.frequency}
              required
              value={frequency}
              onChange={(val) => setFrequency(val as RecurringFrequency)}
              options={[
                { value: 'weekly', label: t.recurring.weekly },
                { value: 'monthly', label: t.recurring.monthly },
                { value: 'yearly', label: t.recurring.yearly },
              ]}
            />
            <Input
              id="recurring-next-due"
              label={t.recurring.nextDueDate}
              type="date"
              required
              value={nextDueDate}
              onChange={(e) => setNextDueDate(e.target.value)}
            />
          </div>

          {wallets.length > 0 && (
            <Select
              id="recurring-wallet"
              label={t.common.wallet}
              required
              value={walletId}
              onChange={setWalletId}
              options={wallets.map((w) => ({ value: w.id, label: getWalletLabel(w.type, w.name) }))}
            />
          )}

          <Input
            id="recurring-note"
            label={t.common.note}
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t.records.notePlaceholder}
          />

          <div className="flex justify-end gap-2.5 pt-3 border-t border-line/70">
            <Button variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button type="submit" size="sm" isLoading={isSubmitting}>
              {isSubmitting ? t.common.saving : t.common.save}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        id="delete-recurring-confirm-modal"
        isOpen={Boolean(deletingId)}
        onClose={() => setDeletingId(null)}
        onConfirm={confirmDelete}
        title={t.recurring.deleteConfirm}
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        isLoading={isDeleting}
      />
    </div>
  );
}
