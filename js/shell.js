import { sb, loadSettings, loadProfile } from './db.js';
import { icon, esc } from './ui.js';
const NAV = [['home.html', 'home', 'Home'], ['app.html', 'lib', 'Library'], ['stats.html', 'chart', 'Stats'], ['notes.html', 'note', 'Notes'], ['ai.html', 'spark', 'Ask AI'], ['settings.html', 'cog', 'Settings']];

export async function mountShell(active) {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { location.replace('index.html'); return null; }
  sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT') location.replace('index.html'); });
  const link = ([h, i, l]) => `<a class="nav${h === active ? ' on' : ''}" href="${h}" title="${l}"${h === active ? ' aria-current="page"' : ''}>${icon(i)}<span class="lbl">${l}</span></a>`;
  let t = {}; try { t = JSON.parse(localStorage.getItem('ml_theme')) || {}; } catch {}
  const brand = t2 => `<span class="mark">${t2.icon_url ? `<img src="${esc(t2.icon_url)}" alt="" width="28" height="28" style="border-radius:8px;object-fit:cover">` : icon('lib', 16)}</span><span>${esc(t2.site_name || 'MediaList')}</span>`;
  const side = document.getElementById('side');
  side.innerHTML = `<div class="brand">${brand(t)}</div>${NAV.map(link).join('')}<span class="grow"></span><a class="nav" href="legacy.html">${icon('apps')}Classic view</a><button class="nav" id="signout" type="button">${icon('out')}Sign out</button>`;
  document.getElementById('bottom').innerHTML = NAV.map(link).join('');
  document.getElementById('signout').onclick = async () => { await sb.auth.signOut(); location.replace('index.html'); };
  loadSettings().then(s => { side.querySelector('.brand').innerHTML = brand(s); }).catch(() => {});
  loadProfile().catch(() => {}); // warm up cache (ml_profile) buat halaman lain, termasuk warna graph
  return session;
}
