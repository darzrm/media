import { state, STATUS, CATEGORIES, unitLabel, total, rate, saveEntry, deleteRow } from './db.js';
import { openModal, openMenu, icon, esc, toast } from './ui.js';
import { cropImage, fitImage } from './cropper.js';
import { searchMeta, SOURCES } from './meta.js';
import { openExtras } from './extras.js';
import * as store from './storage.js';
const RATE_LABEL = ['Slop', 'Horrible', 'Very bad', 'Bad', 'Average', 'Fine', 'Good', 'Great', 'Phenomenal', 'Masterpiece'];

export function openEditor(ex, onChange) {
  const t0 = ex?.tracks[0] || {};
  const f = { category: ex?.category || 'Anime', status: t0.status || 'planned', rating: ex?.rating || null, cover: ex?.cover_url || null, blob: null, preview: null, rest: (ex?.tracks || []).slice(1).map(t => ({ ...t })), groups: JSON.parse(JSON.stringify(ex?.meta?.rating_groups || [])), alt: null };
  const extra = ex && (ex.tracks.length > 1 || (ex.meta.rating_groups || []).length);
  const m = openModal(`<form id="ef" novalidate>
    <div class="m-head"><h3>${ex ? 'Edit entry' : 'New entry'}</h3><button type="button" class="icon-btn" data-x aria-label="Close">${icon('x')}</button></div>
    <div class="m-body">${ex ? '' : `<div class="msearch"><div class="row2" style="grid-template-columns:auto 1fr auto"><button type="button" class="select tool" id="ms-src"></button><input id="ms-q" placeholder="Search online to fill details" autocomplete="off"><button type="button" class="btn ghost" id="ms-go">Search</button></div><div id="ms-res" class="ms-res"></div></div>`}<div class="ed">
      <div class="ed-cover"><div class="cov" id="cov"></div><div class="cov-actions">
        <button type="button" class="btn ghost sm" id="pick">${icon('image', 15)}Upload cover</button>
        <button type="button" class="btn ghost sm" id="rm">Remove</button><small id="csize"></small>
        <input type="file" id="file" accept="image/*" hidden></div></div>
      <div>
        <label class="field"><span>Title</span><input id="f-title" maxlength="200" autocomplete="off" autofocus></label>
        <div class="row2"><div class="field"><span>Format</span><button type="button" class="select" id="f-cat"></button></div>
          <label class="field"><span>Rewatch or reread</span><input id="f-rw" type="number" min="0" inputmode="numeric"></label></div>
        <div class="field"><span>Status</span><div class="seg" id="f-status" role="group" aria-label="Status"></div></div>
        <div class="row2"><label class="field"><span id="lb-prog">Progress</span><input id="f-prog" type="number" min="0" inputmode="numeric"></label>
          <label class="field"><span>Total</span><input id="f-total" type="number" min="1" inputmode="numeric" placeholder="Unknown"></label></div>
        <div class="field"><span>Finished on</span><div class="row2" style="grid-template-columns:1fr auto"><input id="f-fin" placeholder="YYYY-MM-DD" inputmode="numeric" maxlength="10" autocomplete="off"><button type="button" class="btn ghost" id="f-today">Today</button></div></div>
        <div class="field"><span>Rating</span><div class="rate" id="f-rate"></div><p class="hint" id="rl"></p></div>
        <label class="field"><span>Genres</span><input id="f-gen" placeholder="Drama, Sci-Fi" autocomplete="off"></label>
        <label class="field"><span>Review</span><textarea id="f-rev" rows="3"></textarea></label>
        <div class="field"><span>Formats and unit ratings</span><button type="button" class="select" id="f-extra"><span id="ex-sum"></span>${icon('chev', 16)}</button></div>
      </div></div></div>
    <div class="m-foot" id="foot"></div></form>`);
  const $ = s => m.el.querySelector(s);
  $('#f-title').value = ex?.title || ''; $('#f-rw').value = ex?.rewatch || 0; $('#f-prog').value = t0.progress || 0;
  $('#f-total').value = t0.total_units || ''; $('#f-fin').value = t0.finish_date || '';
  const today = () => new Date().toLocaleDateString('sv-SE'); $('#f-today').onclick = () => { $('#f-fin').value = today(); }; $('#f-gen').value = (ex?.genres || []).join(', '); $('#f-rev').value = ex?.review || '';

  const paintCover = () => { const u = f.preview || f.cover; $('#cov').innerHTML = u ? `<img src="${esc(u)}" alt="">` : `<div class="ph">${icon('image', 28)}</div>`; $('#rm').style.display = u ? '' : 'none'; };
  const paintCat = () => { $('#f-cat').innerHTML = `<span>${esc(f.category)}</span>${icon('chev', 16)}`; $('#lb-prog').textContent = unitLabel(f.category) + 's done'; };
  const paintStatus = () => { $('#f-status').innerHTML = Object.entries(STATUS).map(([k, l]) => `<button type="button" class="opt-b${f.status === k ? ' on' : ''}" data-s="${k}" aria-pressed="${f.status === k}">${l}</button>`).join(''); };
  const paintRate = () => { $('#f-rate').innerHTML = RATE_LABEL.map((_, i) => `<button type="button" class="${f.rating === i + 1 ? 'on' : ''}" data-r="${i + 1}" aria-label="Rate ${i + 1}" aria-pressed="${f.rating === i + 1}">${i + 1}</button>`).join(''); $('#rl').textContent = f.rating ? `${f.rating}/10, ${RATE_LABEL[Math.min(9, Math.max(0, Math.round(f.rating) - 1))]}` : 'Not rated'; };
  const sum = () => { $('#ex-sum').textContent = `${f.rest.length} extra format${f.rest.length === 1 ? '' : 's'}, ${f.groups.length} rating group${f.groups.length === 1 ? '' : 's'}`; };
  paintCover(); paintCat(); paintStatus(); paintRate(); sum();
  $('#f-extra').onclick = () => openExtras({ rest: f.rest, groups: f.groups }, r => { f.rest = r.rest; f.groups = r.groups; sum(); });
  if (!ex) {
    let src = 'anime', items = [];
    const paintSrc = () => { $('#ms-src').innerHTML = `<span>${SOURCES.find(x => x.v === src).l}</span>${icon('chev', 16)}`; };
    paintSrc(); $('#ms-src').onclick = e => openMenu(e.currentTarget, SOURCES, src, v => { src = v; paintSrc(); });
    const run = async () => {
      const q = $('#ms-q').value.trim(); if (!q) return; const res = $('#ms-res'); res.innerHTML = '<p class="hint">Searching…</p>';
      try { items = await searchMeta(src, q); } catch { res.innerHTML = '<p class="hint">Lookup failed. Check your connection and try again.</p>'; return; }
      res.innerHTML = items.length ? items.map((it, i) => `<div class="ms-it">${it.cover ? `<img src="${esc(it.cover)}" alt="" loading="lazy">` : `<div class="ph">${icon('image', 16)}</div>`}<div><b>${esc(it.title)}</b><span>${esc(it.category)}${it.total ? ', ' + it.total + ' units' : ''}</span></div><button type="button" class="btn ghost sm" data-i="${i}">Fill</button></div>`).join('') : '<p class="hint">No results. Try another spelling or source.</p>';
    };
    $('#ms-go').onclick = run; $('#ms-q').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); run(); } });
    $('#ms-res').onclick = async e => {
      const b = e.target.closest('[data-i]'); if (!b) return; const it = items[+b.dataset.i]; b.disabled = true;
      $('#f-title').value = it.title; if (CATEGORIES.includes(it.category)) { f.category = it.category; paintCat(); }
      if (it.total) $('#f-total').value = it.total; if (it.genres.length) $('#f-gen').value = it.genres.join(', '); f.alt = it.alt;
      if (it.cover) {
        try { f.blob = await fitImage(await (await fetch(it.cover)).blob()); if (f.preview) URL.revokeObjectURL(f.preview); f.preview = URL.createObjectURL(f.blob); $('#csize').textContent = `${Math.round(f.blob.size / 1024)} KB`; }
        catch { f.blob = null; f.cover = it.cover; toast('Cover is linked from the source, not saved to your storage'); }
        paintCover();
      }
      $('#ms-res').innerHTML = ''; toast('Details filled in');
    };
  }

  $('#f-cat').onclick = e => openMenu(e.currentTarget, CATEGORIES.map(c => ({ v: c, l: c })), f.category, v => { f.category = v; paintCat(); });
  $('#f-status').onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; f.status = b.dataset.s; const t = total($('#f-total').value); if (f.status === 'completed') { if (t) $('#f-prog').value = t; if (!$('#f-fin').value) $('#f-fin').value = today(); } paintStatus(); };
  $('#f-rate').onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; const r = +b.dataset.r; f.rating = f.rating === r ? null : r; paintRate(); };
  $('#pick').onclick = () => $('#file').click();
  $('#rm').onclick = () => { f.cover = null; f.blob = null; if (f.preview) URL.revokeObjectURL(f.preview); f.preview = null; $('#csize').textContent = ''; paintCover(); };
  $('#file').onchange = async e => {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    const blob = await cropImage(file); if (!blob) return;
    if (f.preview) URL.revokeObjectURL(f.preview);
    f.blob = blob; f.preview = URL.createObjectURL(blob); $('#csize').textContent = `${Math.round(blob.size / 1024)} KB`; paintCover();
  };

  const foot = $('#foot'), normal = () => {
    foot.innerHTML = `${ex ? `<button type="button" class="btn danger" id="del">${icon('trash', 16)}Delete</button>` : ''}<span class="grow"></span><button type="button" class="btn ghost" data-x>Cancel</button><button type="submit" class="btn primary" id="save">${ex ? 'Save changes' : 'Add entry'}</button>`;
    foot.querySelectorAll('[data-x]').forEach(b => b.onclick = m.close);
    $('#del')?.addEventListener('click', () => {
      foot.innerHTML = `<div class="confirm"><p>Delete this entry${f.cover ? ' and its cover file' : ''}? This cannot be undone.</p><button type="button" class="btn ghost" id="no">Keep</button><button type="button" class="btn danger" id="yes">Delete</button></div>`;
      $('#no').onclick = normal; $('#yes').onclick = async e => {
        e.currentTarget.disabled = true;
        try { await deleteRow(ex.id); if (ex.cover_url) await store.removeUrl(ex.cover_url, ex.id).catch(() => {}); toast('Entry deleted'); onChange(); m.close(); }
        catch (err) { toast(err.message, 'error'); normal(); }
      };
    });
  }; normal();

  $('#ef').onsubmit = async e => {
    e.preventDefault();
    const title = $('#f-title').value.trim();
    if (!title) { $('#f-title').focus(); return toast('Enter a title first', 'error'); }
    const fin = $('#f-fin').value.trim();
    if (fin && (!/^\d{4}-\d{2}-\d{2}$/.test(fin) || isNaN(Date.parse(fin)))) { $('#f-fin').focus(); return toast('Use the date format YYYY-MM-DD', 'error'); }
    const btn = $('#save'); btn.disabled = true; btn.textContent = 'Saving…';
    let uploaded = null;
    try {
      let cover = f.cover;
      if (f.blob) cover = uploaded = await store.upload(f.blob, 'covers');
      const saved = await saveEntry({ title, category: f.category, status: f.status, progress: Math.max(0, parseInt($('#f-prog').value, 10) || 0), total: total($('#f-total').value),
        rating: rate(f.rating), rewatch: Math.max(0, parseInt($('#f-rw').value, 10) || 0), genres: $('#f-gen').value.split(',').map(s => s.trim()).filter(Boolean), review: $('#f-rev').value.trim(), cover, finish: fin, rest: f.rest, groups: f.groups, alt: f.alt || undefined }, ex);
      if (ex?.cover_url && ex.cover_url !== saved.cover_url) await store.removeUrl(ex.cover_url, ex.id).catch(() => {});
      toast(ex ? 'Changes saved' : 'Entry added'); onChange(); m.close();
    } catch (err) {
      if (uploaded) store.removeUrl(uploaded).catch(() => {});
      toast(err.message || 'Could not save', 'error'); btn.disabled = false; btn.textContent = ex ? 'Save changes' : 'Add entry';
    }
  };
}
