import type { ComponentPropsWithRef, ReactNode } from 'react';

export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

export interface CardProps extends ComponentPropsWithRef<'div'> {
  padding?: CardPadding;
}

const PADDING_CLASSES: Record<CardPadding, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

export function Card({
  padding = 'md',
  className = '',
  children,
  ref,
  ...props
}: CardProps) {
  return (
    <div
      ref={ref}
      className={`rounded-2xl border border-line bg-card shadow-xs ${PADDING_CLASSES[padding]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export interface StatCardProps {
  label: string;
  value: ReactNode;
  valueClassName?: string;
  sublabel?: ReactNode;
  icon?: ReactNode;
  className?: string;
}

export function StatCard({
  label,
  value,
  valueClassName = 'text-ink',
  sublabel,
  icon,
  className = '',
}: StatCardProps) {
  return (
    <Card padding="md" className={className}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-muted truncate">{label}</p>
        {icon && <div className="flex-shrink-0 text-muted">{icon}</div>}
      </div>
      <p className={`mt-2 text-2xl font-bold tabular-nums ${valueClassName}`}>{value}</p>
      {sublabel && <div className="mt-1 text-xs text-muted">{sublabel}</div>}
    </Card>
  );
}
