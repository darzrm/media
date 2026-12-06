// ==============================================================================
// 1. SUPABASE CONFIGURATION
// ==============================================================================
const SUPABASE_URL = 'https://uendrdxiixmikkeanlod.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVlbmRyZHhpaXhtaWtrZWFubG9kIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ5NDY2MDQsImV4cCI6MjExMDUyMjYwNH0.RDOdaZ9qtcF9oFyvLqQLAHPYQUJLsBfFmGVQa0BLAnI';
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const STORAGE_BUCKET = 'media-images';

// ==============================================================================
// 2. STATE, CONSTANTS & PREFERENCES
// ==============================================================================
let items = [];
let notes = [];
let hasLoadedItemsOnce = false;
let viewMode = 'grid';
let isAdmin = false;
let quickResults = [];
let urlModalContext = { targetInputId: null, previewId: null, mode: 'input' };
let currentDetailItemId = null;
let currentDetailTab = 'tracks';
let currentGraphViewMode = 'seasons'; // 'seasons' | 'wrapped'

// Batch Edit State
let batchMode = false;
let selectedBatchIds = new Set();
let pendingBatchPlan = null;
let batchDeleteEnabled = false;

// Groq Chat Models (Priority Fallback Order)
const GROQ_CHAT_MODELS = [
  'openai/gpt-oss-120b',
  'qwen/qwen3.8-27b',
  'openai/gpt-oss-20b',
  'allam-2-7b'
];

let aiChatHistory = [];
let aiPendingActions = {};

const LIST_BATCH_SIZE = 36;
let listRenderLimit = LIST_BATCH_SIZE;
let currentFilteredItems = [];

let wrappedFilter = 'all';
let wrappedActiveL1 = null;

let filterState = {
  status: 'all',
  rating: 'all',
  cat: 'all',
  minUnits: '',
  maxUnits: '',
  graph: 'all'
};
let filterActiveL1 = null;

let sortState = {
  by: 'rating',
  dir: 'desc'
};

const DEFAULT_PROFILE = {
  name: 'Archive',
  handle: '',
  avatar: 'https://placehold.co/120x120/121215/52525b?text=+',
  banner: '',
  bio: '',
  socials: []
};

const LABELS = {
  anime: 'Anime',
  donghua: 'Donghua',
  ova: 'OVA / Special',
  movie: 'Movie',
  tv: 'TV Show',
  drama: 'Drama',
  manga: 'Manga',
  manhwa: 'Manhwa',
  manhua: 'Manhua',
  webtoon: 'Webtoon',
  comic: 'Comic',
  light_novel: 'Light Novel',
  web_novel: 'Web Novel',
  novel: 'Novel',
  book: 'Book',
  game: 'Game',
  vn: 'Visual Novel',
  audiobook: 'Audiobook',
  podcast: 'Podcast'
};

const STATUS_LABELS = {
  ongoing: 'In Progress',
  completed: 'Completed',
  planned: 'Planned',
  on_hold: 'On Hold',
  dropped: 'Dropped'
};

const DEFAULT_UNITS = {
  anime: 'Episode',
  donghua: 'Episode',
  ova: 'Episode',
  movie: 'Movie',
  tv: 'Episode',
  drama: 'Episode',
  manga: 'Chapter',
  manhwa: 'Chapter',
  manhua: 'Chapter',
  webtoon: 'Episode',
  comic: 'Issue',
  light_novel: 'Volume',
  web_novel: 'Chapter',
  novel: 'Chapter',
  book: 'Page',
  game: 'Hour',
  vn: 'Route',
  audiobook: 'Hour',
  podcast: 'Episode'
};

const DEFAULT_FORMAT_DURATIONS = {
  anime: 24,
  donghua: 20,
  ova: 30,
  movie: 120,
  tv: 45,
  drama: 60,
  manga: 7,
  manhwa: 6,
  manhua: 6,
  webtoon: 6,
  comic: 10,
  light_novel: 180,
  web_novel: 10,
  novel: 15,
  book: 1.5,
  game: 60,
  vn: 120,
  audiobook: 60,
  podcast: 45
};

const GRAPH_PRESETS = {
  mono: [
    { key: '9.7', label: '9.7 – 10', min: 9.7, bg: '#FFFFFF', fg: '#070708' },
    { key: '9.0', label: '9.0 – 9.6', min: 9.0, bg: '#B8B8B8', fg: '#070708' },
    { key: '8.0', label: '8.0 – 8.9', min: 8.0, bg: '#929292', fg: '#070708' },
    { key: '7.0', label: '7.0 – 7.9', min: 7.0, bg: '#707070', fg: '#FFFFFF' },
    { key: '6.0', label: '6.0 – 6.9', min: 6.0, bg: '#505050', fg: '#FFFFFF' },
    { key: '5.0', label: '5.0 – 5.9', min: 5.0, bg: '#383838', fg: '#F4F4F5' },
    { key: '0.0', label: '0 – 4.9', min: 0.0, bg: '#252525', fg: '#F4F4F5' }
  ],
  seriesgraph: [
    { key: '9.7', label: '9.7 – 10', min: 9.7, bg: '#29B6F6', fg: '#070708' },
    { key: '9.0', label: '9.0 – 9.6', min: 9.0, bg: '#1B7F42', fg: '#FFFFFF' },
    { key: '8.0', label: '8.0 – 8.9', min: 8.0, bg: '#2E9E5B', fg: '#FFFFFF' },
    { key: '7.0', label: '7.0 – 7.9', min: 7.0, bg: '#E6D645', fg: '#070708' },
    { key: '6.0', label: '6.0 – 6.9', min: 6.0, bg: '#E58E26', fg: '#070708' },
    { key: '5.0', label: '5.0 – 5.9', min: 5.0, bg: '#D64545', fg: '#FFFFFF' },
    { key: '0.0', label: '0 – 4.9', min: 0.0, bg: '#8E44AD', fg: '#FFFFFF' }
  ]
};

let userPrefs = {
  graphColors: JSON.parse(JSON.stringify(GRAPH_PRESETS.mono)),
  formatDurations: { ...DEFAULT_FORMAT_DURATIONS }
};

const UNIT_OPTIONS = [
  'Episode', 'Chapter', 'Volume', 'Route', 'Ending', 'Season', 'Part',
  'Arc', 'Issue', 'Movie', 'Page', 'Stage / Level', 'Achievement',
  'Hour', 'Session', 'Track', 'Percent'
];

const UNIT_PREFIX = {
  Episode: 'E', Chapter: 'C', Volume: 'V', Route: 'R', Ending: 'ED',
  Season: 'S', Part: 'P', Arc: 'A', Issue: 'I', Movie: 'M',
  Page: 'PG', 'Stage / Level': 'ST', Achievement: 'AC', Hour: 'H',
  Session: 'SS', Track: 'T', Percent: '%'
};

function getUnitPrefix(unitType) {
  if (!unitType) return 'E';
  return UNIT_PREFIX[unitType] || unitType.charAt(0).toUpperCase();
}

const BASE_CAT_MAP = {
  anime: 'anime', donghua: 'anime', ova: 'anime', movie: 'movie',
  tv: 'tv', drama: 'tv', manga: 'manga', manhwa: 'manga',
  manhua: 'manga', webtoon: 'manga', comic: 'manga',
  light_novel: 'book', web_novel: 'book', novel: 'book',
  book: 'book', audiobook: 'book', podcast: 'tv',
  game: 'game', vn: 'vn'
};

// Rating formatter: 10 -> "10", 0 -> "0", 8.0 -> "8.0", 9.0 -> "9.0"
function formatRatingDisplay(val) {
  if (val === null || val === undefined || val === '' || isNaN(Number(val))) return '—';
  const num = Number(val);
  if (Math.abs(num - 10) < 0.001) return '10';
  if (Math.abs(num) < 0.001) return '0';
  return num.toFixed(1);
}

function getRatingTier(score) {
  if (score === null || score === undefined || score === '' || isNaN(Number(score))) {
    return { bg: '#0f0f12', fg: '#71717a' };
  }
  const n = Number(score);
  const tiers = Array.isArray(userPrefs.graphColors) && userPrefs.graphColors.length
    ? userPrefs.graphColors
    : GRAPH_PRESETS.mono;

  for (const t of tiers) {
    if (n >= Number(t.min)) return { bg: t.bg, fg: t.fg };
  }
  const last = tiers[tiers.length - 1];
  return { bg: last.bg, fg: last.fg };
}

let profile = { ...DEFAULT_PROFILE };

