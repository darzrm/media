import { openModal, icon } from './ui.js';

export async function cropImage(file, { aspect = 2 / 3, out = [600, 900], title = 'Crop cover' } = {}) {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return null;
  return new Promise(resolve => {
    const VW = Math.min(300, innerWidth - 80), VH = Math.round(VW / aspect);
    let result = null;
    const m = openModal(`<div class="m-head"><h3>${title}</h3><button type="button" class="icon-btn" data-x aria-label="Close">${icon('x')}</button></div>
      <div class="m-body crop"><div class="crop-view" style="width:${VW}px;height:${VH}px"><canvas width="${VW}" height="${VH}"></canvas></div>
      <label class="zoom"><span>Zoom</span><input type="range" min="1" max="4" step="0.01" value="1" aria-label="Zoom"></label><p class="hint">Drag to reposition the photo.</p></div>
      <div class="m-foot"><button type="button" class="btn ghost" data-x>Cancel</button><button type="button" class="btn primary" id="ok">Use photo</button></div>`,
      { size: 'sm', onClose: () => resolve(result) });
    const cv = m.el.querySelector('canvas'), ctx = cv.getContext('2d'), zoom = m.el.querySelector('input'), base = Math.max(VW / bmp.width, VH / bmp.height);
    let z = 1, x = (VW - bmp.width * base) / 2, y = (VH - bmp.height * base) / 2;
    const clamp = () => { const s = base * z; x = Math.min(0, Math.max(VW - bmp.width * s, x)); y = Math.min(0, Math.max(VH - bmp.height * s, y)); };
    const draw = () => { clamp(); ctx.clearRect(0, 0, VW, VH); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bmp, x, y, bmp.width * base * z, bmp.height * base * z); };
    const setZoom = nz => { const s0 = base * z, cx = (VW / 2 - x) / s0, cy = (VH / 2 - y) / s0; z = Math.min(4, Math.max(1, nz)); const s1 = base * z; x = VW / 2 - cx * s1; y = VH / 2 - cy * s1; zoom.value = z; draw(); };
    zoom.addEventListener('input', () => setZoom(+zoom.value));
    cv.parentElement.addEventListener('wheel', e => { e.preventDefault(); setZoom(z - e.deltaY * 0.002); }, { passive: false });
    let last = null;
    cv.addEventListener('pointerdown', e => { last = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (!last) return; x += e.clientX - last[0]; y += e.clientY - last[1]; last = [e.clientX, e.clientY]; draw(); });
    cv.addEventListener('pointerup', () => { last = null; });
    draw();
    m.el.querySelector('#ok').addEventListener('click', () => {
      const o = document.createElement('canvas'); o.width = out[0]; o.height = out[1];
      const c = o.getContext('2d'), k = out[0] / VW, s = base * z * k; c.imageSmoothingQuality = 'high';
      c.drawImage(bmp, x * k, y * k, bmp.width * s, bmp.height * s);
      o.toBlob(b => { if (b && b.type === 'image/webp') { result = b; m.close(); } else o.toBlob(j => { result = j; m.close(); }, 'image/jpeg', 0.85); }, 'image/webp', 0.82);
    });
  });
}

// Perkecil gambar (tanpa crop) ke maksimal 600x900 dan kompres jadi WebP.
export async function fitImage(blob, max = [600, 900]) {
  const bmp = await createImageBitmap(blob), k = Math.min(1, max[0] / bmp.width, max[1] / bmp.height);
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob(b => b && b.type === 'image/webp' ? res(b) : c.toBlob(j => j ? res(j) : rej(new Error('encode failed')), 'image/jpeg', 0.85), 'image/webp', 0.82));
}
