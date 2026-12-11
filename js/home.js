import { state, loadAll, loadSettings, STATUS } from './db.js';
import { mountShell } from './shell.js';
import { icon, esc } from './ui.js';
import { openEditor } from './editor.js';
import { openDetail } from './detail.js';
await mountShell('home.html');
const $ = id => document.getElementById(id);
const S = await loadSettings();

$('h-name').textContent = S.profile_name ? `Hi, ${S.profile_name}` : 'Hi';
$('h-bio').textContent = S.profile_bio || '';
$('h-ava').innerHTML = S.profile_avatar ? `<img src="${esc(S.profile_avatar)}" alt="">` : icon('lib', 24);
$('h-ctitle').innerHTML = icon('spark', 15).replace('width="18" height="18"', 'width="15" height="15"') + ' Continue';

$('h-short').innerHTML = `
  <button type="button" class="hsc" data-go="add">${icon('plus')}<span>Add entry</span></button>
  <a class="hsc" href="stats.html">${icon('chart')}<span>Stats</span></a>
  <a class="hsc" href="notes.html">${icon('note')}<span>Notes</span></a>
  <a class="hsc" href="ai.html">${icon('spark')}<span>Ask AI</span></a>`;
$('h-short').onclick = e => { if (e.target.closest('[data-go="add"]')) openEditor(null, refresh); };

const cover = e => e.cover_url ? `<img src="${esc(e.cover_url)}" alt="" loading="lazy">` : `<div class="ph">${icon('image', 22)}</div>`;

function render() {
  const all = state.entries;
  const n = k => all.filter(e => e.status === k).length;
  const rated = all.filter(e => e.rating);
  const avg = rated.length ? (rated.reduce((s, e) => s + e.rating, 0) / rated.length).toFixed(1) : '–';
  $('h-stats').innerHTML = [
    [all.length, 'Titles'], [n('ongoing'), 'In progress'], [n('completed'), 'Completed'], [avg, 'Avg rating']
  ].map(([v, l]) => `<div class="hstat"><b>${v}</b><span>${l}</span></div>`).join('');

  const going = all.filter(e => e.status === 'ongoing').sort((a, b) => new Date(b.updated_at || 0) - new Date(a.updated_at || 0)).slice(0, 10);
  $('h-continue-wrap').hidden = !going.length;
  $('h-continue').innerHTML = going.map(e => `<button type="button" class="hcard" data-id="${esc(e.id)}">${cover(e)}<b>${esc(e.title)}</b><span>${e.progress}${e.total ? ' / ' + e.total : ''}</span></button>`).join('');
  $('h-continue').onclick = e => { const b = e.target.closest('[data-id]'); if (b) openDetail(all.find(x => x.id === b.dataset.id), { onEdit: x => openEditor(x, refresh), onChange: refresh }); };
}
async function refresh() { await loadAll().catch(() => {}); render(); }
refresh();
