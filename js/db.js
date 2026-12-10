const { SUPABASE_URL, SUPABASE_KEY } = window.APP_CONFIG;
export const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
export const state = { entries: [] };
export const STATUS = { ongoing: 'In Progress', completed: 'Completed', planned: 'Planned', on_hold: 'On Hold', dropped: 'Dropped' };
export const CATEGORIES = ['Anime', 'Manga', 'Manhwa', 'Manhua', 'Novel', 'Light Novel', 'Web Novel', 'Movie', 'TV Show', 'Visual Novel'];
export const unitLabel = c => c === 'Movie' ? 'Movie' : ['Manga', 'Manhwa', 'Manhua', 'Novel', 'Light Novel', 'Web Novel'].includes(c) ? 'Chapter' : c === 'Visual Novel' ? 'Route' : 'Episode';
export const total = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.round(n) : null; };
export const rate = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.min(10, Math.max(1, Math.round(n))) : null; };
const list = v => Array.isArray(v) ? v.map(String).filter(Boolean) : typeof v === 'string' ? v.split(',').map(s => s.trim()).filter(Boolean) : [];
const primary = (tracks, fallback) => { const s = new Set(tracks.map(t => t.status)); for (const k of ['ongoing', 'completed', 'on_hold', 'planned']) if (s.has(k)) return k; return tracks[0]?.status || fallback || 'planned'; };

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

export async function loadAll() {
  let all = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from('media_logs').select('id,title,category,status,progress,total_units,unit_label,rating,cover_url,metadata_json,updated_at').order('updated_at', { ascending: false }).range(from, from + 999);
    if (error) throw error;
    all = all.concat(data); if (data.length < 1000) break;
  }
  return (state.entries = all.map(norm));
}

export async function saveEntry(f, ex) {
  const tracks = ex ? JSON.parse(JSON.stringify(ex.tracks)) : [{ start_date: '', finish_date: '' }];
  const keepUnit = ex && ex.category === f.category && tracks[0].unit_label;
  tracks[0] = { ...tracks[0], category: f.category, status: f.status, progress: f.progress, total_units: f.total, unit_label: keepUnit || unitLabel(f.category) };
  const meta = { rating_groups: [], ...(ex?.meta || {}), tracks, rewatch: f.rewatch, genres: f.genres, review: f.review };
  const row = { title: f.title, category: f.category, status: primary(tracks), progress: tracks.reduce((s, t) => s + (Number(t.progress) || 0), 0),
    total_units: f.total, unit_label: tracks[0].unit_label, rating: f.rating, cover_url: f.cover, metadata_json: meta, updated_at: new Date().toISOString() };
  const q = ex ? sb.from('media_logs').update(row).eq('id', ex.id) : sb.from('media_logs').insert([row]);
  const { data, error } = await q.select().single();
  if (error) throw error;
  const n = norm(data), i = state.entries.findIndex(e => e.id === n.id);
  if (i >= 0) state.entries[i] = n; else state.entries.unshift(n);
  return n;
}

export async function deleteRow(id) {
  const { error } = await sb.from('media_logs').delete().eq('id', id);
  if (error) throw error;
  state.entries = state.entries.filter(e => e.id !== id);
}
