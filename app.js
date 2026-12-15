const SUPABASE_URL = 'https://uendrdxiixmikkeanlod.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVlbmRyZHhpaXhtaWtrZWFubG9kIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ5NDY2MDQsImV4cCI6MjExMDUyMjYwNH0.RDOdaZ9qtcF9oFyvLqQLAHPYQUJLsBfFmGVQa0BLAnI';
const STORAGE_BUCKET = 'media-images';

const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODELS_URL = 'https://api.groq.com/openai/v1/models';
const GROQ_KEY_STORAGE = 'ml_groq_api_key_v1';
const GROQ_MODEL_STORAGE = 'ml_groq_model_v1';
const LOCAL_UI_STORAGE = 'ml_local_ui_prefs_v2';
const SAVED_VIEWS_STORAGE = 'ml_saved_library_views_v1';

const FALLBACK_GROQ_MODELS = [
  'llama-3.3-70b-versatile',
  'openai/gpt-oss-20b',
  'qwen/qwen3.8-27b',
  'allam-2-7b',
  'openai/gpt-oss-120b'
];

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

/* ============================================================================
   1. RATING SCALE (INTEGER 1–10) & DEFINITIONS
   ============================================================================ */
const OVERALL_RATING_DEFINITIONS = {
  1: { score: 1, label: 'Slop', description: 'Truly terrible. Completely broken, unwatchable/unreadable, and devoid of redeeming qualities.' },
  2: { score: 2, label: 'Horrible', description: 'Painful to experience. Massive flaws in almost every aspect with very little value.' },
  3: { score: 3, label: 'Very Bad', description: 'Severely lacking. Noticeable structural, writing, or execution problems that ruin the experience.' },
  4: { score: 4, label: 'Bad', description: 'Below average. Had a few decent ideas or moments, but overall disappointing and flawed.' },
  5: { score: 5, label: 'Average', description: 'Mediocre and forgettable. Not terrible, not great — purely middle of the road.' },
  6: { score: 6, label: 'Fine', description: 'Decent enough. Watchable/readable and mildly entertaining, though nothing special.' },
  7: { score: 7, label: 'Good', description: 'Solid and enjoyable. Well-executed with clear strengths that outweigh minor flaws.' },
  8: { score: 8, label: 'Great', description: 'Highly compelling and memorable. Strong execution, engaging pacing, and very satisfying.' },
  9: { score: 9, label: 'Phenomenal', description: 'Exceptional craft. Deeply impactful, standout quality, and easily among the very best.' },
  10: { score: 10, label: 'Masterpiece', description: 'Peak perfection. An unforgettable benchmark work that excels at the highest level.' }
};

function sanitizeOverallRating(val) {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.min(10, Math.max(1, Math.round(num)));
}

function getRatingMeta(val) {
  const score = sanitizeOverallRating(val);
  return score ? (OVERALL_RATING_DEFINITIONS[score] || null) : null;
}

function formatOverallRatingFull(val) {
  const meta = getRatingMeta(val);
  return meta ? `${meta.score}/10 · ${meta.label}` : 'Unrated';
}

/* ============================================================================
   2. DOMAIN CONSTANTS & DEFAULT PREFERENCES
   ============================================================================ */
const STATUS_LABELS = {
  ongoing: 'In Progress',
  completed: 'Completed',
  planned: 'Planned',
  on_hold: 'On Hold',
  dropped: 'Dropped'
};

const FORMAT_CATEGORIES = [
  'Anime', 'Manga', 'Manhwa', 'Manhua', 'Novel',
  'Light Novel', 'Web Novel', 'Movie', 'TV Show', 'Visual Novel'
];

const GRAPH_UNIT_TYPES = ['Episode', 'Chapter', 'Volume', 'Movie', 'Route'];

const DEFAULT_FORMAT_DURATIONS = {
  'Anime': 24,
  'Movie': 120,
  'TV Show': 45,
  'Manga': 10,
  'Manhwa': 10,
  'Manhua': 10,
  'Novel': 35,
  'Light Novel': 35,
  'Web Novel': 25,
  'Visual Novel': 60
};

const GRAPH_COLOR_PRESETS = {
  mono: [
    { key: 't95', label: '9.5 – 10.0', min: 9.5, bg: '#ffffff', text: '#070708' },
    { key: 't90', label: '9.0 – 9.4', min: 9.0, bg: '#d4d4d8', text: '#070708' },
    { key: 't80', label: '8.0 – 8.9', min: 8.0, bg: '#a1a1aa', text: '#070708' },
    { key: 't70', label: '7.0 – 7.9', min: 7.0, bg: '#52525b', text: '#f4f4f5' },
    { key: 't55', label: '5.5 – 6.9', min: 5.5, bg: '#27272a', text: '#e4e4e7' },
    { key: 't00', label: '0.1 – 5.4', min: 0.01, bg: '#16161a', text: '#a1a1aa' }
  ],
  highcontrast: [
    { key: 't95', label: '9.5 – 10.0', min: 9.5, bg: '#ffffff', text: '#000000' },
    { key: 't90', label: '9.0 – 9.4', min: 9.0, bg: '#e4e4e7', text: '#000000' },
    { key: 't80', label: '8.0 – 8.9', min: 8.0, bg: '#71717a', text: '#ffffff' },
    { key: 't70', label: '7.0 – 7.9', min: 7.0, bg: '#3f3f46', text: '#ffffff' },
    { key: 't55', label: '5.5 – 6.9', min: 5.5, bg: '#1f1f24', text: '#d4d4d8' },
    { key: 't00', label: '0.1 – 5.4', min: 0.01, bg: '#0f0f12', text: '#71717a' }
  ],
  seriesgraph: [
    { key: 't95', label: '9.5 – 10.0', min: 9.5, bg: '#1d4ed8', text: '#ffffff' },
    { key: 't90', label: '9.0 – 9.4', min: 9.0, bg: '#15803d', text: '#ffffff' },
    { key: 't80', label: '8.0 – 8.9', min: 8.0, bg: '#4d7c0f', text: '#ffffff' },
    { key: 't70', label: '7.0 – 7.9', min: 7.0, bg: '#ca8a04', text: '#ffffff' },
    { key: 't55', label: '5.5 – 6.9', min: 5.5, bg: '#ea580c', text: '#ffffff' },
    { key: 't00', label: '0.1 – 5.4', min: 0.01, bg: '#b91c1c', text: '#ffffff' }
  ]
};

const DASHBOARD_WIDGETS_META = [
  { id: 'kpis', label: 'Archive KPI Summary' },
  { id: 'shortcuts', label: 'Quick Shortcuts' },
  { id: 'active', label: 'Currently Watching / Reading' },
  { id: 'activity', label: 'Recent Completions & Updates' },
  { id: 'topRated', label: 'Highest Rated Entries' },
  { id: 'notes', label: 'Latest Notes' }
];

const DEFAULT_LOCAL_UI = {
  contrast: 'obsidian',
  density: 'comfortable',
  defaultView: 'grid',
  defaultSort: 'rating',
  defaultStreakMin: 9.0,
  widgets: {
    kpis: true,
    shortcuts: true,
    active: true,
    activity: true,
    topRated: true,
    notes: true
  }
};

/* ============================================================================
   3. APPLICATION STATE
   ============================================================================ */
let allEntries = [];
let allNotes = [];
let siteProfileColumns = null;
let siteProfile = {
  name: 'Archive',
  handle: '',
  bio: '',
  avatar_url: '',
  banner_url: '',
  socials: []
};
let userPreferences = {
  graphColors: JSON.parse(JSON.stringify(GRAPH_COLOR_PRESETS.mono)),
  formatDurations: { ...DEFAULT_FORMAT_DURATIONS }
};
let localUiPrefs = loadLocalUiPrefs();
let savedLibraryViews = loadSavedViews();
let currentUser = null;
let currentView = localUiPrefs.defaultView || 'grid';
let activePage = 'home';
let activeStatsTab = 'overview';
let wrappedPeriod = 'all';
let wrappedComparePeriod = 'none';

let peaksExplorerState = {
  search: '',
  category: 'all',
  minStreakLen: 2,
  threshold: localUiPrefs.defaultStreakMin || 9.0,
  sortBy: 'length',
  page: 1,
  pageSize: 12
};

let unitsExplorerState = {
  search: '',
  category: 'all',
  minScore: 8.5,
  sortBy: 'score_desc',
  page: 1,
  pageSize: 20
};

let currentDetailEntryId = null;
let detailGraphState = {
  mode: 'grouped',
  groupFilter: 'all',
  zoom: 'normal',
  selectedUnitLabel: '',
  selectedUnitScoreText: '',
  isFullscreen: false
};

let filterState = {
  status: 'all',
  category: 'all',
  genre: 'all',
  ratingMin: '',
  ratingMax: '',
  unitsMin: '',
  unitsMax: '',
  graph: 'all'
};
let activeQuickFilterId = 'all';
let activeFilterSubmenu = null;
let sortState = {
  field: localUiPrefs.defaultSort || 'rating',
  dir: (localUiPrefs.defaultSort === 'title') ? 'asc' : 'desc'
};

let batchMode = false;
let batchSelectedIds = new Set();
let batchDeleteConfirmed = false;

let activeNoteTagFilter = 'all';
let noteMentionQueryStart = null;
let aiMessages = [];
let aiIsGenerating = false;
let urlModalTarget = { inputId: '', previewId: '' };
let deferredPwaPrompt = null;

/* ============================================================================
   4. LOCAL PREFERENCES & PWA BOOTSTRAP
   ============================================================================ */
function loadLocalUiPrefs() {
  try {
    const raw = localStorage.getItem(LOCAL_UI_STORAGE);
    if (!raw) return JSON.parse(JSON.stringify(DEFAULT_LOCAL_UI));
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_LOCAL_UI,
      ...parsed,
      widgets: { ...DEFAULT_LOCAL_UI.widgets, ...(parsed.widgets || {}) }
    };
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_LOCAL_UI));
  }
}

function saveLocalUiPrefsToStorage() {
  try {
    localStorage.setItem(LOCAL_UI_STORAGE, JSON.stringify(localUiPrefs));
  } catch {}
}

function applyLocalUiPrefs() {
  document.body.classList.toggle('theme-graphite', localUiPrefs.contrast === 'graphite');
  document.body.classList.toggle('density-compact', localUiPrefs.density === 'compact');
  peaksExplorerState.threshold = Number(localUiPrefs.defaultStreakMin) || 9.0;
}

function loadSavedViews() {
  try {
    const raw = localStorage.getItem(SAVED_VIEWS_STORAGE);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function persistSavedViews() {
  try {
    localStorage.setItem(SAVED_VIEWS_STORAGE, JSON.stringify(savedLibraryViews));
  } catch {}
}

function initPwaSupport() {
  try {
    const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#070708"/><rect x="36" y="36" width="440" height="440" rx="88" fill="none" stroke="#34343d" stroke-width="12"/><path d="M148 344V168h44l64 102 64-102h44v176h-40V236l-68 106-68-106v108z" fill="#ffffff"/></svg>`;
    const iconDataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgIcon);

    const manifest = {
      name: 'MediaList — Personal Media Archive',
      short_name: 'MediaList',
      description: 'Personal media tracking, integer rating archive, and analytics.',
      start_url: location.href.split('#')[0],
      display: 'standalone',
      background_color: '#070708',
      theme_color: '#070708',
      icons: [
        { src: iconDataUrl, sizes: '192x192', type: 'image/svg+xml', purpose: 'any maskable' },
        { src: iconDataUrl, sizes: '512x512', type: 'image/svg+xml', purpose: 'any maskable' }
      ]
    };

    const manifestBlob = new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' });
    const linkEl = document.createElement('link');
    linkEl.rel = 'manifest';
    linkEl.href = URL.createObjectURL(manifestBlob);
    document.head.appendChild(linkEl);

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      const swCode = `
        self.addEventListener('install', () => self.skipWaiting());
        self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
        self.addEventListener('fetch', e => {
          if (e.request.method !== 'GET') return;
          e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
        });
      `;
      const swBlob = new Blob([swCode], { type: 'application/javascript' });
      navigator.serviceWorker.register(URL.createObjectURL(swBlob)).catch(() => {});
    }
  } catch {}

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPwaPrompt = e;
    updatePwaUiStatus();
  });

  window.addEventListener('appinstalled', () => {
    deferredPwaPrompt = null;
    updatePwaUiStatus();
    showToast('MediaList installed as an application.');
  });
}

function updatePwaUiStatus() {
  const titleEl = document.getElementById('pwa-status-title');
  const descEl = document.getElementById('pwa-status-desc');
  const btnEl = document.getElementById('btn-install-pwa');
  if (!titleEl || !descEl || !btnEl) return;

  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  if (isStandalone) {
    titleEl.textContent = 'Installed (Standalone Mode)';
    descEl.textContent = 'MediaList is running as an installed standalone application.';
    btnEl.disabled = true;
    btnEl.innerHTML = `<i data-lucide="check"></i><span>Installed</span>`;
    refreshIcons();
    return;
  }

  if (deferredPwaPrompt) {
    titleEl.textContent = 'Ready to Install';
    descEl.textContent = 'Click Install App to add MediaList to your home screen or desktop.';
    btnEl.disabled = false;
  } else {
    titleEl.textContent = 'Install via Browser Menu';
    descEl.textContent = 'Use your browser menu ("Install App" or "Add to Home Screen") to install MediaList.';
    btnEl.disabled = false;
  }
}

async function triggerPwaInstall() {
  if (deferredPwaPrompt) {
    deferredPwaPrompt.prompt();
    const choice = await deferredPwaPrompt.userChoice;
    if (choice && choice.outcome === 'accepted') deferredPwaPrompt = null;
    updatePwaUiStatus();
  } else {
    showToast('Open your browser menu and select "Install App" or "Add to Home Screen".');
  }
}

/* ============================================================================
   5. INITIALIZATION & GLOBAL LISTENERS
   ============================================================================ */
document.addEventListener('DOMContentLoaded', async () => {
  applyLocalUiPrefs();
  initPwaSupport();
  renderOverallRatingPickerButtons(null);
  refreshIcons();
  initScrollToTopListener();
  initGroqUiState();
  syncLocalUiControls();

  const { data: { session } } = await db.auth.getSession();
  updateAuthState(session?.user || null);

  db.auth.onAuthStateChange((_event, session) => {
    updateAuthState(session?.user || null);
  });

  await Promise.all([loadProfile(), loadMedia(), loadNotes()]);
  renderFilterCascadeL1();
  renderSortPopoverOptions();
  renderQuickFilterPills();
  updatePwaUiStatus();

  const urlInput = document.getElementById('custom-url-input');
  if (urlInput) {
    urlInput.addEventListener('input', () => updateUrlLivePreview(urlInput.value));
  }
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('.c-select')) {
    document.querySelectorAll('.c-select.open').forEach(el => el.classList.remove('open', 'open-up'));
  }
  if (!e.target.closest('#cascading-filter-wrap')) closeFilterPopover();
  if (!e.target.closest('#sort-popover-wrap')) closeSortPopover();
  if (!e.target.closest('#entry-context-wrap')) closeEntryContextMenu();
  if (!e.target.closest('#batch-floating-bar')) closeBatchPopover();
  if (!e.target.closest('#dashboard-config-popover') && !e.target.closest('[onclick*="toggleDashboardConfigPopover"]')) {
    closeDashboardConfigPopover();
  }
  if (!e.target.closest('.note-editor-wrap')) {
    const mm = document.getElementById('note-mention-menu');
    if (mm) mm.style.display = 'none';
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeFilterPopover();
    closeSortPopover();
    closeEntryContextMenu();
    closeBatchPopover();
    closeDashboardConfigPopover();
    document.querySelectorAll('.c-select.open').forEach(el => el.classList.remove('open', 'open-up'));

    if (document.getElementById('save-view-modal')?.classList.contains('active')) { closeSaveViewModal(); return; }
    if (document.getElementById('url-modal')?.classList.contains('active')) { closeUrlModal(); return; }
    if (document.getElementById('note-modal')?.classList.contains('active')) { closeNoteModal(); return; }
    if (document.getElementById('entry-modal')?.classList.contains('active')) { closeModal(); return; }

    const detailModal = document.getElementById('detail-modal');
    if (detailModal?.classList.contains('active')) {
      if (detailGraphState.isFullscreen) {
        toggleDetailGraphFullscreen(false);
        return;
      }
      closeDetailModal();
    }
  }
});

function refreshIcons() {
  if (window.lucide) window.lucide.createIcons();
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(message) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('hide');
    setTimeout(() => toast.remove(), 220);
  }, 3200);
}

function syncModalScrollLock() {
  const anyOpen = document.querySelectorAll('.modal-overlay.active').length > 0;
  document.body.classList.toggle('modal-open', anyOpen);
}

function initScrollToTopListener() {
  const btn = document.getElementById('btn-back-to-top');
  if (!btn) return;
  const toggleVisibility = () => btn.classList.toggle('visible', window.scrollY > 300);
  window.addEventListener('scroll', toggleVisibility, { passive: true });
  toggleVisibility();
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ============================================================================
   6. NAVIGATION & PAGE ROUTING
   ============================================================================ */
function switchPage(page) {
  activePage = page;
  document.querySelectorAll('.page').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(el => el.classList.toggle('active', el.dataset.page === page));
  document.querySelectorAll('.mobile-nav-item').forEach(el => el.classList.toggle('active', el.dataset.page === page));

  const targetPage = document.getElementById(`page-${page}`);
  if (targetPage) targetPage.classList.add('active');

  const profileHeader = document.getElementById('main-profile-header');
  if (profileHeader) profileHeader.style.display = page === 'ai' ? 'none' : '';

  if (page !== 'list' && batchMode) toggleBatchMode(false);

  if (page === 'home') renderHome();
  if (page === 'list') renderList();
  if (page === 'stats') renderStats();
  if (page === 'notes') renderNotes();
  if (page === 'ai') renderAiChat();
  if (page === 'settings') updatePwaUiStatus();
  refreshIcons();
}

function switchStatsTab(tabName) {
  activeStatsTab = tabName;
  document.querySelectorAll('.analytics-tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.statstab === tabName);
  });
  renderStats();
  refreshIcons();
}

function switchSettingsTab(tabName) {
  document.querySelectorAll('.settings-tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.settab === tabName);
  });
  document.querySelectorAll('.settings-panel').forEach(panel => {
    panel.classList.toggle('active', panel.id === `settings-panel-${tabName}`);
  });
  refreshIcons();
}

/* ============================================================================
   7. CUSTOM DROPDOWN CONTROLS (c-select)
   ============================================================================ */
function toggleCSelect(id, event) {
  event.stopPropagation();
  const target = document.querySelector(`.c-select[data-cselect="${id}"]`);
  if (!target || target.classList.contains('disabled')) return;
  const isOpen = target.classList.contains('open');
  document.querySelectorAll('.c-select.open').forEach(el => el.classList.remove('open', 'open-up'));

  if (!isOpen) {
    target.classList.add('open');
    const trigger = target.querySelector('.c-trigger');
    const menu = target.querySelector('.c-menu');
    if (trigger && menu) {
      if (trigger.classList.contains('open-up-force')) {
        target.classList.add('open-up');
      } else {
        const rect = trigger.getBoundingClientRect();
        const menuHeight = Math.min(menu.scrollHeight || 220, 240);
        const spaceBelow = window.innerHeight - rect.bottom;
        if (spaceBelow < menuHeight + 16 && rect.top > menuHeight + 16) {
          target.classList.add('open-up');
        }
      }
    }
  }
}

function pickCSelect(id, val, callback, customText = null) {
  const wrap = document.querySelector(`.c-select[data-cselect="${id}"]`);
  if (!wrap) return;
  const hiddenInput = wrap.querySelector('input[type="hidden"]');
  const labelSpan = wrap.querySelector('.c-trigger span');
  if (hiddenInput) hiddenInput.value = val;

  wrap.querySelectorAll('.c-opt').forEach(opt => {
    const active = String(opt.dataset.val) === String(val);
    opt.classList.toggle('active', active);
    if (active && labelSpan) labelSpan.textContent = customText || opt.textContent.trim();
  });
  if (customText && labelSpan) labelSpan.textContent = customText;
  wrap.classList.remove('open', 'open-up');
  if (typeof callback === 'function') callback(val);
}

/* ============================================================================
   8. OVERALL RATING PICKER (INTEGER 1–10) & UNIT GRAPH CALCULATOR
   ============================================================================ */
function renderOverallRatingPickerButtons(selectedScore) {
  const container = document.getElementById('overall-rating-buttons');
  const defBox = document.getElementById('overall-rating-definition-box');
  const hidden = document.getElementById('f-rating');
  if (!container || !defBox || !hidden) return;

  const cleanScore = sanitizeOverallRating(selectedScore);
  hidden.value = cleanScore ? String(cleanScore) : '';

  container.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(num => {
    const def = OVERALL_RATING_DEFINITIONS[num];
    const isActive = cleanScore === num;
    return `
      <button type="button"
              class="rating-int-btn ${isActive ? 'active' : ''}"
              onclick="selectOverallRating(${num})"
              title="${num}/10 · ${escapeHtml(def.label)}">
        ${num}
      </button>
    `;
  }).join('');

  if (cleanScore && OVERALL_RATING_DEFINITIONS[cleanScore]) {
    const def = OVERALL_RATING_DEFINITIONS[cleanScore];
    defBox.innerHTML = `<strong>${def.score}/10 — ${escapeHtml(def.label)}:</strong> ${escapeHtml(def.description)}`;
  } else {
    defBox.innerHTML = `<span class="muted">Select an integer score from 1 to 10, or leave unrated.</span>`;
  }
}

function selectOverallRating(score) {
  renderOverallRatingPickerButtons(score);
}

function getAllUnitScoresFromDom() {
  const scores = [];
  document.querySelectorAll('#rating-groups-container .sg-group-card').forEach(card => {
    card.querySelectorAll('.sg-unit-score').forEach(inp => {
      const val = parseFloat(inp.value);
      if (!isNaN(val) && val > 0 && val <= 10) scores.push(val);
    });
  });
  return scores;
}

function autoCalcRatingFromGraph() {
  const scores = getAllUnitScoresFromDom();
  if (!scores.length) {
    showToast('Add individual unit scores in the Unit Graph tab first.');
    return;
  }
  const exactMean = scores.reduce((a, b) => a + b, 0) / scores.length;
  const roundedInt = sanitizeOverallRating(Math.round(exactMean));
  selectOverallRating(roundedInt);
  showToast(`Mean unit score ${exactMean.toFixed(2)} rounded to ${roundedInt}/10 (${OVERALL_RATING_DEFINITIONS[roundedInt].label}).`);
}

/* ============================================================================
   9. AUTHENTICATION & ACCESS CONTROL
   ============================================================================ */
function updateAuthState(user) {
  currentUser = user;
  const isLogged = Boolean(user);

  const loginForm = document.getElementById('login-form');
  const loggedPanel = document.getElementById('logged-panel');
  const authText = document.getElementById('auth-status-text');
  const emailDisplay = document.getElementById('admin-email-display');
  const sidebarRole = document.getElementById('sidebar-role-badge');

  if (loginForm) loginForm.style.display = isLogged ? 'none' : 'grid';
  if (loggedPanel) loggedPanel.style.display = isLogged ? 'flex' : 'none';
  if (authText) authText.textContent = isLogged ? 'Authenticated' : 'Guest';
  if (emailDisplay) emailDisplay.textContent = isLogged ? user.email : '';
  if (sidebarRole) sidebarRole.textContent = isLogged ? 'Admin Authenticated' : 'Guest Mode';

  const adminEls = [
    'btn-add-entry',
    'btn-sidebar-add',
    'btn-mobile-quick-add',
    'btn-new-note',
    'btn-batch-toggle',
    'tab-btn-prefs',
    'tab-btn-profile',
    'tab-btn-data'
  ];
  adminEls.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = isLogged ? 'inline-flex' : 'none';
  });

  if (!isLogged && batchMode) toggleBatchMode(false);

  renderHome();
  renderList();
  renderNotes();
  renderAiChat();
  refreshIcons();
}

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('admin-email').value.trim();
  const password = document.getElementById('admin-password').value;
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) {
    showToast(`Sign in failed: ${error.message}`);
  } else {
    showToast('Signed in successfully.');
  }
}

async function handleLogout() {
  await db.auth.signOut();
  switchSettingsTab('account');
  showToast('Signed out.');
}

/* ============================================================================
   10. PROFILE & SYSTEM PREFERENCES (SCHEMA-ADAPTIVE)
   ============================================================================ */
async function loadProfile() {
  const { data, error } = await db.from('site_profile').select('*').limit(1);
  if (error) {
    console.warn('loadProfile error:', error.message);
  }

  const row = Array.isArray(data) && data.length > 0 ? data[0] : null;
  if (row) {
    siteProfileColumns = new Set(Object.keys(row));

    const rawSocials = Array.isArray(row.socials) ? row.socials : [];
    const sysObj = rawSocials.find(s => s && s._type === 'system_prefs');
    const profileExtObj = rawSocials.find(s => s && s._type === 'profile_ext');
    const visibleSocials = rawSocials.filter(s => s && !s._type);

    if (sysObj) {
      if (Array.isArray(sysObj.graphColors) && sysObj.graphColors.length) {
        userPreferences.graphColors = sysObj.graphColors;
      }
      if (sysObj.formatDurations && typeof sysObj.formatDurations === 'object') {
        userPreferences.formatDurations = { ...DEFAULT_FORMAT_DURATIONS, ...sysObj.formatDurations };
      }
    }

    siteProfile = {
      id: row.id ?? 1,
      name: row.name || row.username || row.display_name || profileExtObj?.name || 'Archive',
      handle: row.handle || row.subtitle || profileExtObj?.handle || '',
      bio: row.bio || row.description || profileExtObj?.bio || '',
      avatar_url: row.avatar_url || row.avatar || row.image_url || profileExtObj?.avatar_url || '',
      banner_url: row.banner_url || row.banner || row.cover_url || profileExtObj?.banner_url || '',
      socials: visibleSocials
    };
  }
  renderProfileHeader();
  populateProfileSettings();
  renderPreferencesEditors();
}

function buildAdaptiveSiteProfilePayload(visibleSocials) {
  const mergedSocials = [
    ...visibleSocials,
    {
      _type: 'profile_ext',
      name: siteProfile.name || 'Archive',
      handle: siteProfile.handle || '',
      bio: siteProfile.bio || '',
      avatar_url: siteProfile.avatar_url || '',
      banner_url: siteProfile.banner_url || ''
    },
    {
      _type: 'system_prefs',
      graphColors: userPreferences.graphColors,
      formatDurations: userPreferences.formatDurations
    }
  ];

  if (siteProfileColumns && siteProfileColumns.size > 0) {
    const payload = {};
    if (siteProfileColumns.has('id')) payload.id = siteProfile.id ?? 1;
    if (siteProfileColumns.has('name')) payload.name = siteProfile.name || 'Archive';
    if (siteProfileColumns.has('username')) payload.username = siteProfile.name || 'Archive';
    if (siteProfileColumns.has('display_name')) payload.display_name = siteProfile.name || 'Archive';
    if (siteProfileColumns.has('handle')) payload.handle = siteProfile.handle || '';
    if (siteProfileColumns.has('bio')) payload.bio = siteProfile.bio || '';
    if (siteProfileColumns.has('description')) payload.description = siteProfile.bio || '';
    if (siteProfileColumns.has('avatar_url')) payload.avatar_url = siteProfile.avatar_url || '';
    if (siteProfileColumns.has('avatar')) payload.avatar = siteProfile.avatar_url || '';
    if (siteProfileColumns.has('banner_url')) payload.banner_url = siteProfile.banner_url || '';
    if (siteProfileColumns.has('banner')) payload.banner = siteProfile.banner_url || '';
    if (siteProfileColumns.has('socials')) payload.socials = mergedSocials;
    return payload;
  }

  return {
    id: 1,
    name: siteProfile.name || 'Archive',
    handle: siteProfile.handle || '',
    bio: siteProfile.bio || '',
    socials: mergedSocials
  };
}

async function persistSiteProfileAdaptive(visibleSocials) {
  let payload = buildAdaptiveSiteProfilePayload(visibleSocials);
  let { error } = await db.from('site_profile').upsert(payload);

  let guard = 0;
  while (error && guard < 8) {
    const match = error.message.match(/Could not find the '([^']+)' column/);
    if (!match) break;
    const missingCol = match[1];
    delete payload[missingCol];
    if (siteProfileColumns) siteProfileColumns.delete(missingCol);
    const retry = await db.from('site_profile').upsert(payload);
    error = retry.error;
    guard++;
  }
  return error;
}

function renderProfileHeader() {
  const fallbackAvatar = 'https://placehold.co/120x120/121215/52525b?text=+';
  const avatarSrc = siteProfile.avatar_url || fallbackAvatar;
  const displayName = siteProfile.name || 'Archive';

  document.getElementById('prof-name').textContent = displayName;
  document.getElementById('prof-handle').textContent = siteProfile.handle || '';
  document.getElementById('prof-avatar').src = avatarSrc;

  const sbName = document.getElementById('sidebar-name');
  const sbAvatar = document.getElementById('sidebar-avatar');
  const mbName = document.getElementById('mobile-topbar-name');
  const mbAvatar = document.getElementById('mobile-topbar-avatar');
  if (sbName) sbName.textContent = displayName;
  if (sbAvatar) sbAvatar.src = avatarSrc;
  if (mbName) mbName.textContent = displayName;
  if (mbAvatar) mbAvatar.src = avatarSrc;

  const bioEl = document.getElementById('prof-bio');
  if (siteProfile.bio) {
    bioEl.textContent = siteProfile.bio;
    bioEl.style.display = 'block';
  } else {
    bioEl.style.display = 'none';
  }

  const bannerWrap = document.getElementById('prof-banner-wrap');
  const bannerImg = document.getElementById('prof-banner');
  if (siteProfile.banner_url) {
    bannerImg.src = siteProfile.banner_url;
    bannerWrap.style.display = 'block';
  } else {
    bannerWrap.style.display = 'none';
  }

  const socialsEl = document.getElementById('prof-socials');
  if (siteProfile.socials.length > 0) {
    socialsEl.innerHTML = siteProfile.socials
      .filter(s => s.label && s.url)
      .map(s => `<a class="social-link" href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.label)}</a>`)
      .join('');
    socialsEl.style.display = 'flex';
  } else {
    socialsEl.style.display = 'none';
  }
}

function syncLocalUiControls() {
  const contrastMap = { obsidian: 'Obsidian (Pure Dark)', graphite: 'Graphite (Elevated Contrast)' };
  const densityMap = { comfortable: 'Comfortable', compact: 'Compact' };
  const viewMap = { grid: 'Grid View', list: 'List View' };
  const sortMap = { rating: 'Overall Rating', updated: 'Last Updated', units: 'Total Units', title: 'Title' };

  pickCSelect('uiThemeContrast', localUiPrefs.contrast, null, contrastMap[localUiPrefs.contrast] || 'Obsidian (Pure Dark)');
  pickCSelect('uiDensity', localUiPrefs.density, null, densityMap[localUiPrefs.density] || 'Comfortable');
  pickCSelect('defLibView', localUiPrefs.defaultView, null, viewMap[localUiPrefs.defaultView] || 'Grid View');
  pickCSelect('defLibSort', localUiPrefs.defaultSort, null, sortMap[localUiPrefs.defaultSort] || 'Overall Rating');
  pickCSelect('defStreakMin', String(localUiPrefs.defaultStreakMin), null, `${Number(localUiPrefs.defaultStreakMin).toFixed(1)}+ Units`);
}

function saveLocalUiSettings() {
  localUiPrefs.contrast = document.getElementById('set-ui-contrast')?.value || 'obsidian';
  localUiPrefs.density = document.getElementById('set-ui-density')?.value || 'comfortable';
  localUiPrefs.defaultView = document.getElementById('set-def-lib-view')?.value || 'grid';
  localUiPrefs.defaultSort = document.getElementById('set-def-lib-sort')?.value || 'rating';
  localUiPrefs.defaultStreakMin = parseFloat(document.getElementById('set-def-streak-min')?.value) || 9.0;

  saveLocalUiPrefsToStorage();
  applyLocalUiPrefs();
  setView(localUiPrefs.defaultView);
  selectSortField(localUiPrefs.defaultSort);
  showToast('Display & default preferences updated.');
}

