(() => {
  'use strict';

  const STORAGE_KEY = 'webhub_sites_v1';
  const THEME_KEY = 'webhub_theme';

  // DOM Elements
  const profileNameEl = document.getElementById('profileName');
  const profileAvatarEl = document.getElementById('profileAvatar');
  const profileRoleEl = document.getElementById('profileRole');
  const profileBioEl = document.getElementById('profileBio');
  const footerOwnerEl = document.getElementById('footerOwner');
  const siteCounterEl = document.getElementById('siteCounter');

  const searchInput = document.getElementById('searchInput');
  const categoryFiltersEl = document.getElementById('categoryFilters');
  const sitesGridEl = document.getElementById('sitesGrid');
  const emptyStateEl = document.getElementById('emptyState');

  const themeToggleBtn = document.getElementById('themeToggle');
  const addSiteBtn = document.getElementById('addSiteBtn');
  const emptyAddBtn = document.getElementById('emptyAddBtn');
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

  // State
  let sites = loadSites();
  let activeCategory = 'All';
  let searchQuery = '';
  let toastTimer = null;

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

  function getStatusClass(status) {
    switch ((status || '').toLowerCase()) {
      case 'live': return 'status-live-tag';
      case 'in progress': return 'status-wip-tag';
      case 'beta': return 'status-beta-tag';
      case 'archived': return 'status-archived-tag';
      default: return 'status-live-tag';
    }
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2600);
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
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY) || 'dark';
    document.documentElement.setAttribute('data-theme', saved);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(THEME_KEY, next);
  }

  // Rendering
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
        return `<button class="filter-pill ${isActive ? 'active' : ''}" data-category="${escapeHtml(cat)}" type="button" role="tab" aria-selected="${isActive}">${escapeHtml(cat)} (${count})</button>`;
      })
      .join('');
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

  function renderSites() {
    const filtered = getFilteredSites();
    siteCounterEl.textContent = `${sites.length} ${sites.length === 1 ? 'Website' : 'Websites'}`;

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
        const tags = Array.isArray(site.tags) ? site.tags : [];
        const icon = site.icon && site.icon.trim() ? escapeHtml(site.icon.trim()) : '🌐';
        const status = site.status || 'Live';

        return `
          <article class="site-card" data-id="${escapeHtml(site.id)}">
            <div>
              <div class="card-top">
                <div class="card-identity">
                  <div class="site-icon-box" aria-hidden="true">${icon}</div>
                  <div class="card-titles">
                    <h2 class="site-title" title="${escapeHtml(site.title)}">${escapeHtml(site.title)}</h2>
                    <span class="site-category">${escapeHtml(site.category || 'General')}</span>
                  </div>
                </div>
                <span class="card-status ${getStatusClass(status)}">${escapeHtml(status)}</span>
              </div>

              <p class="site-desc" style="margin-top: 14px;">${escapeHtml(site.description || 'No description added yet.')}</p>
            </div>

            <div style="display: flex; flex-direction: column; gap: 12px;">
              ${tags.length ? `<div class="site-tags">${tags.map((t) => `<span class="tag-chip">${escapeHtml(t)}</span>`).join('')}</div>` : ''}

              <div class="site-url-row" title="${escapeHtml(url)}">${escapeHtml(domain)} — ${escapeHtml(url)}</div>

              <div class="card-actions">
                <a class="btn btn-visit" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">
                  <span>Visit Site</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                </a>
                <button class="btn btn-card-icon" type="button" data-action="copy" data-url="${escapeHtml(url)}" title="Copy Link" aria-label="Copy link">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                </button>
                <button class="btn btn-card-icon" type="button" data-action="edit" data-id="${escapeHtml(site.id)}" title="Edit Website" aria-label="Edit website">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
                <button class="btn btn-card-icon danger" type="button" data-action="delete" data-id="${escapeHtml(site.id)}" title="Delete Website" aria-label="Delete website">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                </button>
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
  }

  // Modal Logic
  function openModal(site = null) {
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
      modalTitle.textContent = 'Add New Website';
      siteForm.reset();
      siteIdInput.value = '';
      siteStatusInput.value = 'Live';
    }
    siteModal.classList.remove('hidden');
    siteTitleInput.focus();
  }

  function closeModal() {
    siteModal.classList.add('hidden');
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    const id = siteIdInput.value.trim();
    const title = siteTitleInput.value.trim();
    const url = safeUrl(siteUrlInput.value);
    const icon = siteIconInput.value.trim() || '🌐';
    const category = siteCategoryInput.value.trim() || 'Web Apps';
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
    showToast('Exported sites.js! Replace your local sites.js to save permanently.');
  }

  // Event Listeners
  themeToggleBtn.addEventListener('click', toggleTheme);
  addSiteBtn.addEventListener('click', () => openModal());
  emptyAddBtn.addEventListener('click', () => openModal());
  closeModalBtn.addEventListener('click', closeModal);
  cancelModalBtn.addEventListener('click', closeModal);
  exportBtn.addEventListener('click', exportSitesJs);

  resetDemoBtn.addEventListener('click', () => {
    localStorage.removeItem(STORAGE_KEY);
    sites = Array.isArray(window.MY_WEBSITES) ? [...window.MY_WEBSITES] : [];
    activeCategory = 'All';
    searchQuery = '';
    searchInput.value = '';
    renderAll();
    showToast('Restored sites from sites.js');
  });

  siteModal.addEventListener('click', (e) => {
    if (e.target === siteModal) closeModal();
  });

  siteForm.addEventListener('submit', handleFormSubmit);

  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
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
    if (action === 'copy') {
      const url = btn.getAttribute('data-url');
      try {
        await navigator.clipboard.writeText(url);
        showToast('Link copied to clipboard!');
      } catch {
        showToast('Copy failed — please copy from the card.');
      }
    } else if (action === 'edit') {
      const id = btn.getAttribute('data-id');
      const target = sites.find((s) => s.id === id);
      if (target) openModal(target);
    } else if (action === 'delete') {
      const id = btn.getAttribute('data-id');
      const target = sites.find((s) => s.id === id);
      if (target && confirm(`Remove "${target.title}" from your website list?`)) {
        sites = sites.filter((s) => s.id !== id);
        saveSites();
        renderAll();
        showToast(`Removed "${target.title}"`);
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== searchInput && siteModal.classList.contains('hidden')) {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
        e.preventDefault();
        searchInput.focus();
      }
    } else if (e.key === 'Escape') {
      if (!siteModal.classList.contains('hidden')) {
        closeModal();
      } else if (document.activeElement === searchInput && searchInput.value) {
        searchInput.value = '';
        searchQuery = '';
        renderSites();
      }
    }
  });

  // Boot
  initTheme();
  initProfile();
  renderAll();
})();
