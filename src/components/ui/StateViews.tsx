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
        className="min-h-screen bg-paper flex flex-col items-center justify-center p-6 transition-colors"
      >
        <div className="flex items-center gap-2.5 text-muted text-sm font-medium">
          <RefreshCw className="w-5 h-5 animate-spin text-brand-text" />
          <span>{message}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center py-24 text-muted"
    >
      <RefreshCw className="w-6 h-6 animate-spin text-brand-text mb-2.5" />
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
    <div className="flex flex-col items-center justify-center text-center py-12 px-4 rounded-xl border border-dashed border-line bg-card/80">
      <div className="w-11 h-11 rounded-lg bg-muted-surface text-muted flex items-center justify-center mb-3 border border-line">
        {icon || <Inbox className="w-5 h-5" />}
      </div>
      <h3 className="font-serif-display text-base font-semibold text-ink">{title}</h3>
      {description && (
        <p className="mt-1 text-xs text-muted max-w-sm leading-relaxed">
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
    <div className="w-full max-w-2xl bg-card rounded-xl border border-line p-6 sm:p-8 shadow-xs space-y-5">
      <div className="flex items-center gap-3 pb-4 border-b border-line">
        <div className="w-10 h-10 rounded-lg bg-danger-soft border border-danger-border flex items-center justify-center text-danger-text flex-shrink-0">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h2 className="font-serif-display text-lg font-semibold text-ink">
            {title}
          </h2>
          {description && (
            <p className="text-xs text-muted font-medium mt-0.5">
              {description}
            </p>
          )}
        </div>
      </div>

      {details}

      {(onRetry || secondaryAction) && (
        <div className="flex flex-wrap gap-3 pt-4 border-t border-line">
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
      <div className="w-14 h-14 rounded-xl bg-brand-soft border border-brand-border text-brand-text flex items-center justify-center mb-4">
        <Compass className="w-7 h-7" />
      </div>
      <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-danger-text tabular-nums">
        404
      </span>
      <h2 className="mt-1.5 font-serif-display text-2xl font-semibold text-ink">{title}</h2>
      <p className="mt-2 text-sm text-muted max-w-md leading-relaxed">
        {description}
      </p>
      <Button variant="primary" onClick={onBack} className="mt-6">
        {backLabel}
      </Button>
    </div>
  );
}
