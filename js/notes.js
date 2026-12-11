import { sb, state, loadAll } from './db.js';
import { mountShell } from './shell.js';
import { icon, esc, toast, openModal } from './ui.js';
import { fitImage } from './cropper.js';
import * as store from './storage.js';
await mountShell('notes.html');
const $ = id => document.getElementById(id);
$('new').innerHTML = icon('plus') + 'New note'; $('ico-search').innerHTML = icon('search', 16);

// ---- format catatan lama: komentar meta + HTML
const META = /^<!--ML_NOTE_META:(.*?)-->\s*([\s\S]*)$/;
function parse(raw) {
  const s = String(raw || ''), m = s.match(META);
  if (m) { try { const j = JSON.parse(m[1]); return { category: j.category || 'Journal', tags: Array.isArray(j.tags) ? j.tags : [], html: m[2] || '' }; } catch {} }
  return { category: 'Journal', tags: [], html: s };
}
const pack = (category, tags, html) => `<!--ML_NOTE_META:${JSON.stringify({ category: category || 'Journal', tags })}-->${html}`;

// ---- sanitizer allowlist (DOMParser tidak menjalankan skrip atau memuat gambar)
const ALLOW = { P: [], BR: [], B: [], STRONG: [], I: [], EM: [], U: [], S: [], H1: [], H2: [], H3: [], UL: [], OL: [], LI: [], BLOCKQUOTE: [], CODE: [], PRE: [], HR: [], DIV: [], SPAN: ['class', 'data-media-id', 'data-open-graph', 'contenteditable'], A: ['href'], IMG: ['src', 'alt'] };
const DROP = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'LINK', 'META', 'SVG', 'MATH', 'FORM', 'INPUT', 'TEXTAREA', 'BUTTON', 'BASE', 'NOSCRIPT', 'TEMPLATE']);
function clean(html) {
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
  walk(doc.body); return doc.body.innerHTML;
}
const text = html => (new DOMParser().parseFromString(html, 'text/html').body.textContent || '').replace(/\s+/g, ' ').trim();
const imgs = html => [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('img')].map(i => i.getAttribute('src')).filter(Boolean);

// ---- data
let notes = [], cat = 'all', tag = null, q = '';
const norm = r => ({ ...r, ...parse(r.content) });
async function load() {
  const { data, error } = await sb.from('notes').select('*').order('created_at', { ascending: false });
  if (error) { $('list').innerHTML = `<div class="empty"><h3>Could not load notes</h3><p>${esc(error.message)}</p></div>`; return; }
  notes = (data || []).map(norm); render();
}
const ago = d => { const s = (Date.now() - new Date(d)) / 1000; if (s < 3600) return Math.max(1, Math.round(s / 60)) + ' min ago'; if (s < 86400) return Math.round(s / 3600) + ' h ago'; if (s < 2592000) return Math.round(s / 86400) + ' d ago'; return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); };
function render() {
  const cats = [...new Set(notes.map(n => n.category))];
  $('chips').innerHTML = [['all', 'All', notes.length], ...cats.map(c => [c, c, notes.filter(n => n.category === c).length])].map(([k, l, c]) => `<button type="button" class="chip${cat === k ? ' on' : ''}" data-c="${esc(k)}" aria-pressed="${cat === k}">${esc(l)}<em>${c}</em></button>`).join('') + (tag ? `<button type="button" class="chip on" data-t="">Tag: ${esc(tag)} ×</button>` : '');
  const s = q.trim().toLowerCase();
  const rows = notes.filter(n => (cat === 'all' || n.category === cat) && (!tag || n.tags.includes(tag)) && (!s || (text(n.html) + ' ' + n.tags.join(' ')).toLowerCase().includes(s)));
  $('count').textContent = `${notes.length} ${notes.length === 1 ? 'note' : 'notes'}${rows.length !== notes.length ? `, ${rows.length} shown` : ''}`;
  $('list').innerHTML = rows.length ? rows.map(n => { const im = imgs(n.html)[0]; return `<button type="button" class="ncard" data-id="${esc(n.id)}"><p>${esc(text(n.html).slice(0, 320)) || '(image only)'}</p>${im ? `<img src="${esc(im)}" alt="" loading="lazy">` : ''}<span class="nmeta"><span>${esc(n.category)}</span>${n.tags.map(t => `<span class="tg">${esc(t)}</span>`).join('')}<span>${ago(n.updated_at || n.created_at)}</span></span></button>`; }).join('')
    : `<div class="empty"><h3>${notes.length ? 'No matches' : 'No notes yet'}</h3><p>${notes.length ? 'Try a different search or filter.' : 'Write down thoughts, theories or quotes about what you watch and read.'}</p></div>`;
}
$('chips').onclick = e => { const c = e.target.closest('[data-c]'), t = e.target.closest('[data-t]'); if (c) cat = c.dataset.c; else if (t) tag = null; else return; render(); };
$('search').oninput = e => { q = e.target.value; render(); };
$('list').onclick = e => { const c = e.target.closest('.ncard'); if (c) edit(notes.find(n => n.id === c.dataset.id)); };
$('new').onclick = () => edit(null);

