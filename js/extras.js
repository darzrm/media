import { openModal, openMenu, icon, esc } from './ui.js';
const UNITS = ['Episode', 'Chapter', 'Volume', 'Movie', 'Route'];
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) && n >= 1 && n <= 10 ? Math.round(n * 10) / 10 : null; };

// Editor grafik: nilai per episode/chapter, dipakai buat menggambar graph (line/grid).
export function openGroups(groups, done) {
  const G = groups.map(g => ({ ...g, scores: { ...g.scores } }));
  const m = openModal(`<div class="m-head"><h3>Unit ratings</h3><button type="button" class="icon-btn" data-x aria-label="Close">${icon('x')}</button></div>
    <div class="m-body" id="xb"></div><div class="m-foot"><button type="button" class="btn ghost" data-x>Cancel</button><button type="button" class="btn primary" id="xok">Done</button></div>`);
  const body = m.el.querySelector('#xb');
  const group = (g, i) => `<div class="xcard" data-g="${i}"><div class="xrow g"><input data-k="gname" maxlength="60" value="${esc(g.name)}" aria-label="Group name"><button type="button" class="select" data-k="gunit"><span>${esc(g.unit_type)}</span>${icon('chev', 16)}</button><input data-k="gtot" type="number" min="1" max="2000" value="${g.total}" aria-label="Total units"><button type="button" class="icon-btn" data-k="rmg" aria-label="Remove group">${icon('trash', 16)}</button></div>
    <div class="cells">${Array.from({ length: g.total }, (_, n) => `<label class="cellw"><em>${n + 1}</em><input data-k="cell" data-n="${n + 1}" inputmode="decimal" maxlength="4" value="${g.scores[n + 1] ?? ''}"></label>`).join('')}</div></div>`;
  const paint = () => { body.innerHTML = `${G.map(group).join('') || '<p class="hint">Score each episode or chapter here to draw a graph on this entry.</p>'}<button type="button" class="btn ghost sm" id="ag">${icon('plus', 15)}<span class="lbl">Add group</span></button>`; };
  paint();
  body.addEventListener('click', e => {
    const b = e.target.closest('[data-k],#ag'); if (!b) return; const gi = b.closest('[data-g]')?.dataset.g;
    if (b.id === 'ag') { G.push({ id: 'grp_' + Date.now(), name: `Season ${G.length + 1}`, unit_type: 'Episode', total: 12, scores: {} }); paint(); }
    else if (b.dataset.k === 'rmg') { G.splice(+gi, 1); paint(); }
    else if (b.dataset.k === 'gunit') openMenu(b, UNITS.map(u => ({ v: u, l: u })), G[gi].unit_type, v => { G[gi].unit_type = v; paint(); });
  });
  body.addEventListener('input', e => {
    const i = e.target, k = i.dataset.k, gi = i.closest('[data-g]')?.dataset.g; if (!k) return;
    if (k === 'gname') G[gi].name = i.value;
    else if (k === 'cell') { const n = +i.dataset.n, v = num(i.value); if (v == null) delete G[gi].scores[n]; else G[gi].scores[n] = v; }
  });
  body.addEventListener('change', e => { if (e.target.dataset.k === 'gtot') { const g = G[e.target.closest('[data-g]').dataset.g]; g.total = Math.min(2000, Math.max(1, parseInt(e.target.value, 10) || 1)); paint(); } });
  m.el.querySelector('#xok').onclick = () => { done(G); m.close(); };
}