function populateProfileSettings() {
  document.getElementById('set-name').value = siteProfile.name || '';
  document.getElementById('set-handle').value = siteProfile.handle || '';
  document.getElementById('set-bio').value = siteProfile.bio || '';
  document.getElementById('set-avatar').value = siteProfile.avatar_url || '';
  document.getElementById('set-banner').value = siteProfile.banner_url || '';

  const fallbackAvatar = 'https://placehold.co/120x120/121215/52525b?text=+';
  document.getElementById('preview-set-avatar').src = siteProfile.avatar_url || fallbackAvatar;

  const bannerPrev = document.getElementById('preview-set-banner');
  const bannerLbl = document.getElementById('banner-empty-label');
  if (siteProfile.banner_url) {
    bannerPrev.src = siteProfile.banner_url;
    bannerPrev.style.display = 'block';
    bannerLbl.style.display = 'none';
  } else {
    bannerPrev.style.display = 'none';
    bannerLbl.style.display = 'block';
  }

  const editor = document.getElementById('socials-editor');
  editor.innerHTML = '';
  siteProfile.socials.forEach(s => addSocialRow(s.label, s.url));
  refreshIcons();
}

function renderPreferencesEditors() {
  const colorsEditor = document.getElementById('graph-colors-editor');
  if (colorsEditor) {
    colorsEditor.innerHTML = userPreferences.graphColors.map((tier, idx) => `
      <div class="color-tier-row" data-tier-idx="${idx}">
        <span class="color-tier-label">${escapeHtml(tier.label)}</span>
        <div class="color-pickers-pair">
          <label class="color-picker-wrap">
            <span>Tile</span>
            <input type="color" class="tier-bg-input" value="${escapeHtml(tier.bg)}">
          </label>
          <label class="color-picker-wrap">
            <span>Text</span>
            <input type="color" class="tier-text-input" value="${escapeHtml(tier.text)}">
          </label>
        </div>
      </div>
    `).join('');
  }

  const durEditor = document.getElementById('format-durations-editor');
  if (durEditor) {
    durEditor.innerHTML = FORMAT_CATEGORIES.map(fmt => {
      const val = userPreferences.formatDurations[fmt] ?? DEFAULT_FORMAT_DURATIONS[fmt] ?? 24;
      return `
        <div class="duration-item-box">
          <span title="${escapeHtml(fmt)}">${escapeHtml(fmt)}</span>
          <input type="number" class="input fmt-dur-input" data-fmt="${escapeHtml(fmt)}" min="1" max="1000" value="${val}">
        </div>
      `;
    }).join('');
  }
}

function applyGraphPreset(presetName) {
  const preset = GRAPH_COLOR_PRESETS[presetName];
  if (!preset) return;
  userPreferences.graphColors = JSON.parse(JSON.stringify(preset));
  renderPreferencesEditors();
  showToast(`Applied ${presetName} palette.`);
}

function resetFormatDurations() {
  userPreferences.formatDurations = { ...DEFAULT_FORMAT_DURATIONS };
  renderPreferencesEditors();
  showToast('Reset unit durations to default.');
}

async function savePreferences(e) {
  e.preventDefault();
  if (!currentUser) return showToast('Sign in required.');

  const updatedColors = [...userPreferences.graphColors];
  document.querySelectorAll('#graph-colors-editor .color-tier-row').forEach(row => {
    const idx = parseInt(row.dataset.tierIdx, 10);
    const bg = row.querySelector('.tier-bg-input').value;
    const text = row.querySelector('.tier-text-input').value;
    if (updatedColors[idx]) {
      updatedColors[idx].bg = bg;
      updatedColors[idx].text = text;
    }
  });

  const updatedDurations = {};
  document.querySelectorAll('#format-durations-editor .fmt-dur-input').forEach(inp => {
    const fmt = inp.dataset.fmt;
    const mins = Math.max(1, parseInt(inp.value, 10) || DEFAULT_FORMAT_DURATIONS[fmt] || 24);
    updatedDurations[fmt] = mins;
  });

  userPreferences.graphColors = updatedColors;
  userPreferences.formatDurations = updatedDurations;

  const error = await persistSiteProfileAdaptive(siteProfile.socials.filter(s => s && !s._type));
  if (error) {
    showToast(`Failed to save preferences: ${error.message}`);
  } else {
    showToast('Graph & duration preferences saved.');
    if (activePage === 'stats') renderStats();
  }
}

function clearAvatarPreview() {
  document.getElementById('set-avatar').value = '';
  document.getElementById('preview-set-avatar').src = 'https://placehold.co/120x120/121215/52525b?text=+';
}

function clearBannerPreview() {
  document.getElementById('set-banner').value = '';
  document.getElementById('preview-set-banner').style.display = 'none';
  document.getElementById('banner-empty-label').style.display = 'block';
}

function addSocialRow(label = '', url = '') {
  const editor = document.getElementById('socials-editor');
  const row = document.createElement('div');
  row.className = 'social-edit-row';
  row.innerHTML = `
    <input type="text" class="input soc-label" placeholder="Label" value="${escapeHtml(label)}">
    <input type="url" class="input soc-url" placeholder="https://..." value="${escapeHtml(url)}">
    <button type="button" class="btn-del-track" onclick="this.parentElement.remove()" title="Remove">
      <i data-lucide="x"></i>
    </button>
  `;
  editor.appendChild(row);
  refreshIcons();
}

async function saveProfile(e) {
  e.preventDefault();
  if (!currentUser) return showToast('Sign in required.');

  const socials = [];
  document.querySelectorAll('#socials-editor .social-edit-row').forEach(row => {
    const label = row.querySelector('.soc-label').value.trim();
    const url = row.querySelector('.soc-url').value.trim();
    if (label && url) socials.push({ label, url });
  });

  siteProfile.name = document.getElementById('set-name').value.trim() || 'Archive';
  siteProfile.handle = document.getElementById('set-handle').value.trim();
  siteProfile.bio = document.getElementById('set-bio').value.trim();
  siteProfile.avatar_url = document.getElementById('set-avatar').value.trim();
  siteProfile.banner_url = document.getElementById('set-banner').value.trim();
  siteProfile.socials = socials;

  const error = await persistSiteProfileAdaptive(socials);
  if (error) {
    showToast(`Failed to save profile: ${error.message}`);
  } else {
    renderProfileHeader();
    renderNotes();
    showToast('Profile saved.');
  }
}

/* ============================================================================
   11. URL MODAL & IMAGE UPLOADS
   ============================================================================ */
function openUrlModal(inputId, previewId, titleText = 'Image URL') {
  urlModalTarget = { inputId, previewId };
  document.getElementById('url-modal-title').textContent = titleText;
  const existingVal = document.getElementById(inputId)?.value || '';
  const urlInput = document.getElementById('custom-url-input');
  urlInput.value = existingVal;
  updateUrlLivePreview(existingVal);
  document.getElementById('url-modal').classList.add('active');
  syncModalScrollLock();
  refreshIcons();
  setTimeout(() => urlInput.focus(), 50);
}

function updateUrlLivePreview(urlStr) {
  const box = document.getElementById('url-live-preview-box');
  const img = document.getElementById('url-live-preview-img');
  if (!box || !img) return;
  const trimmed = (urlStr || '').trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    img.src = trimmed;
    box.style.display = 'block';
  } else {
    box.style.display = 'none';
  }
}

function closeUrlModal() {
  document.getElementById('url-modal').classList.remove('active');
  syncModalScrollLock();
}

function submitUrlModal(e) {
  e.preventDefault();
  const url = document.getElementById('custom-url-input').value.trim();
  if (!url) return;
  const targetInput = document.getElementById(urlModalTarget.inputId);
  if (targetInput) targetInput.value = url;

  if (urlModalTarget.previewId === 'NOTE_EDITOR_INSERT') {
    insertImageIntoNoteEditor(url);
  } else if (urlModalTarget.previewId) {
    const prevImg = document.getElementById(urlModalTarget.previewId);
    if (prevImg) {
      prevImg.src = url;
      prevImg.style.display = 'block';
      if (urlModalTarget.previewId === 'preview-set-banner') {
        const lbl = document.getElementById('banner-empty-label');
        if (lbl) lbl.style.display = 'none';
      }
    }
  }
  closeUrlModal();
}

/* ---------- Image cropper (used by every image upload) ---------- */
const CROP_PRESETS = {
  covers:  { def: '2:3',  max: 1200, label: 'Cover',  options: [['2:3', '2:3'], ['3:4', '3:4'], ['1:1', '1:1'], ['orig', 'Original']] },
  avatars: { def: '1:1',  max: 640,  label: 'Avatar', options: [['1:1', '1:1'], ['4:5', '4:5'], ['orig', 'Original']] },
  banners: { def: '8:3',  max: 1800, label: 'Banner', options: [['8:3', '8:3'], ['16:9', '16:9'], ['3:1', '3:1'], ['orig', 'Original']] },
  notes:   { def: 'orig', max: 1600, label: 'Image',  options: [['orig', 'Original'], ['16:9', '16:9'], ['4:3', '4:3'], ['1:1', '1:1']] }
};

let cropState = null;

function openImageCropper(file, folder) {
  return new Promise(resolve => {
    const preset = CROP_PRESETS[folder] || CROP_PRESETS.notes;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = () => {
      URL.revokeObjectURL(url);
      showToast('This image format cannot be opened. Try JPG, PNG or WebP.');
      resolve(null);
    };
    img.onload = () => {
      cropState = {
        img, url, preset, resolve,
        aspectKey: preset.def, z: 1, ox: 0, oy: 0,
        W: 0, H: 0, fw: 0, fh: 0, dpr: window.devicePixelRatio || 1,
        pointers: new Map(), pinchDist: 0
      };
      document.getElementById('crop-modal-title').textContent = `Crop ${preset.label.toLowerCase()}`;
      const row = document.getElementById('crop-aspect-row');
      row.style.setProperty('--n', preset.options.length);
      row.innerHTML = preset.options.map(([key, label]) =>
        `<button type="button" class="crop-aspect-btn" data-aspect="${key}" onclick="setCropAspect('${key}')">${label}</button>`
      ).join('');
      document.getElementById('crop-modal').classList.add('active');
      syncModalScrollLock();
      refreshIcons();
      requestAnimationFrame(() => {
        setupCropCanvas();
        setCropAspect(preset.def);
      });
    };
    img.src = url;
  });
}

function setupCropCanvas() {
  const st = cropState;
  if (!st) return;
  const canvas = document.getElementById('crop-canvas');
  const wrap = canvas.parentElement;
  st.W = Math.max(240, Math.round(wrap.clientWidth));
  st.H = Math.round(Math.min(window.innerHeight * 0.44, 340));
  canvas.style.width = st.W + 'px';
  canvas.style.height = st.H + 'px';
  canvas.width = Math.round(st.W * st.dpr);
  canvas.height = Math.round(st.H * st.dpr);
  st.ctx = canvas.getContext('2d');
  st.ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);

  canvas.onpointerdown = onCropPointerDown;
  canvas.onpointermove = onCropPointerMove;
  canvas.onpointerup = canvas.onpointercancel = onCropPointerUp;
  canvas.onwheel = e => {
    e.preventDefault();
    setCropZoom(st.z * Math.exp(-e.deltaY * 0.0015));
  };
}

function parseCropAspect(key) {
  const st = cropState;
  if (key === 'orig') return st.img.naturalWidth / st.img.naturalHeight;
  const [w, h] = key.split(':').map(Number);
  return w / h;
}

function setCropAspect(key) {
  const st = cropState;
  if (!st || !st.ctx) return;
  st.aspectKey = key;
  const a = parseCropAspect(key);
  const pad = 14;
  const maxW = st.W - pad * 2;
  const maxH = st.H - pad * 2;
  if (maxW / maxH > a) {
    st.fh = maxH;
    st.fw = maxH * a;
  } else {
    st.fw = maxW;
    st.fh = maxW / a;
  }
  st.z = 1;
  st.ox = 0;
  st.oy = 0;
  document.getElementById('crop-zoom').value = 1;
  document.querySelectorAll('#crop-aspect-row .crop-aspect-btn').forEach(b =>
    b.classList.toggle('active', b.dataset.aspect === key)
  );
  drawCrop();
}

function cropCoverScale() {
  const st = cropState;
  return Math.max(st.fw / st.img.naturalWidth, st.fh / st.img.naturalHeight);
}

function clampCrop() {
  const st = cropState;
  const s = cropCoverScale() * st.z;
  const maxOx = Math.max(0, (st.img.naturalWidth * s - st.fw) / 2);
  const maxOy = Math.max(0, (st.img.naturalHeight * s - st.fh) / 2);
  st.ox = Math.min(maxOx, Math.max(-maxOx, st.ox));
  st.oy = Math.min(maxOy, Math.max(-maxOy, st.oy));
}

function setCropZoom(z) {
  const st = cropState;
  if (!st) return;
  st.z = Math.min(4, Math.max(1, z));
  document.getElementById('crop-zoom').value = st.z;
  clampCrop();
  drawCrop();
}

function onCropZoomInput(v) {
  setCropZoom(parseFloat(v) || 1);
}

function drawCrop() {
  const st = cropState;
  if (!st || !st.ctx) return;
  const { ctx, W, H, img, fw, fh } = st;
  const s = cropCoverScale() * st.z;
  const iw = img.naturalWidth * s;
  const ih = img.naturalHeight * s;
  const cx = W / 2 + st.ox;
  const cy = H / 2 + st.oy;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(img, cx - iw / 2, cy - ih / 2, iw, ih);

  const fx = (W - fw) / 2;
  const fy = (H - fh) / 2;
  ctx.fillStyle = 'rgba(0,0,0,0.62)';
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.rect(fx, fy, fw, fh);
  ctx.fill('evenodd');

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i < 3; i++) {
    ctx.moveTo(fx + (fw * i) / 3, fy);
    ctx.lineTo(fx + (fw * i) / 3, fy + fh);
    ctx.moveTo(fx, fy + (fh * i) / 3);
    ctx.lineTo(fx + fw, fy + (fh * i) / 3);
  }
  ctx.stroke();

  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(fx + 0.75, fy + 0.75, fw - 1.5, fh - 1.5);
}

function onCropPointerDown(e) {
  const st = cropState;
  if (!st) return;
  e.target.setPointerCapture(e.pointerId);
  st.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (st.pointers.size === 2) {
    const [a, b] = [...st.pointers.values()];
    st.pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
  }
}

function onCropPointerMove(e) {
  const st = cropState;
  if (!st || !st.pointers.has(e.pointerId)) return;
  const prev = st.pointers.get(e.pointerId);
  st.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (st.pointers.size === 1) {
    st.ox += e.clientX - prev.x;
    st.oy += e.clientY - prev.y;
    clampCrop();
    drawCrop();
  } else if (st.pointers.size === 2) {
    const [a, b] = [...st.pointers.values()];
    const dist = Math.hypot(a.x - b.x, a.y - b.y);
    if (st.pinchDist > 0) setCropZoom(st.z * (dist / st.pinchDist));
    st.pinchDist = dist;
  }
}

function onCropPointerUp(e) {
  const st = cropState;
  if (!st) return;
  st.pointers.delete(e.pointerId);
  st.pinchDist = 0;
}

function closeCropModal() {
  document.getElementById('crop-modal').classList.remove('active');
  syncModalScrollLock();
  if (cropState) {
    URL.revokeObjectURL(cropState.url);
    cropState = null;
  }
}

function cancelCrop() {
  const st = cropState;
  closeCropModal();
  if (st) st.resolve(null);
}

function confirmCrop() {
  const st = cropState;
  if (!st) return;
  const s = cropCoverScale() * st.z;
  const srcW = st.fw / s;
  const srcH = st.fh / s;
  const sx = (st.img.naturalWidth - srcW) / 2 - st.ox / s;
  const sy = (st.img.naturalHeight - srcH) / 2 - st.oy / s;

  let outW = srcW;
  let outH = srcH;
  const longSide = Math.max(outW, outH);
  if (longSide > st.preset.max) {
    const k = st.preset.max / longSide;
    outW *= k;
    outH *= k;
  }
  outW = Math.max(1, Math.round(outW));
  outH = Math.max(1, Math.round(outH));

  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  out.getContext('2d').drawImage(st.img, sx, sy, srcW, srcH, 0, 0, outW, outH);

  const finish = (blob, ext) => {
    const resolve = st.resolve;
    closeCropModal();
    resolve(blob ? { blob, ext } : null);
  };

  out.toBlob(blob => {
    if (blob && blob.type === 'image/webp') return finish(blob, 'webp');
    out.toBlob(jpg => finish(jpg, 'jpg'), 'image/jpeg', 0.88);
  }, 'image/webp', 0.86);
}


