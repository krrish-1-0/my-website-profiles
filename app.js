(() => {
  'use strict';

  const STORAGE_KEY = 'webhub_sites_v1';
  const PINS_KEY = 'webhub_pins_v1';
  const RECENTS_KEY = 'webhub_recents_v1';
  const SORT_KEY = 'webhub_sort_v1';
  const THEME_KEY = 'webhub_theme';
  const VIEW_KEY = 'webhub_view';
  const LUMINA_BASE = 'https://lumina-ai-search.vercel.app/';
  const HEALTH_ENDPOINT = '/api/check-sites';

  const CAT_COLORS = ['#22C55E', '#38BDF8', '#F59E0B', '#A855F7', '#EC4899', '#14B8A6'];

  // DOM Elements
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  const profileNameEl = document.getElementById('profileName');
  const profileAvatarEl = document.getElementById('profileAvatar');
  const profileRoleEl = document.getElementById('profileRole');
  const profileBioEl = document.getElementById('profileBio');
  const footerOwnerEl = document.getElementById('footerOwner');
  const siteCounterEl = document.getElementById('siteCounter');
  const visibleCountBadgeEl = document.getElementById('visibleCountBadge');
  const statTotalEl = document.getElementById('statTotal');
  const statLiveEl = document.getElementById('statLive');
  const statCategoriesEl = document.getElementById('statCategories');
  const statCategoryBarEl = document.getElementById('statCategoryBar');
  const quickLaunchStripEl = document.getElementById('quickLaunchStrip');
  const healthCheckBtn = document.getElementById('healthCheckBtn');
  const healthSummaryEl = document.getElementById('healthSummary');

  const headerSearchBtn = document.getElementById('headerSearchBtn');
  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  const searchKbd = document.getElementById('searchKbd');
  const sortSelect = document.getElementById('sortSelect');
  const categoryFiltersEl = document.getElementById('categoryFilters');
  const resultsAnnouncementEl = document.getElementById('resultsAnnouncement');
  const sitesGridEl = document.getElementById('sitesGrid');
  const emptyStateEl = document.getElementById('emptyState');
  const emptyResearchBtn = document.getElementById('emptyResearchBtn');

  const viewGridBtn = document.getElementById('viewGridBtn');
  const viewListBtn = document.getElementById('viewListBtn');

  const themeToggleBtn = document.getElementById('themeToggle');
  const addSiteBtn = document.getElementById('addSiteBtn');
  const emptyAddBtn = document.getElementById('emptyAddBtn');
  const emptyClearBtn = document.getElementById('emptyClearBtn');
  const importBtn = document.getElementById('importBtn');
  const importFileInput = document.getElementById('importFileInput');
  const exportBtn = document.getElementById('exportBtn');
  const resetDemoBtn = document.getElementById('resetDemoBtn');

  // Command Palette Elements
  const cmdModal = document.getElementById('cmdModal');
  const cmdInput = document.getElementById('cmdInput');
  const cmdList = document.getElementById('cmdList');
  const closeCmdBtn = document.getElementById('closeCmdBtn');

  // Modal Elements
  const siteModal = document.getElementById('siteModal');
  const modalTitle = document.getElementById('modalTitle');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const cancelModalBtn = document.getElementById('cancelModalBtn');
  const siteForm = document.getElementById('siteForm');
  const formErrorEl = document.getElementById('formError');

  const siteIdInput = document.getElementById('siteId');
  const siteTitleInput = document.getElementById('siteTitle');
  const siteIconInput = document.getElementById('siteIcon');
  const siteUrlInput = document.getElementById('siteUrl');
  const siteRepoInput = document.getElementById('siteRepo');
  const siteCategoryInput = document.getElementById('siteCategory');
  const siteStatusInput = document.getElementById('siteStatus');
  const siteDescInput = document.getElementById('siteDesc');
  const siteTagsInput = document.getElementById('siteTags');

  const toastEl = document.getElementById('toast');
  const toastMessageEl = document.getElementById('toastMessage');

  // State
  let sites = loadSites();
  let pinnedIds = loadPins();
  let recentsMap = loadRecents();
  let sortMode = loadSortMode();
  let activeCategory = 'All';
  let searchQuery = '';
  let viewMode = loadViewMode();
  const expandedTagCards = new Set();
  let toastTimer = null;
  let pendingDeleteId = null;
  let pendingReset = false;
  let lastFocusedEl = null;
  let cmdActiveIdx = 0;
  let cmdItems = [];
  const linkHealth = new Map();
  let checkingSiteId = '';
  let healthCheckBusy = false;

  // Helpers
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function highlightMatch(text, query) {
    const safe = escapeHtml(text);
    const q = String(query || '').trim();
    if (!q) return safe;
    const escapedQ = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return safe.replace(new RegExp(`(${escapedQ})`, 'ig'), '<mark>$1</mark>');
  }

  function safeUrl(rawUrl) {
    const trimmed = String(rawUrl || '').trim();
    if (!trimmed) return '#';
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : 'https://' + trimmed;
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '#';
      if (!parsed.hostname || parsed.username || parsed.password) return '#';
      return parsed.href;
    } catch {
      return '#';
    }
  }

  async function copyText(text) {
    const value = String(text || '');
    if (!value) throw new Error('Nothing to copy');
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return;
    }
    const field = document.createElement('textarea');
    field.value = value;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    field.style.pointerEvents = 'none';
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand('copy');
    field.remove();
    if (!copied) throw new Error('Clipboard permission unavailable');
  }

  function getDomain(url) {
    try {
      const parsed = new URL(safeUrl(url));
      return parsed.hostname.replace(/^www\./, '');
    } catch {
      return url;
    }
  }

  function buildLuminaUrl(query) {
    const q = String(query || '').trim();
    return q ? `${LUMINA_BASE}?q=${encodeURIComponent(q)}` : LUMINA_BASE;
  }

  function getStatusDotClass(status) {
    switch ((status || '').toLowerCase()) {
      case 'live': return 'dot-live';
      case 'in progress': return 'dot-wip';
      case 'beta': return 'dot-beta';
      case 'archived': return 'dot-archived';
      default: return 'dot-live';
    }
  }

  function showToast(message) {
    if (toastMessageEl) toastMessageEl.textContent = message;
    else toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  function showFormError(msg) {
    if (!formErrorEl) return;
    if (!msg) {
      formErrorEl.textContent = '';
      formErrorEl.classList.add('hidden');
      return;
    }
    formErrorEl.textContent = msg;
    formErrorEl.classList.remove('hidden');
  }

  function trapFocus(container, e) {
    if (e.key !== 'Tab') return;
    const focusables = container.querySelectorAll(
      'a[href], button:not([disabled]), input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function syncSearchChrome() {
    const hasText = Boolean(searchInput.value);
    if (clearSearchBtn) clearSearchBtn.classList.toggle('hidden', !hasText);
    if (searchKbd) searchKbd.classList.toggle('hidden', hasText);
    if (emptyResearchBtn) {
      emptyResearchBtn.href = buildLuminaUrl(searchQuery.trim() || 'latest AI web apps');
    }
  }

  function syncHealthBtnLabel() {
    if (!healthCheckBtn || healthCheckBusy) return;
    const label = healthCheckBtn.querySelector('span');
    if (label) label.textContent = `Verify all ${sites.length} links`;
  }

  // Storage (preserving all 6 exact keys)
  function loadSites() {
    const defaults = Array.isArray(window.MY_WEBSITES) ? window.MY_WEBSITES : [];
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const byId = new Map(defaults.map((d) => [d.id, d]));
          const existingIds = new Set(parsed.map((s) => s.id));
          const merged = parsed.map((s) => {
            const def = byId.get(s.id);
            return def && !s.repo && def.repo ? { ...s, repo: def.repo } : s;
          });
          defaults.forEach((d) => {
            if (!existingIds.has(d.id)) merged.push({ ...d });
          });
          return merged;
        }
      }
    } catch {}
    return defaults.map((d) => ({ ...d }));
  }

  function saveSites() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sites));
    } catch {
      showToast('Could not save to browser storage.');
    }
  }

  function loadPins() {
    try {
      const saved = localStorage.getItem(PINS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return new Set(parsed);
      }
    } catch {}
    return new Set();
  }

  function savePins() {
    try { localStorage.setItem(PINS_KEY, JSON.stringify(Array.from(pinnedIds))); } catch {}
  }

  function loadRecents() {
    try {
      const saved = localStorage.getItem(RECENTS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return {};
  }

  function recordVisit(siteId) {
    if (!siteId) return;
    recentsMap[siteId] = Date.now();
    try { localStorage.setItem(RECENTS_KEY, JSON.stringify(recentsMap)); } catch {}
    renderCategories();
    renderQuickLaunch();
  }

  function loadSortMode() {
    try {
      const saved = localStorage.getItem(SORT_KEY);
      if (['default', 'recent', 'az', 'za', 'category'].includes(saved)) return saved;
    } catch {}
    return 'default';
  }

  function setSortMode(mode) {
    sortMode = ['default', 'recent', 'az', 'za', 'category'].includes(mode) ? mode : 'default';
    if (sortSelect) sortSelect.value = sortMode;
    try { localStorage.setItem(SORT_KEY, sortMode); } catch {}
    renderSites();
  }

  function loadViewMode() {
    try {
      return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid';
    } catch {
      return 'grid';
    }
  }

  function setViewMode(mode) {
    viewMode = mode === 'list' ? 'list' : 'grid';
    try { localStorage.setItem(VIEW_KEY, viewMode); } catch {}
    sitesGridEl.classList.toggle('view-list', viewMode === 'list');
    const isGrid = viewMode === 'grid';
    viewGridBtn.classList.toggle('active', isGrid);
    viewGridBtn.setAttribute('aria-pressed', String(isGrid));
    viewListBtn.classList.toggle('active', !isGrid);
    viewListBtn.setAttribute('aria-pressed', String(!isGrid));
  }

  // Profile & Theme
  function initProfile() {
    const cfg = window.PROFILE_CONFIG || {};
    if (cfg.name) profileNameEl.textContent = cfg.name;
    if (cfg.initials) profileAvatarEl.textContent = cfg.initials;
    if (cfg.role) profileRoleEl.textContent = cfg.role;
    if (cfg.bio) profileBioEl.textContent = cfg.bio;
    if (cfg.owner) footerOwnerEl.textContent = cfg.owner;
  }

  function applyThemeMeta(theme) {
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', theme === 'light' ? '#FAFAFA' : '#050507');
    }
  }

  function initTheme() {
    let saved = 'dark';
    try { saved = localStorage.getItem(THEME_KEY) || 'dark'; } catch {}
    document.documentElement.setAttribute('data-theme', saved);
    applyThemeMeta(saved);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem(THEME_KEY, next); } catch {}
    applyThemeMeta(next);
  }

  // Stats & Categories
  function updateStats(counts) {
    const total = sites.length;
    const liveCount = sites.filter((s) => {
      const checked = linkHealth.get(s.id);
      return checked ? checked.ok : (s.status || 'Live').toLowerCase() === 'live';
    }).length;
    siteCounterEl.textContent = `${total} ${total === 1 ? 'Website' : 'Websites'}`;
    if (statTotalEl) statTotalEl.textContent = String(total);
    if (statLiveEl) statLiveEl.textContent = String(liveCount);
    if (statCategoriesEl) statCategoriesEl.textContent = String(counts.size);
    syncHealthBtnLabel();

    if (statCategoryBarEl && total > 0) {
      statCategoryBarEl.innerHTML = Array.from(counts.entries())
        .map(([cat, count], idx) => {
          const pct = ((count / total) * 100).toFixed(1);
          const color = CAT_COLORS[idx % CAT_COLORS.length];
          return `<span class="stat-bar-seg" style="width:${pct}%;background:${color};" title="${escapeHtml(cat)}: ${count}"></span>`;
        })
        .join('');
    }
  }

  function renderCategories() {
    const counts = new Map();
    let pinnedCount = 0;
    let recentCount = 0;
    sites.forEach((site) => {
      const cat = (site.category || 'Uncategorized').trim();
      counts.set(cat, (counts.get(cat) || 0) + 1);
      if (pinnedIds.has(site.id)) pinnedCount++;
      if (recentsMap[site.id]) recentCount++;
    });

    const categories = ['All'];
    if (pinnedCount > 0) categories.push('Pinned');
    if (recentCount > 0) categories.push('Recent');
    categories.push(...Array.from(counts.keys()));

    if (!categories.includes(activeCategory)) activeCategory = 'All';

    categoryFiltersEl.innerHTML = categories
      .map((cat) => {
        const count = cat === 'All' ? sites.length : cat === 'Pinned' ? pinnedCount : cat === 'Recent' ? recentCount : (counts.get(cat) || 0);
        const label = cat === 'Pinned' ? '★ Pinned' : cat === 'Recent' ? 'Recent' : cat;
        const isActive = cat === activeCategory;
        return `<button class="filter-pill ${isActive ? 'active' : ''}" data-category="${escapeHtml(cat)}" type="button" role="tab" aria-selected="${isActive}"><span>${escapeHtml(label)}</span><span class="filter-count">${count}</span></button>`;
      })
      .join('');

    updateStats(counts);
  }

  function getFilteredSites() {
    const q = searchQuery.trim().toLowerCase();
    const filtered = sites.filter((site) => {
      const cat = (site.category || 'Uncategorized').trim();
      if (activeCategory === 'Pinned' && !pinnedIds.has(site.id)) return false;
      if (activeCategory === 'Recent' && !recentsMap[site.id]) return false;
      if (!['All', 'Pinned', 'Recent'].includes(activeCategory) && cat !== activeCategory) return false;
      if (!q) return true;
      const haystack = [
        site.title, site.url, site.repo, site.category, site.description, site.status,
        ...(Array.isArray(site.tags) ? site.tags : [])
      ].join(' ').toLowerCase();
      return haystack.includes(q);
    });

    const sorted = [...filtered];
    if (activeCategory === 'Recent' || sortMode === 'recent') {
      sorted.sort((a, b) => (recentsMap[b.id] || 0) - (recentsMap[a.id] || 0));
    } else if (sortMode === 'az') {
      sorted.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    } else if (sortMode === 'za') {
      sorted.sort((a, b) => (b.title || '').localeCompare(a.title || ''));
    } else if (sortMode === 'category') {
      sorted.sort((a, b) => (a.category || '').localeCompare(b.category || '') || (a.title || '').localeCompare(b.title || ''));
    } else {
      sorted.sort((a, b) => Number(pinnedIds.has(b.id)) - Number(pinnedIds.has(a.id)));
    }
    return sorted;
  }

  function renderTagsMarkup(siteId, rawTags) {
    const tags = Array.isArray(rawTags) ? rawTags.filter(Boolean) : [];
    if (!tags.length) return '';
    const isExpanded = expandedTagCards.has(siteId);
    const maxVisible = 3;
    const visible = isExpanded ? tags : tags.slice(0, maxVisible);
    const overflowCount = tags.length - maxVisible;
    const chips = visible
      .map((t) => `<button class="tag-chip" type="button" data-action="filter-tag" data-tag="${escapeHtml(t)}" title="Filter by ${escapeHtml(t)}">${escapeHtml(t)}</button>`)
      .join('');
    if (!isExpanded && overflowCount > 0) {
      return `<div class="site-tags">${chips}<button class="tag-chip tag-more" type="button" data-action="expand-tags" data-id="${escapeHtml(siteId)}" aria-label="Show ${overflowCount} more tags">+${overflowCount}</button></div>`;
    }
    if (isExpanded && overflowCount > 0) {
      return `<div class="site-tags">${chips}<button class="tag-chip tag-more" type="button" data-action="collapse-tags" data-id="${escapeHtml(siteId)}" aria-label="Show fewer tags">Less</button></div>`;
    }
    return `<div class="site-tags">${chips}</div>`;
  }

  function renderSites() {
    const filtered = getFilteredSites();
    sitesGridEl.classList.toggle('view-list', viewMode === 'list');
    const countLabel = `${filtered.length} ${filtered.length === 1 ? 'product' : 'products'}`;
    if (visibleCountBadgeEl) visibleCountBadgeEl.textContent = countLabel;
    if (resultsAnnouncementEl) resultsAnnouncementEl.textContent = `Showing ${countLabel}.`;

    if (filtered.length === 0) {
      sitesGridEl.innerHTML = '';
      emptyStateEl.classList.remove('hidden');
      return;
    }

    emptyStateEl.classList.add('hidden');
    sitesGridEl.innerHTML = filtered.map((site, idx) => {
      const url = safeUrl(site.url);
      const repoUrl = site.repo ? safeUrl(site.repo) : '';
      const domain = getDomain(url);
      const icon = site.icon && site.icon.trim() ? escapeHtml(site.icon.trim()) : '🌐';
      const checked = linkHealth.get(site.id);
      const isChecking = checkingSiteId === site.id;
      const status = isChecking ? 'Checking…' : checked ? (checked.ok ? ((checked.httpStatus || 200) + ' OK · ' + (checked.latencyMs || 0) + 'ms') : 'Unavailable') : (site.status || 'Live');
      const dotClass = isChecking ? 'dot-wip' : checked ? (checked.ok ? 'dot-live' : 'dot-down') : getStatusDotClass(status);
      const tagsHtml = renderTagsMarkup(site.id, site.tags);
      const isPinned = pinnedIds.has(site.id);
      const researchUrl = buildLuminaUrl(`Deep analysis and best practices for ${site.title} (${site.category || 'Web App'})`);
      const accent = CAT_COLORS[idx % CAT_COLORS.length];

      const repoBtn = repoUrl && repoUrl !== '#'
        ? `<a class="btn-card-icon" href="${escapeHtml(repoUrl)}" target="_blank" rel="noopener noreferrer" title="GitHub repository" aria-label="View GitHub repository for ${escapeHtml(site.title)}"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55 0-.27-.01-1.15-.02-2.09-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.19-3.08-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11.02 11.02 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.66.79.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/></svg></a>`
        : '';

      return `<article class="site-card ${isPinned ? 'is-pinned' : ''} ${isChecking ? 'is-checking' : ''}" data-id="${escapeHtml(site.id)}" style="--card-accent:${accent}">
        <div class="site-card-topline">
          <span class="site-category"><span class="category-marker" aria-hidden="true"></span>${escapeHtml(site.category || 'General')}</span>
          <div class="site-card-meta">
            <span class="card-status" title="Status: ${escapeHtml(status)}"><span class="status-dot ${dotClass}" aria-hidden="true"></span><span>${escapeHtml(status)}</span></span>
            <button class="btn-pin ${isPinned ? 'active' : ''}" type="button" data-action="pin" data-id="${escapeHtml(site.id)}" title="${isPinned ? 'Unpin' : 'Pin to top'}" aria-label="${isPinned ? 'Unpin' : 'Pin'} ${escapeHtml(site.title)}" aria-pressed="${isPinned}">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="${isPinned ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
            </button>
          </div>
        </div>
        <div class="site-card-heading">
          <div class="site-icon-box" aria-hidden="true">${icon}</div>
          <div class="card-titles">
            <h3 class="site-title" title="${escapeHtml(site.title)}">${escapeHtml(site.title)}</h3>
            <span class="site-domain" title="${escapeHtml(url)}">${escapeHtml(domain)}</span>
          </div>
        </div>
        <p class="site-desc">${escapeHtml(site.description || 'No description added yet.')}</p>
        ${tagsHtml}
        <div class="card-foot">
          <div class="card-utility-actions">
            <a class="btn-card-icon" href="${escapeHtml(researchUrl)}" target="_blank" rel="noopener noreferrer" title="Research in Lumina" aria-label="Research ${escapeHtml(site.title)} in Lumina"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/></svg></a>
            ${repoBtn}
            <button class="btn-card-icon" type="button" data-action="check-link" data-id="${escapeHtml(site.id)}" title="Verify availability" aria-label="Verify availability for ${escapeHtml(site.title)}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 3v5c0 5-3.4 8-8 10-4.6-2-8-5-8-10V6l8-3z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/></svg></button>
            <button class="btn-card-icon" type="button" data-action="copy" data-url="${escapeHtml(url)}" title="Copy link" aria-label="Copy link for ${escapeHtml(site.title)}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></button>
            <button class="btn-card-icon" type="button" data-action="edit" data-id="${escapeHtml(site.id)}" title="Edit" aria-label="Edit ${escapeHtml(site.title)}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
            <button class="btn-card-icon danger" type="button" data-action="delete" data-id="${escapeHtml(site.id)}" title="Delete" aria-label="Delete ${escapeHtml(site.title)}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
          </div>
          <a class="btn-open" href="${escapeHtml(url)}" data-action="visit" data-id="${escapeHtml(site.id)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${escapeHtml(site.title)}"><span>Open</span><span aria-hidden="true">↗</span></a>
        </div>
      </article>`;
    }).join('');
  }

  function renderQuickLaunch() {
    if (!quickLaunchStripEl) return;
    const ranked = [...sites].sort((a, b) => {
      const pinDiff = Number(pinnedIds.has(b.id)) - Number(pinnedIds.has(a.id));
      if (pinDiff) return pinDiff;
      return (recentsMap[b.id] || 0) - (recentsMap[a.id] || 0);
    });
    quickLaunchStripEl.innerHTML = ranked.slice(0, 4).map((site, index) => {
      const url = safeUrl(site.url);
      return `<a class="quick-chip ${index === 0 ? 'quick-chip-accent' : ''}" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" data-quick-site="${escapeHtml(site.id)}" title="Open ${escapeHtml(site.title)}"><span class="quick-chip-mark">${String(index + 1).padStart(2, '0')}</span><span class="quick-chip-name">${escapeHtml(site.title)}</span><span class="chip-arrow" aria-hidden="true">↗</span></a>`;
    }).join('');
  }

  async function runHealthCheck(siteId = '') {
    if (healthCheckBusy) return;
    healthCheckBusy = true;
    checkingSiteId = siteId;
    if (healthCheckBtn) {
      healthCheckBtn.disabled = true;
      const label = healthCheckBtn.querySelector('span');
      if (label) label.textContent = siteId ? 'Checking…' : 'Checking all links…';
    }
    if (healthSummaryEl) {
      healthSummaryEl.classList.remove('is-error');
      if (!siteId) healthSummaryEl.textContent = 'Checking each website endpoint…';
    }
    if (siteId) renderSites();

    try {
      const endpoint = HEALTH_ENDPOINT + (siteId ? '?id=' + encodeURIComponent(siteId) : '');
      const response = await fetch(endpoint, { method: 'GET', cache: 'no-store', headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      (payload.results || []).forEach((result) => linkHealth.set(result.id, result));
      checkingSiteId = '';
      renderAll();
      const online = Number(payload.online || 0);
      const total = Number(payload.total || (payload.results || []).length);
      const issues = total - online;
      if (healthSummaryEl) {
        healthSummaryEl.textContent = issues === 0
          ? `All ${total} websites responded · checked ${new Date(payload.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
          : `${online} of ${total} websites responded · ${issues} need attention.`;
      }
      if (siteId) {
        const result = linkHealth.get(siteId);
        showToast(result && result.ok ? `Website responded · HTTP ${result.httpStatus}` : 'Website needs attention.');
      } else {
        showToast(issues === 0 ? `All ${total} website links are responding.` : `${online}/${total} websites are responding.`);
      }
    } catch {
      checkingSiteId = '';
      if (siteId) renderSites();
      if (healthSummaryEl) {
        healthSummaryEl.classList.add('is-error');
        healthSummaryEl.textContent = 'Live check endpoint unavailable here. Your saved website links still open directly.';
      }
      showToast('Link check endpoint unavailable in this environment.');
    } finally {
      healthCheckBusy = false;
      if (healthCheckBtn) healthCheckBtn.disabled = false;
      syncHealthBtnLabel();
    }
  }

  function renderAll() {
    renderCategories();
    renderSites();
    syncSearchChrome();
    renderQuickLaunch();
  }

  function focusSearch() {
    searchInput.focus();
    searchInput.select();
  }

  // Command Palette
  function buildCmdItems(rawQuery) {
    const q = (rawQuery || '').trim();
    const ql = q.toLowerCase();
    const list = [];

    if (q) {
      list.push({
        group: 'AI Research',
        iconSvg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/></svg>',
        title: `Research "${q}" in Lumina AI`,
        meta: 'Deep Web',
        run: () => window.open(buildLuminaUrl(q), '_blank', 'noopener,noreferrer')
      });
    }

    sites.forEach((s) => {
      const hay = [s.title, s.category, s.url, s.description, ...(s.tags || [])].join(' ').toLowerCase();
      if (!ql || hay.includes(ql)) {
        list.push({
          group: 'Websites',
          icon: s.icon || '🌐',
          title: s.title,
          meta: getDomain(s.url),
          run: () => {
            recordVisit(s.id);
            window.open(safeUrl(s.url), '_blank', 'noopener,noreferrer');
          }
        });
      }
    });

    const actions = [
      { group: 'Actions', iconSvg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l8 3v5c0 5-3.4 8-8 10-4.6-2-8-5-8-10V6l8-3z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/></svg>', title: 'Verify all website links', meta: 'Live check', run: () => runHealthCheck() },
      { group: 'Actions', iconSvg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>', title: 'Add New Website', meta: 'Modal', run: () => openModal() },
      { group: 'Actions', iconSvg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 3v18"/></svg>', title: 'Toggle Dark / Light Theme', meta: 'Theme', run: () => toggleTheme() },
      { group: 'Actions', iconSvg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>', title: viewMode === 'grid' ? 'Switch to List View' : 'Switch to Grid View', meta: 'Layout', run: () => setViewMode(viewMode === 'grid' ? 'list' : 'grid') },
      {
        group: 'Actions',
        iconSvg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 17L17 7"/><path d="M7 7h10v10"/></svg>',
        title: 'Launch Random Website',
        meta: 'Explore',
        run: () => {
          if (!sites.length) return;
          const pick = sites[Math.floor(Math.random() * sites.length)];
          recordVisit(pick.id);
          window.open(safeUrl(pick.url), '_blank', 'noopener,noreferrer');
        }
      },
      { group: 'Actions', iconSvg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14"/><polyline points="19 12 12 19 5 12"/></svg>', title: 'Export sites.js', meta: 'Backup', run: () => exportSitesJs() }
    ];

    actions.forEach((a) => {
      if (!ql || `${a.title} ${a.meta}`.toLowerCase().includes(ql)) list.push(a);
    });

    return list;
  }

  function renderCmdPalette() {
    if (!cmdList || !cmdInput) return;
    const rawQ = cmdInput.value.trim();
    cmdItems = buildCmdItems(rawQ);
    if (cmdActiveIdx >= cmdItems.length) cmdActiveIdx = 0;

    if (!cmdItems.length) {
      cmdInput.removeAttribute('aria-activedescendant');
      cmdList.innerHTML = `<div class="cmd-group-label" style="justify-content:center;padding:24px;">No matching sites or actions.</div>`;
      return;
    }

    const groupCounts = new Map();
    cmdItems.forEach((it) => groupCounts.set(it.group, (groupCounts.get(it.group) || 0) + 1));

    let lastGroup = '';
    cmdList.innerHTML = cmdItems
      .map((item, i) => {
        const hdr = item.group !== lastGroup
          ? `<div class="cmd-group-label"><span>${escapeHtml(item.group)}</span><span>${groupCounts.get(item.group)}</span></div>`
          : '';
        lastGroup = item.group;
        const optId = `cmd-opt-${i}`;
        const active = i === cmdActiveIdx;
        return `${hdr}<button type="button" id="${optId}" class="cmd-item ${active ? 'is-active' : ''}" data-cmd-idx="${i}" role="option" aria-selected="${active}"><span class="cmd-item-main"><span class="cmd-item-icon" aria-hidden="true">${item.iconSvg ? item.iconSvg : escapeHtml(item.icon)}</span><span class="cmd-item-title">${highlightMatch(item.title, rawQ)}</span></span><span class="cmd-item-meta">${escapeHtml(item.meta)}</span></button>`;
      })
      .join('');

    cmdInput.setAttribute('aria-activedescendant', `cmd-opt-${cmdActiveIdx}`);
    const activeEl = cmdList.querySelector('.cmd-item.is-active');
    if (activeEl) activeEl.scrollIntoView({ block: 'nearest' });
  }

  function openCmdPalette() {
    if (!cmdModal) { focusSearch(); return; }
    lastFocusedEl = document.activeElement;
    cmdActiveIdx = 0;
    cmdInput.value = '';
    cmdModal.classList.remove('hidden');
    renderCmdPalette();
    cmdInput.focus();
  }

  function closeCmdPalette() {
    if (!cmdModal) return;
    cmdModal.classList.add('hidden');
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  }

  // Modal Logic
  function openModal(site = null) {
    lastFocusedEl = document.activeElement;
    showFormError('');
    if (site) {
      modalTitle.textContent = 'Edit website';
      siteIdInput.value = site.id;
      siteTitleInput.value = site.title || '';
      siteIconInput.value = site.icon || '';
      siteUrlInput.value = site.url || '';
      if (siteRepoInput) siteRepoInput.value = site.repo || '';
      siteCategoryInput.value = site.category || '';
      siteStatusInput.value = site.status || 'Live';
      siteDescInput.value = site.description || '';
      siteTagsInput.value = Array.isArray(site.tags) ? site.tags.join(', ') : '';
    } else {
      modalTitle.textContent = 'Add website';
      siteForm.reset();
      siteIdInput.value = '';
      siteStatusInput.value = 'Live';
    }
    siteModal.classList.remove('hidden');
    siteTitleInput.focus();
  }

  function closeModal() {
    siteModal.classList.add('hidden');
    showFormError('');
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    const id = siteIdInput.value.trim();
    const title = siteTitleInput.value.trim();
    const url = safeUrl(siteUrlInput.value);
    const repoRaw = siteRepoInput ? siteRepoInput.value.trim() : '';
    const repo = repoRaw ? safeUrl(repoRaw) : '';
    const icon = siteIconInput.value.trim() || '🌐';
    const category = siteCategoryInput.value.trim() || 'Productivity & Tools';
    const status = siteStatusInput.value;
    const description = siteDescInput.value.trim();
    const tags = siteTagsInput.value.split(',').map((t) => t.trim()).filter(Boolean);

    if (!title || url === '#') {
      showFormError('Enter a website name and a valid HTTP or HTTPS URL.');
      return;
    }
    if (repoRaw && repo === '#') {
      showFormError('GitHub repository URL must be a valid HTTP or HTTPS link.');
      return;
    }
    const duplicate = sites.find((site) => site.url && safeUrl(site.url) === url && site.id !== id);
    if (duplicate) {
      showFormError('That website URL is already listed in your directory.');
      return;
    }

    if (id) {
      sites = sites.map((s) =>
        s.id === id ? { ...s, title, url, repo: repo === '#' ? '' : repo, icon, category, status, description, tags } : s
      );
      expandedTagCards.delete(id);
      showToast(`Updated "${title}"`);
    } else {
      sites.unshift({
        id: `site-${Date.now()}`,
        title,
        url,
        ...(repo && repo !== '#' ? { repo } : {}),
        icon,
        category,
        status,
        description,
        tags
      });
      showToast(`Added "${title}"`);
    }

    saveSites();
    renderAll();
    closeModal();
  }

  function exportSitesJs() {
    const profileJson = JSON.stringify(window.PROFILE_CONFIG || {}, null, 2);
    const sitesJson = JSON.stringify(sites, null, 2);
    const content = `/**\n * MY WEBSITE PROFILES — Data Configuration\n */\n\nwindow.PROFILE_CONFIG = ${profileJson};\n\nwindow.MY_WEBSITES = ${sitesJson};\n`;
    const blob = new Blob([content], { type: 'application/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sites.js';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast('Exported sites.js backup.');
  }

  function handleImportFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '');
        let parsed = null;
        if (/\.json$/i.test(file.name)) {
          parsed = JSON.parse(text);
        } else {
          const match = text.match(/window\.MY_WEBSITES\s*=\s*(\[[\s\S]*\])\s*;?/);
          if (match) parsed = JSON.parse(match[1]);
        }
        if (parsed && !Array.isArray(parsed)) {
          parsed = Array.isArray(parsed.sites) ? parsed.sites : parsed.websites;
        }
        if (!Array.isArray(parsed) || parsed.length === 0) {
          showToast('No valid website entries found in file.');
          return;
        }
        const merged = new Map(sites.map((site) => [site.id, { ...site }]));
        let importedCount = 0;
        parsed.forEach((raw) => {
          if (!raw || typeof raw !== 'object' || !String(raw.title || '').trim()) return;
          const safeWebsiteUrl = safeUrl(raw.url);
          if (safeWebsiteUrl === '#') return;
          const safeRepoUrl = raw.repo ? safeUrl(raw.repo) : '';
          const matchingById = raw.id ? merged.get(String(raw.id)) : null;
          const matchingByUrl = Array.from(merged.values()).find((site) => safeUrl(site.url) === safeWebsiteUrl);
          const existing = matchingById || matchingByUrl;
          const id = existing ? existing.id : (raw.id ? String(raw.id) : `site-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
          merged.set(id, {
            ...(existing || {}),
            id,
            title: String(raw.title).trim(),
            url: safeWebsiteUrl,
            repo: safeRepoUrl && safeRepoUrl !== '#' ? safeRepoUrl : '',
            icon: String(raw.icon || '🌐').slice(0, 4),
            category: String(raw.category || 'Productivity & Tools').trim(),
            status: ['Live', 'In Progress', 'Beta', 'Archived'].includes(raw.status) ? raw.status : 'Live',
            description: String(raw.description || '').trim(),
            tags: Array.isArray(raw.tags) ? raw.tags.map((tag) => String(tag).trim()).filter(Boolean).slice(0, 30) : []
          });
          importedCount++;
        });
        if (importedCount === 0) {
          showToast('No usable website entries were found in that file.');
          return;
        }
        sites = Array.from(merged.values());
        saveSites();
        renderAll();
        showToast(`Merged ${importedCount} entries · ${sites.length} websites total.`);
      } catch {
        showToast('Could not parse file. Use a JSON array or exported sites.js.');
      } finally {
        importFileInput.value = '';
      }
    };
    reader.readAsText(file, 'UTF-8');
  }

  function clearFilters() {
    activeCategory = 'All';
    searchQuery = '';
    searchInput.value = '';
    renderAll();
  }

  // Event Listeners
  themeToggleBtn.addEventListener('click', toggleTheme);
  addSiteBtn.addEventListener('click', () => openModal());
  emptyAddBtn.addEventListener('click', () => openModal());
  if (emptyClearBtn) emptyClearBtn.addEventListener('click', clearFilters);
  closeModalBtn.addEventListener('click', closeModal);
  cancelModalBtn.addEventListener('click', closeModal);
  if (closeCmdBtn) closeCmdBtn.addEventListener('click', closeCmdPalette);
  exportBtn.addEventListener('click', exportSitesJs);

  if (importBtn && importFileInput) {
    importBtn.addEventListener('click', () => importFileInput.click());
    importFileInput.addEventListener('change', handleImportFile);
  }

  if (sortSelect) {
    sortSelect.value = sortMode;
    sortSelect.addEventListener('change', (e) => setSortMode(e.target.value));
  }

  if (headerSearchBtn) headerSearchBtn.addEventListener('click', openCmdPalette);

  if (cmdModal) {
    cmdModal.addEventListener('click', (e) => { if (e.target === cmdModal) closeCmdPalette(); });
    cmdModal.addEventListener('keydown', (e) => trapFocus(cmdModal, e));
    cmdInput.addEventListener('input', () => { cmdActiveIdx = 0; renderCmdPalette(); });
    cmdList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cmd-idx]');
      if (!btn) return;
      const item = cmdItems[Number(btn.getAttribute('data-cmd-idx'))];
      closeCmdPalette();
      if (item) item.run();
    });
  }

  if (clearSearchBtn) {
    clearSearchBtn.addEventListener('click', () => {
      searchInput.value = '';
      searchQuery = '';
      renderSites();
      syncSearchChrome();
      searchInput.focus();
    });
  }

  viewGridBtn.addEventListener('click', () => setViewMode('grid'));
  viewListBtn.addEventListener('click', () => setViewMode('list'));

  resetDemoBtn.addEventListener('click', () => {
    if (!pendingReset) {
      pendingReset = true;
      showToast('Click Restore defaults again to reset to sites.js');
      setTimeout(() => { pendingReset = false; }, 3500);
      return;
    }
    pendingReset = false;
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    sites = Array.isArray(window.MY_WEBSITES) ? window.MY_WEBSITES.map((d) => ({ ...d })) : [];
    expandedTagCards.clear();
    linkHealth.clear();
    clearFilters();
    showToast('Restored default sites from sites.js');
  });

  siteModal.addEventListener('click', (e) => { if (e.target === siteModal) closeModal(); });
  siteModal.addEventListener('keydown', (e) => trapFocus(siteModal, e));
  siteForm.addEventListener('submit', handleFormSubmit);

  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    syncSearchChrome();
    renderSites();
  });

  categoryFiltersEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-category]');
    if (!btn) return;
    activeCategory = btn.getAttribute('data-category');
    renderAll();
  });

  if (quickLaunchStripEl) {
    quickLaunchStripEl.addEventListener('click', (e) => {
      const link = e.target.closest('[data-quick-site]');
      if (!link) return;
      e.preventDefault();
      const destination = link.href;
      recordVisit(link.getAttribute('data-quick-site'));
      window.open(destination, '_blank', 'noopener,noreferrer');
    });
  }

  if (healthCheckBtn) healthCheckBtn.addEventListener('click', () => runHealthCheck());

  sitesGridEl.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-action');
    if (action === 'visit') {
      recordVisit(btn.getAttribute('data-id'));
      return;
    }
    if (action === 'pin') {
      const id = btn.getAttribute('data-id');
      if (pinnedIds.has(id)) {
        pinnedIds.delete(id);
        showToast('Unpinned website');
      } else {
        pinnedIds.add(id);
        showToast('Pinned to top');
      }
      savePins();
      renderAll();
    } else if (action === 'expand-tags') {
      expandedTagCards.add(btn.getAttribute('data-id'));
      renderSites();
    } else if (action === 'collapse-tags') {
      expandedTagCards.delete(btn.getAttribute('data-id'));
      renderSites();
    } else if (action === 'filter-tag') {
      const tag = btn.getAttribute('data-tag') || '';
      searchInput.value = tag;
      searchQuery = tag;
      syncSearchChrome();
      renderSites();
      showToast(`Filtered by tag: ${tag}`);
    } else if (action === 'copy') {
      try {
        await copyText(btn.getAttribute('data-url'));
        showToast('Link copied to clipboard');
      } catch {
        showToast('Copy failed — please copy manually.');
      }
    } else if (action === 'check-link') {
      await runHealthCheck(btn.getAttribute('data-id'));
    } else if (action === 'edit') {
      const target = sites.find((s) => s.id === btn.getAttribute('data-id'));
      if (target) openModal(target);
    } else if (action === 'delete') {
      const id = btn.getAttribute('data-id');
      const target = sites.find((s) => s.id === id);
      if (!target) return;
      if (pendingDeleteId !== id) {
        pendingDeleteId = id;
        showToast(`Click delete again to remove "${target.title}"`);
        setTimeout(() => { if (pendingDeleteId === id) pendingDeleteId = null; }, 3500);
        return;
      }
      pendingDeleteId = null;
      sites = sites.filter((s) => s.id !== id);
      pinnedIds.delete(id);
      expandedTagCards.delete(id);
      savePins();
      saveSites();
      renderAll();
      showToast(`Removed "${target.title}"`);
    }
  });

  document.addEventListener('keydown', (e) => {
    const isModalOpen = !siteModal.classList.contains('hidden');
    const isCmdOpen = cmdModal && !cmdModal.classList.contains('hidden');

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      if (!isModalOpen) {
        e.preventDefault();
        if (isCmdOpen) closeCmdPalette();
        else openCmdPalette();
      }
      return;
    }

    if (isCmdOpen) {
      if (e.key === 'Escape') {
        closeCmdPalette();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        cmdActiveIdx = (cmdActiveIdx + 1) % Math.max(1, cmdItems.length);
        renderCmdPalette();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        cmdActiveIdx = (cmdActiveIdx - 1 + Math.max(1, cmdItems.length)) % Math.max(1, cmdItems.length);
        renderCmdPalette();
      } else if (e.key === 'Enter' && cmdItems[cmdActiveIdx]) {
        e.preventDefault();
        const item = cmdItems[cmdActiveIdx];
        closeCmdPalette();
        item.run();
      }
      return;
    }

    if (e.key === '/' && document.activeElement !== searchInput && !isModalOpen) {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
        e.preventDefault();
        focusSearch();
      }
    } else if (e.key === 'Escape') {
      if (isModalOpen) {
        closeModal();
      } else if (document.activeElement === searchInput) {
        if (searchInput.value) {
          searchInput.value = '';
          searchQuery = '';
          syncSearchChrome();
          renderSites();
        } else {
          searchInput.blur();
        }
      }
    }
  });

  // Boot
  initTheme();
  initProfile();
  setViewMode(viewMode);
  renderAll();

  // Linear/Vercel cursor-tracking specular spotlight on cards
  if (window.matchMedia && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.addEventListener('pointermove', (e) => {
      const card = e.target && e.target.closest ? e.target.closest('.site-card, .surface-card') : null;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${Math.round(e.clientX - rect.left)}px`);
      card.style.setProperty('--my', `${Math.round(e.clientY - rect.top)}px`);
    }, { passive: true });
  }
})();
