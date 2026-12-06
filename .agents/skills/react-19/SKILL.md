---
name: react-19
description: >-
  Best practices, patterns, and TypeScript guidelines for React 19 (19.0+) with Vite and @types/react 19.
  Use when creating, refactoring, reviewing, or debugging React components, forms, refs, context providers,
  Suspense/async data flows, or fixing React 19 TypeScript errors.
---

# React 19 Development Skill

Use this skill when working with React 19 components, hooks, forms, refs, context, or TypeScript types in this project.

## Core React 19 Patterns

1. **Refs as Standard Props (No `forwardRef`)**
   - Accept `ref` directly in component props: `function TextInput({ ref, ...props }: TextInputProps)`.
   - Use `ref` callback cleanup functions (`return () => { ... }`) for DOM listeners, observers, or third-party widget teardown instead of pairing `useRef` + `useEffect`.

2. **Context Rendering & Conditional Reading**
   - Render `<MyContext value={value}>` directly instead of `<MyContext.Provider value={value}>`.
   - Use `use(MyContext)` when you need to read context conditionally (e.g., after an early return or inside an `if` block).

3. **Async Forms & Mutations (`useActionState`, `useFormStatus`, `useOptimistic`)**
   - For form submissions with pending/error states, prefer `const [state, formAction, isPending] = useActionState(actionFn, initialState)` with `<form action={formAction}>`.
   - In reusable submit buttons inside a `<form>`, read `const { pending } = useFormStatus()` instead of passing `isLoading` props down.
   - For instant UI updates during async mutations (e.g., adding/toggling items), use `useOptimistic` so state automatically reverts if the async action fails.

4. **Reading Promises with `use()`**
   - Wrap consumers in `<Suspense>` and an Error Boundary.
   - Never construct a new `Promise` during render; pass a memoized, cached, or loader-provided promise to `use(promise)`.

5. **Document Metadata**
   - Render `<title>`, `<meta>`, and `<link>` directly inside components when route/view-specific metadata is needed; React 19 hoists them to `<head>`.

## React 19 + TypeScript (`@types/react` v19) Checklist

- **`useRef` requires an argument:** Always write `useRef<HTMLDivElement | null>(null)` (never `useRef<HTMLDivElement>()`).
- **No `defaultProps` on function components:** Use ES6 parameter destructuring defaults (`{ variant = 'primary' }: Props`).
- **No global `JSX` namespace:** Use `React.ReactNode` for children/renderables and `React.JSX.Element` if an explicit element type is required.
- **Removed APIs:** Never use `ReactDOM.render`, `ReactDOM.hydrate`, `propTypes`, string refs, or legacy context (`contextTypes` / `childContextTypes`).

## Detailed Reference

- See [React 19 API Examples](./references/react-19-apis.md) for copy-paste TypeScript patterns.

## Verification

After modifying React components or hooks:
1. Run `npx tsc --noEmit` (or `npm run lint`) to verify `@types/react` v19 type safety.
2. Run `npm run build` to confirm the Vite production bundle compiles cleanly.
