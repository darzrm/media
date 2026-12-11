// Tema monokrom. Dipakai di semua halaman, termasuk login. Nilai disimpan di cache lokal dan di app_settings.
(() => {
  const T = {
    system:   { name: 'System' },
    graphite: { name: 'Graphite', scheme: 'dark',  bg: '#0e0e10', surface: '#151517', s2: '#1c1c1f', line: '#27272b', hi: '#3a3a40', text: '#ededee', muted: '#8e8e96', accent: '#ededee', ahi: '#ffffff', on: '#0e0e10' },
    midnight: { name: 'Midnight', scheme: 'dark',  bg: '#000000', surface: '#0a0a0a', s2: '#121212', line: '#1f1f1f', hi: '#333333', text: '#f2f2f2', muted: '#8a8a8a', accent: '#f2f2f2', ahi: '#ffffff', on: '#000000' },
    ash:      { name: 'Ash',      scheme: 'dark',  bg: '#1f1f21', surface: '#272729', s2: '#303033', line: '#3a3a3d', hi: '#505054', text: '#f0f0f1', muted: '#a0a0a6', accent: '#f0f0f1', ahi: '#ffffff', on: '#1f1f21' },
    paper:    { name: 'Paper',    scheme: 'light', bg: '#f4f4f2', surface: '#ffffff', s2: '#eeeeeb', line: '#e0e0dc', hi: '#c9c9c4', text: '#161616', muted: '#6a6a66', accent: '#161616', ahi: '#000000', on: '#f4f4f2' },
    snow:     { name: 'Snow',     scheme: 'light', bg: '#ffffff', surface: '#fafafa', s2: '#f1f1f1', line: '#e4e4e4', hi: '#cfcfcf', text: '#000000', muted: '#666666', accent: '#000000', ahi: '#222222', on: '#ffffff' }
  };
  const resolve = n => n === 'system' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'paper' : 'graphite') : (T[n] ? n : 'graphite');
  function apply(name) {
    const t = T[resolve(name)], r = document.documentElement.style;
    const map = { '--bg': t.bg, '--surface': t.surface, '--surface-2': t.s2, '--line': t.line, '--line-hi': t.hi, '--text': t.text, '--muted': t.muted, '--accent': t.accent, '--accent-hi': t.ahi, '--on-accent': t.on };
    for (const k in map) r.setProperty(k, map[k]);
    r.colorScheme = t.scheme;
    let m = document.querySelector('meta[name="theme-color"]');
    if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.append(m); }
    m.content = t.bg;
  }
  let c = {}; try { c = JSON.parse(localStorage.getItem('ml_theme')) || {}; } catch {}
  apply(c.theme || 'graphite');
  matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', () => { let x = {}; try { x = JSON.parse(localStorage.getItem('ml_theme')) || {}; } catch {} if (x.theme === 'system') apply('system'); });
  window.MLTheme = { THEMES: T, apply };

  if (c.site_name) document.title = document.title.replace('MediaList', c.site_name);
  const h = document.head, add = (rel, href) => { const l = document.createElement('link'); l.rel = rel; l.href = href; h.append(l); };
  const icon = c.icon_url || 'icons/icon-192.png';
  add('icon', icon); add('apple-touch-icon', icon); add('manifest', 'manifest.webmanifest');
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();
