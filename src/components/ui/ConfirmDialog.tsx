import type { ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useScrollLock } from '../../hooks/useScrollLock';
import { Button } from './Button';

export interface ConfirmDialogProps {
  id?: string;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: string;
  confirmLabel: string;
  cancelLabel: string;
  isLoading?: boolean;
  variant?: 'danger' | 'primary';
  icon?: ReactNode;
}

export function ConfirmDialog({
  id,
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel,
  isLoading = false,
  variant = 'danger',
  icon,
}: ConfirmDialogProps) {
  useScrollLock(isOpen);

  if (!isOpen) return null;

  const titleId = id ? `${id}-title` : 'confirm-dialog-title';
  const isDanger = variant === 'danger';

  return (
    <div
      id={id}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !isLoading) onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isLoading) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 dark:bg-black/60 backdrop-blur-xs overscroll-contain"
    >
      <div className="relative w-full max-w-sm bg-card rounded-2xl border border-line p-6 shadow-xl flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-150">
        <div
          className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-3.5 border ${
            isDanger
              ? 'bg-danger-soft text-danger-text border-danger-border'
              : 'bg-brand-soft text-brand-text border-brand-border'
          }`}
        >
          {icon || <AlertTriangle className="w-6 h-6" />}
        </div>

        <h3 id={titleId} className="font-serif-display text-base font-semibold text-ink">
          {title}
        </h3>

        {description && (
          <p className="text-xs text-muted mt-1.5 leading-relaxed">{description}</p>
        )}

        <div className="flex items-center gap-2.5 w-full mt-5">
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={isLoading}
            onClick={onClose}
            className="flex-1"
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={variant}
            size="md"
            isLoading={isLoading}
            onClick={onConfirm}
            className="flex-1"
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
