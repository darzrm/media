import { sb, loadSettings, saveSettings, DEFAULTS } from './db.js';
import { mountShell } from './shell.js';
import { icon, esc, toast, openMenu } from './ui.js';
import { cropImage } from './cropper.js';
import * as store from './storage.js';
await mountShell('settings.html');
const $ = id => document.getElementById(id);
let cur = await loadSettings(), d = { ...cur }, blob = null, prev = null;

let abBlob = null, abPrev = null;
$('form').innerHTML = `
<section class="panel"><h3>Profile</h3><p class="sub">Shown on your Home page. Just for you, not public.</p>
  <div class="icon-row"><div class="icon-prev round" id="ab-prev"></div>
    <div class="seg"><button type="button" class="btn ghost sm" id="ab-up">${icon('image', 15)}Upload photo</button><button type="button" class="btn ghost sm" id="ab-rm">Remove</button></div><input type="file" id="ab-file" accept="image/*" hidden></div>
  <label class="field" style="margin-top:14px"><span>Display name</span><input id="s-pname" maxlength="40" autocomplete="off" placeholder="Your name"></label>
  <label class="field"><span>Short bio</span><textarea id="s-pbio" rows="2" maxlength="160" placeholder="A line about yourself or this archive"></textarea></label></section>
<section class="panel"><h3>Site</h3><p class="sub">Name and icon shown in the sidebar, tab title and home screen.</p>
  <label class="field"><span>Site name</span><input id="s-name" maxlength="40" autocomplete="off"></label>
  <div class="field"><span>Icon</span><div class="icon-row"><div class="icon-prev" id="s-prev"></div>
    <div class="seg"><button type="button" class="btn ghost sm" id="s-up">${icon('image', 15)}Upload icon</button><button type="button" class="btn ghost sm" id="s-rm">Use default</button></div><input type="file" id="s-file" accept="image/*" hidden></div>
    <p class="hint">On iPhone the icon is used when you add the site to your home screen. On Android the installed icon stays the default.</p></div></section>
<section class="panel"><h3>Theme</h3><p class="sub">All themes are monochrome. Pick one and it applies right away.</p><div class="tcs" id="s-th"></div></section>
<section class="panel"><h3>Library defaults</h3><p class="sub">Starting view and sort for the Library page, until you change it there.</p>
  <div class="row2"><div class="field"><span>Default view</span><div class="seg" id="s-view" role="group"></div></div><div class="field"><span>Default sort</span><button type="button" class="select" id="s-sort"></button></div></div>
  <label class="field" style="margin-top:4px;display:flex;align-items:center;gap:10px;flex-direction:row"><input type="checkbox" id="s-confirm" style="width:18px;height:18px"><span style="margin:0">Ask before deleting an entry</span></label></section>
<section class="panel"><h3>Rating colors</h3><p class="sub">Shading used in the unit-rating grid. Four cut-offs, lowest to highest, out of 10.</p>
  <div class="bands" id="s-bands"></div></section>
<section class="panel"><h3>Ask AI (Groq)</h3><p class="sub">Create a free key at <a class="lnk" href="https://console.groq.com/keys" target="_blank" rel="noopener">console.groq.com/keys</a>. It is stored in your private settings table.</p>
  <label class="field"><span>API key</span><input id="s-key" type="password" autocomplete="off" spellcheck="false" placeholder="gsk_..."></label>
  <div class="row2"><label class="field"><span>Fast model</span><input id="s-mf" autocomplete="off" spellcheck="false"></label><label class="field"><span>Deep model</span><input id="s-md" autocomplete="off" spellcheck="false"></label></div>
  <p class="hint">Groq renames models now and then. If the AI says a model was not found, paste a current model name here.</p></section>
<section class="panel"><h3>Data</h3><p class="sub">A full copy of your library, notes and profile. The Groq key is left out.</p>
  <button type="button" class="btn ghost" id="s-bk">Download backup (JSON)</button></section>
<section class="panel"><h3>Danger zone</h3><p class="sub">Free up Supabase storage by removing cover or icon files that no entry, note or setting uses anymore.</p>
  <a class="btn ghost" href="app.html">${icon('broom', 15)}Go to Library to clean up</a>
  <p class="hint">Need the unit graph editor for older data, or something else from the old design? <a class="lnk" href="legacy.html">Open Classic view</a>.</p></section>`;

