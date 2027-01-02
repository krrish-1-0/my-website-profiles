# Redesign Plan — `my-website-profiles` (Kaptan Krrish — Digital Studio)

**Date:** 2027-01-02  
**Brand Family:** Studio Hub & Creator OS (per `design-contract.md`)  
**Aesthetic Direction:** Editorial precision, high-contrast neutral canvas, disciplined hairline borders, crisp typography, zero generic AI gradients or visual noise.

## 1. Design System

### Color Tokens (Dark Default + Crisp Light Mode, WCAG AA >= 4.5:1)
- **Dark Mode (`[data-theme="dark"]`):**
  - Canvas: `#090b0f`
  - Surface / Card: `#11141b`
  - Elevated Surface: `#171b24`
  - Hairline Border: `rgba(255, 255, 255, 0.09)` / Strong: `rgba(255, 255, 255, 0.16)`
  - Ink Primary: `#f3f5f8`
  - Ink Secondary: `#a1a9b8` (contrast > 7:1 on `#11141b`)
  - Ink Muted: `#8791a4` (contrast > 5.0:1 on `#11141b`)
  - Accent (Editorial Cobalt): `#5b8cff` (buttons use `#2563eb` with `#ffffff` text, contrast > 4.6:1)
  - Live Emerald: `#22c55e` | Beta Amber: `#f59e0b` | Issue Rose: `#ef4444`
- **Light Mode (`[data-theme="light"]`):**
  - Canvas: `#f7f8fa`
  - Surface / Card: `#ffffff`
  - Elevated Surface: `#f0f2f6`
  - Hairline Border: `rgba(15, 23, 42, 0.10)` / Strong: `rgba(15, 23, 42, 0.18)`
  - Ink Primary: `#0f172a`
  - Ink Secondary: `#475569` (contrast > 7.5:1)
  - Ink Muted: `#526075` (contrast > 6.0:1)
  - Accent: `#2563eb` (with `#ffffff` text)

### Typography & Spacing
- **Fonts:** `Manrope` (UI & display) + `JetBrains Mono` (domains, counts, keyboard shortcuts) loaded non-blocking (`media="print" onload="this.media='all'"` + fallback system stack so LCP paints immediately with zero render blocking and zero CLS).
- **Hierarchy:** Display `clamp(1.75rem, 3.2vw, 2.5rem)`, Section `1.25rem`, Card Title `1.02rem`, Body `0.9375rem` (15px), Mono Meta `0.78rem` with `font-variant-numeric: tabular-nums`.
- **Spacing:** Strict 4px grid (`4 / 8 / 12 / 16 / 24 / 32 / 48px`), max container width `1240px`.
- **Touch & Motion:** `>= 44px` touch targets on mobile (`< 640px`), `150ms ease-out` transitions, full `@media (prefers-reduced-motion: reduce)` support.

## 2. Prioritized Improvements (Ranked by Visitor Benefit)

| Priority | Change | Visitor Benefit | Feasibility |
|---|---|---|---|
| **P1 (Critical)** | **Replace 92.6 KB / 3,926-line stacked `styles.css` with a single clean ~18 KB editorial stylesheet** + non-blocking Google Fonts | Lifts Lighthouse Performance from **73 -> 95+**, cuts TBT from 1,040ms to < 100ms, eliminates 470ms render-blocking delay and 37 KiB unused CSS. | Frontend-only |
| **P2 (High)** | **Editorial Studio Hero & Card Redesign** — cleaner visual hierarchy, scannable product cards with domain badge, live health pill, clear primary `Open ↗` CTA, uncluttered utility bar, and crisp Grid + List layouts across 360px / 768px / 1440px | Faster scanning and launching on mobile, tablet, and desktop; removes visual bloat and awkward wrapping. | Frontend-only |
| **P3 (High)** | **Accessible Command Palette & Modal Focus Trap** — fix `#headerSearchBtn` `aria-label` mismatch (`Quick find — Open Command Palette`), add `Tab`/`Shift+Tab` focus trap to `#cmdModal` and `#siteModal`, add `aria-activedescendant` + matched query highlighting in Command Palette | Full keyboard-only accessibility, passes every Lighthouse A11y audit including `label-content-name-mismatch`. | Frontend-only |
| **P4 (Medium)** | **State Completeness & Count Accuracy** — dynamically sync product count (18) in hero, meta, and `Verify all N links` button; add clean per-card checking spinner/state, clear error/offline banner in health check, and form inline validation error state | Honest, accurate UI copy and clear feedback during loading, empty, and error states. | Frontend-only |
| **P5 (Medium)** | **SEO & Security Hardening** — add `og-card.svg` + `og:image`/`twitter:image`, add `sitemap.xml`, update `robots.txt`, add `mobile-web-app-capable`, harden `vercel.json` with HSTS, Permissions-Policy, and CSP | Stronger social sharing previews, search crawlability, and browser security posture. | Frontend-only |

## 3. Data Preservation Checklist
- Keep all 18 entries, IDs, and URLs in `sites.js` untouched.
- Keep all 6 `localStorage` keys (`webhub_sites_v1`, `webhub_pins_v1`, `webhub_recents_v1`, `webhub_sort_v1`, `webhub_theme`, `webhub_view`) identical.
- Keep `api/check-sites.js` contract (`GET /api/check-sites` and `?id=...`) intact.
