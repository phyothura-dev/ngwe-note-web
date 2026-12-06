# React 19 Engineering Rules

These rules apply to all React components, hooks, contexts, and TypeScript UI code in this repository (`react` ^19.0.1, `@types/react` ^19.2.x).

## 1. Component & Ref Conventions
- **Do not use `forwardRef`** for new components. Accept `ref` directly as a prop (`{ ref, ...props }`) typed with `React.Ref<T>` or `React.ComponentPropsWithRef<'element'>`.
- **Use ref callback cleanup functions** (`return () => cleanup()`) when attaching DOM observers or event listeners to a node instead of pairing `useRef` + `useEffect`.
- **Do not use `defaultProps`** on function components. Use ES default parameter values in props destructuring.

## 2. Context & Hooks Discipline
- **Prefer `<MyContext value={...}>`** over `<MyContext.Provider value={...}>` in new or refactored providers.
- **Use `use(Context)`** when reading context conditionally (e.g., after early returns or inside conditionals).
- **Keep renders pure:** Never create new `Promise` instances during render when using `use(promise)`. Never mutate props or state during render.
- **Keep hook dependencies accurate:** Do not silence `exhaustive-deps` warnings; stabilize callbacks with `useCallback` and derived data with `useMemo` only where needed.

## 3. Forms & Async UI
- **Prefer `useActionState` and `useFormStatus`** for new async form workflows that need pending/error state, avoiding redundant `isSubmitting` + `error` boilerplate.
- **Use `useOptimistic`** when immediate UI feedback is desired before an async mutation settles.
- **Wrap lazy routes and async `use()` boundaries** in `<Suspense>` with a clear fallback UI.

## 4. TypeScript (`@types/react` v19) Strictness
- **Always pass an initial argument to `useRef`:** e.g., `useRef<HTMLInputElement | null>(null)` — `useRef<T>()` without arguments is invalid in React 19 types.
- **Avoid the global `JSX` namespace:** Use `React.ReactNode` for renderable props/children and `React.JSX.Element` where an explicit element type is needed.
- **Never use removed React APIs:** No `ReactDOM.render`, `ReactDOM.hydrate`, `propTypes`, string refs, or legacy context.

## 5. Verification
- After editing React code, verify types with `npx tsc --noEmit` (or `npm run lint`) and verify bundling with `npm run build`.
