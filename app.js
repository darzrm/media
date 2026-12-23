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
  { id: 'favs', label: 'Favourites' },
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
    favs: true,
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
  zoom: 'compact',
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
  graph: 'all',
  year: 'all',
  yearBy: 'any'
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
  queueCloudSave(CLOUD_ROW_WEB);
}

function applyLocalUiPrefs() {
  const root = document.documentElement;
  const id = THEMES.some(t => t.id === localUiPrefs.contrast) ? localUiPrefs.contrast : 'obsidian';
  THEMES.forEach(t => root.classList.toggle(`theme-${t.id}`, t.id === id));
  document.body.classList.remove('theme-graphite');
  document.body.classList.toggle('density-compact', localUiPrefs.density === 'compact');
  peaksExplorerState.threshold = Number(localUiPrefs.defaultStreakMin) || 9.0;

  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.appendChild(meta);
  }
  meta.content = (THEMES.find(t => t.id === id) || THEMES[6]).bg;
}

/* ============================================================================
   CLOUD SETTINGS (everything is stored in Supabase table app_settings)
   ============================================================================ */
const CLOUD_ROW_WEB = 'web';
const CLOUD_ROW_INTEGRATIONS = 'integrations';
const CLOUD_ROW_CHAT = 'chat_history';
const BOOT_CACHE_KEY = 'ml_boot_cache_v1';

const THEMES = [
  { id: 'paper', label: 'Paper', bg: '#ffffff', surface: '#f1f1f3', text: '#0b0b0d' },
  { id: 'cloud', label: 'Cloud', bg: '#f0f0f2', surface: '#e2e2e6', text: '#0b0b0d' },
  { id: 'fog', label: 'Fog', bg: '#d6d6db', surface: '#c2c2c9', text: '#0e0e10' },
  { id: 'slate', label: 'Slate', bg: '#2b2b31', surface: '#3d3d45', text: '#f4f4f5' },
  { id: 'charcoal', label: 'Charcoal', bg: '#1b1b20', surface: '#2b2b32', text: '#f4f4f5' },
  { id: 'graphite', label: 'Graphite', bg: '#0c0c0f', surface: '#1c1c22', text: '#f4f4f5' },
  { id: 'obsidian', label: 'Obsidian', bg: '#070708', surface: '#16161a', text: '#f4f4f5' },
  { id: 'void', label: 'Void', bg: '#000000', surface: '#0d0d10', text: '#f4f4f5' }
];

let webCfg = {
  site_name: '',
  icon_url: '',
  ai: { budget: 100000, length: 'normal', usage: null, active: '' },
  meta: { enabled: {}, source: 'auto' }
};
let integrations = { ai_providers: [], meta_keys: {} };
let cloudLoaded = false;
let cloudLoading = false;
const cloudTimers = {};

function queueCloudSave(row) {
  if (!currentUser || !cloudLoaded) return;
  clearTimeout(cloudTimers[row]);
  cloudTimers[row] = setTimeout(() => flushCloudSave(row), 500);
}

async function flushCloudSave(row) {
  if (!currentUser) return;
  let data;
  if (row === CLOUD_ROW_WEB) data = { ...webCfg, ui: localUiPrefs, saved_views: savedLibraryViews };
  else if (row === CLOUD_ROW_INTEGRATIONS) data = integrations;
  else data = { items: buildChatItemsForSave() };

  const { error } = await db.from('app_settings').upsert({ id: row, data, updated_at: new Date().toISOString() });
  if (error) showToast(`Failed to sync settings: ${error.message}`);
}

function buildChatItemsForSave() {
  const items = aiMessages.slice(-40).map(m => ({
    role: m.role,
    text: String(m.text || '').slice(0, 6000),
    isError: m.isError || undefined,
    modelLabel: m.modelLabel || undefined,
    usage: m.usage || undefined,
    ms: m.ms ? Math.round(m.ms) : undefined,
    proposal: m.proposal || undefined,
    proposalState: m.proposalState || undefined
  }));
  while (items.length > 4 && JSON.stringify(items).length > 240000) items.shift();
  return items;
}

function queueChatSave() {
  queueCloudSave(CLOUD_ROW_CHAT);
}