function safeJsonGet(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeJsonSet(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
}

function clearLocalCaches() {
  try {
    localStorage.removeItem('ml_profile');
    localStorage.removeItem('ml_notes');
    localStorage.removeItem('ml_prefs');
  } catch {}
}

function esc(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function refreshIcons() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

window.formatDecimalInput = function (el) {
  if (!el) return;
  const raw = el.value.trim().replace(',', '.');
  if (raw === '') return;
  const num = Number(raw);
  if (!isNaN(num)) {
    const clamped = Math.min(10, Math.max(0, num));
    el.value = formatRatingDisplay(clamped);
  }
};

function formatPostDate(iso) {
  if (!iso) return 'Just now';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
    ' · ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function formatShortDate(iso) {
  if (!iso) return '';
  const parts = iso.split('-');
  if (parts.length === 3) {
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
  }
  return iso;
}

function formatDurationMinutes(totalMins) {
  const mins = Math.round(Number(totalMins) || 0);
  if (mins <= 0) return '0h';
  const hours = mins / 60;
  if (hours >= 48) {
    const days = (hours / 24).toFixed(1);
    return `${Math.round(hours).toLocaleString()}h (${days}d)`;
  }
  if (hours >= 10) return `${Math.round(hours)}h`;
  return `${hours.toFixed(1)}h`;
}

// ==============================================================================
// 3. BACK TO TOP, INFINITE BATCH SCROLL & TOAST
// ==============================================================================
window.scrollToTop = function () {
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

function handleWindowScroll() {
  const scrollPos = window.scrollY || document.documentElement.scrollTop || 0;
  const btn = document.getElementById('btn-back-to-top');
  if (btn) btn.classList.toggle('visible', scrollPos > 280);

  if (
    listRenderLimit < currentFilteredItems.length &&
    document.getElementById('page-list')?.classList.contains('active')
  ) {
    const scrollBottom = window.innerHeight + scrollPos;
    const threshold = document.documentElement.scrollHeight - 600;
    if (scrollBottom >= threshold) {
      appendNextMediaBatch();
    }
  }
}

window.addEventListener('scroll', handleWindowScroll, { passive: true });

window.showToast = function (message, iconName = 'check') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<i data-lucide="${esc(iconName)}"></i><span>${esc(message)}</span>`;
  container.appendChild(toast);
  refreshIcons();

  setTimeout(() => {
    toast.classList.add('hide');
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
  }, 2500);
};

// ==============================================================================
// 4. NAVIGATION DRAWER, POPOVER CLOSING & CUSTOM SELECTS
// ==============================================================================
function syncScrollLock() {
  const hasModal = Boolean(document.querySelector('.modal-overlay.active'));
  document.body.classList.toggle('modal-open', hasModal);
}

window.toggleNavMenu = function (e) {
  if (e) e.stopPropagation();
  const drawer = document.getElementById('nav-drawer');
  const btn = document.getElementById('btn-nav-toggle');
  const open = !drawer.classList.contains('open');
  closeAllNonModals();
  drawer.classList.toggle('open', open);
  btn.classList.toggle('active', open);
};

function closeNavMenu() {
  document.getElementById('nav-drawer')?.classList.remove('open');
  document.getElementById('btn-nav-toggle')?.classList.remove('active');
}

function closeEntryContextCascade() {
  document.getElementById('entry-context-shell')?.classList.remove('open');
  const l2 = document.getElementById('entry-delete-l2');
  if (l2) l2.style.display = 'none';
  document.getElementById('btn-ctx-delete-step1')?.classList.remove('focused');
}

function closeAllNonModals() {
  closeNavMenu();
  document.getElementById('filter-popover-shell')?.classList.remove('open');
  document.getElementById('sort-popover-shell')?.classList.remove('open');
  document.getElementById('wrapped-popover-shell')?.classList.remove('open');
  closeBatchPopover();
  closeEntryContextCascade();
  document.querySelectorAll('.c-select.open').forEach(el => {
    el.classList.remove('open', 'open-up');
  });
}

document.addEventListener('click', (e) => {
  if (!e.target.closest('.nav-menu-wrap')) closeNavMenu();
  if (!e.target.closest('#cascading-filter-wrap')) document.getElementById('filter-popover-shell')?.classList.remove('open');
  if (!e.target.closest('#sort-popover-wrap')) document.getElementById('sort-popover-shell')?.classList.remove('open');
  if (!e.target.closest('#wrapped-cascade-wrap')) document.getElementById('wrapped-popover-shell')?.classList.remove('open');
  if (!e.target.closest('#batch-floating-bar')) closeBatchPopover();
  if (!e.target.closest('#note-mention-menu') && !e.target.closest('.note-tag-trigger')) {
    const mMenu = document.getElementById('note-mention-menu');
    if (mMenu) mMenu.style.display = 'none';
  }
  if (!e.target.closest('.c-select')) {
    document.querySelectorAll('.c-select.open').forEach(el => el.classList.remove('open', 'open-up'));
  }
  if (!e.target.closest('.context-menu-wrap')) closeEntryContextCascade();
});

window.toggleEntryContextMenu = function (e) {
  if (e) e.stopPropagation();
  if (!isAdmin) return;
  const shell = document.getElementById('entry-context-shell');
  if (!shell) return;
  const willOpen = !shell.classList.contains('open');
  closeEntryContextCascade();
  if (willOpen) {
    shell.classList.add('open');
    refreshIcons();
  }
};

window.openDeleteConfirmLevel = function (e) {
  if (e) e.stopPropagation();
  const l2 = document.getElementById('entry-delete-l2');
  const btn1 = document.getElementById('btn-ctx-delete-step1');
  if (l2) l2.style.display = 'flex';
  if (btn1) btn1.classList.add('focused');
  refreshIcons();
};

window.closeDeleteConfirmLevel = function (e) {
  if (e) e.stopPropagation();
  const l2 = document.getElementById('entry-delete-l2');
  const btn1 = document.getElementById('btn-ctx-delete-step1');
  if (l2) l2.style.display = 'none';
  if (btn1) btn1.classList.remove('focused');
};

window.toggleCSelect = function (id, e) {
  if (e) e.stopPropagation();
  const target = document.querySelector(`.c-select[data-cselect="${id}"]`);
  if (!target || target.classList.contains('disabled')) return;
  const isOpen = target.classList.contains('open');

  document.querySelectorAll('.c-select.open').forEach(el => {
    el.classList.remove('open', 'open-up');
  });

  if (!isOpen) {
    const trigger = target.querySelector('.c-trigger');
    const rect = trigger.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const isBottomHalf = trigger.classList.contains('open-up-force') || rect.top > window.innerHeight * 0.5 || spaceBelow < 210;

    target.classList.toggle('open-up', isBottomHalf);
    target.classList.add('open');
  }
};

window.pickCSelect = function (id, val, callback = null, labelText = null) {
  const wrap = document.querySelector(`.c-select[data-cselect="${id}"]`);
  if (!wrap) return;
  const hiddenInput = wrap.querySelector('input[type="hidden"]');
  if (hiddenInput) hiddenInput.value = val;

  wrap.classList.remove('open', 'open-up');
  wrap.querySelectorAll('.c-opt').forEach(opt => {
    opt.classList.toggle('active', opt.dataset.val === val);
  });

  if (labelText) {
    const lbl = document.getElementById(`label-${id}`);
    if (lbl) lbl.textContent = labelText;
  }
  if (typeof callback === 'function') callback();
};

// ==============================================================================
// 5. CASCADING NON-MODAL FILTER & SORT POPOVERS
// ==============================================================================
const FILTER_DIMENSIONS = [
  { key: 'status', label: 'Status' },
  { key: 'rating', label: 'Rating' },
  { key: 'cat', label: 'Category' },
  { key: 'graph', label: 'Graph' },
  { key: 'units', label: 'Units' }
];

window.toggleFilterPopover = function (e) {
  if (e) e.stopPropagation();
  const shell = document.getElementById('filter-popover-shell');
  if (!shell) return;
  const willOpen = !shell.classList.contains('open');
  closeAllNonModals();
  if (willOpen) {
    filterActiveL1 = null;
    renderFilterPopover();
    shell.classList.add('open');
    refreshIcons();
  }
};

window.selectFilterDimension = function (dimKey, e) {
  if (e) e.stopPropagation();
  filterActiveL1 = dimKey;
  renderFilterPopover();
  refreshIcons();
};

function getDimensionTag(dimKey) {
  if (dimKey === 'status' && filterState.status !== 'all') return STATUS_LABELS[filterState.status] || filterState.status;
  if (dimKey === 'rating' && filterState.rating !== 'all') return filterState.rating === 'unrated' ? 'Unrated' : `${filterState.rating}.0+`;
  if (dimKey === 'cat' && filterState.cat !== 'all') return LABELS[filterState.cat] || filterState.cat;
  if (dimKey === 'graph' && filterState.graph !== 'all') {
    const map = { has: 'Has', completed: 'Done', incomplete: 'Partial', none: 'None' };
    return map[filterState.graph] || filterState.graph;
  }
  if (dimKey === 'units' && (filterState.minUnits !== '' || filterState.maxUnits !== '')) {
    const minS = filterState.minUnits !== '' ? filterState.minUnits : '0';
    const maxS = filterState.maxUnits !== '' ? filterState.maxUnits : '∞';
    return `${minS}–${maxS}`;
  }
  return '';
}

function renderFilterPopover() {
  const l1Box = document.getElementById('filter-l1-list');
  const l2Panel = document.getElementById('filter-l2-panel');
  const l2Title = document.getElementById('filter-l2-title');
  const l2Body = document.getElementById('filter-l2-body');
  if (!l1Box || !l2Panel || !l2Body) return;

  l1Box.innerHTML = FILTER_DIMENSIONS.map(d => {
    const tag = getDimensionTag(d.key);
    const isFocused = filterActiveL1 === d.key;
    return `
      <button type="button" class="cascade-item ${isFocused ? 'focused' : ''} ${tag ? 'has-selection' : ''}" onclick="selectFilterDimension('${d.key}', event)">
        <span class="cascade-item-left"><span>${esc(d.label)}</span></span>
        <span class="cascade-item-right">
          ${tag ? `<span class="cascade-val-tag">${esc(tag)}</span>` : ''}
          <i data-lucide="chevron-right"></i>
        </span>
      </button>
    `;
  }).join('');

  if (!filterActiveL1) {
    l2Panel.style.display = 'none';
    return;
  }

  l2Panel.style.display = 'flex';
  const activeDim = FILTER_DIMENSIONS.find(d => d.key === filterActiveL1);
  l2Title.textContent = activeDim ? activeDim.label : 'Options';

  if (filterActiveL1 === 'units') {
    l2Body.innerHTML = `
      <div class="cascade-range-box">
        <div class="cascade-range-row">
          <div class="field">
            <label>Min</label>
            <input type="number" id="pop-min-units" class="input" min="0" placeholder="0" value="${esc(filterState.minUnits)}" oninput="onFilterRangeChange()">
          </div>
          <div class="field">
            <label>Max</label>
            <input type="number" id="pop-max-units" class="input" min="0" placeholder="Any" value="${esc(filterState.maxUnits)}" oninput="onFilterRangeChange()">
          </div>
        </div>
        <button type="button" class="btn btn-ghost btn-xs" onclick="clearUnitRangeFilter(event)">Clear</button>
      </div>
    `;
    return;
  }

  let options = [];
  if (filterActiveL1 === 'status') {
    options = [{ val: 'all', label: 'All' }, ...Object.entries(STATUS_LABELS).map(([k, v]) => ({ val: k, label: v }))];
  } else if (filterActiveL1 === 'rating') {
    options = [
      { val: 'all', label: 'All' }, { val: '9', label: '9.0+' },
      { val: '8', label: '8.0+' }, { val: '7', label: '7.0+' },
      { val: '6', label: '6.0+' }, { val: 'unrated', label: 'Unrated' }
    ];
  } else if (filterActiveL1 === 'cat') {
    options = [{ val: 'all', label: 'All' }, ...Object.entries(LABELS).map(([k, v]) => ({ val: k, label: v }))];
  } else if (filterActiveL1 === 'graph') {
    options = [
      { val: 'all', label: 'All' }, { val: 'has', label: 'Has Graph' },
      { val: 'completed', label: 'Completed' }, { val: 'incomplete', label: 'Incomplete' },
      { val: 'none', label: 'None' }
    ];
  }

  const currentVal = filterState[filterActiveL1];
  l2Body.innerHTML = options.map(opt => {
    const isActive = currentVal === opt.val;
    return `
      <button type="button" class="cascade-item ${isActive ? 'active' : ''}" onclick="applyCascadingFilter('${filterActiveL1}', '${opt.val}', event)">
        <span>${esc(opt.label)}</span>
        ${isActive ? `<i data-lucide="check"></i>` : ''}
      </button>
    `;
  }).join('');
}

window.applyCascadingFilter = function (dimKey, val, e) {
  if (e) e.stopPropagation();
  filterState[dimKey] = val;
  renderFilterPopover();
  syncFilterIndicators();
  renderList();
  refreshIcons();
};

window.onFilterRangeChange = function () {
  filterState.minUnits = document.getElementById('pop-min-units')?.value.trim() || '';
  filterState.maxUnits = document.getElementById('pop-max-units')?.value.trim() || '';
  syncFilterIndicators();
  renderList();
};

window.clearUnitRangeFilter = function (e) {
  if (e) e.stopPropagation();
  filterState.minUnits = '';
  filterState.maxUnits = '';
  renderFilterPopover();
  syncFilterIndicators();
  renderList();
  refreshIcons();
};

window.resetAllFilters = function (e) {
  if (e) e.stopPropagation();
  filterState = { status: 'all', rating: 'all', cat: 'all', minUnits: '', maxUnits: '', graph: 'all' };
  renderFilterPopover();
  syncFilterIndicators();
  renderList();
  refreshIcons();
};

function syncFilterIndicators() {
  let count = 0;
  if (filterState.status !== 'all') count++;
  if (filterState.rating !== 'all') count++;
  if (filterState.cat !== 'all') count++;
  if (filterState.graph !== 'all') count++;
  if (filterState.minUnits !== '' || filterState.maxUnits !== '') count++;

  const btn = document.getElementById('btn-open-filters');
  const badge = document.getElementById('filter-active-badge');
  if (btn) btn.classList.toggle('has-active', count > 0);
  if (badge) {
    badge.style.display = count > 0 ? 'inline-block' : 'none';
    badge.textContent = count;
  }
}

const SORT_FIELDS = [
  { key: 'rating', label: 'Rating', descHint: 'Highest', ascHint: 'Lowest' },
  { key: 'units', label: 'Units', descHint: 'Most', ascHint: 'Least' },
  { key: 'updated', label: 'Updated', descHint: 'Newest', ascHint: 'Oldest' },
  { key: 'title', label: 'Title', descHint: 'Z – A', ascHint: 'A – Z' }
];

window.toggleSortPopover = function (e) {
  if (e) e.stopPropagation();
  const shell = document.getElementById('sort-popover-shell');
  if (!shell) return;
  const willOpen = !shell.classList.contains('open');
  closeAllNonModals();
  if (willOpen) {
    renderSortPopover();
    shell.classList.add('open');
    refreshIcons();
  }
};

window.pickSortField = function (fieldKey, e) {
  if (e) e.stopPropagation();
  if (sortState.by === fieldKey) {
    sortState.dir = sortState.dir === 'desc' ? 'asc' : 'desc';
  } else {
    sortState.by = fieldKey;
    sortState.dir = fieldKey === 'title' ? 'asc' : 'desc';
  }
  syncSortButtonUI();
  renderSortPopover();
  renderList();
  refreshIcons();
};

window.toggleSortDirection = function (e) {
  if (e) e.stopPropagation();
  sortState.dir = sortState.dir === 'desc' ? 'asc' : 'desc';
  syncSortButtonUI();
  renderSortPopover();
  renderList();
  refreshIcons();
};

function syncSortButtonUI() {
  const meta = SORT_FIELDS.find(s => s.key === sortState.by) || SORT_FIELDS[0];
  const lbl = document.getElementById('sort-btn-label');
  const icon = document.getElementById('sort-dir-icon');
  if (lbl) lbl.textContent = meta.label;
  if (icon) icon.setAttribute('data-lucide', sortState.dir === 'desc' ? 'arrow-down-wide-narrow' : 'arrow-up-narrow-wide');
}

function renderSortPopover() {
  const listEl = document.getElementById('sort-options-list');
  const dirText = document.getElementById('sort-menu-dir-text');
  const dirIcon = document.getElementById('sort-menu-dir-icon');
  if (!listEl) return;

  const activeMeta = SORT_FIELDS.find(s => s.key === sortState.by) || SORT_FIELDS[0];
  if (dirText) dirText.textContent = sortState.dir === 'desc' ? activeMeta.descHint : activeMeta.ascHint;
  if (dirIcon) dirIcon.setAttribute('data-lucide', sortState.dir === 'desc' ? 'arrow-down' : 'arrow-up');

  listEl.innerHTML = SORT_FIELDS.map(s => {
    const isActive = sortState.by === s.key;
    const hint = sortState.dir === 'desc' ? s.descHint : s.ascHint;
    return `
      <button type="button" class="cascade-item ${isActive ? 'active' : ''}" onclick="pickSortField('${s.key}', event)">
        <span>${esc(s.label)}</span>
        <span class="cascade-item-right">
          ${isActive ? `<span class="cascade-val-tag">${esc(hint)}</span>` : ''}
        </span>
      </button>
    `;
  }).join('');
}

// ==============================================================================
// 6. NON-MODAL BATCH EDIT ENGINE
// ==============================================================================
window.toggleBatchMode = function (forceState = null, triggerEl = null) {
  if (!isAdmin) return showToast('Admin required', 'lock');
  if (triggerEl && typeof triggerEl.blur === 'function') triggerEl.blur();

  batchMode = forceState !== null ? Boolean(forceState) : !batchMode;
  selectedBatchIds.clear();
  closeBatchPopover();

  const btn = document.getElementById('btn-batch-toggle');
  if (btn) {
    btn.classList.toggle('batch-active', batchMode);
    btn.blur();
  }

  syncBatchBarUI();
  renderList();
  refreshIcons();
};

window.toggleBatchItem = function (id) {
  const strId = String(id);
  if (selectedBatchIds.has(strId)) {
    selectedBatchIds.delete(strId);
  } else {
    selectedBatchIds.add(strId);
  }
  syncBatchBarUI();
  renderList();
  refreshIcons();
};

window.selectAllFilteredBatch = function () {
  currentFilteredItems.forEach(it => selectedBatchIds.add(String(it.id)));
  syncBatchBarUI();
  renderList();
  refreshIcons();
};

window.clearBatchSelection = function () {
  selectedBatchIds.clear();
  closeBatchPopover();
  syncBatchBarUI();
  renderList();
  refreshIcons();
};

function syncBatchBarUI() {
  const bar = document.getElementById('batch-floating-bar');
  const countEl = document.getElementById('batch-selected-count');
  const editBtn = document.getElementById('btn-open-batch-modal');
  const isListPage = document.getElementById('page-list')?.classList.contains('active');
  const isVisible = Boolean(batchMode && isAdmin && isListPage);

  if (bar) bar.style.display = isVisible ? 'flex' : 'none';
  document.body.classList.toggle('batch-bar-visible', isVisible);
  if (countEl) countEl.textContent = `${selectedBatchIds.size} selected`;
  if (editBtn) editBtn.disabled = selectedBatchIds.size === 0;
}

window.toggleBatchPopover = function (e) {
  if (e) e.stopPropagation();
  if (!isAdmin || selectedBatchIds.size === 0) return;

  const pop = document.getElementById('batch-nonmodal-popover');
  if (!pop) return;
  const willOpen = pop.style.display === 'none' || !pop.style.display;
  if (!willOpen) {
    closeBatchPopover();
    return;
  }

  document.getElementById('batch-pop-title').textContent = `Edit ${selectedBatchIds.size} Selected`;
  pickCSelect('batchStatus', 'keep', null, 'No Change');
  pickCSelect('batchRating', 'keep', null, 'No Change');
  document.getElementById('batch-rating-value').value = '';
  document.getElementById('batch-rating-val-wrap').style.display = 'none';

  pickCSelect('batchRewatch', 'keep', null, 'No Change');
  document.getElementById('batch-rewatch-value').value = '';
  document.getElementById('batch-rewatch-val-wrap').style.display = 'none';

  pickCSelect('batchGraph', 'keep', null, 'No Change');

  batchDeleteEnabled = false;
  syncBatchDeleteUI();
  onBatchFieldChange();
  backToBatchForm();

  pop.style.display = 'block';
  refreshIcons();
};

window.closeBatchPopover = function () {
  const pop = document.getElementById('batch-nonmodal-popover');
  if (pop) pop.style.display = 'none';
  pendingBatchPlan = null;
};

window.onBatchRatingActionChange = function () {
  const act = document.getElementById('batch-rating-action').value;
  document.getElementById('batch-rating-val-wrap').style.display = act === 'set' ? 'flex' : 'none';
  onBatchFieldChange();
};

window.onBatchRewatchActionChange = function () {
  const act = document.getElementById('batch-rewatch-action').value;
  document.getElementById('batch-rewatch-val-wrap').style.display = act === 'set' ? 'flex' : 'none';
  onBatchFieldChange();
};

window.toggleBatchDeleteMode = function () {
  batchDeleteEnabled = !batchDeleteEnabled;
  syncBatchDeleteUI();
  onBatchFieldChange();
};

function syncBatchDeleteUI() {
  const btn = document.getElementById('btn-batch-delete-toggle');
  const pill = document.getElementById('batch-delete-pill');
  if (btn) btn.classList.toggle('active', batchDeleteEnabled);
  if (pill) pill.textContent = batchDeleteEnabled ? 'On' : 'Off';

  ['batchStatus', 'batchRating', 'batchRewatch', 'batchGraph'].forEach(selId => {
    const el = document.querySelector(`.c-select[data-cselect="${selId}"]`);
    if (el) el.classList.toggle('disabled', batchDeleteEnabled);
  });
  ['batch-rating-value', 'batch-rewatch-value'].forEach(inpId => {
    const inp = document.getElementById(inpId);
    if (inp) inp.disabled = batchDeleteEnabled;
  });
}

window.onBatchFieldChange = function () {
  const st = document.getElementById('batch-status-action').value;
  const rAct = document.getElementById('batch-rating-action').value;
  const rVal = document.getElementById('batch-rating-value').value.trim();
  const rwAct = document.getElementById('batch-rewatch-action').value;
  const rwVal = document.getElementById('batch-rewatch-value').value.trim();
  const gAct = document.getElementById('batch-graph-action').value;

  let valid = false;
  if (batchDeleteEnabled) {
    valid = true;
  } else {
    if (st !== 'keep') valid = true;
    if (rAct === 'reset' || rAct === 'auto_graph') valid = true;
    if (rAct === 'set' && rVal !== '' && !isNaN(Number(rVal))) valid = true;
    if (rwAct === 'inc' || rwAct === 'reset') valid = true;
    if (rwAct === 'set' && rwVal !== '' && !isNaN(Number(rwVal))) valid = true;
    if (gAct !== 'keep') valid = true;
  }

  document.getElementById('btn-batch-review').disabled = !valid;
};

window.goToBatchConfirm = function () {
  const targetItems = items.filter(it => selectedBatchIds.has(String(it.id)));
  if (!targetItems.length) return;

  const st = document.getElementById('batch-status-action').value;
  const rAct = document.getElementById('batch-rating-action').value;
  const rVal = document.getElementById('batch-rating-value').value.trim();
  const rwAct = document.getElementById('batch-rewatch-action').value;
  const rwVal = document.getElementById('batch-rewatch-value').value.trim();
  const gAct = document.getElementById('batch-graph-action').value;

  const summaryLines = [];
  if (batchDeleteEnabled) {
    summaryLines.push(`Delete ${targetItems.length} entries permanently.`);
  } else {
    if (st !== 'keep') summaryLines.push(`Status → ${STATUS_LABELS[st] || st}`);
    if (rAct === 'set') summaryLines.push(`Rating → ${formatRatingDisplay(Number(rVal))}`);
    if (rAct === 'auto_graph') summaryLines.push(`Rating → Auto from Graph`);
    if (rAct === 'reset') summaryLines.push(`Rating → Cleared`);
    if (rwAct === 'inc') summaryLines.push(`Rewatch → +1`);
    if (rwAct === 'set') summaryLines.push(`Rewatch → ${Math.max(0, Math.floor(Number(rwVal)))}x`);
    if (rwAct === 'reset') summaryLines.push(`Rewatch → 0`);
    if (gAct === 'clear_scores') summaryLines.push(`Graph → Clear scores`);
    if (gAct === 'reset_all') summaryLines.push(`Graph → Delete all`);
  }

  pendingBatchPlan = {
    ids: targetItems.map(it => it.id),
    deleteAll: batchDeleteEnabled,
    status: st,
    ratingAction: rAct,
    ratingValue: rVal !== '' ? Number(rVal) : null,
    rewatchAction: rwAct,
    rewatchValue: rwVal !== '' ? Math.max(0, Math.floor(Number(rwVal))) : 0,
    graphAction: gAct
  };

  document.getElementById('batch-confirm-subtitle').textContent = `Apply to ${targetItems.length} entries:`;
  document.getElementById('batch-confirm-summary-list').innerHTML = summaryLines.map(line => `<li>${esc(line)}</li>`).join('');
  document.getElementById('batch-confirm-titles').textContent = targetItems.map(it => it.title).join(', ');

  const execBtn = document.getElementById('btn-batch-execute');
  execBtn.className = batchDeleteEnabled ? 'btn btn-danger btn-xs' : 'btn btn-primary btn-xs';
  execBtn.textContent = batchDeleteEnabled ? `Delete (${targetItems.length})` : `Apply (${targetItems.length})`;

  document.getElementById('batch-step-form').style.display = 'none';
  document.getElementById('batch-step-confirm').style.display = 'flex';
};

window.backToBatchForm = function () {
  document.getElementById('batch-step-confirm').style.display = 'none';
  document.getElementById('batch-step-form').style.display = 'flex';
};

window.executeBatchEdit = async function () {
  if (!isAdmin || !pendingBatchPlan) return;
  const btn = document.getElementById('btn-batch-execute');
  btn.disabled = true;
  btn.textContent = '...';

  try {
    const plan = pendingBatchPlan;
    const targetItems = items.filter(it => plan.ids.includes(it.id));

    if (plan.deleteAll) {
      const covers = targetItems.map(it => it.cover_url).filter(Boolean);
      const { error } = await db.from('media_logs').delete().in('id', plan.ids);
      if (error) throw error;
      if (covers.length) await deleteStorageFilesByUrls(covers);
      showToast(`Deleted ${targetItems.length}`, 'trash-2');
    } else {
      const now = new Date().toISOString();
      const updates = targetItems.map(item => {
        const tracks = getTracks(item).map(t => {
          const updatedTrack = { ...t };
          if (plan.status !== 'keep') {
            updatedTrack.status = plan.status;
            if (plan.status === 'completed' && updatedTrack.total_units > 0) {
              updatedTrack.progress = updatedTrack.total_units;
            }
          }
          return updatedTrack;
        });

        let ratingGroups = (item.metadata_json && Array.isArray(item.metadata_json.rating_groups))
          ? JSON.parse(JSON.stringify(item.metadata_json.rating_groups))
          : [];

        if (plan.graphAction === 'reset_all') {
          ratingGroups = [];
        } else if (plan.graphAction === 'clear_scores') {
          ratingGroups = ratingGroups.map(g => ({
            ...g,
            scores: Array.from({ length: Math.max(1, Number(g.total) || 1) }, () => null)
          }));
        }

        let newRating = item.rating;
        if (plan.ratingAction === 'reset') {
          newRating = null;
        } else if (plan.ratingAction === 'set' && plan.ratingValue !== null) {
          newRating = plan.ratingValue;
        } else if (plan.ratingAction === 'auto_graph') {
          const allScores = ratingGroups.flatMap(g => Array.isArray(g.scores) ? g.scores : [])
            .filter(v => v !== null && v !== '' && !isNaN(Number(v)))
            .map(Number);
          newRating = allScores.length
            ? Number((allScores.reduce((a, b) => a + b, 0) / allScores.length).toFixed(1))
            : null;
        }

        let rw = getRewatchCount(item);
        if (plan.rewatchAction === 'inc') rw += 1;
        else if (plan.rewatchAction === 'set') rw = plan.rewatchValue;
        else if (plan.rewatchAction === 'reset') rw = 0;

        const primary = tracks[0];
        const finalStatus = plan.status !== 'keep' ? plan.status : syncMainStatus(tracks);

        return db.from('media_logs').update({
          status: finalStatus,
          progress: primary.progress,
          rating: newRating,
          metadata_json: {
            ...(item.metadata_json || {}),
            rewatch: rw,
            tracks,
            rating_groups: ratingGroups
          },
          updated_at: now
        }).eq('id', item.id);
      });

      const results = await Promise.all(updates);
      const firstErr = results.find(r => r.error)?.error;
      if (firstErr) throw firstErr;

      showToast(`Updated ${targetItems.length}`, 'check');
    }

    closeBatchPopover();
    toggleBatchMode(false);
    await loadItems(true);
  } catch (err) {
    showToast(err.message, 'alert-circle');
  } finally {
    btn.disabled = false;
  }
};

// ==============================================================================
// 7. STORAGE & IMAGE HELPERS
// ==============================================================================
function extractStoragePath(url) {
  if (!url || typeof url !== 'string') return null;
  const marker = `/storage/v1/object/public/${STORAGE_BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(url.slice(idx + marker.length).split('?')[0]);
}

async function deleteStorageFilesByUrls(urls = []) {
  if (!isAdmin || !Array.isArray(urls) || !urls.length) return;
  const paths = [...new Set(urls.map(extractStoragePath).filter(Boolean))];
  if (!paths.length) return;
  try {
    await db.storage.from(STORAGE_BUCKET).remove(paths);
  } catch {}
}

window.openUrlModal = function (targetInputId, previewId, title = 'Image URL', mode = 'input') {
  if (!isAdmin) return showToast('Admin required', 'lock');
  urlModalContext = { targetInputId, previewId, mode };
  document.getElementById('url-modal-title').textContent = title;

  const input = document.getElementById('custom-url-input');
  const currentVal = (mode === 'input' && targetInputId) ? (document.getElementById(targetInputId)?.value || '') : '';
  input.value = currentVal;

  updateUrlLivePreview(currentVal);
  document.getElementById('url-modal').classList.add('active');
  syncScrollLock();
  refreshIcons();
  setTimeout(() => input.focus(), 40);
};

function updateUrlLivePreview(url) {
  const box = document.getElementById('url-live-preview-box');
  const img = document.getElementById('url-live-preview-img');
  const clean = (url || '').trim();
  if (clean && /^https?:\/\//i.test(clean)) {
    img.src = clean;
    box.style.display = 'block';
  } else {
    box.style.display = 'none';
    img.src = '';
  }
}

document.addEventListener('input', (e) => {
  if (e.target && e.target.id === 'custom-url-input') updateUrlLivePreview(e.target.value);
});

window.closeUrlModal = function () {
  document.getElementById('url-modal').classList.remove('active');
  syncScrollLock();
};

window.submitUrlModal = function (e) {
  e.preventDefault();
  if (!isAdmin) return closeUrlModal();
  const url = document.getElementById('custom-url-input').value.trim();
  if (!url) return;

  if (urlModalContext.mode === 'note_image') {
    insertImageIntoNoteEditor(url);
    showToast('Image inserted', 'image');
  } else if (urlModalContext.targetInputId) {
    document.getElementById(urlModalContext.targetInputId).value = url;
    if (urlModalContext.previewId) syncPreviewElement(urlModalContext.previewId, url);
    showToast('URL applied', 'link');
  }
  closeUrlModal();
};

async function processSingleFileUpload(file, folder = 'general') {
  if (!isAdmin) throw new Error('Unauthorized');
  const ext = (file.name.split('.').pop() || 'jpg').replace(/[^a-z0-9]/gi, '').toLowerCase() || 'jpg';
  const path = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const { error } = await db.storage.from(STORAGE_BUCKET).upload(path, file, {
    contentType: file.type || 'image/jpeg',
    upsert: true
  });
  if (error) throw error;
  const { data } = db.storage.from(STORAGE_BUCKET).getPublicUrl(path);
  if (!data?.publicUrl) throw new Error('Upload failed');
  return data.publicUrl;
}

function syncPreviewElement(previewId, url) {
  const img = document.getElementById(previewId);
  if (!img) return;

  if (previewId === 'preview-set-banner') {
    const emptyLbl = document.getElementById('banner-empty-label');
    if (url) {
      img.src = url;
      img.style.display = 'block';
      if (emptyLbl) emptyLbl.style.display = 'none';
    } else {
      img.src = '';
      img.style.display = 'none';
      if (emptyLbl) emptyLbl.style.display = 'inline';
    }
    return;
  }

  if (previewId === 'f-cover-preview') {
    img.src = url || 'https://placehold.co/180x250/121215/52525b?text=Cover';
    return;
  }

  img.src = url || 'https://placehold.co/120x120/121215/52525b?text=+';
}

window.uploadImageFile = async function (inputEl, targetInputId, folder = 'general', previewId = null) {
  if (!isAdmin) {
    inputEl.value = '';
    return showToast('Admin required', 'lock');
  }
  const file = inputEl.files?.[0];
  if (!file) return;
  const span = inputEl.closest('.upload-btn')?.querySelector('span');
  const orig = span ? span.textContent : 'Upload';
  if (span) span.textContent = '...';

  try {
    const prevUrl = document.getElementById(targetInputId)?.value || '';
    const url = await processSingleFileUpload(file, folder);
    document.getElementById(targetInputId).value = url;
    if (previewId) syncPreviewElement(previewId, url);

    if (prevUrl && prevUrl !== url && prevUrl !== profile.avatar && prevUrl !== profile.banner) {
      const isSavedCover = items.some(it => it.cover_url === prevUrl);
      if (!isSavedCover) await deleteStorageFilesByUrls([prevUrl]);
    }

    showToast('Uploaded', 'image');
  } catch (err) {
    showToast(err.message, 'alert-circle');
  } finally {
    if (span) span.textContent = orig;
    inputEl.value = '';
  }
};

window.clearCoverPreview = function () {
  if (!isAdmin) return;
  document.getElementById('f-cover').value = '';
  syncPreviewElement('f-cover-preview', '');
};

window.clearAvatarPreview = function () {
  if (!isAdmin) return;
  document.getElementById('set-avatar').value = '';
  syncPreviewElement('preview-set-avatar', '');
};

window.clearBannerPreview = function () {
  if (!isAdmin) return;
  document.getElementById('set-banner').value = '';
  syncPreviewElement('preview-set-banner', '');
};

// ==============================================================================
// 8. DATA HELPERS, COMBINED PROGRESS FIX & AUTH GUARD
// ==============================================================================
function getSubtype(item) {
  const raw = (item.media_subtype || item.category || 'anime').toLowerCase();
  return LABELS[raw] ? raw : 'anime';
}

function getRewatchCount(item) {
  const meta = item.metadata_json || {};
  const rw = Number(meta.rewatch);
  return !isNaN(rw) && rw > 0 ? Math.floor(rw) : 0;
}

function getTracks(item) {
  const meta = item.metadata_json || {};
  const sub = getSubtype(item);
  if (Array.isArray(meta.tracks) && meta.tracks.length > 0) {
    return meta.tracks.map(t => {
      const tSub = t.subtype || sub;
      const defaultDur = userPrefs.formatDurations[tSub] ?? DEFAULT_FORMAT_DURATIONS[tSub] ?? 24;
      return {
        subtype: tSub,
        status: t.status || item.status || 'ongoing',
        progress: Number(t.progress) || 0,
        total_units: Number(t.total_units) || 0,
        unit_label: t.unit_label || DEFAULT_UNITS[tSub] || 'Episode',
        started_at: t.started_at || '',
        finished_at: t.finished_at || '',
        mins_per_unit: t.mins_per_unit !== undefined && t.mins_per_unit !== '' ? Number(t.mins_per_unit) : defaultDur
      };
    });
  }
  const defaultDur = userPrefs.formatDurations[sub] ?? DEFAULT_FORMAT_DURATIONS[sub] ?? 24;
  return [{
    subtype: sub,
    status: item.status || 'ongoing',
    progress: Number(item.progress) || 0,
    total_units: Number(item.total_units) || 0,
    unit_label: item.unit_label || DEFAULT_UNITS[sub] || 'Episode',
    started_at: '',
    finished_at: '',
    mins_per_unit: defaultDur
  }];
}

function getRatingGroups(item) {
  const meta = item.metadata_json || {};
  if (!Array.isArray(meta.rating_groups)) return [];
  return meta.rating_groups.map((g, gIdx) => {
    const label = g.label || `Season ${gIdx + 1}`;
    const unitType = g.unit_type || 'Episode';
    const prefix = getUnitPrefix(unitType);
    const total = Math.max(1, Number(g.total) || 1);
    const rawScores = Array.isArray(g.scores) ? g.scores : [];
    const scores = Array.from({ length: total }, (_, uIdx) => {
      const val = rawScores[uIdx];
      return val !== null && val !== undefined && val !== '' && !isNaN(Number(val)) ? Number(val) : null;
    });
    const units = scores.map((score, uIdx) => ({
      code: `S${gIdx + 1}·${prefix}${uIdx + 1}`,
      short_code: `${prefix}${uIdx + 1}`,
      unit_name: `${unitType} ${uIdx + 1}`,
      group_index: gIdx + 1,
      unit_index: uIdx + 1,
      score
    }));
    return { group_index: gIdx + 1, label, unit_type: unitType, prefix, total, scores, units };
  });
}

function getCombinedProgressMetrics(tracks) {
  let done = 0;
  let total = 0;
  let hasUnknownTotal = false;

  if (tracks.length === 1 && tracks[0].unit_label === 'Percent') {
    const p = Math.min(100, Math.max(0, Number(tracks[0].progress) || 0));
    return { done: p, total: 100, compact: `${p}%`, pct: p, isUnknownTotal: false };
  }

  tracks.forEach(t => {
    if (t.unit_label === 'Percent') return;
    const p = Number(t.progress) || 0;
    const tot = Number(t.total_units) || 0;
    done += p;
    if (tot <= 0) {
      hasUnknownTotal = true;
    } else {
      total += tot;
    }
  });

  const compact = hasUnknownTotal ? `${done}/?` : `${done}/${total}`;
  let pct = 0;
  if (!hasUnknownTotal && total > 0) {
    pct = Math.min(100, Math.max(0, Math.round((done / total) * 100)));
  } else if (hasUnknownTotal && done > 0) {
    pct = Math.min(85, Math.max(15, Math.round((done / (done + 12)) * 100)));
  }

  return { done, total, compact, pct, isUnknownTotal: hasUnknownTotal };
}

function getCombinedCompactUnits(tracks) {
  return getCombinedProgressMetrics(tracks).compact;
}

function getSortableUnitsValue(tracks) {
  return tracks.reduce((sum, t) => {
    if (t.unit_label === 'Percent') return sum;
    const prog = Number(t.progress) || 0;
    const tot = Number(t.total_units) || 0;
    return sum + (tot > 0 ? tot : prog);
  }, 0);
}

function getNumericTotalUnits(tracks) {
  return tracks.reduce((sum, t) => sum + (Number(t.total_units) || 0), 0);
}

function syncMainStatus(tracks) {
  const sts = tracks.map(t => t.status);
  if (sts.includes('ongoing')) return 'ongoing';
  if (sts.every(s => s === 'completed')) return 'completed';
  if (sts.includes('on_hold')) return 'on_hold';
  if (sts.every(s => s === 'dropped')) return 'dropped';
  return 'planned';
}

document.addEventListener('DOMContentLoaded', async () => {
  syncSortButtonUI();
  loadGroqSettingsUI();
  initAiChatWelcome();
  refreshIcons();
  await checkAuth();
  renderProfile();
  await Promise.all([loadProfileDb(), loadItems(false), loadNotes(false)]);
});

async function checkAuth() {
  const { data } = await db.auth.getSession();
  const user = data?.session?.user || null;
  isAdmin = Boolean(user);

  if (isAdmin) {
    profile = safeJsonGet('ml_profile', { ...DEFAULT_PROFILE });
    const cachedPrefs = safeJsonGet('ml_prefs', null);
    if (cachedPrefs) {
      if (Array.isArray(cachedPrefs.graphColors)) userPrefs.graphColors = cachedPrefs.graphColors;
      if (cachedPrefs.formatDurations) userPrefs.formatDurations = { ...DEFAULT_FORMAT_DURATIONS, ...cachedPrefs.formatDurations };
    }
  } else {
    clearLocalCaches();
    profile = { ...DEFAULT_PROFILE };
    if (batchMode) toggleBatchMode(false);
    closeModal();
    closeNoteModal();
    closeUrlModal();
    switchSettingsTab('account');
  }

  document.getElementById('btn-add-entry').style.display = isAdmin ? 'inline-flex' : 'none';
  document.getElementById('btn-new-note').style.display = isAdmin ? 'inline-flex' : 'none';
  document.getElementById('btn-batch-toggle').style.display = isAdmin ? 'inline-flex' : 'none';

  document.getElementById('tab-btn-profile').style.display = isAdmin ? 'inline-flex' : 'none';
  document.getElementById('tab-btn-prefs').style.display = isAdmin ? 'inline-flex' : 'none';
  document.getElementById('tab-btn-data').style.display = isAdmin ? 'inline-flex' : 'none';

  document.getElementById('login-form').style.display = isAdmin ? 'none' : 'grid';
  document.getElementById('logged-panel').style.display = isAdmin ? 'flex' : 'none';
  document.getElementById('auth-status-text').textContent = isAdmin ? 'Admin' : 'Guest';
  if (user) {
    document.getElementById('admin-email-display').textContent = user.email;
  } else {
    document.getElementById('admin-email-display').textContent = '';
    document.getElementById('socials-editor').innerHTML = '';
  }
}

window.handleLogin = async function (e) {
  e.preventDefault();
  const { error } = await db.auth.signInWithPassword({
    email: document.getElementById('admin-email').value.trim(),
    password: document.getElementById('admin-password').value
  });
  if (error) return showToast(error.message, 'alert-circle');
  document.getElementById('admin-password').value = '';
  await checkAuth();
  await Promise.all([loadProfileDb(), loadItems(false), loadNotes(false)]);
  switchPage('home');
  showToast('Signed in', 'shield-check');
};

window.handleLogout = async function () {
  await db.auth.signOut();
  clearLocalCaches();
  await checkAuth();
  await Promise.all([loadProfileDb(), loadItems(false), loadNotes(false)]);
  showToast('Signed out', 'log-out');
};

// ==============================================================================
// 9. GROQ AI SETTINGS & SMART INTENT-AWARE ASSISTANT
// ==============================================================================
const GROQ_MODEL_LIMITS = {
  'openai/gpt-oss-120b': { safeInputTokens: 5400 },
  'qwen/qwen3.8-27b': { safeInputTokens: 5400 },
  'openai/gpt-oss-20b': { safeInputTokens: 5400 },
  'allam-2-7b': { safeInputTokens: 3800 }
};

function estimateTokens(text) {
  return Math.ceil((text || '').length / 3.5);
}

function getGroqConfig() {
  const savedModel = localStorage.getItem('ml_groq_model') || 'auto';
  const validModels = ['auto', ...GROQ_CHAT_MODELS];
  return {
    apiKey: localStorage.getItem('ml_groq_key') || '',
    model: validModels.includes(savedModel) ? savedModel : 'auto'
  };
}

function getModelDisplayName(modelVal) {
  return modelVal === 'auto' ? 'Auto (Best Available)' : modelVal;
}

function loadGroqSettingsUI() {
  const cfg = getGroqConfig();
  const keyInp = document.getElementById('set-groq-key');
  const statusPill = document.getElementById('groq-key-status');
  const subTitle = document.getElementById('ai-model-subtitle');

  if (keyInp) keyInp.value = cfg.apiKey;
  pickCSelect('groqModel', cfg.model, null, getModelDisplayName(cfg.model));

  if (statusPill) statusPill.textContent = cfg.apiKey ? 'Connected' : 'Not Set';
  if (subTitle) {
    const modelShort = cfg.model === 'auto' ? 'Auto · Smart Context' : cfg.model;
    subTitle.textContent = `${modelShort} · ${cfg.apiKey ? 'Ready' : 'Key Required'}`;
  }
}

window.saveGroqSettings = function () {
  const key = document.getElementById('set-groq-key')?.value.trim() || '';
  const model = document.getElementById('set-groq-model')?.value || 'auto';
  if (!key) return showToast('Enter API Key first', 'alert-circle');
  localStorage.setItem('ml_groq_key', key);
  localStorage.setItem('ml_groq_model', model);
  loadGroqSettingsUI();
  showToast('Key saved', 'sparkles');
};

window.clearGroqSettings = function () {
  localStorage.removeItem('ml_groq_key');
  localStorage.removeItem('ml_groq_model');
  loadGroqSettingsUI();
  showToast('Key removed', 'trash-2');
};

function initAiChatWelcome() {
  aiChatHistory = [];
  aiPendingActions = {};
  const feed = document.getElementById('ai-chat-feed');
  if (!feed) return;
  feed.innerHTML = `
    <div class="ai-msg assistant">
      <span class="ai-sender-tag">Assistant</span>
      <div class="ai-bubble">Halo! Gw AI Assistant buat archive lu. Bisa ngobrol santai soal fiksi, minta rekomendasi, analisis stats, atau langsung suruh update data kayak:
• "Set rating Frieren jadi 9.5 dan tandai Completed"
• "Reset graph untuk Naruto"
• "Buatin note baru tentang maraton hari ini"</div>
    </div>
  `;
}

window.clearAiChat = function () {
  initAiChatWelcome();
  const inp = document.getElementById('ai-prompt-input');
  if (inp) {
    inp.value = '';
    inp.style.height = 'auto';
  }
  refreshIcons();
  showToast('Chat reset', 'rotate-ccw');
};

window.useQuickPrompt = function (text) {
  const inp = document.getElementById('ai-prompt-input');
  if (!inp) return;
  inp.value = text;
  autoResizeAiInput(inp);
  inp.focus();
};

window.autoResizeAiInput = function (el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 110) + 'px';
};

window.handleAiKeydown = function (e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    handleAiSubmit(e);
  }
};

function buildSmartArchiveContextForAi(userQuery = '', maxEntries = 85) {
  const qLower = (userQuery || '').toLowerCase();
  const stats = computeMediaStats('all');

  const needsFullArchive = /(archive|list|data|entry|entries|stats|statistik|rating|skor|score|streak|top|rekomendasi|recommend|mirip|set|ubah|update|hapus|delete|reset|tambah|add|buat|note|catatan|completed|ongoing|planned|watch|nonton|baca)/i.test(qLower)
    || items.some(it => it.title && qLower.includes(it.title.toLowerCase().slice(0, 6)));

  const topCats = stats.categoriesSorted.slice(0, 5).map(c => `${c.label}:${c.titleCount}`).join(', ');
  const summaryHeader = `ADMIN:${isAdmin} | TOTAL:${stats.totalTitles} | DONE:${stats.statusCounts.completed} | IN_PROGRESS:${stats.statusCounts.ongoing} | PLANNED:${stats.statusCounts.planned} | AVG:${stats.avgRating.toFixed(2)} | HOURS:${Math.round(stats.totalMinutesSpent / 60)}h | STREAK_9+:${stats.maxStreak9} | FORMATS:[${topCats}]`;

  if (!needsFullArchive) {
    return `${summaryHeader}\n(User is chatting casually. Do NOT force mention their archive entries unless they ask.)`;
  }

  const queryTokens = qLower
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length >= 2);

  const scoredItems = items.map(it => {
    const titleLower = (it.title || '').toLowerCase();
    const subLower = getSubtype(it).toLowerCase();
    const tracks = getTracks(it);
    const st = syncMainStatus(tracks);

    let score = 0;
    for (const tok of queryTokens) {
      if (titleLower.includes(tok)) score += 12;
      if (subLower.includes(tok)) score += 4;
      if (st.includes(tok)) score += 3;
    }
    if (st === 'ongoing') score += 2;
    if (Number(it.rating) >= 9) score += 1;

    return { item: it, tracks, status: st, score };
  });

  scoredItems.sort((a, b) => b.score - a.score || (Number(b.item.rating) || 0) - (Number(a.item.rating) || 0));

  const selectedMedia = scoredItems.slice(0, maxEntries).map(({ item, tracks, status }) => {
    const groups = getRatingGroups(item);
    const prog = getCombinedCompactUnits(tracks);
    const r = (item.rating !== null && item.rating !== '') ? formatRatingDisplay(item.rating) : '-';
    const rw = getRewatchCount(item);
    return `${item.id}|${item.title}|${getSubtype(item)}|${status}|${prog}|R:${r}|RW:${rw}|G:${groups.length}`;
  });

  const selectedNotes = notes.slice(0, 8).map(note => {
    const plain = stripHtmlTags(note.content || '').replace(/\s+/g, ' ').slice(0, 100);
    return `${note.id}|${plain}`;
  });

  return [
    summaryHeader,
    `ALL_ENTRIES (${selectedMedia.length}/${items.length}):`,
    selectedMedia.length ? selectedMedia.join('\n') : '(empty)',
    `NOTES (${selectedNotes.length}/${notes.length}):`,
    selectedNotes.length ? selectedNotes.join('\n') : '(empty)'
  ].join('\n');
}

