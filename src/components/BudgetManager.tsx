import { useState, useMemo } from 'react';
import { Budget, Category, Expense } from '../types';
import { isDateInCurrentMonth } from '../utils/finance';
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
import { Plus, Pencil, Trash2, PieChart, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface BudgetManagerProps {
  budgets: Budget[];
  categories: Category[];
  expenses: Expense[];
  onAddBudget: (data: { category: string; monthlyLimit: number }) => Promise<void>;
  onEditBudget: (id: string, data: { category?: string; monthlyLimit?: number }) => Promise<void>;
  onDeleteBudget: (id: string) => Promise<void>;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
}

export default function BudgetManager({
  budgets,
  categories,
  expenses,
  onAddBudget,
  onEditBudget,
  onDeleteBudget,
  onShowToast,
}: BudgetManagerProps) {
  const { t } = useLanguage();
  const { formatAmount, baseCurrencySymbol } = useCurrency();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [category, setCategory] = useState('');
  const [monthlyLimit, setMonthlyLimit] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'expense'),
    [categories]
  );

  // Current month spending per category
  const spentByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    expenses.forEach((exp) => {
      if (isDateInCurrentMonth(exp.date)) {
        map[exp.category] = (map[exp.category] || 0) + (Number(exp.amount) || 0);
      }
    });
    return map;
  }, [expenses]);

  const budgetRows = useMemo(() => {
    return budgets
      .map((b) => {
        const spent = spentByCategory[b.category] || 0;
        const remaining = b.monthlyLimit - spent;
        const pct = b.monthlyLimit > 0 ? Math.round((spent / b.monthlyLimit) * 100) : 0;
        return { ...b, spent, remaining, pct };
      })
      .sort((a, b) => b.pct - a.pct);
  }, [budgets, spentByCategory]);

  const totals = useMemo(() => {
    const totalLimit = budgetRows.reduce((s, b) => s + b.monthlyLimit, 0);
    const totalSpent = budgetRows.reduce((s, b) => s + b.spent, 0);
    const remaining = totalLimit - totalSpent;
    const pct = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;
    return { totalLimit, totalSpent, remaining, pct };
  }, [budgetRows]);

  const availableCategories = useMemo(() => {
    const used = new Set(budgets.map((b) => b.category));
    return expenseCategories.filter((c) => !used.has(c.name) || editingBudget?.category === c.name);
  }, [expenseCategories, budgets, editingBudget]);

  const openAddModal = () => {
    setEditingBudget(null);
    setCategory(availableCategories[0]?.name || '');
    setMonthlyLimit('');
    setIsModalOpen(true);
  };

  const openEditModal = (b: Budget) => {
    setEditingBudget(b);
    setCategory(b.category);
    setMonthlyLimit(String(b.monthlyLimit));
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const limitNum = parseFloat(monthlyLimit);
    if (!category || isNaN(limitNum) || limitNum <= 0) {
      onShowToast(t.records.invalidAmount, 'error');
      return;
    }

    if (!editingBudget && budgets.some((b) => b.category === category)) {
      onShowToast(t.budgets.duplicateCategory, 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingBudget) {
        await onEditBudget(editingBudget.id, { category, monthlyLimit: limitNum });
        onShowToast(t.budgets.editSuccess, 'success');
      } else {
        await onAddBudget({ category, monthlyLimit: limitNum });
        onShowToast(t.budgets.addSuccess, 'success');
      }
      setIsModalOpen(false);
    } catch {
      onShowToast(t.records.actionError, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deletingId) return;
    setIsDeleting(true);
    try {
      await onDeleteBudget(deletingId);
      onShowToast(t.budgets.deleteSuccess, 'info');
      setDeletingId(null);
    } catch {
      onShowToast(t.records.actionError, 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Add Button */}
      <PageHeader
        title={t.budgets.title}
        action={
          <Button
            id="btn-add-budget"
            size="sm"
            onClick={openAddModal}
            disabled={availableCategories.length === 0 && !editingBudget}
            leftIcon={<Plus className="w-4 h-4" />}
            className="w-full sm:w-auto"
          >
            {t.budgets.addBudget}
          </Button>
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label={t.budgets.totalBudget} value={formatAmount(totals.totalLimit)} />
        <StatCard
          label={t.budgets.totalSpent}
          value={formatAmount(totals.totalSpent)}
          valueClassName="text-danger-text"
        />
        <StatCard
          label={t.budgets.remaining}
          value={formatAmount(Math.abs(totals.remaining))}
          valueClassName={totals.remaining < 0 ? 'text-danger-text' : 'text-success-text'}
        />
      </div>

      {/* Budget Cards Grid */}
      {budgetRows.length === 0 ? (
        <EmptyState
          icon={<PieChart className="w-6 h-6" />}
          title={t.budgets.noBudgets}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {budgetRows.map((b) => {
            const isOver = b.spent > b.monthlyLimit;
            const isNear = !isOver && b.pct >= 75;
            const barColor = isOver ? 'bg-danger' : isNear ? 'bg-amber-500' : 'bg-emerald-500';
            const badgeVariant = isOver ? 'danger' : isNear ? 'warning' : 'success';

            return (
              <Card key={b.id} padding="md" className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-bold text-ink">{b.category}</h3>
                      <Badge variant={badgeVariant} shape="pill" bordered>
                        {isOver ? <AlertTriangle className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                        {isOver ? t.budgets.overBudget : isNear ? t.budgets.nearLimit : t.budgets.onTrack}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {t.budgets.monthlyLimit}:{' '}
                      <span className="font-semibold text-ink tabular-nums">{formatAmount(b.monthlyLimit)}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEditModal(b)}
                      aria-label={t.common.edit}
                      className="hover:text-brand-text"
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeletingId(b.id)}
                      aria-label={t.common.delete}
                      className="hover:text-danger-text"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="h-2.5 w-full rounded-full bg-muted-surface overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${Math.min(100, b.pct)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="text-muted font-medium">
                      {t.budgets.spentThisMonth}: <span className="font-bold text-ink">{formatAmount(b.spent)}</span> ({b.pct}%)
                    </span>
                    <span className={`font-semibold ${isOver ? 'text-danger-text' : 'text-success-text'}`}>
                      {isOver ? `-${formatAmount(Math.abs(b.remaining))}` : formatAmount(b.remaining)}
                    </span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        id="modal-budget-form"
        titleId="modal-budget-title"
        title={editingBudget ? t.budgets.editBudget : t.budgets.addBudget}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        closeLabel={t.common.cancel}
      >
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          <Select
            id="budget-category"
            label={t.common.category}
            required
            value={category}
            onChange={setCategory}
            disabled={!!editingBudget}
            options={availableCategories.map((c) => ({ value: c.name, label: c.name }))}
          />

          <Input
            id="budget-monthly-limit"
            label={`${t.budgets.monthlyLimit} (${baseCurrencySymbol.trim()})`}
            type="number"
            step="any"
            min="1"
            required
            placeholder="0"
            value={monthlyLimit}
            onChange={(e) => setMonthlyLimit(e.target.value)}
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
        id="delete-budget-confirm-modal"
        isOpen={Boolean(deletingId)}
        onClose={() => setDeletingId(null)}
        onConfirm={confirmDelete}
        title={t.budgets.deleteConfirm}
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        isLoading={isDeleting}
      />
    </div>
  );
}
