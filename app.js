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
let urlModalContext = { targetInputId: null, previewId: null };
let currentDetailItemId = null;
let currentDetailTab = 'tracks';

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

const STATUS_ICONS = {
  ongoing: 'play-circle',
  completed: 'check-circle-2',
  planned: 'clock',
  on_hold: 'pause-circle',
  dropped: 'x-circle'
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
    { key: '0.0', label: '0.0 – 4.9', min: 0.0, bg: '#252525', fg: '#F4F4F5' }
  ],
  seriesgraph: [
    { key: '9.7', label: '9.7 – 10', min: 9.7, bg: '#29B6F6', fg: '#070708' },
    { key: '9.0', label: '9.0 – 9.6', min: 9.0, bg: '#1B7F42', fg: '#FFFFFF' },
    { key: '8.0', label: '8.0 – 8.9', min: 8.0, bg: '#2E9E5B', fg: '#FFFFFF' },
    { key: '7.0', label: '7.0 – 7.9', min: 7.0, bg: '#E6D645', fg: '#070708' },
    { key: '6.0', label: '6.0 – 6.9', min: 6.0, bg: '#E58E26', fg: '#070708' },
    { key: '5.0', label: '5.0 – 5.9', min: 5.0, bg: '#D64545', fg: '#FFFFFF' },
    { key: '0.0', label: '0.0 – 4.9', min: 0.0, bg: '#8E44AD', fg: '#FFFFFF' }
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
  }, 2600);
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
  if (!target) return;
  const isOpen = target.classList.contains('open');

  document.querySelectorAll('.c-select.open').forEach(el => {
    el.classList.remove('open', 'open-up');
  });

  if (!isOpen) {
    const trigger = target.querySelector('.c-trigger');
    const rect = trigger.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const isBottomHalf = rect.top > window.innerHeight * 0.5 || spaceBelow < 210;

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
// 5. CASCADING NON-MODAL FILTER POPOVER
// ==============================================================================
const FILTER_DIMENSIONS = [
  { key: 'status', label: 'Status' },
  { key: 'rating', label: 'Rating' },
  { key: 'cat', label: 'Category' },
  { key: 'graph', label: 'Graph' },
  { key: 'units', label: 'Units Range' }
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
        <span class="cascade-item-left">
          <span>${esc(d.label)}</span>
        </span>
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
            <label>Min Units</label>
            <input type="number" id="pop-min-units" class="input" min="0" placeholder="0" value="${esc(filterState.minUnits)}" oninput="onFilterRangeChange()">
          </div>
          <div class="field">
            <label>Max Units</label>
            <input type="number" id="pop-max-units" class="input" min="0" placeholder="Any" value="${esc(filterState.maxUnits)}" oninput="onFilterRangeChange()">
          </div>
        </div>
        <button type="button" class="btn btn-ghost btn-xs" onclick="clearUnitRangeFilter(event)">Clear Range</button>
      </div>
    `;
    return;
  }

  let options = [];
  if (filterActiveL1 === 'status') {
    options = [{ val: 'all', label: 'All Statuses' }, ...Object.entries(STATUS_LABELS).map(([k, v]) => ({ val: k, label: v }))];
  } else if (filterActiveL1 === 'rating') {
    options = [
      { val: 'all', label: 'All Ratings' }, { val: '9', label: '9.0+' },
      { val: '8', label: '8.0+' }, { val: '7', label: '7.0+' },
      { val: '6', label: '6.0+' }, { val: 'unrated', label: 'Unrated' }
    ];
  } else if (filterActiveL1 === 'cat') {
    options = [{ val: 'all', label: 'All Categories' }, ...Object.entries(LABELS).map(([k, v]) => ({ val: k, label: v }))];
  } else if (filterActiveL1 === 'graph') {
    options = [
      { val: 'all', label: 'All Entries' }, { val: 'has', label: 'Has Graph' },
      { val: 'completed', label: 'Completed Graph' }, { val: 'incomplete', label: 'Incomplete Graph' },
      { val: 'none', label: 'No Graph' }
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
  const unitsBtn = document.querySelector('#filter-l1-list .cascade-item:last-child');
  if (unitsBtn) {
    const tag = getDimensionTag('units');
    unitsBtn.classList.toggle('has-selection', Boolean(tag));
    const rightSpan = unitsBtn.querySelector('.cascade-item-right');
    if (rightSpan) {
      rightSpan.innerHTML = `${tag ? `<span class="cascade-val-tag">${esc(tag)}</span>` : ''}<i data-lucide="chevron-right"></i>`;
      refreshIcons();
    }
  }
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

// ==============================================================================
// 6. NON-MODAL SORT POPOVER
// ==============================================================================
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

window.openUrlModal = function (targetInputId, previewId, title = 'Image URL') {
  if (!isAdmin) return showToast('Admin required', 'lock');
  urlModalContext = { targetInputId, previewId };
  document.getElementById('url-modal-title').textContent = title;

  const input = document.getElementById('custom-url-input');
  const currentVal = targetInputId ? (document.getElementById(targetInputId)?.value || '') : '';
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

  if (urlModalContext.targetInputId) {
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
  showToast('Removed', 'trash-2');
};

window.clearAvatarPreview = function () {
  if (!isAdmin) return;
  document.getElementById('set-avatar').value = '';
  syncPreviewElement('preview-set-avatar', '');
  showToast('Removed', 'trash-2');
};

window.clearBannerPreview = function () {
  if (!isAdmin) return;
  document.getElementById('set-banner').value = '';
  syncPreviewElement('preview-set-banner', '');
  showToast('Removed', 'trash-2');
};

// ==============================================================================
// 8. DATA HELPERS & AUTH GUARD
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
      code: `${gIdx + 1}x${uIdx + 1}`,
      short_code: `${prefix}${uIdx + 1}`,
      unit_name: `${unitType} ${uIdx + 1}`,
      group_index: gIdx + 1,
      unit_index: uIdx + 1,
      score
    }));
    return { group_index: gIdx + 1, label, unit_type: unitType, prefix, total, scores, units };
  });
}

function getCombinedCompactUnits(tracks) {
  let done = 0;
  let total = 0;
  let hasUnknownTotal = false;

  tracks.forEach(t => {
    done += (Number(t.progress) || 0);
    if ((Number(t.total_units) || 0) <= 0) {
      hasUnknownTotal = true;
    } else {
      total += (Number(t.total_units) || 0);
    }
  });

  if (hasUnknownTotal) return `${done}/?`;
  return `${done}/${total}`;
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
    closeModal();
    closeNoteModal();
    closeUrlModal();
    switchSettingsTab('account');
  }

  document.getElementById('btn-add-entry').style.display = isAdmin ? 'inline-flex' : 'none';
  document.getElementById('btn-new-note').style.display = isAdmin ? 'inline-flex' : 'none';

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
// 9. SETTINGS TABS, PROFILE & PREFERENCES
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
          <label class="color-picker-wrap" title="Background">
            <span>BG</span>
            <input type="color" data-tier-idx="${idx}" data-prop="bg" value="${esc(tier.bg)}">
          </label>
          <label class="color-picker-wrap" title="Text">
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
          <input type="number" step="0.5" min="0" class="input dur-format-input" data-sub="${esc(subKey)}" value="${val}" title="Minutes per unit">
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
  showToast('Durations reset', 'rotate-ccw');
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
  showToast('Preferences saved');
};

window.addSocialRow = function (s = { label: '', url: '' }) {
  if (!isAdmin) return;
  const row = document.createElement('div');
  row.className = 'social-edit-row';
  row.innerHTML = `
    <input type="text" class="input s-label" placeholder="Label" value="${esc(s.label)}">
    <input type="url" class="input s-url" placeholder="https://..." value="${esc(s.url)}">
    <button type="button" class="btn-del-track" onclick="this.parentElement.remove()" title="Remove">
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
// 10. NAVIGATION & WRAPPED ANALYTICS ENGINE (REWATCH COUNTS ONLY HERE)
// ==============================================================================
window.switchPage = function (page) {
  closeAllNonModals();
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const targetPage = document.getElementById(`page-${page}`);
  if (targetPage) targetPage.classList.add('active');

  document.querySelectorAll('.nav-drawer-item').forEach(t => {
    t.classList.toggle('active', t.dataset.page === page);
  });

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
  const allMainRatings = [];

  let totalTitles = 0;
  let totalTracks = 0;
  let totalUnitsDone = 0;
  let totalMinutesSpent = 0;
  let totalRewatches = 0;
  let ratingSum = 0;
  let ratedCount = 0;
  const topCandidates = [];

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
    groups.forEach(g => {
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
        }
      });
    });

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

  return {
    totalTitles, totalTracks, statusCounts, completionRate,
    avgRating, medianRating, graphAvgRating, ratedCount,
    totalUnitsDone, totalMinutesSpent, totalRewatches,
    unitTotals, ratingBuckets, categoriesSorted,
    topRated, topGraphUnits, totalGraphRated: ratedGraphUnits.length
  };
}

