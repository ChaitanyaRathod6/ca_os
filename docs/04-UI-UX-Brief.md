# 04 — UI/UX Brief

## CA Practice OS v2

---

## Design System

**Source:** pucho-frontend skill (minimal SaaS design system)

**Philosophy:** Clean, soft, minimal. Light background, generous whitespace, low cognitive load. Soft elevation (low-blur shadows), never harsh. Rounded corners everywhere (12-16px). Soft pastel palette with Pucho violet as the brand accent. Progressive disclosure with clear feedback for loading/success/error.

### Color Tokens

| Token | Hex | Usage |
|---|---|---|
| `brand` | `#8b5cf6` | Pucho violet — primary accent |
| `brand-600` | `#5833EF` | Deep violet — login gradient top, primary buttons |
| `brand-700` | `#3A10CE` | Deepest violet — login gradient bottom |
| `brand-50` | `#F5F3FF` | Tint for soft fills / hovers |
| `ink` | `#111834` | Primary text |
| `ink-muted` | `#6B7280` | Secondary text, labels |
| `ink-faint` | `#9CA3AF` | Timestamps, placeholder |
| `canvas` | `#FAFAFF` | App background |
| `canvas-soft` | `#F8F9FC` | Card hover, table header bg |
| `line` | `#F0F0F0` | Hairline borders |
| `ok` | `#16A34A` | Success (text), `#ECFDF3` (bg) |
| `warn` | `#D97706` | Warning (text), `#FFFBEB` (bg) |
| `err` | `#DC2626` | Error (text), `#FEF2F2` (bg) |
| `off` | `#6B7280` | Inactive (text), `#F3F4F6` (bg) |

### Typography

| Element | Font | Weight | Size |
|---|---|---|---|
| Body | Inter | 400 | 14px (`text-sm`) |
| Headings | Inter | 600 (`font-semibold`) | 16-24px |
| KPI values | Inter | 700 (`font-bold`) | 30px (`text-3xl`) |
| Display numbers | Space Grotesk | 600 | 30px |
| Labels | Inter | 400 | 12px (`text-xs`), `text-ink-muted` |
| Status pills | Inter | 500 (`font-medium`) | 12px |

### Border Radius

- Cards: `rounded-2xl` (16px)
- Buttons: `rounded-full` (999px)
- Inputs: `rounded-2xl` (14px)
- Modals: `rounded-3xl` (24px)

### Shadows

- Card: `0 2px 10px rgba(0,0,0,0.04)`
- Card hover: `0 12px 24px rgba(0,0,0,0.06)`
- Soft: `0 1px 3px rgba(0,0,0,0.05)`
- Focus ring: `0 0 0 3px rgba(139,92,246,0.15)`

### Spacing

8px grid. Component inner padding 16-24px (`p-4` to `p-6`). Cards: `border border-line`, `shadow-card`.

---

## Canonical Login

**Source:** pucho-frontend §6 — reproduced verbatim

- Floating mascots with stagger/rotation/hover animations
- Violet ambient gradient background (`#5833EF → #3A10CE`)
- Glassmorphism card
- Mouse-tracking radial glow
- Responsive grid with mascot/illustration on left, form on right
- Only `handleSubmit` wiring may change (connect to Supabase Auth)
- Markup, classes, assets, and animations must remain byte-for-byte

---

## Branding Badge

**Source:** pucho-frontend §7 — reproduced verbatim

- Position: `fixed bottom-6 right-6 z-[9999]`
- Content: "Powered By" + Pucho.ai logo
- Style: `bg-white/90 backdrop-blur-xl rounded-full shadow`
- Framer Motion entrance animation
- Placed at root `App.jsx`, just before closing Router/Provider tag

---

## Header-Title Rule

**Source:** pucho-frontend §3

1. Header `<h1>` = active menu item's label via `titleForPath()`. Never hardcoded.
2. Pages render content only — NEVER their own page-title `<h1>`.
3. Sidebar label and header title both come from `src/config/nav.js` NAV array.
4. Layout shell: `flex h-screen overflow-hidden`, no gap between sidebar and body.

---

## Dashboard UX Specification

### KPI Tiles (4)

| Tile | Icon | Metric | Source |
|---|---|---|---|
| Total Clients | Users | Count | `clients` table |
| Open Notices | AlertTriangle | Count (status != closed) | `notices` table |
| Pending Documents | FileText | Count (status = pending) | `documents` table |
| Firm Credits | CreditCard | credits_remaining / credits_total | `firmBilling` table |

Component: `<StatCard>` — large bold value (`text-3xl font-bold`), muted label, soft icon chip (`bg-brand-50 text-brand`), optional delta pill.

### deltaColor() Utility

```js
// Reverse-logic for metrics where LOWER is better
// Normal metrics: increase → green, decrease → red
// Reverse metrics: decrease → green, increase → red
const REVERSE_METRICS = ['openNotices', 'pendingDocuments', 'itcAtRisk', 'overdueCount'];

function deltaColor(metric, delta) {
  const isReverse = REVERSE_METRICS.includes(metric);
  if (delta === 0) return 'text-ink-muted';
  if (isReverse) return delta < 0 ? 'text-ok' : 'text-err';
  return delta > 0 ? 'text-ok' : 'text-err';
}
```

### Notice Table

- Columns: Client, Department, Section, Due Date, AI Draft Status, Actions
- StatusPill per notice: `pending | drafting | ready | sent | closed`
- Row click → expands AI draft panel (inline, not modal)

### Recon Chart

- AreaChart: monthly GSTR-2B total vs books total
- Brand gradient fill, soft grid, minimal axes
- Tooltip shows both values + difference
- Wrapped in `<Card>`, uses `<ResponsiveContainer>`

### Firm Health Bar

- Horizontal bar with 4 weighted segments:
  - Compliance (50%): green if >95% on-time, amber if 80-95%, red if <80%
  - Notices (25%): green if 0 overdue, amber if 1-3, red if >3
  - Documents (15%): green if >90% submitted, amber if 60-90%, red if <60%
  - Billing (10%): green if >50% credits remaining, amber if 20-50%, red if <20%
- Overall health percentage displayed at end
- Updates on Dashboard load + manual refresh (WF-3)

---

## Component Patterns (all from pucho-frontend §4)

| Component | Usage |
|---|---|
| `<Card>` | Every content section — soft bg, hairline border, low shadow, rounded-2xl |
| `<StatCard>` | KPI tiles — large bold number, muted label, soft icon chip |
| `<Button>` | Primary = brand gradient fill, pill, subtle hover; Secondary = outline; Ghost = muted |
| `<Input>` | Label above, rounded-2xl, soft brand focus ring |
| `<StatusPill>` | Soft bg only — `bg-ok-bg text-ok`, `bg-err-bg text-err`, `bg-warn-bg text-warn`, `bg-off-bg text-off` |
| `<DataGrid>` | @tanstack/react-table with search, sort, paginate |
| `<Skeleton>` | Pulsing gray rectangles on initial load |
| `<EmptyState>` | Illustration + text + CTA for empty tables |
| `<ErrorFallback>` | Generic message + "Try again" button — never expose `error.message` |

---

## Responsive

- Desktop-first (1440px baseline)
- Stat grids: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`
- Tables: horizontal scroll on small screens
- Sidebar: fixed width (240px) on desktop, hamburger overlay on <768px
- Modals: full-width on mobile

---

## Overrides

None — full Pucho default design system. No brand override, no dark mode, no reference app beyond Pucho defaults.