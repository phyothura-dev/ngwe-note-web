import React, { useState, useMemo } from 'react';
import {
  Smartphone,
  Building2,
  Wallet as WalletIcon,
  Banknote,
  Coins,
  Plus,
  Edit3,
  Trash2,
  ArrowRightLeft,
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { Wallet, WalletType, Income, Expense, Transfer, Loan, getWalletLabel, WALLET_TYPE_LABELS } from '../types';
import { calculateWalletBalances } from '../utils/finance';
import TransferModal from './TransferModal';
import { useLanguage } from '../contexts/LanguageContext';
import { useCurrency } from '../contexts/CurrencyContext';
import { Button, Input, Select, Modal, ConfirmDialog, Card, Badge } from './ui';

interface WalletManagerProps {
  wallets: Wallet[];
  incomes: Income[];
  expenses: Expense[];
  transfers?: Transfer[];
  loans?: Loan[];
  onAddWallet: (data: Omit<Wallet, 'id' | 'createdAt'>) => Promise<void>;
  onEditWallet: (id: string, data: Partial<Wallet>) => Promise<void>;
  onDeleteWallet: (id: string) => Promise<void>;
  onAddTransfer?: (data: Omit<Transfer, 'id' | 'createdAt'>) => Promise<void>;
  onDeleteTransfer?: (id: string) => Promise<void>;
  onShowToast: (message: string, type: 'success' | 'error' | 'info') => void;
  currencySymbol?: string;
}

export const SUPPORTED_WALLET_TYPES: { id: WalletType; label: string }[] = [
  { id: 'cash', label: 'ငွေသား' },
  { id: 'kbz_pay', label: 'KBZPay' },
  { id: 'wave_pay', label: 'WavePay' },
  { id: 'aya_pay', label: 'AYA Pay' },
  { id: 'cb_pay', label: 'CBPay' },
  { id: 'uab_pay', label: 'UAB Pay' },
  { id: 'kbz_bank', label: 'KBZ Banking' },
  { id: 'aya_bank', label: 'AYA Banking' },
  { id: 'cb_bank', label: 'CB Banking' },
  { id: 'uab_bank', label: 'UAB Banking' },
  { id: 'yoma_bank', label: 'Yoma Bank' },
  { id: 'mab_bank', label: 'MAB Bank' },
  { id: 'a_bank', label: 'A Bank' },
  { id: 'mcb_bank', label: 'MCB Bank' },
  { id: 'custom', label: 'အခြား' },
];

export function getWalletIcon(type: string) {
  switch (type) {
    case 'cash':
      return Banknote;
    case 'kbz_pay':
    case 'wave_pay':
    case 'cb_pay':
    case 'aya_pay':
    case 'uab_pay':
      return Smartphone;
    case 'kbz_bank':
    case 'aya_bank':
    case 'cb_bank':
    case 'uab_bank':
    case 'yoma_bank':
    case 'mab_bank':
    case 'a_bank':
    case 'mcb_bank':
      return Building2;
    case 'custom':
      return Coins;
    default:
      return WalletIcon;
  }
}

export function getWalletTypeLabel(type: string, fallbackName?: string) {
  return getWalletLabel(type, fallbackName);
}

export default function WalletManager({
  wallets,
  incomes,
  expenses,
  transfers = [],
  loans = [],
  onAddWallet,
  onEditWallet,
  onDeleteWallet,
  onAddTransfer,
  onDeleteTransfer,
  onShowToast,
  currencySymbol: _currencySymbolProp
}: WalletManagerProps) {
  const { language, t } = useLanguage();
  const { currencySymbol, baseCurrencySymbol, convertFromBase } = useCurrency();
  // wallet modal state
  const [isOpenModal, setIsOpenModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // form fields
  const [type, setType] = useState<WalletType>('cash');
  const [walletName, setWalletName] = useState('');
  const [initialBalance, setInitialBalance] = useState('0');

  // transfer modal state
  const [isOpenTransferModal, setIsOpenTransferModal] = useState(false);
  const [selectedTransferFromId, setSelectedTransferFromId] = useState<string | undefined>(undefined);
  const [deletingTransferId, setDeletingTransferId] = useState<string | null>(null);

  const getWalletNameById = (id: string) => {
    const found = wallets.find((w) => w.id === id);
    if (!found) return t.common.unknown;
    return getWalletLabel(found.type, found.name);
  };

  // wallet balances
  const walletStats = useMemo(() => {
    return calculateWalletBalances(wallets, incomes, expenses, transfers, loans);
  }, [wallets, incomes, expenses, transfers, loans]);

  const totalAssets = useMemo(() => {
    return walletStats.reduce((sum, w) => sum + w.currentBalance, 0);
  }, [walletStats]);

  // sort transfers
  const sortedTransfers = useMemo(() => {
    return [...transfers].sort((a, b) => {
      const d = new Date(b.date).getTime() - new Date(a.date).getTime();
      if (d !== 0) return d;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [transfers]);

  // unused wallet types
  const unusedTypes = useMemo(() => {
    const used = wallets.map((w) => w.type);
    return SUPPORTED_WALLET_TYPES.filter((t) => t.id === 'custom' || !used.includes(t.id));
  }, [wallets]);

  const openAddModal = () => {
    if (unusedTypes.length === 0) {
      onShowToast('ပိုက်ဆံအိတ် အမျိုးအစား အားလုံး ထည့်သွင်းပြီးဖြစ်ပါသည်။', 'info');
      return;
    }
    setType(unusedTypes[0]?.id || 'cash');
    setWalletName('');
    setInitialBalance('0');
    setEditingId(null);
    setIsOpenModal(true);
  };

  const openEditModal = (w: Wallet) => {
    setType(w.type);
    setWalletName(w.name || '');
    setInitialBalance((w.initialBalance || 0).toString());
    setEditingId(w.id);
    setIsOpenModal(true);
  };

  const openTransferModal = (defaultFromId?: string) => {
    setSelectedTransferFromId(defaultFromId);
    setIsOpenTransferModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsedInitial = parseFloat(initialBalance);
    if (isNaN(parsedInitial) || parsedInitial < 0) {
      onShowToast('စတင်လက်ကျန်ငွေသည် သုည သို့မဟုတ် အပေါင်းကိန်း ဖြစ်ရပါမည်။', 'error');
      return;
    }

    if (!editingId && type !== 'custom' && wallets.some((w) => w.type === type)) {
      onShowToast('ဤပိုက်ဆံအိတ် အမျိုးအစား ထည့်သွင်းပြီးဖြစ်ပါသည်။', 'error');
      return;
    }

    const trimmedName = type === 'custom' ? walletName.trim() : '';
    if (type === 'custom' && !trimmedName) {
      onShowToast('အခြား ပိုက်ဆံအိတ်အတွက် အမည်ထည့်သွင်းပေးပါ။', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingId) {
        await onEditWallet(editingId, {
          initialBalance: parsedInitial,
          ...(type === 'custom' ? { name: trimmedName } : {}),
        });
        onShowToast(t.wallets.editSuccess, 'success');
      } else {
        await onAddWallet({
          type,
          initialBalance: parsedInitial,
          ...(type === 'custom' ? { name: trimmedName } : {}),
        });
        onShowToast(t.wallets.addSuccess, 'success');
      }
      setIsOpenModal(false);
    } catch {
      onShowToast(t.records.actionError, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    if (wallets.length <= 1) {
      onShowToast('အနည်းဆုံး ပိုက်ဆံအိတ်တစ်ခု ရှိရပါမည်။', 'error');
      setDeletingId(null);
      return;
    }

    setIsSubmitting(true);
    try {
      await onDeleteWallet(deletingId);
      onShowToast(t.wallets.deleteSuccess, 'info');
      setDeletingId(null);
    } catch {
      onShowToast(t.records.actionError, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTransferConfirm = async () => {
    if (!deletingTransferId || !onDeleteTransfer) return;
    setIsSubmitting(true);
    try {
      await onDeleteTransfer(deletingTransferId);
      onShowToast('ငွေလွှဲမှတ်တမ်းကို ဖျက်ပြီးပါပြီ။', 'info');
      setDeletingTransferId(null);
    } catch {
      onShowToast('ဖျက်ပစ်ခြင်း မအောင်မြင်ပါ။', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* overview card */}
      <div className="bg-gradient-to-br from-[#164a45] via-[#1d6b64] to-[#2b2024] text-white rounded-2xl p-5 sm:p-7 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#e4eeea]">
              {t.wallets.totalBalanceAll}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold mt-1 tracking-tight">
              {currencySymbol}{convertFromBase(totalAssets).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h2>
            <p className="text-xs text-[#e4eeea]/80 mt-1">
              {wallets.length} {language === 'mm' ? 'ခု' : 'wallets'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {wallets.length >= 2 && onAddTransfer && (
              <button
                id="btn-transfer-top"
                onClick={() => openTransferModal()}
                className="flex items-center justify-center gap-2 bg-[#1d6b64]/80 hover:bg-brand-hover text-white font-semibold px-4 py-2.5 rounded-xl border border-[#4db6ac]/35 transition-all text-sm cursor-pointer shadow-xs"
              >
                <ArrowRightLeft className="w-4 h-4" />
                {t.wallets.transferBtn}
              </button>
            )}

            {unusedTypes.length > 0 && (
              <button
                id="btn-add-wallet-top"
                onClick={openAddModal}
                className="flex items-center justify-center gap-2 bg-white text-[#164a45] hover:bg-[#e4eeea] font-semibold px-4 py-2.5 rounded-xl shadow-xs transition-all text-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {t.wallets.addWallet}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Wallets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {walletStats.map((w) => {
          const IconComp = getWalletIcon(w.type);

          return (
            <Card
              key={w.id}
              padding="none"
              className="hover:border-brand-border transition-all p-4 sm:p-5 flex flex-col justify-between group"
            >
              <div>
                {/* Header row: Icon, Type Name & Actions */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 bg-brand-soft text-brand-text border border-brand-border">
                      <IconComp className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-ink text-base truncate">{w.displayName}</h4>
                      <p className="text-[11px] text-subtle mt-0.5 tabular-nums">
                        {t.wallets.initialBalance}: {currencySymbol}{convertFromBase(w.initialBalance).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 opacity-90 group-hover:opacity-100 transition-opacity">
                    {wallets.length >= 2 && onAddTransfer && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openTransferModal(w.id)}
                        title="ဤအကောင့်မှ ငွေလွှဲမည်"
                        aria-label={t.wallets.transferBtn}
                        className="h-8 w-8 hover:text-brand-text hover:bg-brand-soft"
                      >
                        <ArrowRightLeft className="w-4 h-4" />
                      </Button>
                    )}
                    <Button
                      id={`btn-edit-wallet-${w.id}`}
                      variant="ghost"
                      size="icon"
                      onClick={() => openEditModal(w)}
                      title="ပြင်ဆင်မည်"
                      aria-label={t.common.edit}
                      className="h-8 w-8 hover:text-ink"
                    >
                      <Edit3 className="w-4 h-4" />
                    </Button>
                    {wallets.length > 1 && (
                      <Button
                        id={`btn-delete-wallet-${w.id}`}
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeletingId(w.id)}
                        title="ဖျက်မည်"
                        aria-label={t.common.delete}
                        className="h-8 w-8 hover:text-danger-text hover:bg-danger-soft"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Balance display */}
                <div className="mt-4 pt-3 border-t border-line/70">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-subtle">
                    {t.wallets.currentBalance}
                  </span>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-2xl font-black text-ink tracking-tight tabular-nums">
                      {currencySymbol}{convertFromBase(w.currentBalance).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Footer mini stats */}
              <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-line/70 text-xs tabular-nums">
                <div className="flex items-center gap-1 text-success-text">
                  <ArrowUpRight className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="truncate">+{currencySymbol}{convertFromBase(w.totalIncome).toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex items-center gap-1 text-danger-text justify-end">
                  <ArrowDownRight className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="truncate">-{currencySymbol}{convertFromBase(w.totalExpense).toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Recent Transfers Section */}
      {transfers.length > 0 && (
        <Card padding="none" className="overflow-hidden">
          <div className="px-5 py-4 border-b border-line/70 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ArrowRightLeft className="w-4 h-4 text-brand-text" />
              <h3 className="font-bold text-ink text-sm">{t.wallets.transferHistory}</h3>
            </div>
            <span className="text-xs text-subtle tabular-nums">{transfers.length} {t.common.recordsCount}</span>
          </div>

          <div className="divide-y divide-line/70">
            {sortedTransfers.map((tr) => {
              const fromName = getWalletNameById(tr.fromWalletId);
              const toName = getWalletNameById(tr.toWalletId);

              return (
                <div key={tr.id} className="p-4 flex items-center justify-between gap-3 hover:bg-muted-surface/50 transition-colors">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="neutral" shape="tag" size="md" className="text-ink">
                        {fromName}
                      </Badge>
                      <ArrowRight className="w-3.5 h-3.5 text-subtle" />
                      <Badge variant="brand" shape="tag" size="md">
                        {toName}
                      </Badge>
                      <span className="text-xs text-subtle ml-1 tabular-nums"><span className="hidden sm:inline">• </span>{tr.date}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 flex-shrink-0">
                    <span className="font-bold text-ink text-sm tabular-nums">
                      {currencySymbol}{convertFromBase(tr.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    {onDeleteTransfer && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeletingTransferId(tr.id)}
                        title="ငွေလွှဲမှတ်တမ်း ဖျက်မည်"
                        aria-label={t.common.delete}
                        className="h-8 w-8 hover:text-danger-text hover:bg-danger-soft"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Add/Edit Wallet Modal */}
      <Modal
        id="modal-wallet-form"
        titleId="modal-wallet-title"
        title={editingId ? t.wallets.editWallet : t.wallets.addWallet}
        isOpen={isOpenModal}
        onClose={() => setIsOpenModal(false)}
        closeLabel={t.common.cancel}
      >
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          {editingId ? (
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted mb-1.5">
                {t.wallets.walletType} *
              </label>
              <div className="flex items-center justify-between px-3.5 py-2.5 bg-muted-surface border border-line rounded-lg text-sm text-ink font-semibold cursor-not-allowed">
                <span>{getWalletTypeLabel(type)}</span>
                <span className="text-[11px] text-subtle font-normal">
                  (ပြင်ဆင်၍မရပါ)
                </span>
              </div>
            </div>
          ) : (
            <Select
              id="select-wallet-type"
              label={t.wallets.walletType}
              required
              value={type}
              onChange={(val) => setType(val as WalletType)}
              options={unusedTypes.map((wt) => ({
                value: wt.id,
                label: wt.label,
              }))}
            />
          )}

          {type === 'custom' && (
            <Input
              id="input-wallet-custom-name"
              label="စိတ်ကြိုက်အမည်"
              type="text"
              required
              value={walletName}
              onChange={(e) => setWalletName(e.target.value)}
              placeholder="အမည်..."
              maxLength={50}
            />
          )}

          <Input
            id="input-wallet-initial-balance"
            label={`${t.wallets.initialBalance} (${baseCurrencySymbol.trim()})`}
            type="number"
            step="any"
            min="0"
            required
            value={initialBalance}
            onChange={(e) => setInitialBalance(e.target.value)}
            placeholder="0"
          />

          <div className="flex gap-3 justify-end pt-3 border-t border-line/70">
            <Button variant="outline" size="sm" onClick={() => setIsOpenModal(false)}>
              {t.common.cancel}
            </Button>
            <Button id="btn-submit-wallet" type="submit" size="sm" isLoading={isSubmitting}>
              {isSubmitting ? t.common.saving : t.common.save}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Transfer Modal */}
      <TransferModal
        isOpen={isOpenTransferModal}
        onClose={() => setIsOpenTransferModal(false)}
        wallets={wallets}
        defaultFromWalletId={selectedTransferFromId}
        currencySymbol={baseCurrencySymbol}
        onAddTransfer={onAddTransfer}
        onShowToast={onShowToast}
      />

      {/* Delete Wallet Confirmation Modal */}
      <ConfirmDialog
        id="modal-delete-wallet"
        isOpen={Boolean(deletingId)}
        onClose={() => setDeletingId(null)}
        onConfirm={handleDeleteConfirm}
        title={t.wallets.deleteConfirm}
        confirmLabel={isSubmitting ? t.common.saving : t.common.delete}
        cancelLabel={t.common.cancel}
        isLoading={isSubmitting}
      />

      {/* Delete Transfer Confirmation Modal */}
      <ConfirmDialog
        id="modal-delete-transfer"
        isOpen={Boolean(deletingTransferId)}
        onClose={() => setDeletingTransferId(null)}
        onConfirm={handleDeleteTransferConfirm}
        title="ငွေလွှဲမှတ်တမ်း ဖျက်မည်လား?"
        description="ဤငွေလွှဲမှတ်တမ်းကို ဖျက်ပစ်ပါမည်။"
        confirmLabel={isSubmitting ? 'ဖျက်နေသည်...' : 'ဖျက်မည်'}
        cancelLabel="မလုပ်တော့ပါ"
        isLoading={isSubmitting}
      />
    </div>
  );
}