function buildDonutChartSvg(statusCounts, totalTitles, completionRate) {
  const segments = [
    { key: 'completed', color: '#ffffff' },
    { key: 'ongoing', color: '#a1a1aa' },
    { key: 'planned', color: '#52525b' },
    { key: 'on_hold', color: '#3f3f46' },
    { key: 'dropped', color: '#27272a' }
  ];
  const r = 44;
  const cx = 59;
  const cy = 59;
  const circumference = 2 * Math.PI * r;
  let offset = 0;

  const circles = totalTitles > 0
    ? segments.map(seg => {
        const val = statusCounts[seg.key] || 0;
        if (val <= 0) return '';
        const pct = val / totalTitles;
        const dash = pct * circumference;
        const gap = Math.max(0, circumference - dash);
        const el = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${seg.color}" stroke-width="12" stroke-dasharray="${dash.toFixed(2)} ${gap.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" />`;
        offset += dash;
        return el;
      }).join('')
    : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--surface-3)" stroke-width="12" />`;

  return `
    <div class="donut-svg-box">
      <svg width="118" height="118" viewBox="0 0 118 118">
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--surface-3)" stroke-width="12" />
        ${circles}
      </svg>
      <div class="donut-center-label">
        <span class="donut-center-val">${completionRate}%</span>
        <span class="donut-center-sub">Done</span>
      </div>
    </div>
  `;
}