async function uploadImageFile(fileInput, targetInputId, folder, previewImgId = null) {
  if (!currentUser) return showToast('Sign in required to upload images.');
  const file = fileInput.files?.[0];
  if (!file) return;
  fileInput.value = '';

  const cropped = await openImageCropper(file, folder);
  if (!cropped) return;

  const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${cropped.ext}`;

  showToast('Uploading image...');
  const { error } = await db.storage.from(STORAGE_BUCKET).upload(filePath, cropped.blob, {
    cacheControl: '3600',
    upsert: false,
    contentType: cropped.blob.type
  });

  if (error) {
    showToast(`Upload failed: ${error.message}`);
    return;
  }

  const { data } = db.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
  const publicUrl = data.publicUrl;

  if (targetInputId) document.getElementById(targetInputId).value = publicUrl;
  if (previewImgId) {
    const imgEl = document.getElementById(previewImgId);
    if (imgEl) {
      imgEl.src = publicUrl;
      imgEl.style.display = 'block';
      if (previewImgId === 'preview-set-banner') {
        const lbl = document.getElementById('banner-empty-label');
        if (lbl) lbl.style.display = 'none';
      }
    }
  }
  showToast('Image uploaded.');
  return publicUrl;
}

/* ============================================================================
   12. MEDIA DATA NORMALIZATION (NAMA GRUP BEBAS + JENIS UNIT GRAPH KOLOM)
   ============================================================================ */
function parseCsvList(str) {
  if (!str) return [];
  if (Array.isArray(str)) return str.map(s => String(s).trim()).filter(Boolean);
  return String(str).split(',').map(s => s.trim()).filter(Boolean);
}

function sanitizeTotalUnits(rawVal) {
  if (rawVal === null || rawVal === undefined || rawVal === '') return null;
  const n = Number(rawVal);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n);
}

function getDefaultUnitLabel(category) {
  if (category === 'Movie') return 'Movie';
  if (['Manga', 'Manhwa', 'Manhua', 'Novel', 'Light Novel', 'Web Novel'].includes(category)) return 'Chapter';
  if (category === 'Visual Novel') return 'Route';
  return 'Episode';
}

function getUnitPrefixShort(unitType) {
  if (unitType === 'Chapter') return 'C';
  if (unitType === 'Volume') return 'V';
  if (unitType === 'Movie') return 'M';
  if (unitType === 'Route') return 'R';
  return 'E';
}

function extractLegacyRatingGroups(row, meta) {
  const candidateArrays = [
    meta.rating_groups,
    meta.ratingGroups,
    meta.seasons,
    meta.arcs,
    meta.volumes,
    meta.graph_groups,
    meta.graph,
    row.rating_groups,
    row.unit_ratings
  ];

  let rawGroups = null;
  for (const cand of candidateArrays) {
    if (Array.isArray(cand) && cand.length > 0) {
      rawGroups = cand;
      break;
    }
  }

  const defaultUnitForEntry = getDefaultUnitLabel(row.category || 'Anime');

  if (!rawGroups) {
    const flatRaw = meta.unit_ratings || meta.episode_ratings || meta.scores || row.unit_ratings;
    if (Array.isArray(flatRaw) && flatRaw.length > 0) {
      const units = flatRaw
        .map((u, i) => {
          if (typeof u === 'number') return { num: i + 1, score: u };
          const num = Number(u?.num ?? u?.episode ?? u?.chapter ?? u?.unit ?? (i + 1));
          const sc = Number(u?.score ?? u?.rating ?? u?.val ?? 0);
          return sc > 0 ? { num, score: sc } : null;
        })
        .filter(Boolean);
      if (units.length > 0) {
        const maxNum = Math.max(...units.map(u => u.num));
        return [{
          id: 'grp_legacy_0',
          name: 'Season 1',
          unit_type: defaultUnitForEntry,
          total_units: Math.max(maxNum, Number(row.total_units) || maxNum),
          units
        }];
      }
    } else if (flatRaw && typeof flatRaw === 'object' && !Array.isArray(flatRaw)) {
      const units = Object.entries(flatRaw)
        .map(([k, v]) => {
          const num = parseInt(String(k).replace(/\D/g, ''), 10);
          const sc = Number(typeof v === 'object' ? (v.score ?? v.rating) : v);
          return (!isNaN(num) && num > 0 && sc > 0) ? { num, score: sc } : null;
        })
        .filter(Boolean)
        .sort((a, b) => a.num - b.num);
      if (units.length > 0) {
        const maxNum = Math.max(...units.map(u => u.num));
        return [{
          id: 'grp_legacy_0',
          name: 'Season 1',
          unit_type: defaultUnitForEntry,
          total_units: Math.max(maxNum, Number(row.total_units) || maxNum),
          units
        }];
      }
    }
    return [];
  }

  return rawGroups.map((g, idx) => {
    let units = [];
    const rawUnits = g.units || g.episodes || g.chapters || g.scores || g.ratings || [];

    if (Array.isArray(rawUnits)) {
      units = rawUnits
        .map((u, uIdx) => {
          if (typeof u === 'number') {
            return u > 0 ? { num: uIdx + 1, score: u } : null;
          }
          if (u && typeof u === 'object') {
            const num = Number(u.num ?? u.episode ?? u.chapter ?? u.unit ?? (uIdx + 1));
            const sc = Number(u.score ?? u.rating ?? u.val ?? 0);
            return (num > 0 && sc > 0) ? { num, score: sc } : null;
          }
          return null;
        })
        .filter(Boolean);
    } else if (rawUnits && typeof rawUnits === 'object') {
      units = Object.entries(rawUnits)
        .map(([k, v]) => {
          const num = parseInt(String(k).replace(/\D/g, ''), 10);
          const sc = Number(typeof v === 'object' ? (v.score ?? v.rating) : v);
          return (!isNaN(num) && num > 0 && sc > 0) ? { num, score: sc } : null;
        })
        .filter(Boolean)
        .sort((a, b) => a.num - b.num);
    }

    const maxUnitNum = units.length ? Math.max(...units.map(u => u.num)) : 0;
    const rawTotal = Number(g.total_units ?? g.totalUnits ?? g.total ?? g.count ?? g.episodes_count ?? 0);
    const totalUnits = Math.max(1, rawTotal || maxUnitNum || 12);

    let resolvedUnitType = g.unit_type || '';
    if (!resolvedUnitType) {
      if (GRAPH_UNIT_TYPES.includes(g.type)) resolvedUnitType = g.type;
      else resolvedUnitType = defaultUnitForEntry;
    }

    return {
      id: g.id || `grp_${idx}_${row.id || Date.now()}`,
      name: g.name || g.title || `Season ${idx + 1}`,
      unit_type: resolvedUnitType,
      total_units: totalUnits,
      units
    };
  });
}

function normalizeEntry(row) {
  let meta = {};
  if (row.metadata_json && typeof row.metadata_json === 'object') {
    meta = row.metadata_json;
  } else if (typeof row.metadata_json === 'string') {
    try { meta = JSON.parse(row.metadata_json); } catch { meta = {}; }
  }

  let tracks = Array.isArray(meta.tracks) ? meta.tracks : null;

  if (!tracks || tracks.length === 0) {
    tracks = [{
      category: row.category || 'Anime',
      status: row.status || 'ongoing',
      progress: Number(row.progress) || 0,
      total_units: sanitizeTotalUnits(row.total_units),
      unit_label: row.unit_label || getDefaultUnitLabel(row.category || 'Anime'),
      start_date: meta.start_date || row.start_date || '',
      finish_date: meta.finish_date || row.finish_date || ''
    }];
  } else {
    tracks = tracks.map(t => ({
      category: t.category || row.category || 'Anime',
      status: t.status || 'ongoing',
      progress: Number(t.progress) || 0,
      total_units: sanitizeTotalUnits(t.total_units),
      unit_label: t.unit_label || getDefaultUnitLabel(t.category || 'Anime'),
      start_date: t.start_date || '',
      finish_date: t.finish_date || ''
    }));
  }

  const ratingGroups = extractLegacyRatingGroups(row, meta);
  const rewatchCount = Math.max(0, parseInt(meta.rewatch ?? meta.rewatches ?? 0, 10) || 0);
  const overallRating = sanitizeOverallRating(row.rating);

  return {
    ...row,
    metadata_json: meta,
    rating: overallRating,
    tracks,
    rating_groups: ratingGroups,
    rewatch: rewatchCount,
    alt_titles: parseCsvList(meta.alt_titles),
    genres: parseCsvList(meta.genres),
    tags: parseCsvList(meta.tags),
    review: typeof meta.review === 'string' ? meta.review : '',
    personal_notes: typeof meta.personal_notes === 'string' ? meta.personal_notes : ''
  };
}

function getEntryTotalUnits(entry) {
  return (entry.tracks || []).reduce((sum, t) => sum + (Number(t.progress) || 0), 0);
}

function formatTrackProgressText(track) {
  const prog = Number(track.progress) || 0;
  const tot = sanitizeTotalUnits(track.total_units);
  const label = track.unit_label || getDefaultUnitLabel(track.category);
  if (tot) {
    return `${prog} / ${tot} ${label}`;
  }
  return `${prog} ${label}${prog !== 1 && !label.endsWith('s') ? 's' : ''}`;
}

function formatTrackProgressCompact(track) {
  const prog = Number(track.progress) || 0;
  const tot = sanitizeTotalUnits(track.total_units);
  return tot ? `${prog}/${tot}` : `${prog}u`;
}

function getEntryStatusSet(entry) {
  return new Set((entry.tracks || []).map(t => t.status));
}

function getEntryPrimaryStatus(entry) {
  const s = getEntryStatusSet(entry);
  if (s.has('ongoing')) return 'ongoing';
  if (s.has('completed')) return 'completed';
  if (s.has('on_hold')) return 'on_hold';
  if (s.has('planned')) return 'planned';
  return (entry.tracks?.[0]?.status) || 'planned';
}

function hasUnitRatings(entry) {
  return (entry.rating_groups || []).some(g =>
    (g.units || []).some(u => Number(u.score) > 0)
  );
}

function formatDateShort(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatRelativeTime(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

async function loadMedia() {
  let { data, error } = await db
    .from('media_logs')
    .select('*')
    .order('updated_at', { ascending: false });

  if (error) {
    const retry = await db.from('media_logs').select('*');
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    showToast(`Failed to load library: ${error.message}`);
    return;
  }

  allEntries = (data || []).map(normalizeEntry);
  updateSidebarSummary();

  if (activePage === 'home') renderHome();
  renderList();
  if (activePage === 'stats') renderStats();
  if (activePage === 'notes') renderNotes();
}

function updateSidebarSummary() {
  const totalBadge = document.getElementById('total-badge');
  if (totalBadge) totalBadge.textContent = allEntries.length;

  const completed = allEntries.filter(e => getEntryStatusSet(e).has('completed')).length;
  const rated = allEntries.filter(e => sanitizeOverallRating(e.rating) !== null);
  const mean = rated.length
    ? (rated.reduce((sum, e) => sum + Number(e.rating), 0) / rated.length).toFixed(2)
    : '—';

  const sbComp = document.getElementById('sidebar-completed-count');
  const sbMean = document.getElementById('sidebar-mean-rating');
  if (sbComp) sbComp.textContent = completed;
  if (sbMean) sbMean.textContent = mean;
}

/* ============================================================================
   13. PERSONAL DASHBOARD (HOME)
   ============================================================================ */
function toggleDashboardConfigPopover(event) {
  event.stopPropagation();
  const pop = document.getElementById('dashboard-config-popover');
  if (!pop) return;
  const isOpen = pop.style.display === 'block';
  pop.style.display = isOpen ? 'none' : 'block';
  if (!isOpen) renderDashboardConfigToggles();
  refreshIcons();
}

function closeDashboardConfigPopover() {
  const pop = document.getElementById('dashboard-config-popover');
  if (pop) pop.style.display = 'none';
}

function renderDashboardConfigToggles() {
  const wrap = document.getElementById('dashboard-widget-toggles');
  if (!wrap) return;
  wrap.innerHTML = DASHBOARD_WIDGETS_META.map(w => {
    const active = localUiPrefs.widgets[w.id] !== false;
    return `
      <button type="button" class="widget-toggle-item ${active ? 'active' : ''}" onclick="toggleDashboardWidget('${w.id}')">
        <span>${escapeHtml(w.label)}</span>
        <i data-lucide="${active ? 'check-circle-2' : 'circle'}"></i>
      </button>
    `;
  }).join('');
  refreshIcons();
}

function toggleDashboardWidget(widgetId) {
  localUiPrefs.widgets[widgetId] = !(localUiPrefs.widgets[widgetId] !== false);
  saveLocalUiPrefsToStorage();
  renderDashboardConfigToggles();
  renderHome();
  refreshIcons();
}

function getCombinedProgress(tracks) {
  const list = Array.isArray(tracks) ? tracks : [];
  let prog = 0;
  let max = 0;
  let allMax = list.length > 0;
  list.forEach(t => {
    const p = Number(t.progress) || 0;
    const tot = sanitizeTotalUnits(t.total_units);
    if (tot) {
      max += tot;
      prog += t.status === 'completed' ? Math.max(p, tot) : p;
    } else {
      allMax = false;
      prog += p;
    }
  });
  const labels = [...new Set(list.map(t => t.unit_label || getDefaultUnitLabel(t.category)))];
  const label = labels.length === 1 ? labels[0] : 'Units';
  const pct = allMax && max > 0 ? Math.min(100, Math.round((prog / max) * 100)) : 100;
  return { prog, max, allMax: allMax && max > 0, pct, label, count: list.length };
}

function formatCombinedProgressText(c) {
  return c.allMax ? `${c.prog} / ${c.max}` : `${c.prog} / ?`;
}

function formatCombinedProgressCompact(c) {
  return c.allMax ? `${c.prog}/${c.max}` : `${c.prog}/?`;
}

function buildCombinedProgressHtml(tracks) {
  const c = getCombinedProgress(tracks);
  const rightBadge = c.allMax ? `${c.pct}%` : 'Ongoing';
  return `
    <div style="display:flex; flex-direction:column; gap:4px; margin-top:4px;">
      <div class="home-spotlight-prog-row">
        <span>${escapeHtml(formatCombinedProgressText(c))}</span>
        <span>${rightBadge}</span>
      </div>
      <div class="progress-track-bar">
        <div class="progress-track-fill ${!c.allMax ? 'unknown-total' : ''}" style="width:${c.pct}%;"></div>
      </div>
    </div>
  `;
}

function buildMultiTrackBarsHtml(tracks, maxVisible = 4) {
  const list = tracks.slice(0, maxVisible);
  const extraCount = tracks.length - list.length;

  const rowsHtml = list.map(t => {
    const prog = Number(t.progress) || 0;
    const tot = sanitizeTotalUnits(t.total_units);
    const hasMax = Boolean(tot && tot > 0);
    const pct = hasMax ? Math.min(100, Math.round((prog / tot) * 100)) : 100;
    const labelText = formatTrackProgressText(t);
    const rightBadge = hasMax ? `${pct}%` : 'Ongoing';

    return `
      <div style="display:flex; flex-direction:column; gap:4px;">
        <div class="home-spotlight-prog-row">
          <span>${tracks.length > 1 ? `<strong>${escapeHtml(t.category)}:</strong> ` : ''}${escapeHtml(labelText)}</span>
          <span>${rightBadge}</span>
        </div>
        <div class="progress-track-bar">
          <div class="progress-track-fill ${!hasMax ? 'unknown-total' : ''}" style="width:${pct}%;"></div>
        </div>
      </div>
    `;
  }).join('');

  const extraHtml = extraCount > 0
    ? `<div class="muted" style="font-size:11px;">+${extraCount} more format track${extraCount > 1 ? 's' : ''}</div>`
    : '';

  return `<div style="display:flex; flex-direction:column; gap:7px; margin-top:4px;">${rowsHtml}${extraHtml}</div>`;
}

function renderHome() {
  const container = document.getElementById('home-dashboard');
  if (!container) return;

  const fallbackCover = 'https://placehold.co/300x450/121215/3f3f46?text=No+Cover';
  const totalCount = allEntries.length;
  const activeEntries = allEntries.filter(e => getEntryStatusSet(e).has('ongoing'));
  const completedEntries = allEntries.filter(e => getEntryStatusSet(e).has('completed'));
  const ratedEntries = allEntries.filter(e => sanitizeOverallRating(e.rating) !== null);
  const avgScore = ratedEntries.length
    ? (ratedEntries.reduce((s, e) => s + Number(e.rating), 0) / ratedEntries.length).toFixed(2)
    : '—';
  const totalUnitsAll = allEntries.reduce((sum, e) => sum + getEntryTotalUnits(e), 0);

  const w = localUiPrefs.widgets;
  const sections = [];

  if (w.kpis !== false) {
    sections.push(`
      <div class="home-kpi-strip">
        <div class="stat-mini-card">
          <div class="stat-mini-val">${totalCount}</div>
          <div class="stat-mini-label">Total Entries</div>
        </div>
        <div class="stat-mini-card">
          <div class="stat-mini-val">${activeEntries.length}</div>
          <div class="stat-mini-label">In Progress</div>
        </div>
        <div class="stat-mini-card">
          <div class="stat-mini-val">${completedEntries.length}</div>
          <div class="stat-mini-label">Completed</div>
        </div>
        <div class="stat-mini-card">
          <div class="stat-mini-val">${avgScore}</div>
          <div class="stat-mini-label">Mean Rating (1–10)</div>
        </div>
        <div class="stat-mini-card">
          <div class="stat-mini-val">${totalUnitsAll.toLocaleString()}</div>
          <div class="stat-mini-label">Total Units Logged</div>
        </div>
      </div>
    `);
  }

  if (w.shortcuts !== false) {
    sections.push(`
      <div class="shortcuts-strip">
        <button type="button" class="shortcut-tile" onclick="applyQuickFilterAndGo('ongoing')">
          <span class="shortcut-icon-box"><i data-lucide="play"></i></span>
          <span>Active Rotation (${activeEntries.length})</span>
        </button>
        <button type="button" class="shortcut-tile" onclick="applyQuickFilterAndGo('top_rated')">
          <span class="shortcut-icon-box"><i data-lucide="star"></i></span>
          <span>9–10 Masterpieces</span>
        </button>
        <button type="button" class="shortcut-tile" onclick="switchPage('stats'); switchStatsTab('peaks');">
          <span class="shortcut-icon-box"><i data-lucide="flame"></i></span>
          <span>Peaks &amp; Streaks</span>
        </button>
        <button type="button" class="shortcut-tile" onclick="switchPage('notes')">
          <span class="shortcut-icon-box"><i data-lucide="notebook-pen"></i></span>
          <span>Notes &amp; Journal (${allNotes.length})</span>
        </button>
      </div>
    `);
  }

  if (w.active !== false) {
    let activeHtml = '';
    if (activeEntries.length > 0) {
      const lead = activeEntries[0];
      const leadTracks = lead.tracks.filter(t => t.status === 'ongoing');
      const visibleLeadTracks = leadTracks.length > 0 ? leadTracks : lead.tracks;
      const leadCover = lead.cover_url || fallbackCover;
      const leadCats = [...new Set(lead.tracks.map(t => t.category))].join(' / ');
      const queueList = activeEntries.slice(1, 5);

      activeHtml = `
        <div class="home-bento-grid">
          <article class="home-spotlight-card" onclick="openDetailModal('${lead.id}')">
            <img class="home-spotlight-cover" src="${escapeHtml(leadCover)}" alt="${escapeHtml(lead.title)}" onerror="this.src='${fallbackCover}'">
            <div class="home-spotlight-info">
              <div class="home-spotlight-tag">
                <i data-lucide="play"></i>
                <span>Active Spotlight${lead.tracks.length > 1 ? ` · ${lead.tracks.length} Parts` : ''}</span>
              </div>
              <div class="home-spotlight-title">${escapeHtml(lead.title)}</div>
              <div class="home-spotlight-meta">${escapeHtml(leadCats)}${lead.rating ? ` · ${formatOverallRatingFull(lead.rating)}` : ''}</div>
              ${buildCombinedProgressHtml(lead.tracks)}
            </div>
          </article>

          <div class="home-queue-list">
            ${queueList.length > 0 ? queueList.map(item => {
              const comb = getCombinedProgress(item.tracks);
              const badgeStr = formatCombinedProgressCompact(comb);
              const miniBars = `
                <div class="progress-track-bar" title="${escapeHtml(formatCombinedProgressText(comb))}">
                  <div class="progress-track-fill ${!comb.allMax ? 'unknown-total' : ''}" style="width:${comb.pct}%;"></div>
                </div>
              `;

              return `
                <article class="home-media-card" onclick="openDetailModal('${item.id}')">
                  <img class="home-media-thumb" src="${escapeHtml(item.cover_url || fallbackCover)}" alt="${escapeHtml(item.title)}" onerror="this.src='${fallbackCover}'">
                  <div class="home-media-info">
                    <div class="home-media-top">
                      <span class="home-media-title">${escapeHtml(item.title)}</span>
                      <span class="unit-pill">${escapeHtml(badgeStr)}</span>
                    </div>
                    <div style="display:flex; flex-direction:column; gap:4px;">
                      ${miniBars}
                    </div>
                  </div>
                </article>
              `;
            }).join('') : `
              <div class="stats-empty-box">
                <span>No additional active items in rotation.</span>
              </div>
            `}
          </div>
        </div>
      `;
    } else {
      activeHtml = `
        <div class="empty-state">
          <p>No active entries in progress.</p>
          ${currentUser ? `<button type="button" class="btn btn-primary btn-sm" onclick="openModal()"><i data-lucide="plus"></i><span>Add Entry</span></button>` : ''}
        </div>
      `;
    }

    sections.push(`
      <section class="home-block">
        <div class="section-header-row">
          <h3 class="section-title">Currently Watching &amp; Reading</h3>
          <button type="button" class="link-action-btn" onclick="applyQuickFilterAndGo('ongoing')">
            <span>View All (${activeEntries.length})</span>
            <i data-lucide="arrow-right"></i>
          </button>
        </div>
        ${activeHtml}
      </section>
    `);
  }

  if (w.activity !== false) {
    const recentUpdated = allEntries.slice(0, 5);
    const recentCompleted = [...completedEntries]
      .sort((a, b) => new Date(b.updated_at || 0) - new Date(a.updated_at || 0))
      .slice(0, 5);

    sections.push(`
      <section class="home-dual-columns">
        <div class="home-panel-box">
          <div class="section-header-row">
            <h3 class="section-title">Recently Updated</h3>
            <button type="button" class="link-action-btn" onclick="switchPage('list')">
              <span>Library</span>
              <i data-lucide="arrow-right"></i>
            </button>
          </div>
          ${recentUpdated.length ? `
            <div class="home-queue-list">
              ${recentUpdated.map(e => {
                const cats = [...new Set(e.tracks.map(t => t.category))].join(' / ');
                return `
                  <article class="home-media-card" onclick="openDetailModal('${e.id}')">
                    <img class="home-media-thumb" src="${escapeHtml(e.cover_url || fallbackCover)}" alt="" onerror="this.src='${fallbackCover}'">
                    <div class="home-media-info">
                      <div class="home-media-top">
                        <span class="home-media-title">${escapeHtml(e.title)}</span>
                        <span class="unit-pill">${e.rating ? `${e.rating}/10` : `${getEntryTotalUnits(e)}u`}</span>
                      </div>
                      <div class="home-media-sub">${escapeHtml(cats)} · ${escapeHtml(STATUS_LABELS[getEntryPrimaryStatus(e)] || '')}</div>
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          ` : `<div class="stats-empty-box">No entries logged yet.</div>`}
        </div>

        <div class="home-panel-box">
          <div class="section-header-row">
            <h3 class="section-title">Recently Completed</h3>
            <button type="button" class="link-action-btn" onclick="applyQuickFilterAndGo('completed')">
              <span>Completed (${completedEntries.length})</span>
              <i data-lucide="arrow-right"></i>
            </button>
          </div>
          ${recentCompleted.length ? `
            <div class="home-queue-list">
              ${recentCompleted.map(e => {
                const cats = [...new Set(e.tracks.map(t => t.category))].join(' / ');
                return `
                  <article class="home-media-card" onclick="openDetailModal('${e.id}')">
                    <img class="home-media-thumb" src="${escapeHtml(e.cover_url || fallbackCover)}" alt="" onerror="this.src='${fallbackCover}'">
                    <div class="home-media-info">
                      <div class="home-media-top">
                        <span class="home-media-title">${escapeHtml(e.title)}</span>
                        <span class="unit-pill">${e.rating ? `${e.rating}/10` : 'Done'}</span>
                      </div>
                      <div class="home-media-sub">${escapeHtml(cats)} · ${getEntryTotalUnits(e)} units</div>
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          ` : `<div class="stats-empty-box">No completed entries yet.</div>`}
        </div>
      </section>
    `);
  }

  if (w.topRated !== false) {
    const topRatedList = [...ratedEntries]
      .sort((a, b) => (Number(b.rating) - Number(a.rating)) || (getEntryTotalUnits(b) - getEntryTotalUnits(a)))
      .slice(0, 6);

    sections.push(`
      <section class="home-block">
        <div class="section-header-row">
          <h3 class="section-title">Highest Rated Entries</h3>
          <button type="button" class="link-action-btn" onclick="switchPage('stats'); switchStatsTab('rankings');">
            <span>Rankings</span>
            <i data-lucide="arrow-right"></i>
          </button>
        </div>
        ${topRatedList.length ? `
          <div class="home-poster-rail">
            ${topRatedList.map(item => {
              const cat = item.tracks[0]?.category || 'Media';
              return `
                <article class="home-rail-card" onclick="openDetailModal('${item.id}')">
                  <div class="home-rail-cover">
                    <img src="${escapeHtml(item.cover_url || fallbackCover)}" alt="${escapeHtml(item.title)}" loading="lazy" onerror="this.src='${fallbackCover}'">
                    <span class="grid-badge">${escapeHtml(cat)}</span>
                    <span class="grid-rating-tag">${item.rating}/10</span>
                  </div>
                  <div class="home-rail-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</div>
                </article>
              `;
            }).join('')}
          </div>
        ` : `<div class="stats-empty-box">Rate entries from 1 to 10 to showcase your top shelf.</div>`}
      </section>
    `);
  }

  if (w.notes !== false) {
    const recentNotes = allNotes.slice(0, 2);
    sections.push(`
      <section class="home-block">
        <div class="section-header-row">
          <h3 class="section-title">Latest Notes &amp; Reflections</h3>
          <button type="button" class="link-action-btn" onclick="switchPage('notes')">
            <span>All Notes (${allNotes.length})</span>
            <i data-lucide="arrow-right"></i>
          </button>
        </div>
        ${recentNotes.length ? `
          <div class="home-notes-grid">
            ${recentNotes.map(n => {
              const parsed = parseNotePayload(n.content);
              const plain = stripHtmlToText(parsed.bodyHtml).trim();
              return `
                <article class="home-note-card" onclick="switchPage('notes')">
                  <div class="home-note-meta-top">
                    <span class="note-cat-pill">${escapeHtml(parsed.category)}</span>
                    <span class="home-note-date">${formatRelativeTime(n.created_at)}</span>
                  </div>
                  <div class="home-note-text">${escapeHtml(plain || 'Media note entry')}</div>
                </article>
              `;
            }).join('')}
          </div>
        ` : `<div class="stats-empty-box">No notes published yet.</div>`}
      </section>
    `);
  }

  container.innerHTML = sections.join('');
  refreshIcons();
}

function applyQuickFilterAndGo(quickId) {
  switchPage('list');
  applyQuickFilter(quickId);
}

/* ============================================================================
   14. LIBRARY FILTERING, QUICK PILLS, CUSTOM SAVED VIEWS & SORTING
   ============================================================================ */
function renderQuickFilterPills() {
  const container = document.getElementById('quick-filter-pills');
  if (!container) return;

  const builtIn = [
    { id: 'all', label: 'All' },
    { id: 'ongoing', label: 'In Progress' },
    { id: 'completed', label: 'Completed' },
    { id: 'planned', label: 'Planned' },
    { id: 'top_rated', label: '9–10 Score' },
    { id: 'has_graph', label: 'With Unit Graph' },
    { id: 'unrated', label: 'Unrated' }
  ];

  const builtInHtml = builtIn.map(p => `
    <button type="button" class="quick-pill ${activeQuickFilterId === p.id ? 'active' : ''}" onclick="applyQuickFilter('${p.id}')">
      <span>${escapeHtml(p.label)}</span>
    </button>
  `).join('');

  const customHtml = savedLibraryViews.map(v => `
    <button type="button" class="quick-pill ${activeQuickFilterId === v.id ? 'active' : ''}" onclick="applySavedCustomView('${v.id}')">
      <i data-lucide="bookmark"></i>
      <span>${escapeHtml(v.name)}</span>
      <span class="pill-del-x" onclick="deleteSavedCustomView('${v.id}', event)" title="Delete View">
        <i data-lucide="x"></i>
      </span>
    </button>
  `).join('');

  container.innerHTML = builtInHtml + customHtml;
  refreshIcons();
}

function applyQuickFilter(id) {
  activeQuickFilterId = id;
  filterState = {
    status: 'all',
    category: 'all',
    genre: 'all',
    ratingMin: '',
    ratingMax: '',
    unitsMin: '',
    unitsMax: '',
    graph: 'all'
  };

  if (id === 'ongoing') filterState.status = 'ongoing';
  if (id === 'completed') filterState.status = 'completed';
  if (id === 'planned') filterState.status = 'planned';
  if (id === 'top_rated') { filterState.ratingMin = '9'; filterState.ratingMax = '10'; }
  if (id === 'has_graph') filterState.graph = 'has_graph';
  if (id === 'unrated') filterState.graph = 'unrated';

  renderQuickFilterPills();
  renderFilterCascadeL1();
  renderList();
}

function openSaveViewModal() {
  const modal = document.getElementById('save-view-modal');
  const inp = document.getElementById('custom-view-name');
  const summary = document.getElementById('custom-view-summary');
  if (!modal || !inp || !summary) return;

  inp.value = '';
  const parts = [];
  if (filterState.status !== 'all') parts.push(`Status: ${STATUS_LABELS[filterState.status]}`);
  if (filterState.category !== 'all') parts.push(`Format: ${filterState.category}`);
  if (filterState.genre !== 'all') parts.push(`Genre/Tag: ${filterState.genre}`);
  if (filterState.ratingMin || filterState.ratingMax) parts.push(`Score: ${filterState.ratingMin || 1}–${filterState.ratingMax || 10}`);
  if (filterState.graph !== 'all') parts.push(`Graph: ${filterState.graph}`);
  parts.push(`Sort: ${sortState.field} (${sortState.dir})`);
  summary.textContent = parts.join(' · ');

  modal.classList.add('active');
  syncModalScrollLock();
  setTimeout(() => inp.focus(), 50);
}

function closeSaveViewModal() {
  document.getElementById('save-view-modal')?.classList.remove('active');
  syncModalScrollLock();
}

function confirmSaveCustomView(e) {
  e.preventDefault();
  const name = document.getElementById('custom-view-name')?.value.trim();
  if (!name) return;

  const newView = {
    id: 'view_' + Date.now(),
    name,
    filters: { ...filterState },
    sort: { ...sortState }
  };
  savedLibraryViews.push(newView);
  persistSavedViews();
  activeQuickFilterId = newView.id;
  closeSaveViewModal();
  renderQuickFilterPills();
  showToast(`Saved view "${name}".`);
}

function applySavedCustomView(viewId) {
  const view = savedLibraryViews.find(v => v.id === viewId);
  if (!view) return;
  activeQuickFilterId = view.id;
  filterState = { ...filterState, ...(view.filters || {}) };
  if (view.sort) sortState = { ...sortState, ...view.sort };
  renderQuickFilterPills();
  renderFilterCascadeL1();
  renderSortPopoverOptions();
  renderList();
}

function deleteSavedCustomView(viewId, event) {
  event.stopPropagation();
  savedLibraryViews = savedLibraryViews.filter(v => v.id !== viewId);
  persistSavedViews();
  if (activeQuickFilterId === viewId) {
    applyQuickFilter('all');
  } else {
    renderQuickFilterPills();
  }
  showToast('Custom view removed.');
}

function clearLibrarySearch() {
  const inp = document.getElementById('search-input');
  if (inp) inp.value = '';
  renderList();
}

function getAllUniqueGenresAndTags() {
  const set = new Set();
  allEntries.forEach(e => {
    (e.genres || []).forEach(g => set.add(g));
    (e.tags || []).forEach(t => set.add(t));
  });
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

function toggleFilterPopover(event) {
  event.stopPropagation();
  closeSortPopover();
  const shell = document.getElementById('filter-popover-shell');
  if (!shell) return;
  if (shell.classList.contains('open')) {
    closeFilterPopover();
  } else {
    renderFilterCascadeL1();
    shell.classList.add('open');
    refreshIcons();
  }
}

function closeFilterPopover() {
  const shell = document.getElementById('filter-popover-shell');
  const l2 = document.getElementById('filter-l2-panel');
  if (shell) shell.classList.remove('open');
  if (l2) l2.style.display = 'none';
  activeFilterSubmenu = null;
}

function renderFilterCascadeL1() {
  const list = document.getElementById('filter-l1-list');
  if (!list) return;

  const statusTag = filterState.status === 'all' ? 'All' : (STATUS_LABELS[filterState.status] || filterState.status);
  const catTag = filterState.category === 'all' ? 'All' : filterState.category;
  const genreTag = filterState.genre === 'all' ? 'All' : filterState.genre;
  const ratingTag = (filterState.ratingMin !== '' || filterState.ratingMax !== '')
    ? `${filterState.ratingMin || '1'}–${filterState.ratingMax || '10'}`
    : 'Any';
  const unitsTag = (filterState.unitsMin !== '' || filterState.unitsMax !== '')
    ? `${filterState.unitsMin || '0'}–${filterState.unitsMax || '∞'}`
    : 'Any';
  const graphLabels = { all: 'All', has_graph: 'With Graph', no_graph: 'No Graph', unrated: 'Unrated' };

  const rows = [
    { key: 'status', label: 'Status', val: statusTag, active: filterState.status !== 'all' },
    { key: 'category', label: 'Format / Type', val: catTag, active: filterState.category !== 'all' },
    { key: 'genre', label: 'Genre / Tag', val: genreTag, active: filterState.genre !== 'all' },
    { key: 'rating', label: 'Rating (1–10)', val: ratingTag, active: ratingTag !== 'Any' },
    { key: 'units', label: 'Units Progress', val: unitsTag, active: unitsTag !== 'Any' },
    { key: 'graph', label: 'Graph & Score', val: graphLabels[filterState.graph], active: filterState.graph !== 'all' }
  ];

  list.innerHTML = rows.map(r => `
    <button type="button"
            class="cascade-item ${activeFilterSubmenu === r.key ? 'focused' : ''} ${r.active ? 'has-selection' : ''}"
            onclick="openFilterSubmenu('${r.key}', event)">
      <span class="cascade-item-left">${escapeHtml(r.label)}</span>
      <span class="cascade-item-right">
        <span class="cascade-val-tag">${escapeHtml(r.val)}</span>
        <i data-lucide="chevron-right"></i>
      </span>
    </button>
  `).join('');

  updateFilterActiveIndicator();
  refreshIcons();
}

function openFilterSubmenu(key, event) {
  if (event) event.stopPropagation();
  activeFilterSubmenu = key;
  renderFilterCascadeL1();

  const l2Panel = document.getElementById('filter-l2-panel');
  const l2Title = document.getElementById('filter-l2-title');
  const l2Body = document.getElementById('filter-l2-body');
  if (!l2Panel || !l2Title || !l2Body) return;

  l2Panel.style.display = 'flex';

  if (key === 'status') {
    l2Title.textContent = 'Status';
    const opts = [
      { val: 'all', label: 'All Status' },
      { val: 'ongoing', label: 'In Progress' },
      { val: 'completed', label: 'Completed' },
      { val: 'planned', label: 'Planned' },
      { val: 'on_hold', label: 'On Hold' },
      { val: 'dropped', label: 'Dropped' }
    ];
    l2Body.innerHTML = opts.map(o => `
      <button type="button" class="cascade-item ${filterState.status === o.val ? 'active' : ''}"
              onclick="setFilterField('status', '${o.val}', event)">
        <span>${escapeHtml(o.label)}</span>
      </button>
    `).join('');
  } else if (key === 'category') {
    l2Title.textContent = 'Format / Type';
    l2Body.innerHTML = ['all', ...FORMAT_CATEGORIES].map(cat => `
      <button type="button" class="cascade-item ${filterState.category === cat ? 'active' : ''}"
              onclick="setFilterField('category', '${escapeHtml(cat)}', event)">
        <span>${cat === 'all' ? 'All Formats' : escapeHtml(cat)}</span>
      </button>
    `).join('');
  } else if (key === 'genre') {
    l2Title.textContent = 'Genre / Tag';
    const items = ['all', ...getAllUniqueGenresAndTags()];
    if (items.length === 1) {
      l2Body.innerHTML = `<div class="cascade-confirm-text" style="padding:10px;">No genres or tags added yet.</div>`;
    } else {
      l2Body.innerHTML = items.map(g => `
        <button type="button" class="cascade-item ${filterState.genre === g ? 'active' : ''}"
                onclick="setFilterField('genre', '${escapeHtml(g)}', event)">
          <span>${g === 'all' ? 'All Genres & Tags' : escapeHtml(g)}</span>
        </button>
      `).join('');
    }
  } else if (key === 'rating') {
    l2Title.textContent = 'Rating Range (1–10)';
    l2Body.innerHTML = `
      <div class="cascade-range-box">
        <div class="cascade-range-row">
          <div class="field">
            <label>Min (1–10)</label>
            <input type="number" id="f-rating-min" class="input" step="1" min="1" max="10" placeholder="1" value="${escapeHtml(filterState.ratingMin)}" oninput="updateRangeFilter()">
          </div>
          <div class="field">
            <label>Max (1–10)</label>
            <input type="number" id="f-rating-max" class="input" step="1" min="1" max="10" placeholder="10" value="${escapeHtml(filterState.ratingMax)}" oninput="updateRangeFilter()">
          </div>
        </div>
        <button type="button" class="btn btn-ghost btn-xs" onclick="clearRangeFilter('rating', event)">Clear Score Range</button>
      </div>
    `;
  } else if (key === 'units') {
    l2Title.textContent = 'Units Range';
    l2Body.innerHTML = `
      <div class="cascade-range-box">
        <div class="cascade-range-row">
          <div class="field">
            <label>Min Units</label>
            <input type="number" id="f-units-min" class="input" step="1" min="0" placeholder="0" value="${escapeHtml(filterState.unitsMin)}" oninput="updateRangeFilter()">
          </div>
          <div class="field">
            <label>Max Units</label>
            <input type="number" id="f-units-max" class="input" step="1" min="0" placeholder="Any" value="${escapeHtml(filterState.unitsMax)}" oninput="updateRangeFilter()">
          </div>
        </div>
        <button type="button" class="btn btn-ghost btn-xs" onclick="clearRangeFilter('units', event)">Clear Units Range</button>
      </div>
    `;
  } else if (key === 'graph') {
    l2Title.textContent = 'Graph & Score';
    const opts = [
      { val: 'all', label: 'All Entries' },
      { val: 'has_graph', label: 'With Unit Graph' },
      { val: 'no_graph', label: 'Without Unit Graph' },
      { val: 'unrated', label: 'Unrated Overall' }
    ];
    l2Body.innerHTML = opts.map(o => `
      <button type="button" class="cascade-item ${filterState.graph === o.val ? 'active' : ''}"
              onclick="setFilterField('graph', '${o.val}', event)">
        <span>${escapeHtml(o.label)}</span>
      </button>
    `).join('');
  }
}

function setFilterField(field, val, event) {
  if (event) event.stopPropagation();
  activeQuickFilterId = '';
  filterState[field] = val;
  renderQuickFilterPills();
  renderFilterCascadeL1();
  if (activeFilterSubmenu) openFilterSubmenu(activeFilterSubmenu);
  renderList();
}

function updateRangeFilter() {
  activeQuickFilterId = '';
  const rMin = document.getElementById('f-rating-min');
  const rMax = document.getElementById('f-rating-max');
  const uMin = document.getElementById('f-units-min');
  const uMax = document.getElementById('f-units-max');
  if (rMin) filterState.ratingMin = rMin.value;
  if (rMax) filterState.ratingMax = rMax.value;
  if (uMin) filterState.unitsMin = uMin.value;
  if (uMax) filterState.unitsMax = uMax.value;
  renderQuickFilterPills();
  renderFilterCascadeL1();
  renderList();
}

function clearRangeFilter(type, event) {
  if (event) event.stopPropagation();
  if (type === 'rating') {
    filterState.ratingMin = '';
    filterState.ratingMax = '';
  } else if (type === 'units') {
    filterState.unitsMin = '';
    filterState.unitsMax = '';
  }
  renderFilterCascadeL1();
  if (activeFilterSubmenu) openFilterSubmenu(activeFilterSubmenu);
  renderList();
}

function resetAllFilters(event) {
  if (event) event.stopPropagation();
  applyQuickFilter('all');
  if (activeFilterSubmenu) openFilterSubmenu(activeFilterSubmenu);
}

function countActiveFilters() {
  let count = 0;
  if (filterState.status !== 'all') count++;
  if (filterState.category !== 'all') count++;
  if (filterState.genre !== 'all') count++;
  if (filterState.ratingMin !== '' || filterState.ratingMax !== '') count++;
  if (filterState.unitsMin !== '' || filterState.unitsMax !== '') count++;
  if (filterState.graph !== 'all') count++;
  return count;
}

function updateFilterActiveIndicator() {
  const count = countActiveFilters();
  const badge = document.getElementById('filter-active-badge');
  const btn = document.getElementById('btn-open-filters');
  if (badge) {
    badge.textContent = count;
    badge.style.display = count > 0 ? 'inline-block' : 'none';
  }
  if (btn) btn.classList.toggle('has-active', count > 0);
  renderActiveFilterChips();
}

function renderActiveFilterChips() {
  const row = document.getElementById('active-filter-chips');
  if (!row) return;
  const chips = [];
  if (filterState.status !== 'all') chips.push({ label: `Status: ${STATUS_LABELS[filterState.status]}`, clear: () => setFilterField('status', 'all') });
  if (filterState.category !== 'all') chips.push({ label: `Format: ${filterState.category}`, clear: () => setFilterField('category', 'all') });
  if (filterState.genre !== 'all') chips.push({ label: `Tag: ${filterState.genre}`, clear: () => setFilterField('genre', 'all') });
  if (filterState.ratingMin !== '' || filterState.ratingMax !== '') {
    chips.push({
      label: `Rating: ${filterState.ratingMin || 1}–${filterState.ratingMax || 10}`,
      clear: () => { filterState.ratingMin = ''; filterState.ratingMax = ''; renderFilterCascadeL1(); renderList(); }
    });
  }
  if (filterState.unitsMin !== '' || filterState.unitsMax !== '') {
    chips.push({
      label: `Units: ${filterState.unitsMin || 0}–${filterState.unitsMax || '∞'}`,
      clear: () => { filterState.unitsMin = ''; filterState.unitsMax = ''; renderFilterCascadeL1(); renderList(); }
    });
  }
  if (filterState.graph !== 'all') chips.push({ label: `Graph: ${filterState.graph}`, clear: () => setFilterField('graph', 'all') });

  if (!chips.length) {
    row.style.display = 'none';
    row.innerHTML = '';
    return;
  }

  row.style.display = 'flex';
  row.innerHTML = chips.map((c, idx) => `
    <span class="active-filter-chip">
      <span>${escapeHtml(c.label)}</span>
      <button type="button" onclick="clearChipByIndex(${idx})" aria-label="Remove Filter">
        <i data-lucide="x"></i>
      </button>
    </span>
  `).join('') + `<button type="button" class="mini-text-btn" onclick="resetAllFilters()">Clear All</button>`;
  window._activeFilterChipsHandlers = chips.map(c => c.clear);
  refreshIcons();
}

function clearChipByIndex(idx) {
  const fn = window._activeFilterChipsHandlers?.[idx];
  if (typeof fn === 'function') fn();
}

function toggleSortPopover(event) {
  event.stopPropagation();
  closeFilterPopover();
  const shell = document.getElementById('sort-popover-shell');
  if (!shell) return;
  if (shell.classList.contains('open')) {
    closeSortPopover();
  } else {
    renderSortPopoverOptions();
    shell.classList.add('open');
    refreshIcons();
  }
}

function closeSortPopover() {
  document.getElementById('sort-popover-shell')?.classList.remove('open');
}

function getSortFieldLabels() {
  return { rating: 'Overall Rating', updated: 'Last Updated', units: 'Total Units', title: 'Title', rewatch: 'Rewatches' };
}

function renderSortPopoverOptions() {
  const list = document.getElementById('sort-options-list');
  const labels = getSortFieldLabels();
  if (list) {
    list.innerHTML = Object.entries(labels).map(([field, label]) => `
      <button type="button" class="cascade-item ${sortState.field === field ? 'active' : ''}"
              onclick="selectSortField('${field}', event)">
        <span>${escapeHtml(label)}</span>
      </button>
    `).join('');
  }

  const btnLabel = document.getElementById('sort-btn-label');
  if (btnLabel) btnLabel.textContent = labels[sortState.field] || 'Sort';

  const dirIcon = document.getElementById('sort-dir-icon');
  if (dirIcon) dirIcon.setAttribute('data-lucide', sortState.dir === 'asc' ? 'arrow-up-narrow-wide' : 'arrow-down-wide-narrow');

  const menuDirIcon = document.getElementById('sort-menu-dir-icon');
  const menuDirText = document.getElementById('sort-menu-dir-text');
  if (menuDirIcon) menuDirIcon.setAttribute('data-lucide', sortState.dir === 'asc' ? 'arrow-up' : 'arrow-down');
  if (menuDirText) {
    menuDirText.textContent = sortState.field === 'title'
      ? (sortState.dir === 'asc' ? 'A → Z' : 'Z → A')
      : (sortState.dir === 'asc' ? 'Lowest' : 'Highest');
  }
  refreshIcons();
}

function selectSortField(field, event) {
  if (event) event.stopPropagation();
  sortState.field = field;
  sortState.dir = field === 'title' ? 'asc' : 'desc';
  renderSortPopoverOptions();
  renderList();
}

function toggleSortDirection(event) {
  if (event) event.stopPropagation();
  sortState.dir = sortState.dir === 'asc' ? 'desc' : 'asc';
  renderSortPopoverOptions();
  renderList();
}

function setView(view) {
  currentView = view;
  document.getElementById('btn-view-grid')?.classList.toggle('active', view === 'grid');
  document.getElementById('btn-view-list')?.classList.toggle('active', view === 'list');
  renderList();
}

function getFilteredEntries() {
  const searchInput = document.getElementById('search-input');
  const search = (searchInput?.value || '').toLowerCase().trim();
  const clearSearchBtn = document.getElementById('btn-clear-search');
  if (clearSearchBtn) clearSearchBtn.style.display = search ? 'flex' : 'none';

  const rMin = filterState.ratingMin !== '' ? parseFloat(filterState.ratingMin) : null;
  const rMax = filterState.ratingMax !== '' ? parseFloat(filterState.ratingMax) : null;
  const uMin = filterState.unitsMin !== '' ? parseFloat(filterState.unitsMin) : null;
  const uMax = filterState.unitsMax !== '' ? parseFloat(filterState.unitsMax) : null;

  const filtered = allEntries.filter(item => {
    const statusSet = getEntryStatusSet(item);
    const matchesStatus = filterState.status === 'all' || statusSet.has(filterState.status);
    const matchesCat = filterState.category === 'all' || item.tracks.some(t => t.category === filterState.category);

    const itemTags = [...(item.genres || []), ...(item.tags || [])];
    const matchesGenre = filterState.genre === 'all' || itemTags.some(t => t.toLowerCase() === filterState.genre.toLowerCase());

    const haystack = [item.title, ...(item.alt_titles || []), ...(item.genres || []), ...(item.tags || [])].join(' ').toLowerCase();
    const matchesSearch = !search || haystack.includes(search);

    const ratingNum = sanitizeOverallRating(item.rating);
    const matchesRMin = rMin === null || (ratingNum !== null && ratingNum >= rMin);
    const matchesRMax = rMax === null || (ratingNum !== null && ratingNum <= rMax);

    const totalUnits = getEntryTotalUnits(item);
    const matchesUMin = uMin === null || totalUnits >= uMin;
    const matchesUMax = uMax === null || totalUnits <= uMax;

    const entryHasGraph = hasUnitRatings(item);
    let matchesGraph = true;
    if (filterState.graph === 'has_graph') matchesGraph = entryHasGraph;
    if (filterState.graph === 'no_graph') matchesGraph = !entryHasGraph;
    if (filterState.graph === 'unrated') matchesGraph = ratingNum === null;

    return matchesStatus && matchesCat && matchesGenre && matchesSearch && matchesRMin && matchesRMax && matchesUMin && matchesUMax && matchesGraph;
  });

  const dirMult = sortState.dir === 'asc' ? 1 : -1;
  filtered.sort((a, b) => {
    if (sortState.field === 'rating') {
      const ra = sanitizeOverallRating(a.rating);
      const rb = sanitizeOverallRating(b.rating);
      if (ra === null && rb === null) return 0;
      if (ra === null) return 1;
      if (rb === null) return -1;
      return (ra - rb) * dirMult;
    }
    if (sortState.field === 'units') return (getEntryTotalUnits(a) - getEntryTotalUnits(b)) * dirMult;
    if (sortState.field === 'rewatch') return ((a.rewatch || 0) - (b.rewatch || 0)) * dirMult;
    if (sortState.field === 'title') return a.title.localeCompare(b.title) * dirMult;
    const ta = new Date(a.updated_at || 0).getTime();
    const tb = new Date(b.updated_at || 0).getTime();
    return (ta - tb) * dirMult;
  });

  return filtered;
}

function renderList() {
  const container = document.getElementById('media-container');
  const summaryEl = document.getElementById('library-result-summary');
  if (!container) return;

  const filtered = getFilteredEntries();
  if (summaryEl) summaryEl.textContent = `Showing ${filtered.length} of ${allEntries.length} entries`;

  if (filtered.length === 0) {
    container.className = '';
    container.innerHTML = `
      <div class="empty-state">
        <p>No media entries match the active filters.</p>
        ${countActiveFilters() > 0 ? `<button type="button" class="btn btn-ghost btn-sm" onclick="resetAllFilters()">Reset Filters</button>` : ''}
      </div>
    `;
    return;
  }

  const fallbackCover = 'https://placehold.co/300x450/121215/3f3f46?text=No+Cover';

  if (currentView === 'grid') {
    container.className = 'media-grid';
    container.innerHTML = filtered.map(item => {
      const cover = item.cover_url || fallbackCover;
      const cats = [...new Set(item.tracks.map(t => t.category))];
      const catBadge = cats.length > 1 ? `${cats[0]} +${cats.length - 1}` : cats[0];
      const primaryStatus = getEntryPrimaryStatus(item);
      const isChecked = batchSelectedIds.has(item.id);
      const clickHandler = batchMode ? `toggleBatchSelectEntry('${item.id}')` : `openDetailModal('${item.id}')`;

      return `
        <article class="grid-card ${batchMode ? 'batch-mode-card' : ''} ${isChecked ? 'batch-selected' : ''}" onclick="${clickHandler}">
          <div class="grid-cover">
            <img src="${escapeHtml(cover)}" alt="${escapeHtml(item.title)}" loading="lazy" onerror="this.src='${fallbackCover}'">
            <span class="grid-badge">${escapeHtml(catBadge)}</span>
            <span class="grid-status-badge"><span class="status-dot ${primaryStatus}"></span>${escapeHtml(STATUS_LABELS[primaryStatus] || '')}</span>
            ${item.rating ? `<span class="grid-rating-tag">${item.rating}/10</span>` : ''}
            ${batchMode ? `<span class="batch-check-badge ${isChecked ? 'checked' : ''}"><i data-lucide="check"></i></span>` : ''}
          </div>
          <div class="grid-body">
            <div class="grid-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</div>
            <div class="grid-sub-row">
              <span>${getEntryTotalUnits(item)} units</span>
              ${item.rewatch > 0 ? `<span>↻ ${item.rewatch}</span>` : ''}
            </div>
          </div>
        </article>
      `;
    }).join('');
  } else {
    container.className = 'media-list';
    container.innerHTML = filtered.map(item => {
      const cover = item.cover_url || fallbackCover;
      const summary = item.tracks
        .map(t => {
          const tot = sanitizeTotalUnits(t.total_units);
          return `${t.category}: ${STATUS_LABELS[t.status] || t.status} (${t.progress}${tot ? '/' + tot : ' ' + (t.unit_label || 'u')})`;
        })
        .join(' · ');
      const isChecked = batchSelectedIds.has(item.id);
      const clickHandler = batchMode ? `toggleBatchSelectEntry('${item.id}')` : `openDetailModal('${item.id}')`;

      return `
        <article class="list-item ${batchMode ? 'batch-mode-row' : ''} ${isChecked ? 'batch-selected' : ''}" onclick="${clickHandler}">
          <div class="item-left">
            ${batchMode ? `<span class="list-batch-check ${isChecked ? 'checked' : ''}"><i data-lucide="check"></i></span>` : ''}
            <img class="item-thumb" src="${escapeHtml(cover)}" alt="${escapeHtml(item.title)}" loading="lazy" onerror="this.src='${fallbackCover}'">
            <div class="item-info">
              <div class="item-title">${escapeHtml(item.title)}</div>
              <div class="item-meta">${escapeHtml(summary)}${item.rewatch > 0 ? ` · Rewatch ×${item.rewatch}` : ''}</div>
            </div>
          </div>
          ${item.rating ? `<span class="unit-pill">${item.rating}/10</span>` : `<span class="unit-pill">Unrated</span>`}
        </article>
      `;
    }).join('');
  }
  refreshIcons();
}

/* ============================================================================
   15. BATCH EDIT SYSTEM
   ============================================================================ */
function toggleBatchMode(forceState = null, btnEl = null) {
  if (!currentUser) return;
  batchMode = forceState !== null ? forceState : !batchMode;
  batchSelectedIds.clear();
  batchDeleteConfirmed = false;
  closeBatchPopover();

  const toggleBtn = btnEl || document.getElementById('btn-batch-toggle');
  if (toggleBtn) toggleBtn.classList.toggle('batch-active', batchMode);

  const bar = document.getElementById('batch-floating-bar');
  if (bar) bar.style.display = batchMode ? 'flex' : 'none';
  document.body.classList.toggle('batch-bar-visible', batchMode);

  if (batchMode) resetBatchPopoverFields();
  updateBatchBarUi();
  renderList();
}

function toggleBatchSelectEntry(id) {
  if (!batchMode) return;
  if (batchSelectedIds.has(id)) batchSelectedIds.delete(id);
  else batchSelectedIds.add(id);
  updateBatchBarUi();
  renderList();
}

function selectAllFilteredBatch() {
  if (!batchMode) return;
  getFilteredEntries().forEach(item => batchSelectedIds.add(item.id));
  updateBatchBarUi();
  renderList();
}

function clearBatchSelection() {
  batchSelectedIds.clear();
  updateBatchBarUi();
  renderList();
}

function updateBatchBarUi() {
  const count = batchSelectedIds.size;
  const countEl = document.getElementById('batch-selected-count');
  const openBtn = document.getElementById('btn-open-batch-modal');
  const popTitle = document.getElementById('batch-pop-title');

  if (countEl) countEl.textContent = `${count} selected`;
  if (openBtn) openBtn.disabled = count === 0;
  if (popTitle) popTitle.textContent = `Edit ${count} Selected`;
  if (count === 0) closeBatchPopover();
  refreshIcons();
}

function toggleBatchPopover(event) {
  if (event) event.stopPropagation();
  if (batchSelectedIds.size === 0) return;
  const pop = document.getElementById('batch-nonmodal-popover');
  if (!pop) return;
  if (pop.style.display === 'block') {
    closeBatchPopover();
  } else {
    backToBatchForm();
    pop.style.display = 'block';
    onBatchFieldChange();
    refreshIcons();
  }
}

function closeBatchPopover() {
  const pop = document.getElementById('batch-nonmodal-popover');
  if (pop) pop.style.display = 'none';
}

function resetBatchPopoverFields() {
  batchDeleteConfirmed = false;
  pickCSelect('batchStatus', 'keep', null, 'No Change');
  pickCSelect('batchRating', 'keep', null, 'No Change');
  pickCSelect('batchRewatch', 'keep', null, 'No Change');
  pickCSelect('batchGraph', 'keep', null, 'No Change');

  const rInput = document.getElementById('batch-rating-value');
  const rwInput = document.getElementById('batch-rewatch-value');
  if (rInput) rInput.value = '';
  if (rwInput) rwInput.value = '';

  const rWrap = document.getElementById('batch-rating-val-wrap');
  const rwWrap = document.getElementById('batch-rewatch-val-wrap');
  if (rWrap) rWrap.style.display = 'none';
  if (rwWrap) rwWrap.style.display = 'none';

  syncBatchDeleteToggleUi();
  onBatchFieldChange();
}

function syncBatchDeleteToggleUi() {
  const btn = document.getElementById('btn-batch-delete-toggle');
  const pill = document.getElementById('batch-delete-pill');
  if (btn) btn.classList.toggle('active', batchDeleteConfirmed);
  if (pill) pill.textContent = batchDeleteConfirmed ? 'Enabled' : 'Off';
}

function toggleBatchDeleteMode() {
  batchDeleteConfirmed = !batchDeleteConfirmed;
  syncBatchDeleteToggleUi();
  onBatchFieldChange();
}

function onBatchRatingActionChange(val) {
  const wrap = document.getElementById('batch-rating-val-wrap');
  if (wrap) wrap.style.display = val === 'set' ? 'flex' : 'none';
  onBatchFieldChange();
}

function onBatchRewatchActionChange(val) {
  const wrap = document.getElementById('batch-rewatch-val-wrap');
  if (wrap) wrap.style.display = val === 'set' ? 'flex' : 'none';
  onBatchFieldChange();
}

function getBatchPlan() {
  const statusAct = document.getElementById('batch-status-action')?.value || 'keep';
  const ratingAct = document.getElementById('batch-rating-action')?.value || 'keep';
  const ratingVal = sanitizeOverallRating(document.getElementById('batch-rating-value')?.value);
  const rewatchAct = document.getElementById('batch-rewatch-action')?.value || 'keep';
  const rewatchVal = parseInt(document.getElementById('batch-rewatch-value')?.value, 10);
  const graphAct = document.getElementById('batch-graph-action')?.value || 'keep';

  const actions = [];
  if (batchDeleteConfirmed) {
    actions.push('Permanently delete selected entries');
  } else {
    if (statusAct !== 'keep') actions.push(`Set status to ${STATUS_LABELS[statusAct] || statusAct}`);
    if (ratingAct === 'set' && ratingVal !== null) actions.push(`Set overall rating to ${ratingVal}/10 (${OVERALL_RATING_DEFINITIONS[ratingVal].label})`);
    else if (ratingAct === 'auto_graph') actions.push('Round overall rating (1–10) from unit graph');
    else if (ratingAct === 'reset') actions.push('Clear overall rating');

    if (rewatchAct === 'inc') actions.push('Increment rewatch/reread count (+1)');
    else if (rewatchAct === 'set' && !isNaN(rewatchVal) && rewatchVal >= 0) actions.push(`Set rewatch/reread count to ${rewatchVal}`);
    else if (rewatchAct === 'reset') actions.push('Reset rewatch/reread count to 0');

    if (graphAct === 'clear_scores') actions.push('Clear all individual unit ratings');
    else if (graphAct === 'reset_all') actions.push('Delete entire unit graph structure');
  }

  return { statusAct, ratingAct, ratingVal, rewatchAct, rewatchVal, graphAct, deleteAll: batchDeleteConfirmed, actions };
}

function onBatchFieldChange() {
  const plan = getBatchPlan();
  const reviewBtn = document.getElementById('btn-batch-review');
  if (reviewBtn) reviewBtn.disabled = plan.actions.length === 0;
}

function goToBatchConfirm() {
  const plan = getBatchPlan();
  if (plan.actions.length === 0) return;

  const selectedEntries = allEntries.filter(e => batchSelectedIds.has(e.id));
  document.getElementById('batch-confirm-subtitle').textContent = `Apply to ${selectedEntries.length} entries:`;
  document.getElementById('batch-confirm-summary-list').innerHTML = plan.actions.map(line => `<li>${escapeHtml(line)}</li>`).join('');
  document.getElementById('batch-confirm-titles').textContent = selectedEntries.map(e => e.title).join(', ');

  const execBtn = document.getElementById('btn-batch-execute');
  execBtn.textContent = plan.deleteAll ? `Delete (${selectedEntries.length})` : `Apply (${selectedEntries.length})`;
  execBtn.className = plan.deleteAll ? 'btn btn-danger btn-xs' : 'btn btn-primary btn-xs';

  document.getElementById('batch-step-form').style.display = 'none';
  document.getElementById('batch-step-confirm').style.display = 'flex';
}

function backToBatchForm() {
  document.getElementById('batch-step-confirm').style.display = 'none';
  document.getElementById('batch-step-form').style.display = 'flex';
}

async function executeBatchEdit() {
  if (!currentUser) return;
  const plan = getBatchPlan();
  const targetIds = Array.from(batchSelectedIds);
  if (targetIds.length === 0 || plan.actions.length === 0) return;

  const execBtn = document.getElementById('btn-batch-execute');
  execBtn.disabled = true;
  execBtn.textContent = 'Processing...';

  try {
    if (plan.deleteAll) {
      const { error } = await db.from('media_logs').delete().in('id', targetIds);
      if (error) throw error;
      showToast(`Deleted ${targetIds.length} entries.`);
    } else {
      const selectedEntries = allEntries.filter(e => batchSelectedIds.has(e.id));
      for (const entry of selectedEntries) {
        let updatedTracks = JSON.parse(JSON.stringify(entry.tracks || []));
        let updatedGroups = JSON.parse(JSON.stringify(entry.rating_groups || []));
        let updatedRating = entry.rating;
        let updatedRewatch = entry.rewatch || 0;

        if (plan.statusAct !== 'keep') {
          updatedTracks = updatedTracks.map(t => {
            const nextTrack = { ...t, status: plan.statusAct };
            const tot = sanitizeTotalUnits(nextTrack.total_units);
            if (plan.statusAct === 'completed' && tot) nextTrack.progress = tot;
            return nextTrack;
          });
        }

        if (plan.graphAct === 'clear_scores') {
          updatedGroups = updatedGroups.map(g => ({ ...g, units: [] }));
        } else if (plan.graphAct === 'reset_all') {
          updatedGroups = [];
        }

        if (plan.ratingAct === 'set' && plan.ratingVal !== null) {
          updatedRating = plan.ratingVal;
        } else if (plan.ratingAct === 'auto_graph') {
          const allScores = [];
          updatedGroups.forEach(g => (g.units || []).forEach(u => {
            if (Number(u.score) > 0) allScores.push(Number(u.score));
          }));
          if (allScores.length > 0) {
            const mean = allScores.reduce((a, b) => a + b, 0) / allScores.length;
            updatedRating = sanitizeOverallRating(Math.round(mean));
          }
        } else if (plan.ratingAct === 'reset') {
          updatedRating = null;
        }

        if (plan.rewatchAct === 'inc') updatedRewatch += 1;
        else if (plan.rewatchAct === 'set' && !isNaN(plan.rewatchVal)) updatedRewatch = Math.max(0, plan.rewatchVal);
        else if (plan.rewatchAct === 'reset') updatedRewatch = 0;

        const primaryTrack = updatedTracks[0] || { category: entry.category || 'Anime', status: 'ongoing', progress: 0, total_units: null, unit_label: 'Episode' };
        const totalUnitsSum = updatedTracks.reduce((sum, t) => sum + (Number(t.progress) || 0), 0);

        const payload = {
          category: primaryTrack.category,
          status: getEntryPrimaryStatus({ tracks: updatedTracks }),
          progress: totalUnitsSum,
          total_units: sanitizeTotalUnits(primaryTrack.total_units),
          unit_label: primaryTrack.unit_label,
          rating: updatedRating,
          metadata_json: {
            ...(entry.metadata_json || {}),
            tracks: updatedTracks,
            rating_groups: updatedGroups,
            rewatch: updatedRewatch
          },
          updated_at: new Date().toISOString()
        };

        const { error } = await db.from('media_logs').update(payload).eq('id', entry.id);
        if (error) throw error;
      }
      showToast(`Updated ${selectedEntries.length} entries.`);
    }

    closeBatchPopover();
    toggleBatchMode(false);
    await loadMedia();
  } catch (err) {
    showToast(`Batch edit failed: ${err.message}`);
  } finally {
    execBtn.disabled = false;
  }
}

/* ============================================================================
   16. UNIFIED RATING GRAPH RENDERER & INTERACTIVE EXPLORER
   ============================================================================ */
function getScoreColorStyle(score) {
  const num = Number(score);
  if (!num || isNaN(num) || num <= 0) return { bg: '#16161a', text: '#52525b' };
  const sorted = [...userPreferences.graphColors].sort((a, b) => Number(b.min) - Number(a.min));
  for (const tier of sorted) {
    if (num >= Number(tier.min)) return { bg: tier.bg, text: tier.text };
  }
  return { bg: '#16161a', text: '#a1a1aa' };
}

function buildGraphLegendHtml() {
  return `
    <div class="sg-legend-bar">
      ${userPreferences.graphColors.map(t => `
        <span class="sg-legend-item">
          <span class="sg-legend-swatch" style="background:${escapeHtml(t.bg)};"></span>
          <span>${escapeHtml(t.label)}</span>
        </span>
      `).join('')}
      <span class="sg-legend-item">
        <span class="sg-legend-swatch" style="background:#16161a;"></span>
        <span>Unrated</span>
      </span>
    </div>
  `;
}

function buildInteractiveLineGraphSvg(units) {
  const rated = units.filter(u => u.score !== null && u.score > 0);
  if (rated.length < 2) return '';

  const stepW = detailGraphState.zoom === 'compact' ? 22 : (detailGraphState.zoom === 'large' ? 46 : 32);
  const w = Math.max(460, units.length * stepW);
  const h = 155;
  const padX = 20;
  const padY = 18;
  const plotW = w - padX * 2;
  const plotH = h - padY * 2;

  const coords = [];
  units.forEach((u, idx) => {
    if (u.score !== null && u.score > 0) {
      const x = padX + (units.length === 1 ? plotW / 2 : (idx / (units.length - 1)) * plotW);
      const y = padY + ((10 - u.score) / 9) * plotH;
      coords.push({ x, y, unit: u });
    }
  });

  const pointsAttr = coords.map(c => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const gridLines = [10, 8, 6, 4].map(val => {
    const gy = padY + ((10 - val) / 9) * plotH;
    return `
      <line x1="${padX}" y1="${gy.toFixed(1)}" x2="${(w - padX).toFixed(1)}" y2="${gy.toFixed(1)}" stroke="#222228" stroke-dasharray="3 3" />
      <text x="4" y="${(gy + 3).toFixed(1)}" fill="#71717a" font-size="9" font-family="JetBrains Mono, monospace">${val}</text>
    `;
  }).join('');

  const circles = coords.map(c => {
    const st = getScoreColorStyle(c.unit.score);
    const isSel = detailGraphState.selectedUnitLabel === c.unit.fullLabel;
    return `
      <g style="cursor:pointer;" onclick="selectGraphUnitTile('${escapeHtml(c.unit.fullLabel)}', '${escapeHtml(c.unit.groupName)}', ${c.unit.score})">
        <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${isSel ? 6 : 4}" fill="${escapeHtml(st.bg)}" stroke="#070708" stroke-width="1.5" />
      </g>
    `;
  }).join('');

  return `
    <div class="graph-line-container">
      <div class="graph-svg-scroll" style="width:${w}px;">
        <svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="display:block;">
          ${gridLines}
          <polyline fill="none" stroke="#ffffff" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${pointsAttr}" />
          ${circles}
        </svg>
      </div>
    </div>
  `;
}

function buildEntryRatingGraphHtml(entry) {
  const groups = entry.rating_groups || [];
  if (groups.length === 0) {
    return `<div class="stats-empty-box">No season, volume, or episode unit ratings configured yet.</div>`;
  }

  const filteredGroups = detailGraphState.groupFilter === 'all'
    ? groups
    : groups.filter(g => g.id === detailGraphState.groupFilter);

  const flatUnits = [];
  filteredGroups.forEach(g => {
    const unitType = g.unit_type || 'Episode';
    const prefix = getUnitPrefixShort(unitType);
    const total = Math.max(1, Number(g.total_units) || 1);
    const unitMap = new Map();
    (g.units || []).forEach(u => unitMap.set(Number(u.num), Number(u.score)));

    for (let i = 1; i <= total; i++) {
      const score = unitMap.has(i) && unitMap.get(i) > 0 ? unitMap.get(i) : null;
      flatUnits.push({
        num: i,
        shortLabel: `${prefix}${i}`,
        fullLabel: `${g.name} · ${unitType} ${i}`,
        groupName: g.name,
        score
      });
    }
  });

  const ratedScores = flatUnits.filter(u => u.score !== null).map(u => u.score);
  const overallUnitAvg = ratedScores.length
    ? (ratedScores.reduce((a, b) => a + b, 0) / ratedScores.length).toFixed(2)
    : '—';

  const tileDims = detailGraphState.zoom === 'compact'
    ? '--tile-min:40px; --tile-h:34px;'
    : (detailGraphState.zoom === 'large' ? '--tile-min:68px; --tile-h:54px;' : '--tile-min:54px; --tile-h:44px;');

  const controlsBar = `
    <div class="graph-toolbar-row">
      <div class="graph-toolbar-left">
        <div class="graph-mode-pills">
          <button type="button" class="graph-mode-btn ${detailGraphState.mode === 'grouped' ? 'active' : ''}" onclick="setDetailGraphMode('grouped')">By Group</button>
          <button type="button" class="graph-mode-btn ${detailGraphState.mode === 'wrapped' ? 'active' : ''}" onclick="setDetailGraphMode('wrapped')">All Units</button>
        </div>

        ${groups.length > 1 ? `
          <div class="c-select" style="width:140px;" data-cselect="detailGraphGroup">
            <input type="hidden" value="${escapeHtml(detailGraphState.groupFilter)}">
            <button type="button" class="c-trigger" style="height:30px; font-size:11.5px;" onclick="toggleCSelect('detailGraphGroup', event)">
              <span>${detailGraphState.groupFilter === 'all' ? 'All Groups' : escapeHtml(filteredGroups[0]?.name || 'Group')}</span>
              <i data-lucide="chevron-down"></i>
            </button>
            <div class="c-menu" onclick="event.stopPropagation()">
              <div class="c-opt ${detailGraphState.groupFilter === 'all' ? 'active' : ''}" data-val="all" onclick="pickCSelect('detailGraphGroup','all',setDetailGraphGroupFilter,'All Groups')">All Groups</div>
              ${groups.map(g => `
                <div class="c-opt ${detailGraphState.groupFilter === g.id ? 'active' : ''}" data-val="${escapeHtml(g.id)}" onclick="pickCSelect('detailGraphGroup','${escapeHtml(g.id)}',setDetailGraphGroupFilter,'${escapeHtml(g.name)}')">${escapeHtml(g.name)}</div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>

      <div class="graph-toolbar-right">
        <div class="graph-mode-pills">
          <button type="button" class="graph-mode-btn ${detailGraphState.zoom === 'compact' ? 'active' : ''}" onclick="setDetailGraphZoom('compact')" title="Compact Tiles">S</button>
          <button type="button" class="graph-mode-btn ${detailGraphState.zoom === 'normal' ? 'active' : ''}" onclick="setDetailGraphZoom('normal')" title="Standard Tiles">M</button>
          <button type="button" class="graph-mode-btn ${detailGraphState.zoom === 'large' ? 'active' : ''}" onclick="setDetailGraphZoom('large')" title="Expanded Tiles">L</button>
        </div>
        <span class="unit-pill">Unit Avg ${overallUnitAvg} (${ratedScores.length}/${flatUnits.length})</span>
      </div>
    </div>
  `;

  const selectedBanner = detailGraphState.selectedUnitLabel ? `
    <div class="graph-selected-unit-banner">
      <span><strong>${escapeHtml(detailGraphState.selectedUnitLabel)}</strong></span>
      <div class="row-gap-sm">
        <span class="unit-pill">${escapeHtml(detailGraphState.selectedUnitScoreText)}</span>
        <button type="button" class="icon-close-btn" style="width:22px;height:22px;" onclick="clearSelectedGraphUnit()">
          <i data-lucide="x"></i>
        </button>
      </div>
    </div>
  ` : '';

  const lineSvgHtml = buildInteractiveLineGraphSvg(flatUnits);

  if (detailGraphState.mode === 'wrapped') {
    const tilesHtml = flatUnits.map((u, idx) => {
      const style = getScoreColorStyle(u.score);
      const displayVal = u.score !== null ? u.score.toFixed(1) : '—';
      const isSel = detailGraphState.selectedUnitLabel === u.fullLabel;
      return `
        <div class="sg-score-tile ${isSel ? 'highlighted' : ''}"
             style="background:${escapeHtml(style.bg)}; color:${escapeHtml(style.text)};"
             title="${escapeHtml(u.fullLabel)} — ${displayVal}"
             onclick="selectGraphUnitTile('${escapeHtml(u.fullLabel)}', '${escapeHtml(u.groupName)}', ${u.score === null ? 'null' : u.score})">
          <span class="sg-tile-corner">#${idx + 1}</span>
          <span class="sg-tile-val">${displayVal}</span>
        </div>
      `;
    }).join('');

    return `
      ${controlsBar}
      ${buildGraphLegendHtml()}
      ${selectedBanner}
      ${lineSvgHtml}
      <div class="sg-group-card">
        <div class="sg-group-head">
          <span class="sg-group-title">All Rated &amp; Tracked Units (${flatUnits.length})</span>
          <span class="sg-group-avg">Mean ${overallUnitAvg}</span>
        </div>
        <div class="sg-unified-grid" style="${tileDims}">${tilesHtml}</div>
      </div>
    `;
  }

  const groupCardsHtml = filteredGroups.map(g => {
    const unitType = g.unit_type || 'Episode';
    const prefix = getUnitPrefixShort(unitType);
    const total = Math.max(1, Number(g.total_units) || 1);
    const unitMap = new Map();
    (g.units || []).forEach(u => unitMap.set(Number(u.num), Number(u.score)));

    const groupScores = [];
    const tiles = [];
    for (let i = 1; i <= total; i++) {
      const score = unitMap.has(i) && unitMap.get(i) > 0 ? unitMap.get(i) : null;
      if (score !== null) groupScores.push(score);
      const style = getScoreColorStyle(score);
      const displayVal = score !== null ? score.toFixed(1) : '—';
      const fullLabel = `${g.name} · ${unitType} ${i}`;
      const isSel = detailGraphState.selectedUnitLabel === fullLabel;

      tiles.push(`
        <div class="sg-score-tile ${isSel ? 'highlighted' : ''}"
             style="background:${escapeHtml(style.bg)}; color:${escapeHtml(style.text)};"
             title="${escapeHtml(fullLabel)} — ${displayVal}"
             onclick="selectGraphUnitTile('${escapeHtml(fullLabel)}', '${escapeHtml(g.name)}', ${score === null ? 'null' : score})">
          <span class="sg-tile-corner">${prefix}${i}</span>
          <span class="sg-tile-val">${displayVal}</span>
        </div>
      `);
    }

    const gAvg = groupScores.length
      ? (groupScores.reduce((a, b) => a + b, 0) / groupScores.length).toFixed(2)
      : '—';

    return `
      <div class="sg-group-card">
        <div class="sg-group-head">
          <span class="sg-group-title">${escapeHtml(g.name)} (${escapeHtml(unitType)})</span>
          <span class="sg-group-avg">Mean ${gAvg} · ${groupScores.length}/${total}</span>
        </div>
        <div class="sg-unified-grid" style="${tileDims}">${tiles.join('')}</div>
      </div>
    `;
  }).join('');

  return `
    ${controlsBar}
    ${buildGraphLegendHtml()}
    ${selectedBanner}
    ${lineSvgHtml}
    <div class="tracks-stack">${groupCardsHtml}</div>
  `;
}

function setDetailGraphMode(mode) {
  detailGraphState.mode = mode;
  rerenderDetailModalIfOpen();
}

function setDetailGraphGroupFilter(val) {
  detailGraphState.groupFilter = val;
  rerenderDetailModalIfOpen();
}

function setDetailGraphZoom(zoom) {
  detailGraphState.zoom = zoom;
  rerenderDetailModalIfOpen();
}

function selectGraphUnitTile(fullLabel, groupName, score) {
  detailGraphState.selectedUnitLabel = fullLabel;
  detailGraphState.selectedUnitScoreText = score !== null ? `Unit Score: ${Number(score).toFixed(1)} / 10` : 'Unrated Unit';
  rerenderDetailModalIfOpen();
}

function clearSelectedGraphUnit() {
  detailGraphState.selectedUnitLabel = '';
  detailGraphState.selectedUnitScoreText = '';
  rerenderDetailModalIfOpen();
}

function toggleDetailGraphFullscreen(forceState = null) {
  const card = document.getElementById('detail-modal-card');
  const btn = document.getElementById('btn-detail-fullscreen');
  if (!card) return;
  detailGraphState.isFullscreen = forceState !== null ? forceState : !detailGraphState.isFullscreen;
  card.classList.toggle('graph-fullscreen', detailGraphState.isFullscreen);
  if (btn) btn.innerHTML = `<i data-lucide="${detailGraphState.isFullscreen ? 'minimize-2' : 'maximize-2'}"></i>`;
  refreshIcons();
}

function rerenderDetailModalIfOpen() {
  if (!currentDetailEntryId) return;
  const activeTabBtn = document.querySelector('#detail-body .sub-tab-btn.active');
  const currentTab = activeTabBtn ? activeTabBtn.dataset.detailtab : 'graph';
  openDetailModal(currentDetailEntryId, currentTab, true);
}

/* ============================================================================
   17. ENTRY DETAILS MODAL
   ============================================================================ */
function openDetailModal(id, initialTab = 'overview', preserveGraphState = false) {
  const item = allEntries.find(e => e.id === id);
  if (!item) return;

  currentDetailEntryId = id;
  if (!preserveGraphState) {
    detailGraphState = {
      mode: 'grouped',
      groupFilter: 'all',
      zoom: 'normal',
      selectedUnitLabel: '',
      selectedUnitScoreText: '',
      isFullscreen: false
    };
    document.getElementById('detail-modal-card')?.classList.remove('graph-fullscreen');
  }

  const fallbackCover = 'https://placehold.co/300x450/121215/3f3f46?text=No+Cover';
  const cover = item.cover_url || fallbackCover;
  const body = document.getElementById('detail-body');
  const footer = document.getElementById('detail-footer');
  const headBadge = document.getElementById('detail-head-badge');

  const ratingMeta = getRatingMeta(item.rating);
  if (headBadge) {
    if (ratingMeta) {
      headBadge.textContent = `${ratingMeta.score}/10 · ${ratingMeta.label}`;
      headBadge.style.display = 'inline-block';
    } else {
      headBadge.style.display = 'none';
    }
  }

  const tracksHtml = item.tracks.map(t => {
    const statusText = STATUS_LABELS[t.status] || t.status;
    const prog = Number(t.progress) || 0;
    const tot = sanitizeTotalUnits(t.total_units);
    const hasMax = Boolean(tot && tot > 0);
    const pct = hasMax ? Math.min(100, Math.round((prog / tot) * 100)) : 100;

    const dateParts = [];
    if (t.start_date) dateParts.push(`Started: ${formatDateShort(t.start_date)}`);
    if (t.finish_date) dateParts.push(`Finished: ${formatDateShort(t.finish_date)}`);

    return `
      <div class="detail-track-card">
        <div class="detail-track-top">
          <div>
            <span class="detail-track-cat">${escapeHtml(t.category)}</span>
            <span class="detail-track-status">· ${escapeHtml(statusText)}</span>
          </div>
          <span class="detail-track-count">${escapeHtml(formatTrackProgressText(t))}</span>
        </div>
        ${dateParts.length ? `<div class="detail-track-dates">${dateParts.map(d => `<span>${escapeHtml(d)}</span>`).join('')}</div>` : ''}
        <div class="progress-track-bar">
          <div class="progress-track-fill ${!hasMax ? 'unknown-total' : ''}" style="width:${pct}%;"></div>
        </div>
      </div>
    `;
  }).join('');

  const graphHtml = buildEntryRatingGraphHtml(item);
  const altTitlesText = (item.alt_titles || []).join(' · ');
  const hasGenresOrTags = (item.genres?.length > 0) || (item.tags?.length > 0);

  body.innerHTML = `
    <div class="detail-hero">
      <img class="detail-cover" src="${escapeHtml(cover)}" alt="${escapeHtml(item.title)}" onerror="this.src='${fallbackCover}'">
      <div class="detail-info">
        <div class="detail-title">${escapeHtml(item.title)}</div>
        ${altTitlesText ? `<div class="detail-alt-titles">${escapeHtml(altTitlesText)}</div>` : ''}

        <div class="detail-meta-pills">
          <span class="detail-meta-chip">${ratingMeta ? `${ratingMeta.score}/10 · ${escapeHtml(ratingMeta.label)}` : 'Unrated'}</span>
          <span class="detail-meta-chip">${getEntryTotalUnits(item)} Total Units</span>
          ${item.rewatch > 0 ? `<span class="detail-meta-chip">↻ Rewatched ×${item.rewatch}</span>` : ''}
        </div>

        ${hasGenresOrTags ? `
          <div class="detail-tags-wrap">
            ${(item.genres || []).map(g => `<span class="detail-genre-chip">${escapeHtml(g)}</span>`).join('')}
            ${(item.tags || []).map(t => `<span class="detail-tag-chip">#${escapeHtml(t)}</span>`).join('')}
          </div>
        ` : ''}
      </div>
    </div>

    ${ratingMeta ? `
      <div class="rating-def-banner">
        <strong>${ratingMeta.score}/10 — ${escapeHtml(ratingMeta.label)}:</strong> ${escapeHtml(ratingMeta.description)}
      </div>
    ` : ''}

    <div class="sub-tabs-bar">
      <button type="button" class="sub-tab-btn ${initialTab === 'overview' ? 'active' : ''}" data-detailtab="overview" onclick="switchDetailSubTab('overview')">
        <i data-lucide="layers"></i>
        <span>Progress &amp; Review</span>
      </button>
      <button type="button" class="sub-tab-btn ${initialTab === 'graph' ? 'active' : ''}" data-detailtab="graph" onclick="switchDetailSubTab('graph')">
        <i data-lucide="grid"></i>
        <span>Unit Rating Graph</span>
      </button>
    </div>

    <div id="detail-panel-overview" class="detail-tracks-list" style="display:${initialTab === 'overview' ? 'flex' : 'none'};">
      ${tracksHtml}
      ${item.review ? `
        <div class="detail-review-box">
          <span class="detail-review-label">Personal Review</span>
          <div class="detail-review-text">${escapeHtml(item.review)}</div>
        </div>
      ` : ''}
      ${item.personal_notes ? `
        <div class="detail-review-box">
          <span class="detail-review-label">Personal Tracking Notes</span>
          <div class="detail-review-text">${escapeHtml(item.personal_notes)}</div>
        </div>
      ` : ''}
    </div>

    <div id="detail-panel-graph" class="tracks-stack" style="display:${initialTab === 'graph' ? 'flex' : 'none'};">
      ${graphHtml}
    </div>
  `;

  if (currentUser) {
    footer.style.display = 'flex';
    footer.innerHTML = `
      <button type="button" class="btn btn-primary" onclick="openEditFromDetail('${item.id}')">
        <i data-lucide="pencil"></i>
        <span>Edit Entry</span>
      </button>
    `;
  } else {
    footer.style.display = 'none';
    footer.innerHTML = '';
  }

  document.getElementById('detail-modal').classList.add('active');
  syncModalScrollLock();
  refreshIcons();
}

function switchDetailSubTab(tabName) {
  document.querySelectorAll('#detail-body .sub-tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.detailtab === tabName);
  });
  document.getElementById('detail-panel-overview').style.display = tabName === 'overview' ? 'flex' : 'none';
  document.getElementById('detail-panel-graph').style.display = tabName === 'graph' ? 'flex' : 'none';
}

function closeDetailModal() {
  currentDetailEntryId = null;
  detailGraphState.isFullscreen = false;
  document.getElementById('detail-modal-card')?.classList.remove('graph-fullscreen');
  document.getElementById('detail-modal').classList.remove('active');
  syncModalScrollLock();
}

function openEditFromDetail(id) {
  closeDetailModal();
  openModal(id);
}

/* ============================================================================
   18. ADD / EDIT ENTRY MODAL
   ============================================================================ */
function switchEditSubTab(tabName) {
  document.querySelectorAll('#entry-modal .sub-tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.edittab === tabName);
  });
  document.getElementById('edit-panel-tracks').style.display = tabName === 'tracks' ? 'flex' : 'none';
  document.getElementById('edit-panel-ratings').style.display = tabName === 'ratings' ? 'flex' : 'none';
  document.getElementById('edit-panel-meta').style.display = tabName === 'meta' ? 'flex' : 'none';
}

function toggleEntryContextMenu(event) {
  event.stopPropagation();
  const shell = document.getElementById('entry-context-shell');
  if (!shell) return;
  if (shell.classList.contains('open')) {
    closeEntryContextMenu();
  } else {
    closeDeleteConfirmLevel();
    shell.classList.add('open');
    refreshIcons();
  }
}

function closeEntryContextMenu() {
  document.getElementById('entry-context-shell')?.classList.remove('open');
  const l2 = document.getElementById('entry-delete-l2');
  const step1 = document.getElementById('btn-ctx-delete-step1');
  if (l2) l2.style.display = 'none';
  if (step1) step1.classList.remove('focused');
}

function openDeleteConfirmLevel(event) {
  if (event) event.stopPropagation();
  const l2 = document.getElementById('entry-delete-l2');
  const step1 = document.getElementById('btn-ctx-delete-step1');
  if (l2) l2.style.display = 'flex';
  if (step1) step1.classList.add('focused');
  refreshIcons();
}

function closeDeleteConfirmLevel(event) {
  if (event) event.stopPropagation();
  const l2 = document.getElementById('entry-delete-l2');
  const step1 = document.getElementById('btn-ctx-delete-step1');
  if (l2) l2.style.display = 'none';
  if (step1) step1.classList.remove('focused');
}

function clearCoverPreview() {
  document.getElementById('f-cover').value = '';
  document.getElementById('f-cover-preview').src = 'https://placehold.co/180x250/121215/52525b?text=Cover';
}

function openModal(id = null) {
  if (!currentUser) return showToast('Sign in required.');

  document.getElementById('entry-form').reset();
  document.getElementById('edit-id').value = id || '';
  document.getElementById('api-results').style.display = 'none';
  document.getElementById('tracks-container').innerHTML = '';
  document.getElementById('rating-groups-container').innerHTML = '';
  closeEntryContextMenu();
  switchEditSubTab('tracks');

  const fallbackThumb = 'https://placehold.co/180x250/121215/52525b?text=Cover';

  if (id) {
    const item = allEntries.find(e => e.id === id);
    if (!item) return;

    document.getElementById('modal-title').textContent = 'Edit Entry';
    document.getElementById('entry-context-wrap').style.display = 'block';
    document.getElementById('f-title').value = item.title;
    document.getElementById('f-alt-titles').value = (item.alt_titles || []).join(', ');
    document.getElementById('f-rewatch').value = item.rewatch || '';
    document.getElementById('f-cover').value = item.cover_url || '';
    document.getElementById('f-cover-preview').src = item.cover_url || fallbackThumb;
    document.getElementById('f-genres').value = (item.genres || []).join(', ');
    document.getElementById('f-tags').value = (item.tags || []).join(', ');
    document.getElementById('f-review').value = item.review || '';
    document.getElementById('f-personal-notes').value = item.personal_notes || '';

    renderOverallRatingPickerButtons(item.rating);

    item.tracks.forEach(t => addTrackRow(t));
    if (item.rating_groups.length > 0) {
      item.rating_groups.forEach(g => addRatingGroup(g));
    }
  } else {
    document.getElementById('modal-title').textContent = 'New Entry';
    document.getElementById('entry-context-wrap').style.display = 'none';
    document.getElementById('f-cover').value = '';
    document.getElementById('f-cover-preview').src = fallbackThumb;
    renderOverallRatingPickerButtons(null);
    addTrackRow({
      category: 'Anime',
      status: 'ongoing',
      progress: 0,
      total_units: null,
      unit_label: 'Episode',
      start_date: '',
      finish_date: ''
    });
  }

  document.getElementById('entry-modal').classList.add('active');
  syncModalScrollLock();
  refreshIcons();
}

function closeModal() {
  closeEntryContextMenu();
  document.getElementById('entry-modal').classList.remove('active');
  syncModalScrollLock();
}

function addTrackRow(track = {}) {
  const container = document.getElementById('tracks-container');
  const uid = 'tr_' + Math.random().toString(36).slice(2, 9);
  const category = track.category || 'Anime';
  const status = track.status || 'ongoing';
  const progress = track.progress ?? 0;
  const cleanTot = sanitizeTotalUnits(track.total_units);
  const totalUnits = cleanTot !== null ? cleanTot : '';
  const unitLabel = track.unit_label || getDefaultUnitLabel(category);
  const startDate = track.start_date || '';
  const finishDate = track.finish_date || '';

  const catOptionsHtml = FORMAT_CATEGORIES
    .map(c => `<div class="c-opt ${c === category ? 'active' : ''}" data-val="${escapeHtml(c)}" onclick="pickCSelect('${uid}_cat','${escapeHtml(c)}',onTrackCategoryChange,'${escapeHtml(c)}')">${escapeHtml(c)}</div>`)
    .join('');

  const statusOptionsHtml = Object.entries(STATUS_LABELS)
    .map(([k, lbl]) => `<div class="c-opt ${k === status ? 'active' : ''}" data-val="${k}" onclick="pickCSelect('${uid}_st','${k}',v=>onTrackStatusChange(v,'${uid}'),'${escapeHtml(lbl)}')">${escapeHtml(lbl)}</div>`)
    .join('');

  const labelOptionsHtml = ['Episode', 'Chapter', 'Volume', 'Movie', 'Route']
    .map(u => `<div class="c-opt ${u === unitLabel ? 'active' : ''}" data-val="${u}" onclick="pickCSelect('${uid}_lbl','${u}',null,'${u}')">${u}</div>`)
    .join('');

  const card = document.createElement('div');
  card.className = 'track-card';
  card.dataset.uid = uid;
  card.innerHTML = `
    <div class="track-row-1">
      <div class="c-select" data-cselect="${uid}_cat">
        <input type="hidden" class="t-cat" value="${escapeHtml(category)}">
        <button type="button" class="c-trigger" onclick="toggleCSelect('${uid}_cat', event)">
          <span>${escapeHtml(category)}</span>
          <i data-lucide="chevron-down"></i>
        </button>
        <div class="c-menu scrollable" onclick="event.stopPropagation()">${catOptionsHtml}</div>
      </div>

      <div class="c-select" data-cselect="${uid}_st">
        <input type="hidden" class="t-status" value="${escapeHtml(status)}">
        <button type="button" class="c-trigger" onclick="toggleCSelect('${uid}_st', event)">
          <span>${escapeHtml(STATUS_LABELS[status] || 'In Progress')}</span>
          <i data-lucide="chevron-down"></i>
        </button>
        <div class="c-menu" onclick="event.stopPropagation()">${statusOptionsHtml}</div>
      </div>

      <button type="button" class="btn-del-track" onclick="removeTrackRow(this)" title="Remove Track">
        <i data-lucide="x"></i>
      </button>
    </div>

    <div class="track-row-2-triple">
      <div class="mini-field">
        <span>Progress</span>
        <input type="number" inputmode="numeric" class="input t-prog" min="0" value="${progress}" oninput="queueTrackSmart('${uid}')" onchange="onTrackNumbersChanged('${uid}')">
      </div>
      <div class="mini-field">
        <span>Total</span>
        <input type="number" inputmode="numeric" class="input t-total" min="1" placeholder="?" value="${totalUnits}" oninput="queueTrackSmart('${uid}')" onchange="onTrackNumbersChanged('${uid}')">
      </div>
      <div class="mini-field">
        <span>Unit</span>
        <div class="c-select" data-cselect="${uid}_lbl">
          <input type="hidden" class="t-label" value="${escapeHtml(unitLabel)}">
          <button type="button" class="c-trigger" onclick="toggleCSelect('${uid}_lbl', event)">
            <span>${escapeHtml(unitLabel)}</span>
            <i data-lucide="chevron-down"></i>
          </button>
          <div class="c-menu right-align" onclick="event.stopPropagation()">${labelOptionsHtml}</div>
        </div>
      </div>
    </div>

    <div class="track-row-3-dates">
      <div class="mini-field">
        <span>Start Date</span>
        <input type="date" class="input t-start" value="${escapeHtml(startDate)}">
      </div>
      <div class="mini-field">
        <span>Finish Date</span>
        <input type="date" class="input t-finish" value="${escapeHtml(finishDate)}">
      </div>
    </div>
  `;

  container.appendChild(card);
  refreshIcons();
}

function onTrackCategoryChange(newCat) {
  const openCard = document.activeElement?.closest('.track-card') || document.querySelector('#tracks-container .track-card:last-child');
  if (!openCard) return;
  const uid = openCard.dataset.uid;
  const defaultUnit = getDefaultUnitLabel(newCat);
  pickCSelect(`${uid}_lbl`, defaultUnit, null, defaultUnit);
}

function todayLocalISO() {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function getTrackCardByUid(uid) {
  return document.querySelector(`#tracks-container .track-card[data-uid="${uid}"]`);
}

function fillTrackDateIfEmpty(card, selector) {
  const el = card.querySelector(selector);
  if (el && !el.value) {
    el.value = todayLocalISO();
    return true;
  }
  return false;
}

function onTrackStatusChange(newStatus, uid) {
  const card = getTrackCardByUid(uid);
  if (!card) return;
  delete card.dataset.autoCompleted;
  delete card.dataset.autoFinish;

  if (newStatus === 'ongoing' || newStatus === 'completed') {
    fillTrackDateIfEmpty(card, '.t-start');
  }
  if (newStatus === 'completed') {
    const tot = sanitizeTotalUnits(card.querySelector('.t-total').value);
    if (tot) card.querySelector('.t-prog').value = tot;
    fillTrackDateIfEmpty(card, '.t-finish');
  }
}

const trackSmartTimers = {};
function queueTrackSmart(uid) {
  clearTimeout(trackSmartTimers[uid]);
  trackSmartTimers[uid] = setTimeout(() => onTrackNumbersChanged(uid), 650);
}

function onTrackNumbersChanged(uid) {
  clearTimeout(trackSmartTimers[uid]);
  const card = getTrackCardByUid(uid);
  if (!card) return;

  const prog = Number(card.querySelector('.t-prog').value) || 0;
  const tot = sanitizeTotalUnits(card.querySelector('.t-total').value);
  const status = card.querySelector('.t-status').value;

  if (tot && prog >= tot) {
    if (status !== 'completed') {
      card.dataset.prevStatus = status;
      card.dataset.autoCompleted = '1';
      pickCSelect(`${uid}_st`, 'completed', null, STATUS_LABELS.completed);
    }
    fillTrackDateIfEmpty(card, '.t-start');
    if (fillTrackDateIfEmpty(card, '.t-finish')) card.dataset.autoFinish = '1';
    return;
  }

  if (card.dataset.autoCompleted === '1' && status === 'completed') {
    const back = card.dataset.prevStatus || 'ongoing';
    pickCSelect(`${uid}_st`, back, null, STATUS_LABELS[back] || back);
    if (card.dataset.autoFinish === '1') card.querySelector('.t-finish').value = '';
    delete card.dataset.autoCompleted;
    delete card.dataset.autoFinish;
    return;
  }

  if (prog > 0 && status === 'planned') {
    pickCSelect(`${uid}_st`, 'ongoing', null, STATUS_LABELS.ongoing);
    fillTrackDateIfEmpty(card, '.t-start');
  }
}

function removeTrackRow(btn) {
  const container = document.getElementById('tracks-container');
  if (container.children.length <= 1) return showToast('At least one format track is required.');
  btn.closest('.track-card').remove();
}

/* ============================================================================
   19. RATING GRAPH EDITOR (NAMA GRUP MANUAL + JENIS UNIT GRAPH PER KOLOM)
   ============================================================================ */
function addRatingGroup(group = {}) {
  const container = document.getElementById('rating-groups-container');
  const existingCount = container.children.length;
  const gid = group.id || `grp_${Date.now()}_${existingCount}`;

  const firstTrackCat = document.querySelector('#tracks-container .t-cat')?.value || 'Anime';
  const defaultUnit = getDefaultUnitLabel(firstTrackCat);

  const gUnitType = group.unit_type || (GRAPH_UNIT_TYPES.includes(group.type) ? group.type : defaultUnit);
  const gName = group.name || `Season ${existingCount + 1}`;
  const gTotal = Math.max(1, Number(group.total_units) || 12);
  const units = Array.isArray(group.units) ? group.units : [];

  const unitTypeOpts = GRAPH_UNIT_TYPES
    .map(u => `<div class="c-opt ${u === gUnitType ? 'active' : ''}" data-val="${u}" onclick="pickCSelect('${gid}_unit','${u}',onGroupUnitTypeChanged,'${u}')">${u}</div>`)
    .join('');

  const card = document.createElement('div');
  card.className = 'sg-group-card';
  card.dataset.gid = gid;
  card.innerHTML = `
    <div class="sg-edit-header-full">
      <input type="text" class="input sg-g-name" placeholder="Group Name (e.g. Season 2, Part 1, Arc)" value="${escapeHtml(gName)}">

      <div class="c-select" data-cselect="${gid}_unit" title="Unit Type for Columns">
        <input type="hidden" class="sg-g-unit-type" value="${escapeHtml(gUnitType)}">
        <button type="button" class="c-trigger" onclick="toggleCSelect('${gid}_unit', event)">
          <span>${escapeHtml(gUnitType)}</span>
          <i data-lucide="chevron-down"></i>
        </button>
        <div class="c-menu" onclick="event.stopPropagation()">${unitTypeOpts}</div>
      </div>

      <input type="number" class="input sg-g-total" min="1" max="500" value="${gTotal}" title="Total Units" oninput="rebuildGroupCells(this.closest('.sg-group-card'))">

      <div class="reorder-pair">
        <button type="button" class="btn-move" onclick="moveRatingGroup(this, -1)" title="Move Up">
          <i data-lucide="chevron-up"></i>
        </button>
        <button type="button" class="btn-move" onclick="moveRatingGroup(this, 1)" title="Move Down">
          <i data-lucide="chevron-down"></i>
        </button>
        <button type="button" class="btn-del-track" onclick="removeRatingGroupCard(this)" title="Remove Group">
          <i data-lucide="x"></i>
        </button>
      </div>
    </div>

    <div class="sg-edit-cells-grid"></div>
  `;

  container.appendChild(card);
  updateGroupMoveButtons();
  rebuildGroupCells(card, units);
  refreshIcons();
}

function removeRatingGroupCard(btn) {
  btn.closest('.sg-group-card').remove();
  updateGroupMoveButtons();
}

function moveRatingGroup(btn, direction) {
  const card = btn.closest('.sg-group-card');
  const container = document.getElementById('rating-groups-container');
  if (!card || !container) return;

  if (direction === -1 && card.previousElementSibling) {
    container.insertBefore(card, card.previousElementSibling);
  } else if (direction === 1 && card.nextElementSibling) {
    container.insertBefore(card.nextElementSibling, card);
  }
  updateGroupMoveButtons();
}

function updateGroupMoveButtons() {
  const cards = Array.from(document.querySelectorAll('#rating-groups-container .sg-group-card'));
  cards.forEach((card, idx) => {
    const btns = card.querySelectorAll('.btn-move');
    if (btns[0]) btns[0].disabled = idx === 0;
    if (btns[1]) btns[1].disabled = idx === cards.length - 1;
  });
}

function onGroupUnitTypeChanged() {
  const openCard = document.activeElement?.closest('.sg-group-card');
  if (openCard) rebuildGroupCells(openCard);
}

function rebuildGroupCells(card, presetUnits = null) {
  const grid = card.querySelector('.sg-edit-cells-grid');
  const gUnitType = card.querySelector('.sg-g-unit-type').value || 'Episode';
  const total = Math.min(500, Math.max(1, parseInt(card.querySelector('.sg-g-total').value, 10) || 1));
  const prefix = getUnitPrefixShort(gUnitType);

  const scoreMap = new Map();
  if (Array.isArray(presetUnits)) {
    presetUnits.forEach(u => {
      if (Number(u.score) > 0) scoreMap.set(Number(u.num), Number(u.score));
    });
  } else {
    grid.querySelectorAll('.sg-edit-cell').forEach(cell => {
      const num = parseInt(cell.dataset.num, 10);
      const val = parseFloat(cell.querySelector('input').value);
      if (!isNaN(val) && val > 0) scoreMap.set(num, val);
    });
  }

  let html = '';
  for (let i = 1; i <= total; i++) {
    const score = scoreMap.has(i) ? scoreMap.get(i) : '';
    const st = getScoreColorStyle(score);
    html += `
      <div class="sg-edit-cell" data-num="${i}" style="background:${escapeHtml(st.bg)}; color:${escapeHtml(st.text)};">
        <span class="sg-edit-cell-lbl">${prefix}${i}</span>
        <input type="number" class="sg-unit-score" step="0.1" min="0.1" max="10" placeholder="—" value="${score}" oninput="onEditCellInput(this)">
      </div>
    `;
  }
  grid.innerHTML = html;
}

function onEditCellInput(inputEl) {
  const cell = inputEl.closest('.sg-edit-cell');
  const val = parseFloat(inputEl.value);
  const st = getScoreColorStyle(val);
  cell.style.background = st.bg;
  cell.style.color = st.text;
}

/* ============================================================================
   20. SAVE & DELETE ENTRY HANDLERS
   ============================================================================ */
async function handleSave(e) {
  e.preventDefault();
  if (!currentUser) return showToast('Sign in required.');

  const btn = document.getElementById('btn-save');
  btn.disabled = true;
  btn.textContent = 'Saving...';

  const id = document.getElementById('edit-id').value;
  const title = document.getElementById('f-title').value.trim();
  const coverUrl = document.getElementById('f-cover').value.trim() || null;
  const rewatchVal = Math.max(0, parseInt(document.getElementById('f-rewatch').value, 10) || 0);
  const ratingVal = sanitizeOverallRating(document.getElementById('f-rating').value);

  const altTitles = parseCsvList(document.getElementById('f-alt-titles').value);
  const genres = parseCsvList(document.getElementById('f-genres').value);
  const tags = parseCsvList(document.getElementById('f-tags').value);
  const review = document.getElementById('f-review').value.trim();
  const personalNotes = document.getElementById('f-personal-notes').value.trim();

  const tracks = [];
  document.querySelectorAll('#tracks-container .track-card').forEach(card => {
    const category = card.querySelector('.t-cat').value;
    const status = card.querySelector('.t-status').value;
    const progress = parseInt(card.querySelector('.t-prog').value, 10) || 0;
    const totalUnits = sanitizeTotalUnits(card.querySelector('.t-total').value);
    const unitLabel = card.querySelector('.t-label').value || getDefaultUnitLabel(category);
    const startDate = card.querySelector('.t-start').value || '';
    const finishDate = card.querySelector('.t-finish').value || '';

    tracks.push({
      category,
      status,
      progress,
      total_units: totalUnits,
      unit_label: unitLabel,
      start_date: startDate,
      finish_date: finishDate
    });
  });

  const ratingGroups = [];
  document.querySelectorAll('#rating-groups-container .sg-group-card').forEach(card => {
    const gid = card.dataset.gid;
    const gName = card.querySelector('.sg-g-name').value.trim() || 'Season 1';
    const gUnitType = card.querySelector('.sg-g-unit-type').value || 'Episode';
    const gTotal = Math.max(1, parseInt(card.querySelector('.sg-g-total').value, 10) || 1);
    const units = [];

    card.querySelectorAll('.sg-edit-cell').forEach(cell => {
      const num = parseInt(cell.dataset.num, 10);
      const val = parseFloat(cell.querySelector('input').value);
      if (!isNaN(val) && val > 0 && val <= 10) {
        units.push({ num, score: Number(val.toFixed(1)) });
      }
    });

    ratingGroups.push({
      id: gid,
      name: gName,
      unit_type: gUnitType,
      total_units: gTotal,
      units
    });
  });

  const primaryTrack = tracks[0] || {
    category: 'Anime',
    status: 'ongoing',
    progress: 0,
    total_units: null,
    unit_label: 'Episode'
  };
  const totalUnitsSum = tracks.reduce((sum, t) => sum + (Number(t.progress) || 0), 0);

  const existingEntry = id ? allEntries.find(x => x.id === id) : null;
  const baseMeta = existingEntry?.metadata_json && typeof existingEntry.metadata_json === 'object'
    ? existingEntry.metadata_json
    : {};

  const payload = {
    title,
    category: primaryTrack.category,
    status: getEntryPrimaryStatus({ tracks }),
    progress: totalUnitsSum,
    total_units: sanitizeTotalUnits(primaryTrack.total_units),
    unit_label: primaryTrack.unit_label,
    rating: ratingVal,
    cover_url: coverUrl,
    metadata_json: {
      ...baseMeta,
      tracks,
      rating_groups: ratingGroups,
      rewatch: rewatchVal,
      alt_titles: altTitles,
      genres,
      tags,
      review,
      personal_notes: personalNotes
    },
    updated_at: new Date().toISOString()
  };

  let error;
  if (id) {
    ({ error } = await db.from('media_logs').update(payload).eq('id', id));
  } else {
    ({ error } = await db.from('media_logs').insert([payload]));
  }

  btn.disabled = false;
  btn.textContent = 'Save Entry';

  if (error) {
    showToast(`Failed to save: ${error.message}`);
  } else {
    closeModal();
    await loadMedia();
    showToast(id ? 'Entry updated.' : 'Entry added.');
  }
}

async function handleDelete() {
  if (!currentUser) return;
  const id = document.getElementById('edit-id').value;
  if (!id) return;

  const delBtn = document.getElementById('btn-confirm-delete-entry');
  if (delBtn) {
    delBtn.disabled = true;
    delBtn.textContent = 'Deleting...';
  }

  const { error } = await db.from('media_logs').delete().eq('id', id);

  if (delBtn) {
    delBtn.disabled = false;
    delBtn.textContent = 'Delete';
  }

  if (error) {
    showToast(`Delete failed: ${error.message}`);
  } else {
    closeModal();
    await loadMedia();
    showToast('Entry deleted.');
  }
}

/* ============================================================================
   21. EXTERNAL METADATA LOOKUP
   ============================================================================ */
async function quickSearch() {
  const source = document.getElementById('api-source').value;
  const query = document.getElementById('api-query').value.trim();
  const dropdown = document.getElementById('api-results');
  const searchBtn = document.getElementById('btn-api-search');
  if (!query) return;

  searchBtn.disabled = true;
  dropdown.style.display = 'block';
  dropdown.innerHTML = `<div class="search-item"><span class="muted">Searching metadata...</span></div>`;

  try {
    let items = [];
    if (source === 'anilist_anime' || source === 'anilist_manga') {
      const type = source === 'anilist_anime' ? 'ANIME' : 'MANGA';
      const gql = `query ($s: String, $t: MediaType) {
        Page(perPage: 6) {
          media(search: $s, type: $t) {
            title { romaji english native }
            episodes chapters format countryOfOrigin genres
            coverImage { large }
          }
        }
      }`;
      const res = await fetch('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: gql, variables: { s: query, t: type } })
      });
      const json = await res.json();
      items = (json.data?.Page?.media || []).map(m => {
        let cat = type === 'ANIME' ? (m.format === 'MOVIE' ? 'Movie' : 'Anime') : 'Manga';
        if (type === 'MANGA') {
          if (m.format === 'NOVEL') cat = 'Light Novel';
          else if (m.countryOfOrigin === 'KR') cat = 'Manhwa';
          else if (m.countryOfOrigin === 'CN') cat = 'Manhua';
        }
        const altList = [m.title.romaji, m.title.native].filter(Boolean);
        return {
          title: m.title.english || m.title.romaji,
          alt_titles: altList.join(', '),
          genres: (m.genres || []).join(', '),
          category: cat,
          total: sanitizeTotalUnits(m.episodes || m.chapters),
          cover: m.coverImage?.large || ''
        };
      });
    } else if (source === 'tvmaze') {
      const res = await fetch(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(query)}`);
      const json = await res.json();
      items = json.slice(0, 6).map(x => ({
        title: x.show.name,
        alt_titles: '',
        genres: (x.show.genres || []).join(', '),
        category: 'TV Show',
        total: null,
        cover: x.show.image?.medium || ''
      }));
    } else if (source === 'openlibrary') {
      const res = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=6`);
      const json = await res.json();
      items = (json.docs || []).map(b => ({
        title: b.title,
        alt_titles: '',
        genres: '',
        category: 'Novel',
        total: null,
        cover: b.cover_i ? `https://covers.openlibrary.org/b/id/${b.cover_i}-M.jpg` : ''
      }));
    } else if (source === 'vndb') {
      const res = await fetch('https://api.vndb.org/kana/vn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filters: ['search', '=', query], fields: 'title, alttitle, image.url', results: 6 })
      });
      const json = await res.json();
      items = (json.results || []).map(v => ({
        title: v.title,
        alt_titles: v.alttitle || '',
        genres: '',
        category: 'Visual Novel',
        total: null,
        cover: v.image?.url || ''
      }));
    }

    if (!items.length) {
      dropdown.innerHTML = `<div class="search-item"><span class="muted">No results found.</span></div>`;
      return;
    }

    window._searchCache = items;
    dropdown.innerHTML = items.map((it, idx) => `
      <div class="search-item">
        <div class="search-item-left">
          <img src="${escapeHtml(it.cover || 'https://placehold.co/60x85/121215/3f3f46?text=?')}" alt="">
          <div class="item-info">
            <div class="item-title">${escapeHtml(it.title)}</div>
            <div class="item-meta">${escapeHtml(it.category)}${it.total ? ` · ${it.total} units` : ''}</div>
          </div>
        </div>
        <div class="search-item-actions">
          <button type="button" class="btn btn-ghost btn-xs" onclick="applySearchItem(${idx}, true)">Cover Only</button>
          <button type="button" class="btn btn-primary btn-xs" onclick="applySearchItem(${idx}, false)">Fill</button>
        </div>
      </div>
    `).join('');
  } catch {
    dropdown.innerHTML = `<div class="search-item"><span class="muted">Lookup failed.</span></div>`;
  } finally {
    searchBtn.disabled = false;
  }
}

function applySearchItem(idx, coverOnly = false) {
  const it = window._searchCache?.[idx];
  if (!it) return;

  if (it.cover) {
    document.getElementById('f-cover').value = it.cover;
    document.getElementById('f-cover-preview').src = it.cover;
  }

  if (!coverOnly) {
    document.getElementById('f-title').value = it.title;
    if (it.alt_titles) document.getElementById('f-alt-titles').value = it.alt_titles;
    if (it.genres) document.getElementById('f-genres').value = it.genres;

    const firstCard = document.querySelector('#tracks-container .track-card');
    if (firstCard) {
      const uid = firstCard.dataset.uid;
      pickCSelect(`${uid}_cat`, it.category, null, it.category);
      const uLabel = getDefaultUnitLabel(it.category);
      pickCSelect(`${uid}_lbl`, uLabel, null, uLabel);
      if (it.total) firstCard.querySelector('.t-total').value = it.total;
    }
  }
  document.getElementById('api-results').style.display = 'none';
}

/* ============================================================================
   22. STATISTICS, PEAK & STREAK EXPLORER, TOP UNITS & WRAPPED
   ============================================================================ */
function getMinutesPerUnit(category) {
  return Number(userPreferences.formatDurations[category]) || DEFAULT_FORMAT_DURATIONS[category] || 24;
}

function getAllTrackedUnitsList() {
  const rows = [];
  allEntries.forEach(entry => {
    const primaryCat = entry.tracks?.[0]?.category || entry.category || 'Anime';
    (entry.rating_groups || []).forEach(g => {
      const unitType = g.unit_type || 'Episode';
      const prefix = getUnitPrefixShort(unitType);
      (g.units || []).forEach(u => {
        const sc = Number(u.score);
        if (sc > 0) {
          rows.push({
            entryId: entry.id,
            entryTitle: entry.title,
            coverUrl: entry.cover_url || '',
            category: primaryCat,
            groupId: g.id,
            groupName: g.name,
            unitType: unitType,
            unitNum: Number(u.num),
            unitLabel: `${prefix}${u.num}`,
            fullLabel: `${g.name} · ${unitType} ${u.num}`,
            score: sc
          });
        }
      });
    });
  });
  return rows;
}

function detectAllStreaks(threshold = 9.0, minLen = 2) {
  const streaks = [];
  allEntries.forEach(entry => {
    const primaryCat = entry.tracks?.[0]?.category || entry.category || 'Anime';
    (entry.rating_groups || []).forEach(g => {
      const unitType = g.unit_type || 'Episode';
      const sortedUnits = [...(g.units || [])]
        .filter(u => Number(u.score) > 0)
        .sort((a, b) => Number(a.num) - Number(b.num));

      let currentRun = [];
      const flushRun = () => {
        if (currentRun.length >= minLen) {
          const avg = currentRun.reduce((s, x) => s + Number(x.score), 0) / currentRun.length;
          const prefix = getUnitPrefixShort(unitType);
          const startLbl = `${prefix}${currentRun[0].num}`;
          const endLbl = `${prefix}${currentRun[currentRun.length - 1].num}`;
          streaks.push({
            id: `${entry.id}_${g.id}_${currentRun[0].num}`,
            entryId: entry.id,
            entryTitle: entry.title,
            coverUrl: entry.cover_url || '',
            category: primaryCat,
            groupId: g.id,
            groupName: g.name,
            unitType: unitType,
            length: currentRun.length,
            avgScore: Number(avg.toFixed(2)),
            rangeLabel: `${startLbl} – ${endLbl}`,
            units: [...currentRun]
          });
        }
        currentRun = [];
      };

      sortedUnits.forEach(u => {
        const sc = Number(u.score);
        if (sc >= threshold) {
          if (currentRun.length === 0 || Number(u.num) === Number(currentRun[currentRun.length - 1].num) + 1) {
            currentRun.push({ num: Number(u.num), score: sc });
          } else {
            flushRun();
            currentRun.push({ num: Number(u.num), score: sc });
          }
        } else {
          flushRun();
        }
      });
      flushRun();
    });
  });
  return streaks;
}

function getAvailableWrappedPeriods() {
  const years = new Set();
  allEntries.forEach(e => {
    (e.tracks || []).forEach(t => {
      [t.start_date, t.finish_date].forEach(dStr => {
        if (dStr && /^\d{4}-\d{2}-\d{2}/.test(dStr)) {
          years.add(dStr.slice(0, 4));
        }
      });
    });
  });
  return ['all', ...Array.from(years).sort((a, b) => Number(b) - Number(a))];
}

function entryMatchesWrappedPeriod(entry, period) {
  if (period === 'all') return true;
  return (entry.tracks || []).some(t =>
    (t.start_date && t.start_date.startsWith(period)) ||
    (t.finish_date && t.finish_date.startsWith(period))
  );
}

function renderStats() {
  const container = document.getElementById('stats-container');
  if (!container) return;

  if (activeStatsTab === 'overview') renderStatsOverviewTab(container);
  else if (activeStatsTab === 'peaks') renderStatsPeaksExplorerTab(container);
  else if (activeStatsTab === 'units') renderStatsUnitsExplorerTab(container);
  else if (activeStatsTab === 'rankings') renderStatsRankingsTab(container);
  else if (activeStatsTab === 'activity') renderStatsActivityAndWrappedTab(container);
  refreshIcons();
}

function renderStatsOverviewTab(container) {
  const total = allEntries.length;
  const ratedEntries = allEntries.filter(e => sanitizeOverallRating(e.rating) !== null);
  const scores = ratedEntries.map(e => Number(e.rating)).sort((a, b) => a - b);

  const meanRating = scores.length
    ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2)
    : '—';

  let medianRating = '—';
  if (scores.length > 0) {
    const mid = Math.floor(scores.length / 2);
    medianRating = scores.length % 2 !== 0
      ? `${scores[mid]}/10`
      : `${((scores[mid - 1] + scores[mid]) / 2).toFixed(1)}/10`;
  }

  const totalRewatches = allEntries.reduce((sum, e) => sum + (e.rewatch || 0), 0);
  let totalMinutes = 0;
  let totalUnits = 0;
  const categoryStats = {};

  allEntries.forEach(e => {
    (e.tracks || []).forEach(t => {
      const prog = Number(t.progress) || 0;
      totalUnits += prog;
      totalMinutes += prog * getMinutesPerUnit(t.category);
      if (!categoryStats[t.category]) {
        categoryStats[t.category] = { count: 0, units: 0, ratedSum: 0, ratedCount: 0 };
      }
      categoryStats[t.category].count += 1;
      categoryStats[t.category].units += prog;
      if (e.rating) {
        categoryStats[t.category].ratedSum += Number(e.rating);
        categoryStats[t.category].ratedCount += 1;
      }
    });
  });

  const totalHours = Math.round(totalMinutes / 60);

  const distCounts = {};
  for (let i = 1; i <= 10; i++) distCounts[i] = 0;
  scores.forEach(sc => {
    if (distCounts[sc] !== undefined) distCounts[sc]++;
  });
  const maxDist = Math.max(1, ...Object.values(distCounts));

  const statusKeys = ['completed', 'ongoing', 'planned', 'on_hold', 'dropped'];
  const statusShades = { completed: '#ffffff', ongoing: '#a1a1aa', planned: '#71717a', on_hold: '#3f3f46', dropped: '#27272a' };
  const statusCounts = {};
  statusKeys.forEach(k => { statusCounts[k] = 0; });
  allEntries.forEach(e => {
    const st = getEntryPrimaryStatus(e);
    if (statusCounts[st] !== undefined) statusCounts[st]++;
  });

  const segmentsHtml = total > 0
    ? statusKeys.map(k => {
        const pct = (statusCounts[k] / total) * 100;
        return pct > 0 ? `<div class="segmented-piece" style="width:${pct.toFixed(2)}%; background:${statusShades[k]};"></div>` : '';
      }).join('')
    : '';

  const legendHtml = statusKeys.map(k => {
    const cnt = statusCounts[k];
    const pct = total > 0 ? Math.round((cnt / total) * 100) : 0;
    return `
      <div class="status-legend-row">
        <div class="status-legend-left">
          <span class="status-swatch" style="background:${statusShades[k]};"></span>
          <span>${STATUS_LABELS[k]}</span>
        </div>
        <span class="status-legend-right">${cnt} (${pct}%)</span>
      </div>
    `;
  }).join('');

  const catList = Object.entries(categoryStats).sort((a, b) => b[1].count - a[1].count);

  container.innerHTML = `
    <div class="home-kpi-strip kpi-fill">
      <div class="stat-mini-card">
        <div class="stat-mini-val">${total}</div>
        <div class="stat-mini-label">Total Archive Entries</div>
      </div>
      <div class="stat-mini-card">
        <div class="stat-mini-val">${meanRating}</div>
        <div class="stat-mini-label">Mean Rating (${ratedEntries.length} rated)</div>
      </div>
      <div class="stat-mini-card">
        <div class="stat-mini-val">${medianRating}</div>
        <div class="stat-mini-label">Median Rating</div>
      </div>
      <div class="stat-mini-card">
        <div class="stat-mini-val">${totalUnits.toLocaleString()}</div>
        <div class="stat-mini-label">Units (${totalHours.toLocaleString()} hrs)</div>
      </div>
      <div class="stat-mini-card">
        <div class="stat-mini-val">${totalRewatches}</div>
        <div class="stat-mini-label">Total Rewatches</div>
      </div>
    </div>

    <div class="stats-equal-row">
      <div class="stats-card">
        <div class="stats-card-top">
          <div class="stats-card-head">
            <h3>Integer Rating Distribution (1–10)</h3>
            <span class="unit-pill">${ratedEntries.length} Rated</span>
          </div>
          <div class="hbar-list">
            ${[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map(num => {
              const cnt = distCounts[num];
              const pct = Math.round((cnt / maxDist) * 100);
              const def = OVERALL_RATING_DEFINITIONS[num];
              return `
                <div class="hbar-row">
                  <div class="hbar-top">
                    <span class="hbar-name">${num}/10 · ${escapeHtml(def.label)}</span>
                    <span class="hbar-val">${cnt}</span>
                  </div>
                  <div class="hbar-track"><div class="hbar-fill" style="width:${pct}%;"></div></div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
        <div class="stats-card-foot">
          <span>Unrated Entries: ${total - ratedEntries.length}</span>
          <span>1–10 Integer Scale</span>
        </div>
      </div>

      <div class="stats-card">
        <div class="stats-card-top">
          <div class="stats-card-head">
            <h3>Status Breakdown</h3>
            <span class="unit-pill">${total} Total</span>
          </div>
          <div class="segmented-bar-wrap">
            <div class="segmented-track">${segmentsHtml}</div>
            <div class="status-legend-list">${legendHtml}</div>
          </div>

          <div class="stats-card-head" style="margin-top:10px;">
            <h3>Media Type Comparison</h3>
          </div>
          ${catList.length ? `
            <div class="hbar-list">
              ${catList.map(([cat, st]) => {
                const catMean = st.ratedCount ? (st.ratedSum / st.ratedCount).toFixed(2) : '—';
                const pct = total > 0 ? Math.round((st.count / total) * 100) : 0;
                return `
                  <div class="hbar-row">
                    <div class="hbar-top">
                      <span class="hbar-name">${escapeHtml(cat)}</span>
                      <span class="hbar-val">${st.count} · Avg ${catMean} · ${st.units}u</span>
                    </div>
                    <div class="hbar-track"><div class="hbar-fill" style="width:${pct}%;"></div></div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : `<div class="stats-empty-box">No format data recorded yet.</div>`}
        </div>
        <div class="stats-card-foot">
          <span>Active Formats: ${catList.length}</span>
          <span>Live Database Metrics</span>
        </div>
      </div>
    </div>
  `;
}

function renderStatsPeaksExplorerTab(container) {
  const allStreaks = detectAllStreaks(peaksExplorerState.threshold, peaksExplorerState.minStreakLen);

  const filtered = allStreaks.filter(s => {
    const matchSearch = !peaksExplorerState.search ||
      s.entryTitle.toLowerCase().includes(peaksExplorerState.search.toLowerCase()) ||
      s.groupName.toLowerCase().includes(peaksExplorerState.search.toLowerCase());
    const matchCat = peaksExplorerState.category === 'all' || s.category === peaksExplorerState.category;
    return matchSearch && matchCat;
  });

  filtered.sort((a, b) => {
    if (peaksExplorerState.sortBy === 'avg') return (b.avgScore - a.avgScore) || (b.length - a.length);
    if (peaksExplorerState.sortBy === 'title') return a.entryTitle.localeCompare(b.entryTitle);
    return (b.length - a.length) || (b.avgScore - a.avgScore);
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / peaksExplorerState.pageSize));
  if (peaksExplorerState.page > totalPages) peaksExplorerState.page = totalPages;
  const startIdx = (peaksExplorerState.page - 1) * peaksExplorerState.pageSize;
  const pageItems = filtered.slice(startIdx, startIdx + peaksExplorerState.pageSize);
  const longestRun = filtered.length ? Math.max(...filtered.map(s => s.length)) : 0;

  container.innerHTML = `
    <div class="stats-card full-span">
      <div class="stats-card-head">
        <div>
          <h3>Peak &amp; Streak Explorer</h3>
          <p class="muted">All consecutive high-rated unit runs across your archive — no result caps</p>
        </div>
        <span class="unit-pill">${filtered.length} Streaks Found · Max Run: ${longestRun} units</span>
      </div>

      <div class="explorer-controls-bar" style="--cols:4;">
        <div class="search-wrap">
          <i data-lucide="search" class="input-icon"></i>
          <input type="text" class="input" placeholder="Filter by title or season..." value="${escapeHtml(peaksExplorerState.search)}" oninput="updatePeaksExplorer('search', this.value)">
        </div>

        <div class="c-select" data-cselect="peaksCat">
          <input type="hidden" value="${escapeHtml(peaksExplorerState.category)}">
          <button type="button" class="c-trigger" style="height:32px; font-size:12px;" onclick="toggleCSelect('peaksCat', event)">
            <span>${peaksExplorerState.category === 'all' ? 'All Formats' : escapeHtml(peaksExplorerState.category)}</span>
            <i data-lucide="chevron-down"></i>
          </button>
          <div class="c-menu scrollable" onclick="event.stopPropagation()">
            <div class="c-opt ${peaksExplorerState.category === 'all' ? 'active' : ''}" data-val="all" onclick="pickCSelect('peaksCat','all',v=>updatePeaksExplorer('category',v),'All Formats')">All Formats</div>
            ${FORMAT_CATEGORIES.map(c => `
              <div class="c-opt ${peaksExplorerState.category === c ? 'active' : ''}" data-val="${escapeHtml(c)}" onclick="pickCSelect('peaksCat','${escapeHtml(c)}',v=>updatePeaksExplorer('category',v),'${escapeHtml(c)}')">${escapeHtml(c)}</div>
            `).join('')}
          </div>
        </div>

        <div class="c-select" data-cselect="peaksThresh">
          <input type="hidden" value="${peaksExplorerState.threshold}">
          <button type="button" class="c-trigger" style="height:32px; font-size:12px;" onclick="toggleCSelect('peaksThresh', event)">
            <span>Score ≥ ${peaksExplorerState.threshold.toFixed(1)}</span>
            <i data-lucide="chevron-down"></i>
          </button>
          <div class="c-menu" onclick="event.stopPropagation()">
            ${[8.0, 8.5, 9.0, 9.5, 10.0].map(t => `
              <div class="c-opt ${peaksExplorerState.threshold === t ? 'active' : ''}" data-val="${t}" onclick="pickCSelect('peaksThresh','${t}',v=>updatePeaksExplorer('threshold',parseFloat(v)),'Score ≥ ${t.toFixed(1)}')">Score ≥ ${t.toFixed(1)}</div>
            `).join('')}
          </div>
        </div>

        <div class="c-select" data-cselect="peaksMinLen">
          <input type="hidden" value="${peaksExplorerState.minStreakLen}">
          <button type="button" class="c-trigger" style="height:32px; font-size:12px;" onclick="toggleCSelect('peaksMinLen', event)">
            <span>Min ${peaksExplorerState.minStreakLen}+ Units</span>
            <i data-lucide="chevron-down"></i>
          </button>
          <div class="c-menu" onclick="event.stopPropagation()">
            ${[2, 3, 4, 5, 8, 10].map(m => `
              <div class="c-opt ${peaksExplorerState.minStreakLen === m ? 'active' : ''}" data-val="${m}" onclick="pickCSelect('peaksMinLen','${m}',v=>updatePeaksExplorer('minStreakLen',parseInt(v,10)),'Min ${m}+ Units')">Min ${m}+ Units</div>
            `).join('')}
          </div>
        </div>

        <div class="c-select" data-cselect="peaksSort">
          <input type="hidden" value="${peaksExplorerState.sortBy}">
          <button type="button" class="c-trigger" style="height:32px; font-size:12px;" onclick="toggleCSelect('peaksSort', event)">
            <span>Sort: ${peaksExplorerState.sortBy === 'avg' ? 'Mean' : (peaksExplorerState.sortBy === 'title' ? 'Title' : 'Length')}</span>
            <i data-lucide="chevron-down"></i>
          </button>
          <div class="c-menu right-align" onclick="event.stopPropagation()">
            <div class="c-opt ${peaksExplorerState.sortBy === 'length' ? 'active' : ''}" data-val="length" onclick="pickCSelect('peaksSort','length',v=>updatePeaksExplorer('sortBy',v),'Sort: Length')">Sort: Length</div>
            <div class="c-opt ${peaksExplorerState.sortBy === 'avg' ? 'active' : ''}" data-val="avg" onclick="pickCSelect('peaksSort','avg',v=>updatePeaksExplorer('sortBy',v),'Sort: Mean')">Sort: Mean</div>
            <div class="c-opt ${peaksExplorerState.sortBy === 'title' ? 'active' : ''}" data-val="title" onclick="pickCSelect('peaksSort','title',v=>updatePeaksExplorer('sortBy',v),'Sort: Title')">Sort: Title</div>
          </div>
        </div>
      </div>

      ${pageItems.length ? `
        <div class="explorer-table-list">
          ${pageItems.map((s, idx) => {
            const prefix = getUnitPrefixShort(s.unitType);
            return `
              <div class="explorer-row" onclick="openDetailModal('${s.entryId}', 'graph')">
                <div class="explorer-row-left">
                  <span class="top-rank-num">#${startIdx + idx + 1}</span>
                  <div class="item-info">
                    <div class="item-title">${escapeHtml(s.entryTitle)} <span class="muted">(${escapeHtml(s.groupName)})</span></div>
                    <div class="item-meta">${escapeHtml(s.category)} · ${escapeHtml(s.rangeLabel)} · Avg ${s.avgScore.toFixed(2)}</div>
                    <div class="unit-chip-strip">
                      ${s.units.map(u => {
                        const st = getScoreColorStyle(u.score);
                        return `<span class="mini-unit-pill" style="background:${escapeHtml(st.bg)}; color:${escapeHtml(st.text)};">${prefix}${u.num}: ${u.score.toFixed(1)}</span>`;
                      }).join('')}
                    </div>
                  </div>
                </div>
                <div class="explorer-row-right">
                  <span class="unit-pill">${s.length} units</span>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="pagination-bar">
          <span class="muted">Page ${peaksExplorerState.page} of ${totalPages} (${filtered.length} total streaks)</span>
          <div class="btn-row">
            <button type="button" class="btn btn-ghost btn-xs" ${peaksExplorerState.page <= 1 ? 'disabled' : ''} onclick="updatePeaksExplorer('page', ${peaksExplorerState.page - 1})">Previous</button>
            <button type="button" class="btn btn-ghost btn-xs" ${peaksExplorerState.page >= totalPages ? 'disabled' : ''} onclick="updatePeaksExplorer('page', ${peaksExplorerState.page + 1})">Next</button>
          </div>
        </div>
      ` : `<div class="stats-empty-box">No streaks match the current threshold and filter criteria.</div>`}
    </div>
  `;
}

function updatePeaksExplorer(field, value) {
  peaksExplorerState[field] = value;
  if (field !== 'page') peaksExplorerState.page = 1;
  renderStats();
  refreshIcons();
}

function renderStatsUnitsExplorerTab(container) {
  const allUnits = getAllTrackedUnitsList();

  const filtered = allUnits.filter(u => {
    const matchSearch = !unitsExplorerState.search ||
      u.entryTitle.toLowerCase().includes(unitsExplorerState.search.toLowerCase()) ||
      u.fullLabel.toLowerCase().includes(unitsExplorerState.search.toLowerCase());
    const matchCat = unitsExplorerState.category === 'all' || u.category === unitsExplorerState.category;
    const matchScore = u.score >= unitsExplorerState.minScore;
    return matchSearch && matchCat && matchScore;
  });

  filtered.sort((a, b) => {
    if (unitsExplorerState.sortBy === 'score_asc') return (a.score - b.score) || a.entryTitle.localeCompare(b.entryTitle);
    if (unitsExplorerState.sortBy === 'title') return a.entryTitle.localeCompare(b.entryTitle) || (a.unitNum - b.unitNum);
    return (b.score - a.score) || a.entryTitle.localeCompare(b.entryTitle);
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / unitsExplorerState.pageSize));
  if (unitsExplorerState.page > totalPages) unitsExplorerState.page = totalPages;
  const startIdx = (unitsExplorerState.page - 1) * unitsExplorerState.pageSize;
  const pageItems = filtered.slice(startIdx, startIdx + unitsExplorerState.pageSize);

  container.innerHTML = `
    <div class="stats-card full-span">
      <div class="stats-card-head">
        <div>
          <h3>Top Episodes &amp; Units Explorer</h3>
          <p class="muted">Browse, search, and sort every individually rated episode, chapter, or volume</p>
        </div>
        <span class="unit-pill">${filtered.length} of ${allUnits.length} Rated Units</span>
      </div>

      <div class="explorer-controls-bar" style="--cols:3;">
        <div class="search-wrap">
          <i data-lucide="search" class="input-icon"></i>
          <input type="text" class="input" placeholder="Search title or episode..." value="${escapeHtml(unitsExplorerState.search)}" oninput="updateUnitsExplorer('search', this.value)">
        </div>

        <div class="c-select" data-cselect="unitsCat">
          <input type="hidden" value="${escapeHtml(unitsExplorerState.category)}">
          <button type="button" class="c-trigger" style="height:32px; font-size:12px;" onclick="toggleCSelect('unitsCat', event)">
            <span>${unitsExplorerState.category === 'all' ? 'All Formats' : escapeHtml(unitsExplorerState.category)}</span>
            <i data-lucide="chevron-down"></i>
          </button>
          <div class="c-menu scrollable" onclick="event.stopPropagation()">
            <div class="c-opt ${unitsExplorerState.category === 'all' ? 'active' : ''}" data-val="all" onclick="pickCSelect('unitsCat','all',v=>updateUnitsExplorer('category',v),'All Formats')">All Formats</div>
            ${FORMAT_CATEGORIES.map(c => `
              <div class="c-opt ${unitsExplorerState.category === c ? 'active' : ''}" data-val="${escapeHtml(c)}" onclick="pickCSelect('unitsCat','${escapeHtml(c)}',v=>updateUnitsExplorer('category',v),'${escapeHtml(c)}')">${escapeHtml(c)}</div>
            `).join('')}
          </div>
        </div>

        <div class="c-select" data-cselect="unitsMinScore">
          <input type="hidden" value="${unitsExplorerState.minScore}">
          <button type="button" class="c-trigger" style="height:32px; font-size:12px;" onclick="toggleCSelect('unitsMinScore', event)">
            <span>Score ≥ ${unitsExplorerState.minScore.toFixed(1)}</span>
            <i data-lucide="chevron-down"></i>
          </button>
          <div class="c-menu" onclick="event.stopPropagation()">
            ${[0.1, 7.0, 8.0, 8.5, 9.0, 9.5, 10.0].map(s => `
              <div class="c-opt ${unitsExplorerState.minScore === s ? 'active' : ''}" data-val="${s}" onclick="pickCSelect('unitsMinScore','${s}',v=>updateUnitsExplorer('minScore',parseFloat(v)),'Score ≥ ${s.toFixed(1)}')">Score ≥ ${s.toFixed(1)}</div>
            `).join('')}
          </div>
        </div>

        <div class="c-select" data-cselect="unitsSort">
          <input type="hidden" value="${unitsExplorerState.sortBy}">
          <button type="button" class="c-trigger" style="height:32px; font-size:12px;" onclick="toggleCSelect('unitsSort', event)">
            <span>${unitsExplorerState.sortBy === 'score_asc' ? 'Lowest Score' : (unitsExplorerState.sortBy === 'title' ? 'Title A–Z' : 'Highest Score')}</span>
            <i data-lucide="chevron-down"></i>
          </button>
          <div class="c-menu right-align" onclick="event.stopPropagation()">
            <div class="c-opt ${unitsExplorerState.sortBy === 'score_desc' ? 'active' : ''}" data-val="score_desc" onclick="pickCSelect('unitsSort','score_desc',v=>updateUnitsExplorer('sortBy',v),'Highest Score')">Highest Score</div>
            <div class="c-opt ${unitsExplorerState.sortBy === 'score_asc' ? 'active' : ''}" data-val="score_asc" onclick="pickCSelect('unitsSort','score_asc',v=>updateUnitsExplorer('sortBy',v),'Lowest Score')">Lowest Score</div>
            <div class="c-opt ${unitsExplorerState.sortBy === 'title' ? 'active' : ''}" data-val="title" onclick="pickCSelect('unitsSort','title',v=>updateUnitsExplorer('sortBy',v),'Title A–Z')">Title A–Z</div>
          </div>
        </div>
      </div>

      ${pageItems.length ? `
        <div class="explorer-table-list">
          ${pageItems.map((u, idx) => {
            const st = getScoreColorStyle(u.score);
            return `
              <div class="explorer-row" onclick="openDetailModalAndJumpUnit('${u.entryId}', '${escapeHtml(u.fullLabel)}', '${escapeHtml(u.groupName)}', ${u.score})">
                <div class="explorer-row-left">
                  <span class="top-rank-num">#${startIdx + idx + 1}</span>
                  <div class="item-info">
                    <div class="item-title">${escapeHtml(u.entryTitle)}</div>
                    <div class="item-meta">${escapeHtml(u.category)} · ${escapeHtml(u.fullLabel)}</div>
                  </div>
                </div>
                <div class="explorer-row-right">
                  <span class="mini-unit-pill" style="background:${escapeHtml(st.bg)}; color:${escapeHtml(st.text)}; font-size:12px; padding:4px 9px;">
                    ${u.score.toFixed(1)}
                  </span>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="pagination-bar">
          <span class="muted">Page ${unitsExplorerState.page} of ${totalPages} (${filtered.length} matching units)</span>
          <div class="btn-row">
            <button type="button" class="btn btn-ghost btn-xs" ${unitsExplorerState.page <= 1 ? 'disabled' : ''} onclick="updateUnitsExplorer('page', ${unitsExplorerState.page - 1})">Previous</button>
            <button type="button" class="btn btn-ghost btn-xs" ${unitsExplorerState.page >= totalPages ? 'disabled' : ''} onclick="updateUnitsExplorer('page', ${unitsExplorerState.page + 1})">Next</button>
          </div>
        </div>
      ` : `<div class="stats-empty-box">No rated units match the active filters.</div>`}
    </div>
  `;
}

function updateUnitsExplorer(field, value) {
  unitsExplorerState[field] = value;
  if (field !== 'page') unitsExplorerState.page = 1;
  renderStats();
  refreshIcons();
}

function openDetailModalAndJumpUnit(entryId, fullLabel, groupName, score) {
  openDetailModal(entryId, 'graph', false);
  selectGraphUnitTile(fullLabel, groupName, score);
}

function renderStatsRankingsTab(container) {
  const fallbackCover = 'https://placehold.co/60x85/121215/3f3f46?text=?';
  const rated = allEntries.filter(e => sanitizeOverallRating(e.rating) !== null);

  const highestRated = [...rated]
    .sort((a, b) => (Number(b.rating) - Number(a.rating)) || (getEntryTotalUnits(b) - getEntryTotalUnits(a)))
    .slice(0, 10);

  const lowestRated = [...rated]
    .sort((a, b) => (Number(a.rating) - Number(b.rating)) || a.title.localeCompare(b.title))
    .slice(0, 10);

  const mostRewatched = [...allEntries]
    .filter(e => (e.rewatch || 0) > 0)
    .sort((a, b) => (b.rewatch - a.rewatch) || (Number(b.rating || 0) - Number(a.rating || 0)))
    .slice(0, 10);

  const groupRankings = [];
  allEntries.forEach(entry => {
    (entry.rating_groups || []).forEach(g => {
      const scores = (g.units || []).map(u => Number(u.score)).filter(s => s > 0);
      if (scores.length >= 2) {
        const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
        groupRankings.push({
          entryId: entry.id,
          entryTitle: entry.title,
          groupName: g.name,
          unitType: g.unit_type || 'Episode',
          unitCount: scores.length,
          mean
        });
      }
    });
  });
  groupRankings.sort((a, b) => (b.mean - a.mean) || (b.unitCount - a.unitCount));
  const topGroups = groupRankings.slice(0, 10);

  const renderEntryRankRows = (list, valueFormatter) => list.length ? `
    <div class="top-rated-list">
      ${list.map((item, idx) => `
        <div class="top-rated-row" onclick="openDetailModal('${item.id}')">
          <span class="top-rank-num">#${idx + 1}</span>
          <img class="top-rated-thumb" src="${escapeHtml(item.cover_url || fallbackCover)}" alt="" onerror="this.src='${fallbackCover}'">
          <div class="item-info">
            <div class="item-title">${escapeHtml(item.title)}</div>
            <div class="item-meta">${escapeHtml(item.tracks[0]?.category || 'Media')} · ${getEntryTotalUnits(item)} units</div>
          </div>
          <span class="unit-pill">${valueFormatter(item)}</span>
        </div>
      `).join('')}
    </div>
  ` : `<div class="stats-empty-box">Insufficient data for this ranking.</div>`;

  container.innerHTML = `
    <div class="stats-equal-row">
      <div class="stats-card">
        <div class="stats-card-top">
          <div class="stats-card-head">
            <h3>Highest Rated Entries</h3>
            <span class="unit-pill">Top ${highestRated.length}</span>
          </div>
          ${renderEntryRankRows(highestRated, it => `${it.rating}/10`)}
        </div>
      </div>

      <div class="stats-card">
        <div class="stats-card-top">
          <div class="stats-card-head">
            <h3>Lowest Rated Entries</h3>
            <span class="unit-pill">Bottom ${lowestRated.length}</span>
          </div>
          ${renderEntryRankRows(lowestRated, it => `${it.rating}/10`)}
        </div>
      </div>

      <div class="stats-card">
        <div class="stats-card-top">
          <div class="stats-card-head">
            <h3>Best Seasons, Volumes &amp; Arcs</h3>
            <span class="unit-pill">Top ${topGroups.length}</span>
          </div>
          ${topGroups.length ? `
            <div class="top-rated-list">
              ${topGroups.map((g, idx) => `
                <div class="top-rated-row" onclick="openDetailModal('${g.entryId}', 'graph')">
                  <span class="top-rank-num">#${idx + 1}</span>
                  <div class="item-info">
                    <div class="item-title">${escapeHtml(g.entryTitle)}</div>
                    <div class="item-meta">${escapeHtml(g.groupName)} · ${g.unitCount} ${escapeHtml(g.unitType)}s</div>
                  </div>
                  <span class="unit-pill">${g.mean.toFixed(2)}</span>
                </div>
              `).join('')}
            </div>
          ` : `<div class="stats-empty-box">Rate at least 2 units in a season/arc to rank groups.</div>`}
        </div>
      </div>

      <div class="stats-card">
        <div class="stats-card-top">
          <div class="stats-card-head">
            <h3>Most Rewatched / Reread</h3>
            <span class="unit-pill">Top ${mostRewatched.length}</span>
          </div>
          ${renderEntryRankRows(mostRewatched, it => `↻ ×${it.rewatch}`)}
        </div>
      </div>
    </div>
  `;
}

function computeWrappedSnapshot(period) {
  const entries = allEntries.filter(e => entryMatchesWrappedPeriod(e, period));
  const completed = entries.filter(e => getEntryStatusSet(e).has('completed')).length;
  const rated = entries.filter(e => sanitizeOverallRating(e.rating) !== null);
  const mean = rated.length
    ? (rated.reduce((s, e) => s + Number(e.rating), 0) / rated.length).toFixed(2)
    : '—';
  let units = 0;
  let mins = 0;
  entries.forEach(e => {
    (e.tracks || []).forEach(t => {
      if (period !== 'all') {
        const matchesTrackYear = (t.start_date && t.start_date.startsWith(period)) || (t.finish_date && t.finish_date.startsWith(period));
        if (!matchesTrackYear) return;
      }
      const p = Number(t.progress) || 0;
      units += p;
      mins += p * getMinutesPerUnit(t.category);
    });
  });
  return {
    total: entries.length,
    completed,
    mean,
    units,
    hours: Math.round(mins / 60)
  };
}

function renderStatsActivityAndWrappedTab(container) {
  const monthMap = {};
  allEntries.forEach(e => {
    (e.tracks || []).forEach(t => {
      const explicitDate = t.finish_date || t.start_date || '';
      if (/^\d{4}-\d{2}-\d{2}/.test(explicitDate)) {
        const ym = explicitDate.slice(0, 7);
        if (!monthMap[ym]) monthMap[ym] = { entriesSet: new Set(), units: 0 };
        monthMap[ym].entriesSet.add(e.id);
        monthMap[ym].units += (Number(t.progress) || 0);
      }
    });
  });

  const sortedMonths = Object.entries(monthMap)
    .sort((a, b) => b[0].localeCompare(a[0]));

  const periods = getAvailableWrappedPeriods();
  if (!periods.includes(wrappedPeriod)) wrappedPeriod = 'all';

  const snapA = computeWrappedSnapshot(wrappedPeriod);
  const snapB = wrappedComparePeriod !== 'none' ? computeWrappedSnapshot(wrappedComparePeriod) : null;

  const periodOptionsHtml = periods.map(p => {
    const lbl = p === 'all' ? 'All Time' : `Year ${p}`;
    return `<div class="c-opt ${wrappedPeriod === p ? 'active' : ''}" data-val="${p}" onclick="pickCSelect('wrappedPeriodSelect','${p}',onWrappedPeriodChange,'${lbl}')">${lbl}</div>`;
  }).join('');

  const compareOptionsHtml = [
    `<div class="c-opt ${wrappedComparePeriod === 'none' ? 'active' : ''}" data-val="none" onclick="pickCSelect('wrappedCompareSelect','none',onWrappedCompareChange,'No Comparison')">No Comparison</div>`,
    ...periods.filter(p => p !== wrappedPeriod).map(p => {
      const lbl = p === 'all' ? 'vs All Time' : `vs Year ${p}`;
      return `<div class="c-opt ${wrappedComparePeriod === p ? 'active' : ''}" data-val="${p}" onclick="pickCSelect('wrappedCompareSelect','${p}',onWrappedCompareChange,'${lbl}')">${lbl}</div>`;
    })
  ].join('');

  container.innerHTML = `
    <div class="wrapped-header-bar">
      <div class="wrapped-title-group">
        <i data-lucide="calendar-days"></i>
        <div>
          <h3>Archive Wrapped &amp; Period Comparison</h3>
          <p class="wrapped-sub-hint">Yearly filters strictly include entries with explicit Start or Finish dates</p>
        </div>
      </div>

      <div class="row-gap-sm">
        <div class="c-select" style="width:136px;" data-cselect="wrappedPeriodSelect">
          <input type="hidden" value="${wrappedPeriod}">
          <button type="button" class="c-trigger" onclick="toggleCSelect('wrappedPeriodSelect', event)">
            <span>${wrappedPeriod === 'all' ? 'All Time' : `Year ${wrappedPeriod}`}</span>
            <i data-lucide="chevron-down"></i>
          </button>
          <div class="c-menu right-align scrollable" onclick="event.stopPropagation()">${periodOptionsHtml}</div>
        </div>

        <div class="c-select" style="width:146px;" data-cselect="wrappedCompareSelect">
          <input type="hidden" value="${wrappedComparePeriod}">
          <button type="button" class="c-trigger" onclick="toggleCSelect('wrappedCompareSelect', event)">
            <span>${wrappedComparePeriod === 'none' ? 'No Comparison' : (wrappedComparePeriod === 'all' ? 'vs All Time' : `vs Year ${wrappedComparePeriod}`)}</span>
            <i data-lucide="chevron-down"></i>
          </button>
          <div class="c-menu right-align scrollable" onclick="event.stopPropagation()">${compareOptionsHtml}</div>
        </div>
      </div>
    </div>

    <div class="home-kpi-strip kpi-fill">
      <div class="stat-mini-card">
        <div class="stat-mini-val">${snapA.total}${snapB ? ` <span class="muted">/ ${snapB.total}</span>` : ''}</div>
        <div class="stat-mini-label">Entries Logged</div>
      </div>
      <div class="stat-mini-card">
        <div class="stat-mini-val">${snapA.completed}${snapB ? ` <span class="muted">/ ${snapB.completed}</span>` : ''}</div>
        <div class="stat-mini-label">Completed</div>
      </div>
      <div class="stat-mini-card">
        <div class="stat-mini-val">${snapA.mean}${snapB ? ` <span class="muted">/ ${snapB.mean}</span>` : ''}</div>
        <div class="stat-mini-label">Mean Rating</div>
      </div>
      <div class="stat-mini-card">
        <div class="stat-mini-val">${snapA.units.toLocaleString()}${snapB ? ` <span class="muted">/ ${snapB.units.toLocaleString()}</span>` : ''}</div>
        <div class="stat-mini-label">Total Units</div>
      </div>
      <div class="stat-mini-card">
        <div class="stat-mini-val">${snapA.hours.toLocaleString()}h${snapB ? ` <span class="muted">/ ${snapB.hours.toLocaleString()}h</span>` : ''}</div>
        <div class="stat-mini-label">Estimated Time</div>
      </div>
    </div>

    <div class="stats-card full-span">
      <div class="stats-card-head">
        <h3>Monthly Activity Timeline (Dated Entries Only)</h3>
        <span class="unit-pill">${sortedMonths.length} Dated Months</span>
      </div>
      ${sortedMonths.length ? `
        <div class="activity-calendar-grid">
          ${sortedMonths.map(([ym, info]) => `
            <div class="activity-month-cell">
              <span class="activity-month-label">${escapeHtml(ym)}</span>
              <span class="activity-month-val">${info.entriesSet.size} <span class="muted" style="font-size:11px;font-weight:500;">entries</span></span>
              <span class="muted">${info.units.toLocaleString()} units</span>
            </div>
          `).join('')}
        </div>
      ` : `<div class="stats-empty-box">No entries with explicit Start Date or Finish Date recorded yet.</div>`}
    </div>
  `;
}

function onWrappedPeriodChange(val) {
  wrappedPeriod = val;
  if (wrappedComparePeriod === val) wrappedComparePeriod = 'none';
  renderStats();
  refreshIcons();
}

function onWrappedCompareChange(val) {
  wrappedComparePeriod = val;
  renderStats();
  refreshIcons();
}

/* ============================================================================
   23. NOTES & POSTS
   ============================================================================ */
function parseNotePayload(rawContent) {
  const str = String(rawContent || '');
  const match = str.match(/^<!--ML_NOTE_META:(.*?)-->\s*([\s\S]*)$/);
  if (match) {
    try {
      const meta = JSON.parse(match[1]);
      return {
        category: meta.category || 'Journal',
        tags: Array.isArray(meta.tags) ? meta.tags : [],
        bodyHtml: match[2] || ''
      };
    } catch {}
  }
  return { category: 'Journal', tags: [], bodyHtml: str };
}

function serializeNotePayload(category, tags, bodyHtml) {
  const cleanTags = parseCsvList(tags);
  const metaJson = JSON.stringify({ category: category || 'Journal', tags: cleanTags });
  return `<!--ML_NOTE_META:${metaJson}-->${bodyHtml}`;
}

async function loadNotes() {
  const { data, error } = await db
    .from('notes')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    showToast(`Failed to load notes: ${error.message}`);
    return;
  }
  allNotes = data || [];
  const badge = document.getElementById('notes-badge');
  if (badge) badge.textContent = allNotes.length;

  renderNotes();
  if (activePage === 'home') renderHome();
}

function sanitizeNoteHtml(rawHtml) {
  const temp = document.createElement('div');
  temp.innerHTML = rawHtml || '';
  temp.querySelectorAll('script, style, iframe, object, embed').forEach(el => el.remove());
  temp.querySelectorAll('*').forEach(el => {
    Array.from(el.attributes).forEach(attr => {
      if (attr.name.startsWith('on')) el.removeAttribute(attr.name);
    });
  });
  return temp.innerHTML;
}

function stripHtmlToText(html) {
  const temp = document.createElement('div');
  temp.innerHTML = html || '';
  return temp.textContent || temp.innerText || '';
}

function renderNotesTagBar() {
  const bar = document.getElementById('notes-tag-bar');
  if (!bar) return;

  const tagSet = new Set();
  allNotes.forEach(n => {
    const parsed = parseNotePayload(n.content);
    parsed.tags.forEach(t => tagSet.add(t));
  });

  if (tagSet.size === 0) {
    bar.style.display = 'none';
    return;
  }

  bar.style.display = 'flex';
  const tags = ['all', ...Array.from(tagSet).sort((a, b) => a.localeCompare(b))];
  bar.innerHTML = tags.map(t => `
    <button type="button" class="quick-pill ${activeNoteTagFilter === t ? 'active' : ''}" onclick="setNoteTagFilter('${escapeHtml(t)}')">
      <span>${t === 'all' ? 'All Tags' : '#' + escapeHtml(t)}</span>
    </button>
  `).join('');
}

function setNoteTagFilter(tag) {
  activeNoteTagFilter = tag;
  renderNotes();
}

function renderNotes() {
  const container = document.getElementById('notes-container');
  if (!container) return;

  renderNotesTagBar();

  const search = (document.getElementById('note-search')?.value || '').toLowerCase().trim();
  const catFilter = document.getElementById('note-cat-filter')?.value || 'all';
  const sortOrder = document.getElementById('note-sort-order')?.value || 'newest';

  const filtered = allNotes
    .map(n => ({ raw: n, parsed: parseNotePayload(n.content) }))
    .filter(({ parsed }) => {
      const matchCat = catFilter === 'all' || parsed.category === catFilter;
      const matchTag = activeNoteTagFilter === 'all' || parsed.tags.some(t => t.toLowerCase() === activeNoteTagFilter.toLowerCase());
      const plain = stripHtmlToText(parsed.bodyHtml).toLowerCase();
      const tagStr = parsed.tags.join(' ').toLowerCase();
      const matchSearch = !search || plain.includes(search) || tagStr.includes(search) || parsed.category.toLowerCase().includes(search);
      return matchCat && matchTag && matchSearch;
    });

  filtered.sort((a, b) => {
    if (sortOrder === 'oldest') return new Date(a.raw.created_at || 0) - new Date(b.raw.created_at || 0);
    if (sortOrder === 'updated') return new Date(b.raw.updated_at || b.raw.created_at || 0) - new Date(a.raw.updated_at || a.raw.created_at || 0);
    return new Date(b.raw.created_at || 0) - new Date(a.raw.created_at || 0);
  });

  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-state"><p>${allNotes.length ? 'No notes match the current filter.' : 'No notes published yet.'}</p></div>`;
    return;
  }

  const fallbackAvatar = 'https://placehold.co/120x120/121215/52525b?text=+';
  const authorName = siteProfile.name || 'Archive';
  const avatarUrl = siteProfile.avatar_url || fallbackAvatar;

  container.innerHTML = filtered.map(({ raw: note, parsed }) => {
    const safeHtml = sanitizeNoteHtml(parsed.bodyHtml);
    return `
      <article class="post-card">
        <div class="post-header">
          <div class="post-author">
            <img class="post-avatar" src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(authorName)}">
            <div>
              <div class="post-author-name">${escapeHtml(authorName)}</div>
              <div class="post-date">${formatRelativeTime(note.created_at)}</div>
            </div>
          </div>
          <div class="row-gap-sm">
            <span class="note-cat-pill">${escapeHtml(parsed.category)}</span>
            ${currentUser ? `<button type="button" class="btn btn-ghost btn-xs" onclick="openNoteModal('${note.id}')">Edit</button>` : ''}
          </div>
        </div>
        ${parsed.tags.length ? `
          <div class="post-meta-badges">
            ${parsed.tags.map(t => `<span class="note-tag-pill">#${escapeHtml(t)}</span>`).join('')}
          </div>
        ` : ''}
        <div class="post-content" onclick="handleNoteBodyClick(event)">${safeHtml}</div>
      </article>
    `;
  }).join('');
}

function handleNoteBodyClick(event) {
  const chip = event.target.closest('.note-tag-chip');
  if (!chip) return;
  const mediaId = chip.dataset.mediaId;
  const openGraph = chip.dataset.openGraph === '1';
  if (mediaId) openDetailModal(mediaId, openGraph ? 'graph' : 'overview');
}

function openNoteModal(id = null) {
  if (!currentUser) return showToast('Sign in required.');
  const editor = document.getElementById('note-rich-editor');
  const noteIdInput = document.getElementById('note-id');
  const delBtn = document.getElementById('btn-delete-note');
  const titleEl = document.getElementById('note-modal-title');
  const tagsInput = document.getElementById('note-tags-input');

  noteMentionQueryStart = null;
  document.getElementById('note-mention-menu').style.display = 'none';

  if (id) {
    const note = allNotes.find(n => n.id === id);
    if (!note) return;
    const parsed = parseNotePayload(note.content);
    titleEl.textContent = 'Edit Note';
    noteIdInput.value = note.id;
    pickCSelect('noteCategory', parsed.category, null, parsed.category);
    tagsInput.value = parsed.tags.join(', ');
    editor.innerHTML = sanitizeNoteHtml(parsed.bodyHtml);
    delBtn.style.display = 'inline-flex';
  } else {
    titleEl.textContent = 'New Note';
    noteIdInput.value = '';
    pickCSelect('noteCategory', 'Journal', null, 'Journal');
    tagsInput.value = '';
    editor.innerHTML = '';
    delBtn.style.display = 'none';
  }

  document.getElementById('note-modal').classList.add('active');
  syncModalScrollLock();
  refreshIcons();
  setTimeout(() => editor.focus(), 50);
}

function closeNoteModal() {
  document.getElementById('note-modal').classList.remove('active');
  syncModalScrollLock();
}

function execNoteCmd(cmd) {
  const editor = document.getElementById('note-rich-editor');
  editor.focus();
  document.execCommand(cmd, false, null);
}

function insertNoteQuote() {
  const editor = document.getElementById('note-rich-editor');
  editor.focus();
  document.execCommand('formatBlock', false, 'blockquote');
}

function insertImageIntoNoteEditor(url) {
  const editor = document.getElementById('note-rich-editor');
  editor.focus();
  const html = `<img src="${escapeHtml(url)}" class="note-embedded-img" alt="Attached image"><p><br></p>`;
  document.execCommand('insertHTML', false, html);
}

async function uploadNoteImageFile(fileInput) {
  const url = await uploadImageFile(fileInput, null, 'notes', null);
  if (url) insertImageIntoNoteEditor(url);
}

function openNoteImageUrlPrompt() {
  openUrlModal('', 'NOTE_EDITOR_INSERT', 'Insert Image URL');
}

let noteSavedRange = null;

function mediaLinkRowHtml(item, inline = false) {
  const cover = item.cover_url || 'https://placehold.co/72x104/121215/3f3f46?text=?';
  const cats = [...new Set((item.tracks || []).map(t => t.category))].join(' / ');
  const rating = item.rating ? ` · ${item.rating}/10` : '';
  const hasGraph = hasUnitRatings(item);
  return `
    <div class="media-link-item">
      <img class="media-link-thumb" src="${escapeHtml(cover)}" alt="" onerror="this.src='https://placehold.co/72x104/121215/3f3f46?text=?'">
      <div class="media-link-info">
        <span class="media-link-title">${escapeHtml(item.title)}</span>
        <span class="media-link-sub">${escapeHtml(cats)}${rating}</span>
      </div>
      <div class="media-link-actions">
        <button type="button" class="btn btn-ghost btn-xs" onmousedown="event.preventDefault()" onclick="${inline ? 'insertMediaMentionChip' : 'pickMediaLink'}('${item.id}', false)">Entry</button>
        ${hasGraph ? `<button type="button" class="btn btn-primary btn-xs" onmousedown="event.preventDefault()" onclick="${inline ? 'insertMediaMentionChip' : 'pickMediaLink'}('${item.id}', true)">Graph</button>` : ''}
      </div>
    </div>
  `;
}

function openMediaLinkPicker(event) {
  if (event) event.stopPropagation();
  const editor = document.getElementById('note-rich-editor');
  const sel = window.getSelection();
  noteSavedRange = (sel && sel.rangeCount && editor.contains(sel.anchorNode)) ? sel.getRangeAt(0).cloneRange() : null;

  const search = document.getElementById('media-link-search');
  search.value = '';
  renderMediaLinkList();
  document.getElementById('media-link-modal').classList.add('active');
  syncModalScrollLock();
  refreshIcons();
}

function closeMediaLinkPicker() {
  document.getElementById('media-link-modal').classList.remove('active');
  syncModalScrollLock();
}

function renderMediaLinkList() {
  const list = document.getElementById('media-link-list');
  if (!list) return;
  const q = (document.getElementById('media-link-search')?.value || '').trim().toLowerCase();
  const items = allEntries
    .filter(e => !q || e.title.toLowerCase().includes(q) || (e.alt_titles || []).some(a => String(a).toLowerCase().includes(q)))
    .sort((a, b) => new Date(b.updated_at || 0) - new Date(a.updated_at || 0))
    .slice(0, 60);

  list.innerHTML = items.length
    ? items.map(mediaLinkRowHtml).join('')
    : `<div class="stats-empty-box"><span>${allEntries.length ? 'No entries match your search.' : 'Your library is empty.'}</span></div>`;
}

function pickMediaLink(mediaId, openGraph) {
  closeMediaLinkPicker();
  const editor = document.getElementById('note-rich-editor');
  editor.focus();
  const sel = window.getSelection();
  sel.removeAllRanges();
  if (noteSavedRange) {
    sel.addRange(noteSavedRange);
  } else {
    const r = document.createRange();
    r.selectNodeContents(editor);
    r.collapse(false);
    sel.addRange(r);
  }
  noteMentionQueryStart = null;
  insertMediaMentionChip(mediaId, openGraph);
  noteSavedRange = null;
}

function handleNoteEditorInput() {
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount) return;
  const range = sel.getRangeAt(0);
  const node = range.startContainer;
  if (node.nodeType !== Node.TEXT_NODE) {
    document.getElementById('note-mention-menu').style.display = 'none';
    return;
  }

  const textBefore = node.textContent.slice(0, range.startOffset);
  const match = textBefore.match(/(?:^|\s)@([^\s@]*)$/);
  if (!match) {
    document.getElementById('note-mention-menu').style.display = 'none';
    noteMentionQueryStart = null;
    return;
  }

  const query = match[1].toLowerCase();
  noteMentionQueryStart = range.startOffset - match[1].length - 1;
  renderNoteMentionDropdown(query);
}

function handleNoteEditorKeydown(event) {
  const menu = document.getElementById('note-mention-menu');
  if (menu.style.display === 'block' && event.key === 'Escape') {
    event.preventDefault();
    menu.style.display = 'none';
  }
}

function renderNoteMentionDropdown(query) {
  const menu = document.getElementById('note-mention-menu');
  const matches = allEntries.filter(e => !query || e.title.toLowerCase().includes(query)).slice(0, 6);

  if (!matches.length) {
    menu.style.display = 'none';
    return;
  }

  menu.innerHTML = matches.map(m => mediaLinkRowHtml(m, true)).join('');
  menu.style.display = 'block';
}

function insertMediaMentionChip(mediaId, openGraph = false) {
  const item = allEntries.find(e => e.id === mediaId);
  const menu = document.getElementById('note-mention-menu');
  const editor = document.getElementById('note-rich-editor');
  if (!item) return;

  const sel = window.getSelection();
  if (sel && sel.rangeCount) {
    const range = sel.getRangeAt(0);
    const node = range.startContainer;
    if (node.nodeType === Node.TEXT_NODE && noteMentionQueryStart !== null && noteMentionQueryStart >= 0) {
      range.setStart(node, noteMentionQueryStart);
      range.deleteContents();
    }
  }

  const chipLabel = openGraph ? `@${item.title} [Graph]` : `@${item.title}`;
  const chipHtml = `<span class="note-tag-chip ${openGraph ? 'is-graph' : ''}" contenteditable="false" data-media-id="${escapeHtml(item.id)}" data-open-graph="${openGraph ? '1' : '0'}">${escapeHtml(chipLabel)}</span>&nbsp;`;

  editor.focus();
  document.execCommand('insertHTML', false, chipHtml);
  menu.style.display = 'none';
  noteMentionQueryStart = null;
}

async function saveNote(e) {
  e.preventDefault();
  if (!currentUser) return showToast('Sign in required.');

  const id = document.getElementById('note-id').value;
  const editor = document.getElementById('note-rich-editor');
  const category = document.getElementById('note-category').value || 'Journal';
  const tagsRaw = document.getElementById('note-tags-input').value;
  const bodyHtml = sanitizeNoteHtml(editor.innerHTML).trim();
  const plainText = stripHtmlToText(bodyHtml).trim();
  const hasImage = bodyHtml.includes('<img');

  if (!plainText && !hasImage) return showToast('Write text or attach an image first.');

  const packedContent = serializeNotePayload(category, tagsRaw, bodyHtml);

  const btn = document.getElementById('btn-publish-note');
  btn.disabled = true;
  btn.textContent = 'Saving...';

  let error;
  if (id) {
    ({ error } = await db.from('notes').update({
      content: packedContent,
      updated_at: new Date().toISOString()
    }).eq('id', id));
    if (error && error.message.includes('updated_at')) {
      ({ error } = await db.from('notes').update({ content: packedContent }).eq('id', id));
    }
  } else {
    ({ error } = await db.from('notes').insert([{ content: packedContent }]));
  }

  btn.disabled = false;
  btn.textContent = 'Save Note';

  if (error) {
    showToast(`Failed to save note: ${error.message}`);
  } else {
    closeNoteModal();
    await loadNotes();
    showToast(id ? 'Note updated.' : 'Note published.');
  }
}

async function deleteNote() {
  if (!currentUser) return;
  const id = document.getElementById('note-id').value;
  if (!id) return;

  const { error } = await db.from('notes').delete().eq('id', id);
  if (error) {
    showToast(`Failed to delete note: ${error.message}`);
  } else {
    closeNoteModal();
    await loadNotes();
    showToast('Note deleted.');
  }
}

/* ============================================================================
   24. DATA EXPORT & IMPORT
   ============================================================================ */
function exportBackup() {
  const backup = {
    exported_at: new Date().toISOString(),
    profile: siteProfile,
    preferences: userPreferences,
    entries: allEntries,
    notes: allNotes
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `medialist-backup-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Backup exported.');
}

async function importBackup(fileInput) {
  if (!currentUser) return showToast('Sign in required.');
  const file = fileInput.files?.[0];
  if (!file) return;

  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const items = Array.isArray(parsed) ? parsed : (parsed.entries || []);
    if (!items.length) return showToast('No entries found in JSON.');

    const cleanRows = items.map(e => {
      const normalized = normalizeEntry(e);
      return {
        title: normalized.title,
        category: normalized.category || 'Anime',
        status: getEntryPrimaryStatus(normalized),
        progress: getEntryTotalUnits(normalized),
        total_units: sanitizeTotalUnits(normalized.tracks?.[0]?.total_units),
        unit_label: normalized.tracks?.[0]?.unit_label || 'Episode',
        rating: sanitizeOverallRating(normalized.rating),
        cover_url: normalized.cover_url || null,
        metadata_json: {
          tracks: normalized.tracks,
          rating_groups: normalized.rating_groups,
          rewatch: normalized.rewatch || 0,
          alt_titles: normalized.alt_titles || [],
          genres: normalized.genres || [],
          tags: normalized.tags || [],
          review: normalized.review || '',
          personal_notes: normalized.personal_notes || ''
        }
      };
    });

    const { error } = await db.from('media_logs').insert(cleanRows);
    if (error) {
      showToast(`Import failed: ${error.message}`);
    } else {
      await loadMedia();
      showToast(`Imported ${cleanRows.length} entries.`);
    }
  } catch {
    showToast('Invalid JSON file.');
  } finally {
    fileInput.value = '';
  }
}

/* ============================================================================
   25. GROQ AI ASSISTANT — TOKEN-EFFICIENT ARCHIVE CONTEXT
   ============================================================================ */
const AI_BUDGET_STORAGE = 'ml_ai_budget_v1';
const AI_USAGE_STORAGE = 'ml_ai_usage_v1';
const AI_LENGTH_STORAGE = 'ml_ai_length_v1';
const AI_DEFAULT_BUDGET = 100000;
const AI_LENGTH_PRESETS = {
  short: { label: 'Short', tokens: 450 },
  normal: { label: 'Normal', tokens: 900 },
  long: { label: 'Long', tokens: 1500 }
};
const AI_SUGGESTIONS = [
  { icon: 'star', title: 'Recommendations', hint: 'Based on your 9 and 10 ratings', prompt: 'Recommend new titles based on my 9/10 and 10/10 entries' },
  { icon: 'flame', title: 'Analyze streaks', hint: 'Rating spread and high runs', prompt: 'Analyze my rating distribution and 9+ episode streaks' },
  { icon: 'list-checks', title: 'Backlog check', hint: 'What you are watching or reading', prompt: 'Summarize my currently watching and reading backlog' },
  { icon: 'notebook-pen', title: 'Draft a note', hint: 'From your recent completions', prompt: 'Draft a short journal note about my recent completions' }
];

let aiLiveLimits = null;
let aiUsageExpanded = false;

function fmtNum(n) {
  return (Number(n) || 0).toLocaleString();
}

function getAiBudget() {
  const raw = localStorage.getItem(AI_BUDGET_STORAGE);
  if (raw === null || raw === '') return AI_DEFAULT_BUDGET;
  const n = parseInt(raw, 10);
  return Number.isFinite(n) && n >= 0 ? n : AI_DEFAULT_BUDGET;
}

function getAiReplyMode() {
  const m = localStorage.getItem(AI_LENGTH_STORAGE);
  return AI_LENGTH_PRESETS[m] ? m : 'normal';
}

function setAiReplyMode(mode) {
  if (!AI_LENGTH_PRESETS[mode]) return;
  localStorage.setItem(AI_LENGTH_STORAGE, mode);
  pickCSelect('groqLength', mode, null, AI_LENGTH_PRESETS[mode].label);
  renderAiUsageCard();
}

function loadAiUsage() {
  const today = todayLocalISO();
  try {
    const u = JSON.parse(localStorage.getItem(AI_USAGE_STORAGE) || 'null');
    if (u && u.day === today) return u;
  } catch {}
  return { day: today, tokens: 0, prompt: 0, completion: 0, requests: 0 };
}

function addAiUsage(usage) {
  const u = loadAiUsage();
  u.requests += 1;
  if (usage) {
    u.prompt += usage.prompt;
    u.completion += usage.completion;
    u.tokens += usage.total;
  }
  try { localStorage.setItem(AI_USAGE_STORAGE, JSON.stringify(u)); } catch {}
}

function captureAiRateHeaders(res) {
  const num = name => {
    const v = res.headers.get(name);
    return v === null || v === '' ? null : Number(v);
  };
  const live = {
    remTok: num('x-ratelimit-remaining-tokens'),
    limTok: num('x-ratelimit-limit-tokens'),
    remReq: num('x-ratelimit-remaining-requests'),
    limReq: num('x-ratelimit-limit-requests')
  };
  if (Object.values(live).some(v => v !== null && Number.isFinite(v))) aiLiveLimits = live;
}

function toggleAiUsageDetails() {
  aiUsageExpanded = !aiUsageExpanded;
  renderAiUsageCard();
}

function renderAiUsageCard() {
  const el = document.getElementById('ai-usage-card');
  if (!el) return;
  const u = loadAiUsage();
  const budget = getAiBudget();
  const pct = budget > 0 ? Math.min(100, (u.tokens / budget) * 100) : 0;
  const level = budget > 0 ? (pct >= 100 ? 'full' : (pct >= 80 ? 'high' : 'ok')) : 'ok';
  const live = aiLiveLimits;
  const mode = getAiReplyMode();
  const dash = '–';

  const stats = [
    [fmtNum(u.requests), 'Requests today'],
    [budget > 0 ? fmtNum(Math.max(0, budget - u.tokens)) : dash, 'Budget left'],
    [fmtNum(u.prompt), 'Input tokens'],
    [fmtNum(u.completion), 'Output tokens'],
    [live && live.remTok !== null ? fmtNum(live.remTok) : dash, 'Left this minute'],
    [live && live.remReq !== null ? fmtNum(live.remReq) : dash, 'Requests left']
  ];

  el.innerHTML = `
    <button type="button" class="ai-usage-toggle" onclick="toggleAiUsageDetails()" aria-expanded="${aiUsageExpanded}">
      <span class="ai-usage-title"><i data-lucide="gauge"></i><span>Token usage today</span></span>
      <span class="ai-usage-figures">${fmtNum(u.tokens)}${budget > 0 ? ` / ${fmtNum(budget)}` : ' · no limit'}</span>
      <i data-lucide="${aiUsageExpanded ? 'chevron-up' : 'chevron-down'}"></i>
    </button>
    <div class="ai-meter"><div class="ai-meter-fill ${level}" style="width:${pct}%;"></div></div>
    ${aiUsageExpanded ? `
      <div class="ai-usage-grid">
        ${stats.map(([v, l]) => `<div class="ai-usage-stat"><strong>${v}</strong><span>${l}</span></div>`).join('')}
      </div>
      <div class="ai-length-row" role="group" aria-label="Reply length">
        ${Object.entries(AI_LENGTH_PRESETS).map(([k, p]) =>
          `<button type="button" class="ai-length-btn ${k === mode ? 'active' : ''}" onclick="setAiReplyMode('${k}')">${p.label} · ${fmtNum(p.tokens)}</button>`
        ).join('')}
      </div>
    ` : ''}
  `;
  refreshIcons();
}

function copyAiMessage(idx) {
  const msg = aiMessages[idx];
  if (!msg || !msg.text) return;
  const done = () => showToast('Copied.');
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(msg.text).then(done).catch(() => showToast('Copy failed.'));
  else showToast('Copy not supported here.');
}

function getGroqApiKey() {
  return (localStorage.getItem(GROQ_KEY_STORAGE) || '').trim();
}

function getPreferredGroqModel() {
  return localStorage.getItem(GROQ_MODEL_STORAGE) || 'auto';
}

function initGroqUiState() {
  const key = getGroqApiKey();
  const model = getPreferredGroqModel();
  const keyInput = document.getElementById('set-groq-key');
  const statusPill = document.getElementById('groq-key-status');
  const subtitle = document.getElementById('ai-model-subtitle');
  const budgetInput = document.getElementById('set-ai-budget');

  if (keyInput && key) keyInput.value = key;
  if (budgetInput) budgetInput.value = getAiBudget();
  if (statusPill) statusPill.textContent = key ? 'Configured' : 'Not Set';
  if (subtitle) {
    subtitle.textContent = key
      ? `${model === 'auto' ? 'Auto Model' : model} · Ready`
      : 'API Key Not Configured';
  }
  pickCSelect('groqModel', model, null, model === 'auto' ? 'Auto (Best Available)' : model);
  const mode = getAiReplyMode();
  pickCSelect('groqLength', mode, null, AI_LENGTH_PRESETS[mode].label);
}

function saveGroqSettings() {
  const keyVal = (document.getElementById('set-groq-key')?.value || '').trim();
  const modelVal = document.getElementById('set-groq-model')?.value || 'auto';
  const lengthVal = document.getElementById('set-groq-length')?.value || 'normal';
  const budgetRaw = parseInt(document.getElementById('set-ai-budget')?.value, 10);
  if (keyVal) localStorage.setItem(GROQ_KEY_STORAGE, keyVal);
  else localStorage.removeItem(GROQ_KEY_STORAGE);
  localStorage.setItem(GROQ_MODEL_STORAGE, modelVal);
  if (AI_LENGTH_PRESETS[lengthVal]) localStorage.setItem(AI_LENGTH_STORAGE, lengthVal);
  localStorage.setItem(AI_BUDGET_STORAGE, String(Number.isFinite(budgetRaw) && budgetRaw >= 0 ? budgetRaw : AI_DEFAULT_BUDGET));
  initGroqUiState();
  renderAiChat();
  showToast('Groq AI settings saved locally.');
}

function clearGroqSettings() {
  localStorage.removeItem(GROQ_KEY_STORAGE);
  localStorage.setItem(GROQ_MODEL_STORAGE, 'auto');
  const keyInput = document.getElementById('set-groq-key');
  if (keyInput) keyInput.value = '';
  initGroqUiState();
  renderAiChat();
  showToast('Groq API key removed.');
}

function autoResizeAiInput(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 110) + 'px';
}

function handleAiKeydown(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    handleAiSubmit(e);
  }
}

function useQuickPrompt(text) {
  const input = document.getElementById('ai-prompt-input');
  if (!input) return;
  input.value = text;
  autoResizeAiInput(input);
  handleAiSubmit(new Event('submit'));
}

function clearAiChat() {
  aiMessages = [];
  renderAiChat();
}

function buildTokenEfficientArchiveContext(userQuery = '') {
  const qLower = userQuery.toLowerCase();

  const rated = allEntries.filter(e => e.rating !== null);
  const mean = rated.length ? (rated.reduce((s, e) => s + e.rating, 0) / rated.length).toFixed(2) : 'N/A';

  const indexLines = allEntries.map(e => {
    const trkSummary = e.tracks.map(t => {
      const tot = sanitizeTotalUnits(t.total_units);
      return `${t.category}:${t.status}(${t.progress}${tot ? '/' + tot : ''})`;
    }).join('+');
    const sc = e.rating ? `${e.rating}/10` : '-';
    const gen = (e.genres || []).slice(0, 3).join(',');
    const grpInfo = (e.rating_groups || []).length
      ? `|G:${e.rating_groups.map(g => {
          const uScores = (g.units || []).map(u => u.score).filter(Boolean);
          const gAvg = uScores.length ? (uScores.reduce((a, b) => a + b, 0) / uScores.length).toFixed(1) : '-';
          return `${g.name}[${g.unit_type || 'Episode'}](${gAvg})`;
        }).join(',')}`
      : '';
    return `${e.id}|${e.title}|${trkSummary}|R:${sc}${gen ? '|T:' + gen : ''}${grpInfo}`;
  });

  let packedCatalog = '';
  let includedCount = 0;
  for (const line of indexLines) {
    if (packedCatalog.length + line.length > 11500) break;
    packedCatalog += line + '\n';
    includedCount++;
  }

  const mentionedDetails = allEntries
    .filter(e => qLower.length >= 3 && e.title.toLowerCase().split(/\s+/).some(w => w.length >= 4 && qLower.includes(w)))
    .slice(0, 5)
    .map(e => ({
      id: e.id,
      title: e.title,
      rating: e.rating,
      rewatch: e.rewatch,
      review: e.review ? e.review.slice(0, 200) : '',
      groups: e.rating_groups.map(g => ({
        name: g.name,
        unit_type: g.unit_type || 'Episode',
        units: (g.units || []).map(u => `${u.num}:${u.score}`).join(',')
      }))
    }));

  return `SUMMARY: total=${allEntries.length}, shown=${includedCount}, rated=${rated.length}, mean=${mean}, can_edit=${Boolean(currentUser)}
CATALOG (id|title|tracks|rating|genres|groups):
${packedCatalog}${mentionedDetails.length ? `\nMATCHED_DETAILS:\n${JSON.stringify(mentionedDetails)}` : ''}`;
}

async function resolveActiveGroqModel(apiKey) {
  const preferred = getPreferredGroqModel();
  if (preferred && preferred !== 'auto') return preferred;

  try {
    const res = await fetch(GROQ_MODELS_URL, {
      headers: { Authorization: `Bearer ${apiKey}` }
    });
    if (res.ok) {
      const data = await res.json();
      const ids = (data.data || []).map(m => m.id);
      for (const candidate of FALLBACK_GROQ_MODELS) {
        if (ids.includes(candidate)) return candidate;
      }
      const chatCandidate = ids.find(id => !id.includes('whisper') && !id.includes('guard') && !id.includes('tts'));
      if (chatCandidate) return chatCandidate;
    }
  } catch {}
  return FALLBACK_GROQ_MODELS[0];
}

function extractAiActionProposal(rawText) {
  const match = rawText.match(/```json\s*([\s\S]*?)```/i);
  if (!match) return { cleanText: rawText.trim(), proposal: null };

  const cleanText = rawText.replace(match[0], '').trim();
  try {
    const parsed = JSON.parse(match[1]);
    if (parsed && Array.isArray(parsed.operations) && parsed.operations.length > 0) {
      return { cleanText, proposal: parsed };
    }
  } catch {}
  return { cleanText, proposal: null };
}

function renderAiChat() {
  const feed = document.getElementById('ai-chat-feed');
  renderAiUsageCard();
  if (!feed) return;

  const hasKey = Boolean(getGroqApiKey());

  if (aiMessages.length === 0) {
    feed.innerHTML = `
      <div class="ai-welcome">
        <div class="ai-welcome-icon"><i data-lucide="sparkles"></i></div>
        <h3>${hasKey ? 'What do you want to explore?' : 'Connect Groq to start'}</h3>
        <p class="muted">${hasKey
          ? `Ask about your ${allEntries.length} entries, get recommendations, or prepare batch updates.`
          : 'Add your Groq API key in Settings to chat with your archive.'}</p>
        ${hasKey ? `
          <div class="ai-suggest-grid">
            ${AI_SUGGESTIONS.map((s, i) => `
              <button type="button" class="ai-suggest-card" onclick="useQuickPrompt(AI_SUGGESTIONS[${i}].prompt)">
                <i data-lucide="${s.icon}"></i>
                <strong>${escapeHtml(s.title)}</strong>
                <span>${escapeHtml(s.hint)}</span>
              </button>
            `).join('')}
          </div>
        ` : `<button type="button" class="btn btn-primary btn-sm" onclick="switchPage('settings'); switchSettingsTab('account');">Open settings</button>`}
      </div>
    `;
    refreshIcons();
    return;
  }

  feed.innerHTML = aiMessages.map((msg, idx) => {
    if (msg.role === 'user') {
      return `
        <div class="ai-msg user">
          <span class="ai-sender-tag">You</span>
          <div class="ai-bubble">${escapeHtml(msg.text)}</div>
        </div>
      `;
    }

    let actionCardHtml = '';
    if (msg.proposal && Array.isArray(msg.proposal.operations)) {
      const opsHtml = msg.proposal.operations.map(op => {
        if (op.type === 'create_entry') {
          return `<div class="ai-action-item"><strong>Add: ${escapeHtml(op.title)}</strong><span>${escapeHtml(op.category || 'Anime')} · ${escapeHtml(STATUS_LABELS[op.status] || op.status || 'planned')}</span></div>`;
        }
        if (op.type === 'update_entry') {
          return `<div class="ai-action-item"><strong>Update: ${escapeHtml(op.title || op.id)}</strong><span>${escapeHtml(op.summary || 'Modify fields')}</span></div>`;
        }
        if (op.type === 'delete_entry') {
          return `<div class="ai-action-item"><strong>Delete: ${escapeHtml(op.title || op.id)}</strong><span>Remove permanently</span></div>`;
        }
        return `<div class="ai-action-item"><strong>${escapeHtml(op.type)}</strong></div>`;
      }).join('');

      let footerHtml = '';
      if (msg.proposalState === 'applied') footerHtml = `<span class="status-pill">Applied</span>`;
      else if (msg.proposalState === 'dismissed') footerHtml = `<span class="muted">Dismissed</span>`;
      else if (!currentUser) footerHtml = `<span class="muted">Sign in to apply changes</span>`;
      else {
        footerHtml = `
          <button type="button" class="btn btn-ghost btn-xs" onclick="dismissAiProposal(${idx})">Dismiss</button>
          <button type="button" class="btn btn-primary btn-xs" onclick="applyAiProposal(${idx})">Apply Changes</button>
        `;
      }

      actionCardHtml = `
        <div class="ai-action-card">
          <div class="ai-action-head"><span>Proposed Archive Changes (${msg.proposal.operations.length})</span></div>
          <div class="ai-action-list">${opsHtml}</div>
          <div class="ai-action-footer">${footerHtml}</div>
        </div>
      `;
    }

    const u = msg.usage;
    const chips = [];
    if (u) {
      chips.push(`<span title="Tokens sent">In ${fmtNum(u.prompt)}</span>`);
      chips.push(`<span title="Tokens generated">Out ${fmtNum(u.completion)}</span>`);
      chips.push(`<span title="Tokens used by this reply">Total ${fmtNum(u.total)}</span>`);
    }
    if (msg.ms) chips.push(`<span>${(msg.ms / 1000).toFixed(1)}s</span>`);
    const copyBtn = msg.text && !msg.isError
      ? `<button type="button" class="ai-copy-btn" onclick="copyAiMessage(${idx})" title="Copy reply" aria-label="Copy reply"><i data-lucide="copy"></i></button>`
      : '';
    const metaHtml = (chips.length || copyBtn) ? `<div class="ai-msg-meta">${chips.join('')}${copyBtn}</div>` : '';

    return `
      <div class="ai-msg assistant">
        <span class="ai-sender-tag">${escapeHtml(msg.modelLabel || 'Assistant')}</span>
        ${msg.text ? `<div class="ai-bubble ${msg.isError ? 'error' : ''}">${escapeHtml(msg.text)}</div>` : ''}
        ${actionCardHtml}
        ${metaHtml}
      </div>
    `;
  }).join('');

  if (aiIsGenerating) {
    feed.innerHTML += `
      <div class="ai-msg assistant">
        <span class="ai-sender-tag">Assistant</span>
        <div class="ai-bubble"><span class="ai-typing"><i></i><i></i><i></i></span></div>
      </div>
    `;
  }

  refreshIcons();
  feed.scrollTop = feed.scrollHeight;
}

async function handleAiSubmit(e) {
  e.preventDefault();
  if (aiIsGenerating) return;

  const input = document.getElementById('ai-prompt-input');
  const promptText = (input?.value || '').trim();
  if (!promptText) return;

  const apiKey = getGroqApiKey();
  if (!apiKey) {
    showToast('Add your Groq API key in Settings → Account & AI first.');
    return;
  }

  const budget = getAiBudget();
  if (budget > 0 && loadAiUsage().tokens >= budget) {
    aiMessages.push({ role: 'user', text: promptText });
    aiMessages.push({
      role: 'assistant',
      isError: true,
      text: `Daily token budget reached (${fmtNum(budget)} tokens). Raise it in Settings → Account & AI, or try again tomorrow.`
    });
    input.value = '';
    input.style.height = 'auto';
    renderAiChat();
    return;
  }

  aiMessages.push({ role: 'user', text: promptText });
  input.value = '';
  input.style.height = 'auto';
  aiIsGenerating = true;
  document.getElementById('btn-ai-send').disabled = true;
  renderAiChat();

  const startedAt = performance.now();

  try {
    const modelId = await resolveActiveGroqModel(apiKey);
    const subtitle = document.getElementById('ai-model-subtitle');
    if (subtitle) subtitle.textContent = `${modelId} · Active`;

    const systemInstruction = `You are a concise personal media archive assistant.
Overall ratings are integers 1-10 (1=Slop, 5=Average, 7=Good, 8=Great, 9=Phenomenal, 10=Masterpiece).
Only if the user explicitly asks to add, edit, or delete archive entries, append ONE \`\`\`json block at the end:
{"operations":[{"type":"create_entry|update_entry|delete_entry","id":"...","title":"...","category":"Anime","status":"ongoing|completed|planned|on_hold|dropped","progress":0,"total_units":12,"rating":8,"summary":"...","updates":{"status":"completed","rating":9,"rewatch":1}}]}

${buildTokenEfficientArchiveContext(promptText)}`;

    const historyPayload = [
      { role: 'system', content: systemInstruction },
      ...aiMessages
        .filter(m => !m.isError)
        .slice(-4)
        .map(m => ({ role: m.role, content: (m.text || '').slice(0, 800) }))
    ];

    const res = await fetch(GROQ_CHAT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: modelId,
        messages: historyPayload,
        temperature: 0.45,
        max_tokens: AI_LENGTH_PRESETS[getAiReplyMode()].tokens
      })
    });

    captureAiRateHeaders(res);

    let data = {};
    try { data = await res.json(); } catch {}
    if (!res.ok) {
      const err = new Error(data.error?.message || `HTTP ${res.status}`);
      err.status = res.status;
      err.retryAfter = res.headers.get('retry-after');
      throw err;
    }

    const rawReply = data.choices?.[0]?.message?.content || 'No response received.';
    const { cleanText, proposal } = extractAiActionProposal(rawReply);

    const p = Number(data.usage?.prompt_tokens) || 0;
    const c = Number(data.usage?.completion_tokens) || 0;
    const usage = data.usage ? { prompt: p, completion: c, total: Number(data.usage.total_tokens) || (p + c) } : null;
    addAiUsage(usage);

    aiMessages.push({
      role: 'assistant',
      text: cleanText,
      proposal,
      proposalState: 'pending',
      modelLabel: modelId,
      usage,
      ms: performance.now() - startedAt
    });
  } catch (err) {
    const wait = err.retryAfter ? ` Try again in ${err.retryAfter}s.` : '';
    aiMessages.push({
      role: 'assistant',
      isError: true,
      text: err.status === 429
        ? `Groq rate limit reached.${wait} ${err.message}`.trim()
        : `Error: ${err.message}`
    });
  } finally {
    aiIsGenerating = false;
    document.getElementById('btn-ai-send').disabled = false;
    renderAiChat();
  }
}