function mergeCfg(base, extra) {
  const out = { ...base };
  Object.keys(extra || {}).forEach(k => {
    const v = extra[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object') out[k] = mergeCfg(base[k], v);
    else if (v !== undefined) out[k] = v;
  });
  return out;
}

async function loadCloudConfig() {
  if (!currentUser || cloudLoading) return;
  cloudLoading = true;
  try {
    const { data, error } = await db.from('app_settings').select('id,data').in('id', [CLOUD_ROW_WEB, CLOUD_ROW_INTEGRATIONS, CLOUD_ROW_CHAT]);
    if (error) {
      console.warn('loadCloudConfig:', error.message);
      return;
    }
    const rows = {};
    (data || []).forEach(r => { rows[r.id] = r.data || {}; });

    let dirtyWeb = !rows[CLOUD_ROW_WEB];
    let dirtyInt = !rows[CLOUD_ROW_INTEGRATIONS];

    const w = rows[CLOUD_ROW_WEB];
    if (w) {
      if (w.ui && typeof w.ui === 'object') {
        localUiPrefs = { ...DEFAULT_LOCAL_UI, ...w.ui, widgets: { ...DEFAULT_LOCAL_UI.widgets, ...(w.ui.widgets || {}) } };
      }
      if (Array.isArray(w.saved_views)) savedLibraryViews = w.saved_views;
      const { ui, saved_views, ...rest } = w;
      webCfg = mergeCfg(webCfg, rest);
    }

    const ig = rows[CLOUD_ROW_INTEGRATIONS];
    if (ig) integrations = { ai_providers: [], meta_keys: {}, ...ig };

    // one-time migration from the old browser-only Groq settings
    const legacyKey = (localStorage.getItem(GROQ_KEY_STORAGE) || '').trim();
    if (!integrations.ai_providers.length && legacyKey) {
      integrations.ai_providers.push({
        id: 'groq', name: 'Groq', type: 'openai', base_url: 'https://api.groq.com/openai/v1',
        api_key: legacyKey, model: localStorage.getItem(GROQ_MODEL_STORAGE) || 'auto'
      });
      webCfg.ai.active = 'groq';
      dirtyInt = true;
      dirtyWeb = true;
    }
    if (!webCfg.ai.active && integrations.ai_providers.length) webCfg.ai.active = integrations.ai_providers[0].id;

    const chat = rows[CLOUD_ROW_CHAT];
    if (chat && Array.isArray(chat.items) && !aiMessages.length) aiMessages = chat.items;

    cloudLoaded = true;
    if (dirtyWeb) await flushCloudSave(CLOUD_ROW_WEB);
    if (dirtyInt) await flushCloudSave(CLOUD_ROW_INTEGRATIONS);

    applyLocalUiPrefs();
    applySiteIdentity();
    syncLocalUiControls();
    setView(localUiPrefs.defaultView);
    renderQuickFilterPills();
    onCloudConfigApplied();
  } finally {
    cloudLoading = false;
  }
}

function onCloudConfigApplied() {
  renderBottomNav();
  renderBottomNavSettings();
  decorateSettings();
  if (typeof initAiSettingsUi === 'function') initAiSettingsUi();
  if (typeof renderMetaSettings === 'function') renderMetaSettings();
  if (typeof renderMetaSourceOptions === 'function') renderMetaSourceOptions();
  renderThemePicker();
  populateIdentityInputs();
  renderAiChat();
  if (activePage === 'home') renderHome();
}

function renderThemePicker() {
  const grid = document.getElementById('theme-grid');
  if (!grid) return;
  const current = localUiPrefs.contrast;
  grid.innerHTML = THEMES.map(t => `
    <button type="button" class="theme-swatch ${t.id === current ? 'active' : ''}" onclick="setTheme('${t.id}')" aria-label="${t.label} theme" aria-pressed="${t.id === current}">
      <span class="theme-swatch-preview" style="background:${t.bg};">
        <i style="left:6px;top:6px;width:40%;height:8px;background:${t.text};opacity:.85;"></i>
        <i style="left:6px;top:20px;right:6px;bottom:6px;background:${t.surface};"></i>
        <i style="left:12px;top:26px;width:55%;height:5px;background:${t.text};opacity:.5;"></i>
      </span>
      <span class="theme-swatch-label">${t.label}</span>
    </button>
  `).join('');
}

function setTheme(id) {
  if (!THEMES.some(t => t.id === id)) return;
  localUiPrefs.contrast = id;
  saveLocalUiPrefsToStorage();
  applyLocalUiPrefs();
  renderThemePicker();
}

function populateIdentityInputs() {
  const nameEl = document.getElementById('set-site-name');
  const iconEl = document.getElementById('set-site-icon-url');
  const prev = document.getElementById('site-icon-preview');
  if (nameEl) nameEl.value = webCfg.site_name || '';
  if (iconEl) iconEl.value = webCfg.icon_url || '';
  if (prev) prev.src = webCfg.icon_url || 'https://placehold.co/144x144/121215/52525b?text=+';
}

function removeSiteIcon() {
  document.getElementById('set-site-icon-url').value = '';
  document.getElementById('site-icon-preview').src = 'https://placehold.co/144x144/121215/52525b?text=+';
}

function saveSiteIdentity() {
  if (!currentUser) return showToast('Sign in required.');
  webCfg.site_name = (document.getElementById('set-site-name')?.value || '').trim();
  webCfg.icon_url = (document.getElementById('set-site-icon-url')?.value || '').trim();
  applySiteIdentity();
  queueCloudSave(CLOUD_ROW_WEB);
  showToast('Website identity saved.');
}

function applySiteIdentity() {
  const name = (webCfg.site_name || '').trim();
  const icon = webCfg.icon_url || '';
  const display = name || siteProfile.name || 'Archive';
  const avatar = icon || siteProfile.avatar_url || 'https://placehold.co/120x120/121215/52525b?text=+';

  document.title = name || 'MediaList';
  ['sidebar-name', 'mobile-topbar-name', 'drawer-name'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = display;
  });
  ['sidebar-avatar', 'mobile-topbar-avatar', 'drawer-avatar'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.src = avatar;
  });

  const fallbackSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#070708"/><path d="M148 344V168h44l64 102 64-102h44v176h-40V236l-68 106-68-106v108z" fill="#ffffff"/></svg>`;
  const iconHref = icon || ('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(fallbackSvg));

  ['icon', 'apple-touch-icon'].forEach(rel => {
    let link = document.querySelector(`link[rel="${rel}"]`);
    if (!link) {
      link = document.createElement('link');
      link.rel = rel;
      document.head.appendChild(link);
    }
    link.href = iconHref;
  });

  if (window._manifestLink) {
    const bg = (THEMES.find(t => t.id === localUiPrefs.contrast) || THEMES[6]).bg;
    const manifest = {
      name: name || 'MediaList',
      short_name: (name || 'MediaList').slice(0, 12),
      description: 'Personal media tracking, rating archive, and analytics.',
      start_url: location.href.split('#')[0],
      display: 'standalone',
      background_color: bg,
      theme_color: bg,
      icons: [
        { src: iconHref, sizes: '192x192', type: icon ? 'image/png' : 'image/svg+xml', purpose: 'any' },
        { src: iconHref, sizes: '512x512', type: icon ? 'image/png' : 'image/svg+xml', purpose: 'any' }
      ]
    };
    const blob = new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' });
    const old = window._manifestLink.href;
    window._manifestLink.href = URL.createObjectURL(blob);
    if (old && old.startsWith('blob:')) URL.revokeObjectURL(old);
  }

  const gateIcon = document.getElementById('gate-icon');
  if (gateIcon) {
    gateIcon.src = icon || '';
    document.getElementById('gate-mark')?.classList.toggle('has-icon', Boolean(icon));
  }

  try { localStorage.setItem(BOOT_CACHE_KEY, JSON.stringify({ site_name: name, icon_url: icon })); } catch {}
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
  queueCloudSave(CLOUD_ROW_WEB);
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
    window._manifestLink = linkEl;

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
  try {
    const boot = JSON.parse(localStorage.getItem(BOOT_CACHE_KEY) || 'null');
    if (boot) { webCfg.site_name = boot.site_name || ''; webCfg.icon_url = boot.icon_url || ''; }
  } catch {}
  applyLocalUiPrefs();
  initPwaSupport();
  applySiteIdentity();
  renderBottomNav();
  renderBottomNavSettings();
  decorateSettings();
  renderOverallRatingPickerButtons(null);
  refreshIcons();
  initScrollToTopListener();
  initGroqUiState();
  syncLocalUiControls();

  let sessionUser = null;
  try {
    const { data: { session } } = await db.auth.getSession();
    sessionUser = session?.user || null;
  } catch {}
  updateAuthState(sessionUser);

  db.auth.onAuthStateChange((_event, session) => {
    updateAuthState(session?.user || null);
  });

  await Promise.all([loadProfile(), loadMedia(), loadNotes()]);
  appBooted = true;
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
    toggleNavDrawer(false);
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
function toggleNavDrawer(open) {
  const drawer = document.getElementById('nav-drawer');
  if (!drawer) return;
  drawer.classList.toggle('open', open);
  drawer.setAttribute('aria-hidden', String(!open));
  document.body.classList.toggle('drawer-open', open);
  const btn = document.getElementById('btn-nav-menu');
  if (btn) btn.setAttribute('aria-expanded', String(open));
  if (open) refreshIcons();
}

/* ============================================================================
   BOTTOM NAVIGATION (the three-line menu stays; these are quick buttons)
   ============================================================================ */
const BOTTOM_NAV_PAGES = [
  { id: 'home', label: 'Home', icon: 'layout-dashboard' },
  { id: 'list', label: 'Library', icon: 'library' },
  { id: 'stats', label: 'Stats', icon: 'bar-chart-3' },
  { id: 'studio', label: 'Studio', icon: 'layers' },
  { id: 'logs', label: 'Logs', icon: 'history' },
  { id: 'notes', label: 'Notes', icon: 'notebook-pen' },
  { id: 'ai', label: 'AI', icon: 'sparkles' },
  { id: 'settings', label: 'Settings', icon: 'settings' }
];
const BOTTOM_NAV_DEFAULT = { enabled: true, items: ['home', 'list', 'stats', 'notes', 'ai'], labels: true };

function bottomNavCfg() {
  const c = { ...BOTTOM_NAV_DEFAULT, ...(webCfg.bottomNav || {}) };
  c.items = (Array.isArray(c.items) ? c.items : BOTTOM_NAV_DEFAULT.items).filter(id => BOTTOM_NAV_PAGES.some(p => p.id === id));
  return c;
}

function renderBottomNav() {
  const nav = document.getElementById('bottom-nav');
  if (!nav) return;
  const cfg = bottomNavCfg();
  const pages = BOTTOM_NAV_PAGES.filter(p => cfg.items.includes(p.id));
  const show = cfg.enabled && pages.length > 0;
  document.body.classList.toggle('has-bottom-nav', show);
  nav.classList.toggle('icons-only', !cfg.labels);
  nav.innerHTML = show ? pages.map(p => `
    <button type="button" class="bn-item ${activePage === p.id ? 'active' : ''}" data-page="${p.id}" onclick="bottomNavGo('${p.id}')" aria-label="${p.label}">
      <i data-lucide="${p.icon}"></i>
      <span class="bn-label">${p.label}</span>
    </button>`).join('') : '';
  refreshIcons();
}

function bottomNavGo(page) {
  switchPage(page);
  window.scrollTo({ top: 0 });
}

function saveBottomNav(patch) {
  webCfg.bottomNav = { ...bottomNavCfg(), ...patch };
  queueCloudSave(CLOUD_ROW_WEB);
  renderBottomNav();
  renderBottomNavSettings();
}

function setBottomNavOption(key, value) {
  saveBottomNav({ [key]: value });
}

function toggleBottomNavItem(id) {
  const cfg = bottomNavCfg();
  let items = [...cfg.items];
  if (items.includes(id)) {
    if (items.length <= 2) return showToast('Keep at least 2 items.');
    items = items.filter(x => x !== id);
  } else {
    if (items.length >= 5) return showToast('Up to 5 items.');
    items.push(id);
  }
  items = BOTTOM_NAV_PAGES.map(p => p.id).filter(x => items.includes(x));
  saveBottomNav({ items });
}

function renderBottomNavSettings() {
  const grid = document.getElementById('bn-items');
  if (!grid) return;
  const cfg = bottomNavCfg();
  grid.innerHTML = BOTTOM_NAV_PAGES.map(p => `
    <button type="button" class="bn-opt ${cfg.items.includes(p.id) ? 'active' : ''}" onclick="toggleBottomNavItem('${p.id}')" aria-pressed="${cfg.items.includes(p.id)}">
      <i data-lucide="${p.icon}"></i>
      <span>${p.label}</span>
    </button>`).join('');
  const en = document.getElementById('bn-enabled');
  const lb = document.getElementById('bn-labels');
  if (en) en.checked = cfg.enabled;
  if (lb) lb.checked = cfg.labels;
  refreshIcons();
}

const SETTINGS_ICONS = [
  ['application', 'download'], ['identity', 'badge-check'], ['theme', 'palette'], ['bottom bar', 'smartphone'],
  ['default library', 'sliders-horizontal'], ['graph color', 'palette'], ['graph &', 'grid'], ['minutes', 'timer'],
  ['profile', 'user'], ['external', 'link'], ['supabase', 'shield'], ['ai provider', 'sparkles'],
  ['metadata', 'search'], ['backup', 'database']
];

function decorateSettings() {
  document.querySelectorAll('#page-settings .settings-card').forEach(card => {
    if (card.dataset.wrapped) return;
    card.dataset.wrapped = '1';
    if (!card.querySelector(':scope > .settings-subsection')) return;
    const lead = [];
    for (const ch of [...card.children]) {
      if (ch.classList.contains('settings-subsection')) break;
      lead.push(ch);
    }
    if (lead.length) {
      const wrap = document.createElement('div');
      wrap.className = 'settings-subsection';
      card.insertBefore(wrap, lead[0]);
      lead.forEach(n => wrap.appendChild(n));
    }
  });

  document.querySelectorAll('#page-settings .settings-card h3, #page-settings .settings-subsection h4').forEach(h => {
    if (h.dataset.dec) return;
    h.dataset.dec = '1';
    const text = h.textContent.toLowerCase();
    const icon = (SETTINGS_ICONS.find(([k]) => text.includes(k)) || [null, 'settings'])[1];
    h.insertAdjacentHTML('afterbegin', `<span class="set-icon"><i data-lucide="${icon}"></i></span>`);
    h.classList.add('set-title');
  });
  refreshIcons();
}

/* ---------- generic media picker ---------- */
let pickerState = null;

function openEntryPicker({ title = 'Choose media', multi = false, exclude = [], filter = null, rows = null, onPick }) {
  pickerState = { multi, exclude: new Set(exclude), filter, rows, onPick, sel: new Set() };
  document.getElementById('picker-title').textContent = title;
  document.getElementById('picker-search').value = '';
  document.getElementById('picker-foot').style.display = multi ? 'flex' : 'none';
  renderPicker();
  document.getElementById('picker-modal').classList.add('active');
  syncModalScrollLock();
  refreshIcons();
}

function closePicker() {
  document.getElementById('picker-modal').classList.remove('active');
  syncModalScrollLock();
  pickerState = null;
}

function pickerRows() {
  if (pickerState.rows) return pickerState.rows.filter(r => !pickerState.exclude.has(r.id));
  return allEntries
    .filter(e => !pickerState.exclude.has(e.id))
    .filter(e => !pickerState.filter || pickerState.filter(e))
    .sort((a, b) => a.title.localeCompare(b.title))
    .map(e => ({
      id: e.id,
      title: e.title,
      sub: `${[...new Set((e.tracks || []).map(t => t.category))].join('/')}${e.rating ? ` · ${e.rating}/10` : ''}`,
      thumb: e.cover_url || '',
      search: [e.title, ...(e.alt_titles || [])].join(' ').toLowerCase()
    }));
}

function renderPicker() {
  if (!pickerState) return;
  const q = (document.getElementById('picker-search')?.value || '').trim().toLowerCase();
  const items = pickerRows().filter(r => !q || (r.search || r.title.toLowerCase()).includes(q));
  const list = document.getElementById('picker-list');
  list.innerHTML = items.length ? items.map(r => {
    const on = pickerState.sel.has(r.id);
    const lead = r.tile
      ? `<span class="picker-tile" style="background:${r.tile.bg};color:${r.tile.text};"><small>${escapeHtml(r.tile.label)}</small><b>${escapeHtml(r.tile.score)}</b></span>`
      : `<img class="media-link-thumb" src="${escapeHtml(r.thumb || 'https://placehold.co/72x104/121215/3f3f46?text=?')}" alt="" loading="lazy" onerror="this.src='https://placehold.co/72x104/121215/3f3f46?text=?'">`;
    return `
      <button type="button" class="picker-row ${on ? 'selected' : ''}" onclick="pickerToggle('${escapeHtml(r.id)}')">
        ${lead}
        <span class="media-link-info">
          <span class="media-link-title">${escapeHtml(r.title)}</span>
          <span class="media-link-sub">${escapeHtml(r.sub || '')}</span>
        </span>
        ${pickerState.multi ? `<span class="picker-check ${on ? 'on' : ''}"><i data-lucide="check"></i></span>` : ''}
      </button>`;
  }).join('') : '<div class="stats-empty-box"><span>No matches.</span></div>';
  const done = document.getElementById('picker-done');
  if (done && pickerState.multi) done.textContent = pickerState.sel.size ? `Add ${pickerState.sel.size}` : 'Done';
  refreshIcons();
}

function pickerToggle(id) {
  if (!pickerState) return;
  if (!pickerState.multi) {
    const cb = pickerState.onPick;
    closePicker();
    if (cb) cb([id]);
    return;
  }
  if (pickerState.sel.has(id)) pickerState.sel.delete(id); else pickerState.sel.add(id);
  renderPicker();
}

function pickerDone() {
  if (!pickerState) return;
  const ids = [...pickerState.sel];
  const cb = pickerState.onPick;
  closePicker();
  if (cb && ids.length) cb(ids);
}

/* ============================================================================
   FORM DIALOG (simple custom prompt)
   ============================================================================ */
let fdResolve = null;
let fdFields = [];

function askForm({ title, fields, confirmLabel = 'Save' }) {
  return new Promise(resolve => {
    if (fdResolve) fdResolve(null);
    fdResolve = resolve;
    fdFields = fields;
    document.getElementById('fd-title').textContent = title;
    document.getElementById('fd-ok').textContent = confirmLabel;
    document.getElementById('fd-fields').innerHTML = fields.map(f => {
      if (f.type === 'seg') {
        return `<div class="field"><label>${escapeHtml(f.label)}</label>
          <input type="hidden" id="fd-${f.id}" value="${escapeHtml(f.value ?? f.options[0][0])}">
          <div class="bx-seg" data-fd="${f.id}">${f.options.map(([v, l]) => `<button type="button" class="bx-seg-btn ${String(v) === String(f.value ?? f.options[0][0]) ? 'active' : ''}" onclick="fdSeg('${f.id}','${v}')">${escapeHtml(l)}</button>`).join('')}</div></div>`;
      }
      return `<div class="field"><label>${escapeHtml(f.label)}</label>
        <input type="text" id="fd-${f.id}" class="input" value="${escapeHtml(f.value || '')}" placeholder="${escapeHtml(f.placeholder || '')}" maxlength="${f.max || 60}" autocomplete="off"></div>`;
    }).join('');
    const dlg = document.getElementById('form-dialog');
    dlg.classList.add('open');
    dlg.setAttribute('aria-hidden', 'false');
    setTimeout(() => document.querySelector('#fd-fields input.input')?.focus(), 40);
  });
}

function fdSeg(id, val) {
  document.getElementById(`fd-${id}`).value = val;
  document.querySelectorAll(`[data-fd="${id}"] .bx-seg-btn`).forEach((b, i) => {
    const f = fdFields.find(x => x.id === id);
    b.classList.toggle('active', String(f.options[i][0]) === String(val));
  });
}

function resolveForm(ok) {
  const dlg = document.getElementById('form-dialog');
  dlg.classList.remove('open');
  dlg.setAttribute('aria-hidden', 'true');
  const r = fdResolve;
  fdResolve = null;
  if (!r) return;
  if (!ok) return r(null);
  const out = {};
  fdFields.forEach(f => { out[f.id] = document.getElementById(`fd-${f.id}`)?.value ?? ''; });
  r(out);
}

/* ============================================================================
   STUDIO: tier lists, lists, compare, image
   ============================================================================ */
let studio = { tiers: [], lists: [] };
let studioLoaded = false;
let studioTab = 'tier';
let studioSel = null;
let studioTimer = null;
const studioCur = { tier: null, list: null };
const cmpState = { a: { id: null, gid: 'all' }, b: { id: null, gid: 'all' } };
const imgOpts = { id: null, gid: 'all', cols: 'auto', size: 'm', scores: true, labels: true, legend: true, mean: true, cover: true, bg: 'dark', title: '' };
let imgToken = 0;

async function loadStudio() {
  if (!currentUser || studioLoaded) return;
  const { data } = await db.from('app_settings').select('data').eq('id', 'studio').maybeSingle();
  if (data?.data) {
    studio.tiers = Array.isArray(data.data.tiers) ? data.data.tiers : [];
    studio.lists = Array.isArray(data.data.lists) ? data.data.lists : [];
  }
  studioLoaded = true;
  renderStudio();
}

function saveStudio() {
  clearTimeout(studioTimer);
  studioTimer = setTimeout(async () => {
    if (!currentUser) return;
    const { error } = await db.from('app_settings').upsert({ id: 'studio', data: studio, updated_at: new Date().toISOString() });
    if (error) showToast(`Could not save: ${error.message}`);
  }, 500);
}

function switchStudioTab(tab) {
  studioTab = tab;
  studioSel = null;
  renderStudio();
}

function entryById(id) {
  return allEntries.find(e => e.id === id) || null;
}

function entryUnitList(entry) {
  const out = [];
  (entry?.rating_groups || []).forEach(g => (g.units || []).forEach(u => {
    const score = Number(u.score);
    out.push({
      key: `${g.id}::${u.num}`,
      gid: g.id,
      group: g.name || 'Group',
      num: u.num,
      score: score > 0 ? score : null,
      label: `${String(g.unit_type || 'Episode').charAt(0).toUpperCase()}${u.num}`
    });
  }));
  return out;
}

function entryUnitMap(entry) {
  const m = {};
  entryUnitList(entry).forEach(u => { m[u.key] = u; });
  return m;
}

function unitStats(units) {
  const rated = units.filter(u => u.score);
  const scores = rated.map(u => u.score);
  return {
    n: units.length,
    rated: rated.length,
    mean: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null,
    max: scores.length ? Math.max(...scores) : null,
    min: scores.length ? Math.min(...scores) : null
  };
}

function fmtScore(n) {
  return n === null || n === undefined ? '–' : (Number.isInteger(n) ? String(n) : n.toFixed(1));
}

function entriesWithUnitScores() {
  return allEntries.filter(e => entryUnitList(e).some(u => u.score));
}

function renderStudio() {
  document.querySelectorAll('#studio-tabs .settings-tab-btn').forEach(b => b.classList.toggle('active', b.dataset.studiotab === studioTab));
  const body = document.getElementById('studio-body');
  if (!body) return;
  if (!currentUser) { body.innerHTML = '<div class="stats-empty-box"><span>Sign in to use Studio.</span></div>'; return; }
  if (studioTab === 'tier') renderTierTab(body);
  else if (studioTab === 'list') renderListTab(body);
  else if (studioTab === 'compare') renderCompareTab(body);
  else renderImageTab(body);
  refreshIcons();
  if (studioTab === 'image') drawImageExport();
}

/* ---------- shared pieces ---------- */
function studioTop(kind) {
  const lists = studio[kind === 'tier' ? 'tiers' : 'lists'];
  const cur = lists.find(l => l.id === studioCur[kind]) || lists[0] || null;
  if (cur) studioCur[kind] = cur.id;
  const label = kind === 'tier' ? 'tier list' : 'list';
  return { lists, cur, html: `
    <div class="studio-bar">
      <select class="input studio-select" onchange="studioChoose('${kind}', this.value)" aria-label="Choose ${label}" ${lists.length ? '' : 'disabled'}>
        ${lists.length ? lists.map(l => `<option value="${l.id}" ${cur && l.id === cur.id ? 'selected' : ''}>${escapeHtml(l.name)} · ${l.source === 'units' ? 'Units' : 'Media'}</option>`).join('') : '<option>No lists yet</option>'}
      </select>
      <button type="button" class="icon-action-btn" onclick="studioNew('${kind}')" title="New ${label}" aria-label="New ${label}"><i data-lucide="plus"></i></button>
    </div>` };
}

function studioChoose(kind, id) {
  studioCur[kind] = id;
  studioSel = null;
  renderStudio();
}

async function studioNew(kind) {
  const v = await askForm({
    title: kind === 'tier' ? 'New tier list' : 'New list',
    confirmLabel: 'Create',
    fields: [
      { id: 'name', label: 'Name', placeholder: kind === 'tier' ? 'Best anime' : 'Top 10', value: '' },
      { id: 'source', label: 'Ranks', type: 'seg', value: 'media', options: [['media', 'Media'], ['units', 'Units']] }
    ]
  });
  if (!v) return;
  const name = (v.name || '').trim() || (kind === 'tier' ? 'Tier list' : 'List');
  const make = (entryId) => {
    const list = { id: rdNewId(), name, source: v.source, entryId: entryId || null };
    if (kind === 'tier') {
      list.tiers = ['S', 'A', 'B', 'C', 'D'].map(l => ({ id: rdNewId(), label: l, items: [] }));
      list.pool = entryId ? entryUnitList(entryById(entryId)).map(u => u.key) : [];
    } else {
      list.items = entryId ? entryUnitList(entryById(entryId)).filter(u => u.score).sort((a, b) => b.score - a.score).map(u => u.key) : [];
    }
    studio[kind === 'tier' ? 'tiers' : 'lists'].push(list);
    studioCur[kind] = list.id;
    saveStudio();
    renderStudio();
  };
  if (v.source === 'units') {
    const candidates = entriesWithUnitScores();
    if (!candidates.length) return showToast('No entry has unit scores yet.');
    openEntryPicker({ title: 'Which unit graph?', filter: e => candidates.includes(e), onPick: ([id]) => make(id) });
  } else {
    make(null);
  }
}

async function studioRename(kind) {
  const { cur } = studioTop(kind);
  if (!cur) return;
  const v = await askForm({ title: 'Rename', fields: [{ id: 'name', label: 'Name', value: cur.name }] });
  if (!v || !v.name.trim()) return;
  cur.name = v.name.trim();
  saveStudio();
  renderStudio();
}

async function studioDelete(kind) {
  const { cur } = studioTop(kind);
  if (!cur) return;
  const ok = await askConfirm({ title: `Delete "${cur.name}"?`, message: 'This list will be removed.', confirmLabel: 'Delete', danger: true });
  if (!ok) return;
  const key = kind === 'tier' ? 'tiers' : 'lists';
  studio[key] = studio[key].filter(l => l.id !== cur.id);
  studioCur[kind] = null;
  studioSel = null;
  saveStudio();
  renderStudio();
}

function refScore(list, ref) {
  if (list.source === 'media') return entryById(ref)?.rating || 0;
  return entryUnitMap(entryById(list.entryId))[ref]?.score || 0;
}

function refExists(list, ref) {
  if (list.source === 'media') return Boolean(entryById(ref));
  return Boolean(entryUnitMap(entryById(list.entryId))[ref]);
}

function refTitle(list, ref) {
  if (list.source === 'media') return entryById(ref)?.title || '';
  const u = entryUnitMap(entryById(list.entryId))[ref];
  return u ? `${u.group} · ${u.label}` : '';
}

function refChipHtml(list, ref, selected, onclick) {
  if (list.source === 'media') {
    const e = entryById(ref);
    if (!e) return '';
    return `<button type="button" class="tier-item ${selected ? 'sel' : ''}" onclick="${onclick}" title="${escapeHtml(e.title)}">
      <img src="${escapeHtml(e.cover_url || 'https://placehold.co/90x130/121215/3f3f46?text=?')}" alt="" loading="lazy" onerror="this.src='https://placehold.co/90x130/121215/3f3f46?text=?'">
      ${e.rating ? `<span class="ti-r">${e.rating}</span>` : ''}
    </button>`;
  }
  const u = entryUnitMap(entryById(list.entryId))[ref];
  if (!u) return '';
  const c = getScoreColorStyle(u.score);
  return `<button type="button" class="tier-unit ${selected ? 'sel' : ''}" style="background:${c.bg};color:${c.text};" onclick="${onclick}" title="${escapeHtml(u.group)}"><small>${escapeHtml(u.label)}</small><b>${fmtScore(u.score)}</b></button>`;
}

/* ---------- Tier list ---------- */
function renderTierTab(body) {
  const { cur, html: top } = studioTop('tier');
  if (!cur) {
    body.innerHTML = `${top}<div class="stats-empty-box studio-empty"><span>Rank your media or the units of one unit graph into tiers.</span><button type="button" class="btn btn-ghost" onclick="studioNew('tier')"><i data-lucide="plus"></i><span>New tier list</span></button></div>`;
    return;
  }
  cur.tiers.forEach(t => { t.items = t.items.filter(r => refExists(cur, r)); });
  cur.pool = (cur.pool || []).filter(r => refExists(cur, r));
  const sel = studioSel && studioSel.listId === cur.id ? studioSel.ref : null;

  const rows = cur.tiers.map((t, i) => `
    <div class="tier-row" onclick="tierPlace('${t.id}')">
      <div class="tier-label" style="--ti:${i};">${escapeHtml(t.label)}</div>
      <div class="tier-items">${t.items.map(r => refChipHtml(cur, r, sel === r, `event.stopPropagation(); studioPickRef('${cur.id}','${escapeHtml(r)}')`)).join('') || '<span class="tier-hint">Tap here to place</span>'}</div>
    </div>`).join('');

  body.innerHTML = `
    ${top}
    <div class="studio-actions">
      <button type="button" class="studio-act" onclick="tierAdd()"><i data-lucide="${cur.source === 'media' ? 'plus' : 'refresh-cw'}"></i><span>${cur.source === 'media' ? 'Add' : 'Sync'}</span></button>
      <button type="button" class="studio-act" onclick="tierAuto()"><i data-lucide="wand-sparkles"></i><span>Auto</span></button>
      <button type="button" class="studio-act" onclick="tierEditTiers()"><i data-lucide="sliders-horizontal"></i><span>Tiers</span></button>
      <button type="button" class="studio-act" onclick="studioRename('tier')"><i data-lucide="pencil"></i><span>Rename</span></button>
      <button type="button" class="studio-act" onclick="exportTierImage()"><i data-lucide="download"></i><span>Image</span></button>
      <button type="button" class="studio-act danger" onclick="studioDelete('tier')"><i data-lucide="trash-2"></i><span>Delete</span></button>
    </div>
    ${sel ? `<div class="studio-selbar"><span>${escapeHtml(refTitle(cur, sel))}</span><div><button type="button" class="icon-action-btn small" onclick="tierRemoveSel()" aria-label="Remove"><i data-lucide="trash-2"></i></button><button type="button" class="icon-action-btn small" onclick="studioSel=null; renderStudio()" aria-label="Cancel"><i data-lucide="x"></i></button></div></div>` : '<p class="muted studio-hint">Tap an item, then tap a tier to move it.</p>'}
    <div class="tier-board">${rows}</div>
    <div class="tier-row pool" onclick="tierPlace('pool')">
      <div class="tier-label pool-label"><i data-lucide="inbox"></i></div>
      <div class="tier-items">${cur.pool.map(r => refChipHtml(cur, r, sel === r, `event.stopPropagation(); studioPickRef('${cur.id}','${escapeHtml(r)}')`)).join('') || '<span class="tier-hint">Unranked items appear here</span>'}</div>
    </div>`;
}

function studioPickRef(listId, ref) {
  studioSel = studioSel && studioSel.listId === listId && studioSel.ref === ref ? null : { listId, ref };
  renderStudio();
}

function tierPlace(target) {
  const { cur } = studioTop('tier');
  if (!cur || !studioSel || studioSel.listId !== cur.id) return;
  const ref = studioSel.ref;
  cur.tiers.forEach(t => { t.items = t.items.filter(r => r !== ref); });
  cur.pool = cur.pool.filter(r => r !== ref);
  const dest = target === 'pool' ? null : cur.tiers.find(t => t.id === target);
  const arr = dest ? dest.items : cur.pool;
  arr.push(ref);
  arr.sort((a, b) => refScore(cur, b) - refScore(cur, a));
  studioSel = null;
  saveStudio();
  renderStudio();
}

function tierRemoveSel() {
  const { cur } = studioTop('tier');
  if (!cur || !studioSel) return;
  const ref = studioSel.ref;
  cur.tiers.forEach(t => { t.items = t.items.filter(r => r !== ref); });
  cur.pool = cur.pool.filter(r => r !== ref);
  studioSel = null;
  saveStudio();
  renderStudio();
}

function tierAdd() {
  const { cur } = studioTop('tier');
  if (!cur) return;
  const have = new Set([...cur.pool, ...cur.tiers.flatMap(t => t.items)]);
  if (cur.source === 'units') {
    const entry = entryById(cur.entryId);
    entryUnitList(entry).forEach(u => { if (!have.has(u.key)) cur.pool.push(u.key); });
    saveStudio();
    renderStudio();
    return showToast('Units synced.');
  }
  openEntryPicker({
    title: 'Add to tier list', multi: true, exclude: [...have],
    onPick: ids => { cur.pool.push(...ids); saveStudio(); renderStudio(); }
  });
}

function tierAuto() {
  const { cur } = studioTop('tier');
  if (!cur) return;
  const all = [...cur.pool, ...cur.tiers.flatMap(t => t.items)];
  cur.tiers.forEach(t => { t.items = []; });
  cur.pool = [];
  const n = cur.tiers.length;
  const rated = all.filter(r => refScore(cur, r) > 0).sort((a, b) => refScore(cur, b) - refScore(cur, a));
  const unrated = all.filter(r => !(refScore(cur, r) > 0));
  if (n === 5) {
    const bands = cur.source === 'media' ? [10, 9, 8, 7, 0] : [9.5, 9, 8, 7, 0];
    rated.forEach(r => {
      const s = refScore(cur, r);
      const idx = bands.findIndex(b => s >= b);
      cur.tiers[Math.max(0, idx)].items.push(r);
    });
  } else {
    rated.forEach((r, i) => cur.tiers[Math.min(n - 1, Math.floor((i / Math.max(1, rated.length)) * n))].items.push(r));
  }
  cur.pool = unrated;
  saveStudio();
  renderStudio();
  showToast('Sorted by score.');
}

async function tierEditTiers() {
  const { cur } = studioTop('tier');
  if (!cur) return;
  const v = await askForm({
    title: 'Tiers',
    fields: [{ id: 'labels', label: 'Names, comma-separated (2 to 8)', value: cur.tiers.map(t => t.label).join(', '), max: 80 }]
  });
  if (!v) return;
  const labels = v.labels.split(',').map(s => s.trim()).filter(Boolean).slice(0, 8);
  if (labels.length < 2) return showToast('Need at least 2 tiers.');
  const next = labels.map((l, i) => cur.tiers[i] ? { ...cur.tiers[i], label: l } : { id: rdNewId(), label: l, items: [] });
  cur.tiers.slice(labels.length).forEach(t => cur.pool.push(...t.items));
  cur.tiers = next;
  saveStudio();
  renderStudio();
}

/* ---------- Lists ---------- */
function renderListTab(body) {
  const { cur, html: top } = studioTop('list');
  if (!cur) {
    body.innerHTML = `${top}<div class="stats-empty-box studio-empty"><span>Build a ranked list of media or units.</span><button type="button" class="btn btn-ghost" onclick="studioNew('list')"><i data-lucide="plus"></i><span>New list</span></button></div>`;
    return;
  }
  cur.items = cur.items.filter(r => refExists(cur, r));
  const rows = cur.items.map((r, i) => {
    let lead, title, sub, score;
    if (cur.source === 'media') {
      const e = entryById(r);
      lead = `<img class="list-thumb" src="${escapeHtml(e.cover_url || 'https://placehold.co/72x104/121215/3f3f46?text=?')}" alt="" loading="lazy" onerror="this.src='https://placehold.co/72x104/121215/3f3f46?text=?'">`;
      title = e.title;
      sub = [...new Set((e.tracks || []).map(t => t.category))].join('/');
      score = e.rating ? `${e.rating}/10` : '–';
    } else {
      const u = entryUnitMap(entryById(cur.entryId))[r];
      const c = getScoreColorStyle(u.score);
      lead = `<span class="list-unit" style="background:${c.bg};color:${c.text};"><small>${escapeHtml(u.label)}</small></span>`;
      title = `${u.group} · ${u.label}`;
      sub = entryById(cur.entryId)?.title || '';
      score = fmtScore(u.score);
    }
    return `
      <div class="rank-row">
        <span class="rank-no">${i + 1}</span>
        ${lead}
        <div class="rank-info"><strong>${escapeHtml(title)}</strong><span>${escapeHtml(sub)}</span></div>
        <span class="rank-score">${escapeHtml(score)}</span>
        <div class="rank-ctrl">
          <button type="button" class="icon-action-btn small" onclick="listMove(${i},-1)" ${i === 0 ? 'disabled' : ''} aria-label="Up"><i data-lucide="chevron-up"></i></button>
          <button type="button" class="icon-action-btn small" onclick="listMove(${i},1)" ${i === cur.items.length - 1 ? 'disabled' : ''} aria-label="Down"><i data-lucide="chevron-down"></i></button>
          <button type="button" class="icon-action-btn small" onclick="listRemove(${i})" aria-label="Remove"><i data-lucide="x"></i></button>
        </div>
      </div>`;
  }).join('');
  body.innerHTML = `
    ${top}
    <div class="studio-actions">
      <button type="button" class="studio-act" onclick="listAdd()"><i data-lucide="plus"></i><span>Add</span></button>
      <button type="button" class="studio-act" onclick="listSortScore()"><i data-lucide="arrow-down-wide-narrow"></i><span>Sort</span></button>
      <button type="button" class="studio-act" onclick="studioRename('list')"><i data-lucide="pencil"></i><span>Rename</span></button>
      <button type="button" class="studio-act" onclick="exportListImage()"><i data-lucide="download"></i><span>Image</span></button>
      <button type="button" class="studio-act danger" onclick="studioDelete('list')"><i data-lucide="trash-2"></i><span>Delete</span></button>
    </div>
    <div class="rank-list">${rows || '<div class="stats-empty-box"><span>Empty list. Tap Add.</span></div>'}</div>`;
}

function listAdd() {
  const { cur } = studioTop('list');
  if (!cur) return;
  if (cur.source === 'media') {
    openEntryPicker({ title: 'Add to list', multi: true, exclude: cur.items, onPick: ids => { cur.items.push(...ids); saveStudio(); renderStudio(); } });
    return;
  }
  const units = entryUnitList(entryById(cur.entryId)).filter(u => u.score);
  openEntryPicker({
    title: 'Add units', multi: true, exclude: cur.items,
    rows: units.map(u => ({ id: u.key, title: `${u.group} · ${u.label}`, sub: `Score ${fmtScore(u.score)}`, tile: { ...getScoreColorStyle(u.score), label: u.label, score: fmtScore(u.score) } })),
    onPick: ids => { cur.items.push(...ids); saveStudio(); renderStudio(); }
  });
}

function listMove(i, dir) {
  const { cur } = studioTop('list');
  const j = i + dir;
  if (!cur || j < 0 || j >= cur.items.length) return;
  [cur.items[i], cur.items[j]] = [cur.items[j], cur.items[i]];
  saveStudio();
  renderStudio();
}

function listRemove(i) {
  const { cur } = studioTop('list');
  if (!cur) return;
  cur.items.splice(i, 1);
  saveStudio();
  renderStudio();
}

function listSortScore() {
  const { cur } = studioTop('list');
  if (!cur) return;
  cur.items.sort((a, b) => refScore(cur, b) - refScore(cur, a));
  saveStudio();
  renderStudio();
}

/* ---------- Compare ---------- */
function cmpPick(side) {
  openEntryPicker({
    title: side === 'a' ? 'First' : 'Second',
    onPick: ([id]) => { cmpState[side] = { id, gid: 'all' }; renderStudio(); }
  });
}

function cmpGroup(side, gid) {
  cmpState[side].gid = gid;
  renderStudio();
}

function cmpUnits(side) {
  const s = cmpState[side];
  const e = entryById(s.id);
  if (!e) return [];
  return entryUnitList(e).filter(u => s.gid === 'all' || u.gid === s.gid);
}

function cmpCard(side) {
  const s = cmpState[side];
  const e = entryById(s.id);
  if (!e) {
    return `<button type="button" class="cmp-pick empty" onclick="cmpPick('${side}')"><i data-lucide="plus"></i><span>${side === 'a' ? 'Pick first' : 'Pick second'}</span></button>`;
  }
  const groups = e.rating_groups || [];
  return `
    <div class="cmp-pick">
      <button type="button" class="cmp-pick-main" onclick="cmpPick('${side}')">
        <img src="${escapeHtml(e.cover_url || 'https://placehold.co/90x130/121215/3f3f46?text=?')}" alt="" onerror="this.src='https://placehold.co/90x130/121215/3f3f46?text=?'">
        <span>${escapeHtml(e.title)}</span>
      </button>
      ${groups.length > 1 ? `<select class="input cmp-select" onchange="cmpGroup('${side}', this.value)" aria-label="Group">
        <option value="all" ${s.gid === 'all' ? 'selected' : ''}>All groups</option>
        ${groups.map(g => `<option value="${escapeHtml(g.id)}" ${s.gid === g.id ? 'selected' : ''}>${escapeHtml(g.name || 'Group')}</option>`).join('')}
      </select>` : '<div class="cmp-select-spacer"></div>'}
    </div>`;
}

function compareChartSvg(a, b) {
  const W = 320, H = 170, L = 26, R = 8, T = 10, B = 22;
  const n = Math.max(a.length, b.length, 2);
  const x = i => L + (i * (W - L - R)) / (n - 1);
  const y = s => T + ((10 - s) / 10) * (H - T - B);
  const grid = [0, 2, 4, 6, 8, 10].map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="cmp-grid"/><text x="${L - 5}" y="${y(v) + 3}" class="cmp-axis" text-anchor="end">${v}</text>`).join('');
  const series = (arr, cls) => {
    const pts = arr.map((u, i) => (u.score ? [x(i), y(u.score)] : null)).filter(Boolean);
    return `${pts.length > 1 ? `<polyline points="${pts.map(p => p.join(',')).join(' ')}" class="cmp-line ${cls}"/>` : ''}${pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="2.6" class="cmp-dot ${cls}"/>`).join('')}`;
  };
  const ticks = [0, Math.floor((n - 1) / 2), n - 1].map(i => `<text x="${x(i)}" y="${H - 6}" class="cmp-axis" text-anchor="middle">${i + 1}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="cmp-chart" role="img" aria-label="Unit score comparison">${grid}${ticks}${series(a, 'cmp-a')}${series(b, 'cmp-b')}</svg>`;
}

function renderCompareTab(body) {
  const ea = entryById(cmpState.a.id);
  const eb = entryById(cmpState.b.id);
  let result = '<p class="muted studio-hint">Pick two media to compare their details and unit graphs.</p>';
  if (ea && eb) {
    const ua = cmpUnits('a'), ub = cmpUnits('b');
    const sa = unitStats(ua), sb = unitStats(ub);
    const totalUnits = e => (e.tracks || []).reduce((s, t) => s + (Number(t.progress) || 0), 0);
    const dates = (e, k) => (e.tracks || []).map(t => t[k]).filter(Boolean).sort()[k === 'start_date' ? 0 : (e.tracks || []).length - 1] || '–';
    const rows = [
      ['Rating', ea.rating || null, eb.rating || null, true],
      ['Unit mean', sa.mean, sb.mean, true],
      ['Best unit', sa.max, sb.max, true],
      ['Lowest unit', sa.min, sb.min, false],
      ['Scored units', sa.rated, sb.rated, true],
      ['Total units', totalUnits(ea), totalUnits(eb), true],
      ['Status', STATUS_LABELS[getEntryPrimaryStatus(ea)] || '', STATUS_LABELS[getEntryPrimaryStatus(eb)] || '', null],
      ['Category', [...new Set((ea.tracks || []).map(t => t.category))].join('/'), [...new Set((eb.tracks || []).map(t => t.category))].join('/'), null],
      ['Started', dates(ea, 'start_date') === '–' ? '–' : formatDateDisplay(dates(ea, 'start_date')), dates(eb, 'start_date') === '–' ? '–' : formatDateDisplay(dates(eb, 'start_date')), null],
      ['Finished', dates(ea, 'finish_date') === '–' ? '–' : formatDateDisplay(dates(ea, 'finish_date')), dates(eb, 'finish_date') === '–' ? '–' : formatDateDisplay(dates(eb, 'finish_date')), null]
    ];
    const cell = (v, other, better) => {
      const txt = typeof v === 'number' ? fmtScore(Math.round(v * 100) / 100) : (v === null ? '–' : v);
      const win = better !== null && typeof v === 'number' && typeof other === 'number' && (better ? v > other : v < other);
      return `<span class="${win ? 'win' : ''}">${escapeHtml(String(txt))}</span>`;
    };
    result = `
      <div class="cmp-table">
        ${rows.map(([l, a, b, better]) => `<div class="cmp-row"><div>${cell(a, b, better)}</div><em>${l}</em><div>${cell(b, a, better)}</div></div>`).join('')}
      </div>
      ${(ua.length || ub.length) ? `
        <div class="cmp-chart-wrap">
          ${compareChartSvg(ua, ub)}
          <div class="cmp-legend"><span><i class="cmp-key a"></i>${escapeHtml(ea.title)}</span><span><i class="cmp-key b"></i>${escapeHtml(eb.title)}</span></div>
        </div>` : '<p class="muted studio-hint">No unit scores to chart yet.</p>'}`;
  }
  body.innerHTML = `
    <div class="cmp-top">${cmpCard('a')}<span class="cmp-vs">vs</span>${cmpCard('b')}</div>
    ${result}`;
}

/* ---------- Image export of a unit graph ---------- */
function imgEntry() {
  return entryById(imgOpts.id);
}

function renderImageTab(body) {
  const e = imgEntry();
  const groups = e?.rating_groups || [];
  const seg = (key, opts) => `<div class="bx-seg">${opts.map(([v, l]) => `<button type="button" class="bx-seg-btn ${String(imgOpts[key]) === String(v) ? 'active' : ''}" onclick="imgSet('${key}','${v}')">${l}</button>`).join('')}</div>`;
  const tog = (key, icon, label) => `<button type="button" class="studio-act ${imgOpts[key] ? 'on' : ''}" onclick="imgToggle('${key}')" aria-pressed="${imgOpts[key]}"><i data-lucide="${icon}"></i><span>${label}</span></button>`;
  body.innerHTML = `
    <div class="studio-bar">
      <button type="button" class="studio-pick" onclick="imgPick()">
        ${e ? `<img src="${escapeHtml(e.cover_url || 'https://placehold.co/90x130/121215/3f3f46?text=?')}" alt="" onerror="this.src='https://placehold.co/90x130/121215/3f3f46?text=?'"><span>${escapeHtml(e.title)}</span>` : '<i data-lucide="plus"></i><span>Pick a unit graph</span>'}
      </button>
      ${groups.length > 1 ? `<select class="input studio-select narrow" onchange="imgSet('gid', this.value)" aria-label="Group"><option value="all">All groups</option>${groups.map(g => `<option value="${escapeHtml(g.id)}" ${imgOpts.gid === g.id ? 'selected' : ''}>${escapeHtml(g.name || 'Group')}</option>`).join('')}</select>` : ''}
    </div>
    <div class="img-controls">
      <div class="img-ctl"><span>Columns</span>${seg('cols', [['auto', 'Auto'], ['6', '6'], ['8', '8'], ['10', '10'], ['12', '12']])}</div>
      <div class="img-ctl"><span>Tile</span>${seg('size', [['s', 'S'], ['m', 'M'], ['l', 'L']])}</div>
      <div class="img-ctl"><span>Background</span>${seg('bg', [['dark', 'Black'], ['slate', 'Slate'], ['light', 'Light'], ['clear', 'Clear']])}</div>
      <div class="img-ctl"><span>Title</span><input type="text" class="input" id="img-title" value="${escapeHtml(imgOpts.title)}" placeholder="Optional title" maxlength="60" oninput="imgOpts.title=this.value; drawImageExport()"></div>
    </div>
    <div class="studio-actions five">
      ${tog('scores', 'hash', 'Scores')}
      ${tog('labels', 'tag', 'Labels')}
      ${tog('legend', 'palette', 'Legend')}
      ${tog('mean', 'activity', 'Mean')}
      ${tog('cover', 'image', 'Cover')}
    </div>
    <div class="img-preview"><canvas id="img-canvas"></canvas></div>
    <div class="img-actions">
      <button type="button" class="btn btn-ghost" onclick="imgDownload()"><i data-lucide="download"></i><span>Download</span></button>
      <button type="button" class="btn btn-ghost" onclick="imgShare()"><i data-lucide="share-2"></i><span>Share</span></button>
    </div>`;
}

function imgPick() {
  const c = entriesWithUnitScores();
  if (!c.length) return showToast('No entry has unit scores yet.');
  openEntryPicker({ title: 'Unit graph', filter: e => c.includes(e), onPick: ([id]) => { imgOpts.id = id; imgOpts.gid = 'all'; renderStudio(); } });
}

function imgSet(key, val) {
  imgOpts[key] = val;
  renderStudio();
}

function imgToggle(key) {
  imgOpts[key] = !imgOpts[key];
  renderStudio();
}

function loadImageCors(url) {
  return new Promise(resolve => {
    if (!url) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const t = setTimeout(() => resolve(null), 6000);
    img.onload = () => { clearTimeout(t); resolve(img); };
    img.onerror = () => { clearTimeout(t); resolve(null); };
    img.src = url;
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

async function renderUnitGraphToCanvas(canvas, o, withCover = true) {
  const e = entryById(o.id);
  if (!e) return false;
  const palette = { dark: ['#0b0b0d', '#f4f4f5', '#8b8b95'], slate: ['#2b2b31', '#f4f4f5', '#a0a0ab'], light: ['#ffffff', '#111113', '#6b6b75'], clear: [null, '#f4f4f5', '#a1a1aa'] }[o.bg] || ['#0b0b0d', '#f4f4f5', '#8b8b95'];
  const [bg, fg, muted] = palette;
  const groups = (e.rating_groups || []).filter(g => o.gid === 'all' || g.id === o.gid);
  const sections = groups.map(g => ({ g, units: entryUnitList({ rating_groups: [g] }) })).filter(s => s.units.length);
  if (!sections.length) return false;

  const W = 1080, pad = 48, gap = 8, innerW = W - pad * 2;
  const baseSize = { s: 52, m: 72, l: 96 }[o.size] || 72;
  let cols, size;
  if (o.cols === 'auto') { cols = Math.max(1, Math.floor((innerW + gap) / (baseSize + gap))); size = baseSize; }
  else { cols = Number(o.cols) || 10; size = Math.floor((innerW - gap * (cols - 1)) / cols); }

  const cover = withCover && o.cover ? await loadImageCors(e.cover_url) : null;
  const allUnits = sections.flatMap(s => s.units);
  const st = unitStats(allUnits);
  const title = (o.title || '').trim() || e.title;
  const headH = cover ? 190 : 110;

  let y = pad + headH;
  const secLayout = sections.map(s => {
    const rows = Math.ceil(s.units.length / cols);
    const head = sections.length > 1 ? 44 : 0;
    const h = head + rows * (size + gap);
    const out = { ...s, y, head, rows, h };
    y += h + 18;
    return out;
  });
  const legendH = o.legend ? 56 : 0;
  const H = y + legendH + pad - 18;

  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);
  if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); }

  const font = (w, px) => `${w} ${px}px Inter, system-ui, -apple-system, sans-serif`;
  let tx = pad;
  if (cover) {
    const ch = 150, cw = 100;
    ctx.save();
    roundRect(ctx, pad, pad, cw, ch, 12);
    ctx.clip();
    const r = Math.max(cw / cover.width, ch / cover.height);
    ctx.drawImage(cover, pad + (cw - cover.width * r) / 2, pad + (ch - cover.height * r) / 2, cover.width * r, cover.height * r);
    ctx.restore();
    tx = pad + cw + 24;
  }
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = fg;
  ctx.font = font(700, 40);
  let t = title;
  while (ctx.measureText(t).width > W - tx - pad && t.length > 4) t = t.slice(0, -2);
  if (t !== title) t += '…';
  ctx.fillText(t, tx, pad + 40);
  if (o.mean) {
    ctx.fillStyle = muted;
    ctx.font = font(500, 22);
    ctx.fillText(`Mean ${fmtScore(st.mean === null ? null : Math.round(st.mean * 100) / 100)}  ·  ${st.rated}/${st.n} units scored`, tx, pad + 80);
  }

  secLayout.forEach(s => {
    if (s.head) {
      ctx.fillStyle = fg;
      ctx.font = font(700, 24);
      ctx.fillText(s.g.name || 'Group', pad, s.y + 28);
      const ss = unitStats(s.units);
      ctx.fillStyle = muted;
      ctx.font = font(500, 18);
      ctx.textAlign = 'right';
      ctx.fillText(`Mean ${fmtScore(ss.mean === null ? null : Math.round(ss.mean * 100) / 100)}`, W - pad, s.y + 28);
      ctx.textAlign = 'left';
    }
    s.units.forEach((u, i) => {
      const cx = pad + (i % cols) * (size + gap);
      const cy = s.y + s.head + Math.floor(i / cols) * (size + gap);
      const c = getScoreColorStyle(u.score);
      roundRect(ctx, cx, cy, size, size, Math.max(6, size * 0.14));
      ctx.fillStyle = c.bg;
      ctx.fill();
      if (!u.score) { ctx.strokeStyle = muted; ctx.globalAlpha = 0.4; ctx.lineWidth = 1.5; ctx.stroke(); ctx.globalAlpha = 1; }
      ctx.fillStyle = c.text;
      if (o.labels) {
        ctx.globalAlpha = 0.7;
        ctx.font = font(600, Math.max(10, Math.round(size * 0.18)));
        ctx.textAlign = 'left';
        ctx.fillText(u.label, cx + size * 0.12, cy + size * 0.28);
        ctx.globalAlpha = 1;
      }
      if (o.scores && u.score) {
        ctx.font = font(800, Math.max(13, Math.round(size * 0.3)));
        ctx.textAlign = 'center';
        ctx.fillText(fmtScore(u.score), cx + size / 2, cy + size * (o.labels ? 0.72 : 0.6));
        ctx.textAlign = 'left';
      }
    });
  });

  if (o.legend) {
    let lx = pad;
    const ly = H - pad - 8;
    ctx.font = font(500, 20);
    [...userPreferences.graphColors, { label: 'Unrated', bg: '#3f3f46' }].forEach(t => {
      const label = String(t.label);
      const w = ctx.measureText(label).width + 36;
      if (lx + w > W - pad) return;
      ctx.beginPath();
      ctx.arc(lx + 8, ly - 7, 7, 0, Math.PI * 2);
      ctx.fillStyle = t.bg;
      ctx.fill();
      ctx.strokeStyle = muted;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = muted;
      ctx.fillText(label, lx + 24, ly);
      lx += w + 10;
    });
  }
  return true;
}

async function drawImageExport() {
  const canvas = document.getElementById('img-canvas');
  if (!canvas) return;
  const token = ++imgToken;
  if (!imgEntry()) {
    canvas.width = 600; canvas.height = 160;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 600, 160);
    return;
  }
  const buffer = document.createElement('canvas');
  try { await document.fonts.ready; } catch {}
  const ok = await renderUnitGraphToCanvas(buffer, imgOpts, true);
  if (token !== imgToken || !document.getElementById('img-canvas')) return;
  if (!ok) { canvas.width = 600; canvas.height = 160; return; }
  canvas.width = buffer.width;
  canvas.height = buffer.height;
  canvas.getContext('2d').drawImage(buffer, 0, 0);
}

function canvasToBlobSafe(canvas) {
  return new Promise(resolve => {
    try { canvas.toBlob(b => resolve(b), 'image/png'); } catch { resolve(null); }
  });
}

async function imgBlob() {
  if (!imgEntry()) { showToast('Pick a unit graph first.'); return null; }
  const c = document.createElement('canvas');
  try { await document.fonts.ready; } catch {}
  await renderUnitGraphToCanvas(c, imgOpts, true);
  let blob = await canvasToBlobSafe(c);
  if (!blob) {
    await renderUnitGraphToCanvas(c, imgOpts, false);
    blob = await canvasToBlobSafe(c);
    if (blob) showToast('Cover skipped (its host blocks export).');
  }
  return blob;
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function imgDownload() {
  const blob = await imgBlob();
  if (blob) downloadBlob(blob, `${(imgEntry().title || 'graph').replace(/[^\w-]+/g, '-').slice(0, 40)}-unit-graph.png`);
}

async function imgShare() {
  const blob = await imgBlob();
  if (!blob) return;
  const file = new File([blob], 'unit-graph.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: imgEntry().title }); } catch {}
  } else {
    downloadBlob(blob, 'unit-graph.png');
  }
}

/* ---------- image export for tier lists and lists ---------- */
async function drawBoardImage(kind) {
  const { cur } = studioTop(kind);
  if (!cur) return null;
  const W = 1080, pad = 40;
  const items = kind === 'tier' ? [...cur.tiers.map(t => ({ label: t.label, refs: t.items })), { label: '', refs: [] }].slice(0, cur.tiers.length) : [{ label: '', refs: cur.items }];
  const isMedia = cur.source === 'media';
  const cw = isMedia ? 84 : 72, ch = isMedia ? 120 : 72, gap = 8, labelW = kind === 'tier' ? 110 : 0;
  const perRow = Math.max(1, Math.floor((W - pad * 2 - labelW + gap) / (cw + gap)));
  const imgs = {};
  if (isMedia) {
    const refs = [...new Set(items.flatMap(i => i.refs))];
    await Promise.all(refs.map(async r => { imgs[r] = await loadImageCors(entryById(r)?.cover_url); }));
  }
  const rowsH = items.map(i => Math.max(1, Math.ceil(i.refs.length / perRow)) * (ch + gap) + gap);
  const H = pad * 2 + 56 + rowsH.reduce((a, b) => a + b, 0) + (kind === 'tier' ? items.length * 6 : 0);
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0b0b0d'; ctx.fillRect(0, 0, W, H);
  const font = (w, px) => `${w} ${px}px Inter, system-ui, sans-serif`;
  ctx.fillStyle = '#f4f4f5'; ctx.font = font(700, 34); ctx.fillText(cur.name, pad, pad + 30);
  let y = pad + 56;
  items.forEach((it, idx) => {
    const h = rowsH[idx];
    ctx.fillStyle = '#16161a'; roundRect(ctx, pad, y, W - pad * 2, h, 14); ctx.fill();
    if (kind === 'tier') {
      const shade = Math.max(0.18, 0.8 - idx * 0.12);
      ctx.fillStyle = `rgba(244,244,245,${shade})`;
      roundRect(ctx, pad, y, labelW - 10, h, 14); ctx.fill();
      ctx.fillStyle = '#0b0b0d'; ctx.font = font(800, 44); ctx.textAlign = 'center';
      ctx.fillText(it.label, pad + (labelW - 10) / 2, y + h / 2 + 15); ctx.textAlign = 'left';
    }
    it.refs.forEach((r, i) => {
      const x = pad + labelW + gap + (i % perRow) * (cw + gap);
      const yy = y + gap + Math.floor(i / perRow) * (ch + gap);
      if (isMedia) {
        ctx.save(); roundRect(ctx, x, yy, cw, ch, 8); ctx.clip();
        const im = imgs[r];
        if (im) { const s = Math.max(cw / im.width, ch / im.height); ctx.drawImage(im, x + (cw - im.width * s) / 2, yy + (ch - im.height * s) / 2, im.width * s, im.height * s); }
        else { ctx.fillStyle = '#26262d'; ctx.fillRect(x, yy, cw, ch); }
        ctx.restore();
      } else {
        const u = entryUnitMap(entryById(cur.entryId))[r];
        if (!u) return;
        const c = getScoreColorStyle(u.score);
        ctx.fillStyle = c.bg; roundRect(ctx, x, yy, cw, ch, 10); ctx.fill();
        ctx.fillStyle = c.text; ctx.font = font(600, 13); ctx.fillText(u.label, x + 8, yy + 20);
        ctx.font = font(800, 24); ctx.textAlign = 'center'; ctx.fillText(fmtScore(u.score), x + cw / 2, yy + ch * 0.72); ctx.textAlign = 'left';
      }
    });
    y += h + 6;
  });
  return canvas;
}

async function exportBoard(kind) {
  const canvas = await drawBoardImage(kind);
  if (!canvas) return;
  const blob = await canvasToBlobSafe(canvas);
  if (!blob) return showToast('Export blocked by a cover host. Try Units or fewer covers.');
  downloadBlob(blob, `${studioTop(kind).cur.name.replace(/[^\w-]+/g, '-')}.png`);
}

function exportTierImage() { exportBoard('tier'); }
function exportListImage() { exportBoard('list'); }

/* ============================================================================
   LOGS (day / week / month / year)
   ============================================================================ */
let logsRange = 'week';
let logsOffset = 0;
let logsFilter = 'all';

function isoOf(d) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function localIsoFromStamp(stamp) {
  const d = new Date(stamp);
  return isNaN(d.getTime()) ? '' : isoOf(d);
}

function logsBounds() {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  let start, end, label;
  if (logsRange === 'day') {
    start = new Date(now); start.setDate(start.getDate() + logsOffset); end = new Date(start);
    label = logsOffset === 0 ? 'Today' : (logsOffset === -1 ? 'Yesterday' : start.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }));
  } else if (logsRange === 'week') {
    const dow = (now.getDay() + 6) % 7;
    start = new Date(now); start.setDate(start.getDate() - dow + logsOffset * 7);
    end = new Date(start); end.setDate(end.getDate() + 6);
    label = logsOffset === 0 ? 'This week' : `${start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} – ${end.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  } else if (logsRange === 'month') {
    start = new Date(now.getFullYear(), now.getMonth() + logsOffset, 1);
    end = new Date(start.getFullYear(), start.getMonth() + 1, 0);
    label = start.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  } else {
    start = new Date(now.getFullYear() + logsOffset, 0, 1);
    end = new Date(start.getFullYear(), 11, 31);
    label = String(start.getFullYear());
  }
  return { start: isoOf(start), end: isoOf(end), label };
}

function buildLogEvents() {
  const ev = [];
  allEntries.forEach(e => {
    const cats = [...new Set((e.tracks || []).map(t => t.category))].join('/');
    (e.tracks || []).forEach(t => {
      if (t.start_date) ev.push({ date: t.start_date, kind: 'start', title: e.title, sub: `Started · ${t.category}`, id: e.id });
      if (t.finish_date) ev.push({ date: t.finish_date, kind: 'finish', title: e.title, sub: `Finished · ${t.category}${e.rating ? ` · ${e.rating}/10` : ''}`, id: e.id });
    });
    if (e.created_at) ev.push({ date: localIsoFromStamp(e.created_at), time: new Date(e.created_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }), kind: 'add', title: e.title, sub: `Added · ${cats}`, id: e.id });
  });
  allNotes.forEach(n => {
    const p = parseNotePayload(n.content);
    const plain = stripHtmlToText(p.bodyHtml).trim();
    const title = plain || (p.items[0]?.t ? p.items[0].t : NOTE_TYPES[p.type].label);
    ev.push({ date: localIsoFromStamp(n.created_at), time: new Date(n.created_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }), kind: 'note', title: title.slice(0, 90), sub: NOTE_TYPES[p.type].label, note: true });
  });
  return ev.filter(x => x.date);
}

const LOG_META = {
  start: { icon: 'play', label: 'Started' },
  finish: { icon: 'check-circle-2', label: 'Finished' },
  add: { icon: 'plus-circle', label: 'Added' },
  note: { icon: 'notebook-pen', label: 'Notes' }
};

function setLogsRange(r) {
  logsRange = r;
  logsOffset = 0;
  document.querySelectorAll('#logs-range .bx-seg-btn').forEach(b => b.classList.toggle('active', b.dataset.val === r));
  renderLogs();
}

function shiftLogs(dir) {
  logsOffset += dir;
  renderLogs();
}

function resetLogs() {
  logsOffset = 0;
  renderLogs();
}

function setLogsFilter(f) {
  logsFilter = f;
  renderLogs();
}

function renderLogs() {
  const list = document.getElementById('logs-list');
  if (!list) return;
  const { start, end, label } = logsBounds();
  document.getElementById('logs-label').textContent = label;
  const all = buildLogEvents().filter(e => e.date >= start && e.date <= end);
  const counts = { start: 0, finish: 0, add: 0, note: 0 };
  all.forEach(e => { counts[e.kind]++; });

  document.getElementById('logs-summary').textContent = all.length ? `${all.length} ${all.length === 1 ? 'event' : 'events'} · ${label}` : label;
  document.getElementById('logs-stats').innerHTML = Object.keys(LOG_META).map(k => `
    <div class="log-stat"><strong>${counts[k]}</strong><span>${LOG_META[k].label}</span></div>`).join('');
  document.getElementById('logs-filter').innerHTML = ['all', ...Object.keys(LOG_META)].map(k =>
    `<button type="button" class="quick-pill ${logsFilter === k ? 'active' : ''}" onclick="setLogsFilter('${k}')">${k === 'all' ? 'All' : LOG_META[k].label}</button>`).join('');

  if (!currentUser) { list.innerHTML = '<div class="stats-empty-box"><span>Sign in to see logs.</span></div>'; return; }
  const items = all.filter(e => logsFilter === 'all' || e.kind === logsFilter)
    .sort((a, b) => (a.date === b.date ? (b.time || '').localeCompare(a.time || '') : (a.date < b.date ? 1 : -1)))
    .slice(0, 400);
  if (!items.length) { list.innerHTML = '<div class="stats-empty-box"><span>Nothing logged in this period.</span></div>'; return; }

  const byYear = logsRange === 'year';
  const groups = {};
  items.forEach(e => {
    const key = byYear ? e.date.slice(0, 7) : e.date;
    (groups[key] = groups[key] || []).push(e);
  });
  list.innerHTML = Object.keys(groups).map(key => {
    const d = new Date(byYear ? `${key}-01T00:00:00` : `${key}T00:00:00`);
    const head = byYear ? d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
    return `
      <div class="log-group">
        <div class="log-head"><strong>${head}</strong><span>${groups[key].length}</span></div>
        ${groups[key].map(e => `
          <button type="button" class="log-row" onclick="${e.note ? "switchPage('notes')" : `openDetailModal('${e.id}')`}">
            <span class="log-icon"><i data-lucide="${LOG_META[e.kind].icon}"></i></span>
            <span class="log-main"><strong>${escapeHtml(e.title)}</strong><em>${escapeHtml(e.sub)}${byYear ? ` · ${formatDateDisplay(e.date)}` : ''}</em></span>
            <span class="log-time">${e.time || ''}</span>
          </button>`).join('')}
      </div>`;
  }).join('');
  refreshIcons();
}

function drawerGo(page) {
  toggleNavDrawer(false);
  switchPage(page);
  window.scrollTo({ top: 0 });
}

function drawerAuthAction() {
  toggleNavDrawer(false);
  if (currentUser) {
    handleLogout();
  } else {
    switchPage('settings');
    switchSettingsTab('account');
  }
}

function syncDrawerAuth() {
  const btn = document.getElementById('drawer-auth-btn');
  const role = document.getElementById('drawer-role');
  if (role) role.textContent = currentUser ? 'Admin Authenticated' : 'Guest Mode';
  if (btn) btn.innerHTML = currentUser
    ? '<i data-lucide="log-out"></i><span>Sign out</span>'
    : '<i data-lucide="log-in"></i><span>Sign in</span>';
  refreshIcons();
}

function switchPage(page) {
  activePage = page;
  document.querySelectorAll('.page').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(el => el.classList.toggle('active', el.dataset.page === page));
  document.querySelectorAll('.drawer-item').forEach(el => el.classList.toggle('active', el.dataset.page === page));
  document.querySelectorAll('.bn-item').forEach(el => el.classList.toggle('active', el.dataset.page === page));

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
  if (page === 'studio') { renderStudio(); loadStudio(); }
  if (page === 'logs') renderLogs();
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

  const ddLabel = document.getElementById('label-ratingPick');
  if (ddLabel) ddLabel.textContent = cleanScore ? `${cleanScore}/10` : 'Unrated';

  if (cleanScore && OVERALL_RATING_DEFINITIONS[cleanScore]) {
    const def = OVERALL_RATING_DEFINITIONS[cleanScore];
    defBox.innerHTML = `<strong>${def.score}/10</strong> · ${escapeHtml(def.label)}`;
  } else {
    defBox.innerHTML = `<span class="muted">Pick 1–10</span>`;
  }
}

function selectOverallRating(score) {
  renderOverallRatingPickerButtons(score);
  document.querySelectorAll('.c-select.open').forEach(el => el.classList.remove('open', 'open-up'));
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
    showToast('Add unit scores in the Graph tab first.');
    return;
  }
  const exactMean = scores.reduce((a, b) => a + b, 0) / scores.length;
  const roundedInt = sanitizeOverallRating(Math.round(exactMean));
  selectOverallRating(roundedInt);
  showToast(`Mean ${exactMean.toFixed(2)} → ${roundedInt}/10 (${OVERALL_RATING_DEFINITIONS[roundedInt].label}).`);
}

/* ============================================================================
   9. AUTHENTICATION & ACCESS CONTROL
   ============================================================================ */
/* ---------- private website: login gate ---------- */
async function handleGateLogin(e) {
  e.preventDefault();
  const btn = document.getElementById('gate-btn');
  const err = document.getElementById('gate-error');
  const email = document.getElementById('gate-email').value.trim();
  const password = document.getElementById('gate-password').value;
  err.textContent = '';
  btn.disabled = true;
  btn.textContent = 'Signing in...';
  const { error } = await db.auth.signInWithPassword({ email, password });
  btn.disabled = false;
  btn.textContent = 'Sign in';
  if (error) {
    err.textContent = /invalid/i.test(error.message) ? 'Wrong email or password.' : error.message;
    document.getElementById('gate-password').select();
  } else {
    document.getElementById('gate-password').value = '';
  }
}

function toggleGatePass() {
  const input = document.getElementById('gate-password');
  const show = input.type === 'password';
  input.type = show ? 'text' : 'password';
  const btn = document.querySelector('.gate-eye');
  btn.innerHTML = `<i data-lucide="${show ? 'eye-off' : 'eye'}"></i>`;
  refreshIcons();
}

let appBooted = false;

async function reloadAllData() {
  await Promise.all([loadProfile(), loadMedia(), loadNotes()]);
  renderFilterCascadeL1();
  renderSortPopoverOptions();
  renderQuickFilterPills();
  renderHome();
}

function updateAuthState(user) {
  const wasLogged = Boolean(currentUser);
  currentUser = user;
  const isLogged = Boolean(user);
  document.body.classList.toggle('is-locked', !isLogged);
  document.body.classList.remove('auth-checking');
  if (isLogged && !wasLogged && appBooted) reloadAllData();
  if (isLogged && !cloudLoaded) loadCloudConfig();
  if (!isLogged) { cloudLoaded = false; studioLoaded = false; studio = { tiers: [], lists: [] }; }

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
  syncDrawerAuth();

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

  applySiteIdentity();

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
  const densityMap = { comfortable: 'Comfortable', compact: 'Compact' };
  const viewMap = { grid: 'Grid View', list: 'List View' };
  const sortMap = { rating: 'Overall Rating', updated: 'Last Updated', units: 'Total Units', title: 'Title' };

  pickCSelect('uiDensity', localUiPrefs.density, null, densityMap[localUiPrefs.density] || 'Comfortable');
  pickCSelect('defLibView', localUiPrefs.defaultView, null, viewMap[localUiPrefs.defaultView] || 'Grid View');
  pickCSelect('defLibSort', localUiPrefs.defaultSort, null, sortMap[localUiPrefs.defaultSort] || 'Overall Rating');
  pickCSelect('defStreakMin', String(localUiPrefs.defaultStreakMin), null, `${Number(localUiPrefs.defaultStreakMin).toFixed(1)}+ Units`);
  renderThemePicker();
}

function saveLocalUiSettings() {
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
  notes:   { def: 'orig', max: 1600, label: 'Image',  options: [['orig', 'Original'], ['16:9', '16:9'], ['4:3', '4:3'], ['1:1', '1:1']] },
  icons:   { def: '1:1',  max: 512,  label: 'Icon',   format: 'png', options: [['1:1', '1:1']] }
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

  if (st.preset.format === 'png') {
    out.toBlob(png => finish(png, 'png'), 'image/png');
    return;
  }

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

function formatDateTimeLabel(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return '';
  const date = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
  return `${date} · ${time}`;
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
  const drawerTotal = document.getElementById('drawer-total-badge');
  if (drawerTotal) drawerTotal.textContent = allEntries.length;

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

  if (w.favs !== false) sections.push(renderFavsSection());

  if (w.kpis !== false) {
    sections.push(`
      <div class="home-kpi-strip kpi-fill">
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
          <h3 class="section-title">Latest notes</h3>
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
              const doneN = parsed.items.filter(i => i.d).length;
              const summary = parsed.type === 'note'
                ? (plain || 'Note')
                : `${doneN}/${parsed.items.length} done${plain ? ` · ${plain}` : ''}`;
              return `
                <article class="home-note-card" onclick="switchPage('notes')">
                  <div class="home-note-meta-top">
                    ${noteTypePillHtml(parsed.type) || '<span></span>'}
                    <span class="home-note-date">${formatDateTimeLabel(n.created_at)}</span>
                  </div>
                  <div class="home-note-text">${escapeHtml(summary)}</div>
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

/* ---------- Home: 4 favourite media ---------- */
let favEditMode = false;

function favIds() {
  const arr = Array.isArray(webCfg.favs) ? webCfg.favs : [];
  return [0, 1, 2, 3].map(i => (arr[i] && allEntries.some(e => e.id === arr[i])) ? arr[i] : null);
}

function saveFavs(list) {
  webCfg.favs = list;
  queueCloudSave(CLOUD_ROW_WEB);
  renderHome();
}

function toggleFavEdit() {
  favEditMode = !favEditMode;
  renderHome();
}

function addFavSlot(slot) {
  if (!currentUser) return;
  const current = favIds();
  openEntryPicker({
    title: 'Pick a favourite',
    exclude: current.filter(Boolean),
    onPick: ([id]) => {
      const next = [...current];
      next[slot] = id;
      saveFavs(next);
    }
  });
}

function removeFav(slot) {
  const next = [...favIds()];
  next[slot] = null;
  saveFavs(next);
}

function renderFavsSection() {
  const slots = favIds();
  const slotHtml = slots.map((id, i) => {
    const e = id ? allEntries.find(x => x.id === id) : null;
    if (!e) {
      return `<button type="button" class="fav-slot empty" onclick="addFavSlot(${i})" aria-label="Add favourite">
        <span class="fav-cover"><i data-lucide="plus"></i></span>
        <span class="fav-title">Add</span>
      </button>`;
    }
    return `<div class="fav-slot" role="button" tabindex="0" onclick="${favEditMode ? `addFavSlot(${i})` : `openDetailModal('${e.id}')`}">
      <span class="fav-cover">
        <img src="${escapeHtml(e.cover_url || 'https://placehold.co/180x260/121215/3f3f46?text=?')}" alt="" loading="lazy" onerror="this.src='https://placehold.co/180x260/121215/3f3f46?text=?'">
        ${e.rating ? `<span class="fav-rating">${e.rating}</span>` : ''}
        ${favEditMode ? `<button type="button" class="fav-x" onclick="event.stopPropagation(); removeFav(${i})" aria-label="Remove"><i data-lucide="x"></i></button>` : ''}
      </span>
      <span class="fav-title">${escapeHtml(e.title)}</span>
    </div>`;
  }).join('');
  return `
    <section class="home-block favs-block">
      <div class="section-header-row">
        <h3 class="section-title">Favourites</h3>
        ${currentUser ? `<button type="button" class="link-action-btn" onclick="toggleFavEdit()" aria-label="Edit favourites"><i data-lucide="${favEditMode ? 'check' : 'pencil'}"></i></button>` : ''}
      </div>
      <div class="favs-grid">${slotHtml}</div>
    </section>`;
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
    graph: 'all',
    year: 'all',
    yearBy: 'any'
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
  if (filterState.year && filterState.year !== 'all') parts.push(`Year: ${yearFilterLabel()}`);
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
  filterState = { ...filterState, year: 'all', yearBy: 'any', ...(view.filters || {}) };
  if (view.sort) sortState = { ...sortState, ...view.sort };
  renderQuickFilterPills();
  renderFilterCascadeL1();
  renderSortPopoverOptions();
  renderList();
}

async function deleteSavedCustomView(viewId, event) {
  event.stopPropagation();
  const view = savedLibraryViews.find(v => v.id === viewId);
  const ok = await askConfirm({
    title: 'Delete this view?',
    message: view ? `"${view.name}" will be removed from your saved views.` : '',
    confirmLabel: 'Delete',
    danger: true,
    icon: 'bookmark-x'
  });
  if (!ok) return;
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

function getAllEntryYears() {
  const years = new Set();
  allEntries.forEach(e => (e.tracks || []).forEach(t => {
    [t.start_date, t.finish_date].forEach(d => {
      const y = String(d || '').slice(0, 4);
      if (/^\d{4}$/.test(y)) years.add(y);
    });
  }));
  return [...years].sort((a, b) => b.localeCompare(a));
}

function entryMatchesYear(item) {
  const year = filterState.year;
  if (!year || year === 'all') return true;
  const by = filterState.yearBy || 'any';
  return (item.tracks || []).some(t => {
    const s = String(t.start_date || '').slice(0, 4);
    const f = String(t.finish_date || '').slice(0, 4);
    if (by === 'start') return s === year;
    if (by === 'finish') return f === year;
    return s === year || f === year;
  });
}

function yearFilterLabel() {
  if (!filterState.year || filterState.year === 'all') return 'All';
  const by = { start: 'start', finish: 'finish', any: 'start/finish' }[filterState.yearBy || 'any'];
  return `${filterState.year} (${by})`;
}

function setYearBy(mode, event) {
  if (event) event.stopPropagation();
  filterState.yearBy = mode;
  activeQuickFilterId = '';
  renderQuickFilterPills();
  renderFilterCascadeL1();
  if (activeFilterSubmenu) openFilterSubmenu(activeFilterSubmenu);
  renderList();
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
    { key: 'year', label: 'Year', val: yearFilterLabel(), active: Boolean(filterState.year) && filterState.year !== 'all' },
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
  } else if (key === 'year') {
    l2Title.textContent = 'Year';
    const by = filterState.yearBy || 'any';
    const years = getAllEntryYears();
    const seg = [['any', 'Either'], ['start', 'Start'], ['finish', 'Finish']].map(([v, l]) =>
      `<button type="button" class="year-seg-btn ${by === v ? 'active' : ''}" onclick="setYearBy('${v}', event)">${l}</button>`
    ).join('');
    const yearItems = ['all', ...years].map(y => `
      <button type="button" class="cascade-item ${(filterState.year || 'all') === y ? 'active' : ''}"
              onclick="setFilterField('year', '${y}', event)">
        <span>${y === 'all' ? 'All years' : y}</span>
      </button>
    `).join('');
    l2Body.innerHTML = `
      <div class="year-seg">${seg}</div>
      ${years.length ? yearItems : '<div class="cascade-confirm-text" style="padding:10px;">No start or finish dates yet.</div>'}
    `;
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
  if (filterState.year && filterState.year !== 'all') count++;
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
  if (filterState.year && filterState.year !== 'all') chips.push({ label: `Year: ${yearFilterLabel()}`, clear: () => setFilterField('year', 'all') });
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

    return matchesStatus && matchesCat && matchesGenre && entryMatchesYear(item) && matchesSearch && matchesRMin && matchesRMax && matchesUMin && matchesUMax && matchesGraph;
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
          </div>
        </article>
      `;
    }).join('');
  } else {
    container.className = 'media-list';
    container.innerHTML = filtered.map(item => {
      const cover = item.cover_url || fallbackCover;
      const listCats = [...new Set(item.tracks.map(t => t.category))].join('/');
      const listStatus = STATUS_LABELS[getEntryPrimaryStatus(item)] || '';
      const listUnits = formatCombinedProgressCompact(getCombinedProgress(item.tracks));
      const summary = `${listCats} · ${listStatus} · ${listUnits}`;
      const isChecked = batchSelectedIds.has(item.id);
      const clickHandler = batchMode ? `toggleBatchSelectEntry('${item.id}')` : `openDetailModal('${item.id}')`;

      return `
        <article class="list-item ${batchMode ? 'batch-mode-row' : ''} ${isChecked ? 'batch-selected' : ''}" onclick="${clickHandler}">
          <div class="item-left">
            ${batchMode ? `<span class="list-batch-check ${isChecked ? 'checked' : ''}"><i data-lucide="check"></i></span>` : ''}
            <img class="item-thumb" src="${escapeHtml(cover)}" alt="${escapeHtml(item.title)}" loading="lazy" onerror="this.src='${fallbackCover}'">
            <div class="item-info">
              <div class="item-title">${escapeHtml(item.title)}</div>
              <div class="item-meta">${escapeHtml(summary)}</div>
            </div>
          </div>
          <span class="list-rating ${item.rating ? '' : 'empty'}" title="Rating">${item.rating ? item.rating : '–'}</span>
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
  const preview = document.getElementById('batch-sel-preview');

  if (countEl) countEl.textContent = `${count} selected`;
  if (openBtn) openBtn.disabled = count === 0;
  if (popTitle) popTitle.textContent = `Edit ${count} ${count === 1 ? 'entry' : 'entries'}`;
  if (preview) {
    const titles = allEntries.filter(e => batchSelectedIds.has(e.id)).map(e => e.title);
    preview.textContent = titles.slice(0, 3).join(', ') + (titles.length > 3 ? ` +${titles.length - 3} more` : '');
  }
  if (count === 0) closeBatchPopover();
  refreshIcons();
}

let batchStep = 'form';

function toggleBatchPopover(event) {
  if (event) event.stopPropagation();
  if (batchSelectedIds.size === 0) return;
  const sheet = document.getElementById('batch-sheet');
  if (!sheet) return;
  if (sheet.classList.contains('active')) {
    closeBatchPopover();
    return;
  }
  const catMenu = document.getElementById('bx-cat-menu');
  if (catMenu && catMenu.children.length <= 1) {
    catMenu.innerHTML = ['keep', ...FORMAT_CATEGORIES].map((c, i) =>
      `<div class="c-opt ${i === 0 ? 'active' : ''}" data-val="${escapeHtml(c)}" onclick="pickCSelect('bxCat','${escapeHtml(c)}',onBatchFieldChange,'${c === 'keep' ? 'Keep' : escapeHtml(c)}')">${c === 'keep' ? 'Keep' : escapeHtml(c)}</div>`
    ).join('');
  }
  resetBatchPopoverFields();
  backToBatchForm();
  updateBatchBarUi();
  sheet.classList.add('active');
  syncModalScrollLock();
  onBatchFieldChange();
  refreshIcons();
}

function closeBatchPopover() {
  const sheet = document.getElementById('batch-sheet');
  if (sheet && sheet.classList.contains('active')) {
    sheet.classList.remove('active');
    syncModalScrollLock();
  }
}

function bxSet(hid, val) {
  const hidden = document.getElementById(hid);
  if (!hidden) return;
  hidden.value = val;
  syncBxSegs();
  onBatchFieldChange();
}

function syncBxSegs() {
  document.querySelectorAll('#batch-sheet .bx-seg').forEach(seg => {
    const hidden = document.getElementById(seg.dataset.for);
    seg.querySelectorAll('.bx-seg-btn').forEach(b => b.classList.toggle('active', hidden && b.dataset.val === hidden.value));
  });
}

function resetBatchPopoverFields() {
  batchDeleteConfirmed = false;
  ['bx-rating-act', 'bx-prog-act', 'bx-start-act', 'bx-finish-act', 'bx-rewatch-act', 'bx-graph-act'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = 'keep';
  });
  pickCSelect('bxStatus', 'keep', null, 'Keep');
  pickCSelect('bxCat', 'keep', null, 'Keep');
  ['bx-rating-val', 'bx-prog-val', 'bx-rewatch-val', 'bx-genres-add', 'bx-genres-remove', 'bx-tags-add', 'bx-tags-remove'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  ['bx-start-val', 'bx-finish-val'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.value = ''; syncDateField(el); }
  });
  syncBxSegs();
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

function getBatchPlan() {
  const v = id => document.getElementById(id)?.value ?? '';
  const plan = {
    statusAct: v('bx-status') || 'keep',
    ratingAct: v('bx-rating-act') || 'keep',
    ratingVal: sanitizeOverallRating(v('bx-rating-val')),
    progAct: v('bx-prog-act') || 'keep',
    progVal: parseInt(v('bx-prog-val'), 10),
    startAct: v('bx-start-act') || 'keep',
    startVal: v('bx-start-val'),
    finishAct: v('bx-finish-act') || 'keep',
    finishVal: v('bx-finish-val'),
    catVal: v('bx-cat') || 'keep',
    genresAdd: parseCsvList(v('bx-genres-add')),
    genresRemove: parseCsvList(v('bx-genres-remove')),
    tagsAdd: parseCsvList(v('bx-tags-add')),
    tagsRemove: parseCsvList(v('bx-tags-remove')),
    rewatchAct: v('bx-rewatch-act') || 'keep',
    rewatchVal: parseInt(v('bx-rewatch-val'), 10),
    graphAct: v('bx-graph-act') || 'keep',
    deleteAll: batchDeleteConfirmed,
    actions: []
  };

  const A = plan.actions;
  if (plan.deleteAll) {
    A.push('Permanently delete selected entries');
    return plan;
  }
  if (plan.statusAct !== 'keep') A.push(`Set status to ${STATUS_LABELS[plan.statusAct] || plan.statusAct}${['ongoing', 'completed'].includes(plan.statusAct) ? ' (fills empty dates)' : ''}`);
  if (plan.ratingAct === 'set' && plan.ratingVal !== null) A.push(`Set overall rating to ${plan.ratingVal}/10`);
  else if (plan.ratingAct === 'auto_graph') A.push('Round overall rating from unit graph');
  else if (plan.ratingAct === 'reset') A.push('Clear overall rating');
  if (plan.progAct === 'max') A.push('Set progress to max units (where known)');
  else if (plan.progAct === 'add' && plan.progVal > 0) A.push(`Add ${plan.progVal} unit${plan.progVal === 1 ? '' : 's'} of progress`);
  else if (plan.progAct === 'reset') A.push('Reset progress to 0');
  if (plan.startAct === 'today') A.push('Set start date to today');
  else if (plan.startAct === 'set' && plan.startVal) A.push(`Set start date to ${formatDateDisplay(plan.startVal)}`);
  else if (plan.startAct === 'clear') A.push('Clear start date');
  if (plan.finishAct === 'today') A.push('Set finish date to today');
  else if (plan.finishAct === 'set' && plan.finishVal) A.push(`Set finish date to ${formatDateDisplay(plan.finishVal)}`);
  else if (plan.finishAct === 'clear') A.push('Clear finish date');
  if (plan.catVal !== 'keep') A.push(`Change category to ${plan.catVal}`);
  if (plan.genresAdd.length) A.push(`Add genres: ${plan.genresAdd.join(', ')}`);
  if (plan.genresRemove.length) A.push(`Remove genres: ${plan.genresRemove.join(', ')}`);
  if (plan.tagsAdd.length) A.push(`Add tags: ${plan.tagsAdd.join(', ')}`);
  if (plan.tagsRemove.length) A.push(`Remove tags: ${plan.tagsRemove.join(', ')}`);
  if (plan.rewatchAct === 'inc') A.push('Add 1 to rewatch / reread count');
  else if (plan.rewatchAct === 'set' && !isNaN(plan.rewatchVal) && plan.rewatchVal >= 0) A.push(`Set rewatch / reread count to ${plan.rewatchVal}`);
  else if (plan.rewatchAct === 'reset') A.push('Reset rewatch / reread count to 0');
  if (plan.graphAct === 'clear_scores') A.push('Clear all unit scores');
  else if (plan.graphAct === 'reset_all') A.push('Delete the unit graph');
  return plan;
}

function onBatchFieldChange() {
  const plan = getBatchPlan();
  const show = (id, on) => {
    const el = document.getElementById(id);
    if (!el) return;
    const target = el.closest('.date-field') || el;
    target.style.display = on ? '' : 'none';
  };
  show('bx-rating-val', plan.ratingAct === 'set');
  show('bx-prog-val', plan.progAct === 'add');
  show('bx-start-val', plan.startAct === 'set');
  show('bx-finish-val', plan.finishAct === 'set');
  show('bx-rewatch-val', plan.rewatchAct === 'set');

  const reviewBtn = document.getElementById('btn-batch-review');
  if (reviewBtn && batchStep === 'form') reviewBtn.disabled = plan.actions.length === 0;
}

function batchPrimaryAction() {
  if (batchStep === 'form') goToBatchConfirm();
  else executeBatchEdit();
}

function batchSecondaryAction() {
  if (batchStep === 'form') {
    resetBatchPopoverFields();
  } else {
    backToBatchForm();
  }
}

function goToBatchConfirm() {
  const plan = getBatchPlan();
  if (plan.actions.length === 0) return;

  const selectedEntries = allEntries.filter(e => batchSelectedIds.has(e.id));
  document.getElementById('batch-confirm-subtitle').textContent = `Apply to ${selectedEntries.length} ${selectedEntries.length === 1 ? 'entry' : 'entries'}:`;
  document.getElementById('batch-confirm-summary-list').innerHTML = plan.actions.map(line => `<li>${escapeHtml(line)}</li>`).join('');
  document.getElementById('batch-confirm-titles').textContent = selectedEntries.map(e => e.title).join(', ');

  batchStep = 'confirm';
  document.getElementById('batch-step-form').style.display = 'none';
  document.getElementById('batch-step-confirm').style.display = 'flex';
  const primary = document.getElementById('btn-batch-review');
  primary.disabled = false;
  primary.textContent = plan.deleteAll ? `Delete ${selectedEntries.length}` : `Apply to ${selectedEntries.length}`;
  primary.className = plan.deleteAll ? 'btn btn-danger' : 'btn btn-primary';
  document.getElementById('btn-batch-secondary').textContent = 'Back';
}

function backToBatchForm() {
  batchStep = 'form';
  document.getElementById('batch-step-confirm').style.display = 'none';
  document.getElementById('batch-step-form').style.display = 'flex';
  const primary = document.getElementById('btn-batch-review');
  if (primary) {
    primary.textContent = 'Review changes';
    primary.className = 'btn btn-primary';
  }
  const secondary = document.getElementById('btn-batch-secondary');
  if (secondary) secondary.textContent = 'Reset';
  onBatchFieldChange();
}












async function executeBatchEdit() {
  if (!currentUser) return;
  const plan = getBatchPlan();
  const targetIds = Array.from(batchSelectedIds);
  if (targetIds.length === 0 || plan.actions.length === 0) return;

  const execBtn = document.getElementById('btn-batch-review');
  execBtn.disabled = true;
  execBtn.textContent = 'Processing...';
  const today = todayLocalISO();
  const applyList = (list, add, remove) => {
    const rm = new Set(remove.map(x => x.toLowerCase()));
    const out = list.filter(x => !rm.has(String(x).toLowerCase()));
    add.forEach(x => { if (!out.some(y => String(y).toLowerCase() === x.toLowerCase())) out.push(x); });
    return out;
  };

  try {
    if (plan.deleteAll) {
      const { error } = await db.from('media_logs').delete().in('id', targetIds);
      if (error) throw error;
      cleanupEntryTexts(targetIds);
      showToast(`Deleted ${targetIds.length} entries.`);
    } else {
      const selectedEntries = allEntries.filter(e => batchSelectedIds.has(e.id));
      let done = 0;
      for (const entry of selectedEntries) {
        let updatedTracks = JSON.parse(JSON.stringify(entry.tracks || []));
        let updatedGroups = JSON.parse(JSON.stringify(entry.rating_groups || []));
        let updatedRating = entry.rating;
        let updatedRewatch = entry.rewatch || 0;

        updatedTracks = updatedTracks.map(t => {
          const nt = { ...t };
          const tot = sanitizeTotalUnits(nt.total_units);

          if (plan.catVal !== 'keep') {
            nt.category = plan.catVal;
            nt.unit_label = getDefaultUnitLabel(plan.catVal);
          }
          if (plan.statusAct !== 'keep') {
            nt.status = plan.statusAct;
            if (['ongoing', 'completed'].includes(plan.statusAct) && !nt.start_date) nt.start_date = today;
            if (plan.statusAct === 'completed') {
              if (tot) nt.progress = tot;
              if (!nt.finish_date) nt.finish_date = today;
            }
          }
          if (plan.progAct === 'max' && tot) nt.progress = tot;
          else if (plan.progAct === 'add' && plan.progVal > 0) {
            nt.progress = (Number(nt.progress) || 0) + plan.progVal;
            if (tot) nt.progress = Math.min(nt.progress, tot);
          } else if (plan.progAct === 'reset') nt.progress = 0;

          if (plan.startAct === 'today') nt.start_date = today;
          else if (plan.startAct === 'set' && plan.startVal) nt.start_date = plan.startVal;
          else if (plan.startAct === 'clear') nt.start_date = '';

          if (plan.finishAct === 'today') nt.finish_date = today;
          else if (plan.finishAct === 'set' && plan.finishVal) nt.finish_date = plan.finishVal;
          else if (plan.finishAct === 'clear') nt.finish_date = '';
          return nt;
        });

        if (plan.graphAct === 'clear_scores') updatedGroups = updatedGroups.map(g => ({ ...g, units: [] }));
        else if (plan.graphAct === 'reset_all') updatedGroups = [];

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

        const genres = applyList(entry.genres || [], plan.genresAdd, plan.genresRemove);
        const tags = applyList(entry.tags || [], plan.tagsAdd, plan.tagsRemove);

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
            rewatch: updatedRewatch,
            genres,
            tags
          },
          updated_at: new Date().toISOString()
        };

        const { error } = await db.from('media_logs').update(payload).eq('id', entry.id);
        if (error) throw error;
        done++;
        execBtn.textContent = `Updating ${done}/${selectedEntries.length}...`;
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
    if (batchStep === 'confirm') execBtn.textContent = 'Apply';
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
          <span class="sg-legend-dot" style="background:${escapeHtml(t.bg)};"></span>
          <span>${escapeHtml(t.label)}</span>
        </span>
      `).join('')}
      <span class="sg-legend-item">
        <span class="sg-legend-dot" style="background:#3f3f46;"></span>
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
      <text x="4" y="${(gy + 3).toFixed(1)}" fill="#71717a" font-size="9" font-family="Inter, sans-serif">${val}</text>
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

  const groupSelectHtml = groups.length > 1 ? `
        <div class="c-select graph-group-select" data-cselect="detailGraphGroup">
          <input type="hidden" value="${escapeHtml(detailGraphState.groupFilter)}">
          <button type="button" class="c-trigger" onclick="toggleCSelect('detailGraphGroup', event)">
            <span>${detailGraphState.groupFilter === 'all' ? 'All groups' : escapeHtml(filteredGroups[0]?.name || 'Group')}</span>
            <i data-lucide="chevron-down"></i>
          </button>
          <div class="c-menu" onclick="event.stopPropagation()">
            <div class="c-opt ${detailGraphState.groupFilter === 'all' ? 'active' : ''}" data-val="all" onclick="pickCSelect('detailGraphGroup','all',setDetailGraphGroupFilter,'All groups')">All groups</div>
            ${groups.map(g => `
              <div class="c-opt ${detailGraphState.groupFilter === g.id ? 'active' : ''}" data-val="${escapeHtml(g.id)}" onclick="pickCSelect('detailGraphGroup','${escapeHtml(g.id)}',setDetailGraphGroupFilter,'${escapeHtml(g.name)}')">${escapeHtml(g.name)}</div>
            `).join('')}
          </div>
        </div>
      ` : '';

  const controlsBar = `
    <div class="graph-toolbar-grid">
      <div class="graph-mode-pills equal">
        <button type="button" class="graph-mode-btn ${detailGraphState.mode === 'grouped' ? 'active' : ''}" onclick="setDetailGraphMode('grouped')">Groups</button>
        <button type="button" class="graph-mode-btn ${detailGraphState.mode === 'wrapped' ? 'active' : ''}" onclick="setDetailGraphMode('wrapped')">All units</button>
      </div>
      <div class="graph-mode-pills equal">
        <button type="button" class="graph-mode-btn ${detailGraphState.zoom === 'compact' ? 'active' : ''}" onclick="setDetailGraphZoom('compact')" title="Small tiles">S</button>
        <button type="button" class="graph-mode-btn ${detailGraphState.zoom === 'normal' ? 'active' : ''}" onclick="setDetailGraphZoom('normal')" title="Medium tiles">M</button>
        <button type="button" class="graph-mode-btn ${detailGraphState.zoom === 'large' ? 'active' : ''}" onclick="setDetailGraphZoom('large')" title="Large tiles">L</button>
      </div>
      ${groupSelectHtml}
      <span class="graph-avg-pill ${groups.length > 1 ? '' : 'full'}">Avg ${overallUnitAvg} · ${ratedScores.length}/${flatUnits.length}</span>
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
      zoom: 'compact',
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
  if (headBadge) headBadge.style.display = 'none';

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

    <div class="sub-tabs-bar">
      <button type="button" class="sub-tab-btn ${initialTab === 'overview' ? 'active' : ''}" data-detailtab="overview" onclick="switchDetailSubTab('overview')">
        <i data-lucide="layers"></i>
        <span>Parts</span>
      </button>
      <button type="button" class="sub-tab-btn ${initialTab === 'graph' ? 'active' : ''}" data-detailtab="graph" onclick="switchDetailSubTab('graph')">
        <i data-lucide="grid"></i>
        <span>Graph</span>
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
    const tf = item.metadata_json?.text || {};
    const hasText = Boolean(tf.n > 0 || tf.o || tf.t);
    footer.innerHTML = `
      ${hasText ? `<button type="button" class="btn btn-ghost" onclick="openReader('${item.id}')"><i data-lucide="book-open"></i><span>Read</span></button>` : ''}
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
   READER (named texts, one Last Read per text, search, appearance)
   Text lives in app_settings rows: text_<entryId> and reader_<entryId>
   ============================================================================ */
const READER_DEFAULTS = { font: 'lora', size: 19, lh: 'normal', para: 'normal', track: 'normal', align: 'left', margin: 'normal', theme: 'night', indent: false, bold: false, hyph: false, fade: 'med', bright: 100, autohide: true, awake: false };
const READER_PARA = { tight: '0.35em', normal: '0.85em', wide: '1.5em' };
const READER_TRACK = { tight: '-0.012em', normal: '0em', wide: '0.03em' };
const READER_FADE = { off: 1, light: 0.75, med: 0.6, strong: 0.4 };
const READER_FONTS = {
  lora: "'Lora', Georgia, 'Times New Roman', serif",
  georgia: "Georgia, 'Times New Roman', serif",
  inter: "'Inter', system-ui, sans-serif",
  atkinson: "'Atkinson Hyperlegible', 'Inter', sans-serif"
};
const READER_LH = { tight: 1.5, normal: 1.75, loose: 2.05 };
const READER_MARGIN = { narrow: '10px', normal: '22px', wide: '40px' };
const READER_THEMES = {
  paper: { bg: '#ffffff', fg: '#1b1b1f', bar: 'rgba(250,250,251,0.96)', line: 'rgba(0,0,0,0.12)', sel: 'rgba(0,0,0,0.1)', accent: '#111111', muted: '#6b6b75' },
  sepia: { bg: '#f4ecd8', fg: '#3b3226', bar: 'rgba(238,228,203,0.97)', line: 'rgba(59,50,38,0.18)', sel: 'rgba(59,50,38,0.14)', accent: '#7a4e1d', muted: '#8a7a62' },
  slate: { bg: '#2b2b31', fg: '#e6e6ea', bar: 'rgba(36,36,42,0.97)', line: 'rgba(255,255,255,0.14)', sel: 'rgba(255,255,255,0.16)', accent: '#e6e6ea', muted: '#a0a0ab' },
  night: { bg: '#0b0b0d', fg: '#e4e4e7', bar: 'rgba(14,14,17,0.96)', line: 'rgba(255,255,255,0.1)', sel: 'rgba(255,255,255,0.14)', accent: '#e4e4e7', muted: '#8b8b95' },
  black: { bg: '#000000', fg: '#d4d4d8', bar: 'rgba(0,0,0,0.96)', line: 'rgba(255,255,255,0.1)', sel: 'rgba(255,255,255,0.14)', accent: '#d4d4d8', muted: '#71717a' }
};

const RD_SVG = {
  lh: {
    tight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 9h14M5 12h14M5 15h14"/></svg>',
    normal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 7.5h14M5 12h14M5 16.5h14"/></svg>',
    loose: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 5h14M5 12h14M5 19h14"/></svg>'
  },
  align: {
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 10h10M4 14h16M4 18h10"/></svg>',
    justify: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 10h16M4 14h16M4 18h16"/></svg>',
    center: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M7 10h10M4 14h16M7 18h10"/></svg>'
  },
  margin: {
    narrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 5v14M21 5v14M6.5 9h11M6.5 12h11M6.5 15h11"/></svg>',
    normal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 5v14M21 5v14M8 9h8M8 12h8M8 15h8"/></svg>',
    wide: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 5v14M21 5v14M10 9h4M10 12h4M10 15h4"/></svg>'
  }
};


let rd = null;
let rdSaveTimer = null;
let rdScrollTimer = null;
let rdLastScrollTop = 0;
let rdObserver = null;
let readerTextLoaded = false;
let readerTextDirty = false;
let readerTextOriginalJson = '[]';

/* ---------- editor side: a list of named texts ---------- */
function rdNewId() {
  return `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
}

function countLabel(n) {
  return n ? `${n.toLocaleString()} chars` : 'Empty';
}

function readerCardHtml(item) {
  return `
    <div class="rd-card" data-id="${escapeHtml(item.id)}">
      <div class="rd-card-head">
        <input type="text" class="input rd-name" value="${escapeHtml(item.name)}" placeholder="Text name" maxlength="40" oninput="onReaderTextInput()">
        <span class="rd-count">${countLabel(item.text.length)}</span>
      </div>
      <div class="rd-card-tools">
        <label class="rd-tool" title="Import .txt file">
          <i data-lucide="upload"></i><span>Import</span>
          <input type="file" accept=".txt,text/plain" hidden onchange="importReaderText(this)">
        </label>
        <button type="button" class="rd-tool" onclick="pasteReaderText(this)" title="Paste from clipboard"><i data-lucide="clipboard-paste"></i><span>Paste</span></button>
        <button type="button" class="rd-tool" onclick="clearReaderText(this)" title="Clear text"><i data-lucide="eraser"></i><span>Clear</span></button>
        <button type="button" class="rd-tool danger" onclick="removeReaderCard(this)" title="Delete this text"><i data-lucide="trash-2"></i><span>Delete</span></button>
      </div>
      <textarea class="textarea rd-textarea" rows="8" placeholder="Paste or type the text here..." oninput="onReaderTextInput()">${escapeHtml(item.text)}</textarea>
    </div>
  `;
}

function renderReaderCards(items) {
  const box = document.getElementById('rd-texts');
  box.innerHTML = items.map(readerCardHtml).join('');
  updateReaderEmptyHint();
  refreshIcons();
}

function updateReaderEmptyHint() {
  const has = document.querySelectorAll('#rd-texts .rd-card').length > 0;
  const hint = document.getElementById('rd-empty-hint');
  if (hint) hint.style.display = has ? 'none' : '';
}

function addReaderText() {
  const n = document.querySelectorAll('#rd-texts .rd-card').length + 1;
  const item = { id: rdNewId(), name: n === 1 ? 'Original' : (n === 2 ? 'Translated' : `Text ${n}`), text: '' };
  document.getElementById('rd-texts').insertAdjacentHTML('beforeend', readerCardHtml(item));
  updateReaderEmptyHint();
  refreshIcons();
  readerTextDirty = true;
  const card = document.querySelector(`#rd-texts .rd-card[data-id="${item.id}"]`);
  card?.querySelector('.rd-textarea')?.focus();
  card?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function onReaderTextInput() {
  readerTextDirty = true;
  document.querySelectorAll('#rd-texts .rd-card').forEach(card => {
    card.querySelector('.rd-count').textContent = countLabel(card.querySelector('.rd-textarea').value.length);
  });
}

async function importReaderText(input) {
  const file = input.files?.[0];
  const card = input.closest('.rd-card');
  input.value = '';
  if (!file || !card) return;
  try {
    const text = await file.text();
    card.querySelector('.rd-textarea').value = text;
    const nameEl = card.querySelector('.rd-name');
    if (!nameEl.value.trim()) nameEl.value = file.name.replace(/\.[^.]+$/, '').slice(0, 40);
    onReaderTextInput();
    showToast(`Imported ${file.name}`);
  } catch {
    showToast('Could not read this file.');
  }
}

async function pasteReaderText(btn) {
  const card = btn.closest('.rd-card');
  try {
    const text = await navigator.clipboard.readText();
    if (!text) return showToast('Clipboard is empty.');
    card.querySelector('.rd-textarea').value = text;
    onReaderTextInput();
    showToast('Pasted.');
  } catch {
    showToast('Clipboard access was blocked. Paste into the box instead.');
  }
}

function clearReaderText(btn) {
  const card = btn.closest('.rd-card');
  card.querySelector('.rd-textarea').value = '';
  onReaderTextInput();
}

async function removeReaderCard(btn) {
  const card = btn.closest('.rd-card');
  const has = card.querySelector('.rd-textarea').value.trim().length > 0;
  const name = card.querySelector('.rd-name').value.trim();
  if (has) {
    const ok = await askConfirm({
      title: 'Delete this text?',
      message: `${name ? `"${name}" will` : 'It will'} be removed when you save the entry.`,
      confirmLabel: 'Delete',
      danger: true
    });
    if (!ok) return;
  }
  card.remove();
  readerTextDirty = true;
  updateReaderEmptyHint();
}

function collectEditorTexts() {
  const out = [];
  document.querySelectorAll('#rd-texts .rd-card').forEach((card, i) => {
    const text = card.querySelector('.rd-textarea').value;
    if (!text.trim()) return;
    out.push({
      id: card.dataset.id,
      name: card.querySelector('.rd-name').value.trim() || `Text ${i + 1}`,
      text
    });
  });
  return out;
}

function rdItemsFromRow(data) {
  if (Array.isArray(data?.items)) {
    return data.items.filter(x => x && String(x.text || '').trim()).map(x => ({ id: String(x.id), name: String(x.name || 'Text'), text: String(x.text) }));
  }
  const legacy = [];
  if (String(data?.original || '').trim()) legacy.push({ id: 'o', name: 'Original', text: data.original });
  if (String(data?.translated || '').trim()) legacy.push({ id: 't', name: 'Translated', text: data.translated });
  return legacy;
}

async function loadEntryTextsIntoEditor(id) {
  readerTextLoaded = false;
  readerTextDirty = false;
  readerTextOriginalJson = '[]';
  const status = document.getElementById('rd-text-status');
  renderReaderCards([]);

  if (!id) {
    readerTextLoaded = true;
    if (status) status.textContent = '';
    return;
  }
  if (status) status.textContent = 'Loading...';
  const { data, error } = await db.from('app_settings').select('data').eq('id', `text_${id}`).maybeSingle();
  if (document.getElementById('edit-id').value !== id) return;
  if (error) {
    if (status) status.textContent = `Could not load: ${error.message}`;
    return;
  }
  const items = rdItemsFromRow(data?.data);
  readerTextOriginalJson = JSON.stringify(items);
  renderReaderCards(items);
  readerTextLoaded = true;
  readerTextDirty = false;
  if (status) status.textContent = '';
}

function getEditorTextState(baseMeta) {
  if (!readerTextLoaded) {
    return { loaded: false, flags: baseMeta?.text || { n: 0 } };
  }
  const items = collectEditorTexts();
  return {
    loaded: true,
    items,
    changed: readerTextDirty && JSON.stringify(items) !== readerTextOriginalJson,
    flags: { n: items.length }
  };
}

async function persistEntryTexts(entryId, st) {
  if (!st.loaded || !st.changed) return;
  const rowId = `text_${entryId}`;
  if (!st.items.length) {
    await db.from('app_settings').delete().eq('id', rowId);
    return;
  }
  const { error } = await db.from('app_settings').upsert({
    id: rowId,
    data: { items: st.items },
    updated_at: new Date().toISOString()
  });
  if (error) showToast(`Text not saved: ${error.message}`);
}

async function cleanupEntryTexts(ids) {
  const rows = ids.flatMap(id => [`text_${id}`, `reader_${id}`]);
  try { await db.from('app_settings').delete().in('id', rows); } catch {}
}

/* ---------- reader model ---------- */
function rdCur() {
  return rd.items[rd.cur];
}

function rdState() {
  return rd.state[rdCur().id];
}

function rdSentenceHtml(idx) {
  const st = rdState();
  const cls = ['rd-s'];
  if (st.last !== null && idx <= st.last) cls.push('rd-read');
  if (rd.selected === idx) cls.push('rd-sel');
  return `<span class="${cls.join(' ')}" data-i="${idx}">${escapeHtml(rd.sents[idx].t)}</span>`;
}

function readerPrefs() {
  return { ...READER_DEFAULTS, ...(webCfg.reader || {}) };
}

function applyReaderPrefs() {
  const view = document.getElementById('reader-view');
  if (!view) return;
  const p = readerPrefs();
  const th = READER_THEMES[p.theme] || READER_THEMES.night;
  const s = view.style;
  s.setProperty('--rd-bg', th.bg);
  s.setProperty('--rd-fg', th.fg);
  s.setProperty('--rd-bar', th.bar);
  s.setProperty('--rd-line', th.line);
  s.setProperty('--rd-sel', th.sel);
  s.setProperty('--rd-accent', th.accent);
  s.setProperty('--rd-muted', th.muted);
  s.setProperty('--rd-font', READER_FONTS[p.font] || READER_FONTS.lora);
  s.setProperty('--rd-size', `${Math.min(34, Math.max(13, Number(p.size) || 19))}px`);
  s.setProperty('--rd-lh', READER_LH[p.lh] || 1.75);
  s.setProperty('--rd-para', READER_PARA[p.para] || READER_PARA.normal);
  s.setProperty('--rd-track', READER_TRACK[p.track] || '0em');
  s.setProperty('--rd-indent', p.indent === true || p.indent === 'true' ? '1.5em' : '0');
  s.setProperty('--rd-weight', p.bold === true || p.bold === 'true' ? '600' : '400');
  s.setProperty('--rd-hyph', p.hyph === true || p.hyph === 'true' ? 'auto' : 'manual');
  s.setProperty('--rd-read-op', READER_FADE[p.fade] ?? 0.6);
  s.setProperty('--rd-bright', `${Math.min(100, Math.max(35, Number(p.bright) || 100)) / 100}`);
  s.setProperty('--rd-align', p.align === 'justify' ? 'justify' : (p.align === 'center' ? 'center' : 'left'));
  s.setProperty('--rd-pad', READER_MARGIN[p.margin] || '22px');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta && view.classList.contains('open')) {
    meta.dataset.prev = meta.dataset.prev || meta.content;
    meta.content = th.bg;
  }
  readerApplyAwake();
}

let rdWakeLock = null;

async function readerApplyAwake() {
  try {
    const want = Boolean(rd) && (readerPrefs().awake === true || readerPrefs().awake === 'true');
    if (want && 'wakeLock' in navigator && document.visibilityState === 'visible') {
      if (!rdWakeLock) {
        rdWakeLock = await navigator.wakeLock.request('screen');
        rdWakeLock.addEventListener('release', () => { rdWakeLock = null; });
      }
    } else if (rdWakeLock) {
      await rdWakeLock.release();
      rdWakeLock = null;
    }
  } catch {}
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') readerApplyAwake();
});

