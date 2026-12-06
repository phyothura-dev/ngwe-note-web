import { useState, useEffect, useActionState } from "react";
import { useFormStatus } from "react-dom";
import { ArrowRightLeft } from "lucide-react";
import { Wallet, Transfer, getWalletLabel } from "../types";
import { getLocalDateString } from "../utils/finance";
import { useLanguage } from "../contexts/LanguageContext";
import CustomSelect from "./CustomSelect";
import { Modal, Input, Button } from "./ui";

interface TransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  wallets: Wallet[];
  defaultFromWalletId?: string;
  currencySymbol?: string;
  onAddTransfer?: (data: Omit<Transfer, "id" | "createdAt">) => Promise<void>;
  onShowToast: (message: string, type: "success" | "error" | "info") => void;
}

function TransferSubmitButton({
  savingLabel,
  submitLabel,
}: {
  savingLabel: string;
  submitLabel: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Button
      id="btn-submit-transfer"
      type="submit"
      variant="primary"
      isLoading={pending}
      leftIcon={<ArrowRightLeft className="w-4 h-4" />}
    >
      {pending ? savingLabel : submitLabel}
    </Button>
  );
}

export default function TransferModal({
  isOpen,
  onClose,
  wallets,
  defaultFromWalletId,
  currencySymbol = "Ks ",
  onAddTransfer,
  onShowToast,
}: TransferModalProps) {
  const { t } = useLanguage();
  const [transferFrom, setTransferFrom] = useState("");
  const [transferTo, setTransferTo] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferDate, setTransferDate] = useState(getLocalDateString());

  const [, submitAction] = useActionState<null, FormData>(async () => {
    if (!onAddTransfer) return null;

    if (!transferFrom || !transferTo) {
      onShowToast(t.records.fillRequired, "error");
      return null;
    }
    if (transferFrom === transferTo) {
      onShowToast(t.wallets.sameWalletError, "error");
      return null;
    }
    const parsedAmount = parseFloat(transferAmount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      onShowToast(t.records.invalidAmount, "error");
      return null;
    }
    if (!transferDate) {
      onShowToast(t.records.fillRequired, "error");
      return null;
    }

    try {
      await onAddTransfer({
        fromWalletId: transferFrom,
        toWalletId: transferTo,
        amount: parsedAmount,
        date: transferDate,
      });
      onShowToast(t.wallets.transferSuccess, "success");
      onClose();
    } catch {
      onShowToast(t.records.actionError, "error");
    }
    return null;
  }, null);

  useEffect(() => {
    if (isOpen) {
      const from = defaultFromWalletId || wallets[0]?.id || "";
      const to = wallets.find((w) => w.id !== from)?.id || "";
      setTransferFrom(from);
      setTransferTo(to);
      setTransferAmount("");
      setTransferDate(getLocalDateString());
    }
  }, [isOpen, defaultFromWalletId, wallets]);

  if (!isOpen) return null;

  const getWalletNameById = (id: string) => {
    const found = wallets.find((w) => w.id === id);
    if (!found) return t.common.unknown;
    return getWalletLabel(found.type, found.name);
  };

  return (
    <Modal
      id="modal-transfer-form"
      titleId="modal-transfer-title"
      title={t.wallets.transferTitle}
      icon={<ArrowRightLeft className="w-4 h-4" />}
      isOpen={isOpen}
      onClose={onClose}
      closeLabel={t.common.cancel}
    >
      <form action={submitAction} className="p-5 space-y-4">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#716164] dark:text-[#b0a2a5] mb-1.5">
            {t.wallets.fromWallet} *
          </label>
          <CustomSelect
            id="select-transfer-from"
            value={transferFrom}
            onChange={(newFrom) => {
              setTransferFrom(newFrom);
              if (newFrom === transferTo) {
                const other = wallets.find((w) => w.id !== newFrom);
                if (other) setTransferTo(other.id);
              }
            }}
            options={wallets.map((w) => ({
              value: w.id,
              label: getWalletNameById(w.id),
            }))}
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#716164] dark:text-[#b0a2a5] mb-1.5">
            {t.wallets.toWallet} *
          </label>
          <CustomSelect
            id="select-transfer-to"
            value={transferTo}
            onChange={setTransferTo}
            options={wallets
              .filter((w) => w.id !== transferFrom)
              .map((w) => ({
                value: w.id,
                label: getWalletNameById(w.id),
              }))}
          />
        </div>

        <Input
          id="input-transfer-amount"
          type="number"
          step="any"
          min="0.01"
          required
          label={`${t.wallets.transferAmount} (${currencySymbol.trim()})`}
          placeholder="0.00"
          value={transferAmount}
          onChange={(e) => setTransferAmount(e.target.value)}
        />

        <Input
          id="input-transfer-date"
          type="date"
          required
          label={t.wallets.transferDate}
          value={transferDate}
          onChange={(e) => setTransferDate(e.target.value)}
          className="cursor-pointer"
        />

        <div className="flex gap-3 justify-end pt-3 border-t border-[#ecdeda]/70 dark:border-[#33292c]">
          <Button variant="outline" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <TransferSubmitButton
            savingLabel={t.common.saving}
            submitLabel={t.wallets.transferSubmit}
          />
        </div>
      </form>
    </Modal>
  );
}
