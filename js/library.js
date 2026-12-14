import { state, STATUS, CATEGORIES, getCached } from './db.js';
import { esc, icon, openMenu, openModal } from './ui.js';
const SORTS = [{ v: 'updated', l: 'Recently updated' }, { v: 'updated_asc', l: 'Oldest updated' }, { v: 'title', l: 'Title A to Z' }, { v: 'title_desc', l: 'Title Z to A' },
  { v: 'rating', l: 'Rating, highest first' }, { v: 'rating_asc', l: 'Rating, lowest first' }, { v: 'units', l: 'Units, most first' }, { v: 'units_asc', l: 'Units, fewest first' },
  { v: 'progress', l: 'Progress, most complete' }, { v: 'progress_asc', l: 'Progress, least complete' }];
const saved = (() => { try { return JSON.parse(localStorage.getItem('ml2_prefs')) || {}; } catch { return {}; } })();
const defs = getCached();
const q = { search: '', status: 'all', cat: 'all', units: 'all', graph: 'all', review: 'all', sort: saved.sort || defs.default_sort || 'updated', view: saved.view || defs.default_view || 'grid' };
if (!SORTS.some(x => x.v === q.sort)) q.sort = 'updated';
const hasGraph = e => (e.meta?.rating_groups || []).some(g => (g.units || []).length);
const $ = id => document.getElementById(id);
const sel = new Set(); let batch = false, lastRows = [];
const chk = e => batch ? `<span class="chk${sel.has(e.id) ? ' on' : ''}">${icon('check', 14)}</span>` : '';
const store = () => localStorage.setItem('ml2_prefs', JSON.stringify({ sort: q.sort, view: q.view }));

function filtered() {
  const s = q.search.trim().toLowerCase();
  const r = state.entries.filter(e => (q.status === 'all' || e.status === q.status) && (q.cat === 'all' || e.categories.includes(q.cat))
    && (q.units === 'all' || (q.units === 'known' ? e.total != null : e.total == null))
    && (q.graph === 'all' || (q.graph === 'has' ? hasGraph(e) : !hasGraph(e)))
    && (q.review === 'all' || (q.review === 'has' ? !!e.review : !e.review))
    && (!s || [e.title, ...e.alt, ...e.genres, ...e.tags, e.review, e.category].some(x => String(x || '').toLowerCase().includes(s))));
  const pct = e => e.total ? e.progress / e.total : (e.progress > 0 ? 0.0001 : -1);
  const t = (a, b) => a.title.localeCompare(b.title);
  const by = {
    updated: (a, b) => new Date(b.updated_at || 0) - new Date(a.updated_at || 0), updated_asc: (a, b) => new Date(a.updated_at || 0) - new Date(b.updated_at || 0),
    title: t, title_desc: (a, b) => t(b, a),
    rating: (a, b) => (b.rating ?? -1) - (a.rating ?? -1) || t(a, b), rating_asc: (a, b) => (a.rating ?? 99) - (b.rating ?? 99) || t(a, b),
    units: (a, b) => b.progress - a.progress || t(a, b), units_asc: (a, b) => a.progress - b.progress || t(a, b),
    progress: (a, b) => pct(b) - pct(a) || t(a, b), progress_asc: (a, b) => pct(a) - pct(b) || t(a, b) };
  return r.sort(by[q.sort]);
}
const activeFilters = () => ['status', 'cat', 'units', 'graph', 'review'].filter(k => q[k] !== 'all').length;
const UNITS = { eps: 'episodes', ep: 'episodes', ch: 'chapters', chap: 'chapters', vol: 'volumes' };
const unitText = u => { const l = String(u || 'episode').toLowerCase().trim(); return UNITS[l] || (l.endsWith('s') ? l : l + 's'); };
const cover = e => e.cover_url ? `<img src="${esc(e.cover_url)}" alt="" loading="lazy" decoding="async">` : `<div class="ph">${icon('image', 28)}</div>`;

function card(e) {
  const c = `style="--c:var(--s-${e.status})"`, pct = e.total ? Math.min(100, Math.round(e.progress / e.total * 100)) : 0;
  const showBar = e.progress > 0 || e.total;
  return `<button class="card${sel.has(e.id) ? ' sel' : ''}" type="button" data-id="${esc(e.id)}" ${c} aria-label="${esc(e.title)}, ${STATUS[e.status]}${e.rating ? ', rated ' + e.rating + ' of 10' : ''}">
    <div class="cover">${cover(e)}${chk(e)}${e.rating ? `<span class="rt">${e.rating}</span>` : ''}<span class="pill">${STATUS[e.status]}</span></div>
    <div class="meta"><b>${esc(e.title)}</b>${showBar ? `<i class="prog${e.total ? '' : ' unk'}"><u style="width:${pct}%"></u></i>` : ''}</div>
    <span class="pill">${STATUS[e.status]}</span><span class="lr">${e.rating ? e.rating + ' / 10' : ''}</span></button>`;
}

