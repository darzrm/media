import { state, STATUS, patchMany, deleteMany, total } from './db.js';
import { openModal, openMenu, icon, esc, toast } from './ui.js';
import * as store from './storage.js';

const OPT = {
  status: [{ v: 'keep', l: 'Keep as is' }, ...Object.entries(STATUS).map(([v, l]) => ({ v, l: 'Set to ' + l }))],
  rating: [{ v: 'keep', l: 'Keep as is' }, { v: 'set', l: 'Set a rating' }, { v: 'graph', l: 'From unit ratings (average)' }, { v: 'clear', l: 'Clear rating' }],
  rv: [{ v: 'keep', l: 'Keep as is' }, { v: 'inc', l: 'Add 1' }, { v: 'set', l: 'Set a number' }, { v: 'reset', l: 'Reset to 0' }],
  graph: [{ v: 'keep', l: 'Keep as is' }, { v: 'scores', l: 'Clear unit ratings' }, { v: 'all', l: 'Delete unit rating groups' }]
};
const TITLE = { status: 'Status', rating: 'Overall rating', rv: 'Rewatch or reread count', graph: 'Unit ratings' };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function openBatch(ids, done, { del = false } = {}) {
  const n = ids.size, P = { status: 'keep', rating: 'keep', rv: 'keep', graph: 'keep', rval: 8, vval: 1 };
  let step = del ? 'confirm' : 'form';
  const m = openModal(`<div class="m-head"><h3 id="bt"></h3><button type="button" class="icon-btn" data-x aria-label="Close">${icon('x')}</button></div><div class="m-body" id="bb"></div><div class="m-foot" id="bf"></div>`, { size: 'sm' });
  const $ = s => m.el.querySelector(s);
  const plan = () => {
    if (del) return [`Permanently delete ${n} ${n === 1 ? 'entry' : 'entries'} and their cover files`];
    const a = [];
    if (P.status !== 'keep') a.push('Status: ' + STATUS[P.status]);
    if (P.rating === 'set') a.push(`Overall rating: ${P.rval}/10`); else if (P.rating === 'graph') a.push('Overall rating: average of unit ratings (entries without any are skipped)'); else if (P.rating === 'clear') a.push('Clear overall rating');
    if (P.rv === 'inc') a.push('Rewatch count: add 1'); else if (P.rv === 'set') a.push('Rewatch count: ' + P.vval); else if (P.rv === 'reset') a.push('Rewatch count: 0');
    if (P.graph === 'scores') a.push('Clear all unit ratings'); else if (P.graph === 'all') a.push('Delete all unit rating groups');
    return a;
  };
  const paint = () => {
    if (step === 'confirm') {
      $('#bt').textContent = `Apply to ${n} ${n === 1 ? 'entry' : 'entries'}?`;
      $('#bb').innerHTML = `<ul class="plan">${plan().map(l => `<li>${esc(l)}</li>`).join('')}</ul>${del ? '<p class="hint">This cannot be undone.</p>' : ''}`;
      $('#bf').innerHTML = `<button type="button" class="btn ghost" id="back">${del ? 'Cancel' : 'Back'}</button><button type="button" class="btn ${del ? 'danger' : 'primary'}" id="go">${del ? 'Delete' : 'Apply'}</button>`;
      $('#back').onclick = () => del ? m.close() : (step = 'form', paint()); $('#go').onclick = run; return;
    }
    $('#bt').textContent = `Edit ${n} ${n === 1 ? 'entry' : 'entries'}`;
    $('#bb').innerHTML = Object.keys(OPT).map(k => `<div class="field"><span>${TITLE[k]}</span><button type="button" class="select" data-k="${k}"><span>${esc(OPT[k].find(o => o.v === P[k]).l)}</span>${icon('chev', 16)}</button>
      ${k === 'rating' && P.rating === 'set' ? `<input type="number" min="1" max="10" inputmode="numeric" data-n="rval" value="${P.rval}" style="margin-top:8px" aria-label="Rating">` : ''}${k === 'rv' && P.rv === 'set' ? `<input type="number" min="0" inputmode="numeric" data-n="vval" value="${P.vval}" style="margin-top:8px" aria-label="Count">` : ''}</div>`).join('');
    $('#bf').innerHTML = `<button type="button" class="btn ghost" data-x>Cancel</button><button type="button" class="btn primary" id="rev" ${plan().length ? '' : 'disabled'}>Review</button>`;
    $('#bf').querySelector('[data-x]').onclick = m.close; $('#rev').onclick = () => { step = 'confirm'; paint(); };
  };
  $('#bb').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) openMenu(b, OPT[b.dataset.k], P[b.dataset.k], v => { P[b.dataset.k] = v; paint(); }); });
  $('#bb').addEventListener('input', e => { const k = e.target.dataset.n; if (!k) return; const v = parseInt(e.target.value, 10); P[k] = k === 'rval' ? clamp(Number.isFinite(v) ? v : 8, 1, 10) : Math.max(0, Number.isFinite(v) ? v : 0); $('#rev') && ($('#rev').disabled = !plan().length); });

  async function run() {
    const go = $('#go'); go.disabled = true; go.textContent = 'Working…'; const today = new Date().toLocaleDateString('sv-SE');
    try {
      if (del) {
        const gone = await deleteMany(ids);
        for (const e of gone) if (e.cover_url) await store.removeUrl(e.cover_url, e.id).catch(() => {});
        toast(`Deleted ${gone.length} ${gone.length === 1 ? 'entry' : 'entries'}`);
      } else {
        await patchMany(ids, f => {
          if (P.status !== 'keep') f.parts.forEach(p => { p.status = P.status; if (P.status === 'completed') { const t = total(p.total_units); if (t) p.progress = t; p.finish_date = p.finish_date || today; } });
          if (P.rating === 'set') f.rating = P.rval; else if (P.rating === 'clear') f.rating = null;
          else if (P.rating === 'graph') { const s = f.groups.flatMap(g => Object.values(g.scores).map(Number)).filter(v => v > 0); if (s.length) f.rating = clamp(Math.round(s.reduce((a, b) => a + b, 0) / s.length), 1, 10); }
          if (P.rv === 'inc') f.rewatch = (f.rewatch || 0) + 1; else if (P.rv === 'set') f.rewatch = P.vval; else if (P.rv === 'reset') f.rewatch = 0;
          if (P.graph === 'scores') f.groups.forEach(g => { g.scores = {}; }); else if (P.graph === 'all') f.groups = [];
        });
        toast(`Updated ${n} ${n === 1 ? 'entry' : 'entries'}`);
      }
      m.close(); done();
    } catch (err) { toast(err.message || 'Batch action failed', 'error'); go.disabled = false; go.textContent = del ? 'Delete' : 'Apply'; }
  }
  paint();
}