function dismissAiProposal(msgIdx) {
  if (aiMessages[msgIdx]) {
    aiMessages[msgIdx].proposalState = 'dismissed';
    renderAiChat();
  }
}

async function applyAiProposal(msgIdx) {
  if (!currentUser) return showToast('Sign in required.');
  const msg = aiMessages[msgIdx];
  if (!msg?.proposal?.operations) return;

  try {
    for (const op of msg.proposal.operations) {
      if (op.type === 'create_entry' && op.title) {
        const cat = FORMAT_CATEGORIES.includes(op.category) ? op.category : 'Anime';
        const st = STATUS_LABELS[op.status] ? op.status : 'planned';
        const prog = Math.max(0, parseInt(op.progress, 10) || 0);
        const tot = sanitizeTotalUnits(op.total_units);
        const uLabel = getDefaultUnitLabel(cat);
        const rVal = sanitizeOverallRating(op.rating);

        const { error } = await db.from('media_logs').insert([{
          title: op.title.trim(),
          category: cat,
          status: st,
          progress: prog,
          total_units: tot,
          unit_label: uLabel,
          rating: rVal,
          metadata_json: {
            tracks: [{ category: cat, status: st, progress: prog, total_units: tot, unit_label: uLabel, start_date: '', finish_date: '' }],
            rating_groups: [],
            rewatch: 0
          },
          updated_at: new Date().toISOString()
        }]);
        if (error) throw error;
      } else if (op.type === 'update_entry') {
        const target = allEntries.find(e => e.id === op.id || e.title.toLowerCase() === String(op.title || '').toLowerCase());
        if (!target) continue;

        const upd = op.updates || op;
        const tracks = JSON.parse(JSON.stringify(target.tracks || []));
        if (tracks[0]) {
          if (upd.status && STATUS_LABELS[upd.status]) tracks[0].status = upd.status;
          if (upd.progress !== undefined) tracks[0].progress = Math.max(0, parseInt(upd.progress, 10) || 0);
          if (upd.total_units !== undefined) tracks[0].total_units = sanitizeTotalUnits(upd.total_units);
        }
        const nextRating = upd.rating !== undefined ? sanitizeOverallRating(upd.rating) : target.rating;
        const nextRewatch = upd.rewatch !== undefined ? Math.max(0, parseInt(upd.rewatch, 10) || 0) : (target.rewatch || 0);
        const totalUnitsSum = tracks.reduce((s, t) => s + (Number(t.progress) || 0), 0);

        const { error } = await db.from('media_logs').update({
          status: getEntryPrimaryStatus({ tracks }),
          progress: totalUnitsSum,
          rating: nextRating,
          metadata_json: {
            ...(target.metadata_json || {}),
            tracks,
            rewatch: nextRewatch
          },
          updated_at: new Date().toISOString()
        }).eq('id', target.id);
        if (error) throw error;
      } else if (op.type === 'delete_entry') {
        const target = allEntries.find(e => e.id === op.id || e.title.toLowerCase() === String(op.title || '').toLowerCase());
        if (!target) continue;
        const { error } = await db.from('media_logs').delete().eq('id', target.id);
        if (error) throw error;
      }
    }

    msg.proposalState = 'applied';
    await loadMedia();
    renderAiChat();
    showToast('AI proposed changes applied.');
  } catch (err) {
    showToast(`Failed to apply AI changes: ${err.message}`);
  }
}

