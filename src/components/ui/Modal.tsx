import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { useScrollLock } from '../../hooks/useScrollLock';

export interface ModalProps {
  id?: string;
  titleId: string;
  title: string;
  icon?: ReactNode;
  isOpen: boolean;
  onClose: () => void;
  closeLabel?: string;
  maxWidthClass?: string;
  children: ReactNode;
}

export function Modal({
  id,
  titleId,
  title,
  icon,
  isOpen,
  onClose,
  closeLabel = 'Close',
  maxWidthClass = 'max-w-md',
  children,
}: ModalProps) {
  useScrollLock(isOpen);

  if (!isOpen) return null;

  return (
    <div
      id={id}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/40 dark:bg-black/60 backdrop-blur-xs overscroll-contain"
    >
      <div
        className={`relative w-full ${maxWidthClass} bg-card border border-line rounded-t-2xl sm:rounded-2xl shadow-xl max-h-[90dvh] flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)] animate-in fade-in zoom-in-95 duration-150`}
      >
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-line flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {icon && (
              <div className="p-1.5 rounded-lg bg-brand-soft text-brand-text flex-shrink-0">
                {icon}
              </div>
            )}
            <h3
              id={titleId}
              className="font-serif-display text-lg font-semibold text-ink truncate"
            >
              {title}
            </h3>
          </div>
          <button
            type="button"
            aria-label={closeLabel}
            onClick={onClose}
            className="text-muted hover:text-ink p-2 rounded-xl hover:bg-muted-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/45 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain flex-1">
          {children}
        </div>
      </div>
    </div>
  );
}
