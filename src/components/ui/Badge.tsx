import type { ReactNode } from 'react';

export type BadgeVariant = 'neutral' | 'brand' | 'success' | 'danger' | 'warning';
export type BadgeShape = 'pill' | 'tag';
export type BadgeSize = 'sm' | 'md';

export interface BadgeProps {
  variant?: BadgeVariant;
  shape?: BadgeShape;
  size?: BadgeSize;
  bordered?: boolean;
  className?: string;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-muted-surface text-muted border-line',
  brand: 'bg-brand-soft text-brand-text border-brand-border',
  success:
    'bg-emerald-50 dark:bg-emerald-950/60 text-success-text border-emerald-200 dark:border-emerald-900',
  danger: 'bg-danger-soft text-danger-text border-danger-border',
  warning:
    'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900',
};

const SHAPE_CLASSES: Record<BadgeShape, string> = {
  pill: 'rounded-full',
  tag: 'rounded-md',
};

const SIZE_CLASSES: Record<BadgeSize, string> = {
  sm: 'px-2 py-0.5 text-[11px]',
  md: 'px-2.5 py-0.5 text-xs',
};

export function Badge({
  variant = 'neutral',
  shape = 'tag',
  size = 'sm',
  bordered = false,
  className = '',
  children,
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 font-semibold ${
        bordered ? 'border' : ''
      } ${VARIANT_CLASSES[variant]} ${SHAPE_CLASSES[shape]} ${SIZE_CLASSES[size]} ${className}`}
    >
      {children}
    </span>
  );
}
