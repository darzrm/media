import { esc, icon } from './ui.js';
const W = 600, H = 230, L = 30, R = 12, T = 12, B = 28, DASH = ['', '7 4', '2 4', '10 4 2 4'], SHADE = ['var(--c1)', 'var(--c3)', 'var(--c2)', 'var(--c4)'];
// bands: [{min,bg,text}, ...] diurutkan dari min TERTINGGI ke terendah (format situs lama)
const colorFor = (score, bands) => bands.find(b => score >= b.min) || bands[bands.length - 1] || { bg: 'var(--c3)', text: 'var(--on-accent)' };

// Grafik garis atau grid nilai per unit. groups (format sama dengan situs lama): [{name, unit_type, total_units, units:[{num,score}]}]
export function mountGraph(box, groups, bands) {
  bands = Array.isArray(bands) && bands.length ? bands : [{ min: 0, bg: 'var(--c3)', text: 'var(--on-accent)' }];
  const gs = groups.filter(g => (g.units || []).length);
  if (!gs.length) { box.innerHTML = ''; return; }
  let pick = -1, mode = localStorage.getItem('ml_gmode') === 'grid' ? 'grid' : 'line';

  const drawLine = vis => {
    const N = Math.max(2, ...vis.map(g => Math.max(Number(g.total_units) || 0, ...g.units.map(u => +u.num || 0))));
    const x = n => L + (n - 1) / (N - 1) * (W - L - R), y = s => T + (10 - s) / 9 * (H - T - B);
    const grid = [2, 4, 6, 8, 10].map(s => `<line x1="${L}" x2="${W - R}" y1="${y(s)}" y2="${y(s)}" class="gl"/><text x="${L - 6}" y="${y(s) + 4}" class="gt" text-anchor="end">${s}</text>`).join('');
    const step = Math.max(1, Math.ceil(N / 8)), ticks = []; for (let n = 1; n <= N; n += step) ticks.push(n);
    const xt = ticks.map(n => `<text x="${x(n)}" y="${H - 8}" class="gt" text-anchor="middle">${n}</text>`).join('');
    const lines = vis.map(g => {
      const gi = gs.indexOf(g), u = [...g.units].sort((a, b) => a.num - b.num), pts = u.map(p => `${x(p.num).toFixed(1)},${y(p.score).toFixed(1)}`), unit = g.unit_type || 'Episode';
      return `<polyline points="${pts.join(' ')}" fill="none" stroke="${SHADE[gi % 4]}" stroke-width="2" stroke-linejoin="round" ${DASH[gi % 4] ? `stroke-dasharray="${DASH[gi % 4]}"` : ''}/>`
        + u.map(p => `<circle cx="${x(p.num).toFixed(1)}" cy="${y(p.score).toFixed(1)}" r="3.4" fill="${SHADE[gi % 4]}"/><circle cx="${x(p.num).toFixed(1)}" cy="${y(p.score).toFixed(1)}" r="11" fill="transparent" class="gp" data-tip="${esc(g.name || 'Season 1')}, ${esc(unit)} ${p.num}: ${p.score}"/>`).join('');
    }).join('');
    const all = vis.flatMap(g => g.units.map(u => +u.score)), avg = all.reduce((a, b) => a + b, 0) / all.length;
    const avgLine = `<line x1="${L}" x2="${W - R}" y1="${y(avg)}" y2="${y(avg)}" class="ga"/>`;
    return { html: `<div class="gwrap"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Unit rating graph, average ${avg.toFixed(2)}">${grid}${xt}${avgLine}${lines}</svg><div class="gtip" hidden></div></div>`,
      note: `${all.length} rated, average ${avg.toFixed(2)} (dashed line)${gs.length > 1 && pick < 0 ? '. ' + gs.map((g, i) => `${esc(g.name || 'Season 1')}: ${['solid', 'dashed', 'dotted', 'dash-dot'][i % 4]}`).join(', ') : ''}` };
  };
  const drawGrid = vis => {
    const blocks = vis.map(g => {
      const map = new Map(g.units.map(u => [u.num, u.score])), n = Math.max(Number(g.total_units) || 0, ...map.keys(), 1);
      const cells = Array.from({ length: n }, (_, k) => { const s = map.get(k + 1); if (!s) return `<span class="gcell empty">${k + 1}</span>`; const c = colorFor(s, bands); return `<span class="gcell" style="background:${c.bg};color:${c.text}" data-tip="${esc(g.name || 'Season 1')}, ${esc(g.unit_type || 'Episode')} ${k + 1}: ${s}">${s}</span>`; }).join('');
      return `${vis.length > 1 ? `<p class="hint" style="margin-bottom:6px">${esc(g.name || 'Season 1')}</p>` : ''}<div class="gcells">${cells}</div>`;
    }).join('<div style="height:10px"></div>');
    const all = vis.flatMap(g => g.units.map(u => +u.score)), avg = all.length ? all.reduce((a, b) => a + b, 0) / all.length : 0;
    return { html: blocks, note: `${all.length} rated, average ${avg.toFixed(2)}` };
  };

  const draw = () => {
    const vis = pick < 0 ? gs : [gs[pick]];
    const { html, note } = mode === 'grid' ? drawGrid(vis) : drawLine(vis);
    box.innerHTML = `<div class="gmode" role="group" aria-label="Chart style"><button type="button" class="${mode === 'line' ? 'on' : ''}" data-m="line" aria-label="Line chart" aria-pressed="${mode === 'line'}">${icon('chart', 16)}</button><button type="button" class="${mode === 'grid' ? 'on' : ''}" data-m="grid" aria-label="Grid chart" aria-pressed="${mode === 'grid'}">${icon('grid', 16)}</button><span class="grow"></span>
      <div class="gchips">${[['-1', 'All']].concat(gs.map((g, i) => [String(i), g.name || 'Season 1'])).map(([k, l]) => `<button type="button" class="chip${String(pick) === k ? ' on' : ''}" data-g="${k}">${esc(l)}</button>`).join('')}</div></div>
      ${html}<p class="hint">${note}</p>`;
  };
  const tip = () => box.querySelector('.gtip');
  box.onclick = e => {
    const g = e.target.closest('[data-g]'); if (g) { pick = +g.dataset.g; return draw(); }
    const mb = e.target.closest('[data-m]'); if (mb) { mode = mb.dataset.m; localStorage.setItem('ml_gmode', mode); return draw(); }
  };
  const show = e => { const p = e.target.closest('.gp'); const t = tip(); if (!p || !t) return; const wrap = box.querySelector('.gwrap'), r = p.getBoundingClientRect(), w = wrap.getBoundingClientRect();
    t.textContent = p.dataset.tip; t.hidden = false; t.style.left = Math.max(0, Math.min(w.width - t.offsetWidth, r.left - w.left + r.width / 2 - t.offsetWidth / 2)) + 'px'; t.style.top = Math.max(0, r.top - w.top - t.offsetHeight - 6) + 'px'; };
  box.addEventListener('pointerover', show); box.addEventListener('pointerdown', show);
  box.addEventListener('pointerout', e => { if (e.target.closest('.gp')) tip() && (tip().hidden = true); });
  draw();
}
