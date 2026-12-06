# React 19 API Reference (TypeScript)

## 1. `ref` as a Prop & Ref Cleanup

```tsx
import type { ComponentPropsWithRef } from 'react';

interface InputProps extends ComponentPropsWithRef<'input'> {
  label: string;
}

export function Input({ label, ref, ...props }: InputProps) {
  return (
    <label>
      <span>{label}</span>
      <input ref={ref} {...props} />
    </label>
  );
}
```

Ref callback with cleanup (replaces `useRef` + `useEffect` for DOM observers/listeners):

```tsx
<div
  ref={(node) => {
    if (!node) return;
    const observer = new ResizeObserver(() => {
      // handle resize
    });
    observer.observe(node);
    return () => observer.disconnect();
  }}
/>
```

## 2. `useActionState` & `useFormStatus`

```tsx
import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';

interface FormState {
  error: string | null;
}

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      {pending ? 'Saving...' : label}
    </button>
  );
}

export function ExpenseForm({ onSave }: { onSave: (title: string, amount: number) => Promise<void> }) {
  const [state, submitAction] = useActionState<FormState, FormData>(
    async (_prev, formData) => {
      const title = String(formData.get('title') ?? '').trim();
      const amount = Number(formData.get('amount'));
      if (!title || !Number.isFinite(amount) || amount <= 0) {
        return { error: 'Invalid title or amount' };
      }
      try {
        await onSave(title, amount);
        return { error: null };
      } catch (err) {
        return { error: err instanceof Error ? err.message : 'Save failed' };
      }
    },
    { error: null }
  );

  return (
    <form action={submitAction}>
      <input name="title" required />
      <input name="amount" type="number" required />
      {state.error && <p role="alert">{state.error}</p>}
      <SubmitButton label="Save" />
    </form>
  );
}
```

## 3. `useOptimistic`

```tsx
import { useOptimistic } from 'react';

export function OptimisticList({
  items,
  onToggle,
}: {
  items: { id: string; done: boolean }[];
  onToggle: (id: string) => Promise<void>;
}) {
  const [optimisticItems, toggleOptimistic] = useOptimistic(
    items,
    (current, targetId: string) =>
      current.map((item) => (item.id === targetId ? { ...item, done: !item.done } : item))
  );

  const handleClick = async (id: string) => {
    toggleOptimistic(id);
    await onToggle(id);
  };

  return (
    <ul>
      {optimisticItems.map((item) => (
        <li key={item.id} onClick={() => handleClick(item.id)}>
          {item.done ? '✓' : '○'}
        </li>
      ))}
    </ul>
  );
}
```

## 4. `<Context value={...}>` and `use(Context)`

```tsx
import { createContext, use } from 'react';

const ThemeContext = createContext<'light' | 'dark'>('light');

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return <ThemeContext value="dark">{children}</ThemeContext>;
}

export function ConditionalBadge({ show }: { show: boolean }) {
  if (!show) return null;
  const theme = use(ThemeContext); // allowed after early return
  return <span data-theme={theme}>Badge</span>;
}
```
