// ==============================================================================
// 1. SUPABASE CONFIGURATION
// ==============================================================================
const SUPABASE_URL = 'https://uendrdxiixmikkeanlod.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVlbmRyZHhpaXhtaWtrZWFubG9kIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ5NDY2MDQsImV4cCI6MjExMDUyMjYwNH0.RDOdaZ9qtcF9oFyvLqQLAHPYQUJLsBfFmGVQa0BLAnI';
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const STORAGE_BUCKET = 'media-images';

// ==============================================================================
// 2. STATE & EXPANDED MEDIA / UNIT CONSTANTS
// ==============================================================================
let items = [];
let notes = [];
let hasLoadedItemsOnce = false;
let viewMode = 'grid';
let isAdmin = false;
let quickResults = [];
let urlModalContext = { targetInputId: null, previewId: null };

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

const UNIT_OPTIONS = [
  'Episode',
  'Chapter',
  'Volume',
  'Route',
  'Ending',
  'Season',
  'Part',
  'Arc',
  'Issue',
  'Movie',
  'Page',
  'Stage / Level',
  'Achievement',
  'Hour',
  'Session',
  'Track',
  'Percent'
];

const BASE_CAT_MAP = {
  anime: 'anime',
  donghua: 'anime',
  ova: 'anime',
  movie: 'movie',
  tv: 'tv',
  drama: 'tv',
  manga: 'manga',
  manhwa: 'manga',
  manhua: 'manga',
  webtoon: 'manga',
  comic: 'manga',
  light_novel: 'book',
  web_novel: 'book',
  novel: 'book',
  book: 'book',
  audiobook: 'book',
  podcast: 'tv',
  game: 'game',
  vn: 'vn'
};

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
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// ==============================================================================
// 3. BACK TO TOP & SCROLL POSITION PRESERVATION
// ==============================================================================
window.scrollToTop = function () {
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

function updateBackToTopVisibility() {
  const btn = document.getElementById('btn-back-to-top');
  if (!btn) return;
  const scrollPos = window.scrollY || document.documentElement.scrollTop || 0;
  btn.classList.toggle('visible', scrollPos > 280);
}

window.addEventListener('scroll', updateBackToTopVisibility, { passive: true });

// ==============================================================================
// 4. TOAST NOTIFICATION SYSTEM
// ==============================================================================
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
// 5. TOPBAR NAVIGATION DRAWER, MODAL LOCK & SMART DROPDOWNS
// ==============================================================================
function syncScrollLock() {
  const hasModal = Boolean(document.querySelector('.modal-overlay.active'));
  document.body.classList.toggle('modal-open', hasModal);
}

window.toggleNavMenu = function () {
  const drawer = document.getElementById('nav-drawer');
  const btn = document.getElementById('btn-nav-toggle');
  const open = !drawer.classList.contains('open');
  drawer.classList.toggle('open', open);
  btn.classList.toggle('active', open);
};

function closeNavMenu() {
  document.getElementById('nav-drawer')?.classList.remove('open');
  document.getElementById('btn-nav-toggle')?.classList.remove('active');
}

document.addEventListener('click', (e) => {
  if (!e.target.closest('.nav-menu-wrap')) {
    closeNavMenu();
  }
  if (!e.target.closest('.c-select')) {
    document.querySelectorAll('.c-select.open').forEach(el => {
      el.classList.remove('open', 'open-up');
    });
  }
  if (!e.target.closest('.context-menu-wrap')) {
    document.getElementById('entry-context-menu')?.classList.remove('open');
  }
});

window.toggleEntryContextMenu = function () {
  if (!isAdmin) return;
  document.getElementById('entry-context-menu')?.classList.toggle('open');
};

window.toggleCSelect = function (id) {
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
  wrap.classList.toggle('has-filter', val !== 'all' && val !== 'rating');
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
// 6. SUPABASE STORAGE CLEANUP, PASTE URL MODAL & IMAGE UPLOAD HELPERS (ADMIN ONLY)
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

window.openUrlModal = function (targetInputId, previewId, title = 'Paste Image URL') {
  if (!isAdmin) return showToast('Admin access required', 'lock');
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
  if (e.target && e.target.id === 'custom-url-input') {
    updateUrlLivePreview(e.target.value);
  }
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
    showToast('Image URL applied', 'link');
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
  if (!data?.publicUrl) throw new Error('Failed to get public URL');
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
    img.src = url || 'https://placehold.co/240x240/121215/52525b?text=No+Cover';
    return;
  }

  img.src = url || 'https://placehold.co/120x120/121215/52525b?text=+';
}

window.uploadImageFile = async function (inputEl, targetInputId, folder = 'general', previewId = null) {
  if (!isAdmin) {
    inputEl.value = '';
    return showToast('Admin access required', 'lock');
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
      if (!isSavedCover) {
        await deleteStorageFilesByUrls([prevUrl]);
      }
    }

    showToast('Image uploaded', 'image');
  } catch (err) {
    showToast('Upload failed: ' + err.message, 'alert-circle');
  } finally {
    if (span) span.textContent = orig;
    inputEl.value = '';
  }
};

window.clearCoverPreview = function () {
  if (!isAdmin) return;
  document.getElementById('f-cover').value = '';
  syncPreviewElement('f-cover-preview', '');
  showToast('Cover removed', 'trash-2');
};

window.clearAvatarPreview = function () {
  if (!isAdmin) return;
  document.getElementById('set-avatar').value = '';
  syncPreviewElement('preview-set-avatar', '');
  showToast('Avatar removed', 'trash-2');
};

window.clearBannerPreview = function () {
  if (!isAdmin) return;
  document.getElementById('set-banner').value = '';
  syncPreviewElement('preview-set-banner', '');
  showToast('Banner removed', 'trash-2');
};

// ==============================================================================
// 7. DATA HELPERS & AUTH GUARD
// ==============================================================================
function getSubtype(item) {
  const raw = (item.media_subtype || item.category || 'anime').toLowerCase();
  return LABELS[raw] ? raw : 'anime';
}

