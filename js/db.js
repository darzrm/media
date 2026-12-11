const { SUPABASE_URL, SUPABASE_KEY } = window.APP_CONFIG;
export const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
export const state = { entries: [] };
export const STATUS = { ongoing: 'In Progress', completed: 'Completed', planned: 'Planned', on_hold: 'On Hold', dropped: 'Dropped' };
export const CATEGORIES = ['Anime', 'Manga', 'Manhwa', 'Manhua', 'Novel', 'Light Novel', 'Web Novel', 'Movie', 'TV Show', 'Visual Novel'];
export const RATE_LABEL = ['Slop', 'Horrible', 'Very bad', 'Bad', 'Average', 'Fine', 'Good', 'Great', 'Phenomenal', 'Masterpiece'];
export const unitLabel = c => c === 'Movie' ? 'Movie' : ['Manga', 'Manhwa', 'Manhua', 'Novel', 'Light Novel', 'Web Novel'].includes(c) ? 'Chapter' : c === 'Visual Novel' ? 'Route' : 'Episode';
export const total = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.round(n) : null; };
export const rate = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.min(10, Math.max(1, Math.round(n * 10) / 10)) : null; };
const list = v => Array.isArray(v) ? v.map(String).filter(Boolean) : typeof v === 'string' ? v.split(',').map(s => s.trim()).filter(Boolean) : [];
const primary = (tracks, fallback) => { const s = new Set(tracks.map(t => t.status)); for (const k of ['ongoing', 'completed', 'on_hold', 'planned']) if (s.has(k)) return k; return tracks[0]?.status || fallback || 'planned'; };
const uid = () => 'grp_' + Math.random().toString(36).slice(2, 9);

export function norm(row) {
  let meta = row.metadata_json;
  if (typeof meta === 'string') { try { meta = JSON.parse(meta); } catch { meta = {}; } }
  meta = meta && typeof meta === 'object' ? meta : {};
  const tracks = Array.isArray(meta.tracks) && meta.tracks.length ? meta.tracks
    : [{ category: row.category || 'Anime', status: row.status || 'ongoing', progress: Number(row.progress) || 0, total_units: total(row.total_units), unit_label: row.unit_label || unitLabel(row.category), start_date: '', finish_date: '' }];
  return { ...row, meta, tracks, rating: rate(row.rating), status: primary(tracks, row.status),
    progress: tracks.reduce((s, t) => s + (Number(t.progress) || 0), 0), total: total(tracks[0].total_units),
    unit: tracks[0].unit_label || unitLabel(row.category), genres: list(meta.genres), tags: list(meta.tags), alt: list(meta.alt_titles),
    rewatch: Math.max(0, parseInt(meta.rewatch ?? 0, 10) || 0), review: typeof meta.review === 'string' ? meta.review : '' };
}

export const blankPart = (category = 'Anime') => ({ name: '', category, status: 'planned', progress: 0, total_units: null, unit_label: unitLabel(category), start_date: '', finish_date: '' });

// Entry -> editable form state (kopi dalam, aman diubah)
export function fromEntry(ex) {
  return { title: ex.title, rating: ex.rating, cover: ex.cover_url, rewatch: ex.rewatch, genres: [...ex.genres], review: ex.review,
    parts: ex.tracks.map(t => ({ name: t.name || '', category: t.category || ex.category, status: t.status || 'planned', progress: Number(t.progress) || 0,
      total_units: total(t.total_units), unit_label: t.unit_label || unitLabel(t.category || ex.category), start_date: t.start_date || '', finish_date: t.finish_date || '' })),
    groups: (ex.meta.rating_groups || []).map(g => {
      const units = (g.units || []).filter(u => Number(u.score) > 0);
      return { id: g.id || uid(), name: g.name || 'Season 1', unit_type: g.unit_type || 'Episode',
        total: Math.max(1, parseInt(g.total_units, 10) || 0, ...units.map(u => Number(u.num) || 0)),
        scores: Object.fromEntries(units.map(u => [u.num, String(u.score)])) };
    }) };
}

// Form state -> baris database (format sama dengan situs lama)
export function buildRow(f, ex) {
  const parts = (f.parts.length ? f.parts : [blankPart()]).map(p => ({ ...p, name: (p.name || '').trim(), progress: Math.max(0, parseInt(p.progress, 10) || 0), total_units: total(p.total_units) }));
  const groups = f.groups.map(g => {
    const n = Math.max(1, Math.min(2000, g.total)), units = [];
    for (let i = 1; i <= n; i++) { const v = parseFloat(String(g.scores[i] ?? '').replace(',', '.')); if (v > 0 && v <= 10) units.push({ num: i, score: Number(v.toFixed(1)) }); }
    return { id: g.id, name: (g.name || '').trim() || 'Season 1', unit_type: g.unit_type || 'Episode', total_units: n, units };
  });
  const meta = { ...(ex?.meta || {}), tracks: parts, rating_groups: groups, rewatch: f.rewatch, genres: f.genres, review: f.review };
  if (f.alt?.length) meta.alt_titles = [...new Set([...(ex?.alt || []), ...f.alt])];
  return { title: f.title, category: parts[0].category, status: primary(parts), progress: parts.reduce((s, p) => s + p.progress, 0),
    total_units: parts[0].total_units, unit_label: parts[0].unit_label, rating: rate(f.rating), cover_url: f.cover, metadata_json: meta, updated_at: new Date().toISOString() };
}

