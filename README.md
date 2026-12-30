# Kaptan Krrish — Website Profiles

A fast, curated directory and launchpad of live websites, creator suites, AI tools, and web apps built by Kaptan Krrish.

**Live:** https://my-website-profiles.vercel.app

## Features
- Instant search (`/` or `Ctrl+K`), clickable tag filters, category tabs, and sorting (`Pinned First`, `A–Z`, `Z–A`, `Category`)
- Pin/favorite cards persisted in `localStorage`
- Grid & List density views, zero-FOUC dark/light theme toggle
- 1-click live launch, copy URL, GitHub repository links, and Import/Export `sites.js`

## 2026 Digital Studio refresh

The portfolio has a redesigned editorial layout with a distinct product-directory experience, responsive grid/list cards, category browsing, quick search, and a focused command palette. Existing add/edit, pinning, recent-site tracking, import/export, and theme preferences remain part of the application.

The six existing browser storage keys and the existing site record IDs are preserved. The catalogue now includes Clarity Hub (Questions Hub) alongside the existing 18 entries. The refreshed static site continues to use the existing Vercel deployment configuration.

To preview locally, run `python -m http.server 4183` from this directory and open `http://127.0.0.1:4183/`.

## Prime Digital Studio — 2026

The directory uses a responsive editorial launchpad layout with a dark/light theme, pinned and recent quick launches, and a search experience that covers names, categories, descriptions, domains and tags.

### Working tools
- Launch, copy, pin, edit and remove a website card.
- Add websites with HTTP/HTTPS validation and duplicate-URL protection.
- Search by name, capability, category, domain or tag; use category filters and sorting.
- Switch between grid and list layouts, and use Ctrl+K for the command palette or / for search.
- Import JSON arrays, exported sites.js files, or objects with a sites or websites array. Imports merge with the existing directory instead of replacing it.
- Export the full current catalogue as sites.js.
- Run a per-site or all-site availability check from the new allowlisted /api/check-sites Vercel function. Checks are read-only and do not modify the listed websites.

The original 19 website records and their IDs are retained. The live endpoint checks only the URLs explicitly listed in api/check-sites.js.
