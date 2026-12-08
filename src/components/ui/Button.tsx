import type { ComponentPropsWithRef, ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

export type ButtonVariant = 'primary' | 'soft' | 'secondary' | 'outline' | 'danger' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends ComponentPropsWithRef<'button'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-brand text-white hover:bg-brand-hover border border-transparent shadow-xs',
  soft:
    'bg-brand-soft text-brand-text hover:opacity-90 border border-brand-border/60',
  secondary:
    'bg-muted-surface text-ink hover:bg-line/60 border border-transparent',
  outline:
    'bg-card text-ink border border-line hover:bg-muted-surface',
  danger:
    'bg-danger text-white hover:bg-danger-hover border border-transparent shadow-xs',
  ghost:
    'bg-transparent text-muted hover:text-ink hover:bg-muted-surface border border-transparent',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-xs rounded-xl gap-1.5',
  md: 'h-10 px-4 text-xs sm:text-sm rounded-xl gap-2',
  lg: 'h-11 px-5 text-sm rounded-xl gap-2',
  icon: 'h-9 w-9 p-0 rounded-xl justify-center',
};

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  disabled,
  className = '',
  children,
  type = 'button',
  ref,
  ...props
}: ButtonProps) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/45 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {isLoading ? (
        <span className="inline-flex animate-spin flex-shrink-0">
          <RefreshCw className="w-4 h-4" />
        </span>
      ) : (
        leftIcon
      )}
      {children}
      {!isLoading && rightIcon}
    </button>
  );
}
