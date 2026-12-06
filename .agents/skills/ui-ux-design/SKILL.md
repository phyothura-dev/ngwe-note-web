---
name: ui-ux-design
description: >-
  UI/UX design standards, fintech data clarity, accessibility (a11y), responsive ergonomics,
  and Tailwind CSS v4 design token guidelines for SmartWallet. Use when creating, styling,
  reviewing, or improving UI components, layouts, forms, modals, charts, or dark mode.
---

# UI/UX Design Skill (SmartWallet Fintech)

Use this skill whenever designing, building, or polishing UI components and layouts.

## 1. Visual Hierarchy & Semantic Color Tokens

- **Surface Layering:**
  - Light: App canvas `#F9FAFB` (`bg-slate-50`), elevated card `bg-white` with `border-slate-200/80`.
  - Dark: App canvas `bg-slate-950`, elevated card `bg-slate-900` with `border-slate-800`.
- **Financial Semantics (Consistent Across Light & Dark):**
  - **Income / Positive:** `emerald-600` / `dark:emerald-400`
  - **Expense / Negative:** `rose-600` / `dark:rose-400`
  - **Primary Action / Transfer:** `blue-600` / `dark:blue-400`
  - **Warning / Due Soon:** `amber-600` / `dark:amber-400`
- **Contrast:** Maintain WCAG AA contrast (>= 4.5:1 for body text, >= 3:1 for large text and UI borders/icons).

## 2. Typography & Financial Readability

- **Bilingual Pairing:** `Inter` + `Noto Sans Myanmar` (`--font-sans`), ensuring comfortable line height (`leading-relaxed` for Myanmar copy) and `truncate` / `min-w-0` on flex children to prevent overflow.
- **Tabular Numbers:** Always apply `tabular-nums` (`.font-tabular` or Tailwind `tabular-nums`) to currency amounts, balances, percentages, dates, and table/list numeric columns so digits align vertically.

## 3. Accessibility (a11y) & Keyboard UX

- **Icon-Only Buttons:** Every button without visible text MUST have an `aria-label` (and optional `title` tooltip).
- **Modals & Dialogs:**
  - Use `role="dialog"` and `aria-modal="true"` with `aria-labelledby` pointing to the modal title.
  - Close on `Escape` key press and backdrop click (unless a destructive action is in progress).
- **Focus Visibility:** Never strip outlines without replacement; use `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40`.
- **Motion Sensitivity:** Respect `prefers-reduced-motion: reduce` for animations and transitions.

## 4. Responsive & Mobile-First Ergonomics

- **Touch Targets:** Interactive controls on mobile should be at least `40px–44px` (`h-10` / `min-h-[44px]`) for comfortable tapping.
- **Navigation Clearance:** Scrollable `<main>` content must keep bottom padding (`pb-24 lg:pb-8`) so `MobileBottomNav` never obscures the last card or action button.
- **States:** Every data view must handle loading, empty state (with a clear icon + explanation + primary CTA), and error feedback (inline or toast).

## Reference

- See [Fintech UI Checklist & Patterns](./references/fintech-ui-checklist.md) for reusable Tailwind v4 + React 19 component snippets.

## Verification

After UI/UX edits:
1. Run `npm run build` to verify Tailwind v4 CSS compilation and TypeScript bundle integrity.
2. Check both Light and Dark mode classes and mobile/desktop breakpoints.
