import { useState, useMemo } from 'react';
import { SavingsGoal, Wallet, getWalletLabel } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useCurrency } from '../contexts/CurrencyContext';
import {
  Button,
  Input,
  Select,
  Toggle,
  Modal,
  ConfirmDialog,
  Card,
  StatCard,
  Badge,
  PageHeader,
  EmptyState,
} from './ui';
import { Plus, Pencil, Trash2, Target, PiggyBank, CheckCircle2, Calendar, WalletCards } from 'lucide-react';

interface SavingsGoalManagerProps {
  goals: SavingsGoal[];
  wallets?: Wallet[];
  onAddGoal: (data: Omit<SavingsGoal, 'id' | 'createdAt'>) => Promise<void>;
  onEditGoal: (id: string, data: Partial<Omit<SavingsGoal, 'id' | 'createdAt'>>) => Promise<void>;
  onDeleteGoal: (id: string) => Promise<void>;
  onAddContribution: (
    id: string,
    addAmount: number,
    options?: { deductFromWallet?: boolean; walletId?: string }
  ) => Promise<void>;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
}

export default function SavingsGoalManager({
  goals,
  wallets = [],
  onAddGoal,
  onEditGoal,
  onDeleteGoal,
  onAddContribution,
  onShowToast,
}: SavingsGoalManagerProps) {
  const { t } = useLanguage();
  const { formatAmount, baseCurrencySymbol } = useCurrency();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [targetDate, setTargetDate] = useState('');
  const [walletId, setWalletId] = useState('');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [contributingGoal, setContributingGoal] = useState<SavingsGoal | null>(null);
  const [contributionAmount, setContributionAmount] = useState('');
  const [deductFromWallet, setDeductFromWallet] = useState(false);
  const [contributionWalletId, setContributionWalletId] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const totals = useMemo(() => {
    const totalSaved = goals.reduce((s, g) => s + (Number(g.currentAmount) || 0), 0);
    const totalTarget = goals.reduce((s, g) => s + (Number(g.targetAmount) || 0), 0);
    const pct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;
    return { totalSaved, totalTarget, pct };
  }, [goals]);

  const openAddModal = () => {
    setEditingGoal(null);
    setTitle('');
    setTargetAmount('');
    setCurrentAmount('0');
    setTargetDate('');
    setWalletId('');
    setNote('');
    setIsModalOpen(true);
  };

  const openEditModal = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setTitle(goal.title);
    setTargetAmount(String(goal.targetAmount));
    setCurrentAmount(String(goal.currentAmount));
    setTargetDate(goal.targetDate || '');
    setWalletId(goal.walletId || '');
    setNote(goal.note || '');
    setIsModalOpen(true);
  };

  const getWalletName = (id?: string) => {
    if (!id) return null;
    const found = wallets.find((w) => w.id === id);
    return found ? getWalletLabel(found.type, found.name) : null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetNum = parseFloat(targetAmount);
    const currentNum = parseFloat(currentAmount || '0');
    if (!title.trim() || isNaN(targetNum) || targetNum <= 0 || isNaN(currentNum) || currentNum < 0) {
      onShowToast(t.records.fillRequired, 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingGoal) {
        await onEditGoal(editingGoal.id, {
          title: title.trim(),
          targetAmount: targetNum,
          currentAmount: currentNum,
          targetDate: targetDate.trim(),
          walletId: walletId.trim(),
          note: note.trim(),
        });
        onShowToast(t.goals.editSuccess, 'success');
      } else {
        await onAddGoal({
          title: title.trim(),
          targetAmount: targetNum,
          currentAmount: currentNum,
          targetDate: targetDate.trim() || undefined,
          walletId: walletId.trim() || undefined,
          note: note.trim() || undefined,
        });
        onShowToast(t.goals.addSuccess, 'success');
      }
      setIsModalOpen(false);
    } catch {
      onShowToast(t.records.actionError, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleContribute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contributingGoal) return;
    const addNum = parseFloat(contributionAmount);
    if (isNaN(addNum) || addNum <= 0) {
      onShowToast(t.records.invalidAmount, 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      await onAddContribution(contributingGoal.id, addNum, {
        deductFromWallet,
        walletId: contributionWalletId || contributingGoal.walletId,
      });
      onShowToast(t.goals.contributionSuccess, 'success');
      setContributingGoal(null);
      setContributionAmount('');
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
      await onDeleteGoal(deletingId);
      onShowToast(t.goals.deleteSuccess, 'info');
      setDeletingId(null);
    } catch {
      onShowToast(t.records.actionError, 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const getDaysLeft = (dateStr?: string) => {
    if (!dateStr) return null;
    const today = new Date().toISOString().split('T')[0];
    const diff = Math.ceil((new Date(dateStr + 'T00:00:00').getTime() - new Date(today + 'T00:00:00').getTime()) / 86400000);
    return diff >= 0 ? diff : 0;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.goals.title}
        action={
          <Button
            id="btn-add-goal"
            size="sm"
            onClick={openAddModal}
            leftIcon={<Plus className="w-4 h-4" />}
            className="w-full sm:w-auto"
          >
            {t.goals.addGoal}
          </Button>
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label={t.goals.totalSaved}
          value={formatAmount(totals.totalSaved)}
          valueClassName="text-success-text"
        />
        <StatCard label={t.goals.totalTarget} value={formatAmount(totals.totalTarget)} />
        <StatCard
          label={t.goals.overallProgress}
          value={`${totals.pct}%`}
          valueClassName="text-brand-text"
        />
      </div>

      {/* Goals Grid */}
      {goals.length === 0 ? (
        <EmptyState
          icon={<Target className="w-6 h-6" />}
          title={t.goals.noGoals}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {goals.map((goal) => {
            const pct = goal.targetAmount > 0 ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100)) : 0;
            const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
            const isCompleted = goal.currentAmount >= goal.targetAmount;
            const daysLeft = getDaysLeft(goal.targetDate);

            return (
              <Card key={goal.id} padding="md" className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-bold text-ink truncate">{goal.title}</h3>
                      {getWalletName(goal.walletId) && (
                        <Badge variant="brand" shape="tag" bordered>
                          <WalletCards className="w-3 h-3" />
                          {getWalletName(goal.walletId)}
                        </Badge>
                      )}
                      {isCompleted && (
                        <Badge variant="success" shape="pill" bordered>
                          <CheckCircle2 className="w-3 h-3" />
                          {t.goals.completed}
                        </Badge>
                      )}
                    </div>
                    {goal.targetDate && (
                      <p className="mt-1 text-xs text-muted inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="w-3.5 h-3.5" />
                        {goal.targetDate} {daysLeft !== null && !isCompleted ? `(${daysLeft} ${t.goals.daysLeft})` : ''}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEditModal(goal)}
                      aria-label={t.common.edit}
                      className="hover:text-brand-text"
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeletingId(goal.id)}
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
                      className={`h-full rounded-full transition-all duration-300 ${
                        isCompleted ? 'bg-emerald-500' : 'bg-brand'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="font-semibold text-ink">
                      {formatAmount(goal.currentAmount)} / {formatAmount(goal.targetAmount)} ({pct}%)
                    </span>
                    <span className="text-muted">
                      {t.goals.remainingToSave}: <span className="font-semibold text-ink">{formatAmount(remaining)}</span>
                    </span>
                  </div>
                </div>

                {!isCompleted && (
                  <div className="pt-1">
                    <Button
                      variant="soft"
                      size="sm"
                      onClick={() => {
                        setContributingGoal(goal);
                        setContributionAmount('');
                        const defaultWId = goal.walletId || wallets[0]?.id || '';
                        setContributionWalletId(defaultWId);
                        setDeductFromWallet(Boolean(goal.walletId));
                      }}
                      leftIcon={<PiggyBank className="w-4 h-4" />}
                      className="w-full"
                    >
                      {t.goals.addContribution}
                    </Button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Add/Edit Goal Modal */}
      <Modal
        id="modal-goal-form"
        titleId="modal-goal-title"
        title={editingGoal ? t.goals.editGoal : t.goals.addGoal}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        closeLabel={t.common.cancel}
      >
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          <Input
            id="goal-title"
            label={t.goals.goalTitle}
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.goals.goalPlaceholder}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              id="goal-target-amount"
              label={`${t.goals.targetAmount} (${baseCurrencySymbol.trim()})`}
              type="number"
              step="any"
              min="1"
              required
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              placeholder="0"
            />
            <Input
              id="goal-current-amount"
              label={`${t.goals.currentAmount} (${baseCurrencySymbol.trim()})`}
              type="number"
              step="any"
              min="0"
              value={currentAmount}
              onChange={(e) => setCurrentAmount(e.target.value)}
              placeholder="0"
            />
          </div>

          <Input
            id="goal-target-date"
            label={t.goals.targetDate}
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
          />

          {wallets.length > 0 && (
            <Select
              id="goal-wallet"
              label={t.goals.linkedWallet}
              value={walletId}
              onChange={setWalletId}
              options={[
                { value: '', label: t.goals.noWallet },
                ...wallets.map((w) => ({
                  value: w.id,
                  label: getWalletLabel(w.type, w.name),
                })),
              ]}
            />
          )}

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

      {/* Contribution Modal */}
      <Modal
        id="modal-goal-contribution"
        titleId="modal-goal-contribution-title"
        title={t.goals.addContribution}
        isOpen={Boolean(contributingGoal)}
        onClose={() => setContributingGoal(null)}
        closeLabel={t.common.cancel}
        maxWidthClass="max-w-sm"
      >
        <form onSubmit={handleContribute} className="p-5 sm:p-6 space-y-4">
          {contributingGoal && (
            <p className="text-xs font-medium text-muted">{contributingGoal.title}</p>
          )}
          <Input
            id="goal-contribution-amount"
            label={`${t.goals.contributionAmount} (${baseCurrencySymbol.trim()})`}
            type="number"
            step="any"
            min="1"
            required
            value={contributionAmount}
            onChange={(e) => setContributionAmount(e.target.value)}
            placeholder="0"
          />
          {wallets.length > 0 && (
            <div className="space-y-3 pt-1">
              <Toggle
                id="toggle-goal-deduct-wallet"
                size="sm"
                checked={deductFromWallet}
                onChange={setDeductFromWallet}
                label={t.goals.deductFromWallet}
              />
              {deductFromWallet && (
                <Select
                  id="goal-contribution-wallet"
                  label={t.common.wallet}
                  value={contributionWalletId}
                  onChange={setContributionWalletId}
                  options={wallets.map((w) => ({
                    value: w.id,
                    label: getWalletLabel(w.type, w.name),
                  }))}
                />
              )}
            </div>
          )}
          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="outline" size="sm" onClick={() => setContributingGoal(null)}>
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
        id="delete-goal-confirm-modal"
        isOpen={Boolean(deletingId)}
        onClose={() => setDeletingId(null)}
        onConfirm={confirmDelete}
        title={t.goals.deleteConfirm}
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        isLoading={isDeleting}
      />
    </div>
  );
}