function appendAiMessageBubble(role, text, actionBundle = null, usedModel = '') {
  const feed = document.getElementById('ai-chat-feed');
  if (!feed) return;

  const msgEl = document.createElement('div');
  msgEl.className = `ai-msg ${role}`;

  const senderLabel = role === 'user'
    ? 'You'
    : (usedModel ? `Assistant · ${usedModel}` : 'Assistant');

  let actionHtml = '';
  if (actionBundle && Array.isArray(actionBundle.actions) && actionBundle.actions.length > 0) {
    const bundleId = `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    aiPendingActions[bundleId] = actionBundle;

    const listItems = actionBundle.actions.map(act => `
      <div class="ai-action-item">
        <strong>${esc(act.label || act.type)}</strong>
        ${act.detail ? `<span>${esc(act.detail)}</span>` : ''}
      </div>
    `).join('');

    actionHtml = `
      <div class="ai-action-card" id="card-${bundleId}">
        <div class="ai-action-head">
          <span>Action Plan (${actionBundle.actions.length})</span>
          <span class="status-pill" id="status-${bundleId}">Pending</span>
        </div>
        <div class="ai-action-list">${listItems}</div>
        <div class="ai-action-footer" id="footer-${bundleId}">
          <button type="button" class="btn btn-ghost btn-xs" onclick="cancelAiAction('${bundleId}')">Cancel</button>
          <button type="button" class="btn btn-primary btn-xs" onclick="confirmAndRunAiAction('${bundleId}')">Confirm</button>
        </div>
      </div>
    `;
  }

  msgEl.innerHTML = `
    <span class="ai-sender-tag">${esc(senderLabel)}</span>
    <div class="ai-bubble">${esc(text)}</div>
    ${actionHtml}
  `;

  feed.appendChild(msgEl);
  feed.scrollTop = feed.scrollHeight;
  refreshIcons();
}

window.cancelAiAction = function (bundleId) {
  const statusEl = document.getElementById(`status-${bundleId}`);
  const footerEl = document.getElementById(`footer-${bundleId}`);
  if (statusEl) statusEl.textContent = 'Cancelled';
  if (footerEl) footerEl.style.display = 'none';
  delete aiPendingActions[bundleId];
};

window.confirmAndRunAiAction = async function (bundleId) {
  if (!isAdmin) return showToast('Sign in as Admin first', 'lock');
  const bundle = aiPendingActions[bundleId];
  if (!bundle || !Array.isArray(bundle.actions)) return;

  const statusEl = document.getElementById(`status-${bundleId}`);
  const footerEl = document.getElementById(`footer-${bundleId}`);
  if (statusEl) statusEl.textContent = 'Running...';
  if (footerEl) footerEl.querySelectorAll('button').forEach(b => b.disabled = true);

  try {
    let mediaChanged = false;
    let notesChanged = false;
    const now = new Date().toISOString();

    for (const act of bundle.actions) {
      if (act.type === 'update_media') {
        const target = items.find(it => String(it.id) === String(act.id))
          || items.find(it => (it.title || '').toLowerCase() === String(act.title || '').toLowerCase());
        if (!target) continue;

        const tracks = getTracks(target);
        let ratingGroups = (target.metadata_json && Array.isArray(target.metadata_json.rating_groups))
          ? JSON.parse(JSON.stringify(target.metadata_json.rating_groups))
          : [];
        let rw = getRewatchCount(target);
        let rating = target.rating;

        if (act.status && STATUS_LABELS[act.status]) {
          tracks.forEach(t => {
            t.status = act.status;
            if (act.status === 'completed' && t.total_units > 0) t.progress = t.total_units;
          });
        }
        if (act.progress !== undefined && act.progress !== null && !isNaN(Number(act.progress))) {
          tracks[0].progress = Math.max(0, Number(act.progress));
          if (tracks[0].total_units > 0 && tracks[0].progress >= tracks[0].total_units) {
            tracks[0].status = 'completed';
          }
        }
        if (act.total_units !== undefined && act.total_units !== null && !isNaN(Number(act.total_units))) {
          tracks[0].total_units = Math.max(0, Number(act.total_units));
        }
        if (act.rating !== undefined) {
          rating = (act.rating === null || act.rating === '') ? null : Number(act.rating);
        }
        if (act.rewatch !== undefined && !isNaN(Number(act.rewatch))) {
          rw = Math.max(0, Math.floor(Number(act.rewatch)));
        }
        if (act.graph_action === 'reset_all') {
          ratingGroups = [];
        } else if (act.graph_action === 'clear_scores') {
          ratingGroups = ratingGroups.map(g => ({
            ...g,
            scores: Array.from({ length: Math.max(1, Number(g.total) || 1) }, () => null)
          }));
        } else if (act.graph_action === 'add_group' && act.group) {
          const gTotal = Math.max(1, Number(act.group.total) || 12);
          const gScores = Array.isArray(act.group.scores)
            ? Array.from({ length: gTotal }, (_, i) => act.group.scores[i] ?? null)
            : Array.from({ length: gTotal }, () => null);
          ratingGroups.push({
            label: act.group.label || `Season ${ratingGroups.length + 1}`,
            unit_type: act.group.unit_type || 'Episode',
            total: gTotal,
            scores: gScores
          });
        }

        const primary = tracks[0];
        const { error } = await db.from('media_logs').update({
          title: act.new_title ? String(act.new_title).trim() : target.title,
          status: act.status && STATUS_LABELS[act.status] ? act.status : syncMainStatus(tracks),
          progress: primary.progress,
          total_units: primary.total_units,
          rating,
          metadata_json: {
            ...(target.metadata_json || {}),
            rewatch: rw,
            tracks,
            rating_groups: ratingGroups
          },
          updated_at: now
        }).eq('id', target.id);
        if (error) throw error;
        mediaChanged = true;

      } else if (act.type === 'create_media') {
        const sub = LABELS[act.subtype] ? act.subtype : 'anime';
        const st = STATUS_LABELS[act.status] ? act.status : 'planned';
        const tot = Number(act.total_units) || 0;
        const prog = st === 'completed' && tot > 0 ? tot : (Number(act.progress) || 0);
        const unitLabel = DEFAULT_UNITS[sub] || 'Episode';
        const defaultDur = userPrefs.formatDurations[sub] ?? DEFAULT_FORMAT_DURATIONS[sub] ?? 24;

        const track = {
          subtype: sub,
          status: st,
          progress: prog,
          total_units: tot,
          unit_label: unitLabel,
          started_at: '',
          finished_at: '',
          mins_per_unit: defaultDur
        };

        const { error } = await db.from('media_logs').insert([{
          title: String(act.title || 'Untitled').trim(),
          category: BASE_CAT_MAP[sub] || 'anime',
          media_subtype: sub,
          status: st,
          progress: prog,
          total_units: tot,
          unit_label: unitLabel,
          rating: (act.rating !== undefined && act.rating !== null && act.rating !== '') ? Number(act.rating) : null,
          cover_url: act.cover_url || '',
          metadata_json: { rewatch: 0, tracks: [track], rating_groups: [] },
          updated_at: now
        }]);
        if (error) throw error;
        mediaChanged = true;

      } else if (act.type === 'delete_media') {
        const target = items.find(it => String(it.id) === String(act.id))
          || items.find(it => (it.title || '').toLowerCase() === String(act.title || '').toLowerCase());
        if (!target) continue;
        const { error } = await db.from('media_logs').delete().eq('id', target.id);
        if (error) throw error;
        if (target.cover_url) await deleteStorageFilesByUrls([target.cover_url]);
        mediaChanged = true;

      } else if (act.type === 'create_note') {
        if (!act.content) continue;
        const { error } = await db.from('notes').insert([{
          content: esc(String(act.content).trim()),
          created_at: now,
          updated_at: now
        }]);
        if (error) throw error;
        notesChanged = true;

      } else if (act.type === 'update_note') {
        const targetNote = notes.find(n => String(n.id) === String(act.id));
        if (!targetNote || !act.content) continue;
        const { error } = await db.from('notes').update({
          content: esc(String(act.content).trim()),
          updated_at: now
        }).eq('id', targetNote.id);
        if (error) throw error;
        notesChanged = true;

      } else if (act.type === 'delete_note') {
        const targetNote = notes.find(n => String(n.id) === String(act.id));
        if (!targetNote) continue;
        const { error } = await db.from('notes').delete().eq('id', targetNote.id);
        if (error) throw error;
        notesChanged = true;
      }
    }

    if (mediaChanged) await loadItems(true);
    if (notesChanged) await loadNotes(true);

    if (statusEl) statusEl.textContent = 'Done';
    if (footerEl) footerEl.style.display = 'none';
    delete aiPendingActions[bundleId];
    showToast('Action applied', 'check');
  } catch (err) {
    if (statusEl) statusEl.textContent = 'Failed';
    if (footerEl) footerEl.querySelectorAll('button').forEach(b => b.disabled = false);
    showToast(err.message, 'alert-circle');
  }
};

function parseAiResponseText(rawContent) {
  const actionRegex = /```action_json\s*([\s\S]*?)```/i;
  const match = rawContent.match(actionRegex);
  let cleanText = rawContent.replace(actionRegex, '').trim();
  let actionBundle = null;

  if (match && match[1]) {
    try {
      const parsed = JSON.parse(match[1].trim());
      if (parsed && Array.isArray(parsed.actions) && parsed.actions.length > 0) {
        actionBundle = parsed;
      }
    } catch {}
  }
  return { cleanText, actionBundle };
}

function buildCompactSystemPrompt(userQuery, maxEntries = 85) {
  return `You are an AI assistant inside the personal media archive app "MediaList".
LANGUAGE: Always reply in natural, casual Indonesian mixed with common English terms (e.g., "lu", "gw", "rating", "completed", "season", "episode").
BEHAVIOR:
- Answer directly, concisely, and naturally without robotic filler.
- Do NOT obsessively list or bring up the user's archive entries if the user is just chatting casually or asking general questions. Only reference their archive data when relevant to their question or request.
- When the user asks to MODIFY, CREATE, RESET, or DELETE entries or notes, briefly explain the plan and append this exact JSON block at the end:
\`\`\`action_json
{"actions":[{"type":"update_media","id":"ID","title":"Title","label":"Short title","detail":"What changes","status":"completed","rating":9.5,"progress":12,"total_units":12,"rewatch":0,"graph_action":"keep"}]}
\`\`\`
Supported types:
- "update_media": id, title, new_title, status ("ongoing"|"completed"|"planned"|"on_hold"|"dropped"), rating (number|null), progress, total_units, rewatch, graph_action ("keep"|"clear_scores"|"reset_all"|"add_group"), group ({label,unit_type,total,scores}).
- "create_media": title, subtype ("anime"|"manga"|"manhwa"|"movie"|"tv"|"drama"|"novel"|"light_novel"|"book"|"game"|"vn"), status, progress, total_units, rating, label, detail.
- "delete_media": id, title, label, detail.
- "create_note" | "update_note" | "delete_note": id, content, label, detail.

CONTEXT:
${buildSmartArchiveContextForAi(userQuery, maxEntries)}`;
}

async function callGroqSmartRouter(apiKey, selectedModel, userQuery, historyMessages) {
  const candidates = selectedModel === 'auto'
    ? [...GROQ_CHAT_MODELS]
    : [selectedModel, ...GROQ_CHAT_MODELS.filter(m => m !== selectedModel)];

  let lastError = null;

  for (const modelId of candidates) {
    const limitCfg = GROQ_MODEL_LIMITS[modelId] || { safeInputTokens: 4800 };
    let entryBudget = modelId === 'allam-2-7b' ? 35 : 85;
    let sysPrompt = buildCompactSystemPrompt(userQuery, entryBudget);
    let trimmedHistory = historyMessages.slice(-4);

    while (
      estimateTokens(sysPrompt + trimmedHistory.map(m => m.content).join('')) > limitCfg.safeInputTokens &&
      entryBudget > 10
    ) {
      entryBudget = Math.floor(entryBudget / 2);
      sysPrompt = buildCompactSystemPrompt(userQuery, entryBudget);
      trimmedHistory = historyMessages.slice(-2);
    }

    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: modelId,
          temperature: 0.4,
          max_tokens: 900,
          messages: [{ role: 'system', content: sysPrompt }, ...trimmedHistory]
        })
      });

      const data = await res.json();
      if (!res.ok) {
        const errMsg = data?.error?.message || `Groq API Error (${res.status})`;
        lastError = new Error(errMsg);
        if (res.status === 413 || res.status === 429 || /too large|tokens per minute|rate limit/i.test(errMsg)) {
          continue;
        }
        if (selectedModel !== 'auto') throw lastError;
        continue;
      }

      const content = data.choices?.[0]?.message?.content;
      if (!content) {
        lastError = new Error('Empty response');
        continue;
      }

      return { content, usedModel: modelId };
    } catch (err) {
      lastError = err;
      if (selectedModel !== 'auto' && !/too large|tokens per minute|rate limit|413|429/i.test(err.message)) {
        throw err;
      }
    }
  }

  throw lastError || new Error('Rate limit reached. Coba lagi beberapa detik.');
}

