# Audit — `my-website-profiles` (Kaptan Krrish — Digital Studio)

**Audit Date:** 2027-01-02  
**Repository:** `krrish-1-0/my-website-profiles`  
**Live Production URL:** `https://my-website-profiles.vercel.app/`  
**Local Preview Audited:** `http://127.0.0.1:4183/`

## 1. Screenshots Captured (Before)
- Mobile (360×800): `_audit/before/mobile-360.png`
- Tablet (768×1024): `_audit/before/tablet-768.png`
- Desktop (1440×900): `_audit/before/desktop-1440.png`

## 2. Complete Inventory (Nothing May Be Lost)

### Pages & Surfaces
- Single-page directory (`index.html`) with:
  - Sticky topbar (`brand`, `Quick find` Ctrl+K trigger, `Import`, `Export`, `Theme toggle`, `Add website`)
  - Studio overview hero (`hero-identity-card` with avatar, role badge, site counter, headline, bio, 4-item Featured Quick Launch strip + `hero-stats-card` with All products, Live projects, Disciplines, category distribution bar, `Verify all links` button, health summary)
  - Directory controls (search input with `/` shortcut & clear button, sort selector: `default` / `recent` / `az` / `za` / `category`, Grid/List view toggle, category filter tabs including dynamic `All`, `Pinned`, `Recent`, and each category)
  - Product cards grid/list (category marker, status indicator, pin toggle, icon, title, domain, description, collapsible tag chips with `+N`/`Less` and click-to-filter, Lumina research link, GitHub repo link, per-site health check, copy URL, edit, two-click delete confirmation, `Open product ↗` link with visit tracking)
  - Empty state (`Clear filters`, `Research in Lumina ↗`, `Add website`)
  - Footer (owner credit, keyboard hints, two-click `Restore defaults` button)
  - Command Palette modal (`Ctrl+K` / `Cmd+K` with AI Research in Lumina, Websites jump, Actions: Verify links, Add website, Toggle theme, Toggle view, Launch random, Export `sites.js`)
  - Add / Edit Website modal (`#siteModal` with title, icon, URL, optional GitHub repo, category with datalist, status, description, tags, HTTP/HTTPS validation, duplicate-URL protection)
  - Toast notification banner (`#toast`, `aria-live="polite"`)

### Data, Storage Keys & APIs (Must Preserve 100%)
- **Global config:** `window.PROFILE_CONFIG`, `window.MY_WEBSITES` (`sites.js`, 18 entries — all IDs and URLs preserved)
- **`localStorage` keys:**
  1. `webhub_sites_v1`
  2. `webhub_pins_v1`
  3. `webhub_recents_v1`
  4. `webhub_sort_v1`
  5. `webhub_theme`
  6. `webhub_view`
- **Serverless API:** `GET /api/check-sites` and `GET /api/check-sites?id=<id>` (`api/check-sites.js`, read-only allowlisted HEAD/GET availability check)
- **External Integrations:** Lumina AI Search deep-link (`https://lumina-ai-search.vercel.app/?q=...`), GitHub repo links, PWA `manifest.json`, `robots.txt`, `vercel.json`

## 3. Baseline Lighthouse Scores (Mobile Default)
- **Performance:** `73 / 100` (Below 90 target)
- **Accessibility:** `100 / 100`
- **Best Practices:** `100 / 100`
- **SEO:** `100 / 100`
- **Largest Contentful Paint (LCP):** `2.3 s`
- **First Contentful Paint (FCP):** `2.3 s`
- **Total Blocking Time (TBT):** `1,040 ms` (Critical bottleneck)
- **Cumulative Layout Shift (CLS):** `0`
- **Speed Index:** `2.7 s`

## 4. Errors, Broken Links, Performance, Accessibility, Security & SEO Issues

### Performance Issues
1. **Bloated, stacked `styles.css` (92.6 KB / 3,926 lines):** Contains 4 historical override layers stacked in one file. Lighthouse flags **37 KiB unused CSS**, **22 KiB unminified CSS**, and **5.6 s main-thread work / 1,040 ms TBT**.
2. **Render-blocking Google Fonts & CSS:** Loading 3 Google Font families (`DM Sans`, `Manrope`, `JetBrains Mono`) synchronously in `<head>` adds ~470 ms render-blocking delay.
3. **Unminified / heavy runtime animations & cursor spotlight:** Continuous `pointermove` CSS variable updates and heavy backdrop filters degrade main-thread responsiveness.

### Functional & Content Discrepancies
1. **Count mismatch:** `index.html` hardcodes `"19"` in `<meta name="description">`, `og:description`, and `"Verify all 19 links"`, while `sites.js` has **18** websites (and `api/check-sites.js` has 19, including `chess-mind-arena`).
2. **Missing modal focus trap:** Neither `#cmdModal` nor `#siteModal` traps `Tab`/`Shift+Tab` focus, and `#cmdInput` does not use `aria-activedescendant`.
3. **Missing error/loading/offline polish:** When running locally or when `/api/check-sites` is unreachable, error feedback is plain text only; no explicit loading skeleton/indicator on cards during per-card check.
4. **Theme-color mismatch:** Inline boot script uses `#0d1117` / `#f5f7fb` while `app.js` uses `#0b0c10` / `#f6f7f9`.

### Accessibility Issues
1. **Label/content name mismatch (Lighthouse audit failure):** `#headerSearchBtn` visible text is `"Quick find"` while `aria-label` is `"Open Command Palette (Ctrl+K)"` — does not contain the visible text `"Quick find"`.

### Link Check (All 18 `sites.js` URLs)
- Verified via live HTTP HEAD check on 2027-01-02: **18 / 18 returned `200 OK`** (0 broken links).

### SEO & Security Issues
1. **Missing `og:image` and `twitter:image`** despite `twitter:card="summary_large_image"`.
2. **Missing `sitemap.xml`** and sitemap directive in `robots.txt`.
3. **Deprecated meta tag:** `apple-mobile-web-app-capable` without `mobile-web-app-capable`.
4. **Incomplete security headers in `vercel.json`:** Missing `Strict-Transport-Security`, `Permissions-Policy`, and `Content-Security-Policy`.
