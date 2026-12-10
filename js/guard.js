// Dipasang di app.html: sembunyikan halaman sampai sesi login terdeteksi.
// Ini hanya pintu tampilan. Pengaman data sebenarnya ada di RLS Supabase.
(() => {
  const html = document.documentElement;
  const hasSession = () => Object.keys(localStorage).some(k => /^sb-.*-auth-token$/.test(k));
  if (!hasSession()) { location.replace('index.html'); return; }
  html.style.opacity = '0';
  addEventListener('DOMContentLoaded', () => {
    html.style.transition = 'opacity .5s ease';
    requestAnimationFrame(() => { html.style.opacity = '1'; });
  });
  setInterval(() => { if (!hasSession()) location.replace('index.html'); }, 1500);
})();