;
/* Fitur tambahan — dimuat setelah app.js */
(() => {
const $ = s => document.querySelector(s), esc = escapeHtml;
const get = k => localStorage.getItem(k) || '';
const json = (k, d) => { try { return JSON.parse(get(k)) || d; } catch { return d; } };

/* ---------- Sinkron Supabase: semua kunci ml_* ---------- */
const rawSet = Storage.prototype.setItem, rawDel = Storage.prototype.removeItem;
let pulled = false;
const push = async (key, value) => {
  if (!currentUser || !pulled) return;
  const q = db.from('app_settings');
  const { error } = value === null ? await q.delete().eq('key', key)
    : await q.upsert({ key, value, user_id: currentUser.id, updated_at: new Date().toISOString() });
  if (error) showToast('Gagal simpan ke Supabase: ' + error.message);
};
Storage.prototype.setItem = function (k, v) { rawSet.call(this, k, v); if (this === localStorage && k.startsWith('ml_')) push(k, String(v)); };
Storage.prototype.removeItem = function (k) { rawDel.call(this, k); if (this === localStorage && k.startsWith('ml_')) push(k, null); };

async function pull() {
  const { data, error } = await db.from('app_settings').select('key,value');
  if (error) return showToast('Tabel app_settings belum ada — jalankan supabase.sql');
  data.forEach(r => rawSet.call(localStorage, r.key, r.value));
  pulled = true;
  const have = new Set(data.map(r => r.key));
  Object.keys(localStorage).filter(k => k.startsWith('ml_') && !have.has(k)).forEach(k => push(k, get(k)));
  localUiPrefs = loadLocalUiPrefs(); savedLibraryViews = loadSavedViews();
  applyLocalUiPrefs(); initGroqUiState(); apply(); fill();
}
const auth = window.updateAuthState;
window.updateAuthState = u => { auth(u); if (u && !pulled) pull(); if (!u) pulled = false; };

/* ---------- Tema monokrom & brand ---------- */
// bg, surface, surface2, surface3, border, text, text2, muted
const THEMES = {
  Putih:   ['#ffffff','#f7f7f8','#efeff1','#e4e4e7','#dedee3','#09090b','#3f3f46','#6b6b73'],
  Perak:   ['#e4e4e7','#efeff1','#d9d9de','#cbcbd1','#bdbdc4','#111113','#3f3f46','#5b5b63'],
  Abu:     ['#3a3a3f','#45454b','#515158','#5d5d65','#65656d','#fafafa','#dcdce0','#b4b4bb'],
  Grafit:  ['#18181b','#222226','#2b2b30','#36363c','#3a3a41','#f4f4f5','#b4b4bb','#85858e'],
  Hitam:   ['#000000','#0a0a0b','#121214','#1b1b1e','#222226','#f4f4f5','#a1a1aa','#71717a']
};
function apply() {
  const t = THEMES[get('ml_theme')];
  ['--bg','--surface','--surface-2','--surface-3','--border','--text','--text-secondary','--muted'].forEach((v, i) => t ? document.body.style.setProperty(v, t[i]) : document.body.style.removeProperty(v));
  if (t) Object.entries({ '--surface-elevated': t[1], '--border-strong': t[4], '--accent': t[5], '--accent-text': t[0] }).forEach(([k, v]) => document.body.style.setProperty(k, v));
  const b = json('ml_brand', {});
  if (b.name) { document.title = b.name; ['#sidebar-name', '#mobile-topbar-name'].forEach(s => { const e = $(s); if (e) e.textContent = b.name; }); }
  if (b.icon) {
    ['#sidebar-avatar', '#mobile-topbar-avatar'].forEach(s => { const e = $(s); if (e) e.src = b.icon; });
    let l = $('link[rel~="icon"]') || document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'icon' }));
    l.href = b.icon;
  }
}
const header = window.renderProfileHeader;
window.renderProfileHeader = () => { header(); apply(); };

