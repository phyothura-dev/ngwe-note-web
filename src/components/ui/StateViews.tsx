import type { ReactNode } from 'react';
import { RefreshCw, AlertTriangle, Compass, Inbox } from 'lucide-react';
import { Button } from './Button';

export function LoadingState({
  message,
  fullScreen = false,
}: {
  message: string;
  fullScreen?: boolean;
}) {
  if (fullScreen) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="min-h-screen bg-[#fff9f7] dark:bg-[#161213] flex flex-col items-center justify-center p-6 transition-colors"
      >
        <div className="flex items-center gap-2.5 text-[#716164] dark:text-[#b0a2a5] text-sm font-medium">
          <RefreshCw className="w-5 h-5 animate-spin text-[#25867d] dark:text-[#4db6ac]" />
          <span>{message}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center py-24 text-[#716164] dark:text-[#b0a2a5]"
    >
      <RefreshCw className="w-6 h-6 animate-spin text-[#25867d] dark:text-[#4db6ac] mb-2.5" />
      <p className="text-xs font-medium">{message}</p>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4 rounded-xl border border-dashed border-[#ecdeda] dark:border-[#33292c] bg-[#fffdfc]/80 dark:bg-[#1f191b]/60">
      <div className="w-11 h-11 rounded-lg bg-[#faf6f4] dark:bg-[#261f22] text-[#716164] dark:text-[#b0a2a5] flex items-center justify-center mb-3 border border-[#ecdeda] dark:border-[#33292c]">
        {icon || <Inbox className="w-5 h-5" />}
      </div>
      <h3 className="font-serif-display text-base font-semibold text-[#2b2024] dark:text-[#f5ece9]">{title}</h3>
      {description && (
        <p className="mt-1 text-xs text-[#716164] dark:text-[#b0a2a5] max-w-sm leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title,
  description,
  details,
  onRetry,
  retryLabel = 'Reload',
  secondaryAction,
}: {
  title: string;
  description?: string;
  details?: ReactNode;
  onRetry?: () => void;
  retryLabel?: string;
  secondaryAction?: ReactNode;
}) {
  return (
    <div className="w-full max-w-2xl bg-[#fffdfc] dark:bg-[#1f191b] rounded-xl border border-[#ecdeda] dark:border-[#33292c] p-6 sm:p-8 shadow-xs space-y-5">
      <div className="flex items-center gap-3 pb-4 border-b border-[#ecdeda] dark:border-[#33292c]">
        <div className="w-10 h-10 rounded-lg bg-[#fdecec] dark:bg-[#a63d40]/20 border border-[#f1d5d0] dark:border-[#a63d40]/40 flex items-center justify-center text-[#a63d40] dark:text-[#e57373] flex-shrink-0">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h2 className="font-serif-display text-lg font-semibold text-[#2b2024] dark:text-[#f5ece9]">
            {title}
          </h2>
          {description && (
            <p className="text-xs text-[#716164] dark:text-[#b0a2a5] font-medium mt-0.5">
              {description}
            </p>
          )}
        </div>
      </div>

      {details}

      {(onRetry || secondaryAction) && (
        <div className="flex flex-wrap gap-3 pt-4 border-t border-[#ecdeda] dark:border-[#33292c]">
          {onRetry && (
            <Button variant="primary" onClick={onRetry} className="flex-1">
              {retryLabel}
            </Button>
          )}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}

export function NotFoundState({
  title,
  description,
  backLabel,
  onBack,
}: {
  title: string;
  description: string;
  backLabel: string;
  onBack: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-20 px-4">
      <div className="w-14 h-14 rounded-xl bg-[#e4eeea] dark:bg-[#25867d]/20 border border-[#cde0d8] dark:border-[#25867d]/40 text-[#25867d] dark:text-[#4db6ac] flex items-center justify-center mb-4">
        <Compass className="w-7 h-7" />
      </div>
      <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#a63d40] dark:text-[#e57373] tabular-nums">
        404
      </span>
      <h2 className="mt-1.5 font-serif-display text-2xl font-semibold text-[#2b2024] dark:text-[#f5ece9]">{title}</h2>
      <p className="mt-2 text-sm text-[#716164] dark:text-[#b0a2a5] max-w-md leading-relaxed">
        {description}
      </p>
      <Button variant="primary" onClick={onBack} className="mt-6">
        {backLabel}
      </Button>
    </div>
  );
}
