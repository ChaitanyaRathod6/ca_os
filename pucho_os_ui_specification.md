# Pucho OS — Master UI Specification

> **Purpose**: This document is the **single source of truth** for the UI of every Pucho OS dashboard (Tally OS, Sales OS, Supply Chain OS, etc.). Hand this file to any AI IDE so it can replicate the exact same look-and-feel. Every color, font, spacing, shadow, animation, component class, and structural pattern is specified below.

> [!IMPORTANT]
> Follow this specification **exactly**. Do not invent new colors, fonts, spacings, or component patterns. All dashboards must look identical in structure, differing only in page-specific content and sidebar menu items.

---

## Table of Contents

1. [Tech Stack & Dependencies](#1-tech-stack--dependencies)
2. [Font System](#2-font-system)
3. [Color Tokens](#3-color-tokens)
4. [Spacing Scale](#4-spacing-scale)
5. [Border Radius Scale](#5-border-radius-scale)
6. [Box Shadow Tokens](#6-box-shadow-tokens)
7. [Animation & Keyframes](#7-animation--keyframes)
8. [Tailwind Config (Full)](#8-tailwind-config-full)
9. [Global CSS (index.css)](#9-global-css-indexcss)
10. [Utility: cn() Helper](#10-utility-cn-helper)
11. [Layout Shell (AdminDashboard)](#11-layout-shell-admindashboard)
12. [Sidebar](#12-sidebar)
13. [Header](#13-header)
14. [Cards](#14-cards)
15. [Buttons](#15-buttons)
16. [Inputs & Forms](#16-inputs--forms)
17. [Modals / Dialogs](#17-modals--dialogs)
18. [Tables (DataTable)](#18-tables-datatable)
19. [Badges & Status Badges](#19-badges--status-badges)
20. [Summary Cards (KPI)](#20-summary-cards-kpi)
21. [Charts (Recharts)](#21-charts-recharts)
22. [Chatbot / FAB Button](#22-chatbot--fab-button)
23. [Scrollbar Styles](#23-scrollbar-styles)
24. [Loading States](#24-loading-states)
25. [Empty States](#25-empty-states)
26. [Error States](#26-error-states)
27. [Powered By Badge](#27-powered-by-badge)
28. [Icon System](#28-icon-system)
29. [Page-Level Patterns](#29-page-level-patterns)
30. [How to Adapt for a New OS](#30-how-to-adapt-for-a-new-os)

---

## 1. Tech Stack & Dependencies

| Category | Technology | Version |
|---|---|---|
| Framework | React | ^18.2.0 |
| Build Tool | Vite | ^5.1.4 |
| Routing | react-router-dom | ^6.22.0 |
| CSS Framework | Tailwind CSS | ^3.4.1 |
| CSS Merge | tailwind-merge | ^2.2.0 |
| Class Merge | clsx | ^2.1.0 |
| Animation | framer-motion | ^11.0.0 |
| Icons | lucide-react | ^0.350.0 |
| Charts | recharts | ^2.12.0 |
| Toast/Notifications | sonner | ^2.0.7 |
| PostCSS Plugins | autoprefixer | ^10.4.18 |
| Error Boundary | react-error-boundary | ^6.1.1 |

### PostCSS Config
```js
export default {
    plugins: {
        tailwindcss: {},
        autoprefixer: {},
    },
}
```

### Vite Config
```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
    plugins: [react()],
    // Add project-specific proxy settings here
})
```

---

## 2. Font System

### Google Fonts Import (in `index.css`)
```css
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap');
```

### Also in `index.html` `<head>`:
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
```

### Font Families (Tailwind Config)
```js
fontFamily: {
    sans: ['"Inter"', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
    display: ['"Inter"', 'sans-serif'],
    mono: ['"JetBrains Mono"', '"Fira Code"', 'monospace'],
},
```

### Usage Rules
| Element | Font | Weight | Size | Tracking |
|---|---|---|---|---|
| Body text | `font-sans` (Inter) | 400 | 14px (text-sm) | normal |
| h1 | `font-sans` | 700 (bold) | text-2xl | tracking-tight |
| h2 | `font-sans` | 600 (semibold) | text-xl | tracking-tight |
| h3 | `font-sans` | 600 (semibold) | text-lg | — |
| h4 | `font-sans` | 600 (semibold) | text-base | — |
| Header title | `font-sans` | 600 (semibold) | text-base | tracking-tight |
| Header subtitle | `font-sans` | 400 | text-[11px] | — |
| Sidebar item text | `font-sans` | 500 (medium) | text-[13px] | — |
| Sidebar logo text | `font-sans` | 600 (semibold) | text-sm | tracking-tight |
| Card title (KPI) | `font-sans` | 700 (bold) | text-[10px] or text-[11px] | tracking-wider, uppercase |
| Card value (KPI) | `font-sans` | 700 (bold) | text-xl to text-2xl | tracking-tight |
| Table header | `font-sans` | 700 (bold) | text-[11px] | tracking-wider, uppercase |
| Table body | `font-sans` | 400 | text-sm | — |
| Badge | `font-sans` | 600 (semibold) | text-xs or text-[11px] | — |
| Monospace (numbers in table) | `font-mono` | 400 | text-sm | — |

### Font Rendering
```css
body {
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
}
```
Use Tailwind class: `antialiased`

---

## 3. Color Tokens

### Brand Colors (Muted Rose)
| Token | Hex | Usage |
|---|---|---|
| `brand-50` | `#fdf3f4` | Lightest tint, active nav bg |
| `brand-100` | `#fbe8ea` | Icon backgrounds, selection bg |
| `brand-200` | `#f5d0d6` | Focus rings, active borders |
| `brand-300` | `#edabb5` | Focus border |
| `brand-400` | `#e07a8e` | Secondary chart color |
| `brand-500` | `#c74b63` | **Primary brand accent**, buttons, chart primary, chatbot send |
| `brand-600` | `#b83a53` | Button hover, chatbot header bg, link color |
| `brand-700` | `#9a2d44` | Button active, active nav text |
| `brand-800` | `#81293c` | — |
| `brand-900` | `#6d2536` | Selection text color |

### Surface Colors
| Token | Hex | Usage |
|---|---|---|
| `surface` (DEFAULT) | `#ffffff` | Cards, modals, sidebar, header bg |
| `surface-secondary` | `#f8f9fb` | Page background, table header bg, hover states |
| `surface-tertiary` | `#f1f3f6` | Icon container bg, deeper backgrounds |
| `surface-border` | `#eaecf0` | All borders — sidebar, header, card, table, dividers |

### Text Colors
| Token | Hex | Usage |
|---|---|---|
| `text-primary` | `#1a1d23` | Main body text, headings, card values |
| `text-secondary` | `#5b5f68` | Secondary labels, description text |
| `text-tertiary` | `#8b8f97` | Timestamps, subtitles, KPI labels |
| `text-muted` | `#aeb2b9` | Placeholders, disabled text |

### Intent Colors (Semantic)
| Intent | BG | Text | Border |
|---|---|---|---|
| `success` | `#ecfdf5` | `#0d7d4a` | `#a7f3d0` |
| `warning` | `#fffbeb` | `#b54708` | `#fde68a` |
| `danger` | `#fef2f2` | `#b91c1c` | `#fecaca` |
| `info` | `#eff6ff` | `#1d4ed8` | `#bfdbfe` |
| `neutral` | `#f9fafb` | `#4b5563` | `#d1d5db` |

> [!CAUTION]
> Never use raw Tailwind colors (red-500, blue-500, etc.) for semantic meaning. Always use the intent tokens.

---

## 4. Spacing Scale

Standard Tailwind spacing + these custom additions:
```js
spacing: {
    '18': '4.5rem',   // 72px
    '88': '22rem',    // 352px
    '112': '28rem',   // 448px
    '128': '32rem',   // 512px
},
```

### Key Spacing Values Used
| Element | Padding/Gap | Value |
|---|---|---|
| Page content | px | `px-4 lg:px-6` |
| Page content | py | `py-5` |
| Card padding | p | `p-4` to `p-6` |
| Sidebar item | height | `h-9` (36px) |
| Sidebar item | px | `px-3` |
| Sidebar item | gap | `gap-3` |
| Sidebar nav | py | `py-3` |
| Sidebar nav | px | `px-3` (expanded), `px-2` (collapsed) |
| Header | height | `h-[56px]` |
| Header | px | `px-4 lg:px-6` |
| Header | gap | `gap-4` |
| Table header cell | px/py | `px-4 py-3` |
| Table body cell | px/py | `px-4 py-3` |
| Grid gap (cards) | gap | `gap-4` to `gap-6` |

---

## 5. Border Radius Scale

```js
borderRadius: {
    'xs': '6px',
    'sm': '8px',
    'md': '12px',
    'lg': '16px',
    'xl': '20px',
    '2xl': '24px',
},
```

### Usage
| Element | Radius |
|---|---|
| Cards | `rounded-2xl` (24px) |
| Buttons (primary/secondary/ghost) | `rounded-xl` (20px) |
| Input fields | `rounded-xl` (20px) |
| Sidebar items | `rounded-xl` (20px) |
| Badges | `rounded-full` |
| Modals | `rounded-3xl` |
| Icon containers | `rounded-xl` (20px) |
| Table search | `rounded-xl` (20px) |
| Dropdown menus | `rounded-xl` (20px) or `rounded-lg` (16px) |

---

## 6. Box Shadow Tokens

```js
boxShadow: {
    'xs': '0 1px 2px rgba(16, 24, 40, 0.04)',
    'sm': '0 1px 3px rgba(16, 24, 40, 0.06), 0 1px 2px rgba(16, 24, 40, 0.04)',
    'md': '0 4px 8px rgba(16, 24, 40, 0.06), 0 2px 4px rgba(16, 24, 40, 0.04)',
    'lg': '0 12px 16px rgba(16, 24, 40, 0.04), 0 4px 8px rgba(16, 24, 40, 0.02)',
    'card': '0 2px 4px rgba(16, 24, 40, 0.03), 0 1px 2px rgba(16, 24, 40, 0.02)',
    'card-hover': '0 8px 16px rgba(16, 24, 40, 0.06), 0 2px 4px rgba(16, 24, 40, 0.02)',
},
```

### Usage
| Element | Shadow |
|---|---|
| Cards (default) | `shadow-card` |
| Cards (hover) | `shadow-card-hover` |
| Modals | `shadow-2xl` |
| Chatbot FAB | `shadow-[0_20px_40px_-5px_rgba(0,0,0,0.3)]` |
| Chatbot window | `shadow-2xl` |
| Tooltips (Recharts) | `boxShadow: '0 4px 12px rgba(0,0,0,0.06)'` |
| Powered-by badge | `shadow-[0_8px_32px_rgba(139,92,246,0.15)]` |

---

## 7. Animation & Keyframes

### Tailwind Keyframes
```js
keyframes: {
    fadeIn: {
        '0%': { opacity: '0' },
        '100%': { opacity: '1' },
    },
    slideUp: {
        '0%': { opacity: '0', transform: 'translateY(12px)' },
        '100%': { opacity: '1', transform: 'translateY(0)' },
    },
    slideDown: {
        '0%': { opacity: '0', transform: 'translateY(-12px)' },
        '100%': { opacity: '1', transform: 'translateY(0)' },
    },
    scaleIn: {
        '0%': { opacity: '0', transform: 'scale(0.95)' },
        '100%': { opacity: '1', transform: 'scale(1)' },
    },
    pulseSoft: {
        '0%, 100%': { opacity: '1' },
        '50%': { opacity: '0.6' },
    },
},
```

### Tailwind Animation Classes
```js
animation: {
    'fade-in': 'fadeIn 0.3s ease-out',
    'slide-up': 'slideUp 0.3s ease-out',
    'slide-down': 'slideDown 0.3s ease-out',
    'scale-in': 'scaleIn 0.2s ease-out',
    'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
},
```

### Transition Timing Functions
```js
transitionTimingFunction: {
    'smooth': 'cubic-bezier(0.4, 0, 0.2, 1)',
    'bounce-sm': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
},
```

### Framer Motion Conventions
| Element | Entry Animation |
|---|---|
| Page content | `animate-fade-in` (Tailwind CSS class) |
| Cards/sections | `initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}` |
| Chatbot panel | `initial={{ opacity: 0, scale: 0.9, y: 20 }}` with spring |
| Modals | `initial={{ scale: 0.95, opacity: 0 }}` |
| Staggered cards | `transition={{ delay: index * 0.06, duration: 0.35, ease: 'easeOut' }}` |
| Clickable cards | `whileHover={{ y: -2 }}` and `whileTap={{ scale: 0.99 }}` |
| FAB button | `whileHover={{ scale: 1.05 }}` and `whileTap={{ scale: 0.95 }}` |

---

## 8. Tailwind Config (Full)

```js
/** @type {import('tailwindcss').Config} */
export default {
    content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
    theme: {
        extend: {
            fontFamily: {
                sans: ['"Inter"', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
                display: ['"Inter"', 'sans-serif'],
                mono: ['"JetBrains Mono"', '"Fira Code"', 'monospace'],
            },
            colors: {
                brand: {
                    50: '#fdf3f4',
                    100: '#fbe8ea',
                    200: '#f5d0d6',
                    300: '#edabb5',
                    400: '#e07a8e',
                    500: '#c74b63',
                    600: '#b83a53',
                    700: '#9a2d44',
                    800: '#81293c',
                    900: '#6d2536',
                },
                surface: {
                    DEFAULT: '#ffffff',
                    secondary: '#f8f9fb',
                    tertiary: '#f1f3f6',
                    border: '#eaecf0',
                },
                text: {
                    primary: '#1a1d23',
                    secondary: '#5b5f68',
                    tertiary: '#8b8f97',
                    muted: '#aeb2b9',
                },
                intent: {
                    success: { bg: '#ecfdf5', text: '#0d7d4a', border: '#a7f3d0' },
                    warning: { bg: '#fffbeb', text: '#b54708', border: '#fde68a' },
                    danger:  { bg: '#fef2f2', text: '#b91c1c', border: '#fecaca' },
                    info:    { bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe' },
                    neutral: { bg: '#f9fafb', text: '#4b5563', border: '#d1d5db' },
                },
            },
            spacing: {
                '18': '4.5rem',
                '88': '22rem',
                '112': '28rem',
                '128': '32rem',
            },
            borderRadius: {
                'xs': '6px',
                'sm': '8px',
                'md': '12px',
                'lg': '16px',
                'xl': '20px',
                '2xl': '24px',
            },
            boxShadow: {
                'xs': '0 1px 2px rgba(16, 24, 40, 0.04)',
                'sm': '0 1px 3px rgba(16, 24, 40, 0.06), 0 1px 2px rgba(16, 24, 40, 0.04)',
                'md': '0 4px 8px rgba(16, 24, 40, 0.06), 0 2px 4px rgba(16, 24, 40, 0.04)',
                'lg': '0 12px 16px rgba(16, 24, 40, 0.04), 0 4px 8px rgba(16, 24, 40, 0.02)',
                'card': '0 2px 4px rgba(16, 24, 40, 0.03), 0 1px 2px rgba(16, 24, 40, 0.02)',
                'card-hover': '0 8px 16px rgba(16, 24, 40, 0.06), 0 2px 4px rgba(16, 24, 40, 0.02)',
            },
            animation: {
                'fade-in': 'fadeIn 0.3s ease-out',
                'slide-up': 'slideUp 0.3s ease-out',
                'slide-down': 'slideDown 0.3s ease-out',
                'scale-in': 'scaleIn 0.2s ease-out',
                'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
            },
            keyframes: {
                fadeIn: {
                    '0%': { opacity: '0' },
                    '100%': { opacity: '1' },
                },
                slideUp: {
                    '0%': { opacity: '0', transform: 'translateY(12px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                slideDown: {
                    '0%': { opacity: '0', transform: 'translateY(-12px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                scaleIn: {
                    '0%': { opacity: '0', transform: 'scale(0.95)' },
                    '100%': { opacity: '1', transform: 'scale(1)' },
                },
                pulseSoft: {
                    '0%, 100%': { opacity: '1' },
                    '50%': { opacity: '0.6' },
                },
            },
            transitionTimingFunction: {
                'smooth': 'cubic-bezier(0.4, 0, 0.2, 1)',
                'bounce-sm': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
            },
        },
    },
    plugins: [],
}
```

---

## 9. Global CSS (index.css)

Copy this file **exactly** as `src/index.css`:

```css
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap');

@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  body {
    @apply bg-surface-secondary text-text-primary font-sans antialiased;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  h1 { @apply text-2xl font-bold tracking-tight; }
  h2 { @apply text-xl font-semibold tracking-tight; }
  h3 { @apply text-lg font-semibold; }
  h4 { @apply text-base font-semibold; }
}

@layer components {
  .card {
    @apply bg-surface rounded-2xl border border-surface-border shadow-card transition-all duration-200;
  }
  .card-hover {
    @apply card hover:shadow-card-hover hover:border-brand-200;
  }
  .card-clickable {
    @apply card-hover cursor-pointer active:scale-[0.99];
  }

  .btn-primary {
    @apply inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl
           bg-brand-500 text-white text-sm font-semibold
           hover:bg-brand-600 active:bg-brand-700
           transition-all duration-200
           disabled:opacity-50 disabled:cursor-not-allowed;
  }
  .btn-secondary {
    @apply inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl
           bg-white text-text-primary text-sm font-medium
           border border-surface-border
           hover:bg-surface-secondary hover:border-brand-200
           active:bg-surface-tertiary
           transition-all duration-200;
  }
  .btn-ghost {
    @apply inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl
           text-text-secondary text-sm font-medium
           hover:bg-surface-secondary hover:text-text-primary
           transition-all duration-200;
  }
  .btn-danger {
    @apply inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl
           bg-intent-danger-bg text-intent-danger-text text-sm font-semibold
           border border-intent-danger-border
           hover:bg-red-100 active:bg-red-200
           transition-all duration-200;
  }

  .input {
    @apply w-full px-4 py-2.5 bg-white border border-surface-border rounded-xl
           text-sm text-text-primary placeholder:text-text-muted
           focus:outline-none focus:ring-2 focus:ring-brand-200 focus:border-brand-300
           transition-all duration-200;
  }

  .badge {
    @apply inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold;
  }
  .badge-success { @apply badge bg-intent-success-bg text-intent-success-text border border-intent-success-border; }
  .badge-warning { @apply badge bg-intent-warning-bg text-intent-warning-text border border-intent-warning-border; }
  .badge-danger  { @apply badge bg-intent-danger-bg text-intent-danger-text border border-intent-danger-border; }
  .badge-info    { @apply badge bg-intent-info-bg text-intent-info-text border border-intent-info-border; }
  .badge-neutral { @apply badge bg-intent-neutral-bg text-intent-neutral-text border border-intent-neutral-border; }

  .divider {
    @apply border-t border-surface-border;
  }
}

@layer utilities {
  .scrollbar-hide {
    -ms-overflow-style: none;
    scrollbar-width: none;
  }
  .scrollbar-hide::-webkit-scrollbar { display: none; }

  .text-balance {
    text-wrap: balance;
  }
}

/* Custom Scrollbar */
.custom-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #d1d5db;
  border-radius: 8px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #9ca3af;
}

/* Smooth transitions on all interactive elements */
a, button, input, select, textarea {
  @apply transition-colors duration-200;
}

/* Selection */
::selection {
  @apply bg-brand-100 text-brand-900;
}
```

---

## 10. Utility: cn() Helper

File: `src/utils/cn.js`

```js
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
```

This is used everywhere for conditional class merging. **Required dependencies: `clsx` + `tailwind-merge`.**

---

## 11. Layout Shell (AdminDashboard)

The outermost layout wraps sidebar + header + main content:

```jsx
<div className="flex h-screen bg-surface-secondary overflow-hidden font-sans text-text-primary">
    <Sidebar isMobileOpen={isMobileOpen} setIsMobileOpen={setIsMobileOpen} />

    <div className="flex-1 flex flex-col ml-0 lg:ml-[232px] overflow-hidden transition-all duration-300">
        <Header onMenuClick={() => setIsMobileOpen(true)} />

        <main className="flex-1 overflow-y-auto custom-scrollbar">
            <div className="px-4 lg:px-6 py-5 max-w-[1600px] mx-auto w-full">
                <Outlet />
            </div>
        </main>
    </div>
    <Chatbot />
</div>
```

### Key Layout Rules
- **Sidebar width (expanded)**: `w-[232px]`
- **Sidebar width (collapsed)**: `w-[68px]`
- **Header height**: `h-[56px]`
- **Main content**: left margin matches sidebar width on `lg:` screens
- **Max content width**: `max-w-[1600px]`, centered with `mx-auto`
- **Content padding**: `px-4 lg:px-6 py-5`
- **Background**: `bg-surface-secondary` (#f8f9fb)
- **Overflow**: `overflow-hidden` on shell, `overflow-y-auto` on main

---

## 12. Sidebar

### Structure

```
<aside> (fixed, full-height)
  ├── Logo Header (h-[56px], border-b)
  │   ├── Pucho Logo (img, h-7)
  │   └── "{OS_NAME}" text (font-semibold, text-sm, tracking-tight)
  ├── Navigation (scrollable, custom-scrollbar)
  │   └── NavLink items (h-9 each)
  ├── Collapse/Expand Button
  └── User Profile Section (border-t)
      ├── Avatar (w-7 h-7 rounded-full)
      ├── Name (text-xs font-semibold)
      └── Email (text-[11px] text-text-tertiary)
```

### Sidebar Container
```
h-screen flex flex-col fixed inset-y-0 left-0 z-30 flex-shrink-0
bg-white border-r border-surface-border
transition-all duration-300 ease-smooth
w-[232px] (expanded) / w-[68px] (collapsed)
```

### Mobile Behavior
- Off-screen by default: `-translate-x-full`
- Shown on `lg:` screens: `lg:translate-x-0`
- When mobile open: `translate-x-0`
- Backdrop overlay: `fixed inset-0 bg-black/20 z-20 lg:hidden backdrop-blur-sm`

### Logo Header
```
flex items-center border-b border-surface-border
px-5 h-[56px] gap-2.5  (expanded)
justify-center h-[56px]  (collapsed)
```
- Logo image: `h-7 object-contain`
- OS Name text: `font-semibold text-text-primary text-sm tracking-tight`

### Navigation Items (NavLink)
```
flex items-center gap-3 h-9 rounded-xl text-[13px] font-medium
transition-all duration-200 group
px-3    (expanded)
justify-center w-9 mx-auto  (collapsed)
```

**Active state**: `bg-brand-50 text-brand-700`
**Inactive state**: `text-text-secondary hover:text-text-primary hover:bg-surface-secondary`
**Disabled state**: `text-gray-400 cursor-not-allowed`

### Nav Icon
```
w-4.5 h-4.5 object-contain opacity-70 flex-shrink-0
```
(Icons are `.svg` or `.png` files, ~18×18px, loaded as `<img>` tags)

### Divider Between Sections
```
divider my-2 mx-1   (expanded)
border-t border-surface-border my-1 mx-2  (collapsed)
```

### Collapse Button
```
w-full flex items-center justify-center gap-2 h-8 rounded-lg
text-xs text-text-tertiary hover:text-text-primary hover:bg-surface-secondary
transition-all
```
Uses inline SVG chevron icons (`«` / `»`).

### User Profile (Bottom)
```
border-t border-surface-border px-3 py-2
  ├── Avatar: <img> w-7 h-7 rounded-full
  ├── Name: text-xs font-semibold text-text-primary truncate
  └── Email: text-[11px] text-text-tertiary truncate
```
Avatar source: `https://api.dicebear.com/7.x/avataaars/svg?seed={username}`

### "Coming Soon" Toast
```
fixed bottom-6 left-6 z-50 animate-slide-up
  └── bg-gray-900 text-white px-4 py-3 rounded-xl shadow-xl
      flex items-center gap-3 text-sm font-medium
      ├── ⚠ (text-yellow-400)
      └── "{Name} — Coming Soon!"
```

---

## 13. Header

### Structure
```
<header> (sticky top-0 z-20)
  ├── Left: Hamburger (mobile) + Title + Subtitle
  └── Right: OS Badge
```

### Container
```
sticky top-0 z-20 w-full
bg-white/80 backdrop-blur-xl
border-b border-surface-border
flex items-center justify-between
px-4 lg:px-6 h-[56px] gap-4
```

### Hamburger Button (mobile only)
```
lg:hidden btn-ghost p-2 -ml-1 rounded-lg
  └── SVG hamburger icon (w-5 h-5, stroke)
```

### Page Title
```
text-base font-semibold text-text-primary tracking-tight truncate
```

### Page Subtitle
```
text-[11px] text-text-tertiary hidden sm:block truncate
```

### OS Badge (right side)
```
hidden sm:inline text-xs font-medium text-text-tertiary
bg-surface-secondary px-3 py-1.5 rounded-lg
```
Text: `"Pucho {OS_NAME}"` (e.g., "Pucho Tally", "Pucho Sales")

### PAGE_META Pattern
Each route maps to a `{ title, desc }` object used by Header:
```js
const PAGE_META = {
  '/admin':        { title: 'Dashboard', desc: 'Overview & key performance metrics' },
  '/admin/route':  { title: 'Page Title', desc: 'Short description of the page' },
  // ... one entry per route
};
```

---

## 14. Cards

### Base Card (`.card` class)
```css
bg-surface rounded-2xl border border-surface-border shadow-card transition-all duration-200
```

### Card with Hover (`.card-hover`)
```css
.card + hover:shadow-card-hover hover:border-brand-200
```

### Clickable Card (`.card-clickable`)
```css
.card-hover + cursor-pointer active:scale-[0.99]
```

### Dashboard Card (CardsGrid)
```
.card p-5 flex flex-col justify-between h-[160px] overflow-hidden min-w-0
  ├── Top Row:
  │   ├── KPI Label: text-text-tertiary text-[11px] font-bold uppercase tracking-wider truncate
  │   ├── KPI Value: text-xl font-bold text-text-primary tracking-tight truncate mt-1
  │   └── Icon Container: w-10 h-10 rounded-xl bg-surface-tertiary flex items-center justify-center
  │       └── Icon: <img> w-5 h-5 object-contain
  └── Bottom: Trend Badge
      └── badge text-[10px] badge-success/badge-danger + arrow icon
```

### Quick-Nav Card
```
.card-clickable p-4
  ├── Top: label + icon box
  ├── Middle: "View All" (text-xl font-bold)
  └── Bottom: description (text-[10px] colored)
```

---

## 15. Buttons

### Primary Button (`.btn-primary`)
```
inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl
bg-brand-500 text-white text-sm font-semibold
hover:bg-brand-600 active:bg-brand-700
transition-all duration-200
disabled:opacity-50 disabled:cursor-not-allowed
```

### Secondary Button (`.btn-secondary`)
```
inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl
bg-white text-text-primary text-sm font-medium
border border-surface-border
hover:bg-surface-secondary hover:border-brand-200
active:bg-surface-tertiary
transition-all duration-200
```

### Ghost Button (`.btn-ghost`)
```
inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl
text-text-secondary text-sm font-medium
hover:bg-surface-secondary hover:text-text-primary
transition-all duration-200
```

### Danger Button (`.btn-danger`)
```
inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl
bg-intent-danger-bg text-intent-danger-text text-sm font-semibold
border border-intent-danger-border
hover:bg-red-100 active:bg-red-200
transition-all duration-200
```

### Black Pill Button (Custom `<Button>` Component)
Used for important CTAs:
```
h-[44px] px-5 rounded-[100px]
bg-black text-white font-['Inter'] font-medium text-[16px]
shadow: 0px 4.4px 8.8px rgba(0,0,0,0.11)
```
Has gloss/highlight overlay and hover states.

---

## 16. Inputs & Forms

### Standard Input (`.input` class)
```
w-full px-4 py-2.5 bg-white border border-surface-border rounded-xl
text-sm text-text-primary placeholder:text-text-muted
focus:outline-none focus:ring-2 focus:ring-brand-200 focus:border-brand-300
transition-all duration-200
```

### Input with Icon (left)
- Container: `relative`
- Icon: `absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted`
- Input: additional `pl-10`

### Search Input (DataTable)
```
w-full pl-10 pr-4 py-2.5
bg-surface-secondary border border-surface-border rounded-xl
text-sm text-text-primary placeholder:text-text-muted
focus:outline-none focus:ring-2 focus:ring-brand-200 focus:border-brand-300
```

### Labels
```
text-sm font-semibold text-gray-700           (standard label)
text-[11px] font-bold text-text-tertiary uppercase  (KPI/settings label)
```

### Select Dropdown
Use the `.input` class on `<select>` elements.

---

## 17. Modals / Dialogs

### Backdrop
```
fixed inset-0 z-[100] flex items-center justify-center
  └── Backdrop: absolute inset-0 bg-black/10 backdrop-blur-[2px] transition-all duration-300
```

### Modal Container
```
relative bg-white rounded-3xl shadow-2xl
w-[480px] max-w-full m-4 p-8
transform transition-all duration-300 scale-100
flex flex-col gap-6 font-['Inter']
```

### Modal Header
```
flex items-center justify-between
  ├── Title: text-xl font-semibold text-gray-900
  └── Close: p-1 rounded-full hover:bg-gray-100 transition-colors
      └── Close icon (img or X from lucide)
```

### Modal Body
```
text-gray-600
```

### Framer Motion Modal Animation
```jsx
initial={{ scale: 0.95, opacity: 0 }}
animate={{ scale: 1, opacity: 1 }}
exit={{ scale: 0.95, opacity: 0 }}
```

---

## 18. Tables (DataTable)

### Container
```
.card overflow-hidden animate-fade-in
```

### Toolbar (above table)
```
p-4 border-b border-surface-border
flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between
```
Contains: Search input, Filter button, Export button

### Filter Button
```
flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium rounded-xl
transition-colors border
```
Active: `bg-brand-50 text-brand-600 border-brand-200`
Inactive: `bg-surface-secondary text-text-secondary border-surface-border hover:bg-surface-tertiary`

Active filter count badge:
```
ml-1 px-1.5 py-0.5 bg-brand-600 text-white rounded-full text-[10px] font-bold
```

### Filter Dropdown
```
absolute top-full mt-1 left-0
bg-white border border-surface-border rounded-xl shadow-lg p-3 min-w-[220px] z-50
```

### Filter Chips (active)
```
inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium
bg-brand-50 text-brand-600 rounded-lg border border-brand-200
```

### Table Header (`<thead>`)
```
<tr className="bg-surface-secondary border-b border-surface-border">
  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-text-tertiary whitespace-nowrap">
```
Sortable headers: `cursor-pointer hover:text-text-primary select-none`

### Table Body (`<tbody>`)
```
<tbody className="divide-y divide-surface-border">
  <tr className="hover:bg-surface-secondary transition-colors">
    <td className="px-4 py-3 text-text-primary">
```
Right-aligned cells (numbers): `text-right font-mono`

### Pagination Footer
```
px-4 py-3 border-t border-surface-border
flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3
```

**Showing X-Y of Z**: `text-xs text-text-tertiary`

**Page size selector**:
```
flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-text-secondary
bg-surface-secondary rounded-lg hover:bg-surface-tertiary transition-colors
```

**Page navigation**:
```
p-2 rounded-lg hover:bg-surface-secondary
disabled:opacity-30 disabled:cursor-not-allowed transition-all
```
Uses `ChevronLeft` / `ChevronRight` from lucide-react.

**Page info**: `text-xs text-text-tertiary`

---

## 19. Badges & Status Badges

### Base Badge (`.badge`)
```css
inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold
```

### Semantic Badge Variants
| Class | BG | Text | Border |
|---|---|---|---|
| `.badge-success` | `bg-intent-success-bg` | `text-intent-success-text` | `border-intent-success-border` |
| `.badge-warning` | `bg-intent-warning-bg` | `text-intent-warning-text` | `border-intent-warning-border` |
| `.badge-danger` | `bg-intent-danger-bg` | `text-intent-danger-text` | `border-intent-danger-border` |
| `.badge-info` | `bg-intent-info-bg` | `text-intent-info-text` | `border-intent-info-border` |
| `.badge-neutral` | `bg-intent-neutral-bg` | `text-intent-neutral-text` | `border-intent-neutral-border` |

### StatusBadge Component
Maps status strings to badge variants:
```
badge text-[11px] + appropriate badge-* class
```

Status → badge mapping:
- Critical, High, Blocked, Overdue, Out of Stock → `badge-danger`
- Medium, In Progress, Pending, Soft Overdue, Carried Forward → `badge-warning`
- Low, Waiting, Inactive, Cancelled, Draft → `badge-neutral`
- Open, Approved, Scheduled, Ready → `badge-info`
- Completed, OK, Active, Matched, Won → `badge-success`

### PriorityBadge
```
badge text-[10px] font-extrabold uppercase
```

---

## 20. Summary Cards (KPI)

### SummaryCard Component
```
.card flex flex-col justify-center min-h-[100px] p-4 overflow-hidden min-w-0
```

Layout:
```
  ├── Title: text-text-tertiary text-[10px] font-bold uppercase tracking-wider truncate
  ├── Value: text-xl lg:text-2xl font-bold tracking-tight leading-tight
  │         (auto-sizes down for long values: text-lg → text-base → text-sm)
  ├── Trend: text-[10px] font-semibold text-text-tertiary mt-0.5 truncate
  └── Icon (right): w-9 h-9 rounded-xl flex items-center justify-center
      └── Lucide icon (w-4 h-4, strokeWidth={1.5})
```

### Color Map for Icon Backgrounds
```js
{
    brand:  { iconBg: 'bg-brand-100',          iconColor: 'text-brand-600' },
    blue:   { iconBg: 'bg-blue-100',           iconColor: 'text-blue-600' },
    green:  { iconBg: 'bg-intent-success-bg',  iconColor: 'text-intent-success-text' },
    amber:  { iconBg: 'bg-intent-warning-bg',  iconColor: 'text-intent-warning-text' },
    red:    { iconBg: 'bg-intent-danger-bg',   iconColor: 'text-intent-danger-text' },
    purple: { iconBg: 'bg-purple-100',         iconColor: 'text-purple-600' },
    indigo: { iconBg: 'bg-indigo-100',         iconColor: 'text-indigo-600' },
}
```

### SummaryCardMini
```
.card p-4 overflow-hidden
  ├── Title: text-text-tertiary text-[11px] font-semibold uppercase tracking-wider mb-1 truncate
  └── Value + Badge: text-lg font-bold tracking-tight truncate
```

---

## 21. Charts (Recharts)

### Common Chart Styling

**CartesianGrid**:
```jsx
<CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eaecf0" />
```

**XAxis**:
```jsx
<XAxis
  dataKey="date"
  tick={{ fontSize: 11, fill: '#8b8f97' }}
  axisLine={{ stroke: '#eaecf0' }}
  tickLine={false}
  dy={8}
/>
```

**YAxis**:
```jsx
<YAxis
  tick={{ fontSize: 11, fill: '#8b8f97' }}
  axisLine={false}
  tickLine={false}
  tickFormatter={(v) => new Intl.NumberFormat('en-US', { notation: 'compact' }).format(v)}
/>
```

**Tooltip**:
```jsx
<Tooltip
  cursor={{ fill: '#f8f9fb' }}
  contentStyle={{
    borderRadius: '12px',
    border: '1px solid #eaecf0',
    boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
    fontSize: '12px'
  }}
  formatter={(v) => formatCurrency(v)}
/>
```

**Legend**:
```jsx
<Legend
  verticalAlign="top"
  align="right"
  height={32}
  iconType="circle"
  wrapperStyle={{ fontSize: '12px' }}
/>
```

### Chart Colors
- Primary: `#c74b63` (brand-500)
- Secondary: `#e07a8e` (brand-400)
- Area gradient: brand-500 from 30% opacity to 5% opacity

### AreaChart Gradient
```jsx
<defs>
  <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
    <stop offset="5%" stopColor="#c74b63" stopOpacity={0.3} />
    <stop offset="95%" stopColor="#c74b63" stopOpacity={0.05} />
  </linearGradient>
</defs>
```

### Bar Sizing
```jsx
<Bar barSize={28} radius={[4, 4, 0, 0]} />
```

### Chart Container Card
```
.card p-6 flex flex-col
  ├── Title: text-base font-semibold text-text-primary mb-1
  ├── Subtitle: text-xs text-text-tertiary mb-4
  └── Chart: flex-1 min-h-[280px]
      └── <ResponsiveContainer width="100%" height="100%">
```

---

## 22. Chatbot / FAB Button

### FAB (Floating Action Button)
```
fixed bottom-16 md:bottom-6 right-6 z-50
w-16 h-16 bg-white rounded-full
shadow-[0_20px_40px_-5px_rgba(0,0,0,0.3)]
flex items-center justify-center
text-brand-500 hover:shadow-brand-200
transition-all group
```
Ripple effect: `absolute inset-0 rounded-full bg-purple-50 opacity-0 group-hover:animate-ping`

### Chat Window
```
fixed bottom-[92px] right-4 md:right-6 md:bottom-24 z-50
bg-white rounded-2xl shadow-2xl border border-gray-200
w-[calc(100%-32px)] md:w-[380px]
h-[calc(100vh-140px)] max-h-[600px]
overflow-hidden flex flex-col origin-bottom-right
```

### Chat Header
```
bg-brand-600 p-4 flex items-center justify-between text-white shadow-md z-10
```
Title: `font-bold text-base`

### Chat Message Bubbles
User: `bg-brand-500 text-white rounded-2xl rounded-br-none`
Bot: `bg-gray-50 border border-gray-100 text-gray-800 rounded-2xl rounded-bl-none`
Both: `max-w-[85%] p-3.5 text-[15px] leading-relaxed shadow-sm`

### Typing Indicator
3 bouncing dots: `w-2 h-2 bg-gray-400 rounded-full animate-bounce`

### Chat Input
```
p-3 bg-white border-t border-gray-100 flex items-center gap-2
  ├── Input: flex-1 bg-gray-50 border-none rounded-xl px-4 py-2.5 text-sm
  └── Send Button: p-2.5 bg-brand-500 text-white rounded-xl
      hover:bg-brand-600 hover:scale-105 active:scale-95
      shadow-md shadow-brand-200
```

---

## 23. Scrollbar Styles

### Hidden Scrollbar (`.scrollbar-hide`)
```css
-ms-overflow-style: none;
scrollbar-width: none;
.scrollbar-hide::-webkit-scrollbar { display: none; }
```

### Custom Thin Scrollbar (`.custom-scrollbar`)
```css
.custom-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #d1d5db;
  border-radius: 8px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #9ca3af;
}
```

---

## 24. Loading States

### Full-page Spinner
```jsx
<div className="flex items-center justify-center h-[60vh]">
  <div className="animate-spin rounded-full h-10 w-10 border-2 border-brand-200 border-t-brand-500" />
</div>
```

### Inline Spinner (small)
Use `Loader2` from `lucide-react`:
```jsx
<Loader2 className="w-4 h-4 text-brand-500 animate-spin" />
```

---

## 25. Empty States

### EmptyState Component
```
.card flex flex-col items-center justify-center p-12 text-center border-dashed border-2
  ├── Icon Container: w-16 h-16 bg-surface-tertiary rounded-2xl flex items-center justify-center mb-4
  │   └── Icon (lucide): w-7 h-7 text-text-muted strokeWidth={1.5}
  ├── Title: text-base font-semibold text-text-primary mb-1
  ├── Description: text-sm text-text-secondary max-w-sm
  └── Action: mt-4 (optional button/link)
```

### DataTable Empty (compact)
```
.card flex flex-col items-center justify-center py-16 text-center
  ├── Icon: w-14 h-14 bg-surface-tertiary rounded-2xl + Search icon (w-6 h-6 text-text-muted)
  ├── Title: text-base font-semibold text-text-primary
  └── Description: text-sm text-text-secondary mt-1
```

---

## 26. Error States

### ErrorFallback Component
```
.card border-intent-danger-border bg-intent-danger-bg
flex flex-col items-center justify-center text-center p-8 min-h-[200px]
  ├── Icon: AlertTriangle (w-8 h-8 text-intent-danger-text mb-3, strokeWidth={1.5})
  ├── Title: text-sm font-semibold text-intent-danger-text
  ├── Message: text-xs text-intent-danger-text/70 mt-1 mb-4 max-w-[250px] truncate
  └── Retry Button: .btn-secondary text-intent-danger-text text-xs
```

---

## 27. Powered By Badge

```jsx
<div className="fixed bottom-6 right-32 z-[9999] pointer-events-none select-none">
    <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-2.5 px-4 py-2 bg-white/90 backdrop-blur-xl rounded-full shadow-[0_8px_32px_rgba(139,92,246,0.15)] border border-white/50"
    >
        <span className="text-[10px] font-black text-slate-400 tracking-widest uppercase">
            Powered By
        </span>
        <img
            src="https://cdn.prod.website-files.com/690ec911550adb97c4a56495/69399fa4c6253325791cd9ce_pucho%20logo.webp"
            alt="Pucho.ai"
            className="h-4 w-auto object-contain"
        />
    </motion.div>
</div>
```

> [!IMPORTANT]
> This badge must appear on **every** Pucho OS dashboard. Position: `fixed bottom-6 right-32`. Always `pointer-events-none`.

---

## 28. Icon System

### Sidebar Icons
- Format: SVG files (`.svg`) stored in `src/assets/icons/`
- Named: `home.svg`, `agents.svg`, `chat.svg`, `flows.svg`, `activity.svg`, `mcp.svg`, `knowledge.svg`, `tools.svg`, `marketplace.svg`, `logout.svg`
- Plus PNG icons: `Property 2=Reports, Property 1=Default.png`, `Property 2=Flag, Property 1=Default.png`, etc.
- Rendered as `<img>` tags: `w-4.5 h-4.5 object-contain opacity-70 flex-shrink-0`

### Inline UI Icons (Lucide React)
- Library: `lucide-react`
- Default size: `w-4 h-4`
- Default `strokeWidth`: `1.5` (for icon containers) or `2` (for interactive elements)
- Common icons used: `Search`, `ChevronLeft`, `ChevronRight`, `ChevronDown`, `ChevronUp`, `Download`, `Filter`, `X`, `ArrowUpDown`, `Send`, `Sparkles`, `AlertTriangle`, `TrendingUp`, `Clock`, `Bell`, `Settings`, `Loader2`

### Dashboard Card Icons
- Stored in `src/assets/icons/` as PNG/SVG
- Rendered in icon containers: `w-10 h-10 rounded-xl bg-surface-tertiary flex items-center justify-center`
- Icon itself: `w-5 h-5 object-contain`

### SummaryCard Icon Containers
- Container: `w-9 h-9 rounded-xl flex items-center justify-center` + color from color map
- Icon: `w-4 h-4` + color from color map, `strokeWidth={1.5}`

---

## 29. Page-Level Patterns

### Page Root Wrapper
```jsx
<div className="space-y-8 animate-fade-in pb-8">
  {/* Page content sections */}
</div>
```

### Section Spacing
- Between major sections: `space-y-8`
- Between minor sections: `space-y-4` or `space-y-6`
- Bottom padding: `pb-8`

### Grid Layouts
```
grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4    (3-column)
grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6    (4-column KPIs)
grid grid-cols-1 lg:grid-cols-2 gap-6                    (2-column charts)
```

### Section Headers (in-page)
```
Title: text-base font-semibold text-text-primary mb-1
Subtitle: text-xs text-text-tertiary mb-4
```

### Tab/Filter Bar Pattern
```
flex flex-wrap gap-2 mb-6
  └── Tab Button (each):
      px-3 py-2 text-xs font-medium rounded-xl transition-colors border
      Active: bg-brand-50 text-brand-700 border-brand-200
      Inactive: bg-surface-secondary text-text-secondary border-surface-border hover:bg-surface-tertiary
```

---

## 30. How to Adapt for a New OS

### Step-by-Step Checklist

1. **Copy the project scaffold** — same `package.json` dependencies, same `vite.config.js`, `postcss.config.js`.

2. **Copy these files exactly (no changes)**:
   - `tailwind.config.js` — the **full** config from Section 8
   - `src/index.css` — the **full** CSS from Section 9
   - `src/utils/cn.js` — the cn() helper
   - `src/assets/icons/` — the **full** icon set (all SVGs and PNGs)
   - `src/assets/pucho_logo_latest.png` — the sidebar logo
   - `src/components/ui/Button.jsx`
   - `src/components/ui/Input.jsx`
   - `src/components/ui/Modal.jsx`
   - `src/components/shared/DataTable.jsx`
   - `src/components/shared/EmptyState.jsx`
   - `src/components/shared/ErrorFallback.jsx`
   - `src/components/shared/StatusBadge.jsx`
   - `src/components/shared/SummaryCard.jsx`
   - `src/components/ErrorBoundary.jsx`

3. **Copy and customize these files**:
   - `src/components/dashboard/Header.jsx` — Change `PAGE_META` entries to match the new OS's pages. Change the badge text from `"Pucho Tally"` to `"Pucho {OS_NAME}"`.
   - `src/components/dashboard/Sidebar.jsx` — Change `SIDEBAR_ITEMS` array to list the new OS's pages. Keep the same icon set. Change the OS name text next to the logo.
   - `src/components/dashboard/Chatbot.jsx` — Change the `SUGGESTION_LIST` and webhook URL. Keep all UI styling identical.
   - `src/pages/AdminDashboard.jsx` — Change routes in the `<Outlet>` if needed, but the **layout structure must be identical**.
   - `src/App.jsx` — Change route definitions. Keep the Powered By badge.

4. **For each new page**, follow these patterns:
   - Wrap content in `<div className="space-y-8 animate-fade-in pb-8">`
   - Use `SummaryCard` / `SummaryCardMini` for KPI grids
   - Use `DataTable` for all tabular data
   - Use `StatusBadge` / `PriorityBadge` for status rendering
   - Use `.card` / `.card-hover` / `.card-clickable` for card containers
   - Use `.btn-primary`, `.btn-secondary`, `.btn-ghost` for buttons
   - Use `.input` for form inputs
   - Use Recharts with the exact chart styling from Section 21
   - Use `EmptyState` for no-data scenarios
   - Use `ErrorFallback` via `react-error-boundary`

5. **index.html** — Change `<title>` to `"Pucho {OS_NAME} Dashboard"`. Keep the same Google Fonts links.

### What MUST Stay Identical Across All OS Dashboards

| Aspect | Rule |
|---|---|
| Font | Inter (all weights). JetBrains Mono for numbers. |
| Colors | Exact same brand, surface, text, intent token values |
| Sidebar width | 232px expanded, 68px collapsed |
| Sidebar bg | `bg-white`, `border-r border-surface-border` |
| Sidebar logo height | `h-7` |
| Sidebar item height | `h-9` |
| Sidebar item text | `text-[13px] font-medium` |
| Sidebar active state | `bg-brand-50 text-brand-700` |
| Sidebar divider | `divider my-2 mx-1` |
| Header height | `h-[56px]` |
| Header bg | `bg-white/80 backdrop-blur-xl` |
| Header title | `text-base font-semibold text-text-primary tracking-tight` |
| Header subtitle | `text-[11px] text-text-tertiary` |
| Card border-radius | `rounded-2xl` |
| Card border | `border border-surface-border` |
| Card shadow | `shadow-card` / `shadow-card-hover` |
| Table header | `text-[11px] font-bold uppercase tracking-wider text-text-tertiary` |
| Badge styles | Exact same 5 intent badge classes |
| Button styles | Exact same 4 button classes |
| Input focus ring | `ring-2 ring-brand-200 border-brand-300` |
| Modal radius | `rounded-3xl` |
| Scrollbar | 4px thin custom scrollbar |
| Animations | Same keyframes and framer-motion patterns |
| Powered By badge | Always present, exact same code |
| Page background | `bg-surface-secondary` (#f8f9fb) |
| Max content width | `max-w-[1600px]` |

### What Changes Per OS

| Aspect | What to Change |
|---|---|
| `PAGE_META` in Header | Page titles and descriptions for this OS |
| `SIDEBAR_ITEMS` in Sidebar | Menu items specific to this OS |
| OS Name text | e.g., "Tally OS" → "Sales OS" |
| Badge text | e.g., "Pucho Tally" → "Pucho Sales" |
| `<title>` in index.html | "Pucho Sales Dashboard" |
| Page components | The actual page content (CardsGrid, tables, charts) |
| Chatbot suggestions | Domain-specific suggestions for the AI assistant |
| Data services | API endpoints and data fetching |
| Route definitions | Routes in App.jsx matching the OS's pages |

---

> [!TIP]
> When in doubt, always refer back to the Pucho Tally OS codebase as the gold-standard reference implementation. Every new OS should be visually indistinguishable from Tally OS in terms of shell, layout, spacing, typography, colors, and component styling.