/* ---------- AI: penyedia apa pun (format OpenAI) ---------- */
const PROVIDERS = { Groq: '', OpenAI: 'https://api.openai.com/v1', Gemini: 'https://generativelanguage.googleapis.com/v1beta/openai', OpenRouter: 'https://openrouter.ai/api/v1', Anthropic: 'https://api.anthropic.com/v1', DeepSeek: 'https://api.deepseek.com/v1' };
const nativeFetch = window.fetch.bind(window);
window.fetch = (url, opt = {}) => {
  const base = get('ml_ai_base').replace(/\/+$/, '');
  if (base && (url === GROQ_CHAT_URL || url === GROQ_MODELS_URL)) {
    url = base + (url === GROQ_CHAT_URL ? '/chat/completions' : '/models');
    if (base.includes('anthropic.com')) opt = { ...opt, headers: { ...opt.headers, 'anthropic-dangerous-direct-browser-access': 'true' } };
    if (base.includes('api.openai.com') && opt.body) { const b = JSON.parse(opt.body); b.max_completion_tokens = b.max_tokens; delete b.max_tokens; delete b.temperature; opt = { ...opt, body: JSON.stringify(b) }; }
  }
  return nativeFetch(url, opt);
};
const model = window.resolveActiveGroqModel;
window.resolveActiveGroqModel = async k => get('ml_ai_base') ? get('ml_ai_model') : model(k);