function readerToggleOpt(key) {
  const cur = readerPrefs()[key];
  readerSet(key, !(cur === true || cur === 'true'));
}

function readerResetPrefs() {
  webCfg.reader = { ...READER_DEFAULTS };
  queueCloudSave(CLOUD_ROW_WEB);
  const keep = rd ? rd.top : 0;
  applyReaderPrefs();
  renderReaderSettings();
  if (rd) requestAnimationFrame(() => readerGoTo(keep, true));
  showToast('Reader reset');
}

function readerSetBright(value) {
  webCfg.reader = { ...readerPrefs(), bright: Number(value) };
  queueCloudSave(CLOUD_ROW_WEB);
  applyReaderPrefs();
}

function readerStepSize(delta) {
  const p = readerPrefs();
  readerSet('size', Math.min(34, Math.max(13, (Number(p.size) || 19) + delta)));
}

RD_SVG.para = {
  tight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 5h14M5 8.5h10M5 12.5h14M5 16h10"/></svg>',
  normal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 4.5h14M5 8h10M5 14h14M5 17.5h10"/></svg>',
  wide: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 3.5h14M5 7h10M5 16h14M5 19.5h10"/></svg>'
};
RD_SVG.indent = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 6h10M4 6h2M4 10h16M4 14h16M4 18h10"/></svg>';
RD_SVG.hyph = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M4 12h8M16 12h4M4 17h16M12 12h4"/></svg>';
RD_SVG.autohide = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16M4 19h16M12 9v6M9 12l3-3 3 3"/></svg>';
RD_SVG.awake = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/></svg>';
RD_SVG.reset = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5"/></svg>';