// ---- editor
function edit(note) {
  const created = new Set(); let saved = false;
  const cats = [...new Set(['Journal', 'Review', 'Theory', 'Idea', 'Quote', ...notes.map(n => n.category)])];
  const m = openModal(`<form id="nf" novalidate><div class="m-head"><h3>${note ? 'Edit note' : 'New note'}</h3><button type="button" class="icon-btn" data-x aria-label="Close">${icon('x')}</button></div>
    <div class="m-body"><div class="row2"><label class="field"><span>Category</span><input id="n-cat" maxlength="30" autocomplete="off"></label><label class="field"><span>Tags</span><input id="n-tags" placeholder="comma, separated" autocomplete="off"></label></div>
    <div class="sugg">${cats.slice(0, 8).map(c => `<button type="button" class="chip" data-sc="${esc(c)}">${esc(c)}</button>`).join('')}</div><div style="height:14px"></div>
    <div class="tb" id="tb"><button type="button" data-c="bold" aria-label="Bold"><b>B</b></button><button type="button" data-c="italic" aria-label="Italic"><i>I</i></button><button type="button" data-c="underline" aria-label="Underline"><u>U</u></button><button type="button" data-c="h" aria-label="Heading">H</button><button type="button" data-c="insertUnorderedList" aria-label="Bullet list">${icon('list', 16)}</button><button type="button" data-c="insertOrderedList" aria-label="Numbered list">1.</button><button type="button" data-c="quote" aria-label="Quote">“</button><button type="button" data-c="link" aria-label="Link">${icon('link', 16)}</button><button type="button" data-c="image" aria-label="Insert image">${icon('image', 16)}</button><button type="button" data-c="mention" aria-label="Mention a title">@</button></div>
    <div class="rich" id="rich" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Note body" data-ph="Write something…"></div><input type="file" id="n-file" accept="image/*" hidden></div>
    <div class="m-foot" id="foot"></div></form>`);
  const $$ = s => m.el.querySelector(s), rich = $$('#rich');
  $$('#n-cat').value = note?.category || 'Journal'; $$('#n-tags').value = (note?.tags || []).join(', '); rich.innerHTML = clean(note?.html || '');
  m.el.querySelector('.sugg').onclick = e => { const b = e.target.closest('[data-sc]'); if (b) $$('#n-cat').value = b.dataset.sc; };
  const exec = (c, v) => { rich.focus(); document.execCommand(c, false, v); };
  $$('#tb').addEventListener('mousedown', e => e.preventDefault());
  $$('#tb').onclick = async e => {
    const b = e.target.closest('[data-c]'); if (!b) return; const c = b.dataset.c;
    if (c === 'h') exec('formatBlock', document.queryCommandValue('formatBlock').toLowerCase() === 'h3' ? 'p' : 'h3');
    else if (c === 'quote') exec('formatBlock', document.queryCommandValue('formatBlock').toLowerCase() === 'blockquote' ? 'p' : 'blockquote');
    else if (c === 'link') askUrl(u => exec('createLink', u));
    else if (c === 'image') $$('#n-file').click();
    else if (c === 'mention') mention(html => exec('insertHTML', html));
    else exec(c);
  };
  $$('#n-file').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return; toast('Uploading image…');
    try { const url = await store.upload(await fitImage(f, [1200, 1200]), 'notes'); created.add(url); exec('insertHTML', `<img src="${esc(url)}" alt=""><br>`); }
    catch (err) { toast(err.message || 'Upload failed', 'error'); }
  };
  const normal = () => {
    $$('#foot').innerHTML = `${note ? `<button type="button" class="btn danger" id="del">${icon('trash', 16)}Delete</button>` : ''}<span class="grow"></span><button type="button" class="btn ghost" id="cx">Cancel</button><button type="submit" class="btn primary" id="save">Save note</button>`;
    $$('#cx').onclick = m.close;
    $$('#del')?.addEventListener('click', () => {
      $$('#foot').innerHTML = `<div class="confirm"><p>Delete this note and its images?</p><button type="button" class="btn ghost" id="no">Keep</button><button type="button" class="btn danger" id="yes">Delete</button></div>`;
      $$('#no').onclick = normal;
      $$('#yes').onclick = async () => { try { const { error } = await sb.from('notes').delete().eq('id', note.id); if (error) throw error; for (const u of imgs(note.html)) await store.removeUrl(u).catch(() => {}); saved = true; toast('Note deleted'); m.close(); load(); } catch (err) { toast(err.message, 'error'); normal(); } };
    });
  }; normal();
  $$('#nf').onsubmit = async e => {
    e.preventDefault(); const body = clean(rich.innerHTML).trim();
    if (!text(body) && !body.includes('<img')) return toast('Write something or add an image first', 'error');
    const category = $$('#n-cat').value.trim() || 'Journal', tags = [...new Set($$('#n-tags').value.split(',').map(s => s.trim()).filter(Boolean))];
    const btn = $$('#save'); btn.disabled = true; btn.textContent = 'Saving…'; const content = pack(category, tags, body);
    try {
      let r = note ? await sb.from('notes').update({ content, updated_at: new Date().toISOString() }).eq('id', note.id) : await sb.from('notes').insert([{ content }]);
      if (r.error && /updated_at/.test(r.error.message) && note) r = await sb.from('notes').update({ content }).eq('id', note.id);
      if (r.error) throw r.error;
      const keep = new Set(imgs(body)); for (const u of imgs(note?.html || '')) if (!keep.has(u)) await store.removeUrl(u).catch(() => {});
      saved = true; toast('Note saved'); m.close(); load();
    } catch (err) { toast(err.message || 'Could not save', 'error'); btn.disabled = false; btn.textContent = 'Save note'; }
  };
  const orig = m.close; // gambar yang diunggah tapi tidak jadi disimpan ikut dibersihkan
  new MutationObserver((_, o) => { if (!document.body.contains(m.el)) { o.disconnect(); if (!saved) created.forEach(u => store.removeUrl(u).catch(() => {})); } }).observe(document.body, { childList: true, subtree: true });
}

