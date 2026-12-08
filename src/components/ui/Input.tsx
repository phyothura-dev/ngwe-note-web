import type { ComponentPropsWithRef, ReactNode } from 'react';

export type InputSize = 'sm' | 'md';

export interface InputProps extends Omit<ComponentPropsWithRef<'input'>, 'size'> {
  label?: string;
  error?: string;
  hint?: string;
  size?: InputSize;
  leftIcon?: ReactNode;
  rightElement?: ReactNode;
  containerClassName?: string;
}

const SIZE_CLASSES: Record<InputSize, string> = {
  sm: 'h-9 text-xs',
  md: 'h-10 text-base sm:text-sm',
};

export function Input({
  id,
  label,
  error,
  hint,
  size = 'md',
  leftIcon,
  rightElement,
  containerClassName = '',
  className = '',
  type = 'text',
  required,
  ref,
  ...props
}: InputProps) {
  const isNumeric = type === 'number' || type === 'date';
  const baseBorder = error
    ? 'border-danger-text focus:border-danger-text focus:ring-danger-text/20'
    : 'border-line focus:border-brand focus:ring-brand/20';

  return (
    <div className={containerClassName}>
      {label && (
        <label
          htmlFor={id}
          className="block text-[11px] font-semibold uppercase tracking-wider text-muted mb-1.5"
        >
          {label}
          {required ? ' *' : ''}
        </label>
      )}
      <div className="relative">
        {leftIcon && (
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-subtle">
            {leftIcon}
          </div>
        )}
        <input
          ref={ref}
          id={id}
          type={type}
          required={required}
          aria-invalid={error ? 'true' : undefined}
          className={`w-full rounded-lg border bg-input text-ink placeholder:text-subtle transition-colors focus:outline-none focus:ring-2 disabled:opacity-50 disabled:cursor-not-allowed ${
            SIZE_CLASSES[size]
          } ${leftIcon ? 'pl-9' : 'px-3'} ${rightElement ? 'pr-10' : 'pr-3'} ${
            isNumeric ? 'tabular-nums' : ''
          } ${type === 'date' ? 'cursor-pointer' : ''} ${baseBorder} ${className}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-2.5">
            {rightElement}
          </div>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-1 text-xs font-medium text-danger-text">
          {error}
        </p>
      )}
      {!error && hint && (
        <p className="mt-1 text-xs text-muted">{hint}</p>
      )}
    </div>
  );
}