function renderReaderSettings() {
  const el = document.getElementById('rd-settings');
  if (!el) return;
  const p = readerPrefs();
  const on = key => p[key] === true || p[key] === 'true';
  const opt = (key, val, inner, style = '', title = '') =>
    `<button type="button" class="rd-opt ${String(p[key]) === String(val) ? 'active' : ''}" style="${style}" title="${title}" aria-label="${title || val}" onclick="readerSet('${key}','${val}')">${inner}</button>`;
  const tog = (key, inner, title) =>
    `<button type="button" class="rd-opt ${on(key) ? 'active' : ''}" title="${title}" aria-label="${title}" aria-pressed="${on(key)}" onclick="readerToggleOpt('${key}')">${inner}</button>`;
  const row = (label, body) => `<div class="rd-set-group"><span class="rd-set-label">${label}</span>${body}</div>`;

  el.innerHTML = `
    ${row('Font', `<div class="rd-opts">${Object.keys(READER_FONTS).map(f => opt('font', f, 'Aa', `font-family:${READER_FONTS[f]};`, f)).join('')}</div>`)}
    ${row('Size', `
      <div class="rd-opts size">
        <button type="button" class="rd-opt" onclick="readerStepSize(-1)" aria-label="Smaller"><span style="font-size:12px;font-weight:700;">A</span></button>
        <span class="rd-size-val">${p.size}</span>
        <button type="button" class="rd-opt" onclick="readerStepSize(1)" aria-label="Larger"><span style="font-size:20px;font-weight:700;">A</span></button>
      </div>`)}
    ${row('Line spacing', `<div class="rd-opts">${Object.keys(RD_SVG.lh).map(k => opt('lh', k, RD_SVG.lh[k], '', 'Line spacing')).join('')}</div>`)}
    ${row('Paragraph spacing', `<div class="rd-opts">${Object.keys(RD_SVG.para).map(k => opt('para', k, RD_SVG.para[k], '', 'Paragraph spacing')).join('')}</div>`)}
    ${row('Letter spacing', `<div class="rd-opts">${[['tight', '-0.02em'], ['normal', '0'], ['wide', '0.06em']].map(([k, ls]) => opt('track', k, 'Abc', `letter-spacing:${ls};font-size:14px;`, 'Letter spacing')).join('')}</div>`)}
    ${row('Align', `<div class="rd-opts">${Object.keys(RD_SVG.align).map(k => opt('align', k, RD_SVG.align[k], '', 'Align')).join('')}</div>`)}
    ${row('Margins', `<div class="rd-opts">${Object.keys(RD_SVG.margin).map(k => opt('margin', k, RD_SVG.margin[k], '', 'Margins')).join('')}</div>`)}
    ${row('Style', `<div class="rd-opts">
      ${tog('indent', RD_SVG.indent, 'First-line indent')}
      ${tog('bold', '<span style="font-weight:800;">B</span>', 'Bold text')}
      ${tog('hyph', RD_SVG.hyph, 'Hyphenation')}
    </div>`)}
    ${row('Read text', `<div class="rd-opts">${Object.keys(READER_FADE).map(k => opt('fade', k, 'A', `opacity:${Math.max(READER_FADE[k], 0.35)};font-weight:700;`, k === 'off' ? 'No fade' : `${k} fade`)).join('')}</div>`)}
    ${row('Brightness', `<input type="range" class="rd-range" min="35" max="100" step="1" value="${Math.min(100, Math.max(35, Number(p.bright) || 100))}" oninput="readerSetBright(this.value)" aria-label="Brightness">`)}
    ${row('Theme', `<div class="rd-opts">
      ${Object.keys(READER_THEMES).map(k => {
        const th = READER_THEMES[k];
        return `<button type="button" class="rd-opt rd-swatch ${p.theme === k ? 'active' : ''}" style="background:${th.bg};color:${th.fg};border-color:${p.theme === k ? th.fg : 'rgba(128,128,128,.45)'};" title="${k}" aria-label="${k} theme" onclick="readerSet('theme','${k}')">A</button>`;
      }).join('')}
    </div>`)}
    ${row('Options', `<div class="rd-opts">
      ${tog('autohide', RD_SVG.autohide, 'Hide bars while scrolling')}
      ${tog('awake', RD_SVG.awake, 'Keep screen on')}
      <button type="button" class="rd-opt" title="Reset" aria-label="Reset reader settings" onclick="readerResetPrefs()">${RD_SVG.reset}</button>
    </div>`)}
  `;
}

