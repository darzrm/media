import { state, loadAll, loadSettings, loadProfile } from './db.js';
import { mountShell } from './shell.js';
import { icon, esc } from './ui.js';
import { openEditor } from './editor.js';
import { openDetail } from './detail.js';
await mountShell('home.html');
const main = document.getElementById('home-main');
const [S, P] = await Promise.all([loadSettings(), loadProfile()]);
const W = S.home_widgets || { profile: true, stats: true, continue: true, shortcuts: true };

main.innerHTML = `
  ${W.profile ? `<div class="hhead-wrap"><div class="banner home-banner" id="h-banner"></div>
    <div class="hhead"><div class="havatar" id="h-ava"></div></div>
    <div class="hid"><h2 id="h-name">Hi</h2><p class="count" id="h-bio"></p></div></div>` : ''}
  ${W.stats ? `<div class="hstats" id="h-stats"></div>` : ''}
  ${W.continue ? `<section class="panel" id="h-continue-wrap" hidden><h3>Continue</h3><div id="h-continue" class="hlist"></div></section>` : ''}
  ${W.shortcuts ? `<section class="panel"><h3>Shortcuts</h3><div class="hgrid" id="h-short"></div></section>` : ''}
  ${!W.profile && !W.stats && !W.continue && !W.shortcuts ? `<section class="panel"><p class="hint">All Home widgets are turned off. Turn some back on in <a class="lnk" href="settings.html">Settings</a>.</p></section>` : ''}`;
const $ = id => document.getElementById(id);

if (W.profile) {
  $('h-name').textContent = P.name ? `Hi, ${P.name}` : 'Hi';
  $('h-bio').innerHTML = `${P.bio ? esc(P.bio) : ''}${P.bio && P.handle ? ' · ' : ''}${P.handle ? '@' + esc(P.handle) : ''}`;
  $('h-ava').innerHTML = P.avatar ? `<img src="${esc(P.avatar)}" alt="">` : icon('lib', 24);
  if (P.banner) $('h-banner').style.backgroundImage = `url(${JSON.stringify(P.banner)})`;
}

if (W.shortcuts) {
  $('h-short').innerHTML = `
    <button type="button" class="hsc" data-go="add">${icon('plus')}<span>Add entry</span></button>
    <a class="hsc" href="stats.html">${icon('chart')}<span>Stats</span></a>
    <a class="hsc" href="notes.html">${icon('note')}<span>Notes</span></a>
    <a class="hsc" href="ai.html">${icon('spark')}<span>Ask AI</span></a>`;
  $('h-short').onclick = e => { if (e.target.closest('[data-go="add"]')) openEditor(null, refresh); };
}

const cover = e => e.cover_url ? `<img src="${esc(e.cover_url)}" alt="" loading="lazy">` : `<div class="ph">${icon('image', 22)}</div>`;

function render() {
  const all = state.entries;
  if (W.stats) {
    const n = k => all.filter(e => e.status === k).length;
    const rated = all.filter(e => e.rating);
    const avg = rated.length ? (rated.reduce((s, e) => s + e.rating, 0) / rated.length).toFixed(1) : '–';
    $('h-stats').innerHTML = [[all.length, 'Titles'], [n('ongoing'), 'In progress'], [n('completed'), 'Completed'], [avg, 'Avg rating']]
      .map(([v, l]) => `<div class="hstat"><b>${v}</b><span>${l}</span></div>`).join('');
  }
  if (W.continue) {
    const going = all.filter(e => e.status === 'ongoing').sort((a, b) => new Date(b.updated_at || 0) - new Date(a.updated_at || 0)).slice(0, 10);
    $('h-continue-wrap').hidden = !going.length;
    $('h-continue').innerHTML = going.map(e => `<button type="button" class="hlrow" data-id="${esc(e.id)}"><span class="hlcov">${cover(e)}</span>
      <span class="hlbody"><b>${esc(e.title)}</b><i class="prog${e.total ? '' : ' unk'}"><u style="width:${e.total ? Math.min(100, e.progress / e.total * 100) : 100}%"></u></i></span>
      <span class="vl">${e.progress} / ${e.total ?? '?'}</span></button>`).join('');
    $('h-continue').onclick = e => { const b = e.target.closest('[data-id]'); if (b) openDetail(all.find(x => x.id === b.dataset.id), { onEdit: x => openEditor(x, refresh), onChange: refresh }); };
  }
}
async function refresh() { await loadAll().catch(() => {}); render(); }
if (W.stats || W.continue) refresh();
