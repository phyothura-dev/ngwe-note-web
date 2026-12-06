# Fintech UI Checklist & Patterns

## 1. Currency & Numeric Display

```tsx
<p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
  {formatAmount(balance)}
</p>
```

## 2. Accessible Modal Shell

```tsx
<div
  role="dialog"
  aria-modal="true"
  aria-labelledby="modal-title"
  onKeyDown={(e) => e.key === 'Escape' && onClose()}
  className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
>
  <div className="relative w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl">
    <h3 id="modal-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
      Title
    </h3>
    <button
      type="button"
      aria-label="Close modal"
      onClick={onClose}
      className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
    >
      <X className="w-4 h-4" />
    </button>
  </div>
</div>
```

## 3. Icon-Only Button

```tsx
<button
  type="button"
  onClick={onToggleTheme}
  aria-label={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
  className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
>
  <Sun className="w-4 h-4" />
</button>
```