window.handleAiSubmit = async function (e) {
  e.preventDefault();
  const inp = document.getElementById('ai-prompt-input');
  const sendBtn = document.getElementById('btn-ai-send');
  const userText = inp.value.trim();
  if (!userText) return;

  const cfg = getGroqConfig();
  if (!cfg.apiKey) {
    showToast('Set Groq API Key in Settings first', 'key');
    switchPage('settings');
    switchSettingsTab('account');
    return;
  }

  inp.value = '';
  inp.style.height = 'auto';
  appendAiMessageBubble('user', userText);
  aiChatHistory.push({ role: 'user', content: userText });

  sendBtn.disabled = true;
  const feed = document.getElementById('ai-chat-feed');
  const typingEl = document.createElement('div');
  typingEl.className = 'ai-msg assistant';
  typingEl.id = 'ai-typing-indicator';
  typingEl.innerHTML = `<span class="ai-sender-tag">Assistant</span><div class="ai-bubble"><span class="muted">Thinking...</span></div>`;
  feed.appendChild(typingEl);
  feed.scrollTop = feed.scrollHeight;

  try {
    const recentMessages = aiChatHistory.slice(-6);
    const { content: replyRaw, usedModel } = await callGroqSmartRouter(
      cfg.apiKey,
      cfg.model,
      userText,
      recentMessages
    );

    document.getElementById('ai-typing-indicator')?.remove();
    aiChatHistory.push({ role: 'assistant', content: replyRaw });

    const { cleanText, actionBundle } = parseAiResponseText(replyRaw);
    appendAiMessageBubble('assistant', cleanText || 'Cek rencana update di bawah ini ya:', actionBundle, usedModel);
  } catch (err) {
    document.getElementById('ai-typing-indicator')?.remove();
    appendAiMessageBubble('assistant', `Error: ${err.message}`);
  } finally {
    sendBtn.disabled = false;
  }
};

// ==============================================================================
// 10. SETTINGS TABS, PROFILE & PREFERENCES
// ==============================================================================
window.switchSettingsTab = function (tab) {
  document.querySelectorAll('.settings-tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.settab === tab);
  });
  document.querySelectorAll('.settings-panel').forEach(p => {
    p.classList.toggle('active', p.id === `settings-panel-${tab}`);
  });
  refreshIcons();
};

async function loadProfileDb() {
  try {
    const { data, error } = await db.from('site_profile').select('*').eq('id', 'main').single();
    if (!error && data) {
      const rawSocials = Array.isArray(data.socials) ? data.socials : [];
      const sysPrefsRow = rawSocials.find(s => s && s._type === 'system_prefs');
      const publicSocials = rawSocials.filter(s => s && s._type !== 'system_prefs');

      if (sysPrefsRow) {
        if (Array.isArray(sysPrefsRow.graphColors) && sysPrefsRow.graphColors.length) {
          userPrefs.graphColors = sysPrefsRow.graphColors;
        }
        if (sysPrefsRow.formatDurations && typeof sysPrefsRow.formatDurations === 'object') {
          userPrefs.formatDurations = { ...DEFAULT_FORMAT_DURATIONS, ...sysPrefsRow.formatDurations };
        }
      }

      profile = {
        name: data.name || 'Archive',
        handle: data.handle || '',
        avatar: data.avatar || 'https://placehold.co/120x120/121215/52525b?text=+',
        banner: data.banner || '',
        bio: data.bio || '',
        socials: publicSocials
      };

      if (isAdmin) {
        safeJsonSet('ml_profile', profile);
        safeJsonSet('ml_prefs', userPrefs);
      }
      renderProfile();
      renderPreferencesEditor();
      renderHome();
      renderStats();
      renderNotes();
    }
  } catch {}
}

function buildSocialsPayloadForSupabase() {
  const publicLinks = (profile.socials || []).filter(s => s && s.url && s._type !== 'system_prefs');
  return [
    ...publicLinks,
    {
      _type: 'system_prefs',
      graphColors: userPrefs.graphColors,
      formatDurations: userPrefs.formatDurations
    }
  ];
}

function renderProfile() {
  const safeName = profile.name || 'Archive';
  const safeAvatar = profile.avatar || 'https://placehold.co/120x120/121215/52525b?text=+';

  document.getElementById('topbar-name').textContent = safeName;
  document.getElementById('topbar-avatar').src = safeAvatar;

  document.getElementById('prof-name').textContent = safeName;
  document.getElementById('prof-handle').textContent = profile.handle || '';
  document.getElementById('prof-avatar').src = safeAvatar;

  const bannerWrap = document.getElementById('prof-banner-wrap');
  const bannerEl = document.getElementById('prof-banner');
  if (profile.banner) {
    bannerEl.src = profile.banner;
    bannerWrap.style.display = 'block';
  } else {
    bannerWrap.style.display = 'none';
  }

  const bioEl = document.getElementById('prof-bio');
  bioEl.textContent = profile.bio || '';
  bioEl.style.display = profile.bio ? 'block' : 'none';

  const socials = (profile.socials || []).filter(s => s && s.url && s._type !== 'system_prefs');
  const socEl = document.getElementById('prof-socials');
  socEl.style.display = socials.length ? 'flex' : 'none';
  socEl.innerHTML = socials.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" class="social-link">${esc(s.label || 'Link')}</a>`).join('');

  if (isAdmin) {
    document.getElementById('set-name').value = profile.name || '';
    document.getElementById('set-handle').value = profile.handle || '';
    document.getElementById('set-avatar').value = profile.avatar || '';
    document.getElementById('set-banner').value = profile.banner || '';
    document.getElementById('set-bio').value = profile.bio || '';

    syncPreviewElement('preview-set-avatar', profile.avatar);
    syncPreviewElement('preview-set-banner', profile.banner);

    const ed = document.getElementById('socials-editor');
    ed.innerHTML = '';
    (socials.length ? socials : [{ label: '', url: '' }]).forEach(s => addSocialRow(s));
    renderPreferencesEditor();
  }
  refreshIcons();
}

function renderPreferencesEditor() {
  if (!isAdmin) return;
  const colorBox = document.getElementById('graph-colors-editor');
  if (colorBox) {
    colorBox.innerHTML = userPrefs.graphColors.map((tier, idx) => `
      <div class="color-tier-row">
        <span class="color-tier-label">${esc(tier.label)}</span>
        <div class="color-pickers-pair">
          <label class="color-picker-wrap">
            <span>BG</span>
            <input type="color" data-tier-idx="${idx}" data-prop="bg" value="${esc(tier.bg)}">
          </label>
          <label class="color-picker-wrap">
            <span>Txt</span>
            <input type="color" data-tier-idx="${idx}" data-prop="fg" value="${esc(tier.fg)}">
          </label>
        </div>
      </div>
    `).join('');
  }

  const durBox = document.getElementById('format-durations-editor');
  if (durBox) {
    durBox.innerHTML = Object.entries(LABELS).map(([subKey, label]) => {
      const val = userPrefs.formatDurations[subKey] ?? DEFAULT_FORMAT_DURATIONS[subKey] ?? 24;
      return `
        <div class="duration-item-box">
          <span title="${esc(label)}">${esc(label)}</span>
          <input type="number" step="0.5" min="0" class="input dur-format-input" data-sub="${esc(subKey)}" value="${val}">
        </div>
      `;
    }).join('');
  }
}

window.applyGraphPreset = function (presetKey) {
  if (!isAdmin || !GRAPH_PRESETS[presetKey]) return;
  userPrefs.graphColors = JSON.parse(JSON.stringify(GRAPH_PRESETS[presetKey]));
  renderPreferencesEditor();
  showToast('Preset applied', 'palette');
};

window.resetFormatDurations = function () {
  if (!isAdmin) return;
  userPrefs.formatDurations = { ...DEFAULT_FORMAT_DURATIONS };
  renderPreferencesEditor();
  showToast('Reset', 'rotate-ccw');
};

window.savePreferences = async function (e) {
  e.preventDefault();
  if (!isAdmin) return showToast('Admin required', 'lock');

  document.querySelectorAll('#graph-colors-editor input[type="color"]').forEach(inp => {
    const idx = Number(inp.dataset.tierIdx);
    const prop = inp.dataset.prop;
    if (userPrefs.graphColors[idx] && (prop === 'bg' || prop === 'fg')) {
      userPrefs.graphColors[idx][prop] = inp.value;
    }
  });

  document.querySelectorAll('#format-durations-editor .dur-format-input').forEach(inp => {
    const sub = inp.dataset.sub;
    const num = Number(inp.value);
    if (sub && !isNaN(num) && num >= 0) {
      userPrefs.formatDurations[sub] = num;
    }
  });

  safeJsonSet('ml_prefs', userPrefs);

  const { error } = await db.from('site_profile').upsert({
    id: 'main',
    name: profile.name || 'Archive',
    handle: profile.handle || '',
    avatar: profile.avatar || '',
    banner: profile.banner || '',
    bio: profile.bio || '',
    socials: buildSocialsPayloadForSupabase(),
    updated_at: new Date().toISOString()
  });

  if (error) return showToast(error.message, 'alert-circle');
  renderHome();
  renderStats();
  showToast('Saved');
};

window.addSocialRow = function (s = { label: '', url: '' }) {
  if (!isAdmin) return;
  const row = document.createElement('div');
  row.className = 'social-edit-row';
  row.innerHTML = `
    <input type="text" class="input s-label" placeholder="Label" value="${esc(s.label)}">
    <input type="url" class="input s-url" placeholder="https://..." value="${esc(s.url)}">
    <button type="button" class="btn-del-track" onclick="this.parentElement.remove()">
      <i data-lucide="x"></i>
    </button>
  `;
  document.getElementById('socials-editor').appendChild(row);
  refreshIcons();
};

window.saveProfile = async function (e) {
  e.preventDefault();
  if (!isAdmin) return showToast('Admin required', 'lock');

  const oldAvatar = profile.avatar || '';
  const oldBanner = profile.banner || '';

  const socials = [];
  document.querySelectorAll('#socials-editor .social-edit-row').forEach(r => {
    const label = r.querySelector('.s-label').value.trim();
    const url = r.querySelector('.s-url').value.trim();
    if (url) socials.push({ label: label || 'Link', url });
  });

  const newAvatar = document.getElementById('set-avatar').value.trim() || 'https://placehold.co/120x120/121215/52525b?text=+';
  const newBanner = document.getElementById('set-banner').value.trim();

  profile = {
    name: document.getElementById('set-name').value.trim() || 'Archive',
    handle: document.getElementById('set-handle').value.trim(),
    avatar: newAvatar,
    banner: newBanner,
    bio: document.getElementById('set-bio').value.trim(),
    socials
  };

  safeJsonSet('ml_profile', profile);
  renderProfile();
  renderHome();
  renderNotes();

  const { error } = await db.from('site_profile').upsert({
    id: 'main',
    name: profile.name,
    handle: profile.handle,
    avatar: profile.avatar,
    banner: profile.banner,
    bio: profile.bio,
    socials: buildSocialsPayloadForSupabase(),
    updated_at: new Date().toISOString()
  });
  if (error) return showToast(error.message, 'alert-circle');

  const staleUrls = [];
  if (oldAvatar && oldAvatar !== newAvatar) staleUrls.push(oldAvatar);
  if (oldBanner && oldBanner !== newBanner) staleUrls.push(oldBanner);
  if (staleUrls.length) await deleteStorageFilesByUrls(staleUrls);

  showToast('Saved');
};

// ==============================================================================
// 11. NAVIGATION & DEEP ANALYTICS ENGINE
// ==============================================================================
window.switchPage = function (page) {
  closeAllNonModals();
  if (page !== 'list' && batchMode) {
    toggleBatchMode(false);
  }
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const targetPage = document.getElementById(`page-${page}`);
  if (targetPage) targetPage.classList.add('active');

  const profHeader = document.getElementById('main-profile-header');
  if (profHeader) profHeader.style.display = page === 'ai' ? 'none' : 'block';

  document.querySelectorAll('.nav-drawer-item').forEach(t => {
    t.classList.toggle('active', t.dataset.page === page);
  });

  syncBatchBarUI();
  if (page === 'home') renderHome();
  if (page === 'stats') renderStats();
  window.scrollTo({ top: 0, behavior: 'instant' });
  refreshIcons();
};

window.setView = function (mode) {
  viewMode = mode;
  document.getElementById('btn-view-list').classList.toggle('active', mode === 'list');
  document.getElementById('btn-view-grid').classList.toggle('active', mode === 'grid');
  renderList();
  refreshIcons();
};

function getExplicitTrackDates(tracks) {
  const dates = [];
  tracks.forEach(t => {
    if (t.started_at && /^\d{4}-\d{2}-\d{2}$/.test(t.started_at)) dates.push(t.started_at);
    if (t.finished_at && /^\d{4}-\d{2}-\d{2}$/.test(t.finished_at)) dates.push(t.finished_at);
  });
  return dates;
}

function getAvailableWrappedPeriods() {
  const years = new Set();
  const months = new Set();
  let hasUndated = false;

  items.forEach(item => {
    const tracks = getTracks(item);
    const dates = getExplicitTrackDates(tracks);
    if (!dates.length) {
      hasUndated = true;
    } else {
      dates.forEach(dt => {
        years.add(dt.slice(0, 4));
        months.add(dt.slice(0, 7));
      });
    }
  });

  return {
    sortedYears: [...years].sort((a, b) => b.localeCompare(a)),
    sortedMonths: [...months].sort((a, b) => b.localeCompare(a)),
    hasUndated
  };
}

function matchesWrappedPeriod(tracks, period) {
  if (!period || period === 'all') return true;
  const dates = getExplicitTrackDates(tracks);
  if (period === 'undated') return dates.length === 0;
  return dates.some(d => d.startsWith(period));
}