function readerToggleSettings(force = null) {
  const el = document.getElementById('rd-settings');
  const show = force === null ? el.style.display === 'none' : force;
  el.style.display = show ? 'flex' : 'none';
  if (show) {
    renderReaderSettings();
    readerToggleSearch(false);
  }
}

function rdSplitSentences(paragraph) {
  const parts = paragraph.match(/[^.!?…。！？]+(?:[.!?…。！？]+["'”’)\]»]*|$)\s*/g);
  return (parts || [paragraph]).filter(s => s.trim().length);
}

function rdBuildModel(text) {
  const raw = String(text || '').replace(/\r\n?/g, '\n').trim();
  const paraTexts = /\n\s*\n/.test(raw)
    ? raw.split(/\n\s*\n/).map(p => p.replace(/\s*\n\s*/g, ' ').trim())
    : raw.split('\n').map(p => p.trim());
  const sents = [];
  const paras = [];
  paraTexts.filter(Boolean).forEach((ptxt, pi) => {
    const a = sents.length;
    rdSplitSentences(ptxt).forEach(s => sents.push({ t: s, p: pi }));
    paras.push({ a, b: sents.length });
  });
  return { sents, paras };
}

function readerRenderChunk(count = 60) {
  if (!rd) return false;
  const box = document.getElementById('rd-text');
  let html = '';
  const end = Math.min(rd.paras.length, rd.rendered + count);
  for (let pi = rd.rendered; pi < end; pi++) {
    const { a, b } = rd.paras[pi];
    let inner = '';
    for (let i = a; i < b; i++) inner += rdSentenceHtml(i);
    html += `<p class="rd-p" data-p="${pi}">${inner}</p>`;
  }
  box.insertAdjacentHTML('beforeend', html);
  rd.rendered = end;
  return end < rd.paras.length;
}

function readerEnsureRendered(sentIdx) {
  if (!rd || !rd.sents.length) return;
  const target = rd.sents[Math.min(sentIdx, rd.sents.length - 1)].p;
  while (rd.rendered <= target && rd.rendered < rd.paras.length) readerRenderChunk(80);
}

function readerRenderAll() {
  while (rd && rd.rendered < rd.paras.length) readerRenderChunk(200);
}

function readerSetupObserver() {
  if (rdObserver) rdObserver.disconnect();
  rdObserver = new IntersectionObserver(entries => {
    if (entries.some(e => e.isIntersecting)) readerRenderChunk(60);
  }, { root: document.getElementById('rd-scroll'), rootMargin: '900px' });
  rdObserver.observe(document.getElementById('rd-sentinel'));
}

function readerGoTo(idx, instant = false) {
  if (!rd || !rd.sents.length) return;
  idx = Math.max(0, Math.min(rd.sents.length - 1, idx));
  readerEnsureRendered(idx);
  const el = document.querySelector(`#rd-text .rd-s[data-i="${idx}"]`);
  rd.quiet = performance.now() + 900;
  if (el) el.scrollIntoView({ block: 'start', behavior: instant ? 'auto' : 'smooth' });
  rd.top = idx;
  readerUpdateProgress();
}

function readerSeek(event) {
  if (!rd) return;
  const bar = document.getElementById('rd-progress');
  const rect = bar.getBoundingClientRect();
  const f = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
  readerGoTo(Math.floor(f * rd.sents.length), true);
}

function readerClearHits() {
  if (!rd) return;
  document.querySelectorAll('#rd-text .rd-s.rd-has-hit').forEach(el => {
    el.classList.remove('rd-has-hit');
    el.textContent = rd.sents[Number(el.dataset.i)].t;
  });
  rd.hits = [];
  rd.hitIdx = -1;
}

function readerSet(key, value) {
  webCfg.reader = { ...readerPrefs(), [key]: value };
  queueCloudSave(CLOUD_ROW_WEB);
  const keep = rd ? rd.top : 0;
  applyReaderPrefs();
  renderReaderSettings();
  if (rd) requestAnimationFrame(() => readerGoTo(keep, true));
}


/* ---------- open / close ---------- */
async function openReader(id) {
  if (!currentUser) return showToast('Sign in required.');
  const item = allEntries.find(e => e.id === id);
  if (!item) return;

  const view = document.getElementById('reader-view');
  document.getElementById('rd-title').textContent = item.title;
  document.getElementById('rd-loading').style.display = 'flex';
  document.getElementById('rd-text').innerHTML = '';
  view.classList.add('open');
  view.classList.remove('bars-hidden');
  view.setAttribute('aria-hidden', 'false');
  document.body.classList.add('reader-open');
  applyReaderPrefs();
  refreshIcons();
  closeDetailModal();

  const { data, error } = await db.from('app_settings').select('id,data').in('id', [`text_${id}`, `reader_${id}`]);
  if (error) {
    closeReader();
    return showToast(`Could not open: ${error.message}`);
  }
  const rows = {};
  (data || []).forEach(r => { rows[r.id] = r.data || {}; });
  const items = rdItemsFromRow(rows[`text_${id}`]);
  if (!items.length) {
    closeReader();
    return showToast('No text yet. Add it in Edit → Reader.');
  }

  const saved = rows[`reader_${id}`] || {};
  const state = {};
  items.forEach(it => {
    const s = (saved.items && saved.items[it.id]) || saved[it.id] || {};
    state[it.id] = { last: s.last ?? s.spot ?? s.until ?? null, pos: s.pos ?? 0 };
  });
  const curId = saved.cur || saved.last;
  rd = {
    entryId: id,
    title: item.title,
    items,
    cur: Math.max(0, items.findIndex(x => x.id === curId)),
    models: {},
    sents: [],
    paras: [],
    rendered: 0,
    state,
    selected: null,
    top: 0,
    hits: [],
    hitIdx: -1
  };

  readerLoadText(rd.cur, null);
  document.getElementById('rd-loading').style.display = 'none';
  readerApplyAwake();
}

function readerLoadText(index, jumpTo) {
  rd.cur = index;
  const item = rdCur();
  const model = rd.models[item.id] || (rd.models[item.id] = rdBuildModel(item.text));
  rd.sents = model.sents;
  rd.paras = model.paras;
  rd.rendered = 0;
  rd.selected = null;
  rd.hits = [];
  rd.hitIdx = -1;
  document.getElementById('rd-text').innerHTML = '';
  document.getElementById('rd-scroll').scrollTop = 0;
  document.getElementById('rd-sentence-bar').style.display = 'none';
  document.getElementById('rd-switch').style.display = 'none';

  const multi = rd.items.length > 1;
  document.getElementById('rd-btn-switch').style.display = multi ? '' : 'none';
  document.getElementById('rd-switch-badge').textContent = String(index + 1);

  readerRenderChunk(60);
  readerSetupObserver();

  const st = rdState();
  const start = jumpTo !== null && jumpTo !== undefined ? jumpTo : (st.last !== null ? st.last : st.pos);
  requestAnimationFrame(() => readerGoTo(start || 0, true));
  readerUpdateProgress();
}

function closeReader() {
  readerFlushSave();
  const view = document.getElementById('reader-view');
  view.classList.remove('open');
  view.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('reader-open');
  readerToggleSettings(false);
  readerToggleSearch(false);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta && meta.dataset.prev) { meta.content = meta.dataset.prev; delete meta.dataset.prev; }
  if (rdObserver) rdObserver.disconnect();
  rd = null;
  readerApplyAwake();
}

function readerEdit() {
  if (!rd) return;
  const id = rd.entryId;
  closeReader();
  openModal(id);
  switchEditSubTab('reader');
}

/* ---------- switch between texts ---------- */
function readerToggleSwitch(force = null) {
  const el = document.getElementById('rd-switch');
  const show = force === null ? el.style.display === 'none' : force;
  if (show) {
    readerToggleSettings(false);
    el.innerHTML = rd.items.map((it, i) => `
      <button type="button" class="rd-switch-item ${i === rd.cur ? 'active' : ''}" onclick="readerSwitchText(${i})">
        <span class="rd-switch-num">${i + 1}</span>
        <span class="rd-switch-name">${escapeHtml(it.name)}</span>
        ${i === rd.cur ? '<i data-lucide="check"></i>' : ''}
      </button>
    `).join('');
    refreshIcons();
  }
  el.style.display = show ? 'flex' : 'none';
}

function readerSwitchText(index) {
  if (!rd || index === rd.cur) return readerToggleSwitch(false);
  const fraction = rd.sents.length ? rd.top / rd.sents.length : 0;
  readerFlushSave();
  readerClearHits();
  const target = rd.items[index];
  const model = rd.models[target.id] || (rd.models[target.id] = rdBuildModel(target.text));
  const targetState = rd.state[target.id];
  const jump = targetState.last !== null ? targetState.last : Math.floor(fraction * model.sents.length);
  readerLoadText(index, jump);
  showToast(target.name);
}

/* ---------- progress / last read ---------- */
function readerPercent() {
  if (!rd || !rd.sents.length) return 0;
  const st = rdState();
  const idx = st.last !== null ? st.last + 1 : rd.top + 1;
  return Math.min(100, Math.round((idx / rd.sents.length) * 100));
}

function readerUpdateProgress() {
  if (!rd) return;
  const total = Math.max(1, rd.sents.length);
  document.getElementById('rd-progress-fill').style.width = `${Math.min(100, ((rd.top + 1) / total) * 100)}%`;
  document.getElementById('rd-pct').textContent = `${readerPercent()}%`;
}

function readerQueueSave() {
  clearTimeout(rdSaveTimer);
  rdSaveTimer = setTimeout(readerFlushSave, 900);
}

async function readerFlushSave() {
  clearTimeout(rdSaveTimer);
  if (!rd || !currentUser) return;
  rdState().pos = rd.top;
  const { error } = await db.from('app_settings').upsert({
    id: `reader_${rd.entryId}`,
    data: { cur: rdCur().id, items: rd.state },
    updated_at: new Date().toISOString()
  });
  if (error) console.warn('reader save:', error.message);
}

function readerOnScroll() {
  if (!rd) return;
  cancelAnimationFrame(rdScrollTimer);
  rdScrollTimer = requestAnimationFrame(() => {
    const sc = document.getElementById('rd-scroll');
    const r = sc.getBoundingClientRect();
    const el = document.elementFromPoint(r.left + r.width / 2, r.top + 96);
    const s = el?.closest?.('.rd-s');
    if (s) rd.top = Number(s.dataset.i);
    readerUpdateProgress();
    readerQueueSave();

    const view = document.getElementById('reader-view');
    const delta = sc.scrollTop - rdLastScrollTop;
    if (performance.now() < (rd.quiet || 0)) {
      rdLastScrollTop = sc.scrollTop;
    } else if (Math.abs(delta) > 14) {
      const auto = readerPrefs().autohide;
      const hide = (auto === true || auto === 'true') && delta > 0 && sc.scrollTop > 120;
      view.classList.toggle('bars-hidden', hide);
      if (hide) { readerToggleSettings(false); readerToggleSwitch(false); }
      rdLastScrollTop = sc.scrollTop;
    }
  });
}

function readerResume() {
  if (!rd) return;
  const st = rdState();
  if (st.last === null && !st.pos) return showToast('No last read yet');
  readerGoTo(st.last !== null ? st.last : st.pos, false);
}

function readerSaveSpotTop() {
  if (!rd) return;
  rdState().last = rd.top;
  readerRefreshMarks();
  readerQueueSave();
  showToast('Last read saved');
}

function readerRefreshMarks() {
  if (!rd) return;
  const st = rdState();
  document.querySelectorAll('#rd-text .rd-s').forEach(el => {
    const i = Number(el.dataset.i);
    el.classList.toggle('rd-read', st.last !== null && i <= st.last);
    el.classList.toggle('rd-sel', rd.selected === i);
  });
  readerUpdateProgress();
}

function readerSelect(idx) {
  if (!rd) return;
  rd.selected = idx;
  document.getElementById('rd-sentence-bar').style.display = idx === null ? 'none' : 'flex';
  readerRefreshMarks();
  if (idx !== null) refreshIcons();
}

function readerTextClick(event) {
  if (!rd) return;
  const s = event.target.closest?.('.rd-s');
  readerToggleSettings(false);
  readerToggleSwitch(false);
  if (!s) {
    readerSelect(null);
    document.getElementById('reader-view').classList.toggle('bars-hidden');
    return;
  }
  const idx = Number(s.dataset.i);
  readerSelect(rd.selected === idx ? null : idx);
}

function readerSentenceAction(kind) {
  if (!rd || rd.selected === null) return;
  const idx = rd.selected;
  const st = rdState();
  if (kind === 'last') {
    st.last = st.last === idx ? null : idx;
    showToast(st.last === null ? 'Last read cleared' : 'Last read here');
    readerSelect(null);
    readerQueueSave();
    return;
  }
  if (kind === 'copy') {
    const txt = rd.sents[idx].t.trim();
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(txt).then(() => showToast('Copied'));
  }
}

/* ---------- search ---------- */
function readerToggleSearch(force = null) {
  const box = document.getElementById('rd-search');
  const show = force === null ? box.style.display === 'none' : force;
  box.style.display = show ? 'flex' : 'none';
  if (show) {
    readerToggleSettings(false);
    readerToggleSwitch(false);
    document.getElementById('rd-search-input').focus();
  } else {
    readerClearHits();
    document.getElementById('rd-search-input').value = '';
    document.getElementById('rd-search-count').textContent = '';
  }
}

function readerSearch() {
  if (!rd) return;
  const q = document.getElementById('rd-search-input').value.trim();
  readerClearHits();
  const countEl = document.getElementById('rd-search-count');
  if (q.length < 2) {
    countEl.textContent = '';
    return;
  }
  readerRenderAll();
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(esc(q), 'i');
  const reHtml = new RegExp(esc(escapeHtml(q)), 'gi');
  rd.sents.forEach((s, i) => {
    if (!re.test(s.t)) return;
    const el = document.querySelector(`#rd-text .rd-s[data-i="${i}"]`);
    if (!el) return;
    el.classList.add('rd-has-hit');
    el.innerHTML = escapeHtml(s.t).replace(reHtml, m => `<mark class="rd-hit">${m}</mark>`);
  });
  rd.hits = [...document.querySelectorAll('#rd-text mark.rd-hit')];
  countEl.textContent = rd.hits.length ? `1/${rd.hits.length}` : '0';
  if (rd.hits.length) readerSearchStep(1, true);
}

function readerSearchStep(dir, first = false) {
  if (!rd || !rd.hits.length) return;
  if (rd.hitIdx >= 0) rd.hits[rd.hitIdx]?.classList.remove('current');
  rd.hitIdx = first ? 0 : (rd.hitIdx + dir + rd.hits.length) % rd.hits.length;
  const el = rd.hits[rd.hitIdx];
  el.classList.add('current');
  el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  document.getElementById('rd-search-count').textContent = `${rd.hitIdx + 1}/${rd.hits.length}`;
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.getElementById('reader-view')?.classList.contains('open')) {
    if (document.getElementById('rd-settings').style.display !== 'none') return readerToggleSettings(false);
    if (document.getElementById('rd-switch').style.display !== 'none') return readerToggleSwitch(false);
    if (document.getElementById('rd-search').style.display !== 'none') return readerToggleSearch(false);
    if (rd?.selected !== null && rd?.selected !== undefined) return readerSelect(null);
    closeReader();
  }
});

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
  const rp = document.getElementById('edit-panel-reader');
  if (rp) rp.style.display = tabName === 'reader' ? 'flex' : 'none';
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
  loadEntryTextsIntoEditor(id);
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
        <span>Start</span>
        ${dateFieldHtml('t-start', startDate)}
      </div>
      <div class="mini-field">
        <span>Finish</span>
        ${dateFieldHtml('t-finish', finishDate)}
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

