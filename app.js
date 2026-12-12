(() => {
  'use strict';

  /* ==================== 1. CONFIG & SUPABASE ==================== */
  const APP_CONFIG = {
    SUPABASE_URL: 'https://uendrdxiixmikkeanlod.supabase.co',
    SUPABASE_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVlbmRyZHhpaXhtaWtrZWFubG9kIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ5NDY2MDQsImV4cCI6MjExMDUyMjYwNH0.RDOdaZ9qtcF9oFyvLqQLAHPYQUJLsBfFmGVQa0BLAnI'
  };
  const sb = window.supabase.createClient(APP_CONFIG.SUPABASE_URL, APP_CONFIG.SUPABASE_KEY);
  const $ = id => document.getElementById(id);

  /* ==================== 2. THEME MANAGER ==================== */
  const THEMES = {
    system:   { name: 'System' },
    graphite: { name: 'Graphite', scheme: 'dark',  bg: '#0e0e10', surface: '#151517', s2: '#1c1c1f', line: '#27272b', hi: '#3a3a40', text: '#ededee', muted: '#8e8e96', accent: '#ededee', ahi: '#ffffff', on: '#0e0e10' },
    midnight: { name: 'Midnight', scheme: 'dark',  bg: '#000000', surface: '#0a0a0a', s2: '#121212', line: '#1f1f1f', hi: '#333333', text: '#f2f2f2', muted: '#8a8a8a', accent: '#f2f2f2', ahi: '#ffffff', on: '#000000' },
    ash:      { name: 'Ash',      scheme: 'dark',  bg: '#1f1f21', surface: '#272729', s2: '#303033', line: '#3a3a3d', hi: '#505054', text: '#f0f0f1', muted: '#a0a0a6', accent: '#f0f0f1', ahi: '#ffffff', on: '#1f1f21' },
    paper:    { name: 'Paper',    scheme: 'light', bg: '#f4f4f2', surface: '#ffffff', s2: '#eeeeeb', line: '#e0e0dc', hi: '#c9c9c4', text: '#161616', muted: '#6a6a66', accent: '#161616', ahi: '#000000', on: '#f4f4f2' },
    snow:     { name: 'Snow',     scheme: 'light', bg: '#ffffff', surface: '#fafafa', s2: '#f1f1f1', line: '#e4e4e4', hi: '#cfcfcf', text: '#000000', muted: '#666666', accent: '#000000', ahi: '#222222', on: '#ffffff' }
  };
  const resolveTheme = n => n === 'system'
    ? (matchMedia('(prefers-color-scheme: light)').matches ? 'paper' : 'graphite')
    : (THEMES[n] ? n : 'graphite');

  function applyTheme(name) {
    const t = THEMES[resolveTheme(name)], r = document.documentElement.style;
    const map = { '--bg': t.bg, '--surface': t.surface, '--surface-2': t.s2, '--line': t.line, '--line-hi': t.hi, '--text': t.text, '--muted': t.muted, '--accent': t.accent, '--accent-hi': t.ahi, '--on-accent': t.on };
    for (const k in map) r.setProperty(k, map[k]);
    r.colorScheme = t.scheme;
    let m = document.querySelector('meta[name="theme-color"]');
    if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.append(m); }
    m.content = t.bg;
  }

  const DEFAULT_FAVICON = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#151517"/><path d="M7 7h4v18H7zm6 0h4v18h-4zm8 1 4 1-4.5 17-4-1z" fill="#ededee"/></svg>');
  function applyBranding(c = {}) {
    const baseName = c.site_name || 'MediaList';
    document.title = baseName;
    const iconHref = c.icon_url || DEFAULT_FAVICON;
    let ico = document.querySelector('link[rel="icon"]');
    if (!ico) { ico = document.createElement('link'); ico.rel = 'icon'; document.head.append(ico); }
    ico.href = iconHref;
    let apple = document.querySelector('link[rel="apple-touch-icon"]');
    if (!apple) { apple = document.createElement('link'); apple.rel = 'apple-touch-icon'; document.head.append(apple); }
    apple.href = iconHref;
  }

  (() => {
    let c = {};
    try { c = JSON.parse(localStorage.getItem('ml_theme')) || {}; } catch {}
    applyTheme(c.theme || 'graphite');
    applyBranding(c);
    matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', () => {
      let x = {};
      try { x = JSON.parse(localStorage.getItem('ml_theme')) || {}; } catch {}
      if (x.theme === 'system') applyTheme('system');
    });
  })();

  /* ==================== 3. UI PRIMITIVES ==================== */
  function setVH() {
    const h = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    document.documentElement.style.setProperty('--mlvh', h + 'px');
  }
  setVH();
  addEventListener('resize', setVH);
  window.visualViewport?.addEventListener('resize', setVH);
  window.visualViewport?.addEventListener('scroll', setVH);

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ICON_PATHS = {
    plus: 'M12 5v14M5 12h14',
    search: 'M21 21l-4.3-4.3M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z',
    grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
    x: 'M18 6L6 18M6 6l12 12',
    image: 'M4 5h16v14H4zM8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM20 16l-5-5-9 8',
    trash: 'M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14',
    more: 'M5 12h.01M12 12h.01M19 12h.01',
    lib: 'M4 4h4v16H4zM10 4h4v16h-4zM17 5l3.5 1-4 14-3.5-1z',
    apps: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z',
    out: 'M9 21H5V3h4M16 17l5-5-5-5M21 12H9',
    chev: 'M6 9l6 6 6-6',
    check: 'M5 12l5 5L20 7',
    spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
    cog: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',
    edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
    note: 'M6 3h9l5 5v13H6zM14 3v6h6M9 13h8M9 17h6',
    link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
    chart: 'M4 20V11M10 20V4M16 20v-6M22 20H2',
    broom: 'M19 3l-7 7M9 11l4 4M4 20c3 0 6-1 8-5l-4-4c-4 2-5 5-5 9z',
    filter: 'M4 5h16l-6 8v6l-4-2v-4z',
    sort: 'M7 4v16M7 4l-3 3M7 4l3 3M17 20V4M17 20l-3-3M17 20l3-3',
    home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
    rows: 'M4 6h16M4 12h16M4 18h16',
    close: 'M18 6L6 18M6 6l12 12'
  };
  const icon = (n, s = 18) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON_PATHS[n]}"/></svg>`;

  function toast(msg, kind = '') {
    const t = document.createElement('div');
    t.className = 'toast ' + kind;
    t.textContent = msg;
    $('toasts').append(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 260); }, kind === 'error' ? 5000 : 2800);
  }

  function closeMenu() {
    document.getElementById('menu')?.remove();
    document.removeEventListener('pointerdown', menuAway, true);
  }
  function menuAway(e) { if (!e.target.closest('#menu')) closeMenu(); }

  function openMenu(anchor, items, current, onPick) {
    closeMenu();
    const m = document.createElement('div');
    m.id = 'menu';
    m.className = 'menu';
    m.setAttribute('role', 'listbox');
    m.innerHTML = items.map(i => `<button type="button" role="option" class="opt${i.v === current ? ' on' : ''}" data-v="${esc(i.v)}"><span>${esc(i.l)}</span>${i.v === current ? icon('check', 15) : ''}</button>`).join('');
    document.body.append(m);
    const r = anchor.getBoundingClientRect(), w = Math.max(r.width, 190);
    m.style.minWidth = w + 'px';
    m.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
    const h = m.offsetHeight;
    m.style.top = (innerHeight - r.bottom > h + 12 ? r.bottom + 6 : Math.max(8, r.top - h - 6)) + 'px';
    m.addEventListener('click', e => {
      const b = e.target.closest('.opt');
      if (b) { closeMenu(); anchor.focus?.(); onPick(b.dataset.v); }
    });
    m.addEventListener('keydown', e => {
      const o = [...m.querySelectorAll('.opt')], i = o.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); o[(i + 1) % o.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); o[(i - 1 + o.length) % o.length].focus(); }
      else if (e.key === 'Escape') { e.stopPropagation(); closeMenu(); anchor.focus?.(); }
    });
    setTimeout(() => document.addEventListener('pointerdown', menuAway, true));
    (m.querySelector('.on') || m.querySelector('.opt'))?.focus();
  }

  function openModal(html, { onClose, size = '' } = {}) {
    const o = document.createElement('div');
    o.className = 'overlay';
    o.innerHTML = `<div class="modal ${size}" role="dialog" aria-modal="true">${html}</div>`;
    const prev = document.activeElement;
    document.body.append(o);
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => o.classList.add('in'));
    const close = () => {
      o.classList.remove('in');
      setTimeout(() => {
        o.remove();
        if (!document.querySelector('.overlay')) document.body.style.overflow = '';
        prev?.focus?.();
        onClose?.();
      }, 180);
    };
    o.addEventListener('pointerdown', e => { if (e.target === o) close(); });
    o.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    o.querySelectorAll('[data-x]').forEach(b => b.addEventListener('click', close));
    const coarse = matchMedia('(pointer: coarse)').matches;
    const target = o.querySelector('[autofocus]') || (coarse ? null : o.querySelector('input,button'));
    if (target && !(coarse && /INPUT|TEXTAREA/.test(target.tagName))) target.focus();
    else { o.querySelector('.modal').setAttribute('tabindex', '-1'); o.querySelector('.modal').focus(); }
    return { el: o.firstElementChild, close };
  }

  /* ==================== 4. DATABASE & STATE LAYER ==================== */
  const state = { entries: [] };
  const STATUS = { ongoing: 'In Progress', completed: 'Completed', planned: 'Planned', on_hold: 'On Hold', dropped: 'Dropped' };
  const CATEGORIES = ['Anime', 'Manga', 'Manhwa', 'Manhua', 'Novel', 'Light Novel', 'Web Novel', 'Movie', 'TV Show', 'Visual Novel'];
  const RATE_LABEL = ['Slop', 'Horrible', 'Very bad', 'Bad', 'Average', 'Fine', 'Good', 'Great', 'Phenomenal', 'Masterpiece'];
  const unitLabel = c => c === 'Movie' ? 'Movie' : ['Manga', 'Manhwa', 'Manhua', 'Novel', 'Light Novel', 'Web Novel'].includes(c) ? 'Chapter' : c === 'Visual Novel' ? 'Route' : 'Episode';
  const total = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.round(n) : null; };
  const rate = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.min(10, Math.max(1, Math.round(n * 10) / 10)) : null; };
  const list = v => Array.isArray(v) ? v.map(String).filter(Boolean) : typeof v === 'string' ? v.split(',').map(s => s.trim()).filter(Boolean) : [];
  const primary = (tracks, fallback) => {
    if (!tracks.length) return fallback || 'planned';
    if (tracks.every(t => t.status === 'completed')) return 'completed';
    const s = new Set(tracks.map(t => t.status));
    for (const k of ['ongoing', 'on_hold', 'planned', 'dropped']) if (s.has(k)) return k;
    return tracks[0]?.status || fallback || 'planned';
  };
  const sumUnits = tracks => { const vals = tracks.map(t => total(t.total_units)).filter(v => v != null); return vals.length ? vals.reduce((a, b) => a + b, 0) : null; };
  const joinCats = tracks => [...new Set(tracks.map(t => t.category).filter(Boolean))];
  const uid = () => 'grp_' + Math.random().toString(36).slice(2, 9);

  function normEntry(row) {
    let meta = row.metadata_json;
    if (typeof meta === 'string') { try { meta = JSON.parse(meta); } catch { meta = {}; } }
    meta = meta && typeof meta === 'object' ? meta : {};
    const tracks = Array.isArray(meta.tracks) && meta.tracks.length ? meta.tracks
      : [{ category: row.category || 'Anime', status: row.status || 'ongoing', progress: Number(row.progress) || 0, total_units: total(row.total_units), unit_label: row.unit_label || unitLabel(row.category), start_date: '', finish_date: '' }];
    const categories = joinCats(tracks);
    return {
      ...row, meta, tracks, rating: rate(row.rating), status: primary(tracks, row.status),
      progress: tracks.reduce((s, t) => s + (Number(t.progress) || 0), 0), total: sumUnits(tracks),
      categories, category: categories.join(', ') || row.category, unit: tracks.length > 1 ? 'unit' : (tracks[0].unit_label || unitLabel(row.category)),
      genres: list(meta.genres), tags: list(meta.tags), alt: list(meta.alt_titles),
      rewatch: Math.max(0, parseInt(meta.rewatch ?? 0, 10) || 0), review: typeof meta.review === 'string' ? meta.review : ''
    };
  }

  const blankPart = (category = 'Anime') => ({ name: '', category, status: 'planned', progress: 0, total_units: null, unit_label: unitLabel(category), start_date: '', finish_date: '' });

  function fromEntry(ex) {
    return {
      title: ex.title, rating: ex.rating, cover: ex.cover_url, rewatch: ex.rewatch, genres: [...ex.genres], review: ex.review,
      parts: ex.tracks.map(t => ({
        name: t.name || '', category: t.category || ex.category, status: t.status || 'planned', progress: Number(t.progress) || 0,
        total_units: total(t.total_units), unit_label: t.unit_label || unitLabel(t.category || ex.category), start_date: t.start_date || '', finish_date: t.finish_date || ''
      })),
      groups: (ex.meta.rating_groups || []).map(g => {
        const units = (g.units || []).filter(u => Number(u.score) > 0);
        return {
          id: g.id || uid(), name: g.name || 'Season 1', unit_type: g.unit_type || 'Episode',
          total: Math.max(1, parseInt(g.total_units, 10) || 0, ...units.map(u => Number(u.num) || 0)),
          scores: Object.fromEntries(units.map(u => [u.num, String(u.score)]))
        };
      })
    };
  }

  function buildRow(f, ex) {
    const parts = (f.parts.length ? f.parts : [blankPart()]).map(p => ({ ...p, name: (p.name || '').trim(), progress: Math.max(0, parseInt(p.progress, 10) || 0), total_units: total(p.total_units) }));
    const groups = f.groups.map(g => {
      const n = Math.max(1, Math.min(2000, g.total)), units = [];
      for (let i = 1; i <= n; i++) {
        const v = parseFloat(String(g.scores[i] ?? '').replace(',', '.'));
        if (v > 0 && v <= 10) units.push({ num: i, score: Number(v.toFixed(1)) });
      }
      return { id: g.id, name: (g.name || '').trim() || 'Season 1', unit_type: g.unit_type || 'Episode', total_units: n, units };
    });
    const meta = { ...(ex?.meta || {}), tracks: parts, rating_groups: groups, rewatch: f.rewatch, genres: f.genres, review: f.review };
    if (f.alt?.length) meta.alt_titles = [...new Set([...(ex?.alt || []), ...f.alt])];
    return {
      title: f.title, category: joinCats(parts).join(', ') || parts[0].category, status: primary(parts), progress: parts.reduce((s, p) => s + p.progress, 0),
      total_units: sumUnits(parts), unit_label: parts.length > 1 ? 'unit' : parts[0].unit_label, rating: rate(f.rating), cover_url: f.cover, metadata_json: meta, updated_at: new Date().toISOString()
    };
  }

  async function loadAll() {
    let all = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb.from('media_logs').select('id,title,category,status,progress,total_units,unit_label,rating,cover_url,metadata_json,updated_at').order('updated_at', { ascending: false }).range(from, from + 999);
      if (error) throw error;
      all = all.concat(data);
      if (data.length < 1000) break;
    }
    return (state.entries = all.map(normEntry));
  }

  async function saveEntry(f, ex) {
    const row = buildRow(f, ex);
    const q = ex ? sb.from('media_logs').update(row).eq('id', ex.id) : sb.from('media_logs').insert([row]);
    const { data, error } = await q.select().single();
    if (error) throw error;
    const n = normEntry(data), i = state.entries.findIndex(e => e.id === n.id);
    if (i >= 0) state.entries[i] = n; else state.entries.unshift(n);
    return n;
  }

  async function deleteRow(id) { await deleteMany(new Set([id])); }

  async function deleteMany(ids) {
    const { error } = await sb.from('media_logs').delete().in('id', [...ids]);
    if (error) throw error;
    const gone = state.entries.filter(e => ids.has(e.id));
    state.entries = state.entries.filter(e => !ids.has(e.id));
    return gone;
  }

  async function patchMany(ids, fn) {
    const items = state.entries.filter(e => ids.has(e.id));
    for (let i = 0; i < items.length; i += 6) {
      await Promise.all(items.slice(i, i + 6).map(e => { const f = fromEntry(e); fn(f); return saveEntry(f, e); }));
    }
  }

  const DEFAULTS = {
    site_name: 'MediaList', icon_url: null, theme: 'graphite', groq_key: '', model_fast: 'llama-3.1-8b-instant', model_deep: 'llama-3.3-70b-versatile',
    default_view: 'grid', default_sort: 'updated', confirm_delete: true, home_widgets: { profile: true, stats: true, continue: true, shortcuts: true }
  };
  const cacheTheme = s => {
    localStorage.setItem('ml_theme', JSON.stringify({ site_name: s.site_name, icon_url: s.icon_url, theme: s.theme, default_view: s.default_view, default_sort: s.default_sort, confirm_delete: s.confirm_delete, home_widgets: s.home_widgets }));
    applyBranding(s);
  };
  const getCached = () => { try { return JSON.parse(localStorage.getItem('ml_theme')) || {}; } catch { return {}; } };
  async function loadSettings() {
    const { data, error } = await sb.from('app_settings').select('data').eq('id', 'main').maybeSingle();
    const s = { ...DEFAULTS, ...(error ? {} : data?.data || {}) };
    if (!error) cacheTheme(s);
    return s;
  }
  async function saveSettings(patch) {
    const next = { ...(await loadSettings()), ...patch };
    const { error } = await sb.from('app_settings').upsert({ id: 'main', data: next, updated_at: new Date().toISOString() });
    if (error) throw error;
    cacheTheme(next);
    return next;
  }

  const DEFAULT_GRAPH_COLORS = [
    { key: 't95', min: 9.5, label: '9.5 – 10.0', bg: '#00b7ff', text: '#ffffff' },
    { key: 't90', min: 9, label: '9.0 – 9.4', bg: '#1c5918', text: '#ffffff' },
    { key: 't80', min: 8, label: '8.0 – 8.9', bg: '#178c11', text: '#000000' },
    { key: 't70', min: 7, label: '7.0 – 7.9', bg: '#cccc41', text: '#000000' },
    { key: 't55', min: 5.5, label: '5.5 – 6.9', bg: '#ea580c', text: '#000000' },
    { key: 't00', min: 0.01, label: '0.1 – 5.4', bg: '#b91c1c', text: '#000000' }
  ];
  const MONO_GRAPH_COLORS = DEFAULT_GRAPH_COLORS.map((b, i) => ({ ...b, bg: `var(--c${i + 1})`, text: 'var(--on-accent)' }));
  const DEFAULT_DURATIONS = { Anime: 24, Manga: 10, Manhwa: 10, Manhua: 10, Novel: 35, 'Light Novel': 35, 'Web Novel': 25, Movie: 120, 'TV Show': 45, 'Visual Novel': 60 };

  const profileCache = p => localStorage.setItem('ml_profile', JSON.stringify({ name: p.name, bio: p.bio, avatar: p.avatar, banner: p.banner, handle: p.handle, graphColors: p.graphColors }));
  const getCachedProfile = () => { try { return JSON.parse(localStorage.getItem('ml_profile')) || {}; } catch { return {}; } };

  async function loadProfile() {
    const { data, error } = await sb.from('site_profile').select('*').eq('id', 'main').maybeSingle();
    if (error || !data) return { name: '', bio: '', avatar: null, banner: null, handle: '', graphColors: DEFAULT_GRAPH_COLORS, formatDurations: DEFAULT_DURATIONS };
    const socials = Array.isArray(data.socials) ? data.socials : [];
    const prefs = socials.find(x => x && x._type === 'system_prefs') || {};
    const p = {
      name: data.name || '', bio: data.bio || '', avatar: data.avatar || null, banner: data.banner || null, handle: data.handle || '',
      graphColors: Array.isArray(prefs.graphColors) && prefs.graphColors.length ? prefs.graphColors : DEFAULT_GRAPH_COLORS,
      formatDurations: prefs.formatDurations && typeof prefs.formatDurations === 'object' ? { ...DEFAULT_DURATIONS, ...prefs.formatDurations } : DEFAULT_DURATIONS
    };
    profileCache(p);
    return p;
  }

  async function saveProfile(patch) {
    const { data } = await sb.from('site_profile').select('*').eq('id', 'main').maybeSingle();
    const row = data || { id: 'main' };
    const next = {
      name: patch.name ?? row.name ?? '', bio: patch.bio ?? row.bio ?? '',
      avatar: patch.avatar !== undefined ? patch.avatar : row.avatar ?? null,
      banner: patch.banner !== undefined ? patch.banner : row.banner ?? null,
      handle: patch.handle ?? row.handle ?? ''
    };
    const socials = Array.isArray(row.socials) ? [...row.socials] : [];
    const extI = socials.findIndex(x => x && x._type === 'profile_ext');
    const ext = { _type: 'profile_ext', name: next.name, bio: next.bio, handle: next.handle, avatar_url: next.avatar, banner_url: next.banner };
    if (extI >= 0) socials[extI] = ext; else socials.push(ext);
    if (patch.graphColors || patch.formatDurations) {
      const prefI = socials.findIndex(x => x && x._type === 'system_prefs');
      const prevPrefs = prefI >= 0 ? socials[prefI] : { _type: 'system_prefs' };
      const prefs = { ...prevPrefs, graphColors: patch.graphColors || prevPrefs.graphColors || DEFAULT_GRAPH_COLORS, formatDurations: patch.formatDurations || prevPrefs.formatDurations || DEFAULT_DURATIONS };
      if (prefI >= 0) socials[prefI] = prefs; else socials.push(prefs);
    }
    const { error } = await sb.from('site_profile').upsert({ ...row, ...next, socials, updated_at: new Date().toISOString() }).select().single();
    if (error) throw error;
    return loadProfile();
  }

  /* ==================== 5. STORAGE LAYER ==================== */
  const BUCKET = 'media-images';
  const pathOf = u => { const m = String(u || '').match(/\/object\/public\/media-images\/(.+?)(?:\?.*)?$/); return m ? decodeURIComponent(m[1]) : null; };

  async function uploadFile(blob, folder = 'covers') {
    const ext = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg';
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: '31536000' });
    if (error) throw error;
    return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  }

  async function removeUrl(url, exceptId) {
    const p = pathOf(url);
    if (!p || state.entries.some(e => e.id !== exceptId && e.cover_url === url)) return;
    await sb.storage.from(BUCKET).remove([p]);
  }

  async function findOrphans() {
    const [n, p, a] = await Promise.all([sb.from('notes').select('content'), sb.from('site_profile').select('*'), sb.from('app_settings').select('data')]);
    if (n.error || p.error || a.error || (n.data || []).length >= 1000) throw new Error('Could not read all references safely.');
    const refs = JSON.stringify([state.entries.map(e => [e.cover_url, e.meta]), n.data, p.data, a.data]);
    const files = [], { data: top } = await sb.storage.from(BUCKET).list('', { limit: 1000 });
    for (const t of top || []) {
      if (t.id) { files.push({ path: t.name, size: t.metadata?.size || 0 }); continue; }
      const { data } = await sb.storage.from(BUCKET).list(t.name, { limit: 1000 });
      (data || []).filter(f => f.id).forEach(f => files.push({ path: `${t.name}/${f.name}`, size: f.metadata?.size || 0 }));
    }
    return files.filter(f => !refs.includes(f.path));
  }

  async function removePaths(paths) {
    for (let i = 0; i < paths.length; i += 100) {
      const { error } = await sb.storage.from(BUCKET).remove(paths.slice(i, i + 100));
      if (error) throw error;
    }
  }

  /* ==================== 6. IMAGE CROPPER & RESIZER ==================== */
  async function cropImage(file, { aspect = 2 / 3, out = [600, 900], title = 'Crop cover' } = {}) {
    const bmp = await createImageBitmap(file).catch(() => null);
    if (!bmp) return null;
    return new Promise(resolve => {
      const VW = Math.min(300, innerWidth - 80), VH = Math.round(VW / aspect);
      let result = null;
      const m = openModal(`<div class="m-head"><h3>${title}</h3><button type="button" class="icon-btn" data-x aria-label="Close">${icon('x')}</button></div>
        <div class="m-body crop"><div class="crop-view" style="width:${VW}px;height:${VH}px"><canvas width="${VW}" height="${VH}"></canvas></div>
        <label class="zoom"><span>Zoom</span><input type="range" min="1" max="4" step="0.01" value="1" aria-label="Zoom"></label><p class="hint">Drag to reposition the photo.</p></div>
        <div class="m-foot"><button type="button" class="btn ghost" data-x>Cancel</button><button type="button" class="btn primary" id="ok">Use photo</button></div>`,
        { size: 'sm', onClose: () => resolve(result) });
      const cv = m.el.querySelector('canvas'), ctx = cv.getContext('2d'), zoom = m.el.querySelector('input'), base = Math.max(VW / bmp.width, VH / bmp.height);
      let z = 1, x = (VW - bmp.width * base) / 2, y = (VH - bmp.height * base) / 2;
      const clamp = () => { const s = base * z; x = Math.min(0, Math.max(VW - bmp.width * s, x)); y = Math.min(0, Math.max(VH - bmp.height * s, y)); };
      const draw = () => { clamp(); ctx.clearRect(0, 0, VW, VH); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bmp, x, y, bmp.width * base * z, bmp.height * base * z); };
      const setZoom = nz => { const s0 = base * z, cx = (VW / 2 - x) / s0, cy = (VH / 2 - y) / s0; z = Math.min(4, Math.max(1, nz)); const s1 = base * z; x = VW / 2 - cx * s1; y = VH / 2 - cy * s1; zoom.value = z; draw(); };
      zoom.addEventListener('input', () => setZoom(+zoom.value));
      cv.parentElement.addEventListener('wheel', e => { e.preventDefault(); setZoom(z - e.deltaY * 0.002); }, { passive: false });
      let last = null;
      cv.addEventListener('pointerdown', e => { last = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
      cv.addEventListener('pointermove', e => { if (!last) return; x += e.clientX - last[0]; y += e.clientY - last[1]; last = [e.clientX, e.clientY]; draw(); });
      cv.addEventListener('pointerup', () => { last = null; });
      draw();
      m.el.querySelector('#ok').addEventListener('click', () => {
        const o = document.createElement('canvas'); o.width = out[0]; o.height = out[1];
        const c = o.getContext('2d'), k = out[0] / VW, s = base * z * k; c.imageSmoothingQuality = 'high';
        c.drawImage(bmp, x * k, y * k, bmp.width * s, bmp.height * s);
        o.toBlob(b => { if (b && b.type === 'image/webp') { result = b; m.close(); } else o.toBlob(j => { result = j; m.close(); }, 'image/jpeg', 0.85); }, 'image/webp', 0.82);
      });
    });
  }

  async function fitImage(blob, max = [600, 900]) {
    const bmp = await createImageBitmap(blob), k = Math.min(1, max[0] / bmp.width, max[1] / bmp.height);
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise((res, rej) => c.toBlob(b => b && b.type === 'image/webp' ? res(b) : c.toBlob(j => j ? res(j) : rej(new Error('encode failed')), 'image/jpeg', 0.85), 'image/webp', 0.82));
  }

  /* ==================== 7. ONLINE METADATA SEARCH ==================== */
  const SOURCES = [{ v: 'anime', l: 'Anime' }, { v: 'manga', l: 'Manga' }, { v: 'tv', l: 'TV' }, { v: 'book', l: 'Books' }, { v: 'vn', l: 'VN' }];
  const JSON_HDR = { 'Content-Type': 'application/json' };

  async function searchMeta(source, q) {
    if (source === 'anime' || source === 'manga') {
      const type = source === 'anime' ? 'ANIME' : 'MANGA';
      const gql = 'query ($s: String, $t: MediaType) { Page(perPage: 6) { media(search: $s, type: $t) { title { romaji english native } episodes chapters format countryOfOrigin genres coverImage { large } } } }';
      const r = await fetch('https://graphql.anilist.co', { method: 'POST', headers: JSON_HDR, body: JSON.stringify({ query: gql, variables: { s: q, t: type } }) });
      const j = await r.json();
      return (j.data?.Page?.media || []).map(m => {
        let c = type === 'ANIME' ? (m.format === 'MOVIE' ? 'Movie' : 'Anime') : 'Manga';
        if (type === 'MANGA') c = m.format === 'NOVEL' ? 'Light Novel' : m.countryOfOrigin === 'KR' ? 'Manhwa' : m.countryOfOrigin === 'CN' ? 'Manhua' : 'Manga';
        return { title: m.title.english || m.title.romaji, alt: [m.title.romaji, m.title.native].filter(Boolean), genres: m.genres || [], category: c, total: total(m.episodes || m.chapters), cover: m.coverImage?.large || '' };
      });
    }
    if (source === 'tv') {
      const j = await (await fetch('https://api.tvmaze.com/search/shows?q=' + encodeURIComponent(q))).json();
      return j.slice(0, 6).map(x => ({ title: x.show.name, alt: [], genres: x.show.genres || [], category: 'TV Show', total: null, cover: x.show.image?.medium || '' }));
    }
    if (source === 'book') {
      const j = await (await fetch('https://openlibrary.org/search.json?limit=6&q=' + encodeURIComponent(q))).json();
      return (j.docs || []).map(b => ({ title: b.title, alt: [], genres: [], category: 'Novel', total: null, cover: b.cover_i ? `https://covers.openlibrary.org/b/id/${b.cover_i}-M.jpg` : '' }));
    }
    const r = await fetch('https://api.vndb.org/kana/vn', { method: 'POST', headers: JSON_HDR, body: JSON.stringify({ filters: ['search', '=', q], fields: 'title, alttitle, image.url', results: 6 }) });
    return ((await r.json()).results || []).map(v => ({ title: v.title, alt: v.alttitle ? [v.alttitle] : [], genres: [], category: 'Visual Novel', total: null, cover: v.image?.url || '' }));
  }

  /* ==================== 8. UNIT RATINGS GRAPH & EDITOR ==================== */
  const GW = 600, GH = 230, GL = 30, GR = 12, GT = 12, GB = 28;
  const GDASH = ['', '7 4', '2 4', '10 4 2 4'], GSHADE = ['var(--c1)', 'var(--c3)', 'var(--c2)', 'var(--c4)'];
  const colorForScore = (score, bands) => bands.find(b => score >= b.min) || bands[bands.length - 1] || { bg: 'var(--c3)', text: 'var(--on-accent)' };

  function mountGraph(box, groups, bands) {
    bands = Array.isArray(bands) && bands.length ? bands : DEFAULT_GRAPH_COLORS;
    const gs = groups.filter(g => (g.units || []).length);
    if (!gs.length) { box.innerHTML = ''; return; }
    let pick = -1, mode = localStorage.getItem('ml_gmode') === 'grid' ? 'grid' : 'line';

    const drawLine = vis => {
      const N = Math.max(2, ...vis.map(g => Math.max(Number(g.total_units) || 0, ...g.units.map(u => +u.num || 0))));
      const x = n => GL + (n - 1) / (N - 1) * (GW - GL - GR), y = s => GT + (10 - s) / 9 * (GH - GT - GB);
      const grid = [2, 4, 6, 8, 10].map(s => `<line x1="${GL}" x2="${GW - GR}" y1="${y(s)}" y2="${y(s)}" class="gl"/><text x="${GL - 6}" y="${y(s) + 4}" class="gt" text-anchor="end">${s}</text>`).join('');
      const step = Math.max(1, Math.ceil(N / 8)), ticks = [];
      for (let n = 1; n <= N; n += step) ticks.push(n);
      const xt = ticks.map(n => `<text x="${x(n)}" y="${GH - 8}" class="gt" text-anchor="middle">${n}</text>`).join('');
      const lines = vis.map(g => {
        const gi = gs.indexOf(g), u = [...g.units].sort((a, b) => a.num - b.num), pts = u.map(p => `${x(p.num).toFixed(1)},${y(p.score).toFixed(1)}`), unit = g.unit_type || 'Episode';
        return `<polyline points="${pts.join(' ')}" fill="none" stroke="${GSHADE[gi % 4]}" stroke-width="2" stroke-linejoin="round" ${GDASH[gi % 4] ? `stroke-dasharray="${GDASH[gi % 4]}"` : ''}/>`
          + u.map(p => `<circle cx="${x(p.num).toFixed(1)}" cy="${y(p.score).toFixed(1)}" r="3.4" fill="${GSHADE[gi % 4]}"/><circle cx="${x(p.num).toFixed(1)}" cy="${y(p.score).toFixed(1)}" r="11" fill="transparent" class="gp" data-tip="${esc(g.name || 'Season 1')}, ${esc(unit)} ${p.num}: ${p.score}"/>`).join('');
      }).join('');
      const all = vis.flatMap(g => g.units.map(u => +u.score)), avg = all.reduce((a, b) => a + b, 0) / all.length;
      const avgLine = `<line x1="${GL}" x2="${GW - GR}" y1="${y(avg)}" y2="${y(avg)}" class="ga"/>`;
      return {
        html: `<div class="gwrap"><svg viewBox="0 0 ${GW} ${GH}" role="img" aria-label="Unit rating graph, average ${avg.toFixed(2)}">${grid}${xt}${avgLine}${lines}</svg><div class="gtip" hidden></div></div>`,
        note: `${all.length} rated, average ${avg.toFixed(2)} (dashed line)${gs.length > 1 && pick < 0 ? '. ' + gs.map((g, i) => `${esc(g.name || 'Season 1')}: ${['solid', 'dashed', 'dotted', 'dash-dot'][i % 4]}`).join(', ') : ''}`
      };
    };

    const drawGrid = vis => {
      const blocks = vis.map(g => {
        const map = new Map(g.units.map(u => [u.num, u.score])), n = Math.max(Number(g.total_units) || 0, ...map.keys(), 1);
        const cells = Array.from({ length: n }, (_, k) => {
          const s = map.get(k + 1);
          if (!s) return `<span class="gcell empty">${k + 1}</span>`;
          const c = colorForScore(s, bands);
          return `<span class="gcell" style="background:${c.bg};color:${c.text}" title="${esc(g.name || 'Season 1')}, ${esc(g.unit_type || 'Episode')} ${k + 1}: ${s}">${s}</span>`;
        }).join('');
        return `${vis.length > 1 ? `<p class="hint" style="margin-bottom:6px">${esc(g.name || 'Season 1')}</p>` : ''}<div class="gcells">${cells}</div>`;
      }).join('<div style="height:10px"></div>');
      const all = vis.flatMap(g => g.units.map(u => +u.score)), avg = all.length ? all.reduce((a, b) => a + b, 0) / all.length : 0;
      return { html: blocks, note: `${all.length} rated, average ${avg.toFixed(2)}` };
    };

    const draw = () => {
      const vis = pick < 0 ? gs : [gs[pick]];
      const { html, note } = mode === 'grid' ? drawGrid(vis) : drawLine(vis);
      box.innerHTML = `<div class="gmode" role="group" aria-label="Chart style"><button type="button" class="${mode === 'line' ? 'on' : ''}" data-m="line" aria-label="Line chart" aria-pressed="${mode === 'line'}">${icon('chart', 16)}</button><button type="button" class="${mode === 'grid' ? 'on' : ''}" data-m="grid" aria-label="Grid chart" aria-pressed="${mode === 'grid'}">${icon('grid', 16)}</button><span class="grow"></span>
        <div class="gchips">${[['-1', 'All']].concat(gs.map((g, i) => [String(i), g.name || 'Season 1'])).map(([k, l]) => `<button type="button" class="chip${String(pick) === k ? ' on' : ''}" data-g="${k}">${esc(l)}</button>`).join('')}</div></div>
        ${html}<p class="hint">${note}</p>`;
    };
    const tip = () => box.querySelector('.gtip');
    box.onclick = e => {
      const g = e.target.closest('[data-g]'); if (g) { pick = +g.dataset.g; return draw(); }
      const mb = e.target.closest('[data-m]'); if (mb) { mode = mb.dataset.m; localStorage.setItem('ml_gmode', mode); return draw(); }
    };
    const show = e => {
      const p = e.target.closest('.gp'), t = tip();
      if (!p || !t) return;
      const wrap = box.querySelector('.gwrap'), r = p.getBoundingClientRect(), w = wrap.getBoundingClientRect();
      t.textContent = p.dataset.tip;
      t.hidden = false;
      t.style.left = Math.max(0, Math.min(w.width - t.offsetWidth, r.left - w.left + r.width / 2 - t.offsetWidth / 2)) + 'px';
      t.style.top = Math.max(0, r.top - w.top - t.offsetHeight - 6) + 'px';
    };
    box.addEventListener('pointerover', show);
    box.addEventListener('pointerdown', show);
    box.addEventListener('pointerout', e => { if (e.target.closest('.gp') && tip()) tip().hidden = true; });
    draw();
  }

  const GROUP_UNITS = ['Episode', 'Chapter', 'Volume', 'Movie', 'Route'];
  const parseUnitScore = v => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) && n >= 1 && n <= 10 ? Math.round(n * 10) / 10 : null; };

  function openGroups(groups, done) {
    const G = groups.map(g => ({ ...g, scores: { ...g.scores } }));
    const m = openModal(`<div class="m-head"><h3>Unit ratings</h3><button type="button" class="icon-btn" data-x aria-label="Close">${icon('x')}</button></div>
      <div class="m-body" id="xb"></div><div class="m-foot"><button type="button" class="btn ghost" data-x>Cancel</button><button type="button" class="btn primary" id="xok">Done</button></div>`);
    const body = m.el.querySelector('#xb');
    const groupHtml = (g, i) => `<div class="xcard" data-g="${i}"><div class="xrow g"><input data-k="gname" maxlength="60" value="${esc(g.name)}" aria-label="Group name"><button type="button" class="select" data-k="gunit"><span>${esc(g.unit_type)}</span>${icon('chev', 16)}</button><input data-k="gtot" type="number" min="1" max="2000" value="${g.total}" aria-label="Total units"><button type="button" class="icon-btn" data-k="rmg" aria-label="Remove group">${icon('trash', 16)}</button></div>
      <div class="cells">${Array.from({ length: g.total }, (_, n) => `<label class="cellw"><em>${n + 1}</em><input data-k="cell" data-n="${n + 1}" inputmode="decimal" maxlength="4" value="${g.scores[n + 1] ?? ''}"></label>`).join('')}</div></div>`;
    const paint = () => { body.innerHTML = `${G.map(groupHtml).join('') || '<p class="hint">Score each episode or chapter here to draw a graph on this entry.</p>'}<button type="button" class="btn ghost sm" id="ag">${icon('plus', 15)}<span class="lbl">Add group</span></button>`; };
    paint();
    body.addEventListener('click', e => {
      const b = e.target.closest('[data-k],#ag'); if (!b) return;
      const gi = b.closest('[data-g]')?.dataset.g;
      if (b.id === 'ag') { G.push({ id: 'grp_' + Date.now(), name: `Season ${G.length + 1}`, unit_type: 'Episode', total: 12, scores: {} }); paint(); }
      else if (b.dataset.k === 'rmg') { G.splice(+gi, 1); paint(); }
      else if (b.dataset.k === 'gunit') openMenu(b, GROUP_UNITS.map(u => ({ v: u, l: u })), G[gi].unit_type, v => { G[gi].unit_type = v; paint(); });
    });
    body.addEventListener('input', e => {
      const i = e.target, k = i.dataset.k, gi = i.closest('[data-g]')?.dataset.g; if (!k) return;
      if (k === 'gname') G[gi].name = i.value;
      else if (k === 'cell') { const n = +i.dataset.n, v = parseUnitScore(i.value); if (v == null) delete G[gi].scores[n]; else G[gi].scores[n] = v; }
    });
    body.addEventListener('change', e => {
      if (e.target.dataset.k === 'gtot') {
        const g = G[e.target.closest('[data-g]').dataset.g];
        g.total = Math.min(2000, Math.max(1, parseInt(e.target.value, 10) || 1));
        paint();
      }
    });
    m.el.querySelector('#xok').onclick = () => { done(G); m.close(); };
  }

  /* ==================== 9. MODALS: DETAIL, EDITOR & BATCH ==================== */
  const fmtDate = s => s ? new Date(s + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
  const unitWord = (u, n) => (u || 'Episode').toLowerCase() + (n === 1 ? '' : 's');

  function openDetail(entry, { onEdit, onChange }) {
    let e = entry;
    if (!e) return;
    const m = openModal(`<div class="m-head"><h3>Entry details</h3><button type="button" class="icon-btn" data-x aria-label="Close">${icon('x')}</button></div>
      <div class="m-body" id="dt"></div><div class="m-foot"><button type="button" class="btn ghost" data-x>Close</button><button type="button" class="btn primary" id="ed">${icon('edit', 16)}Edit entry</button></div>`);
    const body = m.el.querySelector('#dt');

    const partHtml = (p, i) => {
      const t = total(p.total_units), pr = Number(p.progress) || 0, pct = t ? Math.min(100, Math.round(pr / t * 100)) : 0;
      const name = p.name || (e.tracks.length > 1 ? `Part ${i + 1}` : 'Progress');
      const dates = [fmtDate(p.start_date), fmtDate(p.finish_date)].filter(Boolean).join(' to ');
      const canAdd = p.status !== 'completed' && p.status !== 'dropped';
      return `<div class="dt-part" style="--c:var(--s-${p.status})"><div class="dt-row"><b>${esc(name)}</b><span class="pill">${STATUS[p.status] || p.status}</span></div>
        <div class="dt-row" style="margin-top:8px"><small>${pr}/${t ?? '?'} ${unitWord(p.unit_label, t || pr)}${p.category ? `, ${esc(p.category)}` : ''}</small>${canAdd ? `<button type="button" class="plus" data-i="${i}" aria-label="Add one ${esc((p.unit_label || 'episode').toLowerCase())} to ${esc(name)}">+1</button>` : ''}</div>
        ${pr > 0 || t ? `<i class="prog${t ? '' : ' unk'}"><u style="width:${pct}%"></u></i>` : ''}${dates ? `<small class="dt-dates">${dates}</small>` : ''}</div>`;
    };

    const paint = () => {
      const fm = [...new Set(e.tracks.map(t => t.category).filter(Boolean))].join(', ') || e.category;
      const groups = (e.meta.rating_groups || []).filter(g => (g.units || []).length || g.total_units);
      body.innerHTML = `<div class="dt-top"><div class="cov">${e.cover_url ? `<img src="${esc(e.cover_url)}" alt="">` : `<div class="ph">${icon('image', 28)}</div>`}</div>
        <div><h3 class="dt-title">${esc(e.title)}</h3><p class="dt-sub">${esc(fm)}${e.rewatch ? `, rewatched ${e.rewatch}x` : ''}</p>
        <div class="dt-pills" style="--c:var(--s-${e.status})"><span class="pill">${STATUS[e.status]}</span>${e.rating ? `<span class="pill" style="--c:var(--accent)">${e.rating}/10, ${RATE_LABEL[e.rating - 1]}</span>` : ''}</div></div></div>
        <section class="dt-sec"><h4>${e.tracks.length > 1 ? 'Parts' : 'Progress'}</h4>${e.tracks.map(partHtml).join('')}</section>
        ${groups.length ? `<section class="dt-sec"><h4>Unit ratings</h4><div id="gr"></div></section>` : ''}
        ${e.review ? `<section class="dt-sec"><h4>Review</h4><p class="dt-review">${esc(e.review)}</p></section>` : ''}
        ${e.genres.length ? `<section class="dt-sec"><h4>Genres</h4><div class="wrap">${e.genres.map(g => `<span class="chip tag">${esc(g)}</span>`).join('')}</div></section>` : ''}`;
      const gr = body.querySelector('#gr');
      if (gr) mountGraph(gr, groups, getCachedProfile().graphColors);
    };
    paint();

    body.addEventListener('click', async ev => {
      const b = ev.target.closest('.plus');
      if (!b) return;
      b.disabled = true;
      try {
        const f = fromEntry(e), p = f.parts[+b.dataset.i], t = total(p.total_units), today = new Date().toLocaleDateString('sv-SE');
        p.progress = (Number(p.progress) || 0) + 1;
        if (t && p.progress >= t) { p.progress = t; p.status = 'completed'; p.finish_date = p.finish_date || today; }
        else if (p.status !== 'ongoing') { p.status = 'ongoing'; p.start_date = p.start_date || today; }
        e = await saveEntry(f, e);
        paint();
        onChange();
      } catch (err) { toast(err.message || 'Could not update progress', 'error'); b.disabled = false; }
    });
    m.el.querySelector('#ed').onclick = () => { m.close(); setTimeout(() => onEdit(e), 190); };
  }

  const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
  const todayISO = () => new Date().toLocaleDateString('sv-SE');

  function openEditor(ex, onChange) {
    const f = ex ? fromEntry(ex) : { title: '', rating: null, cover: null, rewatch: 0, genres: [], review: '', parts: [blankPart()], groups: [] };
    f.blob = null; f.preview = null;

    const m = openModal(`<form id="ef" novalidate>
      <div class="m-head"><h3>${ex ? 'Edit entry' : 'New entry'}</h3><button type="button" class="icon-btn" data-x aria-label="Close">${icon('x')}</button></div>
      <div class="m-body">${ex ? '' : `<div class="msearch"><div class="row2" style="grid-template-columns:auto 1fr auto"><button type="button" class="select tool" id="ms-src"></button><input id="ms-q" placeholder="Search online to fill details" autocomplete="off"><button type="button" class="icon-btn" id="ms-go" aria-label="Search">${icon('search', 16)}</button></div><div id="ms-res" class="ms-res"></div></div>`}<div class="ed">
        <div class="ed-cover"><div class="cov" id="cov"></div><div class="cov-actions">
          <button type="button" class="btn ghost sm" id="pick">${icon('image', 15)}<span class="lbl">Upload cover</span></button>
          <button type="button" class="btn ghost sm" id="rm">Remove</button><small id="csize"></small>
          <input type="file" id="file" accept="image/*" hidden></div></div>
        <div>
          <label class="field"><span>Title</span><input id="f-title" maxlength="200" autocomplete="off"></label>
          <div class="field"><span>Parts</span><div class="parts" id="parts"></div>
            <button type="button" class="btn ghost sm" id="add-part" style="margin-top:8px">${icon('plus', 15)}<span class="lbl">Add part</span></button></div>
          <div class="row2"><label class="field"><span>Rewatch or reread</span><input id="f-rw" type="number" min="0" inputmode="numeric"></label>
            <div class="field"><span>Rating</span><div class="rate" id="f-rate"></div></div></div>
          <p class="hint" id="rl" style="margin-top:-8px"></p>
          <label class="field"><span>Genres</span><input id="f-gen" placeholder="Drama, Sci-Fi" autocomplete="off"></label>
          <label class="field"><span>Review</span><textarea id="f-rev" rows="3"></textarea></label>
          <button type="button" class="btn ghost sm" id="f-groups">${icon('chart', 15)}<span class="lbl">Unit ratings graph</span></button>
        </div></div></div>
      <div class="m-foot" id="foot"></div></form>`);
    const qel = s => m.el.querySelector(s);
    qel('#f-title').value = f.title; qel('#f-rw').value = f.rewatch; qel('#f-gen').value = f.genres.join(', '); qel('#f-rev').value = f.review;

    const paintCover = () => { const u = f.preview || f.cover; qel('#cov').innerHTML = u ? `<img src="${esc(u)}" alt="">` : `<div class="ph">${icon('image', 28)}</div>`; qel('#rm').style.display = u ? '' : 'none'; };
    const paintRate = () => { qel('#f-rate').innerHTML = RATE_LABEL.map((_, i) => `<button type="button" class="${f.rating === i + 1 ? 'on' : ''}" data-r="${i + 1}" aria-label="Rate ${i + 1}" aria-pressed="${f.rating === i + 1}">${i + 1}</button>`).join(''); qel('#rl').textContent = f.rating ? `${f.rating}/10, ${RATE_LABEL[f.rating - 1]}` : 'Not rated'; };
    paintCover(); paintRate();

    const partCard = (p, i) => {
      const canStatus = Object.entries(STATUS);
      return `<div class="pcard" data-i="${i}">
        <div class="prow"><input class="pname" data-k="name" placeholder="${i === 0 ? 'Main part' : 'Part ' + (i + 1)}" value="${esc(p.name || '')}" maxlength="60" aria-label="Part name">
          <button type="button" class="select" data-k="cat"><span>${esc(p.category)}</span>${icon('chev', 14)}</button>
          ${f.parts.length > 1 ? `<button type="button" class="icon-btn" data-k="rm" aria-label="Remove part">${icon('trash', 15)}</button>` : ''}</div>
        <div class="seg-sm" data-k="status">${canStatus.map(([k, l]) => `<button type="button" class="${p.status === k ? 'on' : ''}" data-v="${k}" aria-pressed="${p.status === k}">${l}</button>`).join('')}</div>
        <div class="pgrid3">
          <label><span>${unitLabel(p.category)}s done</span><input data-k="prog" type="number" min="0" inputmode="numeric" value="${p.progress || 0}"></label>
          <label><span>Total</span><input data-k="tot" type="number" min="1" inputmode="numeric" placeholder="?" value="${p.total_units || ''}"></label>
          <label><span>Started</span><input data-k="start" placeholder="YYYY-MM-DD" maxlength="10" value="${esc(p.start_date || '')}"></label>
          <label><span>Finished</span><input data-k="fin" placeholder="YYYY-MM-DD" maxlength="10" value="${esc(p.finish_date || '')}"></label>
        </div></div>`;
    };
    const paintParts = () => { qel('#parts').innerHTML = f.parts.map(partCard).join(''); };
    paintParts();

    qel('#parts').addEventListener('click', e => {
      const card = e.target.closest('.pcard'); if (!card) return;
      const i = +card.dataset.i, p = f.parts[i], k = e.target.closest('[data-k]')?.dataset.k;
      if (k === 'cat') return openMenu(e.target.closest('[data-k]'), CATEGORIES.map(c => ({ v: c, l: c })), p.category, v => { p.category = v; if (!p.unit_label) p.unit_label = unitLabel(v); paintParts(); });
      if (k === 'rm') { f.parts.splice(i, 1); return paintParts(); }
      const sv = e.target.closest('[data-v]');
      if (sv && card.querySelector('[data-k="status"]').contains(sv)) {
        p.status = sv.dataset.v;
        if (p.status === 'completed') { const t = total(p.total_units); if (t) p.progress = t; p.finish_date = p.finish_date || todayISO(); }
        return paintParts();
      }
    });
    qel('#parts').addEventListener('input', e => {
      const card = e.target.closest('.pcard'); if (!card) return;
      const p = f.parts[+card.dataset.i], k = e.target.dataset.k;
      if (k === 'name') p.name = e.target.value;
      else if (k === 'prog') p.progress = Math.max(0, parseInt(e.target.value, 10) || 0);
      else if (k === 'tot') p.total_units = total(e.target.value);
      else if (k === 'start') p.start_date = e.target.value.trim();
      else if (k === 'fin') p.finish_date = e.target.value.trim();
    });
    qel('#add-part').onclick = () => { f.parts.push(blankPart(f.parts[0]?.category || 'Anime')); paintParts(); };
    qel('#f-rate').onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; const r = +b.dataset.r; f.rating = f.rating === r ? null : r; paintRate(); };
    qel('#f-groups').onclick = () => openGroups(f.groups, g => { f.groups = g; });

    qel('#pick').onclick = () => qel('#file').click();
    qel('#rm').onclick = () => { f.cover = null; f.blob = null; if (f.preview) URL.revokeObjectURL(f.preview); f.preview = null; qel('#csize').textContent = ''; paintCover(); };
    qel('#file').onchange = async e => {
      const file = e.target.files[0]; e.target.value = ''; if (!file) return;
      const blob = await cropImage(file); if (!blob) return;
      if (f.preview) URL.revokeObjectURL(f.preview);
      f.blob = blob; f.preview = URL.createObjectURL(blob); qel('#csize').textContent = `${Math.round(blob.size / 1024)} KB`; paintCover();
    };

    if (!ex) {
      let srcKey = SOURCES[0].v;
      qel('#ms-src').innerHTML = `<span>${SOURCES[0].l}</span>${icon('chev', 16)}`;
      qel('#ms-src').onclick = e => openMenu(e.currentTarget, SOURCES, srcKey, v => { srcKey = v; qel('#ms-src').innerHTML = `<span>${SOURCES.find(s => s.v === v).l}</span>${icon('chev', 16)}`; });
      const run = async () => {
        const q = qel('#ms-q').value.trim(); if (!q) return;
        const res = qel('#ms-res'); res.innerHTML = '<p class="hint">Searching…</p>';
        try {
          const items = await searchMeta(srcKey, q);
          res.innerHTML = items.length ? items.map((it, i) => `<button type="button" class="res" data-i="${i}">${it.cover ? `<img src="${esc(it.cover)}" alt="" loading="lazy">` : `<div class="ph">${icon('image', 18)}</div>`}<div><b>${esc(it.title)}</b><span>${esc(it.category || '')}${it.total ? ' · ' + it.total + ' ' + unitWord(unitLabel(it.category), it.total) : ''}</span></div></button>`).join('') : '<p class="hint">No results. Try another spelling.</p>';
          res.dataset.items = JSON.stringify(items);
        } catch { res.innerHTML = '<p class="hint">Could not reach the search service.</p>'; }
      };
      qel('#ms-go').onclick = run;
      qel('#ms-q').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); run(); } });
      qel('#ms-res').onclick = e => {
        const b = e.target.closest('[data-i]'); if (!b) return;
        const it = JSON.parse(qel('#ms-res').dataset.items || '[]')[+b.dataset.i]; if (!it) return;
        qel('#f-title').value = it.title;
        if (it.alt?.length) f.alt = it.alt;
        const p = f.parts[0];
        if (it.category) { p.category = it.category; p.unit_label = unitLabel(it.category); }
        if (it.total) p.total_units = it.total;
        if (it.genres?.length) qel('#f-gen').value = it.genres.join(', ');
        if (it.cover && !f.blob) { f.cover = it.cover; paintCover(); }
        paintParts(); qel('#ms-res').innerHTML = ''; qel('#ms-q').value = ''; toast('Details filled in');
      };
    }

    const foot = qel('#foot'), normal = () => {
      foot.innerHTML = `${ex ? `<button type="button" class="btn danger" id="del">${icon('trash', 16)}<span class="lbl">Delete</span></button>` : ''}<span class="grow"></span><button type="button" class="btn ghost" data-x>Cancel</button><button type="submit" class="btn primary" id="save">${ex ? 'Save changes' : 'Add entry'}</button>`;
      foot.querySelectorAll('[data-x]').forEach(b => b.onclick = m.close);
      qel('#del')?.addEventListener('click', () => {
        const doDelete = async btn => {
          btn.disabled = true;
          try { await deleteRow(ex.id); if (ex.cover_url) await removeUrl(ex.cover_url, ex.id).catch(() => {}); toast('Entry deleted'); onChange(); m.close(); }
          catch (err) { toast(err.message, 'error'); normal(); }
        };
        if (getCached().confirm_delete === false) return doDelete(qel('#del'));
        foot.innerHTML = `<div class="confirm"><p>Delete this entry${f.cover ? ' and its cover file' : ''}? This cannot be undone.</p><button type="button" class="btn ghost" id="no">Keep</button><button type="button" class="btn danger" id="yes">Delete</button></div>`;
        qel('#no').onclick = normal;
        qel('#yes').onclick = e => doDelete(e.currentTarget);
      });
    };
    normal();

    qel('#ef').onsubmit = async e => {
      e.preventDefault();
      const title = qel('#f-title').value.trim();
      if (!title) { qel('#f-title').focus(); return toast('Enter a title first', 'error'); }
      if (!f.parts.length) return toast('Add at least one part', 'error');
      for (const p of f.parts) {
        if ((p.finish_date && (!ISO_DATE.test(p.finish_date) || isNaN(Date.parse(p.finish_date)))) || (p.start_date && (!ISO_DATE.test(p.start_date) || isNaN(Date.parse(p.start_date)))))
          return toast('Use the date format YYYY-MM-DD', 'error');
      }
      const btn = qel('#save'); btn.disabled = true; btn.textContent = 'Saving…'; let uploaded = null;
      try {
        f.title = title;
        f.rewatch = Math.max(0, parseInt(qel('#f-rw').value, 10) || 0);
        f.genres = qel('#f-gen').value.split(',').map(s => s.trim()).filter(Boolean);
        f.review = qel('#f-rev').value.trim();
        if (f.blob) f.cover = uploaded = await uploadFile(f.blob, 'covers');
        const prevCover = ex?.cover_url;
        const saved = await saveEntry(f, ex);
        if (prevCover && prevCover !== saved.cover_url) await removeUrl(prevCover, ex.id).catch(() => {});
        toast(ex ? 'Changes saved' : 'Entry added'); onChange(); m.close();
      } catch (err) {
        if (uploaded) removeUrl(uploaded).catch(() => {});
        toast(err.message || 'Could not save', 'error'); btn.disabled = false; btn.textContent = ex ? 'Save changes' : 'Add entry';
      }
    };
  }

  const BATCH_OPT = {
    status: [{ v: 'keep', l: 'Keep as is' }, ...Object.entries(STATUS).map(([v, l]) => ({ v, l: 'Set to ' + l }))],
    rating: [{ v: 'keep', l: 'Keep as is' }, { v: 'set', l: 'Set a rating' }, { v: 'graph', l: 'From unit ratings (average)' }, { v: 'clear', l: 'Clear rating' }],
    rv: [{ v: 'keep', l: 'Keep as is' }, { v: 'inc', l: 'Add 1' }, { v: 'set', l: 'Set a number' }, { v: 'reset', l: 'Reset to 0' }],
    graph: [{ v: 'keep', l: 'Keep as is' }, { v: 'scores', l: 'Clear unit ratings' }, { v: 'all', l: 'Delete unit rating groups' }]
  };
  const BATCH_TITLE = { status: 'Status', rating: 'Overall rating', rv: 'Rewatch or reread count', graph: 'Unit ratings' };
  const clampNum = (v, a, b) => Math.min(b, Math.max(a, v));

  function openBatch(ids, done, { del = false } = {}) {
    const n = ids.size, P = { status: 'keep', rating: 'keep', rv: 'keep', graph: 'keep', rval: 8, vval: 1 };
    let step = del ? 'confirm' : 'form';
    const m = openModal(`<div class="m-head"><h3 id="bt"></h3><button type="button" class="icon-btn" data-x aria-label="Close">${icon('x')}</button></div><div class="m-body" id="bb"></div><div class="m-foot" id="bf"></div>`, { size: 'sm' });
    const qel = s => m.el.querySelector(s);
    const plan = () => {
      if (del) return [`Permanently delete ${n} ${n === 1 ? 'entry' : 'entries'} and their cover files`];
      const a = [];
      if (P.status !== 'keep') a.push('Status: ' + STATUS[P.status]);
      if (P.rating === 'set') a.push(`Overall rating: ${P.rval}/10`);
      else if (P.rating === 'graph') a.push('Overall rating: average of unit ratings (entries without any are skipped)');
      else if (P.rating === 'clear') a.push('Clear overall rating');
      if (P.rv === 'inc') a.push('Rewatch count: add 1');
      else if (P.rv === 'set') a.push('Rewatch count: ' + P.vval);
      else if (P.rv === 'reset') a.push('Rewatch count: 0');
      if (P.graph === 'scores') a.push('Clear all unit ratings');
      else if (P.graph === 'all') a.push('Delete all unit rating groups');
      return a;
    };
    const paint = () => {
      if (step === 'confirm') {
        qel('#bt').textContent = `Apply to ${n} ${n === 1 ? 'entry' : 'entries'}?`;
        qel('#bb').innerHTML = `<ul class="plan">${plan().map(l => `<li>${esc(l)}</li>`).join('')}</ul>${del ? '<p class="hint">This cannot be undone.</p>' : ''}`;
        qel('#bf').innerHTML = `<button type="button" class="btn ghost" id="back">${del ? 'Cancel' : 'Back'}</button><button type="button" class="btn ${del ? 'danger' : 'primary'}" id="go">${del ? 'Delete' : 'Apply'}</button>`;
        qel('#back').onclick = () => del ? m.close() : (step = 'form', paint());
        qel('#go').onclick = run;
        return;
      }
      qel('#bt').textContent = `Edit ${n} ${n === 1 ? 'entry' : 'entries'}`;
      qel('#bb').innerHTML = Object.keys(BATCH_OPT).map(k => `<div class="field"><span>${BATCH_TITLE[k]}</span><button type="button" class="select" data-k="${k}"><span>${esc(BATCH_OPT[k].find(o => o.v === P[k]).l)}</span>${icon('chev', 16)}</button>
        ${k === 'rating' && P.rating === 'set' ? `<input type="number" min="1" max="10" inputmode="numeric" data-n="rval" value="${P.rval}" style="margin-top:8px" aria-label="Rating">` : ''}${k === 'rv' && P.rv === 'set' ? `<input type="number" min="0" inputmode="numeric" data-n="vval" value="${P.vval}" style="margin-top:8px" aria-label="Count">` : ''}</div>`).join('');
      qel('#bf').innerHTML = `<button type="button" class="btn ghost" data-x>Cancel</button><button type="button" class="btn primary" id="rev" ${plan().length ? '' : 'disabled'}>Review</button>`;
      qel('#bf').querySelector('[data-x]').onclick = m.close;
      qel('#rev').onclick = () => { step = 'confirm'; paint(); };
    };
    qel('#bb').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) openMenu(b, BATCH_OPT[b.dataset.k], P[b.dataset.k], v => { P[b.dataset.k] = v; paint(); }); });
    qel('#bb').addEventListener('input', e => {
      const k = e.target.dataset.n; if (!k) return;
      const v = parseInt(e.target.value, 10);
      P[k] = k === 'rval' ? clampNum(Number.isFinite(v) ? v : 8, 1, 10) : Math.max(0, Number.isFinite(v) ? v : 0);
      if (qel('#rev')) qel('#rev').disabled = !plan().length;
    });

    async function run() {
      const go = qel('#go'); go.disabled = true; go.textContent = 'Working…'; const today = todayISO();
      try {
        if (del) {
          const gone = await deleteMany(ids);
          for (const e of gone) if (e.cover_url) await removeUrl(e.cover_url, e.id).catch(() => {});
          toast(`Deleted ${gone.length} ${gone.length === 1 ? 'entry' : 'entries'}`);
        } else {
          await patchMany(ids, f => {
            if (P.status !== 'keep') f.parts.forEach(p => { p.status = P.status; if (P.status === 'completed') { const t = total(p.total_units); if (t) p.progress = t; p.finish_date = p.finish_date || today; } });
            if (P.rating === 'set') f.rating = P.rval;
            else if (P.rating === 'clear') f.rating = null;
            else if (P.rating === 'graph') { const s = f.groups.flatMap(g => Object.values(g.scores).map(Number)).filter(v => v > 0); if (s.length) f.rating = clampNum(Math.round(s.reduce((a, b) => a + b, 0) / s.length), 1, 10); }
            if (P.rv === 'inc') f.rewatch = (f.rewatch || 0) + 1;
            else if (P.rv === 'set') f.rewatch = P.vval;
            else if (P.rv === 'reset') f.rewatch = 0;
            if (P.graph === 'scores') f.groups.forEach(g => { g.scores = {}; });
            else if (P.graph === 'all') f.groups = [];
          });
          toast(`Updated ${n} ${n === 1 ? 'entry' : 'entries'}`);
        }
        m.close(); done();
      } catch (err) { toast(err.message || 'Batch action failed', 'error'); go.disabled = false; go.textContent = del ? 'Delete' : 'Apply'; }
    }
    paint();
  }

  /* ==================== 10. VIEWS & ROUTER ==================== */
  let currentRoute = 'home';
  let shellMounted = false;
  let libListenersBound = false;

  const NAV_ITEMS = [
    ['home', 'home', 'Home'],
    ['library', 'lib', 'Library'],
    ['stats', 'chart', 'Stats'],
    ['notes', 'note', 'Notes'],
    ['ai', 'spark', 'Ask AI'],
    ['settings', 'cog', 'Settings']
  ];

  function updateBrand() {
    const t = getCached();
    const brandHtml = `<span class="mark">${t.icon_url ? `<img src="${esc(t.icon_url)}" alt="" width="28" height="28" style="border-radius:8px;object-fit:cover">` : icon('lib', 16)}</span><span>${esc(t.site_name || 'MediaList')}</span>`;
    const bEl = $('side')?.querySelector('.brand');
    if (bEl) bEl.innerHTML = brandHtml;
  }

  function updateNavActive() {
    document.querySelectorAll('[data-route]').forEach(a => {
      const on = a.dataset.route === currentRoute;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  function mountShell() {
    if (shellMounted) return;
    shellMounted = true;
    const link = ([r, i, l]) => `<a class="nav${r === currentRoute ? ' on' : ''}" href="#${r}" data-route="${r}" title="${l}">${icon(i)}<span class="lbl">${l}</span></a>`;
    $('side').innerHTML = `<div class="brand"></div>${NAV_ITEMS.map(link).join('')}<span class="grow"></span><button class="nav" id="signout" type="button">${icon('out')}Sign out</button>`;
    $('bottom').innerHTML = NAV_ITEMS.map(link).join('');
    updateBrand();

    const handleNav = e => {
      const a = e.target.closest('[data-route]');
      if (!a) return;
      e.preventDefault();
      navigate(a.dataset.route);
    };
    $('side').addEventListener('click', handleNav);
    $('bottom').addEventListener('click', handleNav);
    $('signout').onclick = async () => {
      await sb.auth.signOut();
      showAuthGate();
    };
    loadSettings().then(() => updateBrand()).catch(() => {});
    loadProfile().catch(() => {});
  }

  async function navigate(route, pushHash = true) {
    if (!NAV_ITEMS.some(n => n[0] === route)) route = 'home';
    currentRoute = route;
    closeMenu();
    $('bbar').hidden = true;
    if (pushHash && location.hash !== '#' + route) {
      history.replaceState(null, '', '#' + route);
    }
    updateNavActive();
    const root = $('view-root');
    root.className = 'main';
    root.innerHTML = '';

    if (route === 'home') await renderHomeView(root);
    else if (route === 'library') await renderLibraryView(root);
    else if (route === 'stats') await renderStatsView(root);
    else if (route === 'notes') await renderNotesView(root);
    else if (route === 'ai') await renderAIView(root);
    else if (route === 'settings') await renderSettingsView(root);
  }

  /* ----- VIEW 1: HOME ----- */
  async function renderHomeView(root) {
    root.className = 'main home';
    const [S, P] = await Promise.all([loadSettings(), loadProfile()]);
    const W = S.home_widgets || { profile: true, stats: true, continue: true, shortcuts: true };

    root.innerHTML = `
      ${W.profile ? `<div class="hhead-wrap"><div class="banner home-banner" id="h-banner"></div>
        <div class="hhead"><div class="havatar" id="h-ava"></div>
          <div><h2 id="h-name">Hi</h2><p class="count" id="h-bio"></p></div></div></div>` : ''}
      ${W.stats ? `<div class="hstats" id="h-stats"></div>` : ''}
      ${W.continue ? `<section class="panel" id="h-continue-wrap" hidden><h3>Continue</h3><div id="h-continue" class="hrail"></div></section>` : ''}
      ${W.shortcuts ? `<section class="panel"><h3>Shortcuts</h3><div class="hgrid" id="h-short"></div></section>` : ''}
      ${!W.profile && !W.stats && !W.continue && !W.shortcuts ? `<section class="panel"><p class="hint">All Home widgets are turned off. Turn some back on in <a class="lnk" href="#settings" data-go="settings">Settings</a>.</p></section>` : ''}`;

    if (W.profile) {
      $('h-name').textContent = P.name ? `Hi, ${P.name}` : 'Hi';
      $('h-bio').innerHTML = `${P.bio ? esc(P.bio) : ''}${P.bio && P.handle ? ' · ' : ''}${P.handle ? '@' + esc(P.handle) : ''}`;
      $('h-ava').innerHTML = P.avatar ? `<img src="${esc(P.avatar)}" alt="">` : icon('lib', 24);
      if (P.banner) $('h-banner').style.backgroundImage = `url(${JSON.stringify(P.banner)})`;
    }

    if (W.shortcuts) {
      $('h-short').innerHTML = `
        <button type="button" class="hsc" data-go="add">${icon('plus')}<span>Add entry</span></button>
        <a class="hsc" href="#stats" data-go="stats">${icon('chart')}<span>Stats</span></a>
        <a class="hsc" href="#notes" data-go="notes">${icon('note')}<span>Notes</span></a>
        <a class="hsc" href="#ai" data-go="ai">${icon('spark')}<span>Ask AI</span></a>`;
      $('h-short').onclick = e => {
        const go = e.target.closest('[data-go]');
        if (!go) return;
        e.preventDefault();
        if (go.dataset.go === 'add') openEditor(null, refresh);
        else navigate(go.dataset.go);
      };
    }

    const cover = e => e.cover_url ? `<img src="${esc(e.cover_url)}" alt="" loading="lazy">` : `<div class="ph">${icon('image', 22)}</div>`;
    const paint = () => {
      if (currentRoute !== 'home') return;
      const all = state.entries;
      if (W.stats && $('h-stats')) {
        const n = k => all.filter(e => e.status === k).length;
        const rated = all.filter(e => e.rating);
        const avg = rated.length ? (rated.reduce((s, e) => s + e.rating, 0) / rated.length).toFixed(1) : '–';
        $('h-stats').innerHTML = [[all.length, 'Titles'], [n('ongoing'), 'In progress'], [n('completed'), 'Completed'], [avg, 'Avg rating']]
          .map(([v, l]) => `<div class="hstat"><b>${v}</b><span>${l}</span></div>`).join('');
      }
      if (W.continue && $('h-continue-wrap')) {
        const going = all.filter(e => e.status === 'ongoing').sort((a, b) => new Date(b.updated_at || 0) - new Date(a.updated_at || 0)).slice(0, 10);
        $('h-continue-wrap').hidden = !going.length;
        $('h-continue').innerHTML = going.map(e => `<button type="button" class="hcard" data-id="${esc(e.id)}">${cover(e)}<b>${esc(e.title)}</b><span>${e.progress}${e.total ? ' / ' + e.total : ' / ?'}</span></button>`).join('');
        $('h-continue').onclick = e => {
          const b = e.target.closest('[data-id]');
          if (b) openDetail(all.find(x => x.id === b.dataset.id), { onEdit: x => openEditor(x, refresh), onChange: refresh });
        };
      }
    };
    async function refresh() { await loadAll().catch(() => {}); paint(); }
    if (W.stats || W.continue) {
      if (state.entries.length) paint();
      await refresh();
    }
  }

  /* ----- VIEW 2: LIBRARY ----- */
  const LIB_SORTS = [
    { v: 'updated', l: 'Recently updated' },
    { v: 'rating', l: 'Highest rating' },
    { v: 'progress', l: 'Progress' },
    { v: 'title', l: 'Title (A to Z)' },
    { v: 'title_desc', l: 'Title (Z to A)' }
  ];
  const libSaved = (() => { try { return JSON.parse(localStorage.getItem('ml2_prefs')) || {}; } catch { return {}; } })();
  const libDefs = getCached();
  const libQ = { search: '', status: 'all', cat: 'all', sort: libSaved.sort || libDefs.default_sort || 'updated', view: libSaved.view || libDefs.default_view || 'grid' };
  const libSel = new Set();
  let libBatch = false, libLastRows = [];
  const libStore = () => localStorage.setItem('ml2_prefs', JSON.stringify({ sort: libQ.sort, view: libQ.view }));

  function libFiltered() {
    const s = libQ.search.trim().toLowerCase();
    const r = state.entries.filter(e => (libQ.status === 'all' || e.status === libQ.status) && (libQ.cat === 'all' || e.categories.includes(libQ.cat))
      && (!s || [e.title, ...e.alt, ...e.genres, ...e.tags].some(x => String(x).toLowerCase().includes(s))));
    const pct = e => e.total ? e.progress / e.total : (e.progress > 0 ? 0.0001 : -1);
    const by = {
      updated: (a, b) => new Date(b.updated_at || 0) - new Date(a.updated_at || 0),
      rating: (a, b) => (b.rating ?? -1) - (a.rating ?? -1) || a.title.localeCompare(b.title),
      progress: (a, b) => pct(b) - pct(a) || a.title.localeCompare(b.title),
      title: (a, b) => a.title.localeCompare(b.title),
      title_desc: (a, b) => b.title.localeCompare(a.title)
    };
    return r.sort(by[libQ.sort]);
  }

  function renderLibraryCards() {
    if (currentRoute !== 'library' || !$('items')) return;
    const all = state.entries, rows = libFiltered(), grid = $('items');
    libLastRows = rows;
    $('bbar').hidden = !libBatch;
    $('batch').innerHTML = icon('check', 16) + `<span class="lbl">${libBatch ? 'Done' : 'Select'}</span>`;
    $('b-count').textContent = `${libSel.size} selected`;
    $('b-edit').disabled = $('b-del').disabled = !libSel.size;
    $('b-all').textContent = rows.length && rows.every(e => libSel.has(e.id)) ? 'Clear' : 'Select all';

    grid.className = 'grid' + (libQ.view === 'list' ? ' list' : '');
    $('count').textContent = `${all.length} ${all.length === 1 ? 'title' : 'titles'}${rows.length !== all.length ? `, ${rows.length} shown` : ''}`;
    const n = k => all.filter(e => e.status === k).length;
    $('chips').innerHTML = [['all', 'All', all.length], ...Object.entries(STATUS).map(([k, l]) => [k, l, n(k)])]
      .map(([k, l, c]) => `<button type="button" class="chip${libQ.status === k ? ' on' : ''}" data-s="${k}" aria-pressed="${libQ.status === k}">${l}<em>${c}</em></button>`).join('');
    $('cat').innerHTML = `${icon('filter', 16)}<span>${libQ.cat === 'all' ? 'All formats' : esc(libQ.cat)}</span>${icon('chev', 16)}`;
    $('sort').innerHTML = `${icon('sort', 16)}<span>${LIB_SORTS.find(s => s.v === libQ.sort).l}</span>${icon('chev', 16)}`;
    $('v-grid').classList.toggle('on', libQ.view === 'grid');
    $('v-list').classList.toggle('on', libQ.view === 'list');

    if (!rows.length) {
      grid.innerHTML = all.length
        ? `<div class="empty"><h3>No matches</h3><p>Try a different search or clear the filters.</p><button class="btn ghost" type="button" data-clear>Clear filters</button></div>`
        : `<div class="empty"><h3>Your library is empty</h3><p>Add the first title you watched or read.</p><button class="btn primary" type="button" data-add>${icon('plus')}Add entry</button></div>`;
      return;
    }
    const cover = e => e.cover_url ? `<img src="${esc(e.cover_url)}" alt="" loading="lazy" decoding="async">` : `<div class="ph">${icon('image', 28)}</div>`;
    const chk = e => libBatch ? `<span class="chk${libSel.has(e.id) ? ' on' : ''}">${icon('check', 14)}</span>` : '';
    grid.innerHTML = rows.map(e => {
      const c = `style="--c:var(--s-${e.status})"`, pct = e.total ? Math.min(100, Math.round(e.progress / e.total * 100)) : 0;
      const showBar = e.progress > 0 || e.total;
      return `<button class="card${libSel.has(e.id) ? ' sel' : ''}" type="button" data-id="${esc(e.id)}" ${c} aria-label="${esc(e.title)}, ${STATUS[e.status]}${e.rating ? ', rated ' + e.rating + ' of 10' : ''}">
        <div class="cover">${cover(e)}${chk(e)}${e.rating ? `<span class="rt">${e.rating}</span>` : ''}<span class="pill">${STATUS[e.status]}</span></div>
        <div class="meta"><b>${esc(e.title)}</b>${showBar ? `<i class="prog${e.total ? '' : ' unk'}"><u style="width:${pct}%"></u></i>` : ''}</div>
        <span class="pill">${STATUS[e.status]}</span><span class="lr">${e.rating ? e.rating + ' / 10' : ''}</span></button>`;
    }).join('');
  }

  async function renderLibraryView(root) {
    root.innerHTML = `
      <div class="head">
        <div><h2>Library</h2><p class="count" id="count">Loading…</p></div>
        <div class="head-actions">
          <button class="icon-btn" id="more" type="button" aria-label="More actions" aria-haspopup="listbox">${icon('more')}</button>
          <button class="btn ghost" id="batch" type="button">${icon('check', 16)}<span class="lbl">Select</span></button>
          <button class="btn primary" id="add" type="button">${icon('plus', 16)}<span class="lbl">Add entry</span></button>
        </div>
      </div>
      <div class="tools">
        <div class="search"><span id="ico-search">${icon('search', 16)}</span><input id="search" type="search" placeholder="Search title, genre or tag" aria-label="Search library" autocomplete="off" value="${esc(libQ.search)}"></div>
        <button class="select tool" id="cat" type="button" aria-haspopup="listbox"></button>
        <button class="select tool" id="sort" type="button" aria-haspopup="listbox"></button>
        <div class="seg view" role="group" aria-label="View">
          <button type="button" id="v-grid" aria-label="Grid view">${icon('grid', 16)}</button>
          <button type="button" id="v-list" aria-label="List view">${icon('list', 16)}</button>
        </div>
      </div>
      <div class="chips" id="chips" role="group" aria-label="Filter by status"></div>
      <div id="items" class="grid"></div>`;

    const refresh = () => renderLibraryCards();
    const add = () => openEditor(null, refresh);

    let searchTimer;
    $('search').addEventListener('input', e => {
      const v = e.target.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => { libQ.search = v; refresh(); }, 180);
    });
    $('chips').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) { libQ.status = b.dataset.s; refresh(); } });
    $('cat').onclick = e => openMenu(e.currentTarget, [{ v: 'all', l: 'All formats' }, ...CATEGORIES.map(c => ({ v: c, l: c }))], libQ.cat, v => { libQ.cat = v; refresh(); });
    $('sort').onclick = e => openMenu(e.currentTarget, LIB_SORTS, libQ.sort, v => { libQ.sort = v; libStore(); refresh(); });
    $('v-grid').onclick = () => { libQ.view = 'grid'; libStore(); refresh(); };
    $('v-list').onclick = () => { libQ.view = 'list'; libStore(); refresh(); };
    $('items').addEventListener('click', e => {
      const c = e.target.closest('.card[data-id]');
      if (c && libBatch) {
        const id = c.dataset.id;
        libSel.has(id) ? libSel.delete(id) : libSel.add(id);
        refresh();
        return;
      }
      if (c) return openDetail(state.entries.find(x => x.id === c.dataset.id), { onEdit: x => openEditor(x, refresh), onChange: refresh });
      if (e.target.closest('[data-add]')) add();
      if (e.target.closest('[data-clear]')) { libQ.status = 'all'; libQ.cat = 'all'; libQ.search = ''; $('search').value = ''; refresh(); }
    });
    $('items').addEventListener('error', e => {
      if (e.target.tagName === 'IMG') e.target.replaceWith(Object.assign(document.createElement('div'), { className: 'ph', innerHTML: icon('image', 28) }));
    }, true);

    $('batch').onclick = () => { libBatch = !libBatch; if (!libBatch) libSel.clear(); refresh(); };
    $('b-all').onclick = () => { const all = libLastRows.every(e => libSel.has(e.id)); libLastRows.forEach(e => all ? libSel.delete(e.id) : libSel.add(e.id)); refresh(); };
    $('b-edit').onclick = () => openBatch(new Set(libSel), () => { libBatch = false; libSel.clear(); refresh(); });
    $('b-del').onclick = () => openBatch(new Set(libSel), () => { libBatch = false; libSel.clear(); refresh(); }, { del: true });
    $('add').onclick = add;
    $('more').onclick = e => openMenu(e.currentTarget, [{ v: 'clean', l: 'Clean up unused files' }, { v: 'reload', l: 'Reload library' }], null, v => v === 'clean' ? runStorageCleanup() : loadLib());

    if (!libListenersBound) {
      libListenersBound = true;
      addEventListener('keydown', e => {
        if (currentRoute !== 'library') return;
        if (e.key === 'Escape' && libBatch && !document.querySelector('.overlay,#menu')) { libBatch = false; libSel.clear(); refresh(); return; }
        const ae = document.activeElement;
        if (e.key === '/' && !/INPUT|TEXTAREA/.test(ae?.tagName || '') && !ae?.isContentEditable && !document.querySelector('.overlay')) {
          e.preventDefault();
          $('search')?.focus();
        }
      });
    }

    async function loadLib() {
      $('items').className = 'grid';
      $('items').innerHTML = Array(12).fill('<div class="card sk"><div class="cover"></div></div>').join('');
      try { await loadAll(); refresh(); }
      catch (err) {
        $('items').innerHTML = `<div class="empty"><h3>Could not load your library</h3><p>${esc(err.message)}</p><button class="btn ghost" type="button" id="retry">Try again</button></div>`;
        $('retry').onclick = loadLib;
        $('count').textContent = '';
      }
    }

    if (state.entries.length) refresh();
    else await loadLib();
  }

  async function runStorageCleanup() {
    toast('Checking storage…');
    try {
      const o = await findOrphans();
      if (!o.length) return toast('Storage is already clean');
      const mb = (o.reduce((s, f) => s + f.size, 0) / 1048576).toFixed(1);
      const m = openModal(`<div class="m-head"><h3>Clean up storage</h3></div><div class="m-body"><p>${o.length} file${o.length > 1 ? 's' : ''} (${mb} MB) are not used by any entry, note or profile.</p><p class="hint">Only unused files are removed.</p></div>
        <div class="m-foot"><button type="button" class="btn ghost" data-x>Cancel</button><button type="button" class="btn danger" id="go">Delete ${o.length} file${o.length > 1 ? 's' : ''}</button></div>`, { size: 'sm' });
      m.el.querySelector('#go').onclick = async ev => {
        ev.currentTarget.disabled = true;
        try { await removePaths(o.map(f => f.path)); toast(`Freed ${mb} MB`); m.close(); }
        catch (err) { toast(err.message, 'error'); ev.currentTarget.disabled = false; }
      };
    } catch (err) { toast(err.message, 'error'); }
  }

  /* ----- VIEW 3: STATS ----- */
  async function renderStatsView(root) {
    root.innerHTML = `
      <div class="head"><div><h2>Stats</h2><p class="count" id="count">Loading…</p></div></div>
      <div class="chips" id="chips" role="group" aria-label="Filter by format"></div>
      <div id="dash" class="dash"></div>`;

    let DUR = {}, statsCat = 'all';
    const COL = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)', 'var(--c6)'];
    const SCOL = { completed: 'var(--s-completed)', ongoing: 'var(--s-ongoing)', planned: 'var(--s-planned)', on_hold: 'var(--s-on_hold)', dropped: 'var(--s-dropped)' };
    const n0 = n => Number(n).toLocaleString();
    const avgOf = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
    const one = v => v == null ? '–' : v.toFixed(1);

    function group(rows, keys) {
      const m = new Map();
      rows.forEach(e => keys(e).forEach(k => { const g = m.get(k) || { n: 0, r: [] }; g.n++; if (e.rating) g.r.push(e.rating); m.set(k, g); }));
      return [...m].map(([k, g]) => ({ k, n: g.n, avg: avgOf(g.r) })).sort((a, b) => b.n - a.n || a.k.localeCompare(b.k));
    }
    const cover = e => e.cover_url ? `<img src="${esc(e.cover_url)}" alt="" loading="lazy" decoding="async">` : `<div class="ph">${icon('image', 26)}</div>`;
    const hrows = (list, max, color) => list.map(g => `<div class="hrow" data-tip="${esc(g.k)}: ${g.n}${g.avg != null ? ', avg ' + one(g.avg) : ''}"><span class="nm">${esc(g.k)}</span><span class="tr"><i style="--w:${Math.max(3, g.n / max * 100)}%;--c:${color || 'var(--c2)'}"></i></span><span class="vl"><b>${g.n}</b>${g.avg != null ? ' · ' + one(g.avg) : ''}</span></div>`).join('');

    function donut(list) {
      const R = 54, C = 2 * Math.PI * R, tot = list.reduce((s, g) => s + g.n, 0); let off = 0;
      const arcs = list.map((g, i) => { const len = g.n / tot * C, s = `<circle cx="75" cy="75" r="${R}" style="stroke:${COL[i % COL.length]}" stroke-dasharray="${Math.max(0, len - 2)} ${C - Math.max(0, len - 2)}" stroke-dashoffset="${-off}" data-tip="${esc(g.k)}: ${g.n}"></circle>`; off += len; return s; }).join('');
      const legend = list.map((g, i) => `<div class="dotrow" style="--c:${COL[i % COL.length]}"><span class="nm">${esc(g.k)}</span><span class="vl">${g.n}${g.avg != null ? ' · ' + one(g.avg) : ''}</span></div>`).join('');
      return `<div class="donut"><div class="mid"><svg viewBox="0 0 150 150" aria-hidden="true"><circle cx="75" cy="75" r="${R}" stroke="var(--surface-2)"></circle>${arcs}</svg><div><b>${tot}</b><span>titles</span></div></div><div>${legend}</div></div>`;
    }

    function paintStats() {
      if (currentRoute !== 'stats' || !$('dash')) return;
      const all = state.entries, rows = statsCat === 'all' ? all : all.filter(e => e.categories.includes(statsCat));
      $('count').textContent = `${rows.length} ${rows.length === 1 ? 'title' : 'titles'}${statsCat === 'all' ? '' : ' in ' + statsCat}`;
      const cats = group(all, e => e.categories);
      $('chips').innerHTML = [['all', 'All', all.length], ...cats.map(c => [c.k, c.k, c.n])].map(([k, l, c]) => `<button type="button" class="chip${statsCat === k ? ' on' : ''}" data-c="${esc(k)}" aria-pressed="${statsCat === k}">${esc(l)}<em>${c}</em></button>`).join('');
      if (!rows.length) { $('dash').innerHTML = `<div class="panel"><div class="pe">Nothing to chart yet. Add a few titles in the Library first.</div></div>`; return; }

      const rated = rows.filter(e => e.rating), avg = avgOf(rated.map(e => e.rating));
      const done = rows.filter(e => e.status === 'completed').length, rew = rows.reduce((s, e) => s + e.rewatch, 0);
      const dist = Array(10).fill(0); rated.forEach(e => dist[Math.min(9, Math.max(0, Math.round(e.rating) - 1))]++);
      const dmax = Math.max(1, ...dist);
      const units = {}; rows.forEach(e => { const u = (e.unit || 'Episode') + 's'; units[u] = (units[u] || 0) + e.progress; });
      const unitTxt = Object.entries(units).filter(([, v]) => v).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([u, v]) => `${n0(v)} ${u.toLowerCase()}`).join(', ') || 'No progress logged';
      const byStatus = Object.keys(STATUS).map(k => ({ k, n: rows.filter(e => e.status === k).length })).filter(s => s.n);
      const genres = group(rows, e => e.genres).slice(0, 10), gmax = Math.max(1, ...genres.map(g => g.n));
      const fmts = group(rows, e => e.categories);
      const top = [...rated].sort((a, b) => b.rating - a.rating || b.rewatch - a.rewatch || a.title.localeCompare(b.title)).slice(0, 10);
      const ongoing = rows.filter(e => e.status === 'ongoing').slice(0, 6);
      const allParts = rows.flatMap(e => e.tracks.map(t => ({ ...t, _title: e.title })));
      const minutes = allParts.reduce((s, t) => s + (Number(t.progress) || 0) * (DUR[t.category] || 20), 0);
      const timeTxt = minutes >= 60 ? `${Math.round(minutes / 60)} h` : `${Math.round(minutes)} min`;
      const withUnits = allParts.filter(t => total(t.total_units));
      const mostUnits = withUnits.length ? withUnits.reduce((a, b) => (total(b.total_units) > total(a.total_units) ? b : a)) : null;
      const leastUnits = withUnits.length ? withUnits.reduce((a, b) => (total(b.total_units) < total(a.total_units) ? b : a)) : null;
      const allGroups = rows.flatMap(e => (e.meta.rating_groups || []).filter(g => (g.units || []).length).map(g => ({ ...g, _title: e.title, _avg: avgOf(g.units.map(u => +u.score)) })));
      const bestGroup = allGroups.length ? allGroups.reduce((a, b) => (b._avg > a._avg ? b : a)) : null;
      const worstGroup = allGroups.length ? allGroups.reduce((a, b) => (b._avg < a._avg ? b : a)) : null;
      let streak = { n: 0, title: '', group: '' };
      allGroups.forEach(g => { let run = 0, best = 0; [...g.units].sort((a, b) => a.num - b.num).forEach(u => { run = u.score >= 9.5 ? run + 1 : 0; best = Math.max(best, run); }); if (best > streak.n) streak = { n: best, title: g._title, group: g.name || 'Season 1' }; });

      const fin = rows.flatMap(e => e.tracks).map(t => String(t.finish_date || '')).filter(d => /^\d{4}-\d{2}/.test(d));
      const now = new Date(), months = Array.from({ length: 12 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1); return { k: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'), l: d.toLocaleString('en', { month: 'short' }), n: 0 }; });
      fin.forEach(d => { const m = months.find(x => x.k === d.slice(0, 7)); if (m) m.n++; });
      const mmax = Math.max(1, ...months.map(m => m.n));

      $('dash').classList.remove('in');
      $('dash').innerHTML = `
      <div class="kpis">
        <div class="kpi"><span>Titles</span><b>${n0(rows.length)}</b><small>${rated.length} rated</small></div>
        <div class="kpi"><span>Completed</span><b>${Math.round(done / rows.length * 100)}%</b><small>${done} of ${rows.length}</small></div>
        <div class="kpi"><span>Average rating</span><b>${one(avg)}</b><small>out of 10</small></div>
        <div class="kpi"><span>Rewatches and rereads</span><b>${n0(rew)}</b><small>in total</small></div>
        <div class="kpi"><span>Logged progress</span><b style="font-size:20px;line-height:1.5">${esc(unitTxt)}</b><small>across all entries</small></div>
      </div>
      <section class="panel"><h3>Finished per month</h3><p class="sub">${fin.length ? `Last 12 months, from ${fin.length} entries with a finish date.` : 'No finish dates yet. Fill in "Finished" when you edit an entry and this chart builds itself.'}</p>
        <div class="vbars" style="grid-template-columns:repeat(12,1fr)">${months.map(m => `<div class="vb" data-tip="${m.n} finished in ${m.l} ${m.k.slice(0, 4)}"><em>${m.n || ''}</em><i style="--h:${m.n / mmax * 140}px"></i><b>${m.l}</b></div>`).join('')}</div></section>
      <section class="panel w7"><h3>Rating distribution</h3><p class="sub">${rated.length ? 'How many titles got each score.' : 'No ratings yet.'}</p>
        <div class="vbars">${dist.map((c, i) => `<div class="vb" data-tip="${c} title${c === 1 ? '' : 's'} rated ${i + 1}"><em>${c || ''}</em><i style="--h:${c / dmax * 140}px"></i><b>${i + 1}</b></div>`).join('')}</div></section>
      <section class="panel w5"><h3>Formats</h3><p class="sub">Titles per format, with average rating.</p>${donut(fmts)}</section>
      <section class="panel w7"><h3>Top genres</h3><p class="sub">Count of titles, then average rating.</p>${genres.length ? hrows(genres, gmax) : '<div class="pe">No genres on these entries yet.</div>'}</section>
      <section class="panel w5"><h3>Status</h3><p class="sub">Where everything stands.</p>
        <div class="stack">${byStatus.map(s => `<i style="--c:${SCOL[s.k]};flex:${s.n}" data-tip="${STATUS[s.k]}: ${s.n}"></i>`).join('')}</div>
        ${byStatus.map(s => `<div class="dotrow" style="--c:${SCOL[s.k]}"><span class="nm">${STATUS[s.k]}</span><span class="vl">${s.n}</span></div>`).join('')}
        ${ongoing.length ? `<div class="ongoing"><h4>In progress</h4>${ongoing.map(e => `<div class="og" style="--c:var(--s-ongoing)"><span class="nm">${esc(e.title)}</span><span class="vl">${e.progress}${e.total ? ' / ' + e.total : ''}</span>${e.total ? `<i class="prog"><u style="width:${Math.min(100, e.progress / e.total * 100)}%"></u></i>` : ''}</div>`).join('')}</div>` : ''}</section>
      <section class="panel"><h3>Highlights</h3><p class="sub">Across every part in your library.</p>
        <div class="hl-grid">
          <div class="hl"><span>Time spent</span><b>${esc(timeTxt)}</b><small>estimated from category durations</small></div>
          ${mostUnits ? `<div class="hl"><span>Longest part</span><b>${total(mostUnits.total_units)} ${(mostUnits.unit_label || 'unit').toLowerCase()}s</b><small>${esc(mostUnits._title)}${mostUnits.name ? ' · ' + esc(mostUnits.name) : ''}</small></div>` : ''}
          ${leastUnits && leastUnits !== mostUnits ? `<div class="hl"><span>Shortest part</span><b>${total(leastUnits.total_units)} ${(leastUnits.unit_label || 'unit').toLowerCase()}s</b><small>${esc(leastUnits._title)}${leastUnits.name ? ' · ' + esc(leastUnits.name) : ''}</small></div>` : ''}
          ${bestGroup ? `<div class="hl"><span>Best-rated graph</span><b>${bestGroup._avg.toFixed(2)}</b><small>${esc(bestGroup._title)} · ${esc(bestGroup.name || 'Season 1')}</small></div>` : ''}
          ${worstGroup && worstGroup !== bestGroup ? `<div class="hl"><span>Lowest-rated graph</span><b>${worstGroup._avg.toFixed(2)}</b><small>${esc(worstGroup._title)} · ${esc(worstGroup.name || 'Season 1')}</small></div>` : ''}
          ${streak.n >= 2 ? `<div class="hl"><span>Best 9.5+ streak</span><b>${streak.n} in a row</b><small>${esc(streak.title)} · ${esc(streak.group)}</small></div>` : ''}
        </div></section>
      ${top.length ? `<section class="panel"><h3>Highest rated</h3><p class="sub">Your top ${top.length}.</p><div class="rail">${top.map(e => `<div class="card"><div class="cover">${cover(e)}<span class="rt">${e.rating}</span></div><div class="meta"><b>${esc(e.title)}</b><span>${esc(e.category)}</span></div></div>`).join('')}</div></section>` : ''}`;
      requestAnimationFrame(() => requestAnimationFrame(() => $('dash')?.classList.add('in')));
    }

    $('chips').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) { statsCat = b.dataset.c; paintStats(); } });
    try {
      DUR = (await loadProfile()).formatDurations || {};
      if (!state.entries.length) await loadAll();
      paintStats();
    } catch (err) {
      if ($('dash')) $('dash').innerHTML = `<div class="panel"><div class="pe">Could not load stats: ${esc(err.message)}</div></div>`;
      if ($('count')) $('count').textContent = '';
    }
  }

  /* ----- VIEW 4: NOTES ----- */
  async function renderNotesView(root) {
    root.className = 'main notes';
    root.innerHTML = `
      <div class="head"><div><h2>Notes</h2><p class="count" id="count">Loading…</p></div><div class="head-actions"><button class="btn primary" id="new" type="button">${icon('plus')}New note</button></div></div>
      <div class="tools"><div class="search"><span id="ico-search">${icon('search', 16)}</span><input id="search" type="search" placeholder="Search notes" aria-label="Search notes" autocomplete="off"></div></div>
      <div class="chips" id="chips" role="group" aria-label="Filter by category"></div>
      <div id="list" class="nlist"></div>`;

    const META = /^<!--ML_NOTE_META:(.*?)-->\s*([\s\S]*)$/;
    function parseNote(raw) {
      const s = String(raw || ''), m = s.match(META);
      if (m) { try { const j = JSON.parse(m[1]); return { category: j.category || 'Journal', tags: Array.isArray(j.tags) ? j.tags : [], html: m[2] || '' }; } catch {} }
      return { category: 'Journal', tags: [], html: s };
    }
    const packNote = (category, tags, html) => `<!--ML_NOTE_META:${JSON.stringify({ category: category || 'Journal', tags })}-->${html}`;

    const ALLOW = { P: [], BR: [], B: [], STRONG: [], I: [], EM: [], U: [], S: [], H1: [], H2: [], H3: [], UL: [], OL: [], LI: [], BLOCKQUOTE: [], CODE: [], PRE: [], HR: [], DIV: [], SPAN: ['class', 'data-media-id', 'data-open-graph', 'contenteditable'], A: ['href'], IMG: ['src', 'alt'] };
    const DROP = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'LINK', 'META', 'SVG', 'MATH', 'FORM', 'INPUT', 'TEXTAREA', 'BUTTON', 'BASE', 'NOSCRIPT', 'TEMPLATE']);
    function cleanHtml(html) {
      const doc = new DOMParser().parseFromString('<body>' + html + '</body>', 'text/html');
      const walk = node => [...node.childNodes].forEach(ch => {
        if (ch.nodeType === 3) return;
        if (ch.nodeType !== 1) return ch.remove();
        const tag = ch.tagName;
        if (DROP.has(tag)) return ch.remove();
        if (!(tag in ALLOW)) { walk(ch); return ch.replaceWith(...ch.childNodes); }
        [...ch.attributes].forEach(a => { if (!ALLOW[tag].includes(a.name)) ch.removeAttribute(a.name); });
        if (tag === 'A') { const h = ch.getAttribute('href') || ''; if (/^(https?:|mailto:)/i.test(h)) { ch.target = '_blank'; ch.rel = 'noopener noreferrer'; } else ch.removeAttribute('href'); }
        if (tag === 'IMG' && !/^https:\/\//i.test(ch.getAttribute('src') || '')) return ch.remove();
        if (tag === 'SPAN' && !/^note-tag-chip( is-graph)?$/.test(ch.getAttribute('class') || '')) { ch.removeAttribute('class'); ch.removeAttribute('data-media-id'); ch.removeAttribute('contenteditable'); }
        walk(ch);
      });
      walk(doc.body);
      return doc.body.innerHTML;
    }
    const noteText = html => (new DOMParser().parseFromString(html, 'text/html').body.textContent || '').replace(/\s+/g, ' ').trim();
    const noteImgs = html => [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('img')].map(i => i.getAttribute('src')).filter(Boolean);

    let notes = [], cat = 'all', tag = null, q = '';
    const normNote = r => ({ ...r, ...parseNote(r.content) });
    async function loadNotes() {
      const { data, error } = await sb.from('notes').select('*').order('created_at', { ascending: false });
      if (error) { if ($('list')) $('list').innerHTML = `<div class="empty"><h3>Could not load notes</h3><p>${esc(error.message)}</p></div>`; return; }
      notes = (data || []).map(normNote);
      paintNotes();
    }
    const ago = d => { const s = (Date.now() - new Date(d)) / 1000; if (s < 3600) return Math.max(1, Math.round(s / 60)) + ' min ago'; if (s < 86400) return Math.round(s / 3600) + ' h ago'; if (s < 2592000) return Math.round(s / 86400) + ' d ago'; return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); };

    function paintNotes() {
      if (currentRoute !== 'notes' || !$('list')) return;
      const cats = [...new Set(notes.map(n => n.category))];
      $('chips').innerHTML = [['all', 'All', notes.length], ...cats.map(c => [c, c, notes.filter(n => n.category === c).length])].map(([k, l, c]) => `<button type="button" class="chip${cat === k ? ' on' : ''}" data-c="${esc(k)}" aria-pressed="${cat === k}">${esc(l)}<em>${c}</em></button>`).join('') + (tag ? `<button type="button" class="chip on" data-t="">Tag: ${esc(tag)} ×</button>` : '');
      const s = q.trim().toLowerCase();
      const rows = notes.filter(n => (cat === 'all' || n.category === cat) && (!tag || n.tags.includes(tag)) && (!s || (noteText(n.html) + ' ' + n.tags.join(' ')).toLowerCase().includes(s)));
      $('count').textContent = `${notes.length} ${notes.length === 1 ? 'note' : 'notes'}${rows.length !== notes.length ? `, ${rows.length} shown` : ''}`;
      $('list').innerHTML = rows.length ? rows.map(n => { const im = noteImgs(n.html)[0]; return `<button type="button" class="ncard" data-id="${esc(n.id)}"><p>${esc(noteText(n.html).slice(0, 320)) || '(image only)'}</p>${im ? `<img src="${esc(im)}" alt="" loading="lazy">` : ''}<span class="nmeta"><span>${esc(n.category)}</span>${n.tags.map(t => `<span class="tg">${esc(t)}</span>`).join('')}<span>${ago(n.updated_at || n.created_at)}</span></span></button>`; }).join('')
        : `<div class="empty"><h3>${notes.length ? 'No matches' : 'No notes yet'}</h3><p>${notes.length ? 'Try a different search or filter.' : 'Write down thoughts, theories or quotes about what you watch and read.'}</p></div>`;
    }

    $('chips').onclick = e => { const c = e.target.closest('[data-c]'), t = e.target.closest('[data-t]'); if (c) cat = c.dataset.c; else if (t) tag = null; else return; paintNotes(); };
    $('search').oninput = e => { q = e.target.value; paintNotes(); };
    $('list').onclick = e => { const c = e.target.closest('.ncard'); if (c) editNote(notes.find(n => n.id === c.dataset.id)); };
    $('new').onclick = () => editNote(null);

    function editNote(note) {
      const created = new Set(); let saved = false;
      const cats = [...new Set(['Journal', 'Review', 'Theory', 'Idea', 'Quote', ...notes.map(n => n.category)])];
      const m = openModal(`<form id="nf" novalidate><div class="m-head"><h3>${note ? 'Edit note' : 'New note'}</h3><button type="button" class="icon-btn" data-x aria-label="Close">${icon('x')}</button></div>
        <div class="m-body"><div class="row2"><label class="field"><span>Category</span><input id="n-cat" maxlength="30" autocomplete="off"></label><label class="field"><span>Tags</span><input id="n-tags" placeholder="comma, separated" autocomplete="off"></label></div>
        <div class="sugg">${cats.slice(0, 8).map(c => `<button type="button" class="chip" data-sc="${esc(c)}">${esc(c)}</button>`).join('')}</div><div style="height:14px"></div>
        <div class="tb" id="tb"><button type="button" data-c="bold" aria-label="Bold"><b>B</b></button><button type="button" data-c="italic" aria-label="Italic"><i>I</i></button><button type="button" data-c="underline" aria-label="Underline"><u>U</u></button><button type="button" data-c="h" aria-label="Heading">H</button><button type="button" data-c="insertUnorderedList" aria-label="Bullet list">${icon('list', 16)}</button><button type="button" data-c="insertOrderedList" aria-label="Numbered list">1.</button><button type="button" data-c="quote" aria-label="Quote">“</button><button type="button" data-c="link" aria-label="Link">${icon('link', 16)}</button><button type="button" data-c="image" aria-label="Insert image">${icon('image', 16)}</button><button type="button" data-c="mention" aria-label="Mention a title">@</button></div>
        <div class="rich" id="rich" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Note body" data-ph="Write something…"></div><input type="file" id="n-file" accept="image/*" hidden></div>
        <div class="m-foot" id="foot"></div></form>`);
      const qel = s => m.el.querySelector(s), rich = qel('#rich');
      qel('#n-cat').value = note?.category || 'Journal';
      qel('#n-tags').value = (note?.tags || []).join(', ');
      rich.innerHTML = cleanHtml(note?.html || '');
      m.el.querySelector('.sugg').onclick = e => { const b = e.target.closest('[data-sc]'); if (b) qel('#n-cat').value = b.dataset.sc; };
      const exec = (c, v) => { rich.focus(); document.execCommand(c, false, v); };
      qel('#tb').addEventListener('mousedown', e => e.preventDefault());
      qel('#tb').onclick = () => {};
      qel('#tb').addEventListener('click', e => {
        const b = e.target.closest('[data-c]'); if (!b) return; const c = b.dataset.c;
        if (c === 'h') exec('formatBlock', document.queryCommandValue('formatBlock').toLowerCase() === 'h3' ? 'p' : 'h3');
        else if (c === 'quote') exec('formatBlock', document.queryCommandValue('formatBlock').toLowerCase() === 'blockquote' ? 'p' : 'blockquote');
        else if (c === 'link') askUrl(u => exec('createLink', u));
        else if (c === 'image') qel('#n-file').click();
        else if (c === 'mention') mentionTitle(html => exec('insertHTML', html));
        else exec(c);
      });
      qel('#n-file').onchange = async e => {
        const f = e.target.files[0]; e.target.value = ''; if (!f) return; toast('Uploading image…');
        try { const url = await uploadFile(await fitImage(f, [1200, 1200]), 'notes'); created.add(url); exec('insertHTML', `<img src="${esc(url)}" alt=""><br>`); }
        catch (err) { toast(err.message || 'Upload failed', 'error'); }
      };
      const normal = () => {
        qel('#foot').innerHTML = `${note ? `<button type="button" class="btn danger" id="del">${icon('trash', 16)}Delete</button>` : ''}<span class="grow"></span><button type="button" class="btn ghost" id="cx">Cancel</button><button type="submit" class="btn primary" id="save">Save note</button>`;
        qel('#cx').onclick = m.close;
        qel('#del')?.addEventListener('click', () => {
          qel('#foot').innerHTML = `<div class="confirm"><p>Delete this note and its images?</p><button type="button" class="btn ghost" id="no">Keep</button><button type="button" class="btn danger" id="yes">Delete</button></div>`;
          qel('#no').onclick = normal;
          qel('#yes').onclick = async () => {
            try {
              const { error } = await sb.from('notes').delete().eq('id', note.id);
              if (error) throw error;
              for (const u of noteImgs(note.html)) await removeUrl(u).catch(() => {});
              saved = true; toast('Note deleted'); m.close(); loadNotes();
            } catch (err) { toast(err.message, 'error'); normal(); }
          };
        });
      };
      normal();
      qel('#nf').onsubmit = async e => {
        e.preventDefault(); const body = cleanHtml(rich.innerHTML).trim();
        if (!noteText(body) && !body.includes('<img')) return toast('Write something or add an image first', 'error');
        const category = qel('#n-cat').value.trim() || 'Journal', tags = [...new Set(qel('#n-tags').value.split(',').map(s => s.trim()).filter(Boolean))];
        const btn = qel('#save'); btn.disabled = true; btn.textContent = 'Saving…'; const content = packNote(category, tags, body);
        try {
          let r = note ? await sb.from('notes').update({ content, updated_at: new Date().toISOString() }).eq('id', note.id) : await sb.from('notes').insert([{ content }]);
          if (r.error && /updated_at/.test(r.error.message) && note) r = await sb.from('notes').update({ content }).eq('id', note.id);
          if (r.error) throw r.error;
          const keep = new Set(noteImgs(body));
          for (const u of noteImgs(note?.html || '')) if (!keep.has(u)) await removeUrl(u).catch(() => {});
          saved = true; toast('Note saved'); m.close(); loadNotes();
        } catch (err) { toast(err.message || 'Could not save', 'error'); btn.disabled = false; btn.textContent = 'Save note'; }
      };
      new MutationObserver((_, o) => {
        if (!document.body.contains(m.el)) {
          o.disconnect();
          if (!saved) created.forEach(u => removeUrl(u).catch(() => {}));
        }
      }).observe(document.body, { childList: true, subtree: true });
    }

    function askUrl(done) {
      const m = openModal(`<div class="m-head"><h3>Add link</h3></div><div class="m-body"><input id="u" placeholder="https://" inputmode="url" autocomplete="off" autofocus aria-label="Link address"></div><div class="m-foot"><button type="button" class="btn ghost" data-x>Cancel</button><button type="button" class="btn primary" id="ok">Add</button></div>`, { size: 'sm' });
      m.el.querySelector('#ok').onclick = () => {
        const v = m.el.querySelector('#u').value.trim();
        if (!/^https?:\/\//i.test(v)) return toast('Link must start with http:// or https://', 'error');
        m.close(); setTimeout(() => done(v), 200);
      };
    }

    async function mentionTitle(done) {
      if (!state.entries.length) await loadAll().catch(() => {});
      const m = openModal(`<div class="m-head"><h3>Mention a title</h3><button type="button" class="icon-btn" data-x aria-label="Close">${icon('x')}</button></div><div class="m-body"><input id="mq" placeholder="Search your library" autocomplete="off" autofocus aria-label="Search library"><div class="rlist" id="mr"></div></div>`, { size: 'sm' });
      const out = m.el.querySelector('#mr'), inp = m.el.querySelector('#mq'); let hits = [];
      const paint = () => {
        const s = inp.value.trim().toLowerCase();
        hits = state.entries.filter(e => !s || e.title.toLowerCase().includes(s)).slice(0, 8);
        out.innerHTML = hits.length ? hits.map((e, i) => `<button type="button" class="res" data-i="${i}">${e.cover_url ? `<img src="${esc(e.cover_url)}" alt="" loading="lazy">` : `<div class="ph">${icon('image', 18)}</div>`}<div><b>${esc(e.title)}</b><span>${esc(e.category)}</span></div></button>`).join('') : '<p class="hint">No matches.</p>';
      };
      inp.oninput = paint; paint();
      out.onclick = e => {
        const b = e.target.closest('[data-i]'); if (!b) return;
        const it = hits[+b.dataset.i];
        m.close();
        setTimeout(() => done(`<span class="note-tag-chip" contenteditable="false" data-media-id="${esc(it.id)}" data-open-graph="0">@${esc(it.title)}</span>&nbsp;`), 200);
      };
    }

    if (!state.entries.length) await loadAll().catch(() => {});
    await loadNotes();
  }

  /* ----- VIEW 5: ASK AI ----- */
  async function renderAIView(root) {
    root.className = 'main ai';
    root.innerHTML = `
      <div class="head"><div><h2>Ask AI</h2><p class="count" id="meter">Your library, in plain language.</p></div></div>
      <div class="chat" id="chat" aria-live="polite"></div>
      <div class="composer">
        <div class="quick" id="quick"></div>
        <div class="cbar">
          <button class="select tool" id="model" type="button" aria-haspopup="listbox"></button>
          <textarea id="q" rows="1" placeholder="Ask about your library" aria-label="Message"></textarea>
          <button class="btn primary" id="send" type="button" aria-label="Send"></button>
        </div>
      </div>`;

    const S = await loadSettings();
    if (!state.entries.length) await loadAll().catch(() => {});
    const all = state.entries;
    let deep = false, busy = false;
    const hist = [];
    const SYS = "You are a concise assistant for the user's personal media library (anime, manga, movies, novels). Use ONLY the library data given; if something is not in it, say so. When recommending, suggest titles that are not already in the library unless asked about the planned list. Reply in the user's language, short and specific.";
    const fmt = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
    const avg = a => a.length ? (a.reduce((s, x) => s + x, 0) / a.length).toFixed(1) : '-';
    const line = e => `${e.title}|${e.category}|${e.status}|${e.rating ?? '-'}|${e.genres.slice(0, 3).join('/')}`;
    const count = f => { const m = {}; all.forEach(e => { const k = f(e); m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
    const genres = () => { const m = new Map(); all.forEach(e => e.genres.forEach(g => { const x = m.get(g) || { n: 0, r: [] }; x.n++; if (e.rating) x.r.push(e.rating); m.set(g, x); })); return [...m].map(([k, v]) => ({ k, n: v.n, a: avg(v.r) })).sort((a, b) => b.n - a.n); };
    const rated = () => all.filter(e => e.rating).sort((a, b) => b.rating - a.rating || a.title.localeCompare(b.title));

    const summary = () => `Library: ${all.length} titles. Status: ${count(e => e.status).map(([k, v]) => `${k} ${v}`).join(', ')}. Formats: ${count(e => e.category).map(([k, v]) => `${k} ${v}`).join(', ')}. Average rating ${avg(all.filter(e => e.rating).map(e => e.rating))}. Top genres: ${genres().slice(0, 8).map(g => `${g.k} (${g.n}, avg ${g.a})`).join(', ')}. Line format: title|format|status|rating|genres.`;
    function context(q) {
      const out = [summary()], words = [...new Set(q.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || [])];
      const hits = all.map(e => ({ e, s: words.filter(w => [e.title, ...e.alt, ...e.genres, ...e.tags].join(' ').toLowerCase().includes(w)).length })).filter(x => x.s).sort((a, b) => b.s - a.s).slice(0, 12).map(x => x.e);
      if (hits.length) out.push('Matching entries:\n' + hits.map(line).join('\n'));
      if (/recommend|suggest|rekomen|saran|tonton|nonton|baca|next|selanjutnya|mirip|similar|taste|selera/i.test(q)) {
        out.push('Top rated:\n' + rated().slice(0, 15).map(line).join('\n'));
        out.push('Planned:\n' + all.filter(e => e.status === 'planned').slice(0, 15).map(line).join('\n'));
      }
      return out.join('\n\n');
    }

    const LOCAL = {
      'Library summary': () => `**${all.length} titles**\n${count(e => e.status).map(([k, v]) => `${STATUS[k]}: ${v}`).join('\n')}\n\nAverage rating: **${avg(all.filter(e => e.rating).map(e => e.rating))}**`,
      'Top genres': () => genres().slice(0, 8).map((g, i) => `${i + 1}. **${g.k}**, ${g.n} titles, avg ${g.a}`).join('\n') || 'No genres yet.',
      'Highest rated': () => rated().slice(0, 10).map((e, i) => `${i + 1}. **${e.title}**, ${e.rating}/10 (${e.category})`).join('\n') || 'No ratings yet.',
      'Planned list': () => all.filter(e => e.status === 'planned').slice(0, 20).map(e => `• ${e.title} (${e.category})`).join('\n') || 'Nothing planned.'
    };
    const ASK = ['What should I watch next?', 'Describe my taste'];
    $('quick').innerHTML = Object.keys(LOCAL).map(k => `<button type="button" class="chip loc" data-l="${esc(k)}">${k}</button>`).join('') + ASK.map(k => `<button type="button" class="chip" data-a="${esc(k)}">${k}</button>`).join('');
    $('send').innerHTML = icon('chev', 18).replace('M6 9l6 6 6-6', 'M12 19V5M5 12l7-7 7 7');
    const mlabel = () => { $('model').innerHTML = `<span>${deep ? 'Deep' : 'Fast'}</span>${icon('chev', 16)}`; };
    mlabel();
    $('model').onclick = e => openMenu(e.currentTarget, [{ v: 'fast', l: 'Fast, saves tokens' }, { v: 'deep', l: 'Deep, smarter but uses more' }], deep ? 'deep' : 'fast', v => { deep = v === 'deep'; mlabel(); });

    const chat = $('chat');
    const add = (cls, html) => {
      chat.querySelector('.empty-ai')?.remove();
      const m = document.createElement('div');
      m.className = 'msg ' + cls;
      m.innerHTML = html;
      chat.append(m);
      chat.scrollTop = chat.scrollHeight;
      return m;
    };
    chat.innerHTML = `<div class="empty-ai"><h3>Ask about your library</h3><p>${S.groq_key ? 'Questions are answered with a small summary of your data, not the whole database, so tokens last longer.' : 'Add your Groq key in <a href="#settings" id="ai-set-lnk" style="text-decoration:underline">Settings</a> to ask free-form questions. The dotted chips below already work without it.'}</p></div>`;
    $('ai-set-lnk')?.addEventListener('click', e => { e.preventDefault(); navigate('settings'); });

    async function callGroq(model, q) {
      return fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + S.groq_key },
        body: JSON.stringify({ model, max_tokens: 500, temperature: 0.6, messages: [{ role: 'system', content: SYS + '\n\n' + context(q) }, ...hist.slice(-6), { role: 'user', content: q }] })
      });
    }

    async function ask(q) {
      if (busy || !q.trim()) return;
      if (!S.groq_key) return toast('Add your Groq key in Settings first', 'error');
      busy = true;
      add('u', fmt(q));
      const w = add('a', '<span class="dots"><i></i><i></i><i></i></span>');
      $('q').value = '';
      $('q').style.height = '';
      try {
        let model = deep ? S.model_deep : S.model_fast, note = '', res = await callGroq(model, q);
        if (res.status === 429 && deep) { model = S.model_fast; note = 'The deep model hit its limit, so the fast model answered.'; res = await callGroq(model, q); }
        const meta = res.headers.get('x-ratelimit-remaining-tokens');
        if (!res.ok) {
          const j = await res.json().catch(() => ({})), m = j.error?.message || '';
          throw new Error(res.status === 401 ? 'Groq rejected the key. Check it in Settings.' : res.status === 429 ? 'Token limit reached. ' + (m.match(/try again in [^.]+/i)?.[0] || 'Wait a bit and retry.') : res.status === 404 || /model/i.test(m) ? 'That model name was not accepted. Update it in Settings.' : m || 'Request failed (' + res.status + ')');
        }
        const j = await res.json(), text = j.choices?.[0]?.message?.content || '(empty reply)';
        hist.push({ role: 'user', content: q.slice(0, 600) }, { role: 'assistant', content: text.slice(0, 600) });
        w.innerHTML = fmt(text) + `<small>${[j.usage ? `${j.usage.total_tokens} tokens` : '', meta ? `${Number(meta).toLocaleString()} left this window` : '', note].filter(Boolean).join(', ')}</small>`;
      } catch (err) {
        w.classList.add('err');
        w.textContent = err.message === 'Failed to fetch' ? 'No connection to Groq. Check your internet.' : err.message;
      }
      busy = false;
      chat.scrollTop = chat.scrollHeight;
    }

    $('quick').onclick = e => {
      const l = e.target.closest('[data-l]'), a = e.target.closest('[data-a]');
      if (l) { add('u', esc(l.dataset.l)); add('a', fmt(LOCAL[l.dataset.l]())); }
      else if (a) ask(a.dataset.a);
    };
    $('send').onclick = () => ask($('q').value);
    $('q').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !matchMedia('(pointer:coarse)').matches) { e.preventDefault(); ask($('q').value); } });
    $('q').addEventListener('input', e => { e.target.style.height = 'auto'; e.target.style.height = Math.min(140, e.target.scrollHeight) + 'px'; });
  }

  /* ----- VIEW 6: SETTINGS ----- */
  async function renderSettingsView(root) {
    root.className = 'main settings';
    root.innerHTML = `
      <div class="head"><div><h2>Settings</h2><p class="count">Everything you can change without editing code.</p></div></div>
      <div id="form" class="form"></div>
      <div class="savebar" id="savebar"><span id="dirty">All changes saved</span><button class="btn primary" id="save" type="button" disabled>Save changes</button></div>`;

    let cur = await loadSettings(), d = { ...cur, home_widgets: { ...(cur.home_widgets || DEFAULTS.home_widgets) } };
    let curP = await loadProfile(), p = { ...curP, graphColors: curP.graphColors.map(b => ({ ...b })) };
    let blob = null, prev = null, abBlob = null, abPrev = null, bnBlob = null, bnPrev = null;

    $('form').innerHTML = `
    <section class="panel"><h3>Profile</h3><p class="sub">Shown on your Home page. Just for you, not public.</p>
      <div class="banner" id="bn-prev"><button type="button" class="btn ghost sm" id="bn-up">${icon('image', 15)}<span class="lbl">Banner</span></button></div>
      <div class="icon-row" style="margin-top:-28px;padding-left:4px"><div class="icon-prev round" id="ab-prev"></div>
        <div class="seg"><button type="button" class="btn ghost sm" id="ab-up">${icon('image', 15)}<span class="lbl">Photo</span></button><button type="button" class="btn ghost sm" id="ab-rm">Remove</button></div><input type="file" id="ab-file" accept="image/*" hidden><input type="file" id="bn-file" accept="image/*" hidden></div>
      <div class="row2" style="margin-top:14px"><label class="field"><span>Display name</span><input id="s-pname" maxlength="40" autocomplete="off" placeholder="Your name"></label>
        <label class="field"><span>Handle</span><input id="s-phandle" maxlength="30" autocomplete="off" placeholder="@handle"></label></div>
      <label class="field"><span>Short bio</span><textarea id="s-pbio" rows="2" maxlength="160" placeholder="A line about yourself or this archive"></textarea></label></section>
    <section class="panel"><h3>Home page</h3><p class="sub">Choose which widgets appear on Home.</p><div class="seg-sm" id="s-widgets"></div></section>
    <section class="panel"><h3>Site</h3><p class="sub">Name and icon shown in the sidebar and browser tab.</p>
      <label class="field"><span>Site name</span><input id="s-name" maxlength="40" autocomplete="off"></label>
      <div class="field"><span>Icon</span><div class="icon-row"><div class="icon-prev" id="s-prev"></div>
        <div class="seg"><button type="button" class="btn ghost sm" id="s-up">${icon('image', 15)}<span class="lbl">Upload icon</span></button><button type="button" class="btn ghost sm" id="s-rm">Use default</button></div><input type="file" id="s-file" accept="image/*" hidden></div></div></section>
    <section class="panel"><h3>Theme</h3><p class="sub">All themes are monochrome. Pick one and it applies right away.</p><div class="tcs" id="s-th"></div></section>
    <section class="panel"><h3>Library defaults</h3><p class="sub">Starting view and sort for the Library page, until you change it there.</p>
      <div class="row2"><div class="field"><span>Default view</span><div class="seg" id="s-view" role="group"></div></div><div class="field"><span>Default sort</span><button type="button" class="select" id="s-sort"></button></div></div>
      <label class="field" style="margin-top:4px;display:flex;align-items:center;gap:10px;flex-direction:row"><input type="checkbox" id="s-confirm" style="width:18px;height:18px"><span style="margin:0">Ask before deleting an entry</span></label></section>
    <section class="panel"><h3>Graph colors</h3><p class="sub">Shading used for the unit-rating grid tiers.</p>
      <div class="seg-sm" style="margin-bottom:10px"><button type="button" class="btn ghost sm" id="s-tpl-mono">Monochrome template</button><button type="button" class="btn ghost sm" id="s-tpl-series">SeriesGraph template</button></div>
      <div class="bands2" id="s-bands"></div></section>
    <section class="panel"><h3>Ask AI (Groq)</h3><p class="sub">Create a free key at <a class="lnk" href="https://console.groq.com/keys" target="_blank" rel="noopener">console.groq.com/keys</a>. It is stored in your private settings table.</p>
      <label class="field"><span>API key</span><input id="s-key" type="password" autocomplete="off" spellcheck="false" placeholder="gsk_..."></label>
      <div class="row2"><label class="field"><span>Fast model</span><input id="s-mf" autocomplete="off" spellcheck="false"></label><label class="field"><span>Deep model</span><input id="s-md" autocomplete="off" spellcheck="false"></label></div>
      <p class="hint">Groq renames models now and then. If the AI says a model was not found, paste a current model name here.</p></section>
    <section class="panel"><h3>Data</h3><p class="sub">A full copy of your library, notes and profile. The Groq key is left out.</p>
      <button type="button" class="btn ghost" id="s-bk">Download backup (JSON)</button></section>
    <section class="panel"><h3>Storage cleanup</h3><p class="sub">Free up Supabase storage by removing cover, icon, avatar or banner files that nothing uses anymore.</p>
      <button type="button" class="btn ghost" id="s-clean">${icon('broom', 15)}<span class="lbl">Clean up unused files</span></button></section>`;

    const prevPaint = () => { const u = prev || d.icon_url; $('s-prev').innerHTML = u ? `<img src="${esc(u)}" alt="">` : icon('lib', 26); $('s-rm').style.display = u ? '' : 'none'; };
    const abPaint = () => { const u = abPrev || p.avatar; $('ab-prev').innerHTML = u ? `<img src="${esc(u)}" alt="">` : icon('lib', 26); $('ab-rm').style.display = u ? '' : 'none'; };
    const bnPaint = () => { const u = bnPrev || p.banner; $('bn-prev').style.backgroundImage = u ? `url(${JSON.stringify(u)})` : ''; };
    const VIEWS = [['grid', 'grid'], ['list', 'list']], SORTS = [{ v: 'updated', l: 'Recently updated' }, { v: 'rating', l: 'Highest rating' }, { v: 'progress', l: 'Progress' }, { v: 'title', l: 'Title (A to Z)' }];
    const WIDGETS = [['profile', 'Profile header'], ['stats', 'Quick stats'], ['continue', 'Continue list'], ['shortcuts', 'Shortcuts']];
    const viewPaint = () => { $('s-view').innerHTML = VIEWS.map(([v, i]) => `<button type="button" class="opt-b${d.default_view === v ? ' on' : ''}" data-v="${v}" aria-pressed="${d.default_view === v}">${icon(i, 16)}</button>`).join(''); };
    const sortPaint = () => { $('s-sort').innerHTML = `<span>${SORTS.find(s => s.v === d.default_sort).l}</span>${icon('chev', 16)}`; };
    const widgetsPaint = () => { $('s-widgets').innerHTML = WIDGETS.map(([k, l]) => `<button type="button" class="${d.home_widgets[k] ? 'on' : ''}" data-k="${k}" aria-pressed="${!!d.home_widgets[k]}">${d.home_widgets[k] ? icon('check', 13) : ''}${l}</button>`).join(''); };
    const bandsPaint = () => { $('s-bands').innerHTML = p.graphColors.map((b, i) => `<div class="b2row"><span class="b2lbl">${esc(b.label)}</span><input type="color" data-i="${i}" value="${/^#/.test(b.bg) ? b.bg : '#808080'}" aria-label="Color for ${esc(b.label)}"></div>`).join(''); };
    const TH = { graphite: ['#0e0e10', '#151517', '#ededee', '#27272b'], midnight: ['#000', '#0a0a0a', '#f2f2f2', '#1f1f1f'], ash: ['#1f1f21', '#272729', '#f0f0f1', '#3a3a3d'], paper: ['#f4f4f2', '#fff', '#161616', '#e0e0dc'], snow: ['#fff', '#fafafa', '#000', '#e4e4e4'] };
    const themePaint = () => { $('s-th').innerHTML = Object.entries(THEMES).map(([k, t]) => { const c = k === 'system' ? ['linear-gradient(135deg,#0e0e10 50%,#f4f4f2 50%)', '#888', '#888', '#555'] : TH[k]; return `<button type="button" class="tc${d.theme === k ? ' on' : ''}" data-t="${k}" aria-pressed="${d.theme === k}" style="--b:${c[0]};--s:${c[1]};--t:${c[2]};--l:${c[3]}"><i></i>${t.name}</button>`; }).join(''); };
    const dirty = () => { const x = blob || abBlob || bnBlob || JSON.stringify(d) !== JSON.stringify(cur) || JSON.stringify(p) !== JSON.stringify(curP); $('save').disabled = !x; $('dirty').textContent = x ? 'You have unsaved changes' : 'All changes saved'; };

    $('s-name').value = d.site_name; $('s-key').value = d.groq_key; $('s-mf').value = d.model_fast; $('s-md').value = d.model_deep;
    $('s-pname').value = p.name || ''; $('s-pbio').value = p.bio || ''; $('s-phandle').value = p.handle || ''; $('s-confirm').checked = d.confirm_delete !== false;
    prevPaint(); abPaint(); bnPaint(); themePaint(); viewPaint(); sortPaint(); widgetsPaint(); bandsPaint(); dirty();

    $('s-name').oninput = e => { d.site_name = e.target.value; dirty(); };
    $('s-key').oninput = e => { d.groq_key = e.target.value.trim(); dirty(); };
    $('s-mf').oninput = e => { d.model_fast = e.target.value.trim(); dirty(); };
    $('s-md').oninput = e => { d.model_deep = e.target.value.trim(); dirty(); };
    $('s-th').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; d.theme = b.dataset.t; applyTheme(d.theme); themePaint(); dirty(); };
    $('s-up').onclick = () => $('s-file').click();
    $('s-rm').onclick = () => { blob = null; if (prev) URL.revokeObjectURL(prev); prev = null; d.icon_url = null; prevPaint(); dirty(); };
    $('s-file').onchange = async e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      const b = await cropImage(f, { aspect: 1, out: [512, 512], title: 'Crop icon' }); if (!b) return;
      blob = b; if (prev) URL.revokeObjectURL(prev); prev = URL.createObjectURL(b); prevPaint(); dirty();
    };

    $('s-pname').oninput = e => { p.name = e.target.value; dirty(); };
    $('s-pbio').oninput = e => { p.bio = e.target.value; dirty(); };
    $('s-phandle').oninput = e => { p.handle = e.target.value; dirty(); };
    $('s-confirm').onchange = e => { d.confirm_delete = e.target.checked; dirty(); };
    $('ab-up').onclick = () => $('ab-file').click();
    $('ab-rm').onclick = () => { abBlob = null; if (abPrev) URL.revokeObjectURL(abPrev); abPrev = null; p.avatar = null; abPaint(); dirty(); };
    $('ab-file').onchange = async e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      const b = await cropImage(f, { aspect: 1, out: [320, 320], title: 'Crop photo' }); if (!b) return;
      abBlob = b; if (abPrev) URL.revokeObjectURL(abPrev); abPrev = URL.createObjectURL(b); abPaint(); dirty();
    };
    $('bn-up').onclick = () => $('bn-file').click();
    $('bn-file').onchange = async e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      const b = await cropImage(f, { aspect: 3, out: [900, 300], title: 'Crop banner' }); if (!b) return;
      bnBlob = b; if (bnPrev) URL.revokeObjectURL(bnPrev); bnPrev = URL.createObjectURL(b); bnPaint(); dirty();
    };
    $('s-view').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; d.default_view = b.dataset.v; viewPaint(); dirty(); };
    $('s-sort').onclick = e => openMenu(e.currentTarget, SORTS, d.default_sort, v => { d.default_sort = v; sortPaint(); dirty(); });
    $('s-widgets').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; d.home_widgets[b.dataset.k] = !d.home_widgets[b.dataset.k]; widgetsPaint(); dirty(); };
    $('s-bands').addEventListener('input', e => { const i = +e.target.dataset.i; if (Number.isNaN(i)) return; p.graphColors[i].bg = e.target.value; p.graphColors[i].text = lum(e.target.value) > 0.5 ? '#000000' : '#ffffff'; dirty(); });
    $('s-tpl-mono').onclick = () => { p.graphColors = MONO_GRAPH_COLORS.map(b => ({ ...b })); bandsPaintAsColors(); dirty(); };
    $('s-tpl-series').onclick = () => { p.graphColors = DEFAULT_GRAPH_COLORS.map(b => ({ ...b })); bandsPaintAsColors(); dirty(); };
    function lum(hex) { const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, bch = n & 255; return (0.299 * r + 0.587 * g + 0.114 * bch) / 255; }
    function bandsPaintAsColors() {
      p.graphColors = p.graphColors.map((b, i) => ({ ...b, bg: /^#/.test(b.bg) ? b.bg : ['#ededee', '#c7c7ca', '#9b9ba0', '#707075', '#4a4a4e', '#2a2a2d'][i] || '#808080', text: /^#/.test(b.bg) ? b.text : (i < 3 ? '#000000' : '#ffffff') }));
      bandsPaint();
    }

    $('s-clean').onclick = async () => {
      if (!state.entries.length) await loadAll().catch(() => {});
      runStorageCleanup();
    };

    $('save').onclick = async () => {
      if (!d.site_name.trim()) return toast('Site name cannot be empty', 'error');
      const btn = $('save'); btn.disabled = true; btn.textContent = 'Saving…'; let up = null, upAv = null, upBn = null;
      try {
        const next = { ...d, site_name: d.site_name.trim() };
        if (blob) next.icon_url = up = await uploadFile(blob, 'site');
        const saved = await saveSettings(next);
        if (cur.icon_url && cur.icon_url !== saved.icon_url) await removeUrl(cur.icon_url).catch(() => {});

        const nextP = { ...p, name: (p.name || '').trim(), handle: (p.handle || '').trim() };
        if (abBlob) nextP.avatar = upAv = await uploadFile(abBlob, 'avatars');
        if (bnBlob) nextP.banner = upBn = await uploadFile(bnBlob, 'banners');
        const savedP = await saveProfile(nextP);
        if (curP.avatar && curP.avatar !== savedP.avatar) await removeUrl(curP.avatar).catch(() => {});
        if (curP.banner && curP.banner !== savedP.banner) await removeUrl(curP.banner).catch(() => {});

        cur = { ...saved, home_widgets: { ...(saved.home_widgets || DEFAULTS.home_widgets) } };
        d = { ...cur, home_widgets: { ...cur.home_widgets } };
        curP = { ...savedP, graphColors: savedP.graphColors.map(b => ({ ...b })) };
        p = { ...curP, graphColors: curP.graphColors.map(b => ({ ...b })) };
        blob = abBlob = bnBlob = null;
        if (prev) URL.revokeObjectURL(prev); prev = null;
        if (abPrev) URL.revokeObjectURL(abPrev); abPrev = null;
        if (bnPrev) URL.revokeObjectURL(bnPrev); bnPrev = null;
        updateBrand();
        prevPaint(); abPaint(); bnPaint(); dirty();
        btn.textContent = 'Save changes';
        toast('Settings saved');
      } catch (err) {
        if (up) removeUrl(up).catch(() => {});
        if (upAv) removeUrl(upAv).catch(() => {});
        if (upBn) removeUrl(upBn).catch(() => {});
        toast(/app_settings/.test(err.message || '') ? 'Settings table is missing in Supabase' : (err.message || 'Could not save'), 'error');
        btn.disabled = false; btn.textContent = 'Save changes';
      }
    };

    $('s-bk').onclick = async e => {
      const b = e.currentTarget; b.disabled = true; b.textContent = 'Preparing…';
      try {
        let media = [];
        for (let f = 0; ; f += 1000) {
          const { data, error } = await sb.from('media_logs').select('*').range(f, f + 999);
          if (error) throw error;
          media = media.concat(data);
          if (data.length < 1000) break;
        }
        const [n, pr] = await Promise.all([sb.from('notes').select('*'), sb.from('site_profile').select('*')]);
        if (n.error || pr.error) throw new Error('Could not read notes or profile');
        const { groq_key, ...safe } = cur;
        const url = URL.createObjectURL(new Blob([JSON.stringify({ exported_at: new Date().toISOString(), media_logs: media, notes: n.data, site_profile: pr.data, settings: safe }, null, 1)], { type: 'application/json' }));
        const a = Object.assign(document.createElement('a'), { href: url, download: `medialist-backup-${new Date().toLocaleDateString('sv-SE')}.json` });
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        toast(`Backup ready, ${media.length} entries`);
      } catch (err) { toast(err.message, 'error'); }
      b.disabled = false; b.textContent = 'Download backup (JSON)';
    };
  }

  /* ==================== 11. GLOBAL TOOLTIP & AUTH GATE ==================== */
  document.addEventListener('pointerover', e => {
    const t = e.target.closest('[data-tip]');
    if (!t) return;
    const tip = $('tip');
    tip.textContent = t.dataset.tip;
    const r = t.getBoundingClientRect();
    tip.classList.add('on');
    tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, r.left + r.width / 2 - tip.offsetWidth / 2)) + 'px';
    tip.style.top = Math.max(8, r.top - tip.offsetHeight - 8) + 'px';
  });
  document.addEventListener('pointerout', e => { if (e.target.closest('[data-tip]')) $('tip').classList.remove('on'); });

  const wait = ms => new Promise(r => setTimeout(r, ms));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function showAuthGate() {
    document.body.classList.add('auth-mode');
    $('app-shell').hidden = true;
    $('auth-gate').hidden = false;
    $('auth-gate').classList.remove('open');
    $('auth-card').classList.remove('leaving', 'shake');
    $('auth-lock').classList.remove('open');
    $('auth-title').textContent = 'Your archive is locked';
    $('auth-sub').textContent = 'Sign in to open your library.';
    $('auth-submit').disabled = false;
    $('auth-submit').classList.remove('loading');
    $('auth-submit-label').textContent = 'Sign in';
  }

  async function enterApp(returning) {
    if (!$('auth-gate').hidden) {
      $('auth-title').textContent = returning ? 'Welcome back' : 'Unlocked';
      $('auth-sub').textContent = 'Opening your archive…';
      $('auth-lock').classList.add('open');
      $('auth-gate').classList.add('open');
      await wait(reducedMotion ? 50 : 500);
      $('auth-card').classList.add('leaving');
      await wait(reducedMotion ? 50 : 350);
    }
    document.body.classList.remove('auth-mode');
    $('auth-gate').hidden = true;
    $('app-shell').hidden = false;
    mountShell();
    const initialRoute = location.hash.replace(/^#/, '') || 'home';
    await navigate(initialRoute, false);
  }

  function authFail(msg) {
    $('auth-error').textContent = msg;
    const card = $('auth-card');
    card.classList.remove('shake');
    void card.offsetWidth;
    card.classList.add('shake');
    $('auth-submit').disabled = false;
    $('auth-submit').classList.remove('loading');
    $('auth-submit-label').textContent = 'Sign in';
  }

  $('auth-form').addEventListener('submit', async e => {
    e.preventDefault();
    $('auth-error').textContent = '';
    const email = $('auth-email').value.trim(), password = $('auth-password').value;
    if (!email || !password) return authFail('Enter your email and password.');
    $('auth-submit').disabled = true;
    $('auth-submit').classList.add('loading');
    $('auth-submit-label').textContent = 'Signing in';
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) {
      const m = (error.message || '').toLowerCase();
      if (m.includes('invalid')) return authFail('Email or password is incorrect.');
      if (m.includes('rate') || error.status === 429) return authFail('Too many attempts. Wait a minute and try again.');
      if (m.includes('fetch') || m.includes('network')) return authFail('No connection. Check your internet and retry.');
      return authFail('Could not sign in. Try again.');
    }
    enterApp(false);
  });

  $('auth-toggle').addEventListener('click', () => {
    const p = $('auth-password'), show = p.type === 'password';
    p.type = show ? 'text' : 'password';
    $('auth-toggle').setAttribute('aria-pressed', String(show));
    $('auth-toggle').setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  });

  addEventListener('hashchange', () => {
    if (!$('app-shell').hidden) {
      const r = location.hash.replace(/^#/, '') || 'home';
      if (r !== currentRoute) navigate(r, false);
    }
  });

  sb.auth.onAuthStateChange(ev => {
    if (ev === 'SIGNED_OUT') showAuthGate();
  });

  sb.auth.getSession().then(({ data }) => {
    if (data.session) enterApp(true);
    else showAuthGate();
  });
})();