function computeMediaStats(period = 'all') {
  const statusCounts = { ongoing: 0, completed: 0, planned: 0, on_hold: 0, dropped: 0 };
  const categoryMap = {};
  const unitTotals = {};
  const ratingBuckets = { 10: 0, 9: 0, 8: 0, 7: 0, 6: 0, 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  const ratedGraphUnits = [];
  const topSeasons = [];
  const allMainRatings = [];

  let totalTitles = 0;
  let totalTracks = 0;
  let totalUnitsDone = 0;
  let totalMinutesSpent = 0;
  let totalRewatches = 0;
  let ratingSum = 0;
  let ratedCount = 0;
  const topCandidates = [];

  let maxStreak9 = 0;
  let maxStreak9Title = '';
  let maxStreak95 = 0;
  let maxStreak95Title = '';
  let most97Title = '';
  let most97Count = 0;
  let total9PlusUnits = 0;
  let total97PlusUnits = 0;

  items.forEach(item => {
    const tracks = getTracks(item);
    if (!matchesWrappedPeriod(tracks, period)) return;

    const rwCount = getRewatchCount(item);
    const multiplier = 1 + rwCount;
    totalRewatches += rwCount;

    totalTitles++;
    topCandidates.push(item);

    const mainSt = syncMainStatus(tracks);
    if (statusCounts[mainSt] !== undefined) statusCounts[mainSt]++;

    const r = Number(item.rating);
    const hasRating = item.rating !== null && item.rating !== '' && !isNaN(r) && r > 0;
    if (hasRating) {
      ratingSum += r;
      ratedCount++;
      allMainRatings.push(r);
      const bucket = Math.min(10, Math.max(1, Math.round(r)));
      ratingBuckets[bucket] = (ratingBuckets[bucket] || 0) + 1;
    }

    const groups = getRatingGroups(item);
    let itemCur9 = 0;
    let itemMax9 = 0;
    let itemCur95 = 0;
    let itemMax95 = 0;
    let item97Count = 0;

    groups.forEach(g => {
      const validScores = g.scores.filter(s => s !== null && !isNaN(s));
      // Must have EVERY episode/unit in the season/arc rated before entering Best Seasons / Arcs
      if (g.total > 0 && validScores.length === g.total) {
        const sAvg = validScores.reduce((a, b) => a + b, 0) / validScores.length;
        topSeasons.push({
          itemId: item.id,
          title: item.title,
          cover_url: item.cover_url,
          groupLabel: g.label,
          count: validScores.length,
          avg: sAvg
        });
      }

      g.units.forEach(u => {
        if (u.score !== null && !isNaN(u.score)) {
          ratedGraphUnits.push({
            itemId: item.id,
            title: item.title,
            cover_url: item.cover_url,
            groupLabel: g.label,
            unitName: u.unit_name,
            score: u.score
          });

          if (u.score >= 9.0) {
            total9PlusUnits++;
            itemCur9++;
            if (itemCur9 > itemMax9) itemMax9 = itemCur9;
          } else {
            itemCur9 = 0;
          }

          if (u.score >= 9.5) {
            itemCur95++;
            if (itemCur95 > itemMax95) itemMax95 = itemCur95;
          } else {
            itemCur95 = 0;
          }

          if (u.score >= 9.7) {
            total97PlusUnits++;
            item97Count++;
          }
        }
      });
    });

    if (itemMax9 > maxStreak9) {
      maxStreak9 = itemMax9;
      maxStreak9Title = item.title;
    }
    if (itemMax95 > maxStreak95) {
      maxStreak95 = itemMax95;
      maxStreak95Title = item.title;
    }
    if (item97Count > most97Count) {
      most97Count = item97Count;
      most97Title = item.title;
    }

    const seenSubtypesForItem = new Set();
    tracks.forEach(t => {
      if (period !== 'all' && period !== 'undated') {
        const tDates = getExplicitTrackDates([t]);
        if (!tDates.some(d => d.startsWith(period))) return;
      }

      totalTracks++;
      const prog = (Number(t.progress) || 0) * multiplier;
      const minsPerUnit = Number(t.mins_per_unit) || 0;
      const trackMinutes = t.unit_label === 'Percent' ? 0 : prog * minsPerUnit;
      totalMinutesSpent += trackMinutes;

      if (t.unit_label !== 'Percent') {
        totalUnitsDone += prog;
        const uKey = t.unit_label || 'Unit';
        unitTotals[uKey] = (unitTotals[uKey] || 0) + prog;
      }

      const sub = t.subtype || 'anime';
      if (!categoryMap[sub]) {
        categoryMap[sub] = {
          subtype: sub,
          label: LABELS[sub] || sub,
          titleCount: 0,
          trackCount: 0,
          unitsDone: 0,
          minutesSpent: 0,
          ratingSum: 0,
          ratedCount: 0
        };
      }
      categoryMap[sub].trackCount++;
      categoryMap[sub].minutesSpent += trackMinutes;
      if (t.unit_label !== 'Percent') categoryMap[sub].unitsDone += prog;

      if (!seenSubtypesForItem.has(sub)) {
        seenSubtypesForItem.add(sub);
        categoryMap[sub].titleCount++;
        if (hasRating) {
          categoryMap[sub].ratingSum += r;
          categoryMap[sub].ratedCount++;
        }
      }
    });
  });

  const avgRating = ratedCount > 0 ? (ratingSum / ratedCount) : 0;
  const graphAvgRating = ratedGraphUnits.length > 0
    ? (ratedGraphUnits.reduce((acc, u) => acc + u.score, 0) / ratedGraphUnits.length)
    : 0;
  const completionRate = totalTitles > 0 ? Math.round((statusCounts.completed / totalTitles) * 100) : 0;

  let medianRating = 0;
  if (allMainRatings.length > 0) {
    const sortedR = [...allMainRatings].sort((a, b) => a - b);
    const mid = Math.floor(sortedR.length / 2);
    medianRating = sortedR.length % 2 !== 0 ? sortedR[mid] : (sortedR[mid - 1] + sortedR[mid]) / 2;
  }

  const categoriesSorted = Object.values(categoryMap).sort((a, b) => b.minutesSpent - a.minutesSpent || b.titleCount - a.titleCount);
  const topRated = topCandidates
    .filter(x => Number(x.rating) > 0)
    .sort((a, b) => Number(b.rating) - Number(a.rating))
    .slice(0, 5);

  const topGraphUnits = [...ratedGraphUnits].sort((a, b) => b.score - a.score).slice(0, 5);
  const topSeasonsSorted = [...topSeasons].sort((a, b) => b.avg - a.avg || b.count - a.count).slice(0, 5);

  return {
    totalTitles, totalTracks, statusCounts, completionRate,
    avgRating, medianRating, graphAvgRating, ratedCount,
    totalUnitsDone, totalMinutesSpent, totalRewatches,
    unitTotals, ratingBuckets, categoriesSorted,
    topRated, topGraphUnits, topSeasonsSorted, totalGraphRated: ratedGraphUnits.length,
    maxStreak9, maxStreak9Title, maxStreak95, maxStreak95Title,
    most97Title, most97Count, total9PlusUnits, total97PlusUnits
  };
}

function buildScoreLineChartSvg(ratingBuckets) {
  const scores = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const counts = scores.map(s => ratingBuckets[s] || 0);
  const maxVal = Math.max(1, ...counts);

  const width = 420;
  const height = 140;
  const padX = 16;
  const padTop = 20;
  const padBottom = 12;
  const usableW = width - padX * 2;
  const usableH = height - padTop - padBottom;

  const pts = scores.map((s, idx) => {
    const x = padX + (idx / (scores.length - 1)) * usableW;
    const y = padTop + usableH - (counts[idx] / maxVal) * usableH;
    return { x, y, score: s, count: counts[idx] };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(padTop + usableH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padTop + usableH).toFixed(1)} Z`;

  const gridLines = [0, 0.5, 1].map(ratio => {
    const gy = padTop + usableH * (1 - ratio);
    return `<line x1="${padX}" y1="${gy.toFixed(1)}" x2="${width - padX}" y2="${gy.toFixed(1)}" stroke="#222227" stroke-dasharray="3 3" stroke-width="1" />`;
  }).join('');

  const dotsAndLabels = pts.map(p => `
    <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.count > 0 ? 3.5 : 2}" fill="${p.count > 0 ? '#ffffff' : '#3f3f46'}" stroke="#0f0f12" stroke-width="1.5" />
    ${p.count > 0 ? `<text x="${p.x.toFixed(1)}" y="${(p.y - 7).toFixed(1)}" text-anchor="middle" fill="#f4f4f5" font-size="10" font-weight="700">${p.count}</text>` : ''}
  `).join('');

  return `
    <div class="line-chart-box">
      <svg class="line-chart-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">
        <defs>
          <linearGradient id="scoreAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.22" />
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0.0" />
          </linearGradient>
        </defs>
        ${gridLines}
        <path d="${areaPath}" fill="url(#scoreAreaGrad)" />
        <path d="${linePath}" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
        ${dotsAndLabels}
      </svg>
      <div class="line-chart-labels">
        ${scores.map(s => `<span>${s}</span>`).join('')}
      </div>
    </div>
  `;
}

// ==============================================================================
// 12. HOME PAGE RENDERER
// ==============================================================================
window.renderHome = function () {
  const container = document.getElementById('home-dashboard');
  if (!container) return;

  const stats = computeMediaStats('all');
  const ongoingItems = items.filter(it => syncMainStatus(getTracks(it)) === 'ongoing');
  const plannedItems = items.filter(it => syncMainStatus(getTracks(it)) === 'planned');
  const spotlightItem = ongoingItems[0] || plannedItems[0] || items[0] || null;
  const queueItems = [...ongoingItems, ...plannedItems]
    .filter(it => !spotlightItem || it.id !== spotlightItem.id)
    .slice(0, 4);

  const railItems = [...items]
    .sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0) || new Date(b.updated_at || 0) - new Date(a.updated_at || 0))
    .slice(0, 6);

  let spotlightHtml = `<div class="empty-state">No entries yet.</div>`;
  if (spotlightItem) {
    const tracks = getTracks(spotlightItem);
    const mainSt = syncMainStatus(tracks);
    const stLabel = STATUS_LABELS[mainSt] || mainSt;
    const catsLabel = [...new Set(tracks.map(t => LABELS[t.subtype] || t.subtype))].join(' · ');
    const cover = spotlightItem.cover_url || 'https://placehold.co/180x260/121215/52525b?text=+';
    const progMetrics = getCombinedProgressMetrics(tracks);
    const ratingStr = Number(spotlightItem.rating) > 0 ? ` · ★ ${formatRatingDisplay(spotlightItem.rating)}` : '';

    spotlightHtml = `
      <div class="home-spotlight-card" onclick="openDetailModal('${esc(spotlightItem.id)}')">
        <img class="home-spotlight-cover" src="${esc(cover)}" alt="" loading="lazy">
        <div class="home-spotlight-info">
          <div class="home-spotlight-tag">
            <i data-lucide="play-circle"></i>
            <span>${esc(stLabel)}</span>
          </div>
          <div class="home-spotlight-title" title="${esc(spotlightItem.title)}">${esc(spotlightItem.title)}</div>
          <div class="home-spotlight-meta">${esc(catsLabel)} · ${tracks.length} track${tracks.length > 1 ? 's' : ''}${ratingStr}</div>
          <div class="home-spotlight-prog-row">
            <span>Progress (${progMetrics.compact})</span>
            <span>${progMetrics.isUnknownTotal ? 'Ongoing' : `${progMetrics.pct}%`}</span>
          </div>
          <div class="progress-track-bar">
            <div class="progress-track-fill ${progMetrics.isUnknownTotal ? 'unknown-total' : ''}" style="width:${progMetrics.pct}%"></div>
          </div>
        </div>
      </div>
    `;
  }

  const queueHtml = queueItems.length
    ? `<div class="home-queue-list">${queueItems.map(item => {
        const tracks = getTracks(item);
        const mainSt = syncMainStatus(tracks);
        const catsLabel = [...new Set(tracks.map(t => LABELS[t.subtype] || t.subtype))].join(' · ');
        const cover = item.cover_url || 'https://placehold.co/90x130/121215/52525b?text=+';
        const progMetrics = getCombinedProgressMetrics(tracks);

        return `
          <div class="home-media-card" onclick="openDetailModal('${esc(item.id)}')">
            <img class="home-media-thumb" src="${esc(cover)}" alt="" loading="lazy">
            <div class="home-media-info">
              <div class="home-media-top">
                <div class="home-media-title" title="${esc(item.title)}">${esc(item.title)}</div>
                <span class="unit-pill">${esc(progMetrics.compact)}</span>
              </div>
              <div class="home-media-sub">${esc(catsLabel)} · ${esc(STATUS_LABELS[mainSt] || mainSt)}</div>
              <div class="progress-track-bar">
                <div class="progress-track-fill ${progMetrics.isUnknownTotal ? 'unknown-total' : ''}" style="width:${progMetrics.pct}%"></div>
              </div>
            </div>
          </div>
        `;
      }).join('')}</div>`
    : `<div class="empty-state">Queue empty.</div>`;

  const railHtml = railItems.length
    ? `<div class="home-poster-rail">${railItems.map(item => {
        const cover = item.cover_url || 'https://placehold.co/180x270/121215/52525b?text=+';
        const hasR = Number(item.rating) > 0;
        return `
          <div class="home-rail-card" onclick="openDetailModal('${esc(item.id)}')">
            <div class="home-rail-cover">
              <img src="${esc(cover)}" alt="" loading="lazy">
              ${hasR ? `<span class="grid-rating-tag">${formatRatingDisplay(item.rating)}</span>` : ''}
            </div>
            <div class="home-rail-title" title="${esc(item.title)}">${esc(item.title)}</div>
          </div>
        `;
      }).join('')}</div>`
    : `<div class="empty-state">No entries.</div>`;

  const recentNotes = notes.slice(0, 2);
  const notesHtml = recentNotes.length
    ? `<div class="home-notes-grid">${recentNotes.map(n => `
        <div class="home-note-card" onclick="switchPage('notes')">
          <div class="home-note-date">${esc(formatPostDate(n.created_at || n.updated_at))}</div>
          <div class="home-note-text">${esc(stripHtmlTags(n.content))}</div>
        </div>
      `).join('')}</div>`
    : `<div class="empty-state">No notes yet.</div>`;

  container.innerHTML = `
    <div class="home-kpi-strip">
      <div class="stat-mini-card">
        <span class="stat-mini-val">${stats.totalTitles}</span>
        <span class="stat-mini-label">Entries</span>
      </div>
      <div class="stat-mini-card">
        <span class="stat-mini-val">${stats.statusCounts.completed}</span>
        <span class="stat-mini-label">Completed (${stats.completionRate}%)</span>
      </div>
      <div class="stat-mini-card">
        <span class="stat-mini-val">${stats.avgRating > 0 ? formatRatingDisplay(stats.avgRating) : '—'}</span>
        <span class="stat-mini-label">Mean Score</span>
      </div>
      <div class="stat-mini-card">
        <span class="stat-mini-val">${formatDurationMinutes(stats.totalMinutesSpent)}</span>
        <span class="stat-mini-label">Time Spent</span>
      </div>
    </div>

    <div class="home-block">
      <div class="section-header-row">
        <h2 class="section-title">Active Rotation</h2>
        <button type="button" class="link-action-btn" onclick="switchPage('list')">
          <span>All List</span>
          <i data-lucide="arrow-right"></i>
        </button>
      </div>
      <div class="home-bento-grid">
        ${spotlightHtml}
        ${queueHtml}
      </div>
    </div>

    <div class="home-block">
      <div class="section-header-row">
        <h2 class="section-title">Top Rated</h2>
        <button type="button" class="link-action-btn" onclick="switchPage('stats')">
          <span>Stats</span>
          <i data-lucide="arrow-right"></i>
        </button>
      </div>
      ${railHtml}
    </div>

    <div class="home-block">
      <div class="section-header-row">
        <h2 class="section-title">Recent Notes</h2>
        <button type="button" class="link-action-btn" onclick="switchPage('notes')">
          <span>Notes</span>
          <i data-lucide="arrow-right"></i>
        </button>
      </div>
      ${notesHtml}
    </div>
  `;
  refreshIcons();
};

// ==============================================================================
// 13. CASCADING WRAPPED SELECTOR & FULL-WIDTH RICH STATS PAGE
// ==============================================================================
window.toggleWrappedPopover = function (e) {
  if (e) e.stopPropagation();
  const shell = document.getElementById('wrapped-popover-shell');
  if (!shell) return;
  const willOpen = !shell.classList.contains('open');
  closeAllNonModals();
  if (willOpen) {
    wrappedActiveL1 = null;
    renderWrappedPopover();
    shell.classList.add('open');
    refreshIcons();
  }
};

window.selectWrappedDimension = function (dim, e) {
  if (e) e.stopPropagation();
  if (dim === 'all' || dim === 'undated') {
    wrappedFilter = dim;
    wrappedActiveL1 = null;
    document.getElementById('wrapped-popover-shell')?.classList.remove('open');
    renderStats();
    return;
  }
  wrappedActiveL1 = dim;
  renderWrappedPopover();
  refreshIcons();
};

window.pickWrappedPeriod = function (val, e) {
  if (e) e.stopPropagation();
  wrappedFilter = val;
  wrappedActiveL1 = null;
  document.getElementById('wrapped-popover-shell')?.classList.remove('open');
  renderStats();
};

function renderWrappedPopover() {
  const l1Box = document.getElementById('wrapped-l1-list');
  const l2Panel = document.getElementById('wrapped-l2-panel');
  const l2Title = document.getElementById('wrapped-l2-title');
  const l2Body = document.getElementById('wrapped-l2-body');
  if (!l1Box || !l2Panel || !l2Body) return;

  const { sortedYears, sortedMonths, hasUndated } = getAvailableWrappedPeriods();
  const isYearSelected = /^\d{4}$/.test(wrappedFilter);
  const isMonthSelected = /^\d{4}-\d{2}$/.test(wrappedFilter);

  const l1Options = [
    { key: 'all', label: 'All Time', hasArrow: false, active: wrappedFilter === 'all', focused: false, tag: '' },
    ...(hasUndated ? [{ key: 'undated', label: 'Undated', hasArrow: false, active: wrappedFilter === 'undated', focused: false, tag: '' }] : []),
    ...(sortedYears.length ? [{ key: 'year', label: 'By Year', hasArrow: true, active: false, focused: wrappedActiveL1 === 'year', tag: isYearSelected ? wrappedFilter : '' }] : []),
    ...(sortedMonths.length ? [{ key: 'month', label: 'By Month', hasArrow: true, active: false, focused: wrappedActiveL1 === 'month', tag: isMonthSelected ? formatWrappedShortTag(wrappedFilter) : '' }] : [])
  ];

  l1Box.innerHTML = l1Options.map(o => `
    <button type="button" class="cascade-item ${o.active ? 'active' : ''} ${o.focused ? 'focused' : ''} ${o.tag ? 'has-selection' : ''}" onclick="selectWrappedDimension('${o.key}', event)">
      <span>${esc(o.label)}</span>
      <span class="cascade-item-right">
        ${o.tag ? `<span class="cascade-val-tag">${esc(o.tag)}</span>` : ''}
        ${o.hasArrow ? `<i data-lucide="chevron-right"></i>` : (o.active ? `<i data-lucide="check"></i>` : '')}
      </span>
    </button>
  `).join('');

  if (!wrappedActiveL1 || (wrappedActiveL1 !== 'year' && wrappedActiveL1 !== 'month')) {
    l2Panel.style.display = 'none';
    return;
  }

  l2Panel.style.display = 'flex';
  if (wrappedActiveL1 === 'year') {
    l2Title.textContent = 'Year';
    l2Body.innerHTML = sortedYears.map(y => {
      const isAct = wrappedFilter === y;
      return `
        <button type="button" class="cascade-item ${isAct ? 'active' : ''}" onclick="pickWrappedPeriod('${y}', event)">
          <span>${esc(y)}</span>
          ${isAct ? `<i data-lucide="check"></i>` : ''}
        </button>
      `;
    }).join('');
  } else {
    l2Title.textContent = 'Month';
    l2Body.innerHTML = sortedMonths.map(ym => {
      const [y, m] = ym.split('-');
      const mName = new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      const isAct = wrappedFilter === ym;
      return `
        <button type="button" class="cascade-item ${isAct ? 'active' : ''}" onclick="pickWrappedPeriod('${ym}', event)">
          <span>${esc(mName)}</span>
          ${isAct ? `<i data-lucide="check"></i>` : ''}
        </button>
      `;
    }).join('');
  }
}

function formatWrappedShortTag(ym) {
  const [y, m] = ym.split('-');
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

function getWrappedDisplayTitle(val) {
  if (val === 'all') return 'All Time';
  if (val === 'undated') return 'Undated';
  if (/^\d{4}$/.test(val)) return val;
  if (/^\d{4}-\d{2}$/.test(val)) {
    const [y, m] = val.split('-');
    return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }
  return 'All Time';
}

window.renderStats = function () {
  const container = document.getElementById('stats-container');
  if (!container) return;

  const { sortedYears, sortedMonths, hasUndated } = getAvailableWrappedPeriods();
  const validSet = new Set(['all', ...sortedYears, ...sortedMonths, ...(hasUndated ? ['undated'] : [])]);
  if (!validSet.has(wrappedFilter)) wrappedFilter = 'all';

  const stats = computeMediaStats(wrappedFilter);
  const periodLabel = getWrappedDisplayTitle(wrappedFilter);
  const maxCatMinutes = Math.max(1, ...stats.categoriesSorted.map(c => c.minutesSpent), 1);

  const highScoreRatio = stats.totalGraphRated > 0
    ? Math.min(100, Math.round((stats.total9PlusUnits / stats.totalGraphRated) * 100))
    : 0;

  // Radial Ring SVG math
  const ringRadius = 33;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (highScoreRatio / 100) * ringCircumference;

  // Peak Bar scaling
  const peakMax = Math.max(1, stats.maxStreak9, stats.maxStreak95, stats.most97Count);
  const pct9 = stats.maxStreak9 > 0 ? Math.max(8, Math.round((stats.maxStreak9 / peakMax) * 100)) : 0;
  const pct95 = stats.maxStreak95 > 0 ? Math.max(8, Math.round((stats.maxStreak95 / peakMax) * 100)) : 0;
  const pct97 = stats.most97Count > 0 ? Math.max(8, Math.round((stats.most97Count / peakMax) * 100)) : 0;

  const statusOrder = [
    { key: 'completed', swatch: '#ffffff' },
    { key: 'ongoing', swatch: '#a1a1aa' },
    { key: 'planned', swatch: '#63636e' },
    { key: 'on_hold', swatch: '#3f3f46' },
    { key: 'dropped', swatch: '#27272a' }
  ];

  const segBarHtml = stats.totalTitles > 0
    ? statusOrder.map(({ key, swatch }) => {
        const count = stats.statusCounts[key] || 0;
        if (count <= 0) return '';
        const pct = (count / stats.totalTitles) * 100;
        return `<div class="segmented-piece" style="width:${pct.toFixed(2)}%; background:${swatch};" title="${esc(STATUS_LABELS[key])}: ${count}"></div>`;
      }).join('')
    : '';

  const statusRowsHtml = statusOrder.map(({ key, swatch }) => {
    const count = stats.statusCounts[key] || 0;
    const pct = stats.totalTitles > 0 ? Math.round((count / stats.totalTitles) * 100) : 0;
    return `
      <div class="status-legend-row">
        <div class="status-legend-left">
          <span class="status-swatch" style="background:${swatch};"></span>
          <span>${esc(STATUS_LABELS[key])}</span>
        </div>
        <span class="status-legend-right">${count} · ${pct}%</span>
      </div>
    `;
  }).join('');

  const unitEntries = Object.entries(stats.unitTotals).sort((a, b) => b[1] - a[1]);
  const maxUnitVal = Math.max(1, ...unitEntries.map(u => u[1]));
  const unitBarChartHtml = unitEntries.length
    ? `<div class="hbar-list">${unitEntries.map(([unit, total]) => {
        const wPct = Math.max(4, Math.round((total / maxUnitVal) * 100));
        return `
          <div class="hbar-row">
            <div class="hbar-top">
              <span class="hbar-name">${esc(unit)}${total === 1 ? '' : 's'}</span>
              <span class="hbar-val">${total.toLocaleString()}</span>
            </div>
            <div class="hbar-track">
              <div class="hbar-fill" style="width:${wPct}%"></div>
            </div>
          </div>
        `;
      }).join('')}</div>`
    : `<div class="stats-empty-box">No units recorded.</div>`;

  const catBreakdownHtml = stats.categoriesSorted.length
    ? `<div class="hbar-list">${stats.categoriesSorted.map(c => {
        const wPct = c.minutesSpent > 0 ? Math.max(4, Math.round((c.minutesSpent / maxCatMinutes) * 100)) : 0;
        const avgStr = c.ratedCount > 0 ? ` · ★ ${formatRatingDisplay(c.ratingSum / c.ratedCount)}` : '';
        return `
          <div class="hbar-row">
            <div class="hbar-top">
              <span class="hbar-name">${esc(c.label)}</span>
              <span class="hbar-val">${c.titleCount} titles · ${formatDurationMinutes(c.minutesSpent)}${avgStr}</span>
            </div>
            <div class="hbar-track">
              <div class="hbar-fill" style="width:${wPct}%"></div>
            </div>
          </div>
        `;
      }).join('')}</div>`
    : `<div class="stats-empty-box">No format data.</div>`;

  const topRatedHtml = stats.topRated.length
    ? `<div class="top-rated-list">${stats.topRated.map((item, idx) => {
        const tracks = getTracks(item);
        const cats = [...new Set(tracks.map(t => LABELS[t.subtype] || t.subtype))].join(' · ');
        const cover = item.cover_url || 'https://placehold.co/80x110/121215/52525b?text=+';
        return `
          <div class="top-rated-row" onclick="openDetailModal('${esc(item.id)}')">
            <span class="top-rank-num">#${idx + 1}</span>
            <img class="top-rated-thumb" src="${esc(cover)}" alt="" loading="lazy">
            <div class="item-info">
              <div class="item-title">${esc(item.title)}</div>
              <div class="item-meta">${esc(cats)}</div>
            </div>
            <span class="unit-pill">${formatRatingDisplay(item.rating)}</span>
          </div>
        `;
      }).join('')}</div>`
    : `<div class="stats-empty-box">No rated entries.</div>`;

  const topSeasonsHtml = stats.topSeasonsSorted.length
    ? `<div class="top-rated-list">${stats.topSeasonsSorted.map((s, idx) => {
        const cover = s.cover_url || 'https://placehold.co/80x110/121215/52525b?text=+';
        return `
          <div class="top-rated-row" onclick="openDetailModal('${esc(s.itemId)}')">
            <span class="top-rank-num">#${idx + 1}</span>
            <img class="top-rated-thumb" src="${esc(cover)}" alt="" loading="lazy">
            <div class="item-info">
              <div class="item-title">${esc(s.title)}</div>
              <div class="item-meta">${esc(s.groupLabel)} · ${s.count} rated</div>
            </div>
            <span class="unit-pill">${s.avg.toFixed(2)}</span>
          </div>
        `;
      }).join('')}</div>`
    : `<div class="stats-empty-box">No fully rated seasons yet.</div>`;

  const topGraphHtml = stats.topGraphUnits.length
    ? `<div class="top-rated-list">${stats.topGraphUnits.map((u, idx) => {
        const cover = u.cover_url || 'https://placehold.co/80x110/121215/52525b?text=+';
        return `
          <div class="top-rated-row" onclick="openDetailModal('${esc(u.itemId)}')">
            <span class="top-rank-num">#${idx + 1}</span>
            <img class="top-rated-thumb" src="${esc(cover)}" alt="" loading="lazy">
            <div class="item-info">
              <div class="item-title">${esc(u.title)}</div>
              <div class="item-meta">${esc(u.groupLabel)} · ${esc(u.unitName)}</div>
            </div>
            <span class="unit-pill">${formatRatingDisplay(u.score)}</span>
          </div>
        `;
      }).join('')}</div>`
    : `<div class="stats-empty-box">No episode ratings yet.</div>`;

  container.innerHTML = `
    <div class="wrapped-header-bar">
      <div class="wrapped-title-group">
        <i data-lucide="calendar-range" class="icon-muted"></i>
        <div>
          <h3>Wrapped · ${esc(periodLabel)}</h3>
          <p class="wrapped-sub-hint">Consumption &amp; rating analytics</p>
        </div>
      </div>

      <div id="wrapped-cascade-wrap" class="cascade-wrap">
        <button type="button" class="btn btn-ghost btn-sm" onclick="toggleWrappedPopover(event)">
          <span>${esc(periodLabel)}</span>
          <i data-lucide="chevron-down"></i>
        </button>

        <div id="wrapped-popover-shell" class="cascade-shell right-anchor" onclick="event.stopPropagation()">
          <div class="cascade-panel level-1">
            <div class="cascade-head"><span>Period</span></div>
            <div id="wrapped-l1-list" class="cascade-list"></div>
          </div>
          <div id="wrapped-l2-panel" class="cascade-panel level-2" style="display:none;">
            <div class="cascade-head"><span id="wrapped-l2-title">Select</span></div>
            <div id="wrapped-l2-body" class="cascade-list scrollable"></div>
          </div>
        </div>
      </div>
    </div>

    <div class="home-kpi-strip">
      <div class="stat-mini-card">
        <span class="stat-mini-val">${stats.totalTitles}</span>
        <span class="stat-mini-label">Entries</span>
      </div>
      <div class="stat-mini-card">
        <span class="stat-mini-val">${stats.totalUnitsDone.toLocaleString()}</span>
        <span class="stat-mini-label">Units</span>
      </div>
      <div class="stat-mini-card">
        <span class="stat-mini-val">${formatDurationMinutes(stats.totalMinutesSpent)}</span>
        <span class="stat-mini-label">Time Spent</span>
      </div>
      <div class="stat-mini-card">
        <span class="stat-mini-val">${stats.avgRating > 0 ? stats.avgRating.toFixed(2) : '—'}</span>
        <span class="stat-mini-label">Mean (${stats.ratedCount})</span>
      </div>
    </div>

    <div class="stats-card full-span">
      <div class="stats-card-top">
        <div class="stats-card-head">
          <h3>Rating Streaks &amp; Peaks</h3>
          <span class="muted">${stats.totalGraphRated} graph units</span>
        </div>

        <div class="streak-analytics-layout">
          <div class="streak-bars-panel">
            <div class="streak-bar-item">
              <div class="streak-bar-header">
                <div style="min-width:0;">
                  <div class="streak-bar-label">Longest 9.0+ Streak</div>
                  <div class="streak-bar-sub" title="${esc(stats.maxStreak9Title)}">${esc(stats.maxStreak9Title || 'No 9.0+ streak yet')}</div>
                </div>
                <span class="streak-bar-val">${stats.maxStreak9} ep</span>
              </div>
              <div class="streak-bar-track">
                <div class="streak-bar-fill fill-tier1" style="width:${pct9}%"></div>
              </div>
            </div>

            <div class="streak-bar-item">
              <div class="streak-bar-header">
                <div style="min-width:0;">
                  <div class="streak-bar-label">Longest 9.5+ Streak</div>
                  <div class="streak-bar-sub" title="${esc(stats.maxStreak95Title)}">${esc(stats.maxStreak95Title || 'No 9.5+ streak yet')}</div>
                </div>
                <span class="streak-bar-val">${stats.maxStreak95} ep</span>
              </div>
              <div class="streak-bar-track">
                <div class="streak-bar-fill fill-tier2" style="width:${pct95}%"></div>
              </div>
            </div>

            <div class="streak-bar-item">
              <div class="streak-bar-header">
                <div style="min-width:0;">
                  <div class="streak-bar-label">Most 9.7+ Masterpieces</div>
                  <div class="streak-bar-sub" title="${esc(stats.most97Title)}">${esc(stats.most97Title || 'No 9.7+ episodes yet')}</div>
                </div>
                <span class="streak-bar-val">${stats.most97Count} ep</span>
              </div>
              <div class="streak-bar-track">
                <div class="streak-bar-fill fill-tier3" style="width:${pct97}%"></div>
              </div>
            </div>
          </div>

          <div class="streak-ring-panel">
            <div class="streak-ring-box">
              <svg class="streak-ring-svg" viewBox="0 0 82 82">
                <circle cx="41" cy="41" r="${ringRadius}" fill="none" stroke="#1e1e23" stroke-width="7" />
                <circle cx="41" cy="41" r="${ringRadius}" fill="none" stroke="#ffffff" stroke-width="7"
                        stroke-dasharray="${ringCircumference.toFixed(2)}"
                        stroke-dashoffset="${ringOffset.toFixed(2)}"
                        stroke-linecap="round" />
              </svg>
              <div class="streak-ring-center">
                <span class="streak-ring-pct">${highScoreRatio}%</span>
                <span class="streak-ring-sub">9.0+ Rate</span>
              </div>
            </div>

            <div class="streak-ring-meta">
              <div class="streak-ring-stat">
                <span>9.0+ Units</span>
                <strong>${stats.total9PlusUnits}</strong>
              </div>
              <div class="streak-ring-stat">
                <span>9.7+ Units</span>
                <strong>${stats.total97PlusUnits}</strong>
              </div>
              <div class="streak-ring-stat">
                <span>Total Rated</span>
                <strong>${stats.totalGraphRated}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="stats-equal-row">
      <div class="stats-card">
        <div class="stats-card-top">
          <div class="stats-card-head">
            <h3>Status Breakdown</h3>
            <span class="muted">${stats.completionRate}% Done</span>
          </div>
          <div class="segmented-bar-wrap">
            <div class="segmented-track">${segBarHtml}</div>
            <div class="status-legend-list">${statusRowsHtml}</div>
          </div>
        </div>
        <div class="stats-card-foot">
          <span>Tracks: ${stats.totalTracks}</span>
          <span>Rewatches: ${stats.totalRewatches}x</span>
        </div>
      </div>

      <div class="stats-card">
        <div class="stats-card-top">
          <div class="stats-card-head">
            <h3>Score Curve</h3>
            <span class="muted">Median ${stats.medianRating > 0 ? formatRatingDisplay(stats.medianRating) : '—'}</span>
          </div>
          ${buildScoreLineChartSvg(stats.ratingBuckets)}
        </div>
        <div class="stats-card-foot">
          <span>Rated: ${stats.ratedCount}</span>
          <span>Graph Avg: ${stats.graphAvgRating > 0 ? stats.graphAvgRating.toFixed(2) : '—'}</span>
        </div>
      </div>
    </div>

    <div class="stats-equal-row">
      <div class="stats-card">
        <div class="stats-card-top">
          <div class="stats-card-head">
            <h3>Time by Format</h3>
            <span class="muted">${stats.categoriesSorted.length} formats</span>
          </div>
          ${catBreakdownHtml}
        </div>
        <div class="stats-card-foot">
          <span>Total Duration</span>
          <span>${formatDurationMinutes(stats.totalMinutesSpent)}</span>
        </div>
      </div>

      <div class="stats-card">
        <div class="stats-card-top">
          <div class="stats-card-head">
            <h3>Units by Type</h3>
            <span class="muted">${unitEntries.length} types</span>
          </div>
          ${unitBarChartHtml}
        </div>
        <div class="stats-card-foot">
          <span>Includes Rewatches</span>
          <span>${stats.totalUnitsDone.toLocaleString()} total</span>
        </div>
      </div>
    </div>

    <div class="stats-equal-row">
      <div class="stats-card">
        <div class="stats-card-top">
          <div class="stats-card-head">
            <h3>Top Overall Entries</h3>
            <span class="muted">Top 5</span>
          </div>
          ${topRatedHtml}
        </div>
        <div class="stats-card-foot">
          <span>Entry Score</span>
          <span>Max 10</span>
        </div>
      </div>

      <div class="stats-card">
        <div class="stats-card-top">
          <div class="stats-card-head">
            <h3>Best Seasons / Arcs</h3>
            <span class="muted">Group Avg</span>
          </div>
          ${topSeasonsHtml}
        </div>
        <div class="stats-card-foot">
          <span>Full season rated</span>
          <span>Top 5</span>
        </div>
      </div>
    </div>

    <div class="stats-card full-span">
      <div class="stats-card-top">
        <div class="stats-card-head">
          <h3>Top Rated Episodes / Chapters</h3>
          <span class="muted">Peak Units</span>
        </div>
        ${topGraphHtml}
      </div>
    </div>
  `;
  refreshIcons();
};

// ==============================================================================
// 14. MEDIA ITEMS CRUD & VIRTUALIZED RENDERING
// ==============================================================================
async function loadItems(silent = false) {
  const container = document.getElementById('media-container');
  if (!silent && !hasLoadedItemsOnce && items.length === 0 && container) {
    container.className = '';
    container.innerHTML = `<div class="empty-state">Loading...</div>`;
  }

  const { data, error } = await db
    .from('media_logs')
    .select('id, title, category, media_subtype, status, progress, total_units, unit_label, rating, cover_url, metadata_json, updated_at');

  if (error) {
    if (container && !hasLoadedItemsOnce) {
      container.className = '';
      container.innerHTML = `<div class="empty-state">${esc(error.message)}</div>`;
    }
    return;
  }

  items = data || [];
  hasLoadedItemsOnce = true;
  document.getElementById('total-badge').textContent = items.length;
  renderHome();
  renderList();
  if (document.getElementById('page-stats')?.classList.contains('active')) {
    renderStats();
  }
}

function buildMediaItemCardHtml(item) {
  const tracks = getTracks(item);
  const mainSt = syncMainStatus(tracks);
  const stLabel = STATUS_LABELS[mainSt] || mainSt;
  const catsLabel = [...new Set(tracks.map(t => LABELS[t.subtype] || t.subtype))].join(' · ');
  const cover = item.cover_url || 'https://placehold.co/300x450/121215/52525b?text=+';
  const unitCompact = getCombinedCompactUnits(tracks);
  const hasRating = item.rating !== null && item.rating !== undefined && item.rating !== '' && !isNaN(Number(item.rating)) && Number(item.rating) > 0;
  const ratingText = hasRating ? formatRatingDisplay(item.rating) : '';
  const isSelected = batchMode && selectedBatchIds.has(String(item.id));
  const clickFn = batchMode ? `toggleBatchItem('${esc(item.id)}')` : `openDetailModal('${esc(item.id)}')`;

  if (viewMode === 'list') {
    const ratingChip = hasRating ? `<span class="unit-pill">${ratingText}</span>` : '';
    const checkHtml = batchMode
      ? `<span class="list-batch-check ${isSelected ? 'checked' : ''}"><i data-lucide="check"></i></span>`
      : '';
    return `
      <div class="list-item ${batchMode ? 'batch-mode-row' : ''} ${isSelected ? 'batch-selected' : ''}" onclick="${clickFn}">
        <div class="item-left">
          ${checkHtml}
          <img class="item-thumb" src="${esc(cover)}" alt="" loading="lazy">
          <div class="item-info">
            <div class="item-title">${esc(item.title)}</div>
            <div class="item-meta">${esc(catsLabel)} · ${esc(stLabel)}</div>
          </div>
        </div>
        <div style="display:flex; align-items:center; gap:6px;">
          ${ratingChip}
          <span class="unit-pill">${esc(unitCompact)}</span>
        </div>
      </div>`;
  }

  const batchBadgeHtml = batchMode
    ? `<span class="batch-check-badge ${isSelected ? 'checked' : ''}"><i data-lucide="check"></i></span>`
    : '';

  return `
    <div class="grid-card ${batchMode ? 'batch-mode-card' : ''} ${isSelected ? 'batch-selected' : ''}" onclick="${clickFn}">
      <div class="grid-cover">
        <img src="${esc(cover)}" alt="" loading="lazy">
        <span class="grid-badge">${esc(catsLabel)}</span>
        ${batchBadgeHtml}
        ${hasRating ? `<span class="grid-rating-tag">${ratingText}</span>` : ''}
      </div>
      <div class="grid-body">
        <div class="grid-title">${esc(item.title)}</div>
      </div>
    </div>`;
}

function appendNextMediaBatch() {
  const container = document.getElementById('media-container');
  if (!container || listRenderLimit >= currentFilteredItems.length) return;

  const nextSlice = currentFilteredItems.slice(listRenderLimit, listRenderLimit + LIST_BATCH_SIZE);
  listRenderLimit += nextSlice.length;
  container.insertAdjacentHTML('beforeend', nextSlice.map(buildMediaItemCardHtml).join(''));
  if (batchMode) refreshIcons();
}

window.renderList = function () {
  const container = document.getElementById('media-container');
  if (!container) return;

  const q = (document.getElementById('search-input')?.value || '').toLowerCase().trim();
  const minUnitsVal = filterState.minUnits !== '' ? Number(filterState.minUnits) : null;
  const maxUnitsVal = filterState.maxUnits !== '' ? Number(filterState.maxUnits) : null;

  const filtered = items.filter(item => {
    const tracks = getTracks(item);
    const mainSt = syncMainStatus(tracks);
    const r = Number(item.rating);
    const hasRating = item.rating !== null && item.rating !== undefined && item.rating !== '' && !isNaN(r) && r > 0;
    const unitsVal = getNumericTotalUnits(tracks);
    const groups = getRatingGroups(item);

    const matchStatus = filterState.status === 'all' || mainSt === filterState.status;
    const matchCat = filterState.cat === 'all' || tracks.some(t => t.subtype === filterState.cat);
    const matchQuery = !q || (item.title || '').toLowerCase().includes(q);

    let matchRating = true;
    if (filterState.rating === 'unrated') matchRating = !hasRating;
    else if (filterState.rating !== 'all') matchRating = hasRating && r >= Number(filterState.rating);

    let matchUnits = true;
    if (minUnitsVal !== null && !isNaN(minUnitsVal)) matchUnits = matchUnits && unitsVal >= minUnitsVal;
    if (maxUnitsVal !== null && !isNaN(maxUnitsVal)) matchUnits = matchUnits && unitsVal <= maxUnitsVal;

    let matchGraph = true;
    if (filterState.graph === 'has') {
      matchGraph = groups.length > 0;
    } else if (filterState.graph === 'none') {
      matchGraph = groups.length === 0;
    } else if (filterState.graph === 'completed') {
      matchGraph = groups.length > 0 && groups.every(g => g.scores.every(s => s !== null && s !== undefined));
    } else if (filterState.graph === 'incomplete') {
      matchGraph = groups.length > 0 && groups.some(g => g.scores.some(s => s === null || s === undefined));
    }

    return matchStatus && matchCat && matchQuery && matchRating && matchUnits && matchGraph;
  });

  const dirMult = sortState.dir === 'asc' ? 1 : -1;
  filtered.sort((a, b) => {
    if (sortState.by === 'title') {
      return (a.title || '').localeCompare(b.title || '') * dirMult;
    }
    if (sortState.by === 'updated') {
      const ta = new Date(a.updated_at || 0).getTime();
      const tb = new Date(b.updated_at || 0).getTime();
      return (ta - tb) * dirMult;
    }
    if (sortState.by === 'units') {
      const ua = getSortableUnitsValue(getTracks(a));
      const ub = getSortableUnitsValue(getTracks(b));
      if (ua !== ub) return (ua - ub) * dirMult;
      return (a.title || '').localeCompare(b.title || '');
    }
    const ra = Number(a.rating) || 0;
    const rb = Number(b.rating) || 0;
    if (ra !== rb) return (ra - rb) * dirMult;
    return (a.title || '').localeCompare(b.title || '');
  });

  currentFilteredItems = filtered;
  listRenderLimit = Math.min(LIST_BATCH_SIZE, filtered.length);

  if (!filtered.length) {
    container.className = '';
    container.innerHTML = `<div class="empty-state">No entries found.</div>`;
    return;
  }

  container.className = viewMode === 'grid' ? 'media-grid' : 'media-list';
  container.innerHTML = filtered.slice(0, listRenderLimit).map(buildMediaItemCardHtml).join('');
  if (batchMode) refreshIcons();
};

// ==============================================================================
// 15. ENTRY DETAIL MODAL & UNIFIED RATING GRAPH (SEASONS & WRAPPED)
// ==============================================================================
function getItemConsumedMinutes(item, tracks) {
  const multiplier = 1 + getRewatchCount(item);
  return tracks.reduce((sum, t) => {
    if (t.unit_label === 'Percent') return sum;
    const prog = (Number(t.progress) || 0) * multiplier;
    const mins = Number(t.mins_per_unit) || 0;
    return sum + (prog * mins);
  }, 0);
}

window.openDetailModal = function (id, initialTab = 'tracks') {
  const item = items.find(x => String(x.id) === String(id));
  if (!item) return;

  currentDetailItemId = item.id;
  currentDetailTab = initialTab === 'graph' ? 'graph' : 'tracks';
  if (currentGraphViewMode !== 'seasons' && currentGraphViewMode !== 'wrapped') {
    currentGraphViewMode = 'seasons';
  }
  renderDetailModalBody();

  document.getElementById('detail-modal').classList.add('active');
  syncScrollLock();
  refreshIcons();
};

window.switchDetailTab = function (tab) {
  currentDetailTab = tab;
  renderDetailModalBody();
  refreshIcons();
};

window.switchGraphViewMode = function (mode) {
  currentGraphViewMode = mode === 'wrapped' ? 'wrapped' : 'seasons';
  renderDetailModalBody();
  refreshIcons();
};

function buildGraphColorLegendHtml() {
  const tiers = Array.isArray(userPrefs.graphColors) && userPrefs.graphColors.length
    ? userPrefs.graphColors
    : GRAPH_PRESETS.mono;

  const itemsHtml = tiers.map(t => `
    <span class="sg-legend-item">
      <span class="sg-legend-swatch" style="background:${esc(t.bg)};"></span>
      <span>${esc(t.label)}</span>
    </span>
  `).join('');

  return `<div class="sg-legend-bar">${itemsHtml}</div>`;
}

// Mode 1: Grouped by Season
function buildSeriesGraphSeasonsHtml(groups) {
  return groups.map(g => {
    const valid = g.scores.filter(s => s !== null && !isNaN(s));
    const avg = valid.length ? (valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(2) : '—';

    const tilesHtml = g.units.map(u => {
      const tier = getRatingTier(u.score);
      const valText = u.score !== null ? formatRatingDisplay(u.score) : '—';
      return `
        <div class="sg-score-tile" style="background:${tier.bg}; color:${tier.fg};" title="${esc(g.label)} · ${esc(u.unit_name)}: ${valText}">
          <span class="sg-tile-corner">${esc(u.short_code)}</span>
          <span class="sg-tile-val">${valText}</span>
        </div>
      `;
    }).join('');

    return `
      <div class="sg-group-card">
        <div class="sg-group-head">
          <span class="sg-group-title">${esc(g.label)}</span>
          <span class="sg-group-avg">Avg ${avg}</span>
        </div>
        <div class="sg-unified-grid">${tilesHtml}</div>
      </div>
    `;
  }).join('');
}

// Mode 2: Wrapped (All episodes merged sequentially under "All Seasons")
function buildSeriesGraphWrappedHtml(groups) {
  const sequentialUnits = groups.flatMap(g =>
    g.units.map(u => ({
      ...u,
      groupLabel: g.label
    }))
  );

  const valid = sequentialUnits.map(u => u.score).filter(s => s !== null && !isNaN(s));
  const avg = valid.length ? (valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(2) : '—';
  const firstPrefix = groups[0]?.prefix || 'E';

  // Detect label based on group naming (e.g., "All Arcs" if groups are Arcs, otherwise "All Seasons")
  const allAreArcs = groups.length > 0 && groups.every(g => /^arc\b/i.test(g.label.trim()));
  const wrappedGroupTitle = allAreArcs ? 'All Arcs' : 'All Seasons';

  return `
    <div class="sg-group-card">
      <div class="sg-group-head">
        <span class="sg-group-title">${esc(wrappedGroupTitle)}</span>
        <span class="sg-group-avg">Avg ${avg}</span>
      </div>
      <div class="sg-unified-grid">
        ${sequentialUnits.map((u, idx) => {
          const tier = getRatingTier(u.score);
          const valText = u.score !== null ? formatRatingDisplay(u.score) : '—';
          return `
            <div class="sg-score-tile" style="background:${tier.bg}; color:${tier.fg};" title="${esc(u.groupLabel)} · ${esc(u.unit_name)}: ${valText}">
              <span class="sg-tile-corner">${esc(firstPrefix)}${idx + 1}</span>
              <span class="sg-tile-val">${valText}</span>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderDetailModalBody() {
  const item = items.find(x => String(x.id) === String(currentDetailItemId));
  if (!item) return;

  const tracks = getTracks(item);
  const groups = getRatingGroups(item);
  const hasGroups = groups.length > 0;
  const mainSt = syncMainStatus(tracks);
  const statusLabel = STATUS_LABELS[mainSt] || mainSt;
  const consumedMins = getItemConsumedMinutes(item, tracks);
  const durationLabel = formatDurationMinutes(consumedMins);

  const rwCount = getRewatchCount(item);
  const cover = item.cover_url || 'https://placehold.co/300x450/121215/52525b?text=+';
  const hasRating = item.rating !== null && item.rating !== undefined && item.rating !== '' && !isNaN(Number(item.rating)) && Number(item.rating) > 0;
  const ratingText = hasRating ? formatRatingDisplay(item.rating) : '—';
  const unitCompact = getCombinedCompactUnits(tracks);

  const subTabsHtml = `
    <div class="sub-tabs-bar">
      <button type="button" class="sub-tab-btn ${currentDetailTab === 'tracks' ? 'active' : ''}" onclick="switchDetailTab('tracks')">
        <i data-lucide="layers"></i>
        <span>Entries</span>
      </button>
      <button type="button" class="sub-tab-btn ${currentDetailTab === 'graph' ? 'active' : ''}" onclick="switchDetailTab('graph')">
        <i data-lucide="grid"></i>
        <span>Graph</span>
      </button>
    </div>
  `;

  let bodyPanelHtml = '';
  if (currentDetailTab === 'graph') {
    if (!hasGroups) {
      bodyPanelHtml = `<div class="empty-state">No graph data.</div>`;
    } else {
      const allScores = groups.flatMap(g => g.scores).filter(s => s !== null && !isNaN(s));
      const overallGraphAvg = allScores.length
        ? (allScores.reduce((a, b) => a + b, 0) / allScores.length).toFixed(2)
        : '—';

      const graphContentHtml = currentGraphViewMode === 'wrapped'
        ? buildSeriesGraphWrappedHtml(groups)
        : buildSeriesGraphSeasonsHtml(groups);

      bodyPanelHtml = `
        <div class="detail-tracks-list">
          <div class="graph-mode-bar">
            <span class="muted">${groups.length} group${groups.length > 1 ? 's' : ''} · Avg ${overallGraphAvg}</span>
            <div class="graph-mode-pills">
              <button type="button" class="graph-mode-btn ${currentGraphViewMode === 'seasons' ? 'active' : ''}" onclick="switchGraphViewMode('seasons')">Seasons</button>
              <button type="button" class="graph-mode-btn ${currentGraphViewMode === 'wrapped' ? 'active' : ''}" onclick="switchGraphViewMode('wrapped')">Wrapped</button>
            </div>
          </div>
          ${buildGraphColorLegendHtml()}
          ${graphContentHtml}
        </div>
      `;
    }
  } else {
    bodyPanelHtml = `
      <div class="detail-tracks-list">
        ${tracks.map(t => {
          const catLabel = LABELS[t.subtype] || t.subtype;
          const stLabel = STATUS_LABELS[t.status] || t.status;
          const isUnknownTotal = t.total_units <= 0 && t.unit_label !== 'Percent';
          const countLabel = t.unit_label === 'Percent'
            ? `${t.progress}%`
            : `${t.progress} / ${t.total_units > 0 ? t.total_units : '?'} ${t.unit_label}`;
          const pct = t.unit_label === 'Percent'
            ? Math.min(100, Math.max(0, t.progress))
            : (t.total_units > 0 ? Math.min(100, Math.max(0, Math.round((t.progress / t.total_units) * 100))) : (t.progress > 0 ? 55 : 0));

          const dateParts = [];
          if (t.started_at) dateParts.push(`Started ${formatShortDate(t.started_at)}`);
          if (t.finished_at) dateParts.push(`Finished ${formatShortDate(t.finished_at)}`);
          const datesHtml = dateParts.length
            ? `<div class="detail-track-dates">${dateParts.map(d => `<span>${esc(d)}</span>`).join('')}</div>`
            : '';

          return `
            <div class="detail-track-card">
              <div class="detail-track-top">
                <div>
                  <span class="detail-track-cat">${esc(catLabel)}</span>
                  <span class="detail-track-status">· ${esc(stLabel)}</span>
                </div>
                <span class="detail-track-count">${esc(countLabel)}</span>
              </div>
              <div class="progress-track-bar">
                <div class="progress-track-fill ${isUnknownTotal ? 'unknown-total' : ''}" style="width:${pct}%"></div>
              </div>
              ${datesHtml}
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  const rewatchChipHtml = rwCount > 0 ? `
    <div class="detail-meta-chip" title="Rewatch Count">
      <i data-lucide="repeat"></i>
      <span>${rwCount}x</span>
    </div>
  ` : '';

  document.getElementById('detail-body').innerHTML = `
    <div class="detail-hero">
      <img class="detail-cover" src="${esc(cover)}" alt="">
      <div class="detail-info">
        <div class="detail-title">${esc(item.title)}</div>
        <div class="detail-meta-pills">
          <div class="detail-meta-chip" title="Status">
            <i data-lucide="activity"></i>
            <span>${esc(statusLabel)}</span>
          </div>
          <div class="detail-meta-chip" title="Rating">
            <i data-lucide="star"></i>
            <span>${esc(ratingText)}</span>
          </div>
          <div class="detail-meta-chip" title="Units">
            <i data-lucide="layers"></i>
            <span>${esc(unitCompact)}</span>
          </div>
          <div class="detail-meta-chip" title="Time Spent">
            <i data-lucide="clock"></i>
            <span>${esc(durationLabel)}</span>
          </div>
          ${rewatchChipHtml}
        </div>
      </div>
    </div>

    ${subTabsHtml}
    ${bodyPanelHtml}
  `;

  const footer = document.getElementById('detail-footer');
  if (isAdmin) {
    footer.style.display = 'flex';
    footer.innerHTML = `
      <button type="button" class="btn btn-primary btn-sm" onclick="closeDetailModal(); openModal('${esc(item.id)}')">
        <i data-lucide="pencil"></i>
        <span>Edit</span>
      </button>
    `;
  } else {
    footer.style.display = 'none';
    footer.innerHTML = '';
  }
}

window.closeDetailModal = function () {
  document.getElementById('detail-modal').classList.remove('active');
  currentDetailItemId = null;
  syncScrollLock();
};

// ==============================================================================
// 16. ENTRY MODAL, SUB-TABS & RATING GRAPH EDITOR
// ==============================================================================
window.switchEditSubTab = function (tab) {
  document.querySelectorAll('#entry-modal .sub-tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.edittab === tab);
  });
  const tracksPanel = document.getElementById('edit-panel-tracks');
  const ratingsPanel = document.getElementById('edit-panel-ratings');
  if (tracksPanel) tracksPanel.style.display = tab === 'tracks' ? 'flex' : 'none';
  if (ratingsPanel) ratingsPanel.style.display = tab === 'ratings' ? 'flex' : 'none';
  refreshIcons();
};

function makeCustomSelectHtml(uid, options, selectedVal, onChangeCode, extraTriggerClass = '') {
  const optsHtml = options.map(o => `<div class="c-opt ${o.val === selectedVal ? 'active' : ''}" data-val="${esc(o.val)}" onclick="pickCSelect('${uid}', '${esc(o.val)}', function(){ ${onChangeCode} }, '${esc(o.label)}')">${esc(o.label)}</div>`).join('');
  const currentObj = options.find(o => o.val === selectedVal) || options[0];
  return `
    <div class="c-select" data-cselect="${uid}">
      <input type="hidden" class="val-holder" value="${esc(currentObj.val)}">
      <button type="button" class="c-trigger ${extraTriggerClass}" onclick="toggleCSelect('${uid}', event)">
        <span id="label-${uid}">${esc(currentObj.label)}</span>
        <i data-lucide="chevron-down"></i>
      </button>
      <div class="c-menu scrollable">${optsHtml}</div>
    </div>`;
}

function createTrackRow(t = {}) {
  const uid = 'tr_' + Math.random().toString(36).slice(2, 8);
  const sub = t.subtype || 'anime';
  const st = t.status || 'ongoing';
  const prog = t.progress ?? 0;
  const tot = t.total_units ?? 0;
  const uLabel = t.unit_label || DEFAULT_UNITS[sub] || 'Episode';
  const startedAt = t.started_at || '';
  const finishedAt = t.finished_at || '';
  const defaultDur = userPrefs.formatDurations[sub] ?? DEFAULT_FORMAT_DURATIONS[sub] ?? 24;
  const minsPerUnit = t.mins_per_unit !== undefined && t.mins_per_unit !== '' ? t.mins_per_unit : defaultDur;

  const catOptions = Object.entries(LABELS).map(([k, v]) => ({ val: k, label: v }));
  const stOptions = Object.entries(STATUS_LABELS).map(([k, v]) => ({ val: k, label: v }));
  const unitOptions = UNIT_OPTIONS.map(u => ({ val: u, label: u }));

  const row = document.createElement('div');
  row.className = 'track-card';
  row.innerHTML = `
    <div class="track-row-1">
      <div class="tr-cat">${makeCustomSelectHtml(uid + '_cat', catOptions, sub, `onTrackCatChange('${uid}')`)}</div>
      <div class="tr-st">${makeCustomSelectHtml(uid + '_st', stOptions, st, `onTrackStatusChange('${uid}')`)}</div>
      <button type="button" class="btn-del-track" onclick="removeTrackRow(this)"><i data-lucide="trash-2"></i></button>
    </div>
    <div class="track-row-2-triple">
      <div class="mini-field">
        <span>Progress</span>
        <div class="ratio-box">
          <input type="number" step="any" class="tr-prog" min="0" value="${prog}" oninput="onTrackProgInput(this)">
          <span style="color:var(--muted)">/</span>
          <input type="number" step="any" class="tr-tot" min="0" value="${tot}" oninput="onTrackTotInput(this)">
        </div>
      </div>
      <div class="mini-field">
        <span>Unit</span>
        <div class="tr-unit">${makeCustomSelectHtml(uid + '_unit', unitOptions, uLabel, `onTrackUnitChange('${uid}')`, 'open-up-force')}</div>
      </div>
      <div class="mini-field">
        <span>Mins / Unit</span>
        <input type="number" step="0.5" min="0" class="input tr-mins" value="${minsPerUnit}">
      </div>
    </div>
    <div class="track-row-3-dates">
      <div class="mini-field">
        <span>Start Date</span>
        <input type="date" class="input tr-start" value="${esc(startedAt)}">
      </div>
      <div class="mini-field">
        <span>Finish Date</span>
        <input type="date" class="input tr-finish" value="${esc(finishedAt)}">
      </div>
    </div>`;
  return row;
}

window.onTrackCatChange = function (uid) {
  const catWrap = document.querySelector(`.c-select[data-cselect="${uid}_cat"]`);
  const card = catWrap.closest('.track-card');
  const sub = catWrap.querySelector('.val-holder').value;
  const defUnit = DEFAULT_UNITS[sub] || 'Episode';
  pickCSelect(`${uid}_unit`, defUnit, null, defUnit);
  const minsInp = card.querySelector('.tr-mins');
  if (minsInp) minsInp.value = userPrefs.formatDurations[sub] ?? DEFAULT_FORMAT_DURATIONS[sub] ?? 24;
  if (defUnit === 'Percent') card.querySelector('.tr-tot').value = 100;
};

window.onTrackUnitChange = function (uid) {
  const unitWrap = document.querySelector(`.c-select[data-cselect="${uid}_unit"]`);
  const card = unitWrap.closest('.track-card');
  if (unitWrap.querySelector('.val-holder').value === 'Percent') card.querySelector('.tr-tot').value = 100;
};

window.onTrackStatusChange = function (uid) {
  const stWrap = document.querySelector(`.c-select[data-cselect="${uid}_st"]`);
  const card = stWrap.closest('.track-card');
  const statusVal = stWrap.querySelector('.val-holder').value;
  const tot = Number(card.querySelector('.tr-tot').value) || 0;
  if (statusVal === 'completed' && tot > 0) card.querySelector('.tr-prog').value = tot;
};

window.onTrackProgInput = function (el) {
  const card = el.closest('.track-card');
  const prog = Number(el.value) || 0;
  const tot = Number(card.querySelector('.tr-tot').value) || 0;
  const stUid = card.querySelector('.tr-st .c-select').dataset.cselect;
  if (tot > 0 && prog >= tot) {
    el.value = tot;
    pickCSelect(stUid, 'completed', null, 'Completed');
  }
};

window.onTrackTotInput = function (el) {
  const card = el.closest('.track-card');
  const tot = Number(el.value) || 0;
  const progInp = card.querySelector('.tr-prog');
  const stUid = card.querySelector('.tr-st .c-select').dataset.cselect;
  if (tot > 0 && (Number(progInp.value) || 0) >= tot) {
    progInp.value = tot;
    pickCSelect(stUid, 'completed', null, 'Completed');
  }
};

window.addTrackRow = function (t = {}) {
  document.getElementById('tracks-container').appendChild(createTrackRow(t));
  refreshIcons();
};

window.removeTrackRow = function (btn) {
  const box = document.getElementById('tracks-container');
  if (box.children.length > 1) btn.closest('.track-card').remove();
};

function createRatingGroupEditorRow(g = {}) {
  const container = document.getElementById('rating-groups-container');
  const nextIndex = container.children.length + 1;
  const uid = 'rg_' + Math.random().toString(36).slice(2, 8);
  const label = g.label || `Season ${nextIndex}`;
  const unitType = g.unit_type || 'Episode';
  const total = Math.max(1, Number(g.total) || 12);
  const existingScores = Array.isArray(g.scores) ? g.scores : [];

  const unitOpts = UNIT_OPTIONS.filter(u => u !== 'Percent').map(u => ({ val: u, label: u }));
  const card = document.createElement('div');
  card.className = 'sg-group-card';
  card.innerHTML = `
    <div class="sg-edit-header-full">
      <input type="text" class="input sg-g-label" value="${esc(label)}">
      <div class="sg-g-unit">${makeCustomSelectHtml(uid + '_unit', unitOpts, unitType, `rebuildGroupCells(this)`)}</div>
      <input type="number" class="input sg-g-total" min="1" max="500" value="${total}" oninput="rebuildGroupCells(this)">
      <div class="reorder-pair">
        <button type="button" class="btn-move btn-move-up" onclick="moveRatingGroupRow(this, -1)"><i data-lucide="chevron-up"></i></button>
        <button type="button" class="btn-move btn-move-down" onclick="moveRatingGroupRow(this, 1)"><i data-lucide="chevron-down"></i></button>
        <button type="button" class="btn-del-track" onclick="removeRatingGroupRow(this)"><i data-lucide="trash-2"></i></button>
      </div>
    </div>
    <div class="sg-edit-cells-grid"></div>`;

  container.appendChild(card);
  renderGroupScoreCells(card, total, existingScores, unitType);
  updateGroupMoveButtons();
}

window.moveRatingGroupRow = function (btn, dir) {
  const card = btn.closest('.sg-group-card');
  const container = document.getElementById('rating-groups-container');
  if (!card || !container) return;
  if (dir === -1 && card.previousElementSibling) {
    container.insertBefore(card, card.previousElementSibling);
  } else if (dir === 1 && card.nextElementSibling) {
    container.insertBefore(card.nextElementSibling, card);
  }
  updateGroupMoveButtons();
};

window.removeRatingGroupRow = function (btn) {
  btn.closest('.sg-group-card')?.remove();
  updateGroupMoveButtons();
};

function updateGroupMoveButtons() {
  const cards = [...document.querySelectorAll('#rating-groups-container .sg-group-card')];
  cards.forEach((c, idx) => {
    const up = c.querySelector('.btn-move-up');
    const down = c.querySelector('.btn-move-down');
    if (up) up.disabled = idx === 0;
    if (down) down.disabled = idx === cards.length - 1;
  });
}

function renderGroupScoreCells(card, total, scoresArray = [], unitType = 'Episode') {
  const grid = card.querySelector('.sg-edit-cells-grid');
  const count = Math.min(500, Math.max(1, Number(total) || 1));
  const prefix = getUnitPrefix(unitType);

  grid.innerHTML = Array.from({ length: count }, (_, idx) => {
    const rawVal = scoresArray[idx];
    const hasVal = rawVal !== null && rawVal !== undefined && rawVal !== '' && !isNaN(Number(rawVal));
    const displayVal = hasVal ? formatRatingDisplay(rawVal) : '';
    const tier = getRatingTier(hasVal ? Number(rawVal) : null);
    return `
      <div class="sg-edit-cell" style="background:${tier.bg}; color:${tier.fg};">
        <span class="sg-edit-cell-lbl">${esc(prefix)}${idx + 1}</span>
        <input type="number" step="0.1" min="0" max="10" placeholder="—" value="${displayVal}"
               oninput="onGraphScoreCellInput(this)" onblur="formatDecimalInput(this); onGraphScoreCellInput(this)">
      </div>`;
  }).join('');
}

window.onGraphScoreCellInput = function (inp) {
  const cell = inp.closest('.sg-edit-cell');
  const raw = inp.value.trim();
  const tier = getRatingTier(raw === '' ? null : Number(raw));
  cell.style.background = tier.bg;
  cell.style.color = tier.fg;
};

window.rebuildGroupCells = function (el) {
  const card = el.closest('.sg-group-card');
  const total = Math.min(500, Math.max(1, Number(card.querySelector('.sg-g-total').value) || 1));
  const unitType = card.querySelector('.sg-g-unit .val-holder')?.value || 'Episode';
  const currentInputs = [...card.querySelectorAll('.sg-edit-cells-grid input')].map(i => i.value.trim());
  renderGroupScoreCells(card, total, currentInputs, unitType);
};

window.addRatingGroup = function (g = {}) {
  createRatingGroupEditorRow(g);
  refreshIcons();
};

window.autoCalcRatingFromGraph = function () {
  const inputs = [...document.querySelectorAll('#rating-groups-container .sg-edit-cells-grid input')];
  const validScores = inputs.map(i => i.value.trim()).filter(v => v !== '' && !isNaN(Number(v))).map(Number);
  if (!validScores.length) return showToast('No scores entered', 'alert-circle');
  const avg = validScores.reduce((a, b) => a + b, 0) / validScores.length;
  const formatted = formatRatingDisplay(avg);
  document.getElementById('f-rating').value = formatted;
  showToast(`Mean ${formatted}`, 'calculator');
};

window.openModal = function (id = null) {
  if (!isAdmin) return showToast('Admin required', 'lock');

  document.getElementById('entry-form').reset();
  document.getElementById('edit-id').value = '';
  document.getElementById('f-rewatch').value = '0';
  document.getElementById('api-query').value = '';
  document.getElementById('api-results').style.display = 'none';
  document.getElementById('tracks-container').innerHTML = '';
  document.getElementById('rating-groups-container').innerHTML = '';
  pickCSelect('apiSource', 'anilist_anime', null, 'AniList Anime');
  switchEditSubTab('tracks');
  closeEntryContextCascade();

  const ctxWrap = document.getElementById('entry-context-wrap');

  if (id) {
    const item = items.find(x => String(x.id) === String(id));
    if (!item) return;
    document.getElementById('modal-title').textContent = 'Edit Entry';
    ctxWrap.style.display = 'block';
    document.getElementById('edit-id').value = item.id;
    document.getElementById('f-title').value = item.title;
    document.getElementById('f-rating').value = (item.rating !== null && item.rating !== undefined && item.rating !== '') ? formatRatingDisplay(item.rating) : '';
    document.getElementById('f-rewatch').value = getRewatchCount(item);

    const coverUrl = item.cover_url || '';
    document.getElementById('f-cover').value = coverUrl;
    syncPreviewElement('f-cover-preview', coverUrl);

    getTracks(item).forEach(t => addTrackRow(t));
    getRatingGroups(item).forEach(g => createRatingGroupEditorRow(g));
  } else {
    document.getElementById('modal-title').textContent = 'New Entry';
    ctxWrap.style.display = 'none';
    syncPreviewElement('f-cover-preview', '');
    addTrackRow({ subtype: 'anime', status: 'ongoing', progress: 0, total_units: 0, unit_label: 'Episode' });
  }

  document.getElementById('entry-modal').classList.add('active');
  syncScrollLock();
  refreshIcons();
};

window.closeModal = function () {
  closeEntryContextCascade();
  document.getElementById('entry-modal').classList.remove('active');
  syncScrollLock();
};

window.handleSave = async function (e) {
  e.preventDefault();
  if (!isAdmin) return showToast('Admin required', 'lock');

  const id = document.getElementById('edit-id').value;
  const oldItem = id ? items.find(x => String(x.id) === String(id)) : null;
  const oldCoverUrl = oldItem?.cover_url || '';

  const tracks = [];
  document.querySelectorAll('#tracks-container .track-card').forEach(card => {
    const sub = card.querySelector('.tr-cat .val-holder').value;
    const st = card.querySelector('.tr-st .val-holder').value;
    const prog = Number(card.querySelector('.tr-prog').value) || 0;
    const tot = Number(card.querySelector('.tr-tot').value) || 0;
    const unit = card.querySelector('.tr-unit .val-holder').value;
    const minsRaw = card.querySelector('.tr-mins')?.value;
    const minsPerUnit = minsRaw !== undefined && minsRaw !== '' ? Number(minsRaw) : (userPrefs.formatDurations[sub] ?? DEFAULT_FORMAT_DURATIONS[sub] ?? 24);
    const startedAt = card.querySelector('.tr-start')?.value || '';
    const finishedAt = card.querySelector('.tr-finish')?.value || '';
    tracks.push({
      subtype: sub,
      status: st,
      progress: prog,
      total_units: tot,
      unit_label: unit,
      started_at: startedAt,
      finished_at: finishedAt,
      mins_per_unit: minsPerUnit
    });
  });

  const ratingGroups = [];
  document.querySelectorAll('#rating-groups-container .sg-group-card').forEach((card, idx) => {
    const label = card.querySelector('.sg-g-label').value.trim() || `Season ${idx + 1}`;
    const unitType = card.querySelector('.sg-g-unit .val-holder')?.value || 'Episode';
    const total = Math.min(500, Math.max(1, Number(card.querySelector('.sg-g-total').value) || 1));
    const scores = [...card.querySelectorAll('.sg-edit-cells-grid input')].slice(0, total).map(inp => {
      const v = inp.value.trim();
      return v === '' || isNaN(Number(v)) ? null : Number(v);
    });
    ratingGroups.push({ label, unit_type: unitType, total, scores });
  });

  const primary = tracks[0];
  const ratingRaw = document.getElementById('f-rating').value;
  const rewatchRaw = Math.max(0, Math.floor(Number(document.getElementById('f-rewatch').value) || 0));
  const newCoverUrl = document.getElementById('f-cover').value.trim();

  const payload = {
    title: document.getElementById('f-title').value.trim(),
    category: BASE_CAT_MAP[primary.subtype] || 'anime',
    media_subtype: primary.subtype,
    status: syncMainStatus(tracks),
    progress: primary.progress,
    total_units: primary.total_units,
    unit_label: primary.unit_label,
    rating: ratingRaw !== '' ? Number(ratingRaw) : null,
    cover_url: newCoverUrl,
    metadata_json: {
      ...(oldItem?.metadata_json || {}),
      rewatch: rewatchRaw,
      tracks,
      rating_groups: ratingGroups
    },
    updated_at: new Date().toISOString()
  };

  const res = id
    ? await db.from('media_logs').update(payload).eq('id', id)
    : await db.from('media_logs').insert([payload]);

  if (res.error) return showToast(res.error.message, 'alert-circle');

  if (oldCoverUrl && oldCoverUrl !== newCoverUrl) {
    await deleteStorageFilesByUrls([oldCoverUrl]);
  }

  closeModal();
  await loadItems(true);
  showToast('Saved');
};

window.handleDelete = async function () {
  if (!isAdmin) return;
  const id = document.getElementById('edit-id').value;
  if (!id) return;

  const targetItem = items.find(x => String(x.id) === String(id));
  const coverToDelete = targetItem?.cover_url || '';

  const { error } = await db.from('media_logs').delete().eq('id', id);
  if (error) return showToast(error.message, 'alert-circle');

  if (coverToDelete) await deleteStorageFilesByUrls([coverToDelete]);

  closeModal();
  await loadItems(true);
  showToast('Deleted', 'trash-2');
};

// ==============================================================================
// 17. RICH NOTES / FEED (FORMATTING, IMAGES, @MEDIA & @GRAPH TAGS)
// ==============================================================================
function stripHtmlTags(html) {
  const tmp = document.createElement('div');
  tmp.innerHTML = html || '';
  return tmp.textContent || tmp.innerText || '';
}

function sanitizeNoteHtml(rawHtml) {
  const container = document.createElement('div');
  container.innerHTML = rawHtml || '';

  container.querySelectorAll('script, style, iframe, object, embed, link, meta').forEach(el => el.remove());

  container.querySelectorAll('*').forEach(el => {
    [...el.attributes].forEach(attr => {
      const name = attr.name.toLowerCase();
      const val = attr.value || '';
      if (name.startsWith('on') || val.trim().toLowerCase().startsWith('javascript:')) {
        el.removeAttribute(attr.name);
      }
    });
  });

  return container.innerHTML.trim();
}

window.execNoteCmd = function (cmd, val = null) {
  const editor = document.getElementById('note-rich-editor');
  if (!editor) return;
  editor.focus();
  document.execCommand(cmd, false, val);
};

window.insertNoteQuote = function () {
  const editor = document.getElementById('note-rich-editor');
  if (!editor) return;
  editor.focus();
  document.execCommand('formatBlock', false, 'blockquote');
};

window.openNoteImageUrlPrompt = function () {
  openUrlModal(null, null, 'Insert Image URL', 'note_image');
};

window.insertImageIntoNoteEditor = function (url) {
  const editor = document.getElementById('note-rich-editor');
  if (!editor || !url) return;
  editor.focus();
  const imgHtml = `<img src="${esc(url)}" class="note-embedded-img" alt=""><div><br></div>`;
  document.execCommand('insertHTML', false, imgHtml);
};

window.uploadNoteImageFile = async function (inputEl) {
  if (!isAdmin) {
    inputEl.value = '';
    return showToast('Admin required', 'lock');
  }
  const file = inputEl.files?.[0];
  if (!file) return;
  showToast('Uploading...', 'image');
  try {
    const url = await processSingleFileUpload(file, 'notes');
    insertImageIntoNoteEditor(url);
    showToast('Inserted', 'check');
  } catch (err) {
    showToast(err.message, 'alert-circle');
  } finally {
    inputEl.value = '';
  }
};

window.triggerNoteMentionManual = function (e) {
  if (e) e.stopPropagation();
  const menu = document.getElementById('note-mention-menu');
  if (!menu) return;
  const willOpen = menu.style.display === 'none' || !menu.style.display;
  if (!willOpen) {
    menu.style.display = 'none';
    return;
  }
  renderNoteMentionOptions('');
  menu.style.display = 'block';
};

window.handleNoteEditorInput = function () {
  const sel = window.getSelection();
  const menu = document.getElementById('note-mention-menu');
  if (!sel || !sel.rangeCount || !menu) return;
  const node = sel.anchorNode;
  if (node && node.nodeType === Node.TEXT_NODE) {
    const textBefore = node.textContent.slice(0, sel.anchorOffset);
    const match = textBefore.match(/(?:^|\s)@([^\s@]*)$/);
    if (match) {
      renderNoteMentionOptions(match[1]);
      menu.style.display = 'block';
      return;
    }
  }
  menu.style.display = 'none';
};

window.handleNoteEditorKeydown = function (e) {
  if (e.key === 'Escape') {
    const menu = document.getElementById('note-mention-menu');
    if (menu) menu.style.display = 'none';
  }
};

function renderNoteMentionOptions(filterText = '') {
  const menu = document.getElementById('note-mention-menu');
  if (!menu) return;
  const q = filterText.toLowerCase().trim();
  const matches = items.filter(it => !q || (it.title || '').toLowerCase().includes(q)).slice(0, 14);

  if (!matches.length) {
    menu.innerHTML = `<div class="muted" style="padding:8px 10px;">No entries found</div>`;
    return;
  }

  menu.innerHTML = matches.map(it => {
    const hasGraph = getRatingGroups(it).length > 0;
    return `
      <div class="note-mention-opt">
        <span style="font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${esc(it.title)}</span>
        <div style="display:flex; gap:4px; flex-shrink:0;">
          <button type="button" class="btn btn-ghost btn-xs" onclick="insertNoteMediaChip('${esc(it.id)}', 'detail')">@Entry</button>
          ${hasGraph ? `<button type="button" class="btn btn-ghost btn-xs" onclick="insertNoteMediaChip('${esc(it.id)}', 'graph')">@Graph</button>` : ''}
        </div>
      </div>
    `;
  }).join('');
}

window.insertNoteMediaChip = function (itemId, targetTab = 'detail') {
  const item = items.find(x => String(x.id) === String(itemId));
  const editor = document.getElementById('note-rich-editor');
  const menu = document.getElementById('note-mention-menu');
  if (menu) menu.style.display = 'none';
  if (!item || !editor) return;

  editor.focus();
  const sel = window.getSelection();
  if (sel && sel.rangeCount) {
    const node = sel.anchorNode;
    if (node && node.nodeType === Node.TEXT_NODE) {
      const textBefore = node.textContent.slice(0, sel.anchorOffset);
      const match = textBefore.match(/(?:^|\s)(@[^\s@]*)$/);
      if (match) {
        const range = document.createRange();
        range.setStart(node, sel.anchorOffset - match[1].length);
        range.setEnd(node, sel.anchorOffset);
        range.deleteContents();
      }
    }
  }

  const isGraph = targetTab === 'graph';
  const label = isGraph ? `@${item.title} · Graph` : `@${item.title}`;
  const chipHtml = `&nbsp;<span class="note-tag-chip ${isGraph ? 'is-graph' : ''}" contenteditable="false" data-media-id="${esc(item.id)}" data-tag-tab="${esc(targetTab)}">${esc(label)}</span>&nbsp;`;
  document.execCommand('insertHTML', false, chipHtml);
};

window.handleNoteTagClick = function (e) {
  const chip = e.target.closest('.note-tag-chip');
  if (!chip) return;
  e.preventDefault();
  e.stopPropagation();
  const mediaId = chip.dataset.mediaId;
  const tab = chip.dataset.tagTab === 'graph' ? 'graph' : 'tracks';
  if (mediaId) {
    openDetailModal(mediaId, tab);
  }
};

async function loadNotes(silent = false) {
  const container = document.getElementById('notes-container');
  if (!silent && notes.length === 0 && container) {
    container.innerHTML = `<div class="empty-state">Loading...</div>`;
  }

  const { data, error } = await db
    .from('notes')
    .select('id, content, created_at, updated_at')
    .order('created_at', { ascending: false });

  if (error) {
    notes = isAdmin ? safeJsonGet('ml_notes', []) : [];
    renderHome();
    renderNotes();
    return;
  }

  notes = data || [];
  if (isAdmin) safeJsonSet('ml_notes', notes);
  renderHome();
  renderNotes();
}

window.renderNotes = function () {
  const container = document.getElementById('notes-container');
  if (!container) return;

  const q = (document.getElementById('note-search')?.value || '').toLowerCase().trim();
  const filteredNotes = q
    ? notes.filter(n => stripHtmlTags(n.content).toLowerCase().includes(q))
    : notes;

  if (!filteredNotes.length) {
    container.innerHTML = `<div class="empty-state">No notes yet.</div>`;
    return;
  }

  const avatar = profile.avatar || 'https://placehold.co/120x120/121215/52525b?text=+';
  const name = profile.name || 'Archive';

  container.innerHTML = filteredNotes.map(note => {
    const cleanHtml = sanitizeNoteHtml(note.content);
    const adminBtns = isAdmin ? `
      <div class="btn-row">
        <button type="button" class="btn btn-ghost btn-xs" onclick="openNoteModal('${esc(note.id)}')"><i data-lucide="pencil"></i></button>
        <button type="button" class="btn btn-ghost btn-xs" onclick="deleteNote('${esc(note.id)}')"><i data-lucide="trash-2"></i></button>
      </div>` : '';

    return `
      <article class="post-card">
        <div class="post-header">
          <div class="post-author">
            <img class="post-avatar" src="${esc(avatar)}" alt="">
            <div>
              <div class="post-author-name">${esc(name)}</div>
              <div class="post-date">${esc(formatPostDate(note.created_at || note.updated_at))}</div>
            </div>
          </div>
          ${adminBtns}
        </div>
        <div class="post-content" onclick="handleNoteTagClick(event)">${cleanHtml}</div>
      </article>`;
  }).join('');
  refreshIcons();
};

window.openNoteModal = function (id = null) {
  if (!isAdmin) return showToast('Admin required', 'lock');
  document.getElementById('note-id').value = '';
  const editor = document.getElementById('note-rich-editor');
  const menu = document.getElementById('note-mention-menu');
  const delBtn = document.getElementById('btn-delete-note');
  if (menu) menu.style.display = 'none';

  if (id) {
    const n = notes.find(x => String(x.id) === String(id));
    if (!n) return;
    document.getElementById('note-modal-title').textContent = 'Edit Note';
    document.getElementById('note-id').value = n.id;
    editor.innerHTML = sanitizeNoteHtml(n.content);
    if (delBtn) delBtn.style.display = 'inline-flex';
  } else {
    document.getElementById('note-modal-title').textContent = 'New Note';
    editor.innerHTML = '';
    if (delBtn) delBtn.style.display = 'none';
  }

  document.getElementById('note-modal').classList.add('active');
  syncScrollLock();
  refreshIcons();
  setTimeout(() => editor.focus(), 40);
};

window.closeNoteModal = function () {
  document.getElementById('note-modal').classList.remove('active');
  syncScrollLock();
};

window.saveNote = async function (e) {
  e.preventDefault();
  if (!isAdmin) return showToast('Admin required', 'lock');

  const id = document.getElementById('note-id').value;
  const editor = document.getElementById('note-rich-editor');
  const content = sanitizeNoteHtml(editor.innerHTML);
  const plain = stripHtmlTags(content).trim();
  const hasImg = Boolean(editor.querySelector('img'));

  if (!plain && !hasImg) return showToast('Write something first', 'alert-circle');

  const now = new Date().toISOString();
  const res = id
    ? await db.from('notes').update({ content, updated_at: now }).eq('id', id)
    : await db.from('notes').insert([{ content, created_at: now, updated_at: now }]);

  if (res.error) return showToast(res.error.message, 'alert-circle');
  closeNoteModal();
  await loadNotes(true);
  showToast('Published');
};

window.deleteNote = async function (id = null) {
  if (!isAdmin) return;
  const targetId = id || document.getElementById('note-id')?.value;
  if (!targetId) return;

  const targetNote = notes.find(n => String(n.id) === String(targetId));
  if (targetNote) {
    const tmp = document.createElement('div');
    tmp.innerHTML = targetNote.content || '';
    const imgUrls = [...tmp.querySelectorAll('img')].map(img => img.src).filter(Boolean);
    if (imgUrls.length) await deleteStorageFilesByUrls(imgUrls);
  }

  const { error } = await db.from('notes').delete().eq('id', targetId);
  if (error) return showToast(error.message, 'alert-circle');
  closeNoteModal();
  await loadNotes(true);
  showToast('Deleted', 'trash-2');
};

// ==============================================================================
// 18. METADATA SEARCH (ANILIST, TVMAZE, OPENLIBRARY, VNDB)
// ==============================================================================
window.quickSearch = async function () {
  if (!isAdmin) return;
  const q = document.getElementById('api-query').value.trim();
  const source = document.getElementById('api-source').value;
  const box = document.getElementById('api-results');
  if (!q) return;

  box.style.display = 'block';
  box.innerHTML = `<div style="padding:10px;" class="muted">Searching...</div>`;

  try {
    if (source === 'anilist_anime' || source === 'anilist_manga') {
      const mType = source === 'anilist_anime' ? 'ANIME' : 'MANGA';
      const query = `query ($s: String, $t: MediaType) { Page(page: 1, perPage: 8) { media(search: $s, type: $t) { title { english romaji } type format episodes chapters volumes countryOfOrigin startDate { year } coverImage { extraLarge large } } } }`;
      const res = await fetch('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ query, variables: { s: q, t: mType } })
      }).then(r => r.json());

      quickResults = (res.data?.Page?.media || []).map(m => {
        let sub = 'anime';
        if (m.format === 'NOVEL') sub = 'light_novel';
        else if (m.format === 'MOVIE') sub = 'movie';
        else if (m.format === 'OVA' || m.format === 'SPECIAL') sub = 'ova';
        else if (m.type === 'MANGA') {
          if (m.countryOfOrigin === 'KR') sub = 'manhwa';
          else if (m.countryOfOrigin === 'CN') sub = 'manhua';
          else sub = 'manga';
        }
        return {
          title: m.title?.english || m.title?.romaji || '',
          subtype: sub,
          total: sub === 'light_novel' ? (m.volumes || 0) : (m.type === 'ANIME' ? (m.episodes || 0) : (m.chapters || 0)),
          unit: DEFAULT_UNITS[sub],
          cover: m.coverImage?.extraLarge || m.coverImage?.large || '',
          year: m.startDate?.year || ''
        };
      });
    } else if (source === 'tvmaze') {
      const res = await fetch(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(q)}`).then(r => r.json());
      quickResults = (res || []).slice(0, 8).map(entry => {
        const show = entry.show || {};
        return {
          title: show.name || '',
          subtype: 'tv',
          total: 0,
          unit: 'Episode',
          cover: show.image?.original || show.image?.medium || '',
          year: (show.premiered || '').slice(0, 4)
        };
      });
    } else if (source === 'openlibrary') {
      const res = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=8`).then(r => r.json());
      quickResults = (res.docs || []).map(d => ({
        title: d.title,
        subtype: 'book',
        total: d.number_of_pages_median || 0,
        unit: 'Page',
        cover: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : '',
        year: d.first_publish_year || ''
      }));
    } else if (source === 'vndb') {
      const res = await fetch('https://api.vndb.org/kana/vn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filters: ['search', '=', q], fields: 'title, released, image.url', results: 8 })
      }).then(r => r.json());
      quickResults = (res.results || []).map(v => ({
        title: v.title || '',
        subtype: 'vn',
        total: 0,
        unit: 'Route',
        cover: v.image?.url || '',
        year: (v.released || '').slice(0, 4)
      }));
    }

    if (!quickResults.length) {
      box.innerHTML = `<div style="padding:10px;" class="muted">No results</div>`;
      return;
    }

    box.innerHTML = quickResults.map((r, i) => `
      <div class="search-item">
        <div class="search-item-left">
          <img src="${esc(r.cover || 'https://placehold.co/60x85/121215/52525b?text=+')}" alt="">
          <div style="min-width:0;">
            <div style="font-size:12.5px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(r.title)}</div>
            <div style="font-size:11px; color:var(--muted);">${esc(LABELS[r.subtype] || r.subtype)}${r.year ? ' · ' + esc(r.year) : ''}</div>
          </div>
        </div>
        <div class="search-item-actions">
          <button type="button" class="btn btn-ghost btn-xs" onclick="applyCoverOnly(${i})">Cover</button>
          <button type="button" class="btn btn-primary btn-xs" onclick="applyFullResult(${i})">Fill</button>
        </div>
      </div>`).join('');
  } catch {
    box.innerHTML = `<div style="padding:10px;" class="muted">Failed</div>`;
  }
};

window.applyCoverOnly = function (idx) {
  const r = quickResults[idx];
  if (!r?.cover) return;
  document.getElementById('f-cover').value = r.cover;
  syncPreviewElement('f-cover-preview', r.cover);
  document.getElementById('api-results').style.display = 'none';
  showToast('Cover applied', 'image');
};

window.applyFullResult = function (idx) {
  const r = quickResults[idx];
  if (!r) return;
  document.getElementById('f-title').value = r.title;
  if (r.cover) {
    document.getElementById('f-cover').value = r.cover;
    syncPreviewElement('f-cover-preview', r.cover);
  }
  document.getElementById('tracks-container').innerHTML = '';
  addTrackRow({ subtype: r.subtype, status: 'ongoing', progress: 0, total_units: r.total, unit_label: r.unit });
  document.getElementById('api-results').style.display = 'none';
  showToast('Filled', 'sparkles');
};

// ==============================================================================
// 19. BACKUP & RESTORE
// ==============================================================================
window.exportBackup = function () {
  if (!isAdmin) return showToast('Admin required', 'lock');
  const blob = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), profile, prefs: userPrefs, items, notes }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `medialist-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  showToast('Exported', 'download');
};

window.importBackup = function (inputEl) {
  if (!isAdmin) {
    inputEl.value = '';
    return showToast('Admin required', 'lock');
  }
  const file = inputEl.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async (ev) => {
    try {
      const parsed = JSON.parse(ev.target.result);
      const list = Array.isArray(parsed) ? parsed : (parsed.items || []);
      for (const it of list) {
        await db.from('media_logs').insert([{
          title: it.title,
          category: it.category || 'anime',
          media_subtype: it.media_subtype || it.category || 'anime',
          status: it.status || 'ongoing',
          progress: Number(it.progress) || 0,
          total_units: Number(it.total_units) || 0,
          unit_label: it.unit_label || 'Episode',
          rating: it.rating ?? null,
          cover_url: it.cover_url || '',
          metadata_json: it.metadata_json || {}
        }]);
      }
      await loadItems(true);
      showToast('Imported', 'upload');
    } catch {
      showToast('Invalid JSON', 'alert-circle');
    }
  };
  reader.readAsText(file);
  inputEl.value = '';
};
