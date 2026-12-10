import { sb, loadSettings, saveSettings, DEFAULTS } from './db.js';
import { mountShell } from './shell.js';
import { icon, esc, toast } from './ui.js';
import { cropImage } from './cropper.js';
import * as store from './storage.js';
await mountShell('settings.html');
const $ = id => document.getElementById(id);
const SW = ['#6c7cff', '#2dd4bf', '#4ade80', '#fbbf24', '#fb923c', '#f472b6', '#a78bfa', '#38bdf8'];
const hexOk = v => /^#[0-9a-f]{6}$/i.test(v);
let cur = await loadSettings(), d = { ...cur }, blob = null, prev = null;

$('form').innerHTML = `
<section class="panel"><h3>Site</h3><p class="sub">Name and icon shown in the sidebar, tab title and home screen.</p>
  <label class="field"><span>Site name</span><input id="s-name" maxlength="40" autocomplete="off"></label>
  <div class="field"><span>Icon</span><div class="icon-row"><div class="icon-prev" id="s-prev"></div>
    <div class="seg"><button type="button" class="btn ghost sm" id="s-up">${icon('image', 15)}Upload icon</button><button type="button" class="btn ghost sm" id="s-rm">Use default</button></div><input type="file" id="s-file" accept="image/*" hidden></div>
    <p class="hint">On iPhone the icon is used when you add the site to your home screen. On Android the installed icon stays the default.</p></div></section>
<section class="panel"><h3>Appearance</h3><p class="sub">Accent color for buttons and highlights.</p>
  <div class="swatches" id="s-sw"></div><label class="field"><span>Custom color</span><input id="s-hex" maxlength="7" placeholder="#6c7cff" autocomplete="off" spellcheck="false"></label></section>
<section class="panel"><h3>Ask AI (Groq)</h3><p class="sub">Create a free key at <a class="lnk" href="https://console.groq.com/keys" target="_blank" rel="noopener">console.groq.com/keys</a>. It is stored in your private settings table.</p>
  <label class="field"><span>API key</span><input id="s-key" type="password" autocomplete="off" spellcheck="false" placeholder="gsk_..."></label>
  <div class="row2"><label class="field"><span>Fast model</span><input id="s-mf" autocomplete="off" spellcheck="false"></label><label class="field"><span>Deep model</span><input id="s-md" autocomplete="off" spellcheck="false"></label></div>
  <p class="hint">Groq renames models now and then. If the AI says a model was not found, paste a current model name here.</p></section>
<section class="panel"><h3>Data</h3><p class="sub">A full copy of your library, notes and profile. The Groq key is left out.</p>
  <button type="button" class="btn ghost" id="s-bk">Download backup (JSON)</button>
  <p class="hint">Need Notes or the unit graph editor? <a class="lnk" href="legacy.html">Open Classic view</a>.</p></section>`;

const prevPaint = () => { const u = prev || d.icon_url; $('s-prev').innerHTML = u ? `<img src="${esc(u)}" alt="">` : icon('lib', 26); $('s-rm').style.display = u ? '' : 'none'; };
const swPaint = () => { $('s-sw').innerHTML = SW.map(c => `<button type="button" class="sw${d.accent.toLowerCase() === c ? ' on' : ''}" style="--c:${c}" data-c="${c}" aria-label="Accent ${c}" aria-pressed="${d.accent.toLowerCase() === c}"></button>`).join(''); };
const live = () => { if (!hexOk(d.accent)) return; const n = parseInt(d.accent.slice(1), 16), m = c => Math.round(c + (255 - c) * .22).toString(16).padStart(2, '0'); const r = document.documentElement.style; r.setProperty('--accent', d.accent); r.setProperty('--accent-hi', '#' + m(n >> 16) + m((n >> 8) & 255) + m(n & 255)); };
const dirty = () => { const x = blob || JSON.stringify(d) !== JSON.stringify(cur); $('save').disabled = !x; $('dirty').textContent = x ? 'You have unsaved changes' : 'All changes saved'; };
$('s-name').value = d.site_name; $('s-hex').value = d.accent; $('s-key').value = d.groq_key; $('s-mf').value = d.model_fast; $('s-md').value = d.model_deep;
prevPaint(); swPaint(); dirty();

$('s-name').oninput = e => { d.site_name = e.target.value; dirty(); };
$('s-key').oninput = e => { d.groq_key = e.target.value.trim(); dirty(); };
$('s-mf').oninput = e => { d.model_fast = e.target.value.trim(); dirty(); };
$('s-md').oninput = e => { d.model_deep = e.target.value.trim(); dirty(); };
$('s-hex').oninput = e => { const v = e.target.value.trim(); if (hexOk(v)) { d.accent = v; swPaint(); live(); dirty(); } };
$('s-sw').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; d.accent = b.dataset.c; $('s-hex').value = d.accent; swPaint(); live(); dirty(); };
$('s-up').onclick = () => $('s-file').click();
$('s-rm').onclick = () => { blob = null; if (prev) URL.revokeObjectURL(prev); prev = null; d.icon_url = null; prevPaint(); dirty(); };
$('s-file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const b = await cropImage(f, { aspect: 1, out: [512, 512], title: 'Crop icon' }); if (!b) return;
  blob = b; if (prev) URL.revokeObjectURL(prev); prev = URL.createObjectURL(b); prevPaint(); dirty();
};

$('save').onclick = async () => {
  if (!d.site_name.trim()) return toast('Site name cannot be empty', 'error');
  if (!hexOk(d.accent)) return toast('Color must look like #6c7cff', 'error');
  const btn = $('save'); btn.disabled = true; btn.textContent = 'Saving…'; let up = null;
  try {
    const next = { ...d, site_name: d.site_name.trim() };
    if (blob) next.icon_url = up = await store.upload(blob, 'site');
    const saved = await saveSettings(next);
    if (cur.icon_url && cur.icon_url !== saved.icon_url) await store.removeUrl(cur.icon_url).catch(() => {});
    toast('Settings saved'); setTimeout(() => location.reload(), 500);
  } catch (err) {
    if (up) store.removeUrl(up).catch(() => {});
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
