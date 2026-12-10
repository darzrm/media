import { sb, state } from './db.js';
const B = 'media-images';
export const pathOf = u => { const m = String(u || '').match(/\/object\/public\/media-images\/(.+?)(?:\?.*)?$/); return m ? decodeURIComponent(m[1]) : null; };

export async function upload(blob, folder = 'covers') {
  const ext = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg';
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await sb.storage.from(B).upload(path, blob, { contentType: blob.type, cacheControl: '31536000' });
  if (error) throw error;
  return sb.storage.from(B).getPublicUrl(path).data.publicUrl;
}

// Hapus file kalau tidak dipakai entri lain
export async function removeUrl(url, exceptId) {
  const p = pathOf(url);
  if (!p || state.entries.some(e => e.id !== exceptId && e.cover_url === url)) return;
  await sb.storage.from(B).remove([p]);
}

export async function findOrphans() {
  const [n, p, a] = await Promise.all([sb.from('notes').select('content'), sb.from('site_profile').select('*'), sb.from('app_settings').select('data')]);
  if (n.error || p.error || a.error || (n.data || []).length >= 1000) throw new Error('Could not read all references safely.');
  const refs = JSON.stringify([state.entries.map(e => [e.cover_url, e.meta]), n.data, p.data, a.data]);
  const files = [], { data: top } = await sb.storage.from(B).list('', { limit: 1000 });
  for (const t of top || []) {
    if (t.id) { files.push({ path: t.name, size: t.metadata?.size || 0 }); continue; }
    const { data } = await sb.storage.from(B).list(t.name, { limit: 1000 });
    (data || []).filter(f => f.id).forEach(f => files.push({ path: `${t.name}/${f.name}`, size: f.metadata?.size || 0 }));
  }
  return files.filter(f => !refs.includes(f.path));
}

export async function removePaths(paths) {
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await sb.storage.from(B).remove(paths.slice(i, i + 100));
    if (error) throw error;
  }
}