function askUrl(done) {
  const m = openModal(`<div class="m-head"><h3>Add link</h3></div><div class="m-body"><input id="u" placeholder="https://" inputmode="url" autocomplete="off" autofocus aria-label="Link address"></div><div class="m-foot"><button type="button" class="btn ghost" data-x>Cancel</button><button type="button" class="btn primary" id="ok">Add</button></div>`, { size: 'sm' });
  m.el.querySelector('#ok').onclick = () => { const v = m.el.querySelector('#u').value.trim(); if (!/^https?:\/\//i.test(v)) return toast('Link must start with http:// or https://', 'error'); m.close(); setTimeout(() => done(v), 200); };
}
async function mention(done) {
  if (!state.entries.length) await loadAll().catch(() => {});
  const m = openModal(`<div class="m-head"><h3>Mention a title</h3><button type="button" class="icon-btn" data-x aria-label="Close">${icon('x')}</button></div><div class="m-body"><input id="mq" placeholder="Search your library" autocomplete="off" autofocus aria-label="Search library"><div class="rlist" id="mr"></div></div>`, { size: 'sm' });
  const out = m.el.querySelector('#mr'), inp = m.el.querySelector('#mq'); let hits = [];
  const paint = () => { const s = inp.value.trim().toLowerCase(); hits = state.entries.filter(e => !s || e.title.toLowerCase().includes(s)).slice(0, 8); out.innerHTML = hits.length ? hits.map((e, i) => `<button type="button" class="res" data-i="${i}">${e.cover_url ? `<img src="${esc(e.cover_url)}" alt="" loading="lazy">` : `<div class="ph">${icon('image', 18)}</div>`}<div><b>${esc(e.title)}</b><span>${esc(e.category)}</span></div></button>`).join('') : '<p class="hint">No matches.</p>'; };
  inp.oninput = paint; paint();
  out.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const it = hits[+b.dataset.i]; m.close(); setTimeout(() => done(`<span class="note-tag-chip" contenteditable="false" data-media-id="${esc(it.id)}" data-open-graph="0">@${esc(it.title)}</span>&nbsp;`), 200); };
}

await loadAll().catch(() => {});
await load();
