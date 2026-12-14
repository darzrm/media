import { sb, loadSettings, saveSettings, loadProfile, saveProfile, DEFAULT_GRAPH_COLORS, MONO_GRAPH_COLORS, DEFAULTS, ai } from './db.js';
import { mountShell } from './shell.js';
import { icon, esc, toast, openMenu } from './ui.js';
import { cropImage } from './cropper.js';
import * as store from './storage.js';
await mountShell('settings.html');
const $ = id => document.getElementById(id);
let cur = await loadSettings(), d = { ...cur };
let curP = await loadProfile(), p = { ...curP, graphColors: curP.graphColors.map(b => ({ ...b })) };
let blob = null, prev = null, abBlob = null, abPrev = null, bnBlob = null, bnPrev = null;

$('form').innerHTML = `
<section class="panel"><h3>Profile</h3><p class="sub">Shown on your Home page and Classic view. Just for you, not public.</p>
  <div class="banner" id="bn-prev"><button type="button" class="btn ghost sm" id="bn-up">${icon('image', 15)}<span class="lbl">Banner</span></button></div>
  <div class="icon-row" style="margin-top:-28px;padding-left:4px"><div class="icon-prev round" id="ab-prev"></div>
    <div class="seg"><button type="button" class="btn ghost sm" id="ab-up">${icon('image', 15)}<span class="lbl">Photo</span></button><button type="button" class="btn ghost sm" id="ab-rm">Remove</button></div><input type="file" id="ab-file" accept="image/*" hidden><input type="file" id="bn-file" accept="image/*" hidden></div>
  <div class="row2" style="margin-top:14px"><label class="field"><span>Display name</span><input id="s-pname" maxlength="40" autocomplete="off" placeholder="Your name"></label>
    <label class="field"><span>Handle</span><input id="s-phandle" maxlength="30" autocomplete="off" placeholder="@handle"></label></div>
  <label class="field"><span>Short bio</span><textarea id="s-pbio" rows="2" maxlength="160" placeholder="A line about yourself or this archive"></textarea></label></section>
<section class="panel"><h3>Home page</h3><p class="sub">Choose which widgets appear on Home.</p><div class="seg-sm" id="s-widgets"></div></section>
<section class="panel"><h3>Site</h3><p class="sub">Name and icon shown in the sidebar, tab title and home screen.</p>
  <label class="field"><span>Site name</span><input id="s-name" maxlength="40" autocomplete="off"></label>
  <div class="field"><span>Icon</span><div class="icon-row"><div class="icon-prev" id="s-prev"></div>
    <div class="seg"><button type="button" class="btn ghost sm" id="s-up">${icon('image', 15)}<span class="lbl">Upload icon</span></button><button type="button" class="btn ghost sm" id="s-rm">Use default</button></div><input type="file" id="s-file" accept="image/*" hidden></div>
    <p class="hint">On iPhone the icon is used when you add the site to your home screen. On Android the installed icon stays the default.</p></div></section>
<section class="panel"><h3>Theme</h3><p class="sub">All themes are monochrome. Pick one and it applies right away.</p><div class="tcs" id="s-th"></div></section>
<section class="panel"><h3>Library defaults</h3><p class="sub">Starting view and sort for the Library page, until you change it there.</p>
  <div class="row2"><div class="field"><span>Default view</span><div class="seg" id="s-view" role="group"></div></div><div class="field"><span>Default sort</span><button type="button" class="select" id="s-sort"></button></div></div>
  <label class="field" style="margin-top:4px;display:flex;align-items:center;gap:10px;flex-direction:row"><input type="checkbox" id="s-confirm" style="width:18px;height:18px"><span style="margin:0">Ask before deleting an entry</span></label></section>
<section class="panel"><h3>Graph colors</h3><p class="sub">Shading used for the unit-rating grid, same tiers as Classic view.</p>
  <div class="seg-sm" style="margin-bottom:10px"><button type="button" class="btn ghost sm" id="s-tpl-mono">Monochrome template</button><button type="button" class="btn ghost sm" id="s-tpl-series">SeriesGraph template</button></div>
  <div class="bands2" id="s-bands"></div></section>
<section class="panel"><h3>Ask AI (Groq)</h3><p class="sub">Key dibuat gratis di <a class="lnk" href="https://console.groq.com/keys" target="_blank" rel="noopener">console.groq.com/keys</a>. Key disimpan di server dan tidak pernah dikirim balik ke browser.</p>
  <p class="stat-pill" id="ai-stat"><i></i><span>Checking…</span></p>
  <label class="field"><span>New API key</span><div class="keyrow"><input id="s-key" type="password" autocomplete="off" spellcheck="false" placeholder="gsk_..."><button type="button" class="btn ghost" id="s-keysave">Save key</button></div></label>
  <div class="field"><span>Model</span><button type="button" class="select" id="s-aim"></button><p class="hint" id="ai-models-hint">Auto memilih model cepat atau dalam sesuai pertanyaan.</p></div></section>
<section class="panel"><h3>Data</h3><p class="sub">A full copy of your library, notes and profile. The Groq key is left out.</p>
  <button type="button" class="btn ghost" id="s-bk">Download backup (JSON)</button></section>
<section class="panel"><h3>Danger zone</h3><p class="sub">Free up Supabase storage by removing cover, icon, avatar or banner files that nothing uses anymore.</p>
  <a class="btn ghost" href="app.html">${icon('broom', 15)}<span class="lbl">Go to Library to clean up</span></a>
  <p class="hint">Need the unit graph editor for older data, or something else from the old design? <a class="lnk" href="legacy.html">Open Classic view</a>.</p></section>`;