export function render() {
  const all = state.entries, rows = filtered(), grid = $('items'); paintBar(rows);
  grid.className = 'grid' + (q.view === 'list' ? ' list' : '');
  $('count').textContent = `${all.length} ${all.length === 1 ? 'title' : 'titles'}${rows.length !== all.length ? `, ${rows.length} shown` : ''}`;
  const n = k => all.filter(e => e.status === k).length;
  $('chips').hidden = true;
  const nf = activeFilters(); $('cat').innerHTML = `${icon('filter', 16)}<span>Filter</span>${nf ? `<em class="bdg">${nf}</em>` : ''}`;
  $('sort').innerHTML = `${icon('sort', 16)}<span>Sort</span>`; $('sort').title = SORTS.find(s => s.v === q.sort).l;
  $('v-grid').classList.toggle('on', q.view === 'grid'); $('v-list').classList.toggle('on', q.view === 'list');
  if (!rows.length) {
    grid.innerHTML = all.length
      ? `<div class="empty"><h3>No matches</h3><p>Try a different search or clear the filters.</p><button class="btn ghost" type="button" data-clear>Clear filters</button></div>`
      : `<div class="empty"><h3>Your library is empty</h3><p>Add the first title you watched or read.</p><button class="btn primary" type="button" data-add>${icon('plus')}Add entry</button></div>`;
    return;
  }
  grid.innerHTML = rows.map(card).join('');
}

function paintBar(rows) {
  lastRows = rows; const bar = $('bbar'); if (!bar) return;
  bar.hidden = !batch; $('batch').textContent = batch ? 'Done' : 'Select';
  $('b-count').textContent = `${sel.size} selected`; $('b-edit').disabled = $('b-del').disabled = !sel.size;
  $('b-all').textContent = rows.length && rows.every(e => sel.has(e.id)) ? 'Clear' : 'Select all';
}
export const isBatch = () => batch;
export const selectedIds = () => new Set(sel);
export function setBatch(on) { batch = on; if (!on) sel.clear(); render(); }
export function selectAllToggle() { const all = lastRows.every(e => sel.has(e.id)); lastRows.forEach(e => all ? sel.delete(e.id) : sel.add(e.id)); render(); }

export function skeleton() { $('items').className = 'grid'; $('items').innerHTML = Array(12).fill('<div class="card sk"><div class="cover"></div></div>').join(''); }
export function showError(msg, retry) {
  $('items').innerHTML = `<div class="empty"><h3>Could not load your library</h3><p>${esc(msg)}</p><button class="btn ghost" type="button" id="retry">Try again</button></div>`;
  $('retry').onclick = retry; $('count').textContent = '';
}

export function initLibrary({ onOpen, onAdd }) {
  let t; $('search').addEventListener('input', e => { const v = e.target.value; clearTimeout(t); t = setTimeout(() => { q.search = v; render(); }, 180); });
  $('cat').onclick = openFilter;
  $('sort').onclick = e => openMenu(e.currentTarget, SORTS, q.sort, v => { q.sort = v; store(); render(); });
  $('v-grid').onclick = () => { q.view = 'grid'; store(); render(); };
  $('v-list').onclick = () => { q.view = 'list'; store(); render(); };
  $('items').addEventListener('click', e => {
    const c = e.target.closest('.card[data-id]');
    if (c && batch) { const id = c.dataset.id; sel.has(id) ? sel.delete(id) : sel.add(id); c.classList.toggle('sel', sel.has(id)); c.querySelector('.chk')?.classList.toggle('on', sel.has(id)); return paintBar(lastRows); }
    if (c) return onOpen(state.entries.find(x => x.id === c.dataset.id));
    if (e.target.closest('[data-add]')) onAdd();
    if (e.target.closest('[data-clear]')) { q.status = q.cat = q.units = q.graph = q.review = 'all'; q.search = ''; $('search').value = ''; render(); }
  });
  $('items').addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.replaceWith(Object.assign(document.createElement('div'), { className: 'ph', innerHTML: icon('image', 28) })); }, true);
  addEventListener('keydown', e => { if (e.key === 'Escape' && batch && !document.querySelector('.overlay,#menu')) return setBatch(false);
    if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName) && !document.querySelector('.overlay')) { e.preventDefault(); $('search').focus(); } });
}


function openFilter() {
  const cats = [...new Set([...CATEGORIES, ...state.entries.flatMap(e => e.categories)])].filter(c => c && (CATEGORIES.includes(c) || state.entries.some(e => e.categories.includes(c))));
  const groups = [
    ['status', 'Status', [['all', 'All'], ...Object.entries(STATUS)]],
    ['cat', 'Category', [['all', 'All'], ...cats.map(c => [c, c])]],
    ['units', 'Units', [['all', 'All'], ['known', 'Total known'], ['unknown', 'Total unknown']]],
    ['graph', 'Graph', [['all', 'All'], ['has', 'Has graph'], ['none', 'No graph']]],
    ['review', 'Review', [['all', 'All'], ['has', 'Has review'], ['none', 'No review']]]];
  const m = openModal(`<div class="m-head"><h3>Filter</h3><button type="button" class="icon-btn" data-x aria-label="Close">${icon('x')}</button></div><div class="m-body" id="fb"></div>
    <div class="m-foot"><button type="button" class="btn ghost" id="f-reset">Reset</button><span class="grow"></span><button type="button" class="btn primary" id="f-done"></button></div>`, { size: 'sm' });
  const body = m.el.querySelector('#fb'), done = m.el.querySelector('#f-done');
  const paint = () => {
    body.innerHTML = groups.map(([k, l, opts]) => `<div class="field"><span>${l}</span><div class="seg-sm" data-g="${k}">${opts.map(([v, t]) => `<button type="button" class="${q[k] === v ? 'on' : ''}" data-v="${esc(v)}" aria-pressed="${q[k] === v}">${esc(t)}</button>`).join('')}</div></div>`).join('');
    done.textContent = `Show ${filtered().length}`;
  };
  paint();
  body.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; q[b.parentElement.dataset.g] = b.dataset.v; render(); paint(); };
  m.el.querySelector('#f-reset').onclick = () => { q.status = q.cat = q.units = q.graph = q.review = 'all'; render(); paint(); };
  done.onclick = m.close;
}