function getTracks(item) {
  const meta = item.metadata_json || {};
  const sub = getSubtype(item);
  if (Array.isArray(meta.tracks) && meta.tracks.length > 0) {
    return meta.tracks.map(t => ({
      subtype: t.subtype || sub,
      status: t.status || item.status || 'ongoing',
      progress: Number(t.progress) || 0,
      total_units: Number(t.total_units) || 0,
      unit_label: t.unit_label || DEFAULT_UNITS[t.subtype || sub] || 'Episode'
    }));
  }
  return [{
    subtype: sub,
    status: item.status || 'ongoing',
    progress: Number(item.progress) || 0,
    total_units: Number(item.total_units) || 0,
    unit_label: item.unit_label || DEFAULT_UNITS[sub] || 'Episode'
  }];
}

function getCombinedCompactUnits(tracks) {
  let done = 0;
  let total = 0;
  tracks.forEach(t => {
    done += Number(t.progress) || 0;
    total += Number(t.total_units) || 0;
  });
  return total > 0 ? `${done}/${total}` : `${done}`;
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
  } else {
    clearLocalCaches();
    profile = { ...DEFAULT_PROFILE };
    closeModal();
    closeNoteModal();
    closeUrlModal();
  }

  document.getElementById('btn-add-entry').style.display = isAdmin ? 'inline-flex' : 'none';
  document.getElementById('btn-new-note').style.display = isAdmin ? 'inline-flex' : 'none';
  document.getElementById('admin-profile-section').style.display = isAdmin ? 'flex' : 'none';
  document.getElementById('admin-data-section').style.display = isAdmin ? 'flex' : 'none';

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
  showToast('Signed in as Admin', 'shield-check');
};

window.handleLogout = async function () {
  await db.auth.signOut();
  clearLocalCaches();
  await checkAuth();
  await Promise.all([loadProfileDb(), loadItems(false), loadNotes(false)]);
  showToast('Signed out', 'log-out');
};

// ==============================================================================
// 8. PROFILE & SOCIAL LINKS (SYNCED WITH TOPBAR)
// ==============================================================================
async function loadProfileDb() {
  try {
    const { data, error } = await db.from('site_profile').select('*').eq('id', 'main').single();
    if (!error && data) {
      profile = {
        name: data.name || 'Archive',
        handle: data.handle || '',
        avatar: data.avatar || 'https://placehold.co/120x120/121215/52525b?text=+',
        banner: data.banner || '',
        bio: data.bio || '',
        socials: Array.isArray(data.socials) ? data.socials : []
      };
      if (isAdmin) safeJsonSet('ml_profile', profile);
      renderProfile();
      renderHome();
      renderNotes();
    }
  } catch {}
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

  const socials = (profile.socials || []).filter(s => s.url);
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
  }
  refreshIcons();
}

window.addSocialRow = function (s = { label: '', url: '' }) {
  if (!isAdmin) return;
  const row = document.createElement('div');
  row.className = 'social-edit-row';
  row.innerHTML = `
    <input type="text" class="input s-label" placeholder="Platform (GitHub)" value="${esc(s.label)}">
    <input type="url" class="input s-url" placeholder="https://..." value="${esc(s.url)}">
    <button type="button" class="btn-del-track" onclick="this.parentElement.remove()" title="Remove link">
      <i data-lucide="x"></i>
    </button>
  `;
  document.getElementById('socials-editor').appendChild(row);
  refreshIcons();
};

window.saveProfile = async function (e) {
  e.preventDefault();
  if (!isAdmin) return showToast('Admin access required', 'lock');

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
    ...profile,
    updated_at: new Date().toISOString()
  });
  if (error) return showToast('DB Error: ' + error.message, 'alert-circle');

  const staleUrls = [];
  if (oldAvatar && oldAvatar !== newAvatar) staleUrls.push(oldAvatar);
  if (oldBanner && oldBanner !== newBanner) staleUrls.push(oldBanner);
  if (staleUrls.length) await deleteStorageFilesByUrls(staleUrls);

  showToast('Profile saved');
};

