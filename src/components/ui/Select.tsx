import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  id?: string;
  label?: string;
  required?: boolean;
  error?: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  containerClassName?: string;
  buttonClassName?: string;
  menuAlign?: 'left' | 'right';
  size?: 'sm' | 'md';
  ariaLabel?: string;
}

export function Select({
  id,
  label,
  required,
  error,
  hint,
  value,
  onChange,
  options,
  placeholder = 'Select...',
  disabled = false,
  className = '',
  containerClassName = '',
  buttonClassName = '',
  menuAlign = 'left',
  size = 'md',
  ariaLabel,
}: SelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const sizeClasses =
    size === 'sm'
      ? 'h-9 px-3 text-xs'
      : 'h-10 px-3 text-xs sm:text-sm';

  const borderClass = error
    ? 'border-danger-text focus:border-danger-text focus-visible:ring-danger-text/30'
    : 'border-line focus:border-brand focus-visible:ring-brand/45';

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
      <div ref={containerRef} className={`relative ${className}`}>
        <button
          id={id}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-label={
            ariaLabel
              ? selectedOption
                ? `${selectedOption.label} — ${ariaLabel}`
                : ariaLabel
              : undefined
          }
          onClick={() => !disabled && setIsOpen((prev) => !prev)}
          className={`w-full flex items-center justify-between gap-2 rounded-lg border bg-input hover:bg-muted-surface text-ink font-medium transition-colors focus:outline-none focus-visible:ring-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${borderClass} ${sizeClasses} ${buttonClassName}`}
        >
          <span className={`truncate ${!selectedOption ? 'text-subtle' : ''}`}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-muted flex-shrink-0 transition-transform duration-150 ${
              isOpen ? 'rotate-180 text-brand-text' : ''
            }`}
          />
        </button>

        {isOpen && (
          <div
            role="listbox"
            className={`absolute top-full mt-1.5 min-w-full w-max max-w-[280px] rounded-xl border border-line bg-card shadow-lg py-1.5 z-50 max-h-60 overflow-y-auto scrollbar-thin animate-in fade-in zoom-in-95 duration-100 ${
              menuAlign === 'right' ? 'right-0' : 'left-0'
            }`}
          >
            {options.length === 0 ? (
              <div className="px-3 py-2 text-xs text-subtle text-center">—</div>
            ) : (
              options.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={opt.disabled}
                    onClick={() => {
                      if (opt.disabled) return;
                      onChange(opt.value);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 text-left text-xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      isSelected
                        ? 'bg-brand-soft text-brand-text font-semibold'
                        : 'text-ink hover:bg-muted-surface font-medium'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 flex-shrink-0 text-brand-text" />}
                  </button>
                );
              })
            )}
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
