import type { ComponentPropsWithRef, ReactNode } from 'react';

export interface InputProps extends ComponentPropsWithRef<'input'> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: ReactNode;
  rightElement?: ReactNode;
  containerClassName?: string;
}

export function Input({
  id,
  label,
  error,
  hint,
  leftIcon,
  rightElement,
  containerClassName = '',
  className = '',
  type = 'text',
  required,
  ref,
  ...props
}: InputProps) {
  const isNumeric = type === 'number';
  const baseBorder = error
    ? 'border-[#a63d40] dark:border-[#e57373] focus:border-[#a63d40] focus:ring-[#a63d40]/20'
    : 'border-[#ecdeda] dark:border-[#33292c] focus:border-[#25867d] focus:ring-[#25867d]/20';

  return (
    <div className={containerClassName}>
      {label && (
        <label
          htmlFor={id}
          className="block text-[11px] font-semibold uppercase tracking-wider text-[#716164] dark:text-[#b0a2a5] mb-1.5"
        >
          {label}
          {required ? ' *' : ''}
        </label>
      )}
      <div className="relative">
        {leftIcon && (
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#716164] dark:text-[#b0a2a5]">
            {leftIcon}
          </div>
        )}
        <input
          ref={ref}
          id={id}
          type={type}
          required={required}
          aria-invalid={error ? 'true' : undefined}
          className={`w-full h-10 rounded-md border bg-[#fffdfc] dark:bg-[#261f22] text-base sm:text-sm text-[#2b2024] dark:text-[#f5ece9] placeholder:text-[#9c8c8f] dark:placeholder:text-[#7f7073] transition-colors focus:outline-none focus:ring-2 disabled:opacity-50 disabled:cursor-not-allowed ${
            leftIcon ? 'pl-9' : 'px-3'
          } ${rightElement ? 'pr-10' : 'pr-3'} ${isNumeric ? 'tabular-nums' : ''} ${baseBorder} ${className}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-2.5">
            {rightElement}
          </div>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-1 text-xs font-medium text-[#a63d40] dark:text-[#e57373]">
          {error}
        </p>
      )}
      {!error && hint && (
        <p className="mt-1 text-xs text-[#716164] dark:text-[#b0a2a5]">{hint}</p>
      )}
    </div>
  );
}
