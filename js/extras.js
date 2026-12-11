import { openModal, openMenu, icon, esc, toast } from './ui.js';
import { CATEGORIES, STATUS, unitLabel, total } from './db.js';
const UNITS = ['Episode', 'Chapter', 'Volume', 'Movie', 'Route'], DATE = /^\d{4}-\d{2}-\d{2}$/;
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) && n >= 1 && n <= 10 ? Math.round(n * 10) / 10 : null; };

export function openExtras({ rest, groups }, done) {
  const T = rest.map(t => ({ ...t })), G = groups.map(g => ({ ...g, units: (g.units || []).map(u => ({ ...u })) }));
  const m = openModal(`<div class="m-head"><h3>Formats and unit ratings</h3><button type="button" class="icon-btn" data-x aria-label="Close">${icon('x')}</button></div>
    <div class="m-body" id="xb"></div><div class="m-foot"><button type="button" class="btn ghost" data-x>Cancel</button><button type="button" class="btn primary" id="xok">Done</button></div>`);
  const body = m.el.querySelector('#xb');
  const track = (t, i) => `<div class="xcard" data-t="${i}"><div class="xrow"><button type="button" class="select" data-k="cat"><span>${esc(t.category)}</span>${icon('chev', 16)}</button><button type="button" class="select" data-k="st"><span>${STATUS[t.status] || 'Planned'}</span>${icon('chev', 16)}</button><button type="button" class="icon-btn" data-k="rmt" aria-label="Remove format">${icon('trash', 16)}</button></div>
    <div class="xrow3"><label><span>Progress</span><input data-k="prog" type="number" min="0" inputmode="numeric" value="${t.progress || 0}"></label><label><span>Total</span><input data-k="tot" type="number" min="1" inputmode="numeric" value="${t.total_units || ''}"></label><label><span>Finished on</span><input data-k="fin" maxlength="10" placeholder="YYYY-MM-DD" value="${esc(t.finish_date || '')}"></label></div></div>`;
  const group = (g, i) => `<div class="xcard" data-g="${i}"><div class="xrow g"><input data-k="gname" maxlength="60" value="${esc(g.name)}" aria-label="Group name"><button type="button" class="select" data-k="gunit"><span>${esc(g.unit_type)}</span>${icon('chev', 16)}</button><input data-k="gtot" type="number" min="1" max="500" value="${g.total_units}" aria-label="Total units"><button type="button" class="icon-btn" data-k="rmg" aria-label="Remove group">${icon('trash', 16)}</button></div>
    <div class="cells">${Array.from({ length: g.total_units }, (_, n) => { const u = g.units.find(x => x.num === n + 1); return `<label class="cellw"><em>${n + 1}</em><input data-k="cell" data-n="${n + 1}" inputmode="decimal" maxlength="4" value="${u ? u.score : ''}"></label>`; }).join('')}</div></div>`;
  const paint = () => { body.innerHTML = `<h4 class="xh">Extra formats</h4>${T.map(track).join('') || '<p class="hint">None. Add one if this title also exists in another format, such as a manga for an anime.</p>'}<button type="button" class="btn ghost sm" data-k="at">${icon('plus', 15)}Add format</button>
    <h4 class="xh">Unit ratings</h4>${G.map(group).join('') || '<p class="hint">Score each episode or chapter to draw a graph.</p>'}<button type="button" class="btn ghost sm" data-k="ag">${icon('plus', 15)}Add group</button>`; };
  paint();
  body.addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k, ti = b.closest('[data-t]')?.dataset.t, gi = b.closest('[data-g]')?.dataset.g;
    if (k === 'at') { T.push({ category: 'Manga', status: 'planned', progress: 0, total_units: null, unit_label: 'Chapter', start_date: '', finish_date: '' }); paint(); }
    else if (k === 'ag') { G.push({ id: `grp_${Date.now()}_${G.length}`, name: `Season ${G.length + 1}`, unit_type: 'Episode', total_units: 12, units: [] }); paint(); }
    else if (k === 'rmt') { T.splice(+ti, 1); paint(); } else if (k === 'rmg') { G.splice(+gi, 1); paint(); }
    else if (k === 'cat') openMenu(b, CATEGORIES.map(c => ({ v: c, l: c })), T[ti].category, v => { T[ti].category = v; paint(); });
    else if (k === 'st') openMenu(b, Object.entries(STATUS).map(([v, l]) => ({ v, l })), T[ti].status, v => { T[ti].status = v; paint(); });
    else if (k === 'gunit') openMenu(b, UNITS.map(u => ({ v: u, l: u })), G[gi].unit_type, v => { G[gi].unit_type = v; paint(); });
  });
  body.addEventListener('input', e => {
    const i = e.target, k = i.dataset.k, ti = i.closest('[data-t]')?.dataset.t, gi = i.closest('[data-g]')?.dataset.g;
    if (k === 'prog') T[ti].progress = Math.max(0, parseInt(i.value, 10) || 0); else if (k === 'tot') T[ti].total_units = total(i.value); else if (k === 'fin') T[ti].finish_date = i.value.trim();
    else if (k === 'gname') G[gi].name = i.value; else if (k === 'cell') { const n = +i.dataset.n, v = num(i.value), g = G[gi]; g.units = g.units.filter(u => u.num !== n); if (v != null) g.units.push({ num: n, score: v }); }
  });
  body.addEventListener('change', e => { if (e.target.dataset.k === 'gtot') { const g = G[e.target.closest('[data-g]').dataset.g]; g.total_units = Math.min(500, Math.max(1, parseInt(e.target.value, 10) || 1)); g.units = g.units.filter(u => u.num <= g.total_units); paint(); } });
  m.el.querySelector('#xok').onclick = () => {
    if (T.some(t => t.finish_date && (!DATE.test(t.finish_date) || isNaN(Date.parse(t.finish_date))))) return toast('Use the date format YYYY-MM-DD', 'error');
    done({ rest: T.map(t => ({ category: t.category, status: t.status, progress: t.progress || 0, total_units: total(t.total_units), unit_label: unitLabel(t.category), start_date: t.start_date || '', finish_date: t.finish_date || '' })),
      groups: G.map(g => ({ id: g.id, name: g.name.trim() || 'Group', unit_type: g.unit_type, total_units: g.total_units, units: [...g.units].sort((a, b) => a.num - b.num) })) });
    m.close();
  };
}