/* ---------- Auto fill: TMDB opsional + fallback Jikan ---------- */
const search = window.quickSearch;
window.quickSearch = async () => {
  const src = $('#api-source').value, q = $('#api-query').value.trim(), box = $('#api-results');
  const tmdb = get('ml_tmdb_key'), mal = src.startsWith('anilist');
  if (!q) return;
  if (!(mal || (src === 'tvmaze' && tmdb))) return search();
  box.style.display = 'block'; box.textContent = 'Mencari…';
  let items = [];
  try {
    if (mal) {
      const type = src === 'anilist_anime' ? 'anime' : 'manga';
      try { await search(); if (box.querySelector('.search-item-actions')) return; } catch {}
      const r = await (await nativeFetch(`https://api.jikan.moe/v4/${type}?limit=6&q=${encodeURIComponent(q)}`)).json();
      items = (r.data || []).map(x => ({ title: x.title, alt_titles: x.title_english || '', genres: x.genres.map(g => g.name).join(', '), category: type === 'anime' ? 'Anime' : 'Manga', total: x.episodes || x.chapters, cover: x.images?.jpg?.image_url || '' }));
    } else {
      const r = await (await nativeFetch(`https://api.themoviedb.org/3/search/multi?api_key=${encodeURIComponent(tmdb)}&query=${encodeURIComponent(q)}`)).json();
      items = (r.results || []).filter(x => x.media_type !== 'person').slice(0, 6).map(x => ({ title: x.title || x.name, alt_titles: x.original_title || x.original_name || '', genres: '', category: x.media_type === 'movie' ? 'Movie' : 'TV Show', total: null, cover: x.poster_path ? 'https://image.tmdb.org/t/p/w342' + x.poster_path : '' }));
    }
  } catch {}
  window._searchCache = items; box.style.display = 'block';
  box.innerHTML = items.map((it, i) => `<div class="search-item"><div class="search-item-left"><img src="${esc(it.cover)}" alt=""><div class="item-title">${esc(it.title)}</div></div><div class="search-item-actions"><button type="button" class="btn btn-ghost btn-xs" onclick="applySearchItem(${i},true)">Cover</button><button type="button" class="btn btn-primary btn-xs" onclick="applySearchItem(${i})">Fill</button></div></div>`).join('') || '<div class="search-item">Tidak ada hasil / API gagal.</div>';
};

