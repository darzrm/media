import { state, loadAll, STATUS, loadProfile, total } from './db.js';
import { icon, esc } from './ui.js';

import { mountShell } from './shell.js';
await mountShell('stats.html');
const $ = id => document.getElementById(id);

let DUR = {};
const COL = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)', 'var(--c6)'];
const SCOL = { completed: 'var(--s-completed)', ongoing: 'var(--s-ongoing)', planned: 'var(--s-planned)', on_hold: 'var(--s-on_hold)', dropped: 'var(--s-dropped)' };
const n0 = n => Number(n).toLocaleString();
const avgOf = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
const one = v => v == null ? '–' : v.toFixed(1);
let cat = 'all';

function group(rows, keys) {
  const m = new Map();
  rows.forEach(e => keys(e).forEach(k => { const g = m.get(k) || { n: 0, r: [] }; g.n++; if (e.rating) g.r.push(e.rating); m.set(k, g); }));
  return [...m].map(([k, g]) => ({ k, n: g.n, avg: avgOf(g.r) })).sort((a, b) => b.n - a.n || a.k.localeCompare(b.k));
}
const cover = e => e.cover_url ? `<img src="${esc(e.cover_url)}" alt="" loading="lazy" decoding="async">` : `<div class="ph">${icon('image', 26)}</div>`;

function hrows(list, max, color) {
  return list.map((g, i) => `<div class="hrow" data-tip="${esc(g.k)}: ${g.n}${g.avg != null ? ', avg ' + one(g.avg) : ''}"><span class="nm">${esc(g.k)}</span><span class="tr"><i style="--w:${Math.max(3, g.n / max * 100)}%;--c:${color || 'var(--c2)'}"></i></span><span class="vl"><b>${g.n}</b>${g.avg != null ? ' · ' + one(g.avg) : ''}</span></div>`).join('');
}

function donut(list) {
  const R = 54, C = 2 * Math.PI * R, tot = list.reduce((s, g) => s + g.n, 0); let off = 0;
  const arcs = list.map((g, i) => { const len = g.n / tot * C, s = `<circle cx="75" cy="75" r="${R}" style="stroke:${COL[i % COL.length]}" stroke-dasharray="${len - 2} ${C - len + 2}" stroke-dashoffset="${-off}" data-tip="${esc(g.k)}: ${g.n}"></circle>`; off += len; return s; }).join('');
  const legend = list.map((g, i) => `<div class="dotrow" style="--c:${COL[i % COL.length]}"><span class="nm">${esc(g.k)}</span><span class="vl">${g.n}${g.avg != null ? ' · ' + one(g.avg) : ''}</span></div>`).join('');
  return `<div class="donut"><div class="mid"><svg viewBox="0 0 150 150" aria-hidden="true"><circle cx="75" cy="75" r="${R}" stroke="var(--surface-2)"></circle>${arcs}</svg><div><b>${tot}</b><span>titles</span></div></div><div>${legend}</div></div>`;
}

