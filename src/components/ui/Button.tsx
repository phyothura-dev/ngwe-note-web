import type { ComponentPropsWithRef, ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'outline' | 'ghost';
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
    'bg-[#25867d] text-white hover:bg-[#1d6b64] border border-transparent shadow-2xs',
  secondary:
    'bg-[#faf6f4] dark:bg-[#261f22] text-[#2b2024] dark:text-[#f5ece9] hover:bg-[#f2e8e4] dark:hover:bg-[#33292c] border border-transparent',
  danger:
    'bg-[#a63d40] text-white hover:bg-[#8e3033] border border-transparent shadow-2xs',
  outline:
    'bg-[#fffdfc] dark:bg-[#1f191b] text-[#2b2024] dark:text-[#f5ece9] border border-[#ecdeda] dark:border-[#33292c] hover:bg-[#fdecec]/60 dark:hover:bg-[#261f22]',
  ghost:
    'bg-transparent text-[#716164] dark:text-[#b0a2a5] hover:bg-[#faf6f4] dark:hover:bg-[#261f22] border border-transparent',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-xs rounded-md gap-1.5',
  md: 'h-10 px-4 text-sm rounded-md gap-2',
  lg: 'h-11 px-5 text-sm rounded-lg gap-2',
  icon: 'h-9 w-9 p-0 rounded-md justify-center',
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
      className={`inline-flex items-center justify-center font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25867d]/45 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {isLoading ? <RefreshCw className="w-4 h-4 animate-spin flex-shrink-0" /> : leftIcon}
      {children}
      {!isLoading && rightIcon}
    </button>
  );
}