/* ---------- Waktu di Notes ---------- */
window.formatRelativeTime = s => s ? new Date(s).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';

/* ---------- Panel setting ---------- */
function fill() {
  const b = json('ml_brand', {});
  const v = { 'x-theme': get('ml_theme'), 'x-name': b.name || '', 'x-base': get('ml_ai_base'), 'x-model': get('ml_ai_model'), 'x-key': get(GROQ_KEY_STORAGE), 'x-tmdb': get('ml_tmdb_key') };
  Object.entries(v).forEach(([id, val]) => { const e = document.getElementById(id); if (e) e.value = val; });
}
function panel() {
  const opts = o => o.map(([v, n]) => `<option value="${v}">${n}</option>`).join('');
  $('.settings-tabs-bar').insertAdjacentHTML('afterend', `<details class="x-card" open><summary>Tema, Brand, AI & Pencarian</summary>
  <label>Tema<select id="x-theme" class="input">${opts([['', 'Bawaan'], ...Object.keys(THEMES).map(k => [k, k])])}</select></label>
  <label>Nama website<input id="x-name" class="input"></label>
  <label>Ikon website<input id="x-icon" type="file" accept="image/*" class="input"></label>
  <label>Penyedia AI<select id="x-prov" class="input">${opts([['custom', 'Pilih…'], ...Object.entries(PROVIDERS).map(([n, u]) => [u, n])])}</select></label>
  <label>Base URL (kosong = Groq)<input id="x-base" class="input"></label>
  <label>Nama model (non-Groq)<input id="x-model" class="input"></label>
  <label>API key AI<input id="x-key" type="password" class="input"></label>
  <label>API key TMDB (opsional)<input id="x-tmdb" type="password" class="input"></label>
  <button type="button" id="x-save" class="btn btn-primary">Simpan</button></details>`);
  $('#x-prov').onchange = e => { if (e.target.value !== 'custom') $('#x-base').value = e.target.value; };
  $('#x-theme').onchange = e => { localStorage.setItem('ml_theme', e.target.value); apply(); };
  $('#x-save').onclick = async () => {
    const brand = { ...json('ml_brand', {}), name: $('#x-name').value.trim() };
    const file = $('#x-icon').files[0];
    if (file) { const img = await createImageBitmap(file), c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), s = Math.min(img.width, img.height); c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 128, 128); brand.icon = c.toDataURL('image/png'); }
    localStorage.setItem('ml_brand', JSON.stringify(brand));
    [['ml_ai_base', '#x-base'], ['ml_ai_model', '#x-model'], [GROQ_KEY_STORAGE, '#x-key'], ['ml_tmdb_key', '#x-tmdb']].forEach(([k, id]) => localStorage.setItem(k, $(id).value.trim()));
    initGroqUiState(); apply(); showToast(currentUser ? 'Tersimpan ke Supabase' : 'Tersimpan di perangkat ini (belum login)');
  };
  fill();
}

/* ---------- Batch edit cepat ---------- */
const STAT = ['ongoing', 'completed', 'planned', 'on_hold', 'dropped'];
const sel = (cur, blank) => `<select class="input" data-f="status">${blank ? '<option value="">Status: tetap</option>' : ''}${STAT.map(s => `<option value="${s}" ${s === cur ? 'selected' : ''}>${STATUS_LABELS[s] || s}</option>`).join('')}</select>`;
const fields = (v, all) => `${sel(v.status, all)}<input class="input" data-f="rating" type="number" min="1" max="10" placeholder="Rating" value="${v.rating ?? ''}"><input class="input" data-f="start" type="date" value="${v.start || ''}" title="Mulai"><input class="input" data-f="finish" type="date" value="${v.finish || ''}" title="Selesai"><input class="input" data-f="genres" placeholder="Genre (pisah koma)" value="${esc(v.genres || '')}">`;
window.toggleBatchPopover = e => {
  e?.stopPropagation();
  const list = allEntries.filter(x => batchSelectedIds.has(x.id) || batchSelectedIds.has(String(x.id)));
  if (!list.length) return showToast('Pilih entri dulu');
  const d = document.body.appendChild(document.createElement('dialog'));
  d.className = 'x-batch';
  d.innerHTML = `<h3>Edit ${list.length} entri</h3><div class="x-row x-all"><b>Terapkan ke semua</b>${fields({}, true)}</div>
  ${list.map((x, i) => `<div class="x-row" data-i="${i}"><b>${esc(x.title)}</b>${fields({ status: x.tracks[0].status, rating: x.rating, start: x.tracks[0].start_date, finish: x.tracks[0].finish_date, genres: x.genres.join(', ') })}</div>`).join('')}
  <div class="x-foot"><button class="btn btn-ghost" data-a="close">Batal</button><button class="btn btn-primary" data-a="save">Simpan semua</button></div>`;
  d.onclose = () => d.remove();
  d.querySelector('.x-all').oninput = ev => { const f = ev.target.dataset.f; if (ev.target.value) d.querySelectorAll(`[data-i] [data-f="${f}"]`).forEach(el => { el.value = ev.target.value; el.dataset.dirty = 1; }); };
  d.addEventListener('input', ev => ev.target.dataset.dirty = 1);
  d.onclick = async ev => {
    const a = ev.target.dataset.a;
    if (a === 'close') return d.close();
    if (a !== 'save') return;
    ev.target.disabled = true;
    let failed = 0;
    for (const row of d.querySelectorAll('[data-i]')) {
      if (!row.querySelector('[data-dirty]')) continue;
      const x = list[row.dataset.i], val = f => row.querySelector(`[data-f="${f}"]`).value;
      const tracks = x.tracks.map((t, i) => i ? t : { ...t, status: val('status'), start_date: val('start'), finish_date: val('finish') });
      const { error } = await db.from('media_logs').update({ status: getEntryPrimaryStatus({ tracks }), rating: sanitizeOverallRating(val('rating')), metadata_json: { ...x.metadata_json, tracks, genres: parseCsvList(val('genres')), start_date: val('start'), finish_date: val('finish') }, updated_at: new Date().toISOString() }).eq('id', x.id);
      if (error) failed++;
    }
    await loadMedia(); renderList(); d.close();
    showToast(failed ? `${failed} entri gagal disimpan` : 'Perubahan tersimpan');
  };
  d.showModal();
};

/* ---------- Tanggal bisa dikosongkan ---------- */
const dates = () => document.querySelectorAll('.t-start:not([data-x]), .t-finish:not([data-x])').forEach(i => {
  i.dataset.x = 1;
  const w = document.createElement('span'); w.className = 'x-date'; i.before(w);
  const b = Object.assign(document.createElement('button'), { type: 'button', textContent: '✕', title: 'Kosongkan' });
  b.onclick = () => { i.value = ''; const c = i.closest('.track-card'); if (c) delete c.dataset.autoFinish; };
  w.append(i, b);
});

/* ---------- Menu garis tiga ---------- */
function menu() {
  const pages = [['home', 'Dashboard'], ['list', 'Koleksi'], ['stats', 'Statistik'], ['notes', 'Notes'], ['ai', 'AI'], ['settings', 'Setting'], ['add', '+ Entri baru']];
  document.body.insertAdjacentHTML('beforeend', `<button type="button" id="x-burger" aria-label="Menu">☰</button><nav id="x-menu" hidden>${pages.map(([p, n]) => `<button type="button" data-p="${p}">${n}</button>`).join('')}</nav>`);
  const m = $('#x-menu');
  document.addEventListener('click', e => {
    if (e.target.id === 'x-burger') return void (m.hidden = !m.hidden);
    const p = e.target.dataset.p;
    if (p === 'add') currentUser ? openModal() : showToast('Login dulu');
    else if (p) switchPage(p);
    m.hidden = true;
  }, true);
}

document.addEventListener('DOMContentLoaded', () => {
  menu(); panel(); apply(); dates();
  new MutationObserver(dates).observe(document.body, { childList: true, subtree: true });
});
})();