function render() {
  const all = state.entries, rows = cat === 'all' ? all : all.filter(e => e.categories.includes(cat));
  $('count').textContent = `${rows.length} ${rows.length === 1 ? 'title' : 'titles'}${cat === 'all' ? '' : ' in ' + cat}`;
  const cats = group(all, e => e.categories);
  $('chips').innerHTML = [['all', 'All', all.length], ...cats.map(c => [c.k, c.k, c.n])].map(([k, l, c]) => `<button type="button" class="chip${cat === k ? ' on' : ''}" data-c="${esc(k)}" aria-pressed="${cat === k}">${esc(l)}<em>${c}</em></button>`).join('');
  if (!rows.length) { $('dash').innerHTML = `<div class="panel"><div class="pe">Nothing to chart yet. Add a few titles in the Library first.</div></div>`; return; }

  const rated = rows.filter(e => e.rating), avg = avgOf(rated.map(e => e.rating));
  const done = rows.filter(e => e.status === 'completed').length, rew = rows.reduce((s, e) => s + e.rewatch, 0);
  const dist = Array(10).fill(0); rated.forEach(e => dist[Math.min(9, Math.max(0, Math.round(e.rating) - 1))]++);
  const dmax = Math.max(1, ...dist);
  const units = {}; rows.forEach(e => { const u = (e.unit || 'Episode') + 's'; units[u] = (units[u] || 0) + e.progress; });
  const unitTxt = Object.entries(units).filter(([, v]) => v).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([u, v]) => `${n0(v)} ${u.toLowerCase()}`).join(', ') || 'No progress logged';
  const byStatus = Object.keys(STATUS).map(k => ({ k, n: rows.filter(e => e.status === k).length })).filter(s => s.n);
  const genres = group(rows, e => e.genres).slice(0, 10), gmax = Math.max(1, ...genres.map(g => g.n));
  const fmts = group(rows, e => e.categories);
  const top = [...rated].sort((a, b) => b.rating - a.rating || b.rewatch - a.rewatch || a.title.localeCompare(b.title)).slice(0, 10);
  const ongoing = rows.filter(e => e.status === 'ongoing').slice(0, 6);
  const allParts = rows.flatMap(e => e.tracks.map(t => ({ ...t, _title: e.title })));
  const minutes = allParts.reduce((s, t) => s + (Number(t.progress) || 0) * (DUR[t.category] || 20), 0);
  const timeTxt = minutes >= 60 ? `${Math.round(minutes / 60)} h` : `${Math.round(minutes)} min`;
  const withUnits = allParts.filter(t => total(t.total_units));
  const mostUnits = withUnits.length ? withUnits.reduce((a, b) => (total(b.total_units) > total(a.total_units) ? b : a)) : null;
  const leastUnits = withUnits.length ? withUnits.reduce((a, b) => (total(b.total_units) < total(a.total_units) ? b : a)) : null;
  const allGroups = rows.flatMap(e => (e.meta.rating_groups || []).filter(g => (g.units || []).length).map(g => ({ ...g, _title: e.title, _avg: avgOf(g.units.map(u => +u.score)) })));
  const bestGroup = allGroups.length ? allGroups.reduce((a, b) => (b._avg > a._avg ? b : a)) : null;
  const worstGroup = allGroups.length ? allGroups.reduce((a, b) => (b._avg < a._avg ? b : a)) : null;
  let streak = { n: 0, title: '', group: '' };
  allGroups.forEach(g => { let run = 0, best = 0; [...g.units].sort((a, b) => a.num - b.num).forEach(u => { run = u.score >= 9.5 ? run + 1 : 0; best = Math.max(best, run); }); if (best > streak.n) streak = { n: best, title: g._title, group: g.name || 'Season 1' }; });

  const fin = rows.flatMap(e => e.tracks).map(t => String(t.finish_date || '')).filter(d => /^\d{4}-\d{2}/.test(d));
  const now = new Date(), months = Array.from({ length: 12 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1); return { k: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'), l: d.toLocaleString('en', { month: 'short' }), n: 0 }; });
  fin.forEach(d => { const m = months.find(x => x.k === d.slice(0, 7)); if (m) m.n++; });
  const mmax = Math.max(1, ...months.map(m => m.n));

  $('dash').classList.remove('in');
  $('dash').innerHTML = `
  <div class="kpis">
    <div class="kpi"><span>Titles</span><b>${n0(rows.length)}</b><small>${rated.length} rated</small></div>
    <div class="kpi"><span>Completed</span><b>${Math.round(done / rows.length * 100)}%</b><small>${done} of ${rows.length}</small></div>
    <div class="kpi"><span>Average rating</span><b>${one(avg)}</b><small>out of 10</small></div>
    <div class="kpi"><span>Rewatches and rereads</span><b>${n0(rew)}</b><small>in total</small></div>
    <div class="kpi"><span>Logged progress</span><b style="font-size:20px;line-height:1.5">${esc(unitTxt)}</b><small>across all entries</small></div>
  </div>
  <section class="panel"><h3>Finished per month</h3><p class="sub">${fin.length ? `Last 12 months, from ${fin.length} entries with a finish date.` : 'No finish dates yet. Fill in "Finished on" when you edit an entry and this chart builds itself.'}</p>
    <div class="vbars" style="grid-template-columns:repeat(12,1fr)">${months.map(m => `<div class="vb" data-tip="${m.n} finished in ${m.l} ${m.k.slice(0, 4)}"><em>${m.n || ''}</em><i style="--h:${m.n / mmax * 140}px"></i><b>${m.l}</b></div>`).join('')}</div></section>
  <section class="panel w7"><h3>Rating distribution</h3><p class="sub">${rated.length ? 'How many titles got each score.' : 'No ratings yet.'}</p>
    <div class="vbars">${dist.map((c, i) => `<div class="vb" data-tip="${c} title${c === 1 ? '' : 's'} rated ${i + 1}"><em>${c || ''}</em><i style="--h:${c / dmax * 140}px"></i><b>${i + 1}</b></div>`).join('')}</div></section>
  <section class="panel w5"><h3>Formats</h3><p class="sub">Titles per format, with average rating.</p>${donut(fmts)}</section>
  <section class="panel w7"><h3>Top genres</h3><p class="sub">Count of titles, then average rating.</p>${genres.length ? hrows(genres, gmax) : '<div class="pe">No genres on these entries yet.</div>'}</section>
  <section class="panel w5"><h3>Status</h3><p class="sub">Where everything stands.</p>
    <div class="stack">${byStatus.map(s => `<i style="--c:${SCOL[s.k]};flex:${s.n}" data-tip="${STATUS[s.k]}: ${s.n}"></i>`).join('')}</div>
    ${byStatus.map(s => `<div class="dotrow" style="--c:${SCOL[s.k]}"><span class="nm">${STATUS[s.k]}</span><span class="vl">${s.n}</span></div>`).join('')}
    ${ongoing.length ? `<div class="ongoing"><h4>In progress</h4>${ongoing.map(e => `<div class="og" style="--c:var(--s-ongoing)"><span class="nm">${esc(e.title)}</span><span class="vl">${e.progress} / ${e.total ?? '?'}</span><i class="prog${e.total ? '' : ' unk'}"><u style="width:${e.total ? Math.min(100, e.progress / e.total * 100) : 100}%"></u></i></div>`).join('')}</div>` : ''}</section>
  <section class="panel"><h3>Highlights</h3><p class="sub">Across every part in your library.</p>
    <div class="hl-grid">
      <div class="hl"><span>Time spent</span><b>${esc(timeTxt)}</b><small>estimated from category durations</small></div>
      ${mostUnits ? `<div class="hl"><span>Longest part</span><b>${total(mostUnits.total_units)} ${(mostUnits.unit_label || 'unit').toLowerCase()}s</b><small>${esc(mostUnits._title)}${mostUnits.name ? ' · ' + esc(mostUnits.name) : ''}</small></div>` : ''}
      ${leastUnits && leastUnits !== mostUnits ? `<div class="hl"><span>Shortest part</span><b>${total(leastUnits.total_units)} ${(leastUnits.unit_label || 'unit').toLowerCase()}s</b><small>${esc(leastUnits._title)}${leastUnits.name ? ' · ' + esc(leastUnits.name) : ''}</small></div>` : ''}
      ${bestGroup ? `<div class="hl"><span>Best-rated graph</span><b>${bestGroup._avg.toFixed(2)}</b><small>${esc(bestGroup._title)} · ${esc(bestGroup.name || 'Season 1')}</small></div>` : ''}
      ${worstGroup && worstGroup !== bestGroup ? `<div class="hl"><span>Lowest-rated graph</span><b>${worstGroup._avg.toFixed(2)}</b><small>${esc(worstGroup._title)} · ${esc(worstGroup.name || 'Season 1')}</small></div>` : ''}
      ${streak.n >= 2 ? `<div class="hl"><span>Best 9.5+ streak</span><b>${streak.n} in a row</b><small>${esc(streak.title)} · ${esc(streak.group)}</small></div>` : ''}
    </div></section>
  ${top.length ? `<section class="panel"><h3>Highest rated</h3><p class="sub">Your top ${top.length}.</p><div class="rail">${top.map(e => `<div class="card"><div class="cover">${cover(e)}<span class="rt">${e.rating}</span></div><div class="meta"><b>${esc(e.title)}</b><span>${esc(e.category)}</span></div></div>`).join('')}</div></section>` : ''}`;
  requestAnimationFrame(() => requestAnimationFrame(() => $('dash').classList.add('in')));
}

$('chips').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) { cat = b.dataset.c; render(); } });
const tip = $('tip');
document.addEventListener('pointerover', e => { const t = e.target.closest('[data-tip]'); if (!t) return; tip.textContent = t.dataset.tip; const r = t.getBoundingClientRect(); tip.classList.add('on'); tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, r.left + r.width / 2 - tip.offsetWidth / 2)) + 'px'; tip.style.top = Math.max(8, r.top - tip.offsetHeight - 8) + 'px'; });
document.addEventListener('pointerout', e => { if (e.target.closest('[data-tip]')) tip.classList.remove('on'); });

try { DUR = (await loadProfile()).formatDurations || {}; await loadAll(); render(); } catch (err) { $('dash').innerHTML = `<div class="panel"><div class="pe">Could not load stats: ${esc(err.message)}</div></div>`; $('count').textContent = ''; }
