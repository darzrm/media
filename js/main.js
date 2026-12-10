import { sb, state, loadAll } from './db.js';
import { initLibrary, render, skeleton, showError } from './library.js';
import { openEditor } from './editor.js';
import { icon, esc, toast, openMenu, openModal } from './ui.js';
import * as store from './storage.js';

const { data: { session } } = await sb.auth.getSession();
if (!session) location.replace('index.html');
sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT') location.replace('index.html'); });

const $ = id => document.getElementById(id);
$('mark').innerHTML = icon('lib', 16);
$('nav-lib').innerHTML = icon('lib') + 'Library'; $('b-lib').innerHTML = icon('lib') + 'Library';
$('nav-classic').innerHTML = icon('apps') + 'Classic view'; $('b-classic').innerHTML = icon('apps') + 'Classic';
$('signout').innerHTML = icon('out') + 'Sign out'; $('more').innerHTML = icon('more');
$('add').innerHTML = icon('plus') + 'Add entry'; $('b-add').innerHTML = icon('plus', 24); $('ico-search').innerHTML = icon('search', 16);
$('v-grid').innerHTML = icon('grid', 16); $('v-list').innerHTML = icon('list', 16);

const refresh = () => render();
const add = () => openEditor(null, refresh);
initLibrary({ onOpen: e => openEditor(e, refresh), onAdd: add });
$('add').onclick = add; $('b-add').onclick = add;
$('signout').onclick = async () => { await sb.auth.signOut(); location.replace('index.html'); };

$('more').onclick = e => openMenu(e.currentTarget, [{ v: 'clean', l: 'Clean up unused files' }, { v: 'reload', l: 'Reload library' }], null, v => v === 'clean' ? cleanup() : load());

async function cleanup() {
  toast('Checking storage…');
  try {
    const o = await store.findOrphans();
    if (!o.length) return toast('Storage is already clean');
    const mb = (o.reduce((s, f) => s + f.size, 0) / 1048576).toFixed(1);
    const m = openModal(`<div class="m-head"><h3>Clean up storage</h3></div><div class="m-body"><p>${o.length} file${o.length > 1 ? 's' : ''} (${mb} MB) are not used by any entry, note or profile.</p><p class="hint">Only unused files are removed.</p></div>
      <div class="m-foot"><button type="button" class="btn ghost" data-x>Cancel</button><button type="button" class="btn danger" id="go">Delete ${o.length} file${o.length > 1 ? 's' : ''}</button></div>`, { size: 'sm' });
    m.el.querySelector('#go').onclick = async ev => {
      ev.currentTarget.disabled = true;
      try { await store.removePaths(o.map(f => f.path)); toast(`Freed ${mb} MB`); m.close(); } catch (err) { toast(err.message, 'error'); ev.currentTarget.disabled = false; }
    };
  } catch (err) { toast(err.message, 'error'); }
}

async function load() {
  skeleton();
  try { await loadAll(); render(); } catch (err) { showError(err.message, load); }
}
load();