const prevPaint = () => { const u = prev || d.icon_url; $('s-prev').innerHTML = u ? `<img src="${esc(u)}" alt="">` : icon('lib', 26); $('s-rm').style.display = u ? '' : 'none'; };
const abPaint = () => { const u = abPrev || d.profile_avatar; $('ab-prev').innerHTML = u ? `<img src="${esc(u)}" alt="">` : icon('lib', 26); $('ab-rm').style.display = u ? '' : 'none'; };
const VIEWS = [['grid', 'grid'], ['list', 'list']], SORTS = [{ v: 'updated', l: 'Recently updated' }, { v: 'rating', l: 'Highest rating' }, { v: 'title', l: 'Title (A to Z)' }];
const viewPaint = () => { $('s-view').innerHTML = VIEWS.map(([v, i]) => `<button type="button" class="opt-b${d.default_view === v ? ' on' : ''}" data-v="${v}" aria-pressed="${d.default_view === v}">${icon(i, 16)}</button>`).join(''); };
const sortPaint = () => { $('s-sort').innerHTML = `<span>${SORTS.find(s => s.v === d.default_sort).l}</span>${icon('chev', 16)}`; };
const bandsPaint = () => { $('s-bands').innerHTML = d.bands.map((v, i) => `<label class="bcell" style="--c:var(--c${i + 2})"><input type="number" min="1" max="10" step="0.5" value="${v}" data-i="${i}"></label>`).join('') + `<span class="bcell end" style="--c:var(--c1)">10</span>`; };
const TH = { graphite: ['#0e0e10', '#151517', '#ededee', '#27272b'], midnight: ['#000', '#0a0a0a', '#f2f2f2', '#1f1f1f'], ash: ['#1f1f21', '#272729', '#f0f0f1', '#3a3a3d'], paper: ['#f4f4f2', '#fff', '#161616', '#e0e0dc'], snow: ['#fff', '#fafafa', '#000', '#e4e4e4'] };
const themePaint = () => { $('s-th').innerHTML = Object.entries(window.MLTheme.THEMES).map(([k, t]) => { const c = k === 'system' ? ['linear-gradient(135deg,#0e0e10 50%,#f4f4f2 50%)', '#888', '#888', '#555'] : TH[k]; return `<button type="button" class="tc${d.theme === k ? ' on' : ''}" data-t="${k}" aria-pressed="${d.theme === k}" style="--b:${c[0]};--s:${c[1]};--t:${c[2]};--l:${c[3]}"><i></i>${t.name}</button>`; }).join(''); };
const dirty = () => { const x = blob || JSON.stringify(d) !== JSON.stringify(cur); $('save').disabled = !x; $('dirty').textContent = x ? 'You have unsaved changes' : 'All changes saved'; };
$('s-name').value = d.site_name; $('s-key').value = d.groq_key; $('s-mf').value = d.model_fast; $('s-md').value = d.model_deep;
$('s-pname').value = d.profile_name || ''; $('s-pbio').value = d.profile_bio || ''; $('s-confirm').checked = d.confirm_delete !== false;
prevPaint(); abPaint(); themePaint(); viewPaint(); sortPaint(); bandsPaint(); dirty();

$('s-name').oninput = e => { d.site_name = e.target.value; dirty(); };
$('s-key').oninput = e => { d.groq_key = e.target.value.trim(); dirty(); };
$('s-mf').oninput = e => { d.model_fast = e.target.value.trim(); dirty(); };
$('s-md').oninput = e => { d.model_deep = e.target.value.trim(); dirty(); };
$('s-th').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; d.theme = b.dataset.t; window.MLTheme.apply(d.theme); themePaint(); dirty(); };
$('s-up').onclick = () => $('s-file').click();
$('s-rm').onclick = () => { blob = null; if (prev) URL.revokeObjectURL(prev); prev = null; d.icon_url = null; prevPaint(); dirty(); };
$('s-file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const b = await cropImage(f, { aspect: 1, out: [512, 512], title: 'Crop icon' }); if (!b) return;
  blob = b; if (prev) URL.revokeObjectURL(prev); prev = URL.createObjectURL(b); prevPaint(); dirty();
};

