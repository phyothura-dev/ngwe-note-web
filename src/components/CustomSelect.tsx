import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface CustomSelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  buttonClassName?: string;
  menuAlign?: 'left' | 'right';
  size?: 'sm' | 'md';
  ariaLabel?: string;
}

export default function CustomSelect({
  id,
  value,
  onChange,
  options,
  placeholder = 'Select...',
  disabled = false,
  className = '',
  buttonClassName = '',
  menuAlign = 'left',
  size = 'md',
  ariaLabel,
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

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

  return (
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
        className={`w-full flex items-center justify-between gap-2 rounded-md border border-[#ecdeda] dark:border-[#33292c] bg-[#fffdfc] dark:bg-[#261f22] hover:bg-[#faf6f4] dark:hover:bg-[#2e2528] text-[#2b2024] dark:text-[#f5ece9] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#25867d]/45 focus:border-[#25867d] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${sizeClasses} ${buttonClassName}`}
      >
        <span className={`truncate ${!selectedOption ? 'text-[#9c8c8f]' : ''}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#716164] dark:text-[#b0a2a5] flex-shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-[#25867d] dark:text-[#4db6ac]' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          className={`absolute top-full mt-1.5 min-w-full w-max max-w-[280px] rounded-lg border border-[#ecdeda] dark:border-[#33292c] bg-[#fffdfc] dark:bg-[#1f191b] shadow-lg py-1.5 z-50 max-h-60 overflow-y-auto scrollbar-thin animate-in fade-in zoom-in-95 duration-100 ${
            menuAlign === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {options.length === 0 ? (
            <div className="px-3 py-2 text-xs text-[#9c8c8f] text-center">—</div>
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
                      ? 'bg-[#e4eeea]/80 dark:bg-[#25867d]/20 text-[#1d6b64] dark:text-[#4db6ac] font-semibold'
                      : 'text-[#2b2024] dark:text-[#f5ece9] hover:bg-[#faf6f4] dark:hover:bg-[#261f22] font-medium'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 flex-shrink-0 text-[#25867d] dark:text-[#4db6ac]" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
