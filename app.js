(() => {
  'use strict';

  const STORAGE_KEY = 'webhub_sites_v1';
  const THEME_KEY = 'webhub_theme';
  const VIEW_KEY = 'webhub_view';

  // DOM Elements
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  const profileNameEl = document.getElementById('profileName');
  const profileAvatarEl = document.getElementById('profileAvatar');
  const profileRoleEl = document.getElementById('profileRole');
  const profileBioEl = document.getElementById('profileBio');
  const footerOwnerEl = document.getElementById('footerOwner');
  const siteCounterEl = document.getElementById('siteCounter');
  const statTotalEl = document.getElementById('statTotal');
  const statLiveEl = document.getElementById('statLive');
  const statCategoriesEl = document.getElementById('statCategories');

  const headerSearchBtn = document.getElementById('headerSearchBtn');
  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  const searchKbd = document.getElementById('searchKbd');
  const categoryFiltersEl = document.getElementById('categoryFilters');
  const sitesGridEl = document.getElementById('sitesGrid');
  const emptyStateEl = document.getElementById('emptyState');

  const viewGridBtn = document.getElementById('viewGridBtn');
  const viewListBtn = document.getElementById('viewListBtn');

  const themeToggleBtn = document.getElementById('themeToggle');
  const addSiteBtn = document.getElementById('addSiteBtn');
  const emptyAddBtn = document.getElementById('emptyAddBtn');
  const emptyClearBtn = document.getElementById('emptyClearBtn');
  const exportBtn = document.getElementById('exportBtn');
  const resetDemoBtn = document.getElementById('resetDemoBtn');

  // Modal Elements
  const siteModal = document.getElementById('siteModal');
  const modalTitle = document.getElementById('modalTitle');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const cancelModalBtn = document.getElementById('cancelModalBtn');
  const siteForm = document.getElementById('siteForm');

  const siteIdInput = document.getElementById('siteId');
  const siteTitleInput = document.getElementById('siteTitle');
  const siteIconInput = document.getElementById('siteIcon');
  const siteUrlInput = document.getElementById('siteUrl');
  const siteCategoryInput = document.getElementById('siteCategory');
  const siteStatusInput = document.getElementById('siteStatus');
  const siteDescInput = document.getElementById('siteDesc');
  const siteTagsInput = document.getElementById('siteTags');

  const toastEl = document.getElementById('toast');
  const toastMessageEl = document.getElementById('toastMessage');

  // State
  let sites = loadSites();
  let activeCategory = 'All';
  let searchQuery = '';
  let viewMode = loadViewMode();
  let expandedTagCards = new Set();
  let toastTimer = null;
  let pendingDeleteId = null;
  let pendingReset = false;
  let lastFocusedEl = null;

  // Helpers
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(rawUrl) {
    const trimmed = String(rawUrl || '').trim();
    if (!trimmed) return '#';
    if (/^(javascript|data|vbscript):/i.test(trimmed)) return '#';
    if (/^(https?:\/\/|\/|\.\/|\.\.\/)/i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  }

  function getDomain(url) {
    try {
      const parsed = new URL(safeUrl(url));
      return parsed.hostname.replace(/^www\./, '');
    } catch {
      return url;
    }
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
    if (toastMessageEl) {
      toastMessageEl.textContent = message;
    } else {
      toastEl.textContent = message;
    }
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2600);
  }

  function syncSearchChrome() {
    const hasText = Boolean(searchInput.value);
    if (clearSearchBtn) clearSearchBtn.classList.toggle('hidden', !hasText);
    if (searchKbd) searchKbd.classList.toggle('hidden', hasText);
  }

  // Storage
  function loadSites() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Fallback to window.MY_WEBSITES
    }
    return Array.isArray(window.MY_WEBSITES) ? [...window.MY_WEBSITES] : [];
  }

  function saveSites() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sites));
    } catch {
      showToast('Could not save to browser storage.');
    }
  }

  function loadViewMode() {
    try {
      const saved = localStorage.getItem(VIEW_KEY);
      return saved === 'list' ? 'list' : 'grid';
    } catch {
      return 'grid';
    }
  }

  function setViewMode(mode) {
    viewMode = mode === 'list' ? 'list' : 'grid';
    try {
      localStorage.setItem(VIEW_KEY, viewMode);
    } catch {
      // Ignore storage failures
    }
    sitesGridEl.classList.toggle('view-list', viewMode === 'list');
    const isGrid = viewMode === 'grid';
    viewGridBtn.classList.toggle('active', isGrid);
    viewGridBtn.setAttribute('aria-pressed', String(isGrid));
    viewListBtn.classList.toggle('active', !isGrid);
    viewListBtn.setAttribute('aria-pressed', String(!isGrid));
  }

  // Profile Init
  function initProfile() {
    const cfg = window.PROFILE_CONFIG || {};
    if (cfg.name) profileNameEl.textContent = cfg.name;
    if (cfg.initials) profileAvatarEl.textContent = cfg.initials;
    if (cfg.role) profileRoleEl.textContent = cfg.role;
    if (cfg.bio) profileBioEl.textContent = cfg.bio;
    if (cfg.owner) footerOwnerEl.textContent = cfg.owner;
  }

  // Theme
  function applyThemeMeta(theme) {
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', theme === 'light' ? '#f6f7f9' : '#0b0c10');
    }
  }

  function initTheme() {
    let saved = 'dark';
    try {
      saved = localStorage.getItem(THEME_KEY) || 'dark';
    } catch {}
    document.documentElement.setAttribute('data-theme', saved);
    applyThemeMeta(saved);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}
    applyThemeMeta(next);
  }

  // Rendering
  function updateStats(categoryCount) {
    const total = sites.length;
    const liveCount = sites.filter((s) => (s.status || 'Live').toLowerCase() === 'live').length;
    siteCounterEl.textContent = `${total} ${total === 1 ? 'Website' : 'Websites'}`;
    if (statTotalEl) statTotalEl.textContent = String(total);
    if (statLiveEl) statLiveEl.textContent = String(liveCount);
    if (statCategoriesEl) statCategoriesEl.textContent = String(categoryCount);
  }

  function renderCategories() {
    const counts = new Map();
    sites.forEach((site) => {
      const cat = (site.category || 'Uncategorized').trim();
      counts.set(cat, (counts.get(cat) || 0) + 1);
    });

    const categories = ['All', ...Array.from(counts.keys())];
    if (!categories.includes(activeCategory)) {
      activeCategory = 'All';
    }

    categoryFiltersEl.innerHTML = categories
      .map((cat) => {
        const count = cat === 'All' ? sites.length : counts.get(cat) || 0;
        const isActive = cat === activeCategory;
        return `<button class="filter-pill ${isActive ? 'active' : ''}" data-category="${escapeHtml(cat)}" type="button" role="tab" aria-selected="${isActive}"><span>${escapeHtml(cat)}</span><span class="filter-count">${count}</span></button>`;
      })
      .join('');

    updateStats(counts.size);
  }

  function getFilteredSites() {
    const q = searchQuery.trim().toLowerCase();
    return sites.filter((site) => {
      const cat = (site.category || 'Uncategorized').trim();
      const matchesCat = activeCategory === 'All' || cat === activeCategory;
      if (!matchesCat) return false;

      if (!q) return true;
      const haystack = [
        site.title,
        site.url,
        site.category,
        site.description,
        site.status,
        ...(Array.isArray(site.tags) ? site.tags : [])
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }

  function renderTagsMarkup(siteId, rawTags) {
    const tags = Array.isArray(rawTags) ? rawTags.filter(Boolean) : [];
    if (tags.length === 0) return '';

    const isExpanded = expandedTagCards.has(siteId);
    const maxVisible = 2;
    const visible = isExpanded ? tags : tags.slice(0, maxVisible);
    const overflowCount = tags.length - maxVisible;

    const chips = visible
      .map((t) => `<button class="tag-chip" type="button" data-action="filter-tag" data-tag="${escapeHtml(t)}" title="Filter by ${escapeHtml(t)}">${escapeHtml(t)}</button>`)
      .join('');

    if (!isExpanded && overflowCount > 0) {
      const hiddenList = tags.slice(maxVisible).join(', ');
      return `<div class="site-tags">${chips}<button class="tag-chip tag-more" type="button" data-action="expand-tags" data-id="${escapeHtml(siteId)}" title="More tags: ${escapeHtml(hiddenList)}" aria-label="Show ${overflowCount} more tags">+${overflowCount}</button></div>`;
    }
    if (isExpanded && overflowCount > 0) {
      return `<div class="site-tags">${chips}<button class="tag-chip tag-more" type="button" data-action="collapse-tags" data-id="${escapeHtml(siteId)}" aria-label="Show fewer tags">Less</button></div>`;
    }

    return `<div class="site-tags">${chips}</div>`;
  }

  function renderSites() {
    const filtered = getFilteredSites();
    sitesGridEl.classList.toggle('view-list', viewMode === 'list');

    if (filtered.length === 0) {
      sitesGridEl.innerHTML = '';
      emptyStateEl.classList.remove('hidden');
      return;
    }

    emptyStateEl.classList.add('hidden');
    sitesGridEl.innerHTML = filtered
      .map((site) => {
        const url = safeUrl(site.url);
        const domain = getDomain(url);
        const icon = site.icon && site.icon.trim() ? escapeHtml(site.icon.trim()) : '🌐';
        const status = site.status || 'Live';
        const dotClass = getStatusDotClass(status);
        const tagsHtml = renderTagsMarkup(site.id, site.tags);

        return `
          <article class="site-card" data-id="${escapeHtml(site.id)}">
            <div class="card-main">
              <div class="card-head">
                <div class="card-identity">
                  <div class="site-icon-box" aria-hidden="true">${icon}</div>
                  <div class="card-titles">
                    <h2 class="site-title" title="${escapeHtml(site.title)}">${escapeHtml(site.title)}</h2>
                    <div class="site-subline">
                      <span class="site-category">${escapeHtml(site.category || 'General')}</span>
                    </div>
                  </div>
                </div>
                <span class="card-status" title="Status: ${escapeHtml(status)}">
                  <span class="status-dot ${dotClass}" aria-hidden="true"></span>
                  <span class="status-label">${escapeHtml(status)}</span>
                </span>
              </div>

              <p class="site-desc" title="${escapeHtml(site.description || '')}">${escapeHtml(site.description || 'No description added yet.')}</p>

              ${tagsHtml}
            </div>

            <div class="card-foot">
              <div class="card-actions-left">
                <span class="site-domain" title="${escapeHtml(url)}">${escapeHtml(domain)}</span>
              </div>
              <div class="card-actions-right">
                <div class="card-utility-actions">
                  <button class="btn-card-icon" type="button" data-action="copy" data-url="${escapeHtml(url)}" title="Copy link" aria-label="Copy link for ${escapeHtml(site.title)}">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                  </button>
                  <button class="btn-card-icon" type="button" data-action="edit" data-id="${escapeHtml(site.id)}" title="Edit website" aria-label="Edit ${escapeHtml(site.title)}">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  </button>
                  <button class="btn-card-icon danger" type="button" data-action="delete" data-id="${escapeHtml(site.id)}" title="Delete website" aria-label="Delete ${escapeHtml(site.title)}">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                  </button>
                </div>
                <a class="btn-open" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${escapeHtml(site.title)}">
                  <span>Open</span>
                  <span aria-hidden="true">↗</span>
                </a>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderAll() {
    renderCategories();
    renderSites();
    syncSearchChrome();
  }

  function focusSearch() {
    searchInput.focus();
    searchInput.select();
  }

  // Modal Logic
  function openModal(site = null) {
    lastFocusedEl = document.activeElement;
    if (site) {
      modalTitle.textContent = 'Edit Website';
      siteIdInput.value = site.id;
      siteTitleInput.value = site.title || '';
      siteIconInput.value = site.icon || '';
      siteUrlInput.value = site.url || '';
      siteCategoryInput.value = site.category || '';
      siteStatusInput.value = site.status || 'Live';
      siteDescInput.value = site.description || '';
      siteTagsInput.value = Array.isArray(site.tags) ? site.tags.join(', ') : '';
    } else {
      modalTitle.textContent = 'Add Website';
      siteForm.reset();
      siteIdInput.value = '';
      siteStatusInput.value = 'Live';
    }
    siteModal.classList.remove('hidden');
    siteTitleInput.focus();
  }

  function closeModal() {
    siteModal.classList.add('hidden');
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
    const icon = siteIconInput.value.trim() || '🌐';
    const category = siteCategoryInput.value.trim() || 'Productivity & Tools';
    const status = siteStatusInput.value;
    const description = siteDescInput.value.trim();
    const tags = siteTagsInput.value
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    if (!title || url === '#') {
      showToast('Please enter a valid website name and URL.');
      return;
    }

    if (id) {
      sites = sites.map((s) =>
        s.id === id ? { ...s, title, url, icon, category, status, description, tags } : s
      );
      expandedTagCards.delete(id);
      showToast(`Updated "${title}"`);
    } else {
      const newSite = {
        id: `site-${Date.now()}`,
        title,
        url,
        icon,
        category,
        status,
        description,
        tags
      };
      sites.unshift(newSite);
      showToast(`Added "${title}"`);
    }

    saveSites();
    renderAll();
    closeModal();
  }

  // Export updated sites.js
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
    URL.revokeObjectURL(url);
    showToast('Exported sites.js — replace your local file to commit permanently.');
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
  exportBtn.addEventListener('click', exportSitesJs);

  if (headerSearchBtn) {
    headerSearchBtn.addEventListener('click', focusSearch);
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
      showToast('Click Reset again to restore default sites.js');
      setTimeout(() => { pendingReset = false; }, 3500);
      return;
    }
    pendingReset = false;
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    sites = Array.isArray(window.MY_WEBSITES) ? [...window.MY_WEBSITES] : [];
    expandedTagCards.clear();
    clearFilters();
    showToast('Restored default sites from sites.js');
  });

  siteModal.addEventListener('click', (e) => {
    if (e.target === siteModal) closeModal();
  });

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

  sitesGridEl.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;

    const action = btn.getAttribute('data-action');
    if (action === 'expand-tags') {
      const id = btn.getAttribute('data-id');
      expandedTagCards.add(id);
      renderSites();
    } else if (action === 'collapse-tags') {
      const id = btn.getAttribute('data-id');
      expandedTagCards.delete(id);
      renderSites();
    } else if (action === 'filter-tag') {
      const tag = btn.getAttribute('data-tag') || '';
      searchInput.value = tag;
      searchQuery = tag;
      syncSearchChrome();
      renderSites();
      showToast(`Filtered by tag: ${tag}`);
    } else if (action === 'copy') {
      const url = btn.getAttribute('data-url');
      try {
        await navigator.clipboard.writeText(url);
        showToast('Link copied to clipboard');
      } catch {
        showToast('Copy failed — please copy manually.');
      }
    } else if (action === 'edit') {
      const id = btn.getAttribute('data-id');
      const target = sites.find((s) => s.id === id);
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
      expandedTagCards.delete(id);
      saveSites();
      renderAll();
      showToast(`Removed "${target.title}"`);
    }
  });

  document.addEventListener('keydown', (e) => {
    const isModalOpen = !siteModal.classList.contains('hidden');

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      if (!isModalOpen) {
        e.preventDefault();
        focusSearch();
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
})();