export async function loadAll() {
  let all = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from('media_logs').select('id,title,category,status,progress,total_units,unit_label,rating,cover_url,metadata_json,updated_at').order('updated_at', { ascending: false }).range(from, from + 999);
    if (error) throw error;
    all = all.concat(data); if (data.length < 1000) break;
  }
  return (state.entries = all.map(norm));
}

// Editor lama mengirim {category,status,progress,total,rest,groups}; ubah ke bentuk parts agar buildRow bisa memakainya.
function adapt(f, ex) {
  const t0 = ex?.tracks?.[0] || {}, same = ex && ex.category === f.category;
  const first = { ...blankPart(f.category), ...t0, category: f.category, status: f.status, progress: f.progress, total_units: f.total, unit_label: (same && t0.unit_label) || unitLabel(f.category), finish_date: f.finish ?? t0.finish_date ?? '' };
  const groups = (f.groups || []).map(g => { const units = (g.units || []).filter(u => Number(u.score) > 0);
    return { id: g.id || uid(), name: g.name || 'Season 1', unit_type: g.unit_type || 'Episode', total: Math.max(1, parseInt(g.total_units, 10) || 0, ...units.map(u => Number(u.num) || 0)), scores: Object.fromEntries(units.map(u => [u.num, String(u.score)])) }; });
  return { title: f.title, rating: f.rating, cover: f.cover, rewatch: f.rewatch, genres: f.genres, review: f.review, alt: f.alt, parts: [first, ...(f.rest || [])], groups };
}

export async function saveEntry(f, ex) {
  const row = buildRow(f.parts ? f : adapt(f, ex), ex);
  const q = ex ? sb.from('media_logs').update(row).eq('id', ex.id) : sb.from('media_logs').insert([row]);
  const { data, error } = await q.select().single();
  if (error) throw error;
  const n = norm(data), i = state.entries.findIndex(e => e.id === n.id);
  if (i >= 0) state.entries[i] = n; else state.entries.unshift(n);
  return n;
}

export async function deleteRow(id) { await deleteMany(new Set([id])); }

export async function deleteMany(ids) {
  const { error } = await sb.from('media_logs').delete().in('id', [...ids]);
  if (error) throw error;
  const gone = state.entries.filter(e => ids.has(e.id));
  state.entries = state.entries.filter(e => !ids.has(e.id));
  return gone;
}

// Terapkan perubahan ke banyak entri (6 sekaligus)
export async function patchMany(ids, fn) {
  const list = state.entries.filter(e => ids.has(e.id));
  for (let i = 0; i < list.length; i += 6)
    await Promise.all(list.slice(i, i + 6).map(e => { const f = fromEntry(e); fn(f); return saveEntry(f, e); }));
}

export const DEFAULTS = { site_name: 'MediaList', icon_url: null, theme: 'graphite', groq_key: '', model_fast: 'llama-3.1-8b-instant', model_deep: 'llama-3.3-70b-versatile',
  profile_name: '', profile_bio: '', profile_avatar: null, bands: [3, 5, 7, 9], default_view: 'grid', default_sort: 'updated', confirm_delete: true };
const cacheTheme = s => localStorage.setItem('ml_theme', JSON.stringify({ site_name: s.site_name, icon_url: s.icon_url, theme: s.theme, bands: s.bands, default_view: s.default_view, default_sort: s.default_sort, confirm_delete: s.confirm_delete }));
export const getCached = () => { try { return JSON.parse(localStorage.getItem('ml_theme')) || {}; } catch { return {}; } };
export const getBands = () => { const b = getCached().bands; return Array.isArray(b) && b.length === 4 ? b : DEFAULTS.bands; };
export async function loadSettings() {
  const { data, error } = await sb.from('app_settings').select('data').eq('id', 'main').maybeSingle();
  const s = { ...DEFAULTS, ...(error ? {} : data?.data || {}) }; if (!error) cacheTheme(s); return s;
}
export async function saveSettings(patch) {
  const next = { ...(await loadSettings()), ...patch };
  const { error } = await sb.from('app_settings').upsert({ id: 'main', data: next, updated_at: new Date().toISOString() });
  if (error) throw error; cacheTheme(next); return next;
}
