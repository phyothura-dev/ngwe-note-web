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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#2b2024]/50 backdrop-blur-xs overscroll-contain"
    >
      <div
        className={`relative w-full ${maxWidthClass} bg-[#fffdfc] dark:bg-[#1f191b] border border-[#ecdeda] dark:border-[#33292c] rounded-t-2xl sm:rounded-xl shadow-xl max-h-[90dvh] flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)] animate-in fade-in zoom-in-95 duration-150`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#ecdeda] dark:border-[#33292c] flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {icon && (
              <div className="p-1.5 rounded-md bg-[#e4eeea] dark:bg-[#25867d]/20 text-[#25867d] dark:text-[#4db6ac] flex-shrink-0">
                {icon}
              </div>
            )}
            <h3
              id={titleId}
              className="font-serif-display text-lg font-semibold text-[#2b2024] dark:text-[#f5ece9] truncate"
            >
              {title}
            </h3>
          </div>
          <button
            type="button"
            aria-label={closeLabel}
            onClick={onClose}
            className="text-[#716164] hover:text-[#2b2024] dark:text-[#b0a2a5] dark:hover:text-[#f5ece9] p-2 rounded-md hover:bg-[#faf6f4] dark:hover:bg-[#261f22] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25867d]/45 transition-colors cursor-pointer"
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
