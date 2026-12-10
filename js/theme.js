// Dipakai di semua halaman: terapkan nama, ikon, dan warna aksen dari cache, plus daftar PWA.
(() => {
  const h = document.head, add = (rel, href, extra = {}) => { const l = document.createElement('link'); l.rel = rel; l.href = href; Object.assign(l, extra); h.append(l); };
  let t = {}; try { t = JSON.parse(localStorage.getItem('ml_theme')) || {}; } catch {}
  if (/^#[0-9a-f]{6}$/i.test(t.accent || '')) {
    const n = parseInt(t.accent.slice(1), 16), m = c => Math.round(c + (255 - c) * 0.22).toString(16).padStart(2, '0');
    document.documentElement.style.setProperty('--accent', t.accent);
    document.documentElement.style.setProperty('--accent-hi', '#' + m(n >> 16) + m((n >> 8) & 255) + m(n & 255));
  }
  if (t.site_name) document.title = document.title.replace('MediaList', t.site_name);
  const icon = t.icon_url || 'icons/icon-192.png';
  add('icon', icon); add('apple-touch-icon', icon); add('manifest', 'manifest.webmanifest');
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();