// ==============================================================================
// 9. NAVIGATION & ANALYTICS ENGINE (HOME + FULL STATS)
// ==============================================================================
window.switchPage = function (page) {
  closeNavMenu();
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

function computeMediaStats() {
  const statusCounts = { ongoing: 0, completed: 0, planned: 0, on_hold: 0, dropped: 0 };
  const categoryMap = {};
  const unitTotals = {};
  const ratingBuckets = { 10: 0, 9: 0, 8: 0, 7: 0, 6: 0, 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

  let totalTracks = 0;
  let totalUnitsDone = 0;
  let ratingSum = 0;
  let ratedCount = 0;

  items.forEach(item => {
    const tracks = getTracks(item);
    const mainSt = syncMainStatus(tracks);
    if (statusCounts[mainSt] !== undefined) statusCounts[mainSt]++;

    const r = Number(item.rating);
    const hasRating = item.rating !== null && item.rating !== '' && !isNaN(r) && r > 0;
    if (hasRating) {
      ratingSum += r;
      ratedCount++;
      const bucket = Math.min(10, Math.max(1, Math.round(r)));
      ratingBuckets[bucket] = (ratingBuckets[bucket] || 0) + 1;
    }

    const seenSubtypesForItem = new Set();

    tracks.forEach(t => {
      totalTracks++;
      const prog = Number(t.progress) || 0;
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
          completedCount: 0,
          unitsDone: 0,
          ratingSum: 0,
          ratedCount: 0
        };
      }
      categoryMap[sub].trackCount++;
      if (t.status === 'completed') categoryMap[sub].completedCount++;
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
  const completionRate = items.length > 0 ? Math.round((statusCounts.completed / items.length) * 100) : 0;

  const categoriesSorted = Object.values(categoryMap).sort((a, b) => b.titleCount - a.titleCount);
  const topRated = items
    .filter(x => Number(x.rating) > 0)
    .sort((a, b) => Number(b.rating) - Number(a.rating))
    .slice(0, 6);

  return {
    totalTitles: items.length,
    totalTracks,
    statusCounts,
    completionRate,
    avgRating,
    ratedCount,
    totalUnitsDone,
    unitTotals,
    ratingBuckets,
    categoriesSorted,
    topRated
  };
}

// ==============================================================================
// 10. HOME PAGE RENDERER
// ==============================================================================
window.renderHome = function () {
  const stats = computeMediaStats();

  const statsGrid = document.getElementById('home-stats-grid');
  if (statsGrid) {
    statsGrid.innerHTML = `
      <div class="stat-mini-card">
        <span class="stat-mini-val">${stats.totalTitles}</span>
        <span class="stat-mini-label">Total Entries</span>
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
        <span class="stat-mini-val">${stats.totalUnitsDone.toLocaleString()}</span>
        <span class="stat-mini-label">Units Logged</span>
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
      mediaBox.innerHTML = `<div class="empty-state">No ongoing or planned media yet.</div>`;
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

        const pct = primary.unit_label === 'Percent'
          ? Math.min(100, Math.max(0, primary.progress))
          : (primary.total_units > 0
            ? Math.min(100, Math.max(0, Math.round((primary.progress / primary.total_units) * 100)))
            : (mainSt === 'ongoing' && primary.progress > 0 ? 40 : 0));

        return `
          <div class="home-media-card" onclick="openDetailModal('${esc(item.id)}')">
            <img class="home-media-thumb" src="${esc(cover)}" alt="" loading="lazy">
            <div class="home-media-info">
              <div class="home-media-top">
                <div class="home-media-title">${esc(item.title)}</div>
                <span class="unit-pill">${esc(unitCompact)}</span>
              </div>
              <div class="home-media-sub">${esc(catsLabel)} · ${esc(stLabel)}</div>
              <div class="progress-track-bar">
                <div class="progress-track-fill" style="width:${pct}%"></div>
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
      notesBox.innerHTML = `<div class="empty-state">No notes posted yet.</div>`;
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
// 11. FULL STATS PAGE RENDERER
// ==============================================================================
window.renderStats = function () {
  const container = document.getElementById('stats-container');
  if (!container) return;

  const s = computeMediaStats();
  const totalForBar = Math.max(1, s.totalTitles);

  const statusMeta = [
    { key: 'completed', label: 'Completed', color: '#ffffff' },
    { key: 'ongoing', label: 'In Progress', color: '#a1a1aa' },
    { key: 'planned', label: 'Planned', color: '#52525b' },
    { key: 'on_hold', label: 'On Hold', color: '#3f3f46' },
    { key: 'dropped', label: 'Dropped', color: '#27272a' }
  ];

  const stackedSegmentsHtml = s.totalTitles > 0
    ? statusMeta.map(st => {
        const count = s.statusCounts[st.key] || 0;
        const pct = (count / totalForBar) * 100;
        return pct > 0 ? `<div style="width:${pct}%; background:${st.color};" title="${st.label}: ${count}"></div>` : '';
      }).join('')
    : '';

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

  const unitEntries = Object.entries(s.unitTotals).sort((a, b) => b[1] - a[1]);
  const unitsHtml = unitEntries.length
    ? unitEntries.map(([unit, total]) => `
        <div class="unit-stat-box">
          <div class="unit-stat-num">${total.toLocaleString()}</div>
          <div class="unit-stat-lbl">${esc(unit)}${total !== 1 ? 's' : ''}</div>
        </div>
      `).join('')
    : `<div class="muted">No units recorded yet.</div>`;

  const maxBucket = Math.max(1, ...Object.values(s.ratingBuckets));
  const scoreBarsHtml = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map(score => {
    const count = s.ratingBuckets[score] || 0;
    const widthPct = Math.round((count / maxBucket) * 100);
    return `
      <div class="bar-chart-row">
        <span class="bar-chart-label">${score}</span>
        <div class="bar-chart-track">
          <div class="bar-chart-fill" style="width:${widthPct}%"></div>
        </div>
        <span class="bar-chart-val">${count}</span>
      </div>
    `;
  }).join('');

  const categoriesHtml = s.categoriesSorted.length
    ? s.categoriesSorted.map(c => {
        const avgCat = c.ratedCount > 0 ? (c.ratingSum / c.ratedCount).toFixed(1) : '—';
        return `
          <div class="cat-stat-row">
            <div class="cat-stat-left">
              <div class="cat-stat-name">${esc(c.label)}</div>
              <div class="cat-stat-meta">${c.titleCount} title${c.titleCount !== 1 ? 's' : ''} · ${c.completedCount} completed · ${c.unitsDone.toLocaleString()} units</div>
            </div>
            <div class="cat-stat-badges">
              <span class="unit-pill">★ ${avgCat}</span>
            </div>
          </div>
        `;
      }).join('')
    : `<div class="muted">No categories logged yet.</div>`;

  const topRatedHtml = s.topRated.length
    ? s.topRated.map((item, idx) => {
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
            <span class="unit-pill">${Number(item.rating).toFixed(1)}</span>
          </div>
        `;
      }).join('')
    : `<div class="muted">No rated titles yet.</div>`;

  const recentItemsHtml = items.slice(0, 5).map(item => `
    <div class="top-rated-row" onclick="openDetailModal('${esc(item.id)}')">
      <div class="item-info">
        <div class="item-title">${esc(item.title)}</div>
        <div class="item-meta">${esc(STATUS_LABELS[syncMainStatus(getTracks(item))] || item.status)} · ${esc(formatShortDate(item.updated_at))}</div>
      </div>
      <span class="unit-pill">${esc(getCombinedCompactUnits(getTracks(item)))}</span>
    </div>
  `).join('') || `<div class="muted">No activity yet.</div>`;

  container.innerHTML = `
    <div class="stats-hero-grid">
      <div class="stat-mini-card">
        <span class="stat-mini-val">${s.totalTitles}</span>
        <span class="stat-mini-label">Unique Titles (${s.totalTracks} Tracks)</span>
      </div>
      <div class="stat-mini-card">
        <span class="stat-mini-val">${s.completionRate}%</span>
        <span class="stat-mini-label">Completion Rate (${s.statusCounts.completed}/${s.totalTitles})</span>
      </div>
      <div class="stat-mini-card">
        <span class="stat-mini-val">${s.avgRating > 0 ? s.avgRating.toFixed(2) : '—'}</span>
        <span class="stat-mini-label">Mean Score (${s.ratedCount} Rated)</span>
      </div>
      <div class="stat-mini-card">
        <span class="stat-mini-val">${notes.length}</span>
        <span class="stat-mini-label">Published Notes</span>
      </div>
    </div>

    <div class="stats-two-col">
      <div class="stats-card">
        <div class="stats-card-head">
          <h3>Status Distribution</h3>
          <span class="muted">${s.totalTitles} total</span>
        </div>
        <div class="stacked-bar-wrap">${stackedSegmentsHtml}</div>
        <div class="status-legend-list">${statusLegendHtml}</div>
      </div>

      <div class="stats-card">
        <div class="stats-card-head">
          <h3>Consumption by Unit</h3>
          <span class="muted">${s.totalUnitsDone.toLocaleString()} total</span>
        </div>
        <div class="unit-totals-grid">${unitsHtml}</div>
      </div>
    </div>

    <div class="stats-two-col">
      <div class="stats-card">
        <div class="stats-card-head">
          <h3>Score Distribution</h3>
          <span class="muted">1–10 scale</span>
        </div>
        <div class="bar-chart-list">${scoreBarsHtml}</div>
      </div>

      <div class="stats-card">
        <div class="stats-card-head">
          <h3>Breakdown by Format</h3>
          <span class="muted">${s.categoriesSorted.length} formats</span>
        </div>
        <div class="cat-table-list">${categoriesHtml}</div>
      </div>
    </div>

    <div class="stats-two-col">
      <div class="stats-card">
        <div class="stats-card-head">
          <h3>Highest Rated</h3>
          <span class="muted">Top ${s.topRated.length}</span>
        </div>
        <div class="top-rated-list">${topRatedHtml}</div>
      </div>

      <div class="stats-card">
        <div class="stats-card-head">
          <h3>Recent Activity</h3>
          <span class="muted">Latest updates</span>
        </div>
        <div class="top-rated-list">${recentItemsHtml}</div>
      </div>
    </div>
  `;
};

// ==============================================================================
// 12. MEDIA LIST LOADING & RENDERING (PRESERVES SCROLL ON UPDATE)
// ==============================================================================
async function loadItems(preserveScroll = true) {
  const savedScrollY = preserveScroll ? (window.scrollY || document.documentElement.scrollTop || 0) : 0;
  const container = document.getElementById('media-container');

  if (!hasLoadedItemsOnce) {
    container.innerHTML = `<div class="empty-state">Loading entries...</div>`;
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

window.renderList = function () {
  const container = document.getElementById('media-container');
  const q = document.getElementById('search-input').value.toLowerCase().trim();
  const catFilter = document.getElementById('cat-filter').value;
  const statusFilter = document.getElementById('status-filter').value;
  const sortBy = document.getElementById('sort-filter').value;

  let filtered = items.filter(item => {
    const tracks = getTracks(item);
    const allCats = tracks.map(t => t.subtype);
    const mainStatus = syncMainStatus(tracks);

    if (catFilter !== 'all' && !allCats.includes(catFilter)) return false;
    if (statusFilter !== 'all' && mainStatus !== statusFilter) return false;
    if (q && !(item.title || '').toLowerCase().includes(q)) return false;
    return true;
  });

  filtered.sort((a, b) => {
    if (sortBy === 'title') return (a.title || '').localeCompare(b.title || '');
    if (sortBy === 'rating') {
      const diff = (Number(b.rating) || 0) - (Number(a.rating) || 0);
      return diff !== 0 ? diff : new Date(b.updated_at || 0) - new Date(a.updated_at || 0);
    }
    return new Date(b.updated_at || 0) - new Date(a.updated_at || 0);
  });

  if (!filtered.length) {
    container.className = 'media-list';
    container.innerHTML = `<div class="empty-state">No entries found.</div>`;
    return;
  }

  if (viewMode === 'grid') {
    container.className = 'media-grid';
    container.innerHTML = filtered.map(item => {
      const tracks = getTracks(item);
      const catsLabel = [...new Set(tracks.map(t => LABELS[t.subtype] || t.subtype))].join(' · ');
      const cover = item.cover_url || 'https://placehold.co/300x450/121215/52525b?text=No+Cover';
      const ratingNum = Number(item.rating);

      return `
        <div class="grid-card" onclick="openDetailModal('${esc(item.id)}')">
          <div class="grid-cover">
            <span class="grid-badge">${esc(catsLabel)}</span>
            ${ratingNum > 0 ? `<span class="grid-rating-tag">${ratingNum.toFixed(1)}</span>` : ''}
            <img src="${esc(cover)}" alt="" loading="lazy">
          </div>
          <div class="grid-body">
            <div class="grid-title">${esc(item.title)}</div>
          </div>
        </div>
      `;
    }).join('');
    return;
  }

  container.className = 'media-list';
  container.innerHTML = filtered.map(item => {
    const tracks = getTracks(item);
    const catsLabel = [...new Set(tracks.map(t => LABELS[t.subtype] || t.subtype))].join(' · ');
    const mainStatus = STATUS_LABELS[syncMainStatus(tracks)] || item.status;
    const cover = item.cover_url || 'https://placehold.co/80x110/121215/52525b?text=+';
    const ratingText = Number(item.rating) > 0 ? ` · ${Number(item.rating).toFixed(1)}` : '';
    const combinedUnits = getCombinedCompactUnits(tracks);

    return `
      <div class="list-item" onclick="openDetailModal('${esc(item.id)}')">
        <div class="item-left">
          <img class="item-thumb" src="${esc(cover)}" alt="" loading="lazy">
          <div class="item-info">
            <div class="item-title">${esc(item.title)}</div>
            <div class="item-meta">${esc(catsLabel)} · ${esc(mainStatus)}${esc(ratingText)}</div>
          </div>
        </div>
        <span class="unit-pill">${esc(combinedUnits)}</span>
      </div>
    `;
  }).join('');
};

// ==============================================================================
// 13. ENTRY DETAILS MODAL
// ==============================================================================
window.openDetailModal = function (id) {
  const item = items.find(x => String(x.id) === String(id));
  if (!item) return;

  const tracks = getTracks(item);
  const mainStatusKey = syncMainStatus(tracks);
  const mainStatus = STATUS_LABELS[mainStatusKey] || item.status;
  const cover = item.cover_url || 'https://placehold.co/180x260/121215/52525b?text=No+Cover';
  const ratingNum = Number(item.rating);

  const tracksHtml = tracks.map(t => {
    const catName = LABELS[t.subtype] || t.subtype;
    const stName = STATUS_LABELS[t.status] || t.status;
    const hasTotal = t.total_units > 0;
    const unitText = t.unit_label === 'Percent'
      ? `${t.progress}%`
      : (hasTotal
        ? `${t.progress} / ${t.total_units} ${t.unit_label}${t.total_units > 1 ? 's' : ''}`
        : `${t.progress} ${t.unit_label}${t.progress !== 1 ? 's' : ''}`);

    const pct = t.unit_label === 'Percent'
      ? Math.min(100, Math.max(0, t.progress))
      : (hasTotal
        ? Math.min(100, Math.max(0, Math.round((t.progress / t.total_units) * 100)))
        : (t.status === 'completed' ? 100 : (t.progress > 0 ? 35 : 0)));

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
          <div class="progress-track-fill" style="width:${pct}%"></div>
        </div>
      </div>
    `;
  }).join('');

  document.getElementById('detail-body').innerHTML = `
    <div class="detail-hero">
      <img class="detail-cover" src="${esc(cover)}" alt="">
      <div class="detail-info">
        <div class="detail-title">${esc(item.title)}</div>
        <div class="detail-meta-line">
          <span class="detail-status-indicator">
            <span class="status-dot ${mainStatusKey === 'planned' ? 'muted-dot' : ''}"></span>
            <span>${esc(mainStatus)}</span>
          </span>
          ${ratingNum > 0 ? `
            <span>·</span>
            <span class="detail-rating-text">
              <i data-lucide="star"></i>
              <span>${ratingNum.toFixed(1)} / 10</span>
            </span>
          ` : ''}
        </div>
      </div>
    </div>

    <div class="field">
      <label>Tracking Breakdown (${tracks.length})</label>
      <div class="detail-tracks-list">${tracksHtml}</div>
    </div>
  `;

  const footer = document.getElementById('detail-footer');
  if (isAdmin) {
    footer.style.display = 'flex';
    footer.innerHTML = `
      <button type="button" class="btn btn-ghost" onclick="closeDetailModal()">Close</button>
      <button type="button" class="btn btn-primary" onclick="closeDetailModal(); openEdit('${esc(item.id)}')">
        <i data-lucide="pencil"></i>
        <span>Edit Entry</span>
      </button>
    `;
  } else {
    footer.style.display = 'none';
    footer.innerHTML = '';
  }

  document.getElementById('detail-modal').classList.add('active');
  syncScrollLock();
  refreshIcons();
};

window.closeDetailModal = function () {
  document.getElementById('detail-modal').classList.remove('active');
  syncScrollLock();
};

// ==============================================================================
// 14. EDIT ENTRY MODAL (ADMIN-PROTECTED)
// ==============================================================================
window.addTrackRow = function (t = {}, isFirst = false) {
  if (!isAdmin) return;
  const filterCat = document.getElementById('cat-filter')?.value;
  const sub = t.subtype || (filterCat && filterCat !== 'all' ? filterCat : 'anime');
  const status = t.status || 'ongoing';
  const unit = t.unit_label || DEFAULT_UNITS[sub] || 'Episode';

  const uid = Math.random().toString(36).slice(2, 8);
  const subId = `tsub_${uid}`;
  const stId = `tst_${uid}`;
  const unitId = `tunit_${uid}`;

  const card = document.createElement('div');
  card.className = 'track-card';
  card.innerHTML = `
    <div class="track-row-1">
      <div class="c-select" data-cselect="${subId}">
        <input type="hidden" class="t-sub" value="${esc(sub)}">
        <button type="button" class="c-trigger" onclick="toggleCSelect('${subId}')">
          <span id="label-${subId}">${esc(LABELS[sub] || 'Anime')}</span>
          <i data-lucide="chevron-down"></i>
        </button>
        <div class="c-menu scrollable">
          ${Object.entries(LABELS).map(([k, v]) => `
            <div class="c-opt ${k === sub ? 'active' : ''}" data-val="${k}" onclick="pickTrackSub('${subId}', '${unitId}', '${k}', '${v}')">${v}</div>
          `).join('')}
        </div>
      </div>

      <div class="c-select" data-cselect="${stId}">
        <input type="hidden" class="t-status" value="${esc(status)}">
        <button type="button" class="c-trigger" onclick="toggleCSelect('${stId}')">
          <span id="label-${stId}">${esc(STATUS_LABELS[status] || 'In Progress')}</span>
          <i data-lucide="chevron-down"></i>
        </button>
        <div class="c-menu">
          ${Object.entries(STATUS_LABELS).map(([k, v]) => `
            <div class="c-opt ${k === status ? 'active' : ''}" data-val="${k}" onclick="pickCSelect('${stId}', '${k}', null, '${v}')">${v}</div>
          `).join('')}
        </div>
      </div>
    </div>

    <div class="track-row-2 ${isFirst ? 'no-del' : ''}">
      <div class="ratio-box">
        <input type="number" class="t-prog" min="0" value="${Number(t.progress) || 0}" placeholder="0">
        <span style="color:var(--muted);">/</span>
        <input type="number" class="t-total" min="0" value="${Number(t.total_units) || 0}" placeholder="0">
      </div>

      <div class="c-select" data-cselect="${unitId}">
        <input type="hidden" class="t-unit" value="${esc(unit)}">
        <button type="button" class="c-trigger" onclick="toggleCSelect('${unitId}')">
          <span id="label-${unitId}">${esc(unit)}</span>
          <i data-lucide="chevron-down"></i>
        </button>
        <div class="c-menu scrollable">
          ${UNIT_OPTIONS.map(u => `
            <div class="c-opt ${u === unit ? 'active' : ''}" data-val="${u}" onclick="pickCSelect('${unitId}', '${u}', null, '${u}')">${u}</div>
          `).join('')}
        </div>
      </div>

      ${isFirst ? '' : `
        <button type="button" class="btn-del-track" onclick="this.closest('.track-card').remove()" title="Remove category">
          <i data-lucide="trash-2"></i>
        </button>
      `}
    </div>
  `;
  document.getElementById('tracks-container').appendChild(card);
  refreshIcons();
};

window.pickTrackSub = function (subId, unitId, subVal, subLabel) {
  pickCSelect(subId, subVal, null, subLabel);
  const defaultUnit = DEFAULT_UNITS[subVal] || 'Episode';
  pickCSelect(unitId, defaultUnit, null, defaultUnit);
};

window.openModal = function () {
  if (!isAdmin) return showToast('Admin access required', 'lock');
  document.getElementById('entry-form').reset();
  document.getElementById('edit-id').value = '';
  document.getElementById('f-cover').value = '';
  syncPreviewElement('f-cover-preview', '');
  document.getElementById('modal-title').textContent = 'Add Entry';
  document.getElementById('entry-context-wrap').style.display = 'none';
  document.getElementById('entry-context-menu').classList.remove('open');
  document.getElementById('api-results').style.display = 'none';

  const box = document.getElementById('tracks-container');
  box.innerHTML = '';
  const defaultCat = document.getElementById('cat-filter').value !== 'all' ? document.getElementById('cat-filter').value : 'anime';
  addTrackRow({ subtype: defaultCat, status: 'ongoing', progress: 0, total_units: 0 }, true);

  document.getElementById('entry-modal').classList.add('active');
  syncScrollLock();
  refreshIcons();
};

window.openEdit = function (id) {
  if (!isAdmin) return showToast('Admin access required', 'lock');
  const item = items.find(x => String(x.id) === String(id));
  if (!item) return;

  document.getElementById('edit-id').value = item.id;
  document.getElementById('modal-title').textContent = 'Edit Entry';
  document.getElementById('entry-context-wrap').style.display = 'block';
  document.getElementById('entry-context-menu').classList.remove('open');
  document.getElementById('api-results').style.display = 'none';

  document.getElementById('f-title').value = item.title || '';
  document.getElementById('f-rating').value = item.rating ?? '';
  document.getElementById('f-cover').value = item.cover_url || '';
  syncPreviewElement('f-cover-preview', item.cover_url || '');

  const box = document.getElementById('tracks-container');
  box.innerHTML = '';
  getTracks(item).forEach((t, idx) => addTrackRow(t, idx === 0));

  document.getElementById('entry-modal').classList.add('active');
  syncScrollLock();
  refreshIcons();
};

window.closeModal = function () {
  document.getElementById('entry-modal').classList.remove('active');
  document.getElementById('entry-context-menu')?.classList.remove('open');
  syncScrollLock();
};

window.handleSave = async function (e) {
  e.preventDefault();
  if (!isAdmin) return showToast('Admin access required', 'lock');

  const id = document.getElementById('edit-id').value;
  const existing = id ? items.find(x => String(x.id) === String(id)) : null;
  const oldCover = existing?.cover_url || '';

  const tracks = [];
  document.querySelectorAll('#tracks-container .track-card').forEach(card => {
    tracks.push({
      subtype: card.querySelector('.t-sub').value,
      status: card.querySelector('.t-status').value,
      progress: Number(card.querySelector('.t-prog').value) || 0,
      total_units: Number(card.querySelector('.t-total').value) || 0,
      unit_label: card.querySelector('.t-unit').value
    });
  });

  const primary = tracks[0] || { subtype: 'anime', status: 'ongoing', progress: 0, total_units: 0, unit_label: 'Episode' };
  const ratingRaw = document.getElementById('f-rating').value;
  const newCover = document.getElementById('f-cover').value.trim() || null;

  const payload = {
    title: document.getElementById('f-title').value.trim(),
    category: BASE_CAT_MAP[primary.subtype] || 'anime',
    media_subtype: primary.subtype,
    status: syncMainStatus(tracks),
    progress: primary.progress,
    total_units: primary.total_units,
    unit_label: primary.unit_label,
    rating: ratingRaw !== '' ? Number(ratingRaw) : null,
    cover_url: newCover,
    metadata_json: {
      ...(existing?.metadata_json || {}),
      tracks
    },
    updated_at: new Date().toISOString()
  };

  const btn = document.getElementById('btn-save');
  btn.disabled = true;

  const { error } = id
    ? await db.from('media_logs').update(payload).eq('id', id)
    : await db.from('media_logs').insert([payload]);

  btn.disabled = false;
  if (error) return showToast('Save failed: ' + error.message, 'alert-circle');

  if (oldCover && oldCover !== newCover) {
    await deleteStorageFilesByUrls([oldCover]);
  }

  closeModal();
  await loadItems(true);
  showToast(id ? 'Changes saved' : 'Entry added');
};

window.handleDelete = async function () {
  document.getElementById('entry-context-menu')?.classList.remove('open');
  if (!isAdmin) return showToast('Admin access required', 'lock');

  const id = document.getElementById('edit-id').value;
  if (!id || !confirm('Delete this entry permanently?')) return;

  const existing = items.find(x => String(x.id) === String(id));
  const { error } = await db.from('media_logs').delete().eq('id', id);
  if (error) return showToast(error.message, 'alert-circle');

  if (existing?.cover_url) {
    await deleteStorageFilesByUrls([existing.cover_url]);
  }

  closeModal();
  await loadItems(true);
  showToast('Entry deleted', 'trash-2');
};

// ==============================================================================
// 15. AUTO-SEARCH ENGINE (ADMIN-PROTECTED)
// ==============================================================================
window.quickSearch = async function () {
  if (!isAdmin) return;
  const q = document.getElementById('api-query').value.trim();
  const source = document.getElementById('api-source').value;
  const box = document.getElementById('api-results');
  const btn = document.getElementById('btn-api-search');
  if (!q) return;

  btn.disabled = true;
  box.style.display = 'block';
  box.innerHTML = `<div style="padding:10px; color:var(--muted); font-size:12px;">Searching...</div>`;

  try {
    quickResults = [];

    if (source === 'anilist_anime' || source === 'anilist_manga') {
      const type = source === 'anilist_manga' ? 'MANGA' : 'ANIME';
      const gql = `query($s:String,$t:MediaType){Page(perPage:6){media(search:$s,type:$t){title{romaji english} format countryOfOrigin episodes chapters coverImage{large}}}}`;
      const res = await fetch('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ query: gql, variables: { s: q, t: type } })
      });
      const json = await res.json();
      quickResults = (json?.data?.Page?.media || []).map(m => {
        let sub = type === 'MANGA' ? 'manga' : 'anime';
        if (m.format === 'NOVEL') sub = 'light_novel';
        else if (m.format === 'OVA' || m.format === 'SPECIAL') sub = 'ova';
        else if (type === 'ANIME' && m.countryOfOrigin === 'CN') sub = 'donghua';
        else if (type === 'MANGA' && m.countryOfOrigin === 'KR') sub = 'manhwa';
        else if (type === 'MANGA' && m.countryOfOrigin === 'CN') sub = 'manhua';
        return {
          title: m.title?.english || m.title?.romaji || 'Untitled',
          subtype: sub,
          cover: m.coverImage?.large || '',
          total: type === 'MANGA' ? (m.chapters || 0) : (m.episodes || 0)
        };
      });
    } else if (source === 'tvmaze') {
      const res = await fetch(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(q)}`);
      const list = await res.json();
      quickResults = (list || []).slice(0, 6).map(({ show }) => ({
        title: show.name || 'Untitled',
        subtype: 'tv',
        cover: show.image?.medium || '',
        total: 0
      }));
    } else if (source === 'openlibrary') {
      const res = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=6`);
      const json = await res.json();
      quickResults = (json?.docs || []).map(b => ({
        title: b.title || 'Untitled',
        subtype: 'book',
        cover: b.cover_i ? `https://covers.openlibrary.org/b/id/${b.cover_i}-M.jpg` : '',
        total: b.number_of_pages_median || 0
      }));
    } else if (source === 'vndb') {
      const res = await fetch('https://api.vndb.org/kana/vn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filters: ['search', '=', q], fields: 'title,image.url', results: 6 })
      });
      const json = await res.json();
      quickResults = (json?.results || []).map(v => ({
        title: v.title || 'Untitled',
        subtype: 'vn',
        cover: v.image?.url || '',
        total: 0
      }));
    }

    if (!quickResults.length) {
      box.innerHTML = `<div style="padding:10px; color:var(--muted); font-size:12px;">No results found.</div>`;
      return;
    }

    box.innerHTML = quickResults.map((r, i) => `
      <div class="search-item">
        <div class="search-item-left">
          <img src="${esc(r.cover || 'https://placehold.co/40x60/121215/52525b?text=+')}" alt="">
          <div style="min-width:0;">
            <div style="font-weight:600; font-size:12.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(r.title)}</div>
            <div style="font-size:11px; color:var(--muted);">${esc(LABELS[r.subtype] || r.subtype)}${r.total ? ` · ${r.total} units` : ''}</div>
          </div>
        </div>
        <div class="search-item-actions">
          <button type="button" class="btn btn-primary btn-xs" onclick="applySearchResult(${i}, 'replace')">Use</button>
          <button type="button" class="btn btn-ghost btn-xs" onclick="applySearchResult(${i}, 'merge')">+ Category</button>
        </div>
      </div>
    `).join('');
  } catch (err) {
    box.innerHTML = `<div style="padding:10px; color:var(--muted); font-size:12px;">Search failed (${esc(err.message)}).</div>`;
  } finally {
    btn.disabled = false;
  }
};

window.applySearchResult = function (idx, mode) {
  if (!isAdmin) return;
  const r = quickResults[idx];
  if (!r) return;

  if (mode === 'merge') {
    addTrackRow({
      subtype: r.subtype,
      status: 'planned',
      progress: 0,
      total_units: r.total || 0,
      unit_label: DEFAULT_UNITS[r.subtype] || 'Episode'
    }, false);
    showToast(`Added ${LABELS[r.subtype] || r.subtype} category`, 'plus-circle');
  } else {
    document.getElementById('f-title').value = r.title;
    document.getElementById('f-cover').value = r.cover;
    syncPreviewElement('f-cover-preview', r.cover);

    const firstCard = document.querySelector('#tracks-container .track-card');
    if (firstCard) {
      const subWrap = firstCard.querySelector('.track-row-1 .c-select');
      const unitWrap = firstCard.querySelector('.track-row-2 .c-select');
      if (subWrap && unitWrap) {
        pickTrackSub(subWrap.dataset.cselect, unitWrap.dataset.cselect, r.subtype, LABELS[r.subtype] || 'Anime');
      }
      firstCard.querySelector('.t-total').value = r.total || 0;
    }
    showToast('Metadata applied', 'sparkles');
  }
  document.getElementById('api-results').style.display = 'none';
};

// ==============================================================================
// 16. NOTES TAB (TEXT-ONLY POSTS, PRESERVES SCROLL ON UPDATE)
// ==============================================================================
async function loadNotes(preserveScroll = true) {
  const savedScrollY = preserveScroll ? (window.scrollY || document.documentElement.scrollTop || 0) : 0;
  try {
    const { data, error } = await db
      .from('workspace_items')
      .select('id, kind, content, created_at, updated_at')
      .eq('kind', 'note')
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      notes = data;
      if (isAdmin) safeJsonSet('ml_notes', notes);
    } else {
      notes = isAdmin ? safeJsonGet('ml_notes', []) : [];
    }
  } catch {
    notes = isAdmin ? safeJsonGet('ml_notes', []) : [];
  }
  renderNotes();
  renderHome();
  renderStats();

  if (preserveScroll && savedScrollY > 0) {
    requestAnimationFrame(() => {
      window.scrollTo({ top: savedScrollY, behavior: 'instant' });
    });
  }
}

window.renderNotes = function () {
  const container = document.getElementById('notes-container');
  const q = (document.getElementById('note-search')?.value || '').toLowerCase().trim();
  const filtered = q
    ? notes.filter(n => (n.content || '').toLowerCase().includes(q))
    : notes;

  if (!filtered.length) {
    container.innerHTML = `<div class="empty-state">No notes yet.</div>`;
    return;
  }

  const avatar = esc(profile.avatar || 'https://placehold.co/120x120/121215/52525b?text=+');
  const authorName = esc(profile.name || 'Archive');

  container.innerHTML = filtered.map(n => {
    const dateStr = formatPostDate(n.created_at || n.updated_at);
    return `
      <article class="post-card">
        <div class="post-header">
          <div class="post-author">
            <img class="post-avatar" src="${avatar}" alt="">
            <div>
              <div class="post-author-name">${authorName}</div>
              <div class="post-date">${esc(dateStr)}</div>
            </div>
          </div>
          ${isAdmin ? `<button type="button" class="btn btn-ghost btn-xs" onclick="openNoteModal('${esc(n.id)}')">Edit</button>` : ''}
        </div>
        <div class="post-content">${esc(n.content)}</div>
      </article>
    `;
  }).join('');
};

window.openNoteModal = function (id = null) {
  if (!isAdmin) return showToast('Admin access required', 'lock');
  const n = id ? notes.find(x => String(x.id) === String(id)) : null;

  document.getElementById('note-id').value = n ? n.id : '';
  document.getElementById('note-modal-title').textContent = n ? 'Edit Note' : 'New Note';
  document.getElementById('note-content').value = n ? (n.content || '') : '';

  document.getElementById('btn-delete-note').style.display = n ? 'inline-flex' : 'none';
  document.getElementById('note-modal').classList.add('active');
  syncScrollLock();
  refreshIcons();
  setTimeout(() => document.getElementById('note-content').focus(), 40);
};

window.closeNoteModal = function () {
  document.getElementById('note-modal').classList.remove('active');
  syncScrollLock();
};

window.saveNote = async function (e) {
  e.preventDefault();
  if (!isAdmin) return showToast('Admin access required', 'lock');

  const savedScrollY = window.scrollY || document.documentElement.scrollTop || 0;
  const id = document.getElementById('note-id').value;
  const content = document.getElementById('note-content').value.trim();
  if (!content) return;

  const now = new Date().toISOString();
  const rec = {
    id: id || crypto.randomUUID(),
    kind: 'note',
    title: '',
    tag: '',
    content,
    photos: [],
    updated_at: now
  };

  if (id) notes = notes.map(x => String(x.id) === String(id) ? { ...x, ...rec } : x);
  else notes.unshift({ ...rec, created_at: now });

  safeJsonSet('ml_notes', notes);

  const btn = document.getElementById('btn-publish-note');
  if (btn) btn.disabled = true;

  try {
    const { error } = id
      ? await db.from('workspace_items').update({ content, updated_at: now }).eq('id', id)
      : await db.from('workspace_items').insert([{ ...rec, created_at: now }]);
    if (error) {
      showToast('DB Error: ' + error.message, 'alert-circle');
    } else {
      showToast(id ? 'Note updated' : 'Note published');
    }
  } finally {
    if (btn) btn.disabled = false;
  }

  closeNoteModal();
  renderNotes();
  renderHome();
  renderStats();

  if (savedScrollY > 0) {
    requestAnimationFrame(() => {
      window.scrollTo({ top: savedScrollY, behavior: 'instant' });
    });
  }
};

window.deleteNote = async function () {
  if (!isAdmin) return showToast('Admin access required', 'lock');
  const id = document.getElementById('note-id').value;
  if (!id || !confirm('Delete this note?')) return;

  const savedScrollY = window.scrollY || document.documentElement.scrollTop || 0;
  notes = notes.filter(x => String(x.id) !== String(id));
  safeJsonSet('ml_notes', notes);

  await db.from('workspace_items').delete().eq('id', id);

  closeNoteModal();
  renderNotes();
  renderHome();
  renderStats();

  if (savedScrollY > 0) {
    requestAnimationFrame(() => {
      window.scrollTo({ top: savedScrollY, behavior: 'instant' });
    });
  }
  showToast('Note deleted', 'trash-2');
};

// ==============================================================================
// 17. DATA MANAGEMENT (ADMIN-ONLY EXPORT & IMPORT JSON)
// ==============================================================================
window.exportBackup = function () {
  if (!isAdmin) return showToast('Admin access required', 'lock');
  const blob = new Blob([JSON.stringify({ profile, items, notes }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `medialist-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  showToast('Backup exported', 'download');
};

window.importBackup = async function (inputEl) {
  if (!isAdmin) {
    inputEl.value = '';
    return showToast('Admin access required', 'lock');
  }
  const file = inputEl.files?.[0];
  if (!file) return;

  try {
    const text = await file.text();
    const parsed = JSON.parse(text);

    if (parsed.profile && typeof parsed.profile === 'object') {
      profile = { ...profile, ...parsed.profile };
      safeJsonSet('ml_profile', profile);
      renderProfile();
      await db.from('site_profile').upsert({
        id: 'main',
        ...profile,
        updated_at: new Date().toISOString()
      });
    }

    if (Array.isArray(parsed.notes)) {
      notes = parsed.notes.map(n => ({
        id: n.id || crypto.randomUUID(),
        kind: 'note',
        content: n.content || '',
        created_at: n.created_at || new Date().toISOString(),
        updated_at: n.updated_at || new Date().toISOString()
      }));
      safeJsonSet('ml_notes', notes);
      renderNotes();
      if (notes.length) {
        const noteRows = notes.map(n => ({
          id: n.id,
          kind: 'note',
          title: '',
          tag: '',
          content: n.content,
          photos: [],
          created_at: n.created_at,
          updated_at: new Date().toISOString()
        }));
        await db.from('workspace_items').upsert(noteRows);
      }
    }

    if (Array.isArray(parsed.items) && parsed.items.length) {
      const cleanRows = parsed.items.map(it => ({
        id: it.id,
        title: it.title,
        category: it.category || 'anime',
        media_subtype: it.media_subtype || it.category || 'anime',
        status: it.status || 'ongoing',
        progress: Number(it.progress) || 0,
        total_units: Number(it.total_units) || 0,
        unit_label: it.unit_label || 'Episode',
        rating: it.rating ?? null,
        cover_url: it.cover_url || null,
        metadata_json: it.metadata_json || {},
        updated_at: it.updated_at || new Date().toISOString()
      }));
      const { error } = await db.from('media_logs').upsert(cleanRows);
      if (error) throw error;
      await loadItems(true);
    }

    renderHome();
    renderStats();
    showToast('Backup imported successfully', 'upload');
  } catch (err) {
    showToast('Import failed: ' + err.message, 'alert-circle');
  } finally {
    inputEl.value = '';
  }
};