function formatDateDisplay(value) {
  if (!value) return 'Not set';
  const d = new Date(`${value}T00:00:00`);
  if (isNaN(d.getTime())) return 'Not set';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function dateFieldHtml(cls, value = '', extra = '') {
  const v = escapeHtml(value || '');
  return `
    <div class="date-field ${value ? '' : 'is-empty'}">
      <label class="date-field-main">
        <span class="date-field-text">${formatDateDisplay(value)}</span>
        <input type="date" class="${cls}" value="${v}" ${extra} onchange="syncDateField(this)" oninput="syncDateField(this)" onclick="try{this.showPicker()}catch(e){}">
      </label>
      <button type="button" class="date-field-btn" onclick="toggleDateFieldValue(this)" title="Today / clear" aria-label="Set today or clear">
        <i data-lucide="calendar-check" class="ico-today"></i>
        <i data-lucide="x" class="ico-clear"></i>
      </button>
    </div>
  `;
}

function toggleDateFieldValue(btn) {
  const input = btn.closest('.date-field')?.querySelector('input[type="date"]');
  if (!input) return;
  setDateFieldValue(input, input.value ? '' : todayLocalISO());
}

function syncDateField(input) {
  const wrap = input.closest('.date-field');
  if (!wrap) return;
  wrap.classList.toggle('is-empty', !input.value);
  const txt = wrap.querySelector('.date-field-text');
  if (txt) txt.textContent = formatDateDisplay(input.value);
}

function setDateFieldValue(input, value) {
  input.value = value || '';
  syncDateField(input);
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function setDateFieldToday(btn) {
  const input = btn.closest('.date-field')?.querySelector('input[type="date"]');
  if (input) setDateFieldValue(input, todayLocalISO());
}

function clearDateField(btn) {
  const input = btn.closest('.date-field')?.querySelector('input[type="date"]');
  if (input) setDateFieldValue(input, '');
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
    syncDateField(el);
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
    if (card.dataset.autoFinish === '1') {
      const fin = card.querySelector('.t-finish');
      fin.value = '';
      syncDateField(fin);
    }
    delete card.dataset.autoCompleted;
    delete card.dataset.autoFinish;
    return;
  }

  if (prog > 0 && status === 'planned') {
    pickCSelect(`${uid}_st`, 'ongoing', null, STATUS_LABELS.ongoing);
    fillTrackDateIfEmpty(card, '.t-start');
  }
}

/* ---------- custom confirm dialog (replaces the browser's default one) ---------- */
let cdResolve = null;

function askConfirm({ title = 'Are you sure?', message = '', confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false, icon = null } = {}) {
  return new Promise(resolve => {
    if (cdResolve) cdResolve(false);
    cdResolve = resolve;
    const dlg = document.getElementById('confirm-dialog');
    document.getElementById('cd-title').textContent = title;
    const msg = document.getElementById('cd-message');
    msg.textContent = message;
    msg.style.display = message ? '' : 'none';
    const ok = document.getElementById('cd-ok');
    ok.textContent = confirmLabel;
    ok.className = `btn ${danger ? 'btn-danger' : 'btn-primary'}`;
    document.getElementById('cd-cancel').textContent = cancelLabel;
    const iconWrap = document.getElementById('cd-icon');
    iconWrap.className = `cd-icon ${danger ? 'danger' : ''}`;
    iconWrap.innerHTML = `<i data-lucide="${icon || (danger ? 'trash-2' : 'help-circle')}"></i>`;
    dlg.classList.add('open');
    dlg.setAttribute('aria-hidden', 'false');
    refreshIcons();
    setTimeout(() => document.getElementById('cd-cancel').focus(), 30);
  });
}

function resolveConfirm(value) {
  const dlg = document.getElementById('confirm-dialog');
  dlg.classList.remove('open');
  dlg.setAttribute('aria-hidden', 'true');
  const r = cdResolve;
  cdResolve = null;
  if (r) r(Boolean(value));
}

document.addEventListener('keydown', e => {
  if (!document.getElementById('confirm-dialog')?.classList.contains('open')) return;
  if (e.key === 'Escape') { e.stopPropagation(); resolveConfirm(false); }
  else if (e.key === 'Enter' && document.activeElement?.id !== 'cd-cancel') resolveConfirm(true);
}, true);

async function removeTrackRow(btn) {
  const container = document.getElementById('tracks-container');
  if (container.children.length <= 1) return showToast('At least one part is required.');
  const card = btn.closest('.track-card');
  const prog = Number(card.querySelector('.t-prog')?.value) || 0;
  const dated = Boolean(card.querySelector('.t-start')?.value || card.querySelector('.t-finish')?.value);
  if (prog > 0 || dated) {
    const ok = await askConfirm({
      title: 'Remove this part?',
      message: 'Its progress and dates will be lost when you save.',
      confirmLabel: 'Remove',
      danger: true
    });
    if (!ok) return;
  }
  card.remove();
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
      <input type="text" class="input sg-g-name" placeholder="Group name" value="${escapeHtml(gName)}">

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

async function removeRatingGroupCard(btn) {
  const card = btn.closest('.sg-group-card');
  const hasScores = [...card.querySelectorAll('.sg-edit-cell input')].some(i => String(i.value).trim() !== '');
  if (hasScores) {
    const ok = await askConfirm({
      title: 'Remove this group?',
      message: 'Its unit scores will be lost when you save.',
      confirmLabel: 'Remove',
      danger: true
    });
    if (!ok) return;
  }
  card.remove();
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

  const textState = getEditorTextState(baseMeta);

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
      personal_notes: personalNotes,
      text: textState.flags
    },
    updated_at: new Date().toISOString()
  };

  let error;
  let savedId = id;
  if (id) {
    ({ error } = await db.from('media_logs').update(payload).eq('id', id));
  } else {
    const res = await db.from('media_logs').insert([payload]).select('id').single();
    error = res.error;
    savedId = res.data?.id;
  }
  if (!error && savedId) await persistEntryTexts(savedId, textState);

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
  if (!error) cleanupEntryTexts([id]);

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
/* ============================================================================
   METADATA SEARCH PROVIDERS (configurable in Settings, saved to Supabase)
   ============================================================================ */
const META_PROVIDERS = [
  { id: 'anilist', label: 'AniList', kinds: 'Anime, manga, light novel', keyField: null },
  { id: 'jikan', label: 'MyAnimeList (Jikan)', kinds: 'Anime, manga', keyField: null },
  { id: 'tvmaze', label: 'TVMaze', kinds: 'TV shows', keyField: null },
  { id: 'tmdb', label: 'TMDB', kinds: 'Movies and TV', keyField: 'API key or read token', required: true },
  { id: 'omdb', label: 'OMDb', kinds: 'Movies and TV', keyField: 'API key', required: true },
  { id: 'openlibrary', label: 'Open Library', kinds: 'Books and novels', keyField: null },
  { id: 'googlebooks', label: 'Google Books', kinds: 'Books and novels', keyField: 'API key (optional)', required: false },
  { id: 'vndb', label: 'VNDB', kinds: 'Visual novels', keyField: null }
];

function metaKey(id) {
  return String((integrations.meta_keys || {})[id] || '').trim();
}

function metaEnabled(id) {
  const p = META_PROVIDERS.find(x => x.id === id);
  if (!p) return false;
  const flag = (webCfg.meta?.enabled || {})[id];
  if (typeof flag === 'boolean') return flag;
  return p.required ? Boolean(metaKey(id)) : true;
}

async function metaFetch(url, opts = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(url, { ...opts, signal: ctrl.signal });
    if (!res.ok) {
      let msg = '';
      try { const j = await res.json(); msg = j.status_message || j.message || j.error || j.Error || ''; } catch {}
      throw new Error(`HTTP ${res.status}${msg ? ` · ${String(msg).slice(0, 80)}` : ''}`);
    }
    return await res.json();
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('Timed out');
    if (e instanceof TypeError) throw new Error('Network or CORS error');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

function uniqJoin(list, exclude = '') {
  const seen = new Set([String(exclude).toLowerCase()]);
  const out = [];
  list.filter(Boolean).forEach(v => {
    const s = String(v).trim();
    if (s && !seen.has(s.toLowerCase())) { seen.add(s.toLowerCase()); out.push(s); }
  });
  return out.join(', ');
}

const META_SEARCH = {
  async anilist(q) {
    const gql = `query ($s: String) {
      anime: Page(perPage: 5) { media(search: $s, type: ANIME, sort: SEARCH_MATCH) { ...f } }
      manga: Page(perPage: 5) { media(search: $s, type: MANGA, sort: SEARCH_MATCH) { ...f } }
    }
    fragment f on Media {
      type title { romaji english native } synonyms episodes chapters format
      countryOfOrigin genres startDate { year } coverImage { extraLarge large }
    }`;
    const json = await metaFetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query: gql, variables: { s: q } })
    });
    if (json.errors?.length) throw new Error(json.errors[0].message || 'GraphQL error');
    const all = [...(json.data?.anime?.media || []), ...(json.data?.manga?.media || [])];
    return all.map(m => {
      const isAnime = m.type === 'ANIME';
      let cat = isAnime ? (m.format === 'MOVIE' ? 'Movie' : 'Anime') : 'Manga';
      if (!isAnime) {
        if (m.format === 'NOVEL') cat = 'Light Novel';
        else if (m.countryOfOrigin === 'KR') cat = 'Manhwa';
        else if (['CN', 'TW', 'HK'].includes(m.countryOfOrigin)) cat = 'Manhua';
      }
      const title = m.title.english || m.title.romaji || m.title.native || '';
      return {
        title,
        alt_titles: uniqJoin([m.title.romaji, m.title.native, ...(m.synonyms || []).slice(0, 3)], title),
        genres: (m.genres || []).join(', '),
        category: cat,
        total: sanitizeTotalUnits(isAnime ? (m.episodes || (m.format === 'MOVIE' ? 1 : null)) : m.chapters),
        cover: m.coverImage?.extraLarge || m.coverImage?.large || '',
        year: m.startDate?.year || ''
      };
    });
  },

  async jikan(q) {
    const enc = encodeURIComponent(q);
    const [a, m] = await Promise.allSettled([
      metaFetch(`https://api.jikan.moe/v4/anime?q=${enc}&limit=5`),
      metaFetch(`https://api.jikan.moe/v4/manga?q=${enc}&limit=5`)
    ]);
    if (a.status === 'rejected' && m.status === 'rejected') throw a.reason;
    const out = [];
    (a.value?.data || []).forEach(x => {
      const title = x.title_english || x.title;
      out.push({
        title,
        alt_titles: uniqJoin([x.title, x.title_japanese, ...(x.title_synonyms || []).slice(0, 2)], title),
        genres: uniqJoin([...(x.genres || []), ...(x.themes || [])].map(g => g.name)),
        category: x.type === 'Movie' ? 'Movie' : 'Anime',
        total: sanitizeTotalUnits(x.episodes || (x.type === 'Movie' ? 1 : null)),
        cover: x.images?.jpg?.large_image_url || x.images?.jpg?.image_url || '',
        year: x.year || x.aired?.prop?.from?.year || ''
      });
    });
    (m.value?.data || []).forEach(x => {
      const title = x.title_english || x.title;
      let cat = 'Manga';
      if (x.type === 'Light Novel') cat = 'Light Novel';
      else if (x.type === 'Novel') cat = 'Novel';
      else if (x.type === 'Manhwa') cat = 'Manhwa';
      else if (x.type === 'Manhua') cat = 'Manhua';
      out.push({
        title,
        alt_titles: uniqJoin([x.title, x.title_japanese, ...(x.title_synonyms || []).slice(0, 2)], title),
        genres: uniqJoin([...(x.genres || []), ...(x.themes || [])].map(g => g.name)),
        category: cat,
        total: sanitizeTotalUnits(x.chapters),
        cover: x.images?.jpg?.large_image_url || x.images?.jpg?.image_url || '',
        year: x.published?.prop?.from?.year || ''
      });
    });
    return out;
  },

  async tvmaze(q) {
    const json = await metaFetch(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(q)}`);
    return json.slice(0, 6).map(x => ({
      title: x.show.name,
      alt_titles: '',
      genres: (x.show.genres || []).join(', '),
      category: 'TV Show',
      total: null,
      cover: (x.show.image?.original || x.show.image?.medium || '').replace('http://', 'https://'),
      year: (x.show.premiered || '').slice(0, 4)
    }));
  },

  async tmdb(q) {
    const key = metaKey('tmdb');
    if (!key) throw new Error('API key missing');
    const isToken = key.length > 40;
    const opts = isToken ? { headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' } } : {};
    const auth = isToken ? '' : `&api_key=${encodeURIComponent(key)}`;

    if (!window._tmdbGenres) {
      const [mg, tg] = await Promise.all([
        metaFetch(`https://api.themoviedb.org/3/genre/movie/list?language=en-US${auth}`, opts),
        metaFetch(`https://api.themoviedb.org/3/genre/tv/list?language=en-US${auth}`, opts)
      ]);
      window._tmdbGenres = {};
      [...(mg.genres || []), ...(tg.genres || [])].forEach(g => { window._tmdbGenres[g.id] = g.name; });
    }

    const json = await metaFetch(`https://api.themoviedb.org/3/search/multi?query=${encodeURIComponent(q)}&include_adult=false&language=en-US${auth}`, opts);
    const results = (json.results || []).filter(r => r.media_type === 'movie' || r.media_type === 'tv').slice(0, 6);

    const details = await Promise.allSettled(results.map(r =>
      r.media_type === 'tv'
        ? metaFetch(`https://api.themoviedb.org/3/tv/${r.id}?language=en-US${auth}`, opts)
        : Promise.resolve(null)
    ));

    return results.map((r, i) => {
      const isTv = r.media_type === 'tv';
      const title = r.title || r.name || '';
      const original = r.original_title || r.original_name || '';
      const animated = (r.genre_ids || []).includes(16) && r.original_language === 'ja';
      return {
        title,
        alt_titles: uniqJoin([original], title),
        genres: uniqJoin((r.genre_ids || []).map(id => window._tmdbGenres[id])),
        category: isTv ? (animated ? 'Anime' : 'TV Show') : 'Movie',
        total: isTv ? sanitizeTotalUnits(details[i].value?.number_of_episodes) : 1,
        cover: r.poster_path ? `https://image.tmdb.org/t/p/w500${r.poster_path}` : '',
        year: (r.release_date || r.first_air_date || '').slice(0, 4)
      };
    });
  },

  async omdb(q) {
    const key = metaKey('omdb');
    if (!key) throw new Error('API key missing');
    const json = await metaFetch(`https://www.omdbapi.com/?apikey=${encodeURIComponent(key)}&s=${encodeURIComponent(q)}`);
    if (json.Response === 'False') {
      if (/not found/i.test(json.Error || '')) return [];
      throw new Error(json.Error || 'OMDb error');
    }
    return (json.Search || []).slice(0, 6).map(x => ({
      title: x.Title,
      alt_titles: '',
      genres: '',
      category: x.Type === 'series' ? 'TV Show' : 'Movie',
      total: x.Type === 'series' ? null : 1,
      cover: x.Poster && x.Poster !== 'N/A' ? x.Poster.replace('http://', 'https://') : '',
      year: String(x.Year || '').slice(0, 4)
    }));
  },

  async openlibrary(q) {
    const json = await metaFetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=6&fields=title,author_name,cover_i,first_publish_year,subject`);
    return (json.docs || []).map(b => ({
      title: b.title,
      alt_titles: '',
      genres: (b.subject || []).slice(0, 4).join(', '),
      category: 'Novel',
      total: null,
      cover: b.cover_i ? `https://covers.openlibrary.org/b/id/${b.cover_i}-L.jpg` : '',
      year: b.first_publish_year || '',
      note: (b.author_name || [])[0] || ''
    }));
  },

  async googlebooks(q) {
    const key = metaKey('googlebooks');
    const json = await metaFetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=6&printType=books${key ? `&key=${encodeURIComponent(key)}` : ''}`);
    return (json.items || []).map(it => {
      const v = it.volumeInfo || {};
      const thumb = (v.imageLinks?.thumbnail || v.imageLinks?.smallThumbnail || '').replace('http://', 'https://').replace('&edge=curl', '');
      return {
        title: v.title || '',
        alt_titles: v.subtitle || '',
        genres: (v.categories || []).join(', '),
        category: 'Novel',
        total: null,
        cover: thumb,
        year: String(v.publishedDate || '').slice(0, 4),
        note: (v.authors || [])[0] || ''
      };
    });
  },

  async vndb(q) {
    const json = await metaFetch('https://api.vndb.org/kana/vn', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filters: ['search', '=', q], fields: 'title, alttitle, image.url, released', results: 6 })
    });
    return (json.results || []).map(v => ({
      title: v.title,
      alt_titles: v.alttitle || '',
      genres: '',
      category: 'Visual Novel',
      total: null,
      cover: v.image?.url || '',
      year: String(v.released || '').slice(0, 4)
    }));
  }
};

function renderMetaSourceOptions() {
  const menu = document.getElementById('api-source-menu');
  if (!menu) return;
  const current = document.getElementById('api-source')?.value || 'auto';
  const enabled = META_PROVIDERS.filter(p => metaEnabled(p.id));
  const opts = [{ id: 'auto', label: 'Auto' }, ...enabled.map(p => ({ id: p.id, label: p.label }))];
  const valid = opts.some(o => o.id === current) ? current : 'auto';
  menu.innerHTML = opts.map(o =>
    `<div class="c-opt ${o.id === valid ? 'active' : ''}" data-val="${o.id}" onclick="pickCSelect('apiSource','${o.id}',null,'${escapeHtml(o.label)}')">${escapeHtml(o.label)}</div>`
  ).join('');
  const label = opts.find(o => o.id === valid)?.label || 'Auto';
  pickCSelect('apiSource', valid, null, label);
}

async function runMetaSearch(query, sourceId) {
  const ids = sourceId === 'auto'
    ? META_PROVIDERS.filter(p => metaEnabled(p.id)).map(p => p.id)
    : [sourceId];
  const settled = await Promise.allSettled(ids.map(id => META_SEARCH[id](query)));
  const lists = [];
  const errors = [];
  settled.forEach((r, i) => {
    const label = META_PROVIDERS.find(p => p.id === ids[i])?.label || ids[i];
    if (r.status === 'fulfilled') lists.push((r.value || []).filter(x => x.title).map(x => ({ ...x, source: label })));
    else errors.push({ label, message: r.reason?.message || 'Failed' });
  });

  const merged = [];
  const seen = new Set();
  const max = Math.max(0, ...lists.map(l => l.length));
  for (let i = 0; i < max; i++) {
    lists.forEach(l => {
      const it = l[i];
      if (!it) return;
      const key = `${it.title.toLowerCase()}|${it.category}`;
      if (seen.has(key)) return;
      seen.add(key);
      merged.push(it);
    });
  }
  return { items: merged.slice(0, 14), errors, searched: ids.length };
}


function renderMetaSettings() {
  const wrap = document.getElementById('meta-provider-list');
  if (!wrap) return;
  wrap.innerHTML = META_PROVIDERS.map(p => {
    const on = metaEnabled(p.id);
    const needsKey = p.keyField !== null;
    const missing = p.required && !metaKey(p.id);
    return `
      <div class="meta-row">
        <div class="meta-row-head">
          <div class="meta-row-title">
            <strong>${escapeHtml(p.label)}</strong>
            <span class="muted">${escapeHtml(p.kinds)}</span>
          </div>
          <label class="switch" title="Enable ${escapeHtml(p.label)}">
            <input type="checkbox" ${on ? 'checked' : ''} onchange="toggleMetaProvider('${p.id}', this.checked)">
            <span class="switch-track"></span>
          </label>
        </div>
        ${needsKey ? `
          <input type="password" class="input" id="meta-key-${p.id}" autocomplete="off" placeholder="${escapeHtml(p.keyField)}" value="${escapeHtml(metaKey(p.id))}" onchange="saveMetaKey('${p.id}', this.value)">
          ${missing && on ? '<span class="meta-warn">Key needed for this source to work</span>' : ''}
        ` : ''}
        <span class="meta-status" id="meta-status-${p.id}"></span>
      </div>
    `;
  }).join('');
}

function toggleMetaProvider(id, on) {
  if (!currentUser) return showToast('Sign in required.');
  webCfg.meta = webCfg.meta || { enabled: {}, source: 'auto' };
  webCfg.meta.enabled = { ...(webCfg.meta.enabled || {}), [id]: on };
  queueCloudSave(CLOUD_ROW_WEB);
  renderMetaSourceOptions();
  renderMetaSettings();
}

function saveMetaKey(id, value) {
  if (!currentUser) return showToast('Sign in required.');
  integrations.meta_keys = { ...(integrations.meta_keys || {}), [id]: String(value || '').trim() };
  if (!integrations.meta_keys[id]) delete integrations.meta_keys[id];
  queueCloudSave(CLOUD_ROW_INTEGRATIONS);
  renderMetaSourceOptions();
  showToast('Key saved to Supabase.');
}

async function testMetaProviders() {
  const btn = document.getElementById('btn-meta-test');
  if (btn) btn.disabled = true;
  const enabled = META_PROVIDERS.filter(p => metaEnabled(p.id));
  enabled.forEach(p => {
    const el = document.getElementById(`meta-status-${p.id}`);
    if (el) { el.textContent = 'Testing...'; el.className = 'meta-status'; }
  });
  await Promise.all(enabled.map(async p => {
    const el = document.getElementById(`meta-status-${p.id}`);
    try {
      const items = await META_SEARCH[p.id]('Naruto');
      if (el) { el.textContent = `Working · ${items.length} results`; el.className = 'meta-status ok'; }
    } catch (e) {
      if (el) { el.textContent = `Failed · ${e.message}`; el.className = 'meta-status bad'; }
    }
  }));
  if (btn) btn.disabled = false;
}

async function quickSearch() {
  const source = document.getElementById('api-source').value || 'auto';
  const query = document.getElementById('api-query').value.trim();
  const dropdown = document.getElementById('api-results');
  const searchBtn = document.getElementById('btn-api-search');
  if (!query) return;

  searchBtn.disabled = true;
  dropdown.style.display = 'block';
  dropdown.innerHTML = `<div class="search-item"><span class="muted">Searching...</span></div>`;

  try {
    const { items, errors, searched } = await runMetaSearch(query, source);
    const errHtml = errors.length
      ? `<div class="search-note">${errors.map(e => `${escapeHtml(e.label)}: ${escapeHtml(e.message)}`).join(' · ')}</div>`
      : '';

    if (!searched) {
      dropdown.innerHTML = `<div class="search-item"><span class="muted">No source enabled. Turn one on in Settings.</span></div>`;
      return;
    }
    if (!items.length) {
      dropdown.innerHTML = `<div class="search-item"><span class="muted">No results.</span></div>${errHtml}`;
      return;
    }

    window._searchCache = items;
    dropdown.innerHTML = items.map((it, idx) => `
      <div class="search-item">
        <div class="search-item-left">
          <img src="${escapeHtml(it.cover || 'https://placehold.co/60x85/121215/3f3f46?text=?')}" alt="" loading="lazy" onerror="this.src='https://placehold.co/60x85/121215/3f3f46?text=?'">
          <div class="item-info">
            <div class="item-title">${escapeHtml(it.title)}</div>
            <div class="item-meta">${escapeHtml(it.category)}${it.year ? ` · ${escapeHtml(String(it.year))}` : ''}${it.total ? ` · ${it.total} units` : ''}</div>
            <div class="item-meta"><span class="source-pill">${escapeHtml(it.source)}</span>${it.note ? ` ${escapeHtml(it.note)}` : ''}</div>
          </div>
        </div>
        <div class="search-item-actions">
          <button type="button" class="btn btn-ghost btn-xs" onclick="applySearchItem(${idx}, true)">Cover</button>
          <button type="button" class="btn btn-primary btn-xs" onclick="applySearchItem(${idx}, false)">Fill</button>
        </div>
      </div>
    `).join('') + errHtml;
  } catch (e) {
    dropdown.innerHTML = `<div class="search-item"><span class="muted">Failed: ${escapeHtml(e.message || 'unknown error')}</span></div>`;
  } finally {
    searchBtn.disabled = false;
    dropdown.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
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
      if (it.total) {
        firstCard.querySelector('.t-total').value = it.total;
        onTrackNumbersChanged(uid);
      }
    }
  }
  document.getElementById('api-results').style.display = 'none';
  showToast(coverOnly ? 'Cover set.' : 'Filled.');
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
const NOTE_TYPES = {
  note: { label: 'Note', icon: 'sticky-note' },
  todo: { label: 'To-do', icon: 'list-checks' },
  goal: { label: 'Goal', icon: 'target' }
};
let noteDraft = { type: 'note', items: [], due: '', manual: 0 };

function parseNotePayload(rawContent) {
  const str = String(rawContent || '');
  const match = str.match(/^<!--ML_NOTE_META:(.*?)-->\s*([\s\S]*)$/);
  const base = { type: 'note', tags: [], items: [], due: '', manual: 0, bodyHtml: str };
  if (match) {
    try {
      const meta = JSON.parse(match[1]);
      return {
        type: NOTE_TYPES[meta.type] ? meta.type : 'note',
        tags: Array.isArray(meta.tags) ? meta.tags : [],
        items: Array.isArray(meta.items) ? meta.items.filter(i => i && i.t).map(i => ({ id: String(i.id || rdNewId()), t: String(i.t), d: Boolean(i.d) })) : [],
        due: meta.due || '',
        manual: Number(meta.manual) || 0,
        bodyHtml: match[2] || ''
      };
    } catch {}
  }
  return base;
}

function serializeNotePayload(meta, bodyHtml) {
  const type = NOTE_TYPES[meta.type] ? meta.type : 'note';
  const m = { type, tags: parseCsvList(meta.tags || '') };
  if (type !== 'note') m.items = (meta.items || []).map(i => ({ id: i.id, t: String(i.t).replace(/-->/g, '- >'), d: Boolean(i.d) }));
  if (type === 'goal') {
    m.due = meta.due || '';
    m.manual = Number(meta.manual) || 0;
  }
  return `<!--ML_NOTE_META:${JSON.stringify(m)}-->${bodyHtml}`;
}

function noteProgressPct(p) {
  if (p.items.length) return Math.round((p.items.filter(i => i.d).length / p.items.length) * 100);
  return Math.min(100, Math.max(0, Number(p.manual) || 0));
}

/* ----- editor ----- */
function setNoteType(type) {
  noteDraft.type = NOTE_TYPES[type] ? type : 'note';
  document.querySelectorAll('#note-type-seg .bx-seg-btn').forEach(b => b.classList.toggle('active', b.dataset.val === noteDraft.type));
  const list = noteDraft.type !== 'note';
  document.getElementById('note-list-wrap').style.display = list ? 'flex' : 'none';
  document.getElementById('note-goal-row').style.display = noteDraft.type === 'goal' ? 'grid' : 'none';
  document.getElementById('note-toolbar').style.display = list ? 'none' : '';
  const ed = document.getElementById('note-rich-editor');
  ed.dataset.placeholder = list ? 'Details (optional)' : 'Write your note... Type @ to link a media entry or its unit graph';
  renderNoteItemsEditor();
}

function onNoteManual(v) {
  noteDraft.manual = Number(v) || 0;
  document.getElementById('note-manual-val').textContent = `${noteDraft.manual}%`;
}

function renderNoteItemsEditor() {
  const box = document.getElementById('note-items');
  if (!box) return;
  box.innerHTML = noteDraft.items.map((it, i) => `
    <div class="ni-row">
      <button type="button" class="ni-check ${it.d ? 'checked' : ''}" onclick="toggleDraftItem(${i})" aria-label="Toggle"><i data-lucide="check"></i></button>
      <input type="text" class="input ni-text ${it.d ? 'done' : ''}" value="${escapeHtml(it.t)}" maxlength="160" onchange="editDraftItem(${i}, this.value)">
      <button type="button" class="icon-action-btn small" onclick="removeDraftItem(${i})" aria-label="Remove item"><i data-lucide="x"></i></button>
    </div>`).join('');
  const slider = document.getElementById('note-manual');
  if (slider) {
    slider.disabled = noteDraft.items.length > 0;
    slider.value = noteDraft.items.length ? noteProgressPct({ items: noteDraft.items }) : noteDraft.manual;
    document.getElementById('note-manual-val').textContent = `${slider.value}%`;
  }
  refreshIcons();
}

function addNoteItem() {
  const input = document.getElementById('note-item-input');
  const t = input.value.trim();
  if (!t) return input.focus();
  noteDraft.items.push({ id: rdNewId(), t, d: false });
  input.value = '';
  renderNoteItemsEditor();
  input.focus();
}

function toggleDraftItem(i) {
  noteDraft.items[i].d = !noteDraft.items[i].d;
  renderNoteItemsEditor();
}

function editDraftItem(i, v) {
  const t = String(v).trim();
  if (!t) noteDraft.items.splice(i, 1); else noteDraft.items[i].t = t;
  renderNoteItemsEditor();
}

function removeDraftItem(i) {
  noteDraft.items.splice(i, 1);
  renderNoteItemsEditor();
}

/* ----- tick items straight from the card ----- */
async function toggleNoteItem(noteId, itemId) {
  if (!currentUser) return;
  const note = allNotes.find(n => n.id === noteId);
  if (!note) return;
  const p = parseNotePayload(note.content);
  const it = p.items.find(x => x.id === itemId);
  if (!it) return;
  it.d = !it.d;
  const packed = serializeNotePayload({ type: p.type, tags: p.tags.join(','), items: p.items, due: p.due, manual: p.manual }, p.bodyHtml);
  note.content = packed;
  renderNotes();
  renderHome();
  const { error } = await db.from('notes').update({ content: packed }).eq('id', noteId);
  if (error) showToast(`Could not save: ${error.message}`);
}

function noteTypePillHtml(type) {
  if (type === 'note') return '';
  const t = NOTE_TYPES[type];
  return `<span class="note-cat-pill"><i data-lucide="${t.icon}"></i>${t.label}</span>`;
}

function noteChecklistHtml(note, p) {
  if (p.type === 'note') return '';
  const late = p.type === 'goal' && p.due && p.due < todayLocalISO() && noteProgressPct(p) < 100;
  const pct = noteProgressPct(p);
  return `
    ${p.items.length ? `<div class="note-list">${p.items.map(it => `
      <div class="note-li ${it.d ? 'done' : ''}">
        <button type="button" class="ni-check ${it.d ? 'checked' : ''}" ${currentUser ? '' : 'disabled'} onclick="toggleNoteItem('${note.id}','${it.id}')" aria-label="Toggle"><i data-lucide="check"></i></button>
        <span>${escapeHtml(it.t)}</span>
      </div>`).join('')}</div>` : ''}
    ${p.type === 'goal' ? `
      <div class="goal-bar">
        <div class="goal-meta"><strong>${pct}%</strong>${p.due ? `<span class="${late ? 'late' : ''}"><i data-lucide="calendar"></i>${formatDateDisplay(p.due)}</span>` : ''}</div>
        <div class="progress-track-bar"><div class="progress-track-fill" style="width:${pct}%;"></div></div>
      </div>` : ''}`;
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
  const drawerNotes = document.getElementById('drawer-notes-badge');
  if (drawerNotes) drawerNotes.textContent = allNotes.length;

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
  const typeFilter = document.getElementById('note-cat-filter')?.value || 'all';
  const sortOrder = document.getElementById('note-sort-order')?.value || 'newest';
  document.getElementById('note-filter-wrap')?.classList.toggle('has-value', typeFilter !== 'all');
  document.getElementById('note-sort-wrap')?.classList.toggle('has-value', sortOrder !== 'newest');

  const filtered = allNotes
    .map(n => ({ raw: n, parsed: parseNotePayload(n.content) }))
    .filter(({ parsed }) => {
      const matchType = typeFilter === 'all' || parsed.type === typeFilter;
      const matchTag = activeNoteTagFilter === 'all' || parsed.tags.some(t => t.toLowerCase() === activeNoteTagFilter.toLowerCase());
      const plain = stripHtmlToText(parsed.bodyHtml).toLowerCase();
      const tagStr = parsed.tags.join(' ').toLowerCase();
      const itemStr = parsed.items.map(i => i.t).join(' ').toLowerCase();
      const matchSearch = !search || plain.includes(search) || tagStr.includes(search) || itemStr.includes(search);
      return matchType && matchTag && matchSearch;
    });

  filtered.sort((a, b) => {
    if (sortOrder === 'oldest') return new Date(a.raw.created_at || 0) - new Date(b.raw.created_at || 0);
    if (sortOrder === 'updated') return new Date(b.raw.updated_at || b.raw.created_at || 0) - new Date(a.raw.updated_at || a.raw.created_at || 0);
    return new Date(b.raw.created_at || 0) - new Date(a.raw.created_at || 0);
  });

  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-state"><p>${allNotes.length ? 'Nothing matches the current filter.' : 'No notes yet.'}</p></div>`;
    return;
  }

  const fallbackAvatar = 'https://placehold.co/120x120/121215/52525b?text=+';
  const authorName = siteProfile.name || 'Archive';
  const avatarUrl = siteProfile.avatar_url || fallbackAvatar;

  container.innerHTML = filtered.map(({ raw: note, parsed }) => {
    const safeHtml = sanitizeNoteHtml(parsed.bodyHtml);
    const hasBody = stripHtmlToText(safeHtml).trim().length > 0 || safeHtml.includes('<img');
    return `
      <article class="post-card">
        <div class="post-header">
          <div class="post-author">
            <img class="post-avatar" src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(authorName)}">
            <div>
              <div class="post-author-name">${escapeHtml(authorName)}</div>
              <div class="post-date">${formatDateTimeLabel(note.created_at)}${note.updated_at && new Date(note.updated_at) - new Date(note.created_at) > 120000 ? ' · edited' : ''}</div>
            </div>
          </div>
          <div class="row-gap-sm">
            ${noteTypePillHtml(parsed.type)}
            ${currentUser ? `<button type="button" class="btn btn-ghost btn-xs" onclick="openNoteModal('${note.id}')">Edit</button>` : ''}
          </div>
        </div>
        ${parsed.tags.length ? `
          <div class="post-meta-badges">
            ${parsed.tags.map(t => `<span class="note-tag-pill">#${escapeHtml(t)}</span>`).join('')}
          </div>
        ` : ''}
        ${noteChecklistHtml(note, parsed)}
        ${hasBody ? `<div class="post-content" onclick="handleNoteBodyClick(event)">${safeHtml}</div>` : ''}
      </article>
    `;
  }).join('');
  refreshIcons();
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
    titleEl.textContent = 'Edit';
    noteIdInput.value = note.id;
    tagsInput.value = parsed.tags.join(', ');
    editor.innerHTML = sanitizeNoteHtml(parsed.bodyHtml);
    noteDraft = { type: parsed.type, items: parsed.items.map(i => ({ ...i })), due: parsed.due, manual: parsed.manual };
    delBtn.style.display = 'inline-flex';
  } else {
    titleEl.textContent = 'New';
    noteIdInput.value = '';
    tagsInput.value = '';
    editor.innerHTML = '';
    noteDraft = { type: 'note', items: [], due: '', manual: 0 };
    delBtn.style.display = 'none';
  }

  document.getElementById('note-due-wrap').innerHTML = dateFieldHtml('note-due', noteDraft.due);
  document.getElementById('note-item-input').value = '';
  setNoteType(noteDraft.type);

  document.getElementById('note-modal').classList.add('active');
  syncModalScrollLock();
  refreshIcons();
  if (noteDraft.type === 'note') setTimeout(() => editor.focus(), 50);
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
  const tagsRaw = document.getElementById('note-tags-input').value;
  const bodyHtml = sanitizeNoteHtml(editor.innerHTML).trim();
  const plainText = stripHtmlToText(bodyHtml).trim();
  const hasImage = bodyHtml.includes('<img');

  const pending = document.getElementById('note-item-input').value.trim();
  if (pending) {
    noteDraft.items.push({ id: rdNewId(), t: pending, d: false });
    document.getElementById('note-item-input').value = '';
  }
  const items = noteDraft.items.filter(i => String(i.t).trim());
  const due = document.querySelector('#note-due-wrap input[type="date"]')?.value || '';

  if (noteDraft.type === 'note' && !plainText && !hasImage) return showToast('Write something first.');
  if (noteDraft.type !== 'note' && !items.length && !plainText && !hasImage) return showToast('Add at least one item.');

  const packedContent = serializeNotePayload({ type: noteDraft.type, tags: tagsRaw, items, due, manual: noteDraft.manual }, bodyHtml);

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
  btn.textContent = 'Save';

  if (error) {
    showToast(`Failed to save: ${error.message}`);
  } else {
    closeNoteModal();
    await loadNotes();
    renderHome();
    showToast(id ? 'Saved.' : 'Created.');
  }
}