const prevPaint = () => { const u = prev || d.icon_url; $('s-prev').innerHTML = u ? `<img src="${esc(u)}" alt="">` : icon('lib', 26); $('s-rm').style.display = u ? '' : 'none'; };
const abPaint = () => { const u = abPrev || p.avatar; $('ab-prev').innerHTML = u ? `<img src="${esc(u)}" alt="">` : icon('lib', 26); $('ab-rm').style.display = u ? '' : 'none'; };
const bnPaint = () => { const u = bnPrev || p.banner; $('bn-prev').style.backgroundImage = u ? `url(${JSON.stringify(u)})` : ''; };
const VIEWS = [['grid', 'grid'], ['list', 'list']], SORTS = [{ v: 'updated', l: 'Recently updated' }, { v: 'updated_asc', l: 'Oldest updated' }, { v: 'title', l: 'Title A to Z' }, { v: 'title_desc', l: 'Title Z to A' }, { v: 'rating', l: 'Rating, highest first' }, { v: 'rating_asc', l: 'Rating, lowest first' }, { v: 'units', l: 'Units, most first' }, { v: 'units_asc', l: 'Units, fewest first' }, { v: 'progress', l: 'Progress, most complete' }, { v: 'progress_asc', l: 'Progress, least complete' }];
const WIDGETS = [['profile', 'Profile header'], ['stats', 'Quick stats'], ['continue', 'Continue list'], ['shortcuts', 'Shortcuts']];
const viewPaint = () => { $('s-view').innerHTML = VIEWS.map(([v, i]) => `<button type="button" class="opt-b${d.default_view === v ? ' on' : ''}" data-v="${v}" aria-pressed="${d.default_view === v}">${icon(i, 16)}</button>`).join(''); };
const sortPaint = () => { $('s-sort').innerHTML = `<span>${(SORTS.find(s => s.v === d.default_sort) || SORTS[0]).l}</span>${icon('chev', 16)}`; };
const widgetsPaint = () => { $('s-widgets').innerHTML = WIDGETS.map(([k, l]) => `<button type="button" class="${d.home_widgets[k] ? 'on' : ''}" data-k="${k}" aria-pressed="${!!d.home_widgets[k]}">${d.home_widgets[k] ? icon('check', 13) : ''}${l}</button>`).join(''); };
const bandsPaint = () => { $('s-bands').innerHTML = p.graphColors.map((b, i) => `<div class="b2row"><span class="b2lbl">${esc(b.label)}</span><input type="color" data-i="${i}" value="${/^#/.test(b.bg) ? b.bg : '#808080'}" aria-label="Color for ${esc(b.label)}"></div>`).join(''); };
const TH = { graphite: ['#0e0e10', '#151517', '#ededee', '#27272b'], midnight: ['#000', '#0a0a0a', '#f2f2f2', '#1f1f1f'], ash: ['#1f1f21', '#272729', '#f0f0f1', '#3a3a3d'], paper: ['#f4f4f2', '#fff', '#161616', '#e0e0dc'], snow: ['#fff', '#fafafa', '#000', '#e4e4e4'] };
const themePaint = () => { $('s-th').innerHTML = Object.entries(window.MLTheme.THEMES).map(([k, t]) => { const c = k === 'system' ? ['linear-gradient(135deg,#0e0e10 50%,#f4f4f2 50%)', '#888', '#888', '#555'] : TH[k]; return `<button type="button" class="tc${d.theme === k ? ' on' : ''}" data-t="${k}" aria-pressed="${d.theme === k}" style="--b:${c[0]};--s:${c[1]};--t:${c[2]};--l:${c[3]}"><i></i>${t.name}</button>`; }).join(''); };
const dirty = () => { const x = blob || abBlob || bnBlob || JSON.stringify(d) !== JSON.stringify(cur) || JSON.stringify(p) !== JSON.stringify(curP); $('save').disabled = !x; $('dirty').textContent = x ? 'You have unsaved changes' : 'All changes saved'; };
$('s-name').value = d.site_name;
$('s-pname').value = p.name || ''; $('s-pbio').value = p.bio || ''; $('s-phandle').value = p.handle || ''; $('s-confirm').checked = d.confirm_delete !== false;
prevPaint(); abPaint(); bnPaint(); themePaint(); viewPaint(); sortPaint(); widgetsPaint(); bandsPaint(); dirty();

