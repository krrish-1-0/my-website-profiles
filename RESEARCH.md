# Research — `my-website-profiles` (Kaptan Krrish — Digital Studio)

**Date:** 2027-01-02  
**Category:** Independent Developer Studio / Product Launchpad & Directory

## 1. Best-in-Class Reference Patterns (Studied, Not Copied)

1. **Editorial Developer Indexes & Portfolios**
   - *Sources:* [21 Best Portfolio Websites 2026 — Gleam Studio](https://www.gleamstudio.design/blog-post/best-portfolio-websites), [Top 40 Designer Portfolio Sites in 2026 — Typewolf](https://www.typewolf.com/portfolio-sites), [100 Best Portfolio Websites — Muzli](https://muz.li/blog/top-100-most-creative-and-unique-portfolio-websites-of-2025/)
   - *Key takeaways:*
     - Lead with an unmistakable, concise creator statement and clear entry point ("Popular / Featured" or "Start here") above the fold rather than burying work below decorative chrome.
     - Pair clean editorial typography (strong display headline + readable body + technical monospace for domains, counts, and shortcuts) with generous whitespace and disciplined hairline borders.
     - Avoid mobile pitfalls: never hide the identity/action header awkwardly or rely on horizontal marquees that clip on 360px screens.
     - Keep every entry scannable: category/domain signal, crisp title, 1–2 line summary, compact stack/topic tags, and direct launch + source links.

2. **Command Palette & Keyboard-First UX**
   - *Sources:* [Command Palette UI Design, 8 States and 10 Teardowns — Setproduct](https://www.setproduct.com/blog/command-palette-ui-design-guide), [Command Palette UX Pattern — UX Patterns](https://uxpatterns.dev/patterns/advanced/command-palette), [How to Build Accessible Modals with Focus Traps (2026 Guide) — UXPin](https://www.uxpin.com/studio/blog/how-to-build-accessible-modals-with-focus-traps/)
   - *Key takeaways:*
     - Top-anchored modal (not dead-center) with dimmed scrim, internal scroll, visible caret immediately on mount, and `aria-activedescendant` tracking so typing stays uninterrupted while navigating with `ArrowUp`/`ArrowDown`.
     - Stable group headers with item counts (never jump groups erratically between keystrokes) and visible matched-query highlighting so ranking feels transparent.
     - Strict modal focus trap (`Tab`/`Shift+Tab` loop inside the dialog), `Escape` dismissal, and guaranteed focus restoration to the triggering element.
     - Plan default, loading, empty, and error states inside the same container without layout shift.

3. **Performance & Core Web Vitals (LCP < 2.5s, CLS < 0.1)**
   - *Source:* [Optimize Largest Contentful Paint — web.dev](https://web.dev/articles/optimize-lcp)
   - *Key takeaways:*
     - Eliminate bloated, duplicated CSS (`styles.css` is currently 92.6 KB / 3,926 lines with 4 stacked override layers). Replacing it with a clean, consolidated ~18–24 KB stylesheet cuts parse/render-blocking time dramatically.
     - Keep Google Fonts minimal (2 families max: `Manrope` + `JetBrains Mono`, `display=swap`, preconnected) or system-ui fallback metrics to prevent font-swap CLS.
     - Avoid opacity-0 entrance animations on above-the-fold hero elements so LCP paints immediately on first frame.
     - Reserve explicit heights/aspect boxes on dynamic strips (e.g. Quick Launch, category pills, stats) to keep CLS near `0.000`.

4. **Accessibility, SEO & Security Best Practices**
   - Strict WCAG AA contrast (`>= 4.5:1` body, `>= 3:1` UI controls) in both dark and light modes, `>= 44x44px` touch targets on mobile/coarse pointers, visible `:focus-visible` outlines, and full `@media (prefers-reduced-motion: reduce)` support.
   - Add `sitemap.xml`, reference it in `robots.txt`, add a crisp SVG/PNG `og:image` and `twitter:image` asset, align product counts dynamically across copy/metadata, and update `apple-mobile-web-app-capable` to include `mobile-web-app-capable`.
   - Harden `vercel.json` headers with `Strict-Transport-Security`, `Permissions-Policy`, and a clean `Content-Security-Policy` compatible with Google Fonts and inline boot theme script.