// ==============================================================================
// 11. HOME PAGE RENDERER
// ==============================================================================
window.renderHome = function () {
  const stats = computeMediaStats('all');

  const statsGrid = document.getElementById('home-stats-grid');
  if (statsGrid) {
    statsGrid.innerHTML = `
      <div class="stat-mini-card">
        <span class="stat-mini-val">${stats.totalTitles}</span>
        <span class="stat-mini-label">Entries</span>
      </div>
      <div class="stat-mini-card">
        <span class="stat-mini-val">${stats.statusCounts.completed}</span>
        <span class="stat-mini-label">Completed (${stats.completionRate}%)</span>
      </div>
      <div class="stat-mini-card">
        <span class="stat-mini-val">${stats.avgRating > 0 ? stats.avgRating.toFixed(1) : '—'}</span>
        <span class="stat-mini-label">Mean Score</span>
      </div>
      <div class="stat-mini-card">
        <span class="stat-mini-val">${formatDurationMinutes(stats.totalMinutesSpent)}</span>
        <span class="stat-mini-label">Time Spent</span>
      </div>
    `;
  }

  const mediaBox = document.getElementById('home-media-list');
  if (mediaBox) {
    const ongoingItems = items.filter(it => syncMainStatus(getTracks(it)) === 'ongoing');
    const plannedItems = items.filter(it => syncMainStatus(getTracks(it)) === 'planned');
    const activeQueue = [...ongoingItems, ...plannedItems].slice(0, 6);

    if (!activeQueue.length) {
      mediaBox.className = '';
      mediaBox.innerHTML = `<div class="empty-state">No active entries.</div>`;
    } else {
      mediaBox.className = 'home-media-grid';
      mediaBox.innerHTML = activeQueue.map(item => {
        const tracks = getTracks(item);
        const primary = tracks[0];
        const mainSt = syncMainStatus(tracks);
        const stLabel = STATUS_LABELS[mainSt] || mainSt;
        const catsLabel = [...new Set(tracks.map(t => LABELS[t.subtype] || t.subtype))].join(' · ');
        const cover = item.cover_url || 'https://placehold.co/120x170/121215/52525b?text=+';
        const unitCompact = getCombinedCompactUnits(tracks);
        const isUnknownTotal = primary.total_units <= 0 && primary.unit_label !== 'Percent';

        const pct = primary.unit_label === 'Percent'
          ? Math.min(100, Math.max(0, primary.progress))
          : (primary.total_units > 0
            ? Math.min(100, Math.max(0, Math.round((primary.progress / primary.total_units) * 100)))
            : (primary.progress > 0 ? 55 : 0));

        return `
          <div class="home-media-card" onclick="openDetailModal('${esc(item.id)}')">
            <img class="home-media-thumb" src="${esc(cover)}" alt="" loading="lazy" decoding="async">
            <div class="home-media-info">
              <div class="home-media-top">
                <div class="home-media-title">${esc(item.title)}</div>
                <span class="unit-pill">${esc(unitCompact)}</span>
              </div>
              <div class="home-media-sub">${esc(catsLabel)} · ${esc(stLabel)}</div>
              <div class="progress-track-bar">
                <div class="progress-track-fill ${isUnknownTotal ? 'unknown-total' : ''}" style="width:${pct}%"></div>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  const notesBox = document.getElementById('home-notes-list');
  if (notesBox) {
    const recentNotes = notes.slice(0, 3);
    if (!recentNotes.length) {
      notesBox.innerHTML = `<div class="empty-state">No notes yet.</div>`;
    } else {
      notesBox.innerHTML = recentNotes.map(n => `
        <div class="home-note-card">
          <div class="home-note-date">${esc(formatPostDate(n.created_at || n.updated_at))}</div>
          <div class="home-note-text">${esc(n.content)}</div>
        </div>
      `).join('');
    }
  }
};

// ==============================================================================
// 12. CASCADING WRAPPED SELECTOR & CLEAN STATS PAGE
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
    ...(hasUndated ? [{ key: 'undated', label: 'Undated Archive', hasArrow: false, active: wrappedFilter === 'undated', focused: false, tag: '' }] : []),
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
    l2Title.textContent = 'Select Year';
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
    l2Title.textContent = 'Select Month';
    l2Body.innerHTML = sortedMonths.map(m => {
      const isAct = wrappedFilter === m;
      const [y, mo] = m.split('-');
      const d = new Date(Number(y), Number(mo) - 1, 1);
      const label = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      return `
        <button type="button" class="cascade-item ${isAct ? 'active' : ''}" onclick="pickWrappedPeriod('${m}', event)">
          <span>${esc(label)}</span>
          ${isAct ? `<i data-lucide="check"></i>` : ''}
        </button>
      `;
    }).join('');
  }
}

function formatWrappedShortTag(ym) {
  const [y, mo] = ym.split('-');
  const d = new Date(Number(y), Number(mo) - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

function formatWrappedLabel(period) {
  if (!period || period === 'all') return 'All Time';
  if (period === 'undated') return 'Undated Archive';
  if (period.length === 4) return `${period} Wrapped`;
  const [y, m] = period.split('-');
  const d = new Date(Number(y), Number(m) - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

window.renderStats = function () {
  const container = document.getElementById('stats-container');
  if (!container) return;

  const { sortedYears, sortedMonths } = getAvailableWrappedPeriods();
  if (
    wrappedFilter !== 'all' &&
    wrappedFilter !== 'undated' &&
    !sortedYears.includes(wrappedFilter) &&
    !sortedMonths.includes(wrappedFilter)
  ) {
    wrappedFilter = 'all';
  }

  const s = computeMediaStats(wrappedFilter);

  const periodHint = wrappedFilter === 'all'
    ? 'Full archive overview'
    : (wrappedFilter === 'undated' ? 'Entries without start or finish date' : 'Filtered by start & finish date');

  const statusMeta = [
    { key: 'completed', label: 'Completed', color: '#ffffff' },
    { key: 'ongoing', label: 'In Progress', color: '#a1a1aa' },
    { key: 'planned', label: 'Planned', color: '#52525b' },
    { key: 'on_hold', label: 'On Hold', color: '#3f3f46' },
    { key: 'dropped', label: 'Dropped', color: '#27272a' }
  ];

  const statusLegendHtml = statusMeta.map(st => {
    const count = s.statusCounts[st.key] || 0;
    const pct = s.totalTitles > 0 ? Math.round((count / s.totalTitles) * 100) : 0;
    return `
      <div class="status-legend-row">
        <div class="status-legend-left">
          <span class="status-swatch" style="background:${st.color}; border:1px solid var(--border-strong);"></span>
          <span>${st.label}</span>
        </div>
        <span class="status-legend-right">${count} (${pct}%)</span>
      </div>
    `;
  }).join('');

  const maxBucket = Math.max(1, ...Object.values(s.ratingBuckets));
  const vColumnsHtml = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(score => {
    const count = s.ratingBuckets[score] || 0;
    const heightPct = count > 0 ? Math.max(8, Math.round((count / maxBucket) * 100)) : 0;
    return `
      <div class="v-col">
        <span class="v-col-count">${count > 0 ? count : ''}</span>
        <div class="v-col-track">
          <div class="v-col-bar" style="height:${heightPct}%"></div>
        </div>
        <span class="v-col-label">${score}</span>
      </div>
    `;
  }).join('');

  const maxCatMins = Math.max(1, ...s.categoriesSorted.map(c => c.minutesSpent || 0));
  const categoriesHtml = s.categoriesSorted.length
    ? `<div class="cat-table-list">${s.categoriesSorted.map(c => {
        const avgCat = c.ratedCount > 0 ? (c.ratingSum / c.ratedCount).toFixed(1) : '—';
        const durStr = formatDurationMinutes(c.minutesSpent);
        const barPct = c.minutesSpent > 0 ? Math.max(6, Math.round((c.minutesSpent / maxCatMins) * 100)) : 0;
        return `
          <div class="cat-stat-row">
            <div class="cat-stat-top">
              <div style="min-width:0;">
                <div class="cat-stat-name">${esc(c.label)}</div>
                <div class="cat-stat-meta">${c.titleCount} entries · ${c.unitsDone.toLocaleString()} units · ${durStr}</div>
              </div>
              <span class="unit-pill">★ ${avgCat}</span>
            </div>
            <div class="cat-mini-bar">
              <div class="cat-mini-fill" style="width:${barPct}%"></div>
            </div>
          </div>
        `;
      }).join('')}</div>`
    : `<div class="stats-empty-box">No format data</div>`;

  const unitEntries = Object.entries(s.unitTotals).sort((a, b) => b[1] - a[1]);
  const unitsHtml = unitEntries.length
    ? `<div class="unit-totals-grid">${unitEntries.map(([unit, total]) => `
        <div class="unit-stat-box">
          <div class="unit-stat-num">${total.toLocaleString()}</div>
          <div class="unit-stat-lbl">${esc(unit)}${total !== 1 ? 's' : ''}</div>
        </div>
      `).join('')}</div>`
    : `<div class="stats-empty-box">No units logged</div>`;

  const topRatedHtml = s.topRated.length
    ? `<div class="top-rated-list">${s.topRated.map((item, idx) => {
        const tracks = getTracks(item);
        const cats = [...new Set(tracks.map(t => LABELS[t.subtype] || t.subtype))].join(' · ');
        const cover = item.cover_url || 'https://placehold.co/80x110/121215/52525b?text=+';
        return `
          <div class="top-rated-row" onclick="openDetailModal('${esc(item.id)}')">
            <span class="top-rank-num">#${idx + 1}</span>
            <img class="top-rated-thumb" src="${esc(cover)}" alt="" loading="lazy" decoding="async">
            <div class="item-info">
              <div class="item-title">${esc(item.title)}</div>
              <div class="item-meta">${esc(cats)}</div>
            </div>
            <span class="unit-pill">★ ${Number(item.rating).toFixed(1)}</span>
          </div>
        `;
      }).join('')}</div>`
    : `<div class="stats-empty-box">No rated entries</div>`;

  const topGraphHtml = s.topGraphUnits.length
    ? `<div class="top-rated-list">${s.topGraphUnits.map((u, idx) => {
        const cover = u.cover_url || 'https://placehold.co/80x110/121215/52525b?text=+';
        return `
          <div class="top-rated-row" onclick="openDetailModal('${esc(u.itemId)}', 'ratings')">
            <span class="top-rank-num">#${idx + 1}</span>
            <img class="top-rated-thumb" src="${esc(cover)}" alt="" loading="lazy" decoding="async">
            <div class="item-info">
              <div class="item-title">${esc(u.title)}</div>
              <div class="item-meta">${esc(u.groupLabel)} · ${esc(u.unitName)}</div>
            </div>
            <span class="unit-pill">★ ${u.score.toFixed(1)}</span>
          </div>
        `;
      }).join('')}</div>`
    : `<div class="stats-empty-box">No graph ratings</div>`;

  container.innerHTML = `
    <div class="wrapped-header-bar">
      <div class="wrapped-title-group">
        <i data-lucide="calendar-range" class="icon-muted"></i>
        <div>
          <h3>${esc(formatWrappedLabel(wrappedFilter))}</h3>
          <div class="wrapped-sub-hint">${esc(periodHint)}</div>
        </div>
      </div>

      <div id="wrapped-cascade-wrap" class="cascade-wrap">
        <button type="button" class="btn btn-ghost btn-sm" onclick="toggleWrappedPopover(event)">
          <span>${esc(formatWrappedLabel(wrappedFilter))}</span>
          <i data-lucide="chevron-down"></i>
        </button>

        <div id="wrapped-popover-shell" class="cascade-shell right-anchor" onclick="event.stopPropagation()">
          <div class="cascade-panel level-1">
            <div class="cascade-head"><span>Timeline</span></div>
            <div id="wrapped-l1-list" class="cascade-list"></div>
          </div>
          <div id="wrapped-l2-panel" class="cascade-panel level-2" style="display:none;">
            <div class="cascade-head"><span id="wrapped-l2-title">Select</span></div>
            <div id="wrapped-l2-body" class="cascade-list scrollable"></div>
          </div>
        </div>
      </div>
    </div>

    <div class="home-stats-grid">
      <div class="stat-mini-card">
        <span class="stat-mini-val">${s.totalTitles}</span>
        <span class="stat-mini-label">Entries</span>
      </div>
      <div class="stat-mini-card">
        <span class="stat-mini-val">${formatDurationMinutes(s.totalMinutesSpent)}</span>
        <span class="stat-mini-label">Time Spent</span>
      </div>
      <div class="stat-mini-card">
        <span class="stat-mini-val">${s.avgRating > 0 ? s.avgRating.toFixed(2) : '—'}</span>
        <span class="stat-mini-label">Mean Score</span>
      </div>
      <div class="stat-mini-card">
        <span class="stat-mini-val">${s.completionRate}%</span>
        <span class="stat-mini-label">Completion Rate</span>
      </div>
    </div>

    <div class="stats-equal-row">
      <div class="stats-card">
        <div class="stats-card-top">
          <div class="stats-card-head">
            <h3>Status Breakdown</h3>
            <span class="muted">${s.totalTitles} entries</span>
          </div>
          <div class="donut-chart-layout">
            ${buildDonutChartSvg(s.statusCounts, s.totalTitles, s.completionRate)}
            <div class="status-legend-list">${statusLegendHtml}</div>
          </div>
        </div>
        <div class="stats-card-foot">
          <span>Completed: ${s.statusCounts.completed}</span>
          <span>Rewatches: ${s.totalRewatches}</span>
        </div>
      </div>

      <div class="stats-card">
        <div class="stats-card-top">
          <div class="stats-card-head">
            <h3>Score Distribution</h3>
            <span class="muted">${s.ratedCount} rated</span>
          </div>
          <div class="v-chart-wrap">${vColumnsHtml}</div>
        </div>
        <div class="stats-card-foot">
          <span>Median: ${s.medianRating > 0 ? s.medianRating.toFixed(1) : '—'}</span>
          <span>Graph Mean: ${s.graphAvgRating > 0 ? s.graphAvgRating.toFixed(2) : '—'}</span>
        </div>
      </div>
    </div>

    <div class="stats-equal-row">
      <div class="stats-card">
        <div class="stats-card-top">
          <div class="stats-card-head">
            <h3>Format Breakdown</h3>
            <span class="muted">${s.categoriesSorted.length} formats</span>
          </div>
          ${categoriesHtml}
        </div>
        <div class="stats-card-foot">
          <span>Total Tracks: ${s.totalTracks}</span>
          <span>Total Time: ${formatDurationMinutes(s.totalMinutesSpent)}</span>
        </div>
      </div>

      <div class="stats-card">
        <div class="stats-card-top">
          <div class="stats-card-head">
            <h3>Units Consumed</h3>
            <span class="muted">${Object.keys(s.unitTotals).length} types</span>
          </div>
          ${unitsHtml}
        </div>
        <div class="stats-card-foot">
          <span>Completed Units</span>
          <span>${s.totalUnitsDone.toLocaleString()} total</span>
        </div>
      </div>
    </div>

    <div class="stats-equal-row">
      <div class="stats-card">
        <div class="stats-card-top">
          <div class="stats-card-head">
            <h3>Top Rated Entries</h3>
            <span class="muted">Top ${s.topRated.length}</span>
          </div>
          ${topRatedHtml}
        </div>
      </div>

      <div class="stats-card">
        <div class="stats-card-top">
          <div class="stats-card-head">
            <h3>Top Graph Units</h3>
            <span class="muted">Top ${s.topGraphUnits.length}</span>
          </div>
          ${topGraphHtml}
        </div>
      </div>
    </div>
  `;
  refreshIcons();
};

// ==============================================================================
// 13. MEDIA LIST LOADING & BATCHED RENDERING (NO REWATCH ICON/MULTIPLIER)
// ==============================================================================
async function loadItems(preserveScroll = true) {
  const savedScrollY = preserveScroll ? (window.scrollY || document.documentElement.scrollTop || 0) : 0;
  const container = document.getElementById('media-container');

  if (!hasLoadedItemsOnce) {
    container.innerHTML = `<div class="empty-state">Loading...</div>`;
  }

  const { data, error } = await db
    .from('media_logs')
    .select('id, title, category, media_subtype, status, progress, total_units, unit_label, rating, cover_url, metadata_json, updated_at')
    .order('updated_at', { ascending: false });

  if (error) {
    if (!hasLoadedItemsOnce) {
      container.innerHTML = `<div class="empty-state">Error: ${esc(error.message)}</div>`;
    }
    return;
  }

  hasLoadedItemsOnce = true;
  items = data || [];
  document.getElementById('total-badge').textContent = items.length;
  renderList();
  renderHome();
  renderStats();

  if (preserveScroll && savedScrollY > 0) {
    requestAnimationFrame(() => {
      window.scrollTo({ top: savedScrollY, behavior: 'instant' });
    });
  }
}

function buildMediaCardsHtml(sliceItems) {
  if (viewMode === 'grid') {
    return sliceItems.map(item => {
      const tracks = getTracks(item);
      const catsLabel = [...new Set(tracks.map(t => LABELS[t.subtype] || t.subtype))].join(' · ');
      const cover = item.cover_url || 'https://placehold.co/300x450/121215/52525b?text=No+Cover';
      const ratingNum = Number(item.rating);

      return `
        <div class="grid-card" onclick="openDetailModal('${esc(item.id)}')">
          <div class="grid-cover">
            <span class="grid-badge">${esc(catsLabel)}</span>
            ${ratingNum > 0 ? `<span class="grid-rating-tag">${ratingNum.toFixed(1)}</span>` : ''}
            <img src="${esc(cover)}" alt="" loading="lazy" decoding="async">
          </div>
          <div class="grid-body">
            <div class="grid-title">${esc(item.title)}</div>
          </div>
        </div>
      `;
    }).join('');
  }

  return sliceItems.map(item => {
    const tracks = getTracks(item);
    const catsLabel = [...new Set(tracks.map(t => LABELS[t.subtype] || t.subtype))].join(' · ');
    const mainStatus = STATUS_LABELS[syncMainStatus(tracks)] || item.status;
    const cover = item.cover_url || 'https://placehold.co/80x110/121215/52525b?text=+';
    const ratingText = Number(item.rating) > 0 ? ` · ${Number(item.rating).toFixed(1)}` : '';
    const combinedUnits = getCombinedCompactUnits(tracks);

    return `
      <div class="list-item" onclick="openDetailModal('${esc(item.id)}')">
        <div class="item-left">
          <img class="item-thumb" src="${esc(cover)}" alt="" loading="lazy" decoding="async">
          <div class="item-info">
            <div class="item-title">${esc(item.title)}</div>
            <div class="item-meta">${esc(catsLabel)} · ${esc(mainStatus)}${esc(ratingText)}</div>
          </div>
        </div>
        <span class="unit-pill">${esc(combinedUnits)}</span>
      </div>
    `;
  }).join('');
}

function appendNextMediaBatch() {
  if (!document.getElementById('page-list')?.classList.contains('active')) return;
  if (listRenderLimit >= currentFilteredItems.length) return;

  const container = document.getElementById('media-container');
  if (!container) return;

  const nextSlice = currentFilteredItems.slice(listRenderLimit, listRenderLimit + LIST_BATCH_SIZE);
  listRenderLimit += LIST_BATCH_SIZE;
  container.insertAdjacentHTML('beforeend', buildMediaCardsHtml(nextSlice));
}

window.renderList = function () {
  const container = document.getElementById('media-container');
  const q = document.getElementById('search-input').value.toLowerCase().trim();

  const filtered = items.filter(item => {
    const tracks = getTracks(item);
    const allCats = tracks.map(t => t.subtype);
    const mainStatus = syncMainStatus(tracks);
    const r = Number(item.rating);
    const hasRating = item.rating !== null && item.rating !== '' && !isNaN(r) && r > 0;
    const totalUnitsNum = getNumericTotalUnits(tracks);

    if (filterState.cat !== 'all' && !allCats.includes(filterState.cat)) return false;
    if (filterState.status !== 'all' && mainStatus !== filterState.status) return false;

    if (filterState.rating !== 'all') {
      if (filterState.rating === 'unrated') {
        if (hasRating) return false;
      } else {
        const minR = Number(filterState.rating);
        if (!hasRating || r < minR) return false;
      }
    }

    if (filterState.minUnits !== '' && totalUnitsNum < Number(filterState.minUnits)) return false;
    if (filterState.maxUnits !== '' && totalUnitsNum > Number(filterState.maxUnits)) return false;

    if (filterState.graph !== 'all') {
      const groups = getRatingGroups(item);
      const totalCells = groups.reduce((acc, g) => acc + g.total, 0);
      const ratedCells = groups.reduce((acc, g) => acc + g.units.filter(u => u.score !== null).length, 0);
      if (filterState.graph === 'has' && totalCells === 0) return false;
      if (filterState.graph === 'none' && totalCells > 0) return false;
      if (filterState.graph === 'completed' && (totalCells === 0 || ratedCells < totalCells)) return false;
      if (filterState.graph === 'incomplete' && (totalCells === 0 || ratedCells >= totalCells)) return false;
    }

    if (q && !(item.title || '').toLowerCase().includes(q)) return false;
    return true;
  });

  const dirMult = sortState.dir === 'asc' ? 1 : -1;

  filtered.sort((a, b) => {
    if (sortState.by === 'title') return dirMult * (a.title || '').localeCompare(b.title || '');
    if (sortState.by === 'units') {
      const uA = getSortableUnitsValue(getTracks(a));
      const uB = getSortableUnitsValue(getTracks(b));
      if (uA !== uB) return dirMult * (uA - uB);
      return (a.title || '').localeCompare(b.title || '');
    }
    if (sortState.by === 'rating') {
      const rA = Number(a.rating) || 0;
      const rB = Number(b.rating) || 0;
      if (rA !== rB) return dirMult * (rA - rB);
      return new Date(b.updated_at || 0) - new Date(a.updated_at || 0);
    }
    return dirMult * (new Date(a.updated_at || 0) - new Date(b.updated_at || 0));
  });

  currentFilteredItems = filtered;
  listRenderLimit = LIST_BATCH_SIZE;

  if (!filtered.length) {
    container.className = 'media-list';
    container.innerHTML = `<div class="empty-state">No entries found.</div>`;
    return;
  }

  container.className = viewMode === 'grid' ? 'media-grid' : 'media-list';
  container.innerHTML = buildMediaCardsHtml(filtered.slice(0, listRenderLimit));
};

// ==============================================================================
// 14. ENTRY DETAILS MODAL (REWATCH CHIP ONLY, BASE EPISODE COUNT UNCHANGED)
// ==============================================================================
window.switchDetailSubTab = function (tab) {
  currentDetailTab = tab;
  if (currentDetailItemId) renderDetailModalContent(currentDetailItemId);
};

function renderDetailModalContent(id) {
  const item = items.find(x => String(x.id) === String(id));
  if (!item) return;

  const tracks = getTracks(item);
  const rwCount = getRewatchCount(item);
  const ratingGroups = getRatingGroups(item);
  const mainStatusKey = syncMainStatus(tracks);
  const mainStatus = STATUS_LABELS[mainStatusKey] || item.status;
  const mainStatusIcon = STATUS_ICONS[mainStatusKey] || 'circle';
  const cover = item.cover_url || 'https://placehold.co/180x260/121215/52525b?text=No+Cover';
  const ratingNum = Number(item.rating);

  const totalEntryMins = tracks.reduce((sum, t) => {
    if (t.unit_label === 'Percent') return sum;
    return sum + (Number(t.progress) || 0) * (Number(t.mins_per_unit) || 0);
  }, 0);

  const tracksHtml = tracks.map(t => {
    const catName = LABELS[t.subtype] || t.subtype;
    const stName = STATUS_LABELS[t.status] || t.status;
    const hasTotal = t.total_units > 0;
    const isUnknownTotal = !hasTotal && t.unit_label !== 'Percent';

    const unitText = t.unit_label === 'Percent'
      ? `${t.progress}%`
      : (hasTotal
        ? `${t.progress} / ${t.total_units} ${t.unit_label}${t.total_units > 1 ? 's' : ''}`
        : `${t.progress} / ? ${t.unit_label}${t.progress !== 1 ? 's' : ''}`);

    const pct = t.unit_label === 'Percent'
      ? Math.min(100, Math.max(0, t.progress))
      : (hasTotal
        ? Math.min(100, Math.max(0, Math.round((t.progress / t.total_units) * 100)))
        : (t.progress > 0 ? 55 : 0));

    const dateParts = [];
    if (t.started_at) dateParts.push(`Start: ${formatShortDate(t.started_at)}`);
    if (t.finished_at) dateParts.push(`Finish: ${formatShortDate(t.finished_at)}`);
    if (t.unit_label !== 'Percent' && t.progress > 0 && t.mins_per_unit > 0) {
      dateParts.push(formatDurationMinutes(t.progress * t.mins_per_unit));
    }

    return `
      <div class="detail-track-card">
        <div class="detail-track-top">
          <div>
            <span class="detail-track-cat">${esc(catName)}</span>
            <span class="detail-track-status">· ${esc(stName)}</span>
          </div>
          <span class="detail-track-count">${esc(unitText)}</span>
        </div>
        <div class="progress-track-bar">
          <div class="progress-track-fill ${isUnknownTotal ? 'unknown-total' : ''}" style="width:${pct}%"></div>
        </div>
        ${dateParts.length ? `<div class="detail-track-dates">${dateParts.map(p => `<span>${esc(p)}</span>`).join('')}</div>` : ''}
      </div>
    `;
  }).join('');

  let graphHtml = '';
  if (!ratingGroups.length) {
    graphHtml = `<div class="empty-state">No graph data yet.</div>`;
  } else {
    graphHtml = `<div class="stack-sm">` + ratingGroups.map(g => {
      const validScores = g.units.filter(u => u.score !== null).map(u => u.score);
      const groupAvg = validScores.length
        ? (validScores.reduce((a, b) => a + b, 0) / validScores.length).toFixed(2)
        : '—';

      const cells = g.units.map(u => {
        const tier = getRatingTier(u.score);
        const displayScore = u.score !== null ? u.score.toFixed(1) : '—';
        return `
          <div class="sg-cell" style="background:${tier.bg}; color:${tier.fg};" title="${esc(g.label)} · ${esc(u.unit_name)}: ${displayScore}">
            <span class="sg-cell-num">${esc(u.short_code)}</span>
            <span class="sg-cell-score">${displayScore}</span>
          </div>
        `;
      }).join('');

      return `
        <div class="sg-group-card">
          <div class="sg-group-head">
            <div>
              <div class="sg-group-title">${esc(g.label)}</div>
              <div class="sg-group-sub">${g.total} ${esc(g.unit_type)}${g.total > 1 ? 's' : ''} · ${validScores.length} rated</div>
            </div>
            <span class="unit-pill">Avg ${groupAvg}</span>
          </div>
          <div class="sg-cells-grid">${cells}</div>
        </div>
      `;
    }).join('') + `</div>`;
  }

  document.getElementById('detail-body').innerHTML = `
    <div class="detail-hero">
      <img class="detail-cover" src="${esc(cover)}" alt="">
      <div class="detail-info">
        <div class="detail-title">${esc(item.title)}</div>
        <div class="detail-meta-pills">
          <span class="detail-meta-chip">
            <i data-lucide="${esc(mainStatusIcon)}"></i>
            <span>${esc(mainStatus)}</span>
          </span>
          ${ratingNum > 0 ? `
            <span class="detail-meta-chip">
              <i data-lucide="star"></i>
              <span>${ratingNum.toFixed(1)}</span>
            </span>
          ` : ''}
          ${rwCount > 0 ? `
            <span class="detail-meta-chip">
              <i data-lucide="repeat"></i>
              <span>${rwCount}x</span>
            </span>
          ` : ''}
          ${totalEntryMins > 0 ? `
            <span class="detail-meta-chip">
              <i data-lucide="hourglass"></i>
              <span>${esc(formatDurationMinutes(totalEntryMins))}</span>
            </span>
          ` : ''}
        </div>
      </div>
    </div>

    <div class="sub-tabs-bar">
      <button type="button" class="sub-tab-btn ${currentDetailTab === 'tracks' ? 'active' : ''}" onclick="switchDetailSubTab('tracks')">
        <i data-lucide="layers"></i>
        <span>Entries</span>
      </button>
      <button type="button" class="sub-tab-btn ${currentDetailTab === 'ratings' ? 'active' : ''}" onclick="switchDetailSubTab('ratings')">
        <i data-lucide="grid"></i>
        <span>Graph</span>
      </button>
    </div>

    ${currentDetailTab === 'tracks' ? `
      <div class="field">
        <div class="detail-tracks-list">${tracksHtml}</div>
      </div>
    ` : graphHtml}
  `;

  const footer = document.getElementById('detail-footer');
  if (isAdmin) {
    footer.style.display = 'flex';
    footer.innerHTML = `
      <button type="button" class="btn btn-ghost" onclick="closeDetailModal()">Close</button>
      <button type="button" class="btn btn-primary" onclick="closeDetailModal(); openEdit('${esc(item.id)}', '${currentDetailTab}')">
        <i data-lucide="pencil"></i>
        <span>Edit</span>
      </button>
    `;
  } else {
    footer.style.display = 'none';
    footer.innerHTML = '';
  }

  refreshIcons();
}

window.openDetailModal = function (id, initialTab = 'tracks') {
  currentDetailItemId = id;
  currentDetailTab = initialTab;
  renderDetailModalContent(id);
  document.getElementById('detail-modal').classList.add('active');
  syncScrollLock();
  refreshIcons();
};

window.closeDetailModal = function () {
  document.getElementById('detail-modal').classList.remove('active');
  currentDetailItemId = null;
  syncScrollLock();
};

// ==============================================================================
// 15. EDIT ENTRY MODAL (WITH REWATCH INPUT)
// ==============================================================================
window.switchEditSubTab = function (tab) {
  document.querySelectorAll('.sub-tab-btn[data-edittab]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.edittab === tab);
  });
  document.getElementById('edit-panel-tracks').style.display = tab === 'tracks' ? 'flex' : 'none';
  document.getElementById('edit-panel-ratings').style.display = tab === 'ratings' ? 'flex' : 'none';
};

window.autoCalcRatingFromGraph = function () {
  const scoreInputs = [...document.querySelectorAll('#rating-groups-container .sg-edit-cells-grid input')];
  const vals = scoreInputs
    .map(inp => inp.value.trim())
    .filter(v => v !== '' && !isNaN(Number(v)))
    .map(Number);

  if (!vals.length) return showToast('No graph scores yet', 'info');
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  document.getElementById('f-rating').value = avg.toFixed(1);
  showToast(`Rating: ${avg.toFixed(1)}`, 'sparkles');
};

window.moveDomCard = function (btnEl, selector, direction) {
  const card = btnEl.closest(selector);
  if (!card || !card.parentElement) return;
  const parent = card.parentElement;
  if (direction === -1 && card.previousElementSibling) {
    parent.insertBefore(card, card.previousElementSibling);
  } else if (direction === 1 && card.nextElementSibling) {
    parent.insertBefore(card.nextElementSibling, card);
  }
  syncReorderCardControls(parent, selector);
};

window.removeDomCard = function (btnEl, selector) {
  const card = btnEl.closest(selector);
  if (!card || !card.parentElement) return;
  const parent = card.parentElement;
  card.remove();
  syncReorderCardControls(parent, selector);
};

function syncReorderCardControls(container, selector) {
  const cards = [...container.querySelectorAll(selector)];
  cards.forEach((c, idx) => {
    const upBtn = c.querySelector('.btn-card-up');
    const downBtn = c.querySelector('.btn-card-down');
    const delBtn = c.querySelector('.btn-del-track');
    if (upBtn) upBtn.disabled = idx === 0;
    if (downBtn) downBtn.disabled = idx === cards.length - 1;
    if (delBtn && selector === '.track-card') {
      delBtn.style.display = cards.length <= 1 ? 'none' : 'inline-flex';
    }
  });
}

window.onTrackProgressInput = function (progInput) {
  const card = progInput.closest('.track-card');
  if (!card) return;
  const prog = Number(progInput.value) || 0;
  const total = Number(card.querySelector('.t-total').value) || 0;
  const stSelectId = card.dataset.stselect;
  const currentStatus = card.querySelector('.t-status').value;

  if (total > 0 && prog >= total) {
    progInput.value = total;
    if (currentStatus !== 'completed') pickCSelect(stSelectId, 'completed', null, STATUS_LABELS.completed);
  } else if (prog > 0 && currentStatus === 'planned') {
    pickCSelect(stSelectId, 'ongoing', null, STATUS_LABELS.ongoing);
  }
};

window.onTrackTotalInput = function (totalInput) {
  const card = totalInput.closest('.track-card');
  if (!card) return;
  const total = Number(totalInput.value) || 0;
  const progInput = card.querySelector('.t-prog');
  const prog = Number(progInput.value) || 0;
  const stSelectId = card.dataset.stselect;
  const currentStatus = card.querySelector('.t-status').value;

  if (currentStatus === 'completed' && total > 0) {
    progInput.value = total;
    return;
  }

  if (total > 0 && prog >= total) {
    progInput.value = total;
    if (currentStatus !== 'completed') pickCSelect(stSelectId, 'completed', null, STATUS_LABELS.completed);
  }
};

window.onTrackStatusPicked = function (stId, stVal, stLabel) {
  pickCSelect(stId, stVal, null, stLabel);
  const wrap = document.querySelector(`.c-select[data-cselect="${stId}"]`);
  const card = wrap?.closest('.track-card');
  if (!card) return;

  const progInput = card.querySelector('.t-prog');
  const total = Number(card.querySelector('.t-total').value) || 0;

  if (stVal === 'completed' && total > 0) progInput.value = total;
};

window.addTrackRow = function (t = {}) {
  if (!isAdmin) return;
  const sub = t.subtype || (filterState.cat !== 'all' ? filterState.cat : 'anime');
  const status = t.status || 'ongoing';
  const unit = t.unit_label || DEFAULT_UNITS[sub] || 'Episode';
  const defaultDur = userPrefs.formatDurations[sub] ?? DEFAULT_FORMAT_DURATIONS[sub] ?? 24;
  const minsPerUnit = t.mins_per_unit !== undefined && t.mins_per_unit !== '' ? Number(t.mins_per_unit) : defaultDur;

  const uid = Math.random().toString(36).slice(2, 8);
  const subId = `tsub_${uid}`;
  const stId = `tst_${uid}`;
  const unitId = `tunit_${uid}`;

  const container = document.getElementById('tracks-container');
  const card = document.createElement('div');
  card.className = 'track-card';
  card.dataset.stselect = stId;
  card.innerHTML = `
    <div class="track-row-1">
      <div class="c-select" data-cselect="${subId}">
        <input type="hidden" class="t-sub" value="${esc(sub)}">
        <button type="button" class="c-trigger" onclick="toggleCSelect('${subId}', event)">
          <span id="label-${subId}">${esc(LABELS[sub] || 'Anime')}</span>
          <i data-lucide="chevron-down"></i>
        </button>
        <div class="c-menu scrollable" onclick="event.stopPropagation()">
          ${Object.entries(LABELS).map(([k, v]) => `
            <div class="c-opt ${k === sub ? 'active' : ''}" data-val="${k}" onclick="pickTrackSub('${subId}', '${unitId}', '${k}', '${v}')">${v}</div>
          `).join('')}
        </div>
      </div>

      <div class="c-select" data-cselect="${stId}">
        <input type="hidden" class="t-status" value="${esc(status)}">
        <button type="button" class="c-trigger" onclick="toggleCSelect('${stId}', event)">
          <span id="label-${stId}">${esc(STATUS_LABELS[status] || 'In Progress')}</span>
          <i data-lucide="chevron-down"></i>
        </button>
        <div class="c-menu" onclick="event.stopPropagation()">
          ${Object.entries(STATUS_LABELS).map(([k, v]) => `
            <div class="c-opt ${k === status ? 'active' : ''}" data-val="${k}" onclick="onTrackStatusPicked('${stId}', '${k}', '${v}')">${v}</div>
          `).join('')}
        </div>
      </div>

      <div class="row-gap-sm">
        <div class="reorder-pair">
          <button type="button" class="btn-move btn-card-up" onclick="moveDomCard(this, '.track-card', -1)" title="Move up">
            <i data-lucide="chevron-up"></i>
          </button>
          <button type="button" class="btn-move btn-card-down" onclick="moveDomCard(this, '.track-card', 1)" title="Move down">
            <i data-lucide="chevron-down"></i>
          </button>
        </div>
        <button type="button" class="btn-del-track" onclick="removeDomCard(this, '.track-card')" title="Remove">
          <i data-lucide="trash-2"></i>
        </button>
      </div>
    </div>

    <div class="track-row-2-triple">
      <div class="mini-field">
        <span>Progress / Max</span>
        <div class="ratio-box">
          <input type="number" class="t-prog" min="0" value="${Number(t.progress) || 0}" placeholder="0" oninput="onTrackProgressInput(this)">
          <span style="color:var(--muted);">/</span>
          <input type="number" class="t-total" min="0" value="${Number(t.total_units) || 0}" placeholder="0" oninput="onTrackTotalInput(this)">
        </div>
      </div>

      <div class="mini-field">
        <span>Unit</span>
        <div class="c-select" data-cselect="${unitId}">
          <input type="hidden" class="t-unit" value="${esc(unit)}">
          <button type="button" class="c-trigger" onclick="toggleCSelect('${unitId}', event)">
            <span id="label-${unitId}">${esc(unit)}</span>
            <i data-lucide="chevron-down"></i>
          </button>
          <div class="c-menu scrollable" onclick="event.stopPropagation()">
            ${UNIT_OPTIONS.map(u => `
              <div class="c-opt ${u === unit ? 'active' : ''}" data-val="${u}" onclick="pickCSelect('${unitId}', '${u}', null, '${u}')">${u}</div>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="mini-field">
        <span>Min / Unit</span>
        <input type="number" step="0.5" min="0" class="input t-mins" value="${minsPerUnit}" title="Minutes per unit">
      </div>
    </div>

    <div class="track-row-3-dates">
      <div class="mini-field">
        <span>Start Date</span>
        <input type="date" class="input t-start" value="${esc(t.started_at || '')}">
      </div>

      <div class="mini-field">
        <span>Finish Date</span>
        <input type="date" class="input t-finish" value="${esc(t.finished_at || '')}">
      </div>
    </div>
  `;
  container.appendChild(card);
  syncReorderCardControls(container, '.track-card');
  refreshIcons();
};

window.pickTrackSub = function (subId, unitId, subVal, subLabel) {
  pickCSelect(subId, subVal, null, subLabel);
  const defaultUnit = DEFAULT_UNITS[subVal] || 'Episode';
  pickCSelect(unitId, defaultUnit, null, defaultUnit);

  const wrap = document.querySelector(`.c-select[data-cselect="${subId}"]`);
  const card = wrap?.closest('.track-card');
  const minsInp = card?.querySelector('.t-mins');
  if (minsInp) minsInp.value = userPrefs.formatDurations[subVal] ?? DEFAULT_FORMAT_DURATIONS[subVal] ?? 24;
};

window.addRatingGroup = function (g = {}) {
  if (!isAdmin) return;
  const container = document.getElementById('rating-groups-container');
  const nextIndex = container.querySelectorAll('.sg-group-card').length + 1;
  const label = g.label || `Season ${nextIndex}`;
  const unitType = g.unit_type || 'Episode';
  const total = Math.max(1, Number(g.total) || 12);
  const scores = Array.isArray(g.scores) ? g.scores : [];

  const uid = Math.random().toString(36).slice(2, 8);
  const gUnitId = `gunit_${uid}`;

  const card = document.createElement('div');
  card.className = 'sg-group-card';
  card.innerHTML = `
    <div class="sg-edit-header-full">
      <input type="text" class="input sg-g-label" value="${esc(label)}" placeholder="Group Name">

      <div class="c-select" data-cselect="${gUnitId}">
        <input type="hidden" class="sg-g-unit" value="${esc(unitType)}">
        <button type="button" class="c-trigger" onclick="toggleCSelect('${gUnitId}', event)">
          <span id="label-${gUnitId}">${esc(unitType)}</span>
          <i data-lucide="chevron-down"></i>
        </button>
        <div class="c-menu scrollable" onclick="event.stopPropagation()">
          ${UNIT_OPTIONS.map(u => `
            <div class="c-opt ${u === unitType ? 'active' : ''}" data-val="${u}" onclick="pickGroupUnit('${gUnitId}', '${u}')">${u}</div>
          `).join('')}
        </div>
      </div>

      <input type="number" class="input sg-g-total" min="1" max="500" value="${total}" title="Unit count" onchange="rebuildRatingCells(this)">

      <div class="row-gap-sm">
        <div class="reorder-pair">
          <button type="button" class="btn-move btn-card-up" onclick="moveDomCard(this, '.sg-group-card', -1)" title="Move up">
            <i data-lucide="chevron-up"></i>
          </button>
          <button type="button" class="btn-move btn-card-down" onclick="moveDomCard(this, '.sg-group-card', 1)" title="Move down">
            <i data-lucide="chevron-down"></i>
          </button>
        </div>
        <button type="button" class="btn-del-track" onclick="removeDomCard(this, '.sg-group-card')" title="Remove group">
          <i data-lucide="trash-2"></i>
        </button>
      </div>
    </div>
    <div class="sg-edit-cells-grid"></div>
  `;
  container.appendChild(card);
  syncReorderCardControls(container, '.sg-group-card');
  renderRatingGroupCells(card, total, scores, unitType);
  refreshIcons();
};

window.pickGroupUnit = function (gUnitId, unitVal) {
  pickCSelect(gUnitId, unitVal, null, unitVal);
  const wrap = document.querySelector(`.c-select[data-cselect="${gUnitId}"]`);
  const card = wrap?.closest('.sg-group-card');
  if (!card) return;
  const total = Math.max(1, Math.min(500, Number(card.querySelector('.sg-g-total').value) || 1));
  const existing = [...card.querySelectorAll('.sg-edit-cells-grid input')].map(inp => inp.value);
  renderRatingGroupCells(card, total, existing, unitVal);
};

window.rebuildRatingCells = function (totalInput) {
  const card = totalInput.closest('.sg-group-card');
  if (!card) return;
  const total = Math.max(1, Math.min(500, Number(totalInput.value) || 1));
  totalInput.value = total;
  const unitType = card.querySelector('.sg-g-unit')?.value || 'Episode';
  const existing = [...card.querySelectorAll('.sg-edit-cells-grid input')].map(inp => inp.value);
  renderRatingGroupCells(card, total, existing, unitType);
};

function renderRatingGroupCells(card, total, existingScores = [], unitType = 'Episode') {
  const grid = card.querySelector('.sg-edit-cells-grid');
  const prefix = getUnitPrefix(unitType);
  grid.innerHTML = Array.from({ length: total }, (_, idx) => {
    const raw = existingScores[idx];
    const val = raw !== null && raw !== undefined && raw !== '' ? raw : '';
    const tier = getRatingTier(val);
    return `
      <div class="sg-edit-cell" style="background:${tier.bg}; color:${tier.fg};">
        <span class="sg-edit-cell-lbl">${esc(prefix)}${idx + 1}</span>
        <input type="number" step="0.1" min="0" max="10" placeholder="—" value="${esc(val)}" oninput="paintEditRatingCell(this)">
      </div>
    `;
  }).join('');
}

window.paintEditRatingCell = function (inputEl) {
  const cell = inputEl.closest('.sg-edit-cell');
  if (!cell) return;
  const val = inputEl.value.trim();
  const tier = getRatingTier(val);
  cell.style.background = tier.bg;
  cell.style.color = tier.fg;
};

window.openModal = function () {
  if (!isAdmin) return showToast('Admin required', 'lock');
  document.getElementById('entry-form').reset();
  document.getElementById('edit-id').value = '';
  document.getElementById('f-rewatch').value = '0';
  document.getElementById('f-cover').value = '';
  syncPreviewElement('f-cover-preview', '');
  document.getElementById('modal-title').textContent = 'New Entry';
  document.getElementById('entry-context-wrap').style.display = 'none';
  closeEntryContextCascade();
  document.getElementById('api-results').style.display = 'none';
  document.getElementById('tracks-container').innerHTML = '';
  document.getElementById('rating-groups-container').innerHTML = '';
  switchEditSubTab('tracks');
  addTrackRow();
  document.getElementById('entry-modal').classList.add('active');
  syncScrollLock();
  refreshIcons();
};

window.openEdit = function (id, initialTab = 'tracks') {
  if (!isAdmin) return showToast('Admin required', 'lock');
  const item = items.find(x => String(x.id) === String(id));
  if (!item) return;

  document.getElementById('edit-id').value = item.id;
  document.getElementById('modal-title').textContent = 'Edit Entry';
  document.getElementById('f-title').value = item.title || '';
  document.getElementById('f-rating').value = item.rating ?? '';
  document.getElementById('f-rewatch').value = getRewatchCount(item);
  document.getElementById('f-cover').value = item.cover_url || '';
  syncPreviewElement('f-cover-preview', item.cover_url || '');

  document.getElementById('entry-context-wrap').style.display = 'inline-block';
  closeEntryContextCascade();
  document.getElementById('api-results').style.display = 'none';

  const tracksBox = document.getElementById('tracks-container');
  tracksBox.innerHTML = '';
  getTracks(item).forEach(t => addTrackRow(t));

  const groupsBox = document.getElementById('rating-groups-container');
  groupsBox.innerHTML = '';
  getRatingGroups(item).forEach(g => addRatingGroup(g));

  switchEditSubTab(initialTab);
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

  const btn = document.getElementById('btn-save');
  btn.disabled = true;
  btn.textContent = '...';

  const id = document.getElementById('edit-id').value;
  const oldItem = id ? items.find(x => String(x.id) === String(id)) : null;
  const oldCoverUrl = oldItem?.cover_url || '';

  const tracks = [];
  document.querySelectorAll('#tracks-container .track-card').forEach(card => {
    const sub = card.querySelector('.t-sub').value;
    const status = card.querySelector('.t-status').value;
    const unitLabel = card.querySelector('.t-unit').value;
    let progress = Number(card.querySelector('.t-prog').value) || 0;
    const totalUnits = Number(card.querySelector('.t-total').value) || 0;
    const startedAt = card.querySelector('.t-start')?.value || '';
    const finishedAt = card.querySelector('.t-finish')?.value || '';
    const defaultDur = userPrefs.formatDurations[sub] ?? DEFAULT_FORMAT_DURATIONS[sub] ?? 24;
    const rawMins = card.querySelector('.t-mins')?.value;
    const minsPerUnit = rawMins !== undefined && rawMins !== '' ? Number(rawMins) : defaultDur;

    if (status === 'completed' && totalUnits > 0) progress = totalUnits;

    tracks.push({
      subtype: sub,
      status,
      progress,
      total_units: totalUnits,
      unit_label: unitLabel,
      started_at: startedAt,
      finished_at: finishedAt,
      mins_per_unit: minsPerUnit
    });
  });

  if (!tracks.length) {
    btn.disabled = false;
    btn.textContent = 'Save';
    return showToast('Add at least one category', 'alert-circle');
  }

  const ratingGroups = [];
  document.querySelectorAll('#rating-groups-container .sg-group-card').forEach((card, gIdx) => {
    const label = card.querySelector('.sg-g-label')?.value.trim() || `Season ${gIdx + 1}`;
    const unitType = card.querySelector('.sg-g-unit')?.value || 'Episode';
    const total = Math.max(1, Number(card.querySelector('.sg-g-total')?.value) || 1);
    const scores = [...card.querySelectorAll('.sg-edit-cells-grid input')].map(inp => {
      const v = inp.value.trim();
      return v === '' || isNaN(Number(v)) ? null : Number(v);
    });
    ratingGroups.push({ label, unit_type: unitType, total, scores });
  });

  const primary = tracks[0];
  const ratingVal = document.getElementById('f-rating').value;
  const rewatchRaw = Number(document.getElementById('f-rewatch')?.value);
  const rewatchVal = !isNaN(rewatchRaw) && rewatchRaw > 0 ? Math.floor(rewatchRaw) : 0;
  const newCoverUrl = document.getElementById('f-cover').value.trim();

  const payload = {
    title: document.getElementById('f-title').value.trim(),
    category: BASE_CAT_MAP[primary.subtype] || 'anime',
    media_subtype: primary.subtype,
    status: syncMainStatus(tracks),
    progress: primary.progress,
    total_units: primary.total_units,
    unit_label: primary.unit_label,
    rating: ratingVal === '' ? null : Number(ratingVal),
    cover_url: newCoverUrl,
    metadata_json: {
      rewatch: rewatchVal,
      tracks,
      rating_groups: ratingGroups
    },
    updated_at: new Date().toISOString()
  };

  try {
    const res = id
      ? await db.from('media_logs').update(payload).eq('id', id)
      : await db.from('media_logs').insert([payload]);

    if (res.error) throw res.error;

    if (oldCoverUrl && oldCoverUrl !== newCoverUrl) {
      await deleteStorageFilesByUrls([oldCoverUrl]);
    }

    closeModal();
    await loadItems(true);
    showToast('Saved');
  } catch (err) {
    showToast(err.message, 'alert-circle');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save';
  }
};

window.handleDelete = async function () {
  if (!isAdmin) return showToast('Admin required', 'lock');
  const id = document.getElementById('edit-id').value;
  if (!id) return;

  const btn = document.getElementById('btn-confirm-delete-entry');
  if (btn) {
    btn.disabled = true;
    btn.textContent = '...';
  }

  try {
    const targetItem = items.find(x => String(x.id) === String(id));
    const coverToDelete = targetItem?.cover_url || '';

    const { error } = await db.from('media_logs').delete().eq('id', id);
    if (error) throw error;

    if (coverToDelete) await deleteStorageFilesByUrls([coverToDelete]);

    closeModal();
    await loadItems(true);
    showToast('Deleted', 'trash-2');
  } catch (err) {
    showToast(err.message, 'alert-circle');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Yes, Delete';
    }
  }
};

// ==============================================================================
// 16. METADATA SEARCH (MULTI-SOURCE)
// ==============================================================================
window.quickSearch = async function () {
  if (!isAdmin) return;
  const query = document.getElementById('api-query').value.trim();
  if (!query) return;

  const source = document.getElementById('api-source').value;
  const box = document.getElementById('api-results');
  const btn = document.getElementById('btn-api-search');

  box.style.display = 'block';
  box.innerHTML = `<div class="search-item"><span class="muted">Searching...</span></div>`;
  btn.disabled = true;

  try {
    if (source === 'anilist_anime' || source === 'anilist_manga') {
      const type = source === 'anilist_anime' ? 'ANIME' : 'MANGA';
      const gql = `query ($search: String, $type: MediaType) {
        Page(page: 1, perPage: 6) {
          media(search: $search, type: $type) {
            title { romaji english }
            format
            episodes
            chapters
            coverImage { large }
          }
        }
      }`;
      const res = await fetch('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: gql, variables: { search: query, type } })
      });
      const json = await res.json();
      quickResults = (json.data?.Page?.media || []).map(m => {
        const fmt = (m.format || '').toUpperCase();
        let subtype = type === 'ANIME' ? 'anime' : 'manga';
        if (fmt === 'MOVIE') subtype = 'movie';
        else if (fmt === 'OVA' || fmt === 'ONA' || fmt === 'SPECIAL') subtype = 'ova';
        else if (fmt === 'NOVEL') subtype = 'light_novel';
        else if (fmt === 'ONE_SHOT') subtype = 'manga';
        return {
          title: m.title.english || m.title.romaji,
          subtype,
          total_units: m.episodes || m.chapters || 0,
          cover_url: m.coverImage?.large || ''
        };
      });
    } else if (source === 'tvmaze') {
      const res = await fetch(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(query)}`);
      const json = await res.json();
      quickResults = (json || []).slice(0, 6).map(x => ({
        title: x.show?.name || query,
        subtype: 'tv',
        total_units: 0,
        cover_url: x.show?.image?.medium || x.show?.image?.original || ''
      }));
    } else if (source === 'openlibrary') {
      const res = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=6`);
      const json = await res.json();
      quickResults = (json.docs || []).map(d => ({
        title: d.title,
        subtype: 'book',
        total_units: d.number_of_pages_median || 0,
        cover_url: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : ''
      }));
    } else if (source === 'vndb') {
      const res = await fetch('https://api.vndb.org/kana/vn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filters: ['search', '=', query], fields: 'title, image.url', results: 6 })
      });
      const json = await res.json();
      quickResults = (json.results || []).map(v => ({
        title: v.title,
        subtype: 'vn',
        total_units: 0,
        cover_url: v.image?.url || ''
      }));
    }

    if (!quickResults.length) {
      box.innerHTML = `<div class="search-item"><span class="muted">No results.</span></div>`;
      return;
    }

    box.innerHTML = quickResults.map((r, i) => `
      <div class="search-item">
        <div class="search-item-left">
          <img src="${esc(r.cover_url || 'https://placehold.co/40x56/121215/52525b?text=+')}" alt="">
          <div class="item-info">
            <div class="item-title">${esc(r.title)}</div>
            <div class="item-meta">${esc(LABELS[r.subtype] || r.subtype)}</div>
          </div>
        </div>
        <div class="search-item-actions">
          <button type="button" class="btn btn-ghost btn-xs" onclick="applyQuickResult(${i})">Fill</button>
          <button type="button" class="btn btn-primary btn-xs" onclick="appendTrackFromResult(${i})">+ Add</button>
        </div>
      </div>
    `).join('');
  } catch (err) {
    box.innerHTML = `<div class="search-item"><span class="muted">${esc(err.message)}</span></div>`;
  } finally {
    btn.disabled = false;
  }
};

window.applyQuickResult = function (idx) {
  const r = quickResults[idx];
  if (!r) return;
  document.getElementById('f-title').value = r.title;
  document.getElementById('f-cover').value = r.cover_url;
  syncPreviewElement('f-cover-preview', r.cover_url);
  document.getElementById('tracks-container').innerHTML = '';
  addTrackRow({
    subtype: r.subtype,
    status: 'ongoing',
    progress: 0,
    total_units: r.total_units,
    unit_label: DEFAULT_UNITS[r.subtype] || 'Episode'
  });
  document.getElementById('api-results').style.display = 'none';
};

window.appendTrackFromResult = function (idx) {
  const r = quickResults[idx];
  if (!r) return;
  if (!document.getElementById('f-title').value.trim()) document.getElementById('f-title').value = r.title;
  if (!document.getElementById('f-cover').value.trim() && r.cover_url) {
    document.getElementById('f-cover').value = r.cover_url;
    syncPreviewElement('f-cover-preview', r.cover_url);
  }
  addTrackRow({
    subtype: r.subtype,
    status: 'ongoing',
    progress: 0,
    total_units: r.total_units,
    unit_label: DEFAULT_UNITS[r.subtype] || 'Episode'
  });
  document.getElementById('api-results').style.display = 'none';
};

// ==============================================================================
// 17. NOTES FEED (USING CLEAN 'notes' TABLE)
// ==============================================================================
async function loadNotes(preserveScroll = true) {
  const savedScrollY = preserveScroll ? (window.scrollY || document.documentElement.scrollTop || 0) : 0;
  try {
    const { data, error } = await db
      .from('notes')
      .select('id, content, created_at, updated_at')
      .order('created_at', { ascending: false });
    if (!error && data) {
      notes = data;
      if (isAdmin) safeJsonSet('ml_notes', notes);
    }
  } catch {
    if (isAdmin) notes = safeJsonGet('ml_notes', []);
  }
  renderNotes();
  renderHome();

  if (preserveScroll && savedScrollY > 0) {
    requestAnimationFrame(() => {
      window.scrollTo({ top: savedScrollY, behavior: 'instant' });
    });
  }
}

window.renderNotes = function () {
  const container = document.getElementById('notes-container');
  const q = (document.getElementById('note-search')?.value || '').toLowerCase().trim();
  const filtered = notes.filter(n => !q || (n.content || '').toLowerCase().includes(q));

  if (!filtered.length) {
    container.innerHTML = `<div class="empty-state">No notes yet.</div>`;
    return;
  }

  const authorName = profile.name || 'Archive';
  const authorAvatar = profile.avatar || 'https://placehold.co/120x120/121215/52525b?text=+';

  container.innerHTML = filtered.map(n => `
    <article class="post-card">
      <div class="post-header">
        <div class="post-author">
          <img class="post-avatar" src="${esc(authorAvatar)}" alt="">
          <div>
            <div class="post-author-name">${esc(authorName)}</div>
            <div class="post-date">${esc(formatPostDate(n.created_at || n.updated_at))}</div>
          </div>
        </div>
        ${isAdmin ? `
          <button type="button" class="btn btn-ghost btn-xs" onclick="openNoteModal('${esc(n.id)}')">
            <i data-lucide="pencil"></i>
            <span>Edit</span>
          </button>
        ` : ''}
      </div>
      <div class="post-content">${esc(n.content)}</div>
    </article>
  `).join('');
  refreshIcons();
};

window.openNoteModal = function (id = '') {
  if (!isAdmin) return showToast('Admin required', 'lock');
  const note = id ? notes.find(n => String(n.id) === String(id)) : null;

  document.getElementById('note-id').value = note ? note.id : '';
  document.getElementById('note-modal-title').textContent = note ? 'Edit Note' : 'New Note';
  document.getElementById('note-content').value = note ? (note.content || '') : '';
  document.getElementById('btn-delete-note').style.display = note ? 'inline-flex' : 'none';

  document.getElementById('note-modal').classList.add('active');
  syncScrollLock();
  refreshIcons();
};

window.closeNoteModal = function () {
  document.getElementById('note-modal').classList.remove('active');
  syncScrollLock();
};

window.saveNote = async function (e) {
  e.preventDefault();
  if (!isAdmin) return showToast('Admin required', 'lock');

  const btn = document.getElementById('btn-publish-note');
  btn.disabled = true;
  btn.textContent = '...';

  const id = document.getElementById('note-id').value;
  const content = document.getElementById('note-content').value.trim();

  if (!content) {
    btn.disabled = false;
    btn.textContent = 'Save';
    return showToast('Content required', 'alert-circle');
  }

  try {
    const now = new Date().toISOString();
    const res = id
      ? await db.from('notes').update({ content, updated_at: now }).eq('id', id)
      : await db.from('notes').insert([{ content, created_at: now, updated_at: now }]);

    if (res.error) throw res.error;
    closeNoteModal();
    await loadNotes(true);
    showToast('Saved');
  } catch (err) {
    showToast(err.message, 'alert-circle');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save';
  }
};

window.deleteNote = async function () {
  if (!isAdmin) return showToast('Admin required', 'lock');
  const id = document.getElementById('note-id').value;
  if (!id) return;

  try {
    const { error } = await db.from('notes').delete().eq('id', id);
    if (error) throw error;
    closeNoteModal();
    await loadNotes(true);
    showToast('Deleted', 'trash-2');
  } catch (err) {
    showToast(err.message, 'alert-circle');
  }
};

// ==============================================================================
// 18. BACKUP EXPORT / IMPORT
// ==============================================================================
window.exportBackup = function () {
  if (!isAdmin) return showToast('Admin required', 'lock');
  const data = {
    exported_at: new Date().toISOString(),
    profile,
    preferences: userPrefs,
    media_logs: items,
    notes
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `archive-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast('Exported', 'download');
};

window.importBackup = async function (input) {
  if (!isAdmin) return showToast('Admin required', 'lock');
  const file = input.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    if (parsed.preferences) {
      if (Array.isArray(parsed.preferences.graphColors)) userPrefs.graphColors = parsed.preferences.graphColors;
      if (parsed.preferences.formatDurations) userPrefs.formatDurations = { ...DEFAULT_FORMAT_DURATIONS, ...parsed.preferences.formatDurations };
      safeJsonSet('ml_prefs', userPrefs);
    }
    if (parsed.profile) {
      profile = { ...DEFAULT_PROFILE, ...parsed.profile };
      safeJsonSet('ml_profile', profile);
      renderProfile();
    }
    if (Array.isArray(parsed.media_logs) && parsed.media_logs.length) {
      const cleanLogs = parsed.media_logs.map(({ id, ...rest }) => rest);
      const { error } = await db.from('media_logs').insert(cleanLogs);
      if (error) throw error;
    }
    const backupNotes = Array.isArray(parsed.notes) ? parsed.notes : (Array.isArray(parsed.media_notes) ? parsed.media_notes : []);
    if (backupNotes.length) {
      const cleanNotes = backupNotes.map(({ id, title, ...rest }) => rest);
      await db.from('notes').insert(cleanNotes);
    }
    await Promise.all([loadItems(false), loadNotes(false)]);
    showToast('Imported', 'upload');
  } catch (err) {
    showToast(err.message, 'alert-circle');
  } finally {
    input.value = '';
  }
};