async function deleteNote() {
  if (!currentUser) return;
  const id = document.getElementById('note-id').value;
  if (!id) return;

  const ok = await askConfirm({
    title: 'Delete this note?',
    message: 'This cannot be undone.',
    confirmLabel: 'Delete',
    danger: true
  });
  if (!ok) return;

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

    const okImport = await askConfirm({
      title: `Import ${cleanRows.length} ${cleanRows.length === 1 ? 'entry' : 'entries'}?`,
      message: 'They will be added to your library.',
      confirmLabel: 'Import',
      icon: 'download'
    });
    if (!okImport) return;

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
  const b = Number(webCfg.ai?.budget);
  return Number.isFinite(b) && b >= 0 ? b : AI_DEFAULT_BUDGET;
}

function getAiReplyMode() {
  const m = webCfg.ai?.length;
  return AI_LENGTH_PRESETS[m] ? m : 'normal';
}

function setAiReplyMode(mode) {
  if (!AI_LENGTH_PRESETS[mode]) return;
  webCfg.ai = { ...webCfg.ai, length: mode };
  queueCloudSave(CLOUD_ROW_WEB);
  pickCSelect('aiLength', mode, null, AI_LENGTH_PRESETS[mode].label);
  renderAiUsageCard();
}

function loadAiUsage() {
  const today = todayLocalISO();
  const u = webCfg.ai?.usage;
  if (u && u.day === today) return u;
  return { day: today, tokens: 0, prompt: 0, completion: 0, requests: 0 };
}

