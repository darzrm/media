// Ukur tinggi layar yang BENERAN kelihatan (bukan cuma dvh) supaya modal tidak
// pernah kepotong, bahkan di browser yang tidak mengecilkan viewport saat keyboard muncul.
function setVH() {
  const h = window.visualViewport ? window.visualViewport.height : window.innerHeight;
  document.documentElement.style.setProperty('--mlvh', h + 'px');
}
setVH();
addEventListener('resize', setVH);
window.visualViewport?.addEventListener('resize', setVH);
window.visualViewport?.addEventListener('scroll', setVH);

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const P = {plus:'M12 5v14M5 12h14',search:'M21 21l-4.3-4.3M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z',grid:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',list:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',x:'M18 6L6 18M6 6l12 12',image:'M4 5h16v14H4zM8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM20 16l-5-5-9 8',trash:'M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14',more:'M5 12h.01M12 12h.01M19 12h.01',lib:'M4 4h4v16H4zM10 4h4v16h-4zM17 5l3.5 1-4 14-3.5-1z',apps:'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z',out:'M9 21H5V3h4M16 17l5-5-5-5M21 12H9',chev:'M6 9l6 6 6-6',check:'M5 12l5 5L20 7',spark:'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',cog:'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',edit:'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',note:'M6 3h9l5 5v13H6zM14 3v6h6M9 13h8M9 17h6',link:'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',copy:'M9 9h11v11H9zM5 15V5a1 1 0 0 1 1-1h10',history:'M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 7v5l3 2',chart:'M4 20V11M10 20V4M16 20v-6M22 20H2',broom:'M19 3l-7 7M9 11l4 4M4 20c3 0 6-1 8-5l-4-4c-4 2-5 5-5 9z',filter:'M4 5h16l-6 8v6l-4-2v-4z',sort:'M7 4v16M7 4l-3 3M7 4l3 3M17 20V4M17 20l-3-3M17 20l3-3',home:'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',rows:'M4 6h16M4 12h16M4 18h16',close:'M18 6L6 18M6 6l12 12'};
export const icon = (n, s = 18) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`;

export function toast(msg, kind = '') {
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.textContent = msg;
  document.getElementById('toasts').append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 260); }, kind === 'error' ? 5000 : 2800);
}

export function closeMenu() { document.getElementById('menu')?.remove(); document.removeEventListener('pointerdown', away, true); }
function away(e) { if (!e.target.closest('#menu')) closeMenu(); }
export function openMenu(anchor, items, current, onPick) {
  closeMenu();
  const m = document.createElement('div'); m.id = 'menu'; m.className = 'menu'; m.setAttribute('role', 'listbox');
  m.innerHTML = items.map(i => `<button type="button" role="option" class="opt${i.v === current ? ' on' : ''}" data-v="${esc(i.v)}"><span>${esc(i.l)}</span>${i.v === current ? icon('check', 15) : ''}</button>`).join('');
  document.body.append(m);
  const r = anchor.getBoundingClientRect(), w = Math.max(r.width, 190); m.style.minWidth = w + 'px';
  m.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
  const h = m.offsetHeight; m.style.top = (innerHeight - r.bottom > h + 12 ? r.bottom + 6 : Math.max(8, r.top - h - 6)) + 'px';
  m.addEventListener('click', e => { const b = e.target.closest('.opt'); if (b) { closeMenu(); anchor.focus?.(); onPick(b.dataset.v); } });
  m.addEventListener('keydown', e => {
    const o = [...m.querySelectorAll('.opt')], i = o.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); o[(i + 1) % o.length].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); o[(i - 1 + o.length) % o.length].focus(); }
    else if (e.key === 'Escape') { e.stopPropagation(); closeMenu(); anchor.focus?.(); }
  });
  setTimeout(() => document.addEventListener('pointerdown', away, true));
  (m.querySelector('.on') || m.querySelector('.opt'))?.focus();
}

export function openModal(html, { onClose, size = '' } = {}) {
  const o = document.createElement('div'); o.className = 'overlay';
  o.innerHTML = `<div class="modal ${size}" role="dialog" aria-modal="true">${html}</div>`;
  const prev = document.activeElement; document.body.append(o); document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => o.classList.add('in'));
  const close = () => { o.classList.remove('in'); setTimeout(() => { o.remove(); if (!document.querySelector('.overlay')) document.body.style.overflow = ''; prev?.focus?.(); onClose?.(); }, 180); };
  o.addEventListener('pointerdown', e => { if (e.target === o) close(); });
  o.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  o.querySelectorAll('[data-x]').forEach(b => b.addEventListener('click', close));
  // Di HP, jangan autofocus kotak teks: itu langsung memunculkan keyboard dan menutupi modal sebelum sempat dilihat.
  const coarse = matchMedia('(pointer: coarse)').matches;
  const target = o.querySelector('[autofocus]') || (coarse ? null : o.querySelector('input,button'));
  if (target && !(coarse && /INPUT|TEXTAREA/.test(target.tagName))) target.focus();
  else o.querySelector('.modal').setAttribute('tabindex', '-1'), o.querySelector('.modal').focus();
  return { el: o.firstElementChild, close };
}
