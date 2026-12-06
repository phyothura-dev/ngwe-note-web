# UI/UX Design Engineering Rules

These rules apply to all UI components, styles, layouts, and interactive flows in `src/`.

## 1. Design Tokens & Visual Consistency
- **Use Warm Editorial Tailwind v4 semantic tokens and surface hierarchy:**
  - Light: `--color-paper` (`#fff9f7`) canvas, `--color-card` (`#fffdfc`) cards, `--color-muted-surface` (`#faf6f4`), `--color-blush` (`#fdecec`), `--color-line` (`#ecdeda`) hairline borders, `--color-ink` (`#2b2024`) text, `--color-muted` (`#716164`) secondary text.
  - Dark: `#161213` canvas, `#1f191b` cards, `#261f22` muted surface, `#33292c` hairline borders, `#f5ece9` text, `#b0a2a5` secondary text.
- **Keep financial color semantics consistent (Option A):** Deep Teal (`#25867d` / `dark:#4db6ac`) for primary actions & income/positive, Crimson (`#a63d40` / `dark:#e57373`) for expenses/negative/danger, Amber for warnings/due dates.
- **Typography Pairing:** `Fraunces` (`font-serif-display`) for display/section headings, `DM Sans` + `Noto Sans Myanmar` for UI/body, `JetBrains Mono` / `tabular-nums` for numbers.
- **Maintain WCAG AA contrast** across both Light and Dark themes.

## 2. Financial Typography & Alignment
- **Always use `tabular-nums`** on currency values, account balances, percentages, and numeric table/list columns.
- **Prevent text clipping on bilingual (Myanmar/English) UI:** Use `min-w-0` on flex containers and comfortable line-heights for Myanmar text.

## 3. Accessibility & Keyboard Ergonomics
- **Every icon-only button must include an `aria-label`.**
- **Every modal/dialog must include `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, and `Escape` key dismissal.**
- **Preserve clear keyboard focus indicators** using `focus-visible:ring-2 focus-visible:ring-blue-500/40`.
- **Respect `prefers-reduced-motion`** for CSS and Motion transitions.

## 4. Responsive & Mobile-First Layout
- **Ensure mobile touch targets are comfortably sized** (`>= 40px` height/hit area for primary controls).
- **Keep bottom navigation clearance** (`pb-24 lg:pb-8`) on scrollable viewports so fixed bottom bars never overlap content.
- **Provide clear empty, loading, and error states** with actionable feedback.

## 5. Verification
- After UI/UX changes, run `npm run build` to verify CSS and TypeScript compilation.
