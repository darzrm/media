import { STATUS, CATEGORIES, unitLabel, total, rate, blankPart, fromEntry, saveEntry, deleteRow, getCached } from './db.js';
import { openModal, openMenu, icon, esc, toast } from './ui.js';
import { cropImage, fitImage } from './cropper.js';
import { searchMeta, SOURCES } from './meta.js';
import { openGroups } from './extras.js';
import * as store from './storage.js';
const RATE_LABEL = ['Slop', 'Horrible', 'Very bad', 'Bad', 'Average', 'Fine', 'Good', 'Great', 'Phenomenal', 'Masterpiece'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const today = () => new Date().toLocaleDateString('sv-SE');

export function openEditor(ex, onChange) {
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
  const $ = s => m.el.querySelector(s);
  $('#f-title').value = f.title; $('#f-rw').value = f.rewatch; $('#f-gen').value = f.genres.join(', '); $('#f-rev').value = f.review;

  const paintCover = () => { const u = f.preview || f.cover; $('#cov').innerHTML = u ? `<img src="${esc(u)}" alt="">` : `<div class="ph">${icon('image', 28)}</div>`; $('#rm').style.display = u ? '' : 'none'; };
  const paintRate = () => { $('#f-rate').innerHTML = RATE_LABEL.map((_, i) => `<button type="button" class="${f.rating === i + 1 ? 'on' : ''}" data-r="${i + 1}" aria-label="Rate ${i + 1}" aria-pressed="${f.rating === i + 1}">${i + 1}</button>`).join(''); $('#rl').textContent = f.rating ? `${f.rating}/10, ${RATE_LABEL[f.rating - 1]}` : 'Not rated'; };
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
  const paintParts = () => { $('#parts').innerHTML = f.parts.map(partCard).join(''); };
  paintParts();

  $('#parts').addEventListener('click', e => {
    const card = e.target.closest('.pcard'); if (!card) return; const i = +card.dataset.i, p = f.parts[i];
    const k = e.target.closest('[data-k]')?.dataset.k;
    if (k === 'cat') return openMenu(e.target.closest('[data-k]'), CATEGORIES.map(c => ({ v: c, l: c })), p.category, v => { p.category = v; if (!p.unit_label) p.unit_label = unitLabel(v); paintParts(); });
    if (k === 'rm') { f.parts.splice(i, 1); return paintParts(); }
    const sv = e.target.closest('[data-v]');
    if (sv && card.querySelector('[data-k="status"]').contains(sv)) {
      p.status = sv.dataset.v;
      if (p.status === 'completed') { const t = total(p.total_units); if (t) p.progress = t; p.finish_date = p.finish_date || today(); }
      return paintParts();
    }
  });
  $('#parts').addEventListener('input', e => {
    const card = e.target.closest('.pcard'); if (!card) return; const p = f.parts[+card.dataset.i], k = e.target.dataset.k;
    if (k === 'name') p.name = e.target.value; else if (k === 'prog') p.progress = Math.max(0, parseInt(e.target.value, 10) || 0);
    else if (k === 'tot') p.total_units = total(e.target.value); else if (k === 'start') p.start_date = e.target.value.trim(); else if (k === 'fin') p.finish_date = e.target.value.trim();
  });
  $('#add-part').onclick = () => { f.parts.push(blankPart(f.parts[0]?.category || 'Anime')); paintParts(); };
  $('#f-rate').onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; const r = +b.dataset.r; f.rating = f.rating === r ? null : r; paintRate(); };
  $('#f-groups').onclick = () => openGroups(f.groups, g => { f.groups = g; });

  $('#pick').onclick = () => $('#file').click();
  $('#rm').onclick = () => { f.cover = null; f.blob = null; if (f.preview) URL.revokeObjectURL(f.preview); f.preview = null; $('#csize').textContent = ''; paintCover(); };
  $('#file').onchange = async e => {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    const blob = await cropImage(file); if (!blob) return;
    if (f.preview) URL.revokeObjectURL(f.preview);
    f.blob = blob; f.preview = URL.createObjectURL(blob); $('#csize').textContent = `${Math.round(blob.size / 1024)} KB`; paintCover();
  };

  if (!ex) {
    const SRC = SOURCES; let srcKey = SRC[0].v;
    $('#ms-src').innerHTML = `<span>${SRC[0].l}</span>${icon('chev', 16)}`;
    $('#ms-src').onclick = e => openMenu(e.currentTarget, SRC, srcKey, v => { srcKey = v; $('#ms-src').innerHTML = `<span>${SRC.find(s => s.v === v).l}</span>${icon('chev', 16)}`; });
    const run = async () => {
      const q = $('#ms-q').value.trim(); if (!q) return; const res = $('#ms-res'); res.innerHTML = '<p class="hint">Searching…</p>';
      try {
        const items = await searchMeta(srcKey, q);
        res.innerHTML = items.length ? items.map((it, i) => `<button type="button" class="res" data-i="${i}">${it.cover ? `<img src="${esc(it.cover)}" alt="" loading="lazy">` : `<div class="ph">${icon('image', 18)}</div>`}<div><b>${esc(it.title)}</b><span>${esc(it.sub || '')}</span></div></button>`).join('') : '<p class="hint">No results. Try another spelling.</p>';
        res.dataset.items = JSON.stringify(items);
      } catch { res.innerHTML = '<p class="hint">Could not reach the search service.</p>'; }
    };
    $('#ms-go').onclick = run; $('#ms-q').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); run(); } });
    $('#ms-res').onclick = async e => {
      const b = e.target.closest('[data-i]'); if (!b) return;
      const it = JSON.parse($('#ms-res').dataset.items || '[]')[+b.dataset.i]; if (!it) return;
      $('#f-title').value = it.title; const p = f.parts[0];
      if (it.category) { p.category = it.category; p.unit_label = unitLabel(it.category); }
      if (it.total) p.total_units = it.total;
      if (it.genres?.length) $('#f-gen').value = it.genres.join(', ');
      if (it.cover && !f.blob) { f.cover = it.cover; paintCover(); }
      paintParts(); $('#ms-res').innerHTML = ''; $('#ms-q').value = ''; toast('Details filled in');
    };
  }

  const foot = $('#foot'), normal = () => {
    foot.innerHTML = `${ex ? `<button type="button" class="btn danger" id="del">${icon('trash', 16)}<span class="lbl">Delete</span></button>` : ''}<span class="grow"></span><button type="button" class="btn ghost" data-x>Cancel</button><button type="submit" class="btn primary" id="save">${ex ? 'Save changes' : 'Add entry'}</button>`;
    foot.querySelectorAll('[data-x]').forEach(b => b.onclick = m.close);
    $('#del')?.addEventListener('click', async () => {
      const doDelete = async btn => {
        btn.disabled = true;
        try { await deleteRow(ex.id); if (ex.cover_url) await store.removeUrl(ex.cover_url, ex.id).catch(() => {}); toast('Entry deleted'); onChange(); m.close(); }
        catch (err) { toast(err.message, 'error'); normal(); }
      };
      if (getCached().confirm_delete === false) return doDelete($('#del'));
      foot.innerHTML = `<div class="confirm"><p>Delete this entry${f.cover ? ' and its cover file' : ''}? This cannot be undone.</p><button type="button" class="btn ghost" id="no">Keep</button><button type="button" class="btn danger" id="yes">Delete</button></div>`;
      $('#no').onclick = normal; $('#yes').onclick = e => doDelete(e.currentTarget);
    });
  }; normal();

  $('#ef').onsubmit = async e => {
    e.preventDefault();
    const title = $('#f-title').value.trim();
    if (!title) { $('#f-title').focus(); return toast('Enter a title first', 'error'); }
    if (!f.parts.length) return toast('Add at least one part', 'error');
    for (const p of f.parts) if (p.finish_date && (!DATE.test(p.finish_date) || isNaN(Date.parse(p.finish_date))) || p.start_date && (!DATE.test(p.start_date) || isNaN(Date.parse(p.start_date))))
      return toast('Use the date format YYYY-MM-DD', 'error');
    const btn = $('#save'); btn.disabled = true; btn.textContent = 'Saving…'; let uploaded = null;
    try {
      f.title = title; f.rewatch = Math.max(0, parseInt($('#f-rw').value, 10) || 0); f.genres = $('#f-gen').value.split(',').map(s => s.trim()).filter(Boolean); f.review = $('#f-rev').value.trim();
      if (f.blob) f.cover = uploaded = await store.upload(f.blob, 'covers');
      const prevCover = ex?.cover_url;
      const saved = await saveEntry(f, ex);
      if (prevCover && prevCover !== saved.cover_url) await store.removeUrl(prevCover, ex.id).catch(() => {});
      toast(ex ? 'Changes saved' : 'Entry added'); onChange(); m.close();
    } catch (err) {
      if (uploaded) store.removeUrl(uploaded).catch(() => {});
      toast(err.message || 'Could not save', 'error'); btn.disabled = false; btn.textContent = ex ? 'Save changes' : 'Add entry';
    }
  };
}