$('s-name').oninput = e => { d.site_name = e.target.value; dirty(); };
$('s-th').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; d.theme = b.dataset.t; window.MLTheme.apply(d.theme); themePaint(); dirty(); };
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
  // Monokrom pakai var(--cN) buat preview konsisten tema; simpan sbg hex terdekat biar tetap bisa dipakai di Classic (warna gelap netral).
  p.graphColors = p.graphColors.map((b, i) => ({ ...b, bg: /^#/.test(b.bg) ? b.bg : ['#ededee', '#c7c7ca', '#9b9ba0', '#707075', '#4a4a4e', '#2a2a2d'][i] || '#808080', text: /^#/.test(b.bg) ? b.text : (i < 3 ? '#000000' : '#ffffff') }));
  bandsPaint();
}

// ---- AI: status key, simpan key (write-only), pilihan model dari daftar live Groq ----
let liveModels = [];
const aimLabel = () => { const v = d.ai_model || 'auto'; $('s-aim').innerHTML = `<span>${v === 'auto' ? 'Auto (recommended)' : v === 'fast' ? 'Fast' : v === 'deep' ? 'Deep' : esc(v)}</span>${icon('chev', 16)}`; };
const aiStatus = async () => {
  const el = $('ai-stat'); el.className = 'stat-pill'; el.querySelector('span').textContent = 'Checking…';
  try {
    const r = await ai({ action: 'status' });
    if (!r.has_key) el.querySelector('span').textContent = 'No key saved yet';
    else if (r.valid) { el.classList.add('ok'); el.querySelector('span').textContent = `Key ${r.key_hint} is valid`; }
    else el.querySelector('span').textContent = `Key ${r.key_hint} was rejected by Groq. Save a new one.`;
  } catch (e) { el.querySelector('span').textContent = e.message; }
  try { const m = await ai({ action: 'models' }); liveModels = m.models || []; $('ai-models-hint').textContent = `Auto sekarang memakai ${m.auto.fast} (cepat) dan ${m.auto.deep} (dalam). ${liveModels.length} model aktif di akun Groq lu.`; } catch { /* key belum valid */ }
};
aimLabel(); aiStatus();
$('s-aim').onclick = e => openMenu(e.currentTarget, [{ v: 'auto', l: 'Auto (recommended)' }, { v: 'fast', l: 'Fast' }, { v: 'deep', l: 'Deep' }, ...liveModels.map(m => ({ v: m.id, l: m.id }))], d.ai_model || 'auto', v => { d.ai_model = v; aimLabel(); dirty(); });
$('s-keysave').onclick = async () => {
  const k = $('s-key').value.trim(); if (!k) return toast('Paste the key first', 'error');
  const b = $('s-keysave'); b.disabled = true; b.textContent = 'Checking…';
  try { const r = await ai({ action: 'set_key', key: k }); $('s-key').value = ''; toast(`Key ${r.key_hint} saved`); aiStatus(); }
  catch (e) { toast(e.message, 'error'); }
  b.disabled = false; b.textContent = 'Save key';
};

$('save').onclick = async () => {
  if (!d.site_name.trim()) return toast('Site name cannot be empty', 'error');
  const btn = $('save'); btn.disabled = true; btn.textContent = 'Saving…'; let up = null, upAv = null, upBn = null;
  try {
    const next = { ...d, site_name: d.site_name.trim() };
    if (blob) next.icon_url = up = await store.upload(blob, 'site');
    const saved = await saveSettings(next);
    if (cur.icon_url && cur.icon_url !== saved.icon_url) await store.removeUrl(cur.icon_url).catch(() => {});

    const nextP = { ...p, name: (p.name || '').trim(), handle: (p.handle || '').trim() };
    if (abBlob) nextP.avatar = upAv = await store.upload(abBlob, 'avatars');
    if (bnBlob) nextP.banner = upBn = await store.upload(bnBlob, 'banners');
    const savedP = await saveProfile(nextP);
    if (curP.avatar && curP.avatar !== savedP.avatar) await store.removeUrl(curP.avatar).catch(() => {});
    if (curP.banner && curP.banner !== savedP.banner) await store.removeUrl(curP.banner).catch(() => {});

    toast('Settings saved'); setTimeout(() => location.reload(), 500);
  } catch (err) {
    if (up) store.removeUrl(up).catch(() => {});
    if (upAv) store.removeUrl(upAv).catch(() => {});
    if (upBn) store.removeUrl(upBn).catch(() => {});
    toast(/app_settings/.test(err.message || '') ? 'Settings table is missing in Supabase' : (err.message || 'Could not save'), 'error');
    btn.disabled = false; btn.textContent = 'Save changes';
  }
};

$('s-bk').onclick = async e => {
  const b = e.currentTarget; b.disabled = true; b.textContent = 'Preparing…';
  try {
    let media = []; for (let f = 0; ; f += 1000) { const { data, error } = await sb.from('media_logs').select('*').range(f, f + 999); if (error) throw error; media = media.concat(data); if (data.length < 1000) break; }
    const [n, pr] = await Promise.all([sb.from('notes').select('*'), sb.from('site_profile').select('*')]);
    if (n.error || pr.error) throw new Error('Could not read notes or profile');
    const safe = cur;
    const url = URL.createObjectURL(new Blob([JSON.stringify({ exported_at: new Date().toISOString(), media_logs: media, notes: n.data, site_profile: pr.data, settings: safe }, null, 1)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `medialist-backup-${new Date().toLocaleDateString('sv-SE')}.json` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast(`Backup ready, ${media.length} entries`);
  } catch (err) { toast(err.message, 'error'); }
  b.disabled = false; b.textContent = 'Download backup (JSON)';
};