$('s-pname').oninput = e => { d.profile_name = e.target.value; dirty(); };
$('s-pbio').oninput = e => { d.profile_bio = e.target.value; dirty(); };
$('s-confirm').onchange = e => { d.confirm_delete = e.target.checked; dirty(); };
$('ab-up').onclick = () => $('ab-file').click();
$('ab-rm').onclick = () => { abBlob = null; if (abPrev) URL.revokeObjectURL(abPrev); abPrev = null; d.profile_avatar = null; abPaint(); dirty(); };
$('ab-file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const b = await cropImage(f, { aspect: 1, out: [320, 320], title: 'Crop photo' }); if (!b) return;
  abBlob = b; if (abPrev) URL.revokeObjectURL(abPrev); abPrev = URL.createObjectURL(b); abPaint(); dirty();
};
$('s-view').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; d.default_view = b.dataset.v; viewPaint(); dirty(); };
$('s-sort').onclick = e => openMenu(e.currentTarget, SORTS, d.default_sort, v => { d.default_sort = v; sortPaint(); dirty(); });
$('s-bands').addEventListener('input', e => {
  const i = +e.target.dataset.i; if (Number.isNaN(i)) return;
  let v = Math.min(10, Math.max(1, parseFloat(e.target.value) || 1));
  const lo = i > 0 ? d.bands[i - 1] : 0.5, hi = i < 3 ? d.bands[i + 1] : 10;
  v = Math.min(hi - 0.5, Math.max(lo + 0.5, v));
  d.bands[i] = Math.round(v * 2) / 2; e.target.value = d.bands[i]; dirty();
});

$('save').onclick = async () => {
  if (!d.site_name.trim()) return toast('Site name cannot be empty', 'error');
  const btn = $('save'); btn.disabled = true; btn.textContent = 'Saving…'; let up = null;
  let upAv = null;
  try {
    const next = { ...d, site_name: d.site_name.trim(), profile_name: (d.profile_name || '').trim() };
    if (blob) next.icon_url = up = await store.upload(blob, 'site');
    if (abBlob) next.profile_avatar = upAv = await store.upload(abBlob, 'profile');
    const saved = await saveSettings(next);
    if (cur.icon_url && cur.icon_url !== saved.icon_url) await store.removeUrl(cur.icon_url).catch(() => {});
    if (cur.profile_avatar && cur.profile_avatar !== saved.profile_avatar) await store.removeUrl(cur.profile_avatar).catch(() => {});
    toast('Settings saved'); setTimeout(() => location.reload(), 500);
  } catch (err) {
    if (up) store.removeUrl(up).catch(() => {});
    if (upAv) store.removeUrl(upAv).catch(() => {});
    toast(/app_settings/.test(err.message || '') ? 'Settings table is missing in Supabase' : (err.message || 'Could not save'), 'error');
    btn.disabled = false; btn.textContent = 'Save changes';
  }
};

$('s-bk').onclick = async e => {
  const b = e.currentTarget; b.disabled = true; b.textContent = 'Preparing…';
  try {
    let media = []; for (let f = 0; ; f += 1000) { const { data, error } = await sb.from('media_logs').select('*').range(f, f + 999); if (error) throw error; media = media.concat(data); if (data.length < 1000) break; }
    const [n, p] = await Promise.all([sb.from('notes').select('*'), sb.from('site_profile').select('*')]);
    if (n.error || p.error) throw new Error('Could not read notes or profile');
    const { groq_key, ...safe } = cur;
    const url = URL.createObjectURL(new Blob([JSON.stringify({ exported_at: new Date().toISOString(), media_logs: media, notes: n.data, site_profile: p.data, settings: safe }, null, 1)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `medialist-backup-${new Date().toLocaleDateString('sv-SE')}.json` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast(`Backup ready, ${media.length} entries`);
  } catch (err) { toast(err.message, 'error'); }
  b.disabled = false; b.textContent = 'Download backup (JSON)';
};
