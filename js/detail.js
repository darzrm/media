import { STATUS, RATE_LABEL, fromEntry, saveEntry, total, getCachedProfile } from './db.js';
import { openModal, icon, esc, toast } from './ui.js';
import { mountGraph } from './graph.js';
const fmt = s => s ? new Date(s + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
const unitWord = (u, n) => (u || 'Episode').toLowerCase() + (n === 1 ? '' : 's');

export function openDetail(entry, { onEdit, onChange }) {
  let e = entry;
  const m = openModal(`<div class="m-head"><h3>Entry details</h3><button type="button" class="icon-btn" data-x aria-label="Close">${icon('x')}</button></div>
    <div class="m-body" id="dt"></div><div class="m-foot"><button type="button" class="btn ghost" data-x>Close</button><button type="button" class="btn primary" id="ed">${icon('edit', 16)}Edit entry</button></div>`);
  const body = m.el.querySelector('#dt');

  const partHtml = (p, i) => {
    const t = total(p.total_units), pr = Number(p.progress) || 0, pct = t ? Math.min(100, Math.round(pr / t * 100)) : 0;
    const name = p.name || (e.tracks.length > 1 ? `Part ${i + 1}` : 'Progress'), dates = [fmt(p.start_date), fmt(p.finish_date)].filter(Boolean).join(' to ');
    const canAdd = p.status !== 'completed' && p.status !== 'dropped';
    return `<div class="dt-part" style="--c:var(--s-${p.status})"><div class="dt-row"><b>${esc(name)}</b><span class="pill">${STATUS[p.status] || p.status}</span></div>
      <div class="dt-row" style="margin-top:8px"><small>${pr}/${t ?? '?'} ${unitWord(p.unit_label, t || pr)}${p.category ? `, ${esc(p.category)}` : ''}</small>${canAdd ? `<button type="button" class="plus" data-i="${i}" aria-label="Add one ${esc((p.unit_label || 'episode').toLowerCase())} to ${esc(name)}">+1</button>` : ''}</div>
      ${pr > 0 || t ? `<i class="prog${t ? '' : ' unk'}"><u style="width:${pct}%"></u></i>` : ''}${dates ? `<small class="dt-dates">${dates}</small>` : ''}</div>`;
  };
  const groupHtml = g => {
    const map = new Map((g.units || []).map(u => [u.num, u.score])), n = Math.max(Number(g.total_units) || 0, ...map.keys(), 1), sc = [...map.values()];
    const avg = sc.length ? (sc.reduce((a, b) => a + b, 0) / sc.length).toFixed(2) : null, best = sc.length ? [...map.entries()].sort((a, b) => b[1] - a[1])[0] : null;
    const bars = Array.from({ length: n }, (_, k) => map.has(k + 1) ? `<u style="height:${map.get(k + 1) * 10}%" title="${esc(g.unit_type || 'Episode')} ${k + 1}: ${map.get(k + 1)}"></u>` : '<u class="none"></u>').join('');
    return `<div class="dt-part"><div class="dt-row"><b>${esc(g.name || 'Season 1')}</b><small>${avg ? `Average ${avg}` : 'Not rated yet'}</small></div>
      <div class="bars" role="img" aria-label="Unit ratings for ${esc(g.name || 'group')}">${bars}</div>
      <small class="dt-dates">${sc.length} of ${n} ${unitWord(g.unit_type, n)} rated${best ? `. Best: ${esc(g.unit_type || 'Episode')} ${best[0]} (${best[1]})` : ''}</small></div>`;
  };

  const paint = () => {
    const fm = [...new Set(e.tracks.map(t => t.category).filter(Boolean))].join(', ') || e.category, groups = (e.meta.rating_groups || []).filter(g => (g.units || []).length || g.total_units);
    body.innerHTML = `<div class="dt-top"><div class="cov">${e.cover_url ? `<img src="${esc(e.cover_url)}" alt="">` : `<div class="ph">${icon('image', 28)}</div>`}</div>
      <div><h3 class="dt-title">${esc(e.title)}</h3><p class="dt-sub">${esc(fm)}${e.rewatch ? `, rewatched ${e.rewatch}x` : ''}</p>
      <div class="dt-pills" style="--c:var(--s-${e.status})"><span class="pill">${STATUS[e.status]}</span>${e.rating ? `<span class="pill" style="--c:var(--accent)">${e.rating}/10, ${RATE_LABEL[e.rating - 1]}</span>` : ''}</div></div></div>
      <section class="dt-sec"><h4>${e.tracks.length > 1 ? 'Parts' : 'Progress'}</h4>${e.tracks.map(partHtml).join('')}</section>
      ${groups.length ? `<section class="dt-sec"><h4>Unit ratings</h4><div id="gr"></div></section>` : ''}
      ${e.review ? `<section class="dt-sec"><h4>Review</h4><p class="dt-review">${esc(e.review)}</p></section>` : ''}
      ${e.genres.length ? `<section class="dt-sec"><h4>Genres</h4><div class="wrap">${e.genres.map(g => `<span class="chip tag">${esc(g)}</span>`).join('')}</div></section>` : ''}`;
    const gr = body.querySelector('#gr'); if (gr) mountGraph(gr, groups, getCachedProfile().graphColors);
  };
  paint();

  body.addEventListener('click', async ev => {
    const b = ev.target.closest('.plus'); if (!b) return; b.disabled = true;
    try {
      const f = fromEntry(e), p = f.parts[+b.dataset.i], t = total(p.total_units), today = new Date().toLocaleDateString('sv-SE');
      p.progress = (Number(p.progress) || 0) + 1;
      if (t && p.progress >= t) { p.progress = t; p.status = 'completed'; p.finish_date = p.finish_date || today; }
      else if (p.status !== 'ongoing') { p.status = 'ongoing'; p.start_date = p.start_date || today; }
      e = await saveEntry(f, e); paint(); onChange();
    } catch (err) { toast(err.message || 'Could not update progress', 'error'); b.disabled = false; }
  });
  m.el.querySelector('#ed').onclick = () => { m.close(); setTimeout(() => onEdit(e), 190); };
}