function addAiUsage(usage) {
  const u = { ...loadAiUsage() };
  u.requests += 1;
  if (usage) {
    u.prompt += usage.prompt;
    u.completion += usage.completion;
    u.tokens += usage.total;
  }
  webCfg.ai = { ...webCfg.ai, usage: u };
  queueCloudSave(CLOUD_ROW_WEB);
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

function toggleAiUsage() {
  const el = document.getElementById('ai-usage-card');
  const show = el.style.display === 'none';
  el.style.display = show ? 'flex' : 'none';
  if (show) { aiUsageExpanded = true; renderAiUsageCard(); }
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

/* ---------- AI providers (any OpenAI-compatible API, or Anthropic) ---------- */
const AI_PRESETS = [
  { id: 'groq', name: 'Groq', type: 'openai', base_url: 'https://api.groq.com/openai/v1', model: 'auto' },
  { id: 'openai', name: 'OpenAI', type: 'openai', base_url: 'https://api.openai.com/v1', model: '' },
  { id: 'anthropic', name: 'Anthropic (Claude)', type: 'anthropic', base_url: 'https://api.anthropic.com/v1', model: '' },
  { id: 'gemini', name: 'Google Gemini', type: 'openai', base_url: 'https://generativelanguage.googleapis.com/v1beta/openai', model: '' },
  { id: 'openrouter', name: 'OpenRouter', type: 'openai', base_url: 'https://openrouter.ai/api/v1', model: '' },
  { id: 'deepseek', name: 'DeepSeek', type: 'openai', base_url: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
  { id: 'mistral', name: 'Mistral', type: 'openai', base_url: 'https://api.mistral.ai/v1', model: '' },
  { id: 'together', name: 'Together AI', type: 'openai', base_url: 'https://api.together.xyz/v1', model: '' },
  { id: 'xai', name: 'xAI', type: 'openai', base_url: 'https://api.x.ai/v1', model: '' },
  { id: 'ollama', name: 'Ollama (local)', type: 'openai', base_url: 'http://localhost:11434/v1', model: '' },
  { id: 'custom', name: 'Custom (OpenAI compatible)', type: 'openai', base_url: '', model: '' }
];

let aipEditingId = null;

function getProviders() {
  return Array.isArray(integrations.ai_providers) ? integrations.ai_providers : [];
}

function getActiveProvider() {
  const list = getProviders();
  return list.find(p => p.id === webCfg.ai?.active) || list[0] || null;
}

function aiBase(p) {
  return String(p?.base_url || '').trim().replace(/\/+$/, '');
}

function isLocalBase(p) {
  return /^(https?:\/\/)(localhost|127\.|192\.168\.|10\.)/i.test(aiBase(p));
}

function providerReady(p) {
  if (!p || !aiBase(p)) return false;
  return Boolean(p.api_key) || isLocalBase(p);
}

function hasAiProvider() {
  return providerReady(getActiveProvider());
}

function aiHeaders(p) {
  if (p.type === 'anthropic') {
    return {
      'content-type': 'application/json',
      'x-api-key': p.api_key || '',
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    };
  }
  const h = { 'Content-Type': 'application/json' };
  if (p.api_key) h.Authorization = `Bearer ${p.api_key}`;
  return h;
}

async function aiErrorFrom(res) {
  let msg = '';
  try {
    const j = await res.json();
    msg = j.error?.message || j.error || j.message || '';
    if (typeof msg !== 'string') msg = JSON.stringify(msg);
  } catch {}
  const err = new Error(msg ? msg.slice(0, 220) : `HTTP ${res.status}`);
  err.status = res.status;
  err.retryAfter = res.headers.get('retry-after');
  return err;
}

async function fetchProviderModels(p) {
  const url = p.type === 'anthropic' ? `${aiBase(p)}/models?limit=100` : `${aiBase(p)}/models`;
  const res = await fetch(url, { headers: aiHeaders(p) });
  if (!res.ok) throw await aiErrorFrom(res);
  const j = await res.json();
  const arr = Array.isArray(j.data) ? j.data : (Array.isArray(j.models) ? j.models : []);
  return arr
    .map(x => String(x.id || x.name || '').replace(/^models\//, ''))
    .filter(id => id && !/whisper|tts|guard|embed|speech|moderation|orpheus|playai|image|dall-e|transcribe|realtime|audio/i.test(id))
    .sort((a, b) => a.localeCompare(b));
}

async function resolveProviderModel(p) {
  if (p.model && p.model !== 'auto') return p.model;
  if (p._autoModel) return p._autoModel;
  let list = [];
  try { list = await fetchProviderModels(p); } catch {}
  let pick = null;
  if (/groq\.com/i.test(aiBase(p))) {
    const prefer = ['openai/gpt-oss-120b', 'llama-3.3-70b-versatile', 'openai/gpt-oss-20b', 'llama-3.1-8b-instant'];
    pick = prefer.find(m => list.includes(m)) || list[0] || 'llama-3.3-70b-versatile';
  } else {
    pick = list[0] || null;
  }
  if (!pick) throw new Error('No model selected. Open Settings, edit the provider and choose a model.');
  p._autoModel = pick;
  return pick;
}

async function aiComplete(p, systemText, history, maxTokens) {
  const model = await resolveProviderModel(p);
  const base = aiBase(p);

  if (p.type === 'anthropic') {
    let msgs = history.filter(m => m.content);
    while (msgs.length && msgs[0].role !== 'user') msgs.shift();
    const merged = [];
    msgs.forEach(m => {
      const last = merged[merged.length - 1];
      if (last && last.role === m.role) last.content += `\n\n${m.content}`;
      else merged.push({ role: m.role, content: m.content });
    });
    const res = await fetch(`${base}/messages`, {
      method: 'POST',
      headers: aiHeaders(p),
      body: JSON.stringify({ model, max_tokens: maxTokens, system: systemText, messages: merged, temperature: 0.45 })
    });
    if (!res.ok) throw await aiErrorFrom(res);
    const data = await res.json();
    const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
    const pr = Number(data.usage?.input_tokens) || 0;
    const co = Number(data.usage?.output_tokens) || 0;
    return { text: text || 'No response received.', usage: data.usage ? { prompt: pr, completion: co, total: pr + co } : null, model, res };
  }

  const payload = {
    model,
    messages: [{ role: 'system', content: systemText }, ...history],
    temperature: 0.45,
    max_tokens: maxTokens
  };
  let res;
  for (let attempt = 0; attempt < 3; attempt++) {
    res = await fetch(`${base}/chat/completions`, { method: 'POST', headers: aiHeaders(p), body: JSON.stringify(payload) });
    if (res.ok) break;
    const err = await aiErrorFrom(res);
    if (res.status === 400 && /max_completion_tokens/i.test(err.message) && payload.max_tokens !== undefined) {
      payload.max_completion_tokens = payload.max_tokens;
      delete payload.max_tokens;
      continue;
    }
    if (res.status === 400 && /temperature/i.test(err.message) && payload.temperature !== undefined) {
      delete payload.temperature;
      continue;
    }
    throw err;
  }
  captureAiRateHeaders(res);
  const data = await res.json();
  const text = data.choices?.[0]?.message?.content || 'No response received.';
  const pr = Number(data.usage?.prompt_tokens) || 0;
  const co = Number(data.usage?.completion_tokens) || 0;
  return { text, usage: data.usage ? { prompt: pr, completion: co, total: Number(data.usage.total_tokens) || (pr + co) } : null, model, res };
}

function renderAiProviderList() {
  const wrap = document.getElementById('ai-provider-list');
  if (!wrap) return;
  const list = getProviders();
  const active = getActiveProvider();
  const pill = document.getElementById('ai-active-pill');
  if (pill) pill.textContent = active ? active.name : 'None';

  if (!list.length) {
    wrap.innerHTML = `<div class="stats-empty-box"><span>No AI provider yet. Add one to use the assistant.</span></div>`;
    return;
  }
  wrap.innerHTML = list.map(p => {
    const isActive = active && active.id === p.id;
    let host = aiBase(p);
    try { host = new URL(aiBase(p)).host; } catch {}
    return `
      <div class="provider-row ${isActive ? 'active' : ''}">
        <div class="provider-info">
          <strong>${escapeHtml(p.name)}</strong>
          <span class="muted">${escapeHtml(host)} · ${escapeHtml(p.model && p.model !== 'auto' ? p.model : 'auto model')}</span>
        </div>
        <div class="provider-actions">
          ${isActive ? '<span class="status-pill">Active</span>' : `<button type="button" class="btn btn-ghost btn-xs" onclick="setActiveAiProvider('${p.id}')">Use</button>`}
          <button type="button" class="icon-action-btn small" onclick="openAiProviderModal('${p.id}')" aria-label="Edit provider"><i data-lucide="pencil"></i></button>
          <button type="button" class="icon-action-btn small" onclick="deleteAiProvider('${p.id}')" aria-label="Delete provider"><i data-lucide="trash-2"></i></button>
        </div>
      </div>
    `;
  }).join('');
  refreshIcons();
}

function setActiveAiProvider(id) {
  if (!currentUser) return showToast('Sign in required.');
  webCfg.ai = { ...webCfg.ai, active: id };
  queueCloudSave(CLOUD_ROW_WEB);
  renderAiProviderList();
  updateAiHeader();
  renderAiChat();
}

async function deleteAiProvider(id) {
  if (!currentUser) return showToast('Sign in required.');
  const p = getProviders().find(x => x.id === id);
  if (!p) return;
  const ok = await askConfirm({
    title: `Remove ${p.name}?`,
    message: 'Its API key will be deleted from your account.',
    confirmLabel: 'Remove',
    danger: true,
    icon: 'plug-zap'
  });
  if (!ok) return;
  integrations.ai_providers = getProviders().filter(x => x.id !== id);
  if (webCfg.ai.active === id) webCfg.ai.active = integrations.ai_providers[0]?.id || '';
  queueCloudSave(CLOUD_ROW_INTEGRATIONS);
  queueCloudSave(CLOUD_ROW_WEB);
  renderAiProviderList();
  updateAiHeader();
  renderAiChat();
}

function openAiProviderModal(id = null) {
  if (!currentUser) return showToast('Sign in required.');
  aipEditingId = id;
  const p = id ? getProviders().find(x => x.id === id) : null;
  document.getElementById('aip-title').textContent = p ? 'Edit provider' : 'Add provider';

  const presetSel = document.getElementById('aip-preset');
  presetSel.innerHTML = AI_PRESETS.map(x => `<option value="${x.id}">${escapeHtml(x.name)}</option>`).join('');
  const guess = p ? (AI_PRESETS.find(x => x.base_url && x.base_url === aiBase(p))?.id || 'custom') : 'groq';
  presetSel.value = guess;

  const base = p || AI_PRESETS.find(x => x.id === guess);
  document.getElementById('aip-name').value = p ? p.name : base.name;
  document.getElementById('aip-type').value = base.type;
  document.getElementById('aip-url').value = p ? p.base_url : base.base_url;
  document.getElementById('aip-key').value = p?.api_key || '';
  document.getElementById('aip-model').value = p ? (p.model || '') : (base.model || '');
  document.getElementById('aip-models').innerHTML = '';
  setAipStatus('', '');
  document.getElementById('ai-provider-modal').classList.add('active');
  syncModalScrollLock();
  refreshIcons();
}

function closeAiProviderModal() {
  document.getElementById('ai-provider-modal').classList.remove('active');
  syncModalScrollLock();
}

function onAipPresetChange() {
  const preset = AI_PRESETS.find(x => x.id === document.getElementById('aip-preset').value);
  if (!preset) return;
  document.getElementById('aip-name').value = preset.name;
  document.getElementById('aip-type').value = preset.type;
  document.getElementById('aip-url').value = preset.base_url;
  document.getElementById('aip-model').value = preset.model || '';
  document.getElementById('aip-models').innerHTML = '';
  setAipStatus('', '');
}

function readAipForm() {
  return {
    id: aipEditingId || `p${Date.now().toString(36)}`,
    name: document.getElementById('aip-name').value.trim() || 'Provider',
    type: document.getElementById('aip-type').value === 'anthropic' ? 'anthropic' : 'openai',
    base_url: document.getElementById('aip-url').value.trim().replace(/\/+$/, ''),
    api_key: document.getElementById('aip-key').value.trim(),
    model: document.getElementById('aip-model').value.trim()
  };
}

function setAipStatus(text, kind) {
  const el = document.getElementById('aip-status');
  if (!el) return;
  el.textContent = text;
  el.className = `meta-status ${kind || ''}`;
}

async function loadAipModels() {
  const p = readAipForm();
  if (!p.base_url) return setAipStatus('Enter the base URL first.', 'bad');
  setAipStatus('Loading models...', '');
  try {
    const list = await fetchProviderModels(p);
    document.getElementById('aip-models').innerHTML = list.map(m => `<option value="${escapeHtml(m)}"></option>`).join('');
    setAipStatus(list.length ? `${list.length} models loaded. Tap the model field to pick one.` : 'Connected, but no models were listed.', list.length ? 'ok' : '');
    const modelInput = document.getElementById('aip-model');
    if (list.length && (!modelInput.value || modelInput.value === 'auto')) modelInput.placeholder = list[0];
  } catch (e) {
    setAipStatus(`Failed: ${e.message}`, 'bad');
  }
}

async function testAipConnection() {
  const p = readAipForm();
  if (!p.base_url) return setAipStatus('Enter the base URL first.', 'bad');
  setAipStatus('Testing...', '');
  try {
    const r = await aiComplete({ ...p, model: p.model || 'auto' }, 'Reply with the single word: ok', [{ role: 'user', content: 'ping' }], 16);
    setAipStatus(`Connected · ${r.model}${r.usage ? ` · ${r.usage.total} tokens` : ''}`, 'ok');
  } catch (e) {
    setAipStatus(`Failed: ${e.message}`, 'bad');
  }
}

function saveAiProvider() {
  if (!currentUser) return showToast('Sign in required.');
  const p = readAipForm();
  if (!p.base_url) return setAipStatus('Base URL is required.', 'bad');
  if (!p.api_key && !isLocalBase(p)) return setAipStatus('API key is required.', 'bad');

  const list = [...getProviders()];
  const idx = list.findIndex(x => x.id === p.id);
  if (idx >= 0) list[idx] = p; else list.push(p);
  integrations.ai_providers = list;
  if (!webCfg.ai.active || idx < 0 && list.length === 1) webCfg.ai.active = p.id;
  queueCloudSave(CLOUD_ROW_INTEGRATIONS);
  queueCloudSave(CLOUD_ROW_WEB);
  closeAiProviderModal();
  renderAiProviderList();
  updateAiHeader();
  renderAiChat();
  showToast('Provider saved to Supabase.');
}

function saveAiPrefs() {
  if (!currentUser) return showToast('Sign in required.');
  const raw = parseInt(document.getElementById('set-ai-budget')?.value, 10);
  const len = document.getElementById('set-ai-length')?.value || 'normal';
  webCfg.ai = {
    ...webCfg.ai,
    budget: Number.isFinite(raw) && raw >= 0 ? raw : AI_DEFAULT_BUDGET,
    length: AI_LENGTH_PRESETS[len] ? len : 'normal'
  };
  queueCloudSave(CLOUD_ROW_WEB);
  renderAiUsageCard();
  showToast('AI preferences saved.');
}

function toggleAiContext() {
  webCfg.ai = { ...webCfg.ai, context: webCfg.ai?.context === false };
  queueCloudSave(CLOUD_ROW_WEB);
  updateAiHeader();
}

function updateAiHeader() {
  const active = getActiveProvider();
  const sub = document.getElementById('ai-model-subtitle');
  if (sub) {
    sub.textContent = providerReady(active)
      ? `${active.name} · ${active.model && active.model !== 'auto' ? active.model : 'auto model'}`
      : 'No provider configured';
  }
  const sw = document.getElementById('ai-provider-switch');
  if (sw) {
    const list = getProviders();
    sw.style.display = list.length > 1 ? '' : 'none';
    sw.innerHTML = list.map(p => `<option value="${p.id}" ${active && active.id === p.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('');
  }
  const chip = document.getElementById('ai-ctx-toggle');
  if (chip) {
    const on = webCfg.ai?.context !== false;
    chip.classList.toggle('active', on);
    chip.innerHTML = `<i data-lucide="database"></i><span>Archive context: ${on ? 'On' : 'Off'}</span>`;
    refreshIcons();
  }
}

function initAiSettingsUi() {
  renderAiProviderList();
  const budgetInput = document.getElementById('set-ai-budget');
  if (budgetInput) budgetInput.value = getAiBudget();
  const mode = getAiReplyMode();
  pickCSelect('aiLength', mode, null, AI_LENGTH_PRESETS[mode].label);
  updateAiHeader();
}

function initGroqUiState() {
  initAiSettingsUi();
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

async function clearAiChat() {
  if (aiMessages.length) {
    const ok = await askConfirm({
      title: 'Start a new chat?',
      message: 'The current conversation will be cleared.',
      confirmLabel: 'Clear',
      danger: true,
      icon: 'square-pen'
    });
    if (!ok) return;
  }
  aiMessages = [];
  renderAiChat();
  queueChatSave();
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

function renderAiMarkdown(raw) {
  const blocks = [];
  let s = escapeHtml(String(raw || '')).replace(/```(\w*)\n?([\s\S]*?)```/g, (m, lang, code) => {
    blocks.push(`<pre class="ai-code"><code>${code.replace(/\n$/, '')}</code></pre>`);
    return `\u0000B${blocks.length - 1}\u0000`;
  });
  s = s
    .replace(/`([^`\n]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>');

  let out = '';
  let list = null;
  const closeList = () => { if (list) { out += `</${list}>`; list = null; } };
  s.split('\n').forEach(line => {
    let m;
    if (/^\u0000B\d+\u0000$/.test(line.trim())) { closeList(); out += line.trim(); }
    else if ((m = line.match(/^\s*[-*]\s+(.*)/))) { if (list !== 'ul') { closeList(); out += '<ul>'; list = 'ul'; } out += `<li>${m[1]}</li>`; }
    else if ((m = line.match(/^\s*\d+[.)]\s+(.*)/))) { if (list !== 'ol') { closeList(); out += '<ol>'; list = 'ol'; } out += `<li>${m[1]}</li>`; }
    else if ((m = line.match(/^#{1,4}\s+(.*)/))) { closeList(); out += `<h4>${m[1]}</h4>`; }
    else if (!line.trim()) { closeList(); }
    else { closeList(); out += `<p>${line}</p>`; }
  });
  closeList();
  return out.replace(/\u0000B(\d+)\u0000/g, (m, i) => blocks[i]);
}

function renderAiChat() {
  const feed = document.getElementById('ai-chat-feed');
  renderAiUsageCard();
  if (!feed) return;

  const hasKey = hasAiProvider();
  updateAiHeader();

  if (aiMessages.length === 0) {
    feed.innerHTML = `
      <div class="ai-welcome">
        <div class="ai-welcome-icon"><i data-lucide="sparkles"></i></div>
        <h3>${hasKey ? 'What do you want to explore?' : 'Connect an AI provider'}</h3>
        <p class="muted">${hasKey
          ? `Ask about your ${allEntries.length} entries, get recommendations, or prepare batch updates.`
          : 'Add any AI provider (Groq, OpenAI, Claude, Gemini, OpenRouter, local and more) in Settings.'}</p>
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
    const isLastAssistant = idx === aiMessages.length - 1;
    const retryBtn = isLastAssistant ? `<button type="button" class="ai-copy-btn" onclick="retryAiLast()" title="Regenerate" aria-label="Regenerate"><i data-lucide="refresh-cw"></i></button>` : '';
    const metaHtml = (chips.length || copyBtn || retryBtn) ? `<div class="ai-msg-meta">${chips.join('')}<span class="ai-meta-spacer"></span>${retryBtn}${copyBtn}</div>` : '';

    return `
      <div class="ai-msg assistant">
        <span class="ai-sender-tag">${escapeHtml(msg.modelLabel || 'Assistant')}</span>
        ${msg.text ? `<div class="ai-bubble ai-md ${msg.isError ? 'error' : ''}">${msg.isError ? escapeHtml(msg.text) : renderAiMarkdown(msg.text)}</div>` : ''}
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

function retryAiLast() {
  if (aiIsGenerating) return;
  let lastUser = -1;
  for (let i = aiMessages.length - 1; i >= 0; i--) if (aiMessages[i].role === 'user') { lastUser = i; break; }
  if (lastUser < 0) return;
  const text = aiMessages[lastUser].text;
  aiMessages = aiMessages.slice(0, lastUser + 1);
  handleAiSubmit(null, text);
}

async function handleAiSubmit(e, retryText = null) {
  if (e && e.preventDefault) e.preventDefault();
  if (aiIsGenerating) return;

  const input = document.getElementById('ai-prompt-input');
  const promptText = (retryText || input?.value || '').trim();
  if (!promptText) return;

  const provider = getActiveProvider();
  if (!providerReady(provider)) {
    showToast('Add an AI provider in Settings first.');
    return;
  }

  const clearInput = () => {
    if (input && !retryText) {
      input.value = '';
      input.style.height = 'auto';
    }
  };

  const budget = getAiBudget();
  if (budget > 0 && loadAiUsage().tokens >= budget) {
    if (!retryText) aiMessages.push({ role: 'user', text: promptText });
    aiMessages.push({
      role: 'assistant',
      isError: true,
      text: `Daily token budget reached (${fmtNum(budget)} tokens). Raise it in Settings, or try again tomorrow.`
    });
    clearInput();
    renderAiChat();
    queueChatSave();
    return;
  }

  if (!retryText) aiMessages.push({ role: 'user', text: promptText });
  clearInput();
  aiIsGenerating = true;
  document.getElementById('btn-ai-send').disabled = true;
  renderAiChat();

  const startedAt = performance.now();

  try {
    const useContext = webCfg.ai?.context !== false;
    const systemInstruction = `You are a concise personal media archive assistant.
Overall ratings are integers 1-10 (1=Slop, 5=Average, 7=Good, 8=Great, 9=Phenomenal, 10=Masterpiece).
Only if the user explicitly asks to add, edit, or delete archive entries, append ONE \`\`\`json block at the end:
{"operations":[{"type":"create_entry|update_entry|delete_entry","id":"...","title":"...","category":"Anime","status":"ongoing|completed|planned|on_hold|dropped","progress":0,"total_units":12,"rating":8,"summary":"...","updates":{"status":"completed","rating":9,"rewatch":1}}]}${useContext ? `

${buildTokenEfficientArchiveContext(promptText)}` : ''}`;

    const history = aiMessages
      .filter(m => !m.isError)
      .slice(-6)
      .map(m => ({ role: m.role, content: (m.text || '').slice(0, 1200) }));

    const r = await aiComplete(provider, systemInstruction, history, AI_LENGTH_PRESETS[getAiReplyMode()].tokens);
    const { cleanText, proposal } = extractAiActionProposal(r.text);
    addAiUsage(r.usage);

    aiMessages.push({
      role: 'assistant',
      text: cleanText,
      proposal,
      proposalState: 'pending',
      modelLabel: r.model,
      usage: r.usage,
      ms: performance.now() - startedAt
    });
  } catch (err) {
    const wait = err.retryAfter ? ` Try again in ${err.retryAfter}s.` : '';
    aiMessages.push({
      role: 'assistant',
      isError: true,
      text: err.status === 429
        ? `Rate limit reached.${wait} ${err.message}`.trim()
        : `Error: ${err.message}`
    });
  } finally {
    aiIsGenerating = false;
    document.getElementById('btn-ai-send').disabled = false;
    renderAiChat();
    queueChatSave();
  }
}

function dismissAiProposal(msgIdx) {
  if (aiMessages[msgIdx]) {
    aiMessages[msgIdx].proposalState = 'dismissed';
    renderAiChat();
  queueChatSave();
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
  queueChatSave();
    showToast('AI proposed changes applied.');
  } catch (err) {
    showToast(`Failed to apply AI changes: ${err.message}`);
  }
}
