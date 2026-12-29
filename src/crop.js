// 裁頭像：一個正方形取景框，可以拖動、兩指縮放、用滑桿或按鈕。立繪和另外上傳的圖片共用。
// 取景只用三個數：x、y 是框的左上角，s 是邊長，全部以原圖的像素計算。框永遠在圖片之內，所以不會露出空白
import * as S from './stand.js';
export const OUT = 256, DEEP = 5; // 頭像的邊長；最多放大幾倍
const load = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error('圖片打不開')); i.src = u; });
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export const big = o => Math.min(o.w, o.h), tiny = o => Math.max(24, Math.round(big(o) / DEEP));
export function fit(o, v) { const n = (x, d) => (Number.isFinite(+x) ? +x : d), s = Math.max(tiny(o), Math.min(big(o), n(v.s, big(o)))); return { s, x: Math.max(0, Math.min(o.w - s, n(v.x, (o.w - s) / 2))), y: Math.max(0, Math.min(o.h - s, n(v.y, 0))) }; }
// 以畫面上某一點為中心縮放。px、py 是那一點在框內的位置，0 至 1
export const zoom = (o, v, s, px = .5, py = .5) => { s = Math.max(tiny(o), Math.min(big(o), s)); return fit(o, { s, x: v.x + (v.s - s) * px, y: v.y + (v.s - s) * py }); };
export function draw(c, o, v) { const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(o.pic, v.x, v.y, v.s, v.s, 0, 0, c.width, c.height); }
export function output(o, v) { const [c] = mk(OUT, OUT); draw(c, o, v); let q = .86, u; do { u = c.toDataURL('image/jpeg', q); q -= .1; } while (u.length > 30000 && q > .1); return u; }

/* ---------- 圖片來源 ---------- */
export async function ofStand(p) { const pic = await S.flat(p); return { k: 'stand', pic, w: pic.width, h: pic.height }; }
export async function ofUrl(u) { const pic = await load(u); return { k: 'own', src: u, pic, w: pic.naturalWidth, h: pic.naturalHeight }; }
// 上傳的檔案：先縮小並墊白底，連同取景一起留在這部裝置，日後可以再調整
export async function ofFile(f) {
  const u = URL.createObjectURL(f); try { const im = await load(u), k = Math.min(1, 900 / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k)); if (!(im.naturalWidth > 0)) throw Error('圖片沒有大小'); const [c, g] = mk(w, h); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h); let q = .88, o; do { o = c.toDataURL('image/jpeg', q); q -= .1; } while (o.length > 300000 && q > .2); return ofUrl(o); } finally { URL.revokeObjectURL(u); }
}
export const start = o => fit(o, { s: big(o), y: 0 }); // 另外上傳的圖片：最大、置中、貼頂

/* ---------- 畫面 ---------- */
const row = (id, n, a, b, less, more) => `<div class="cr"><span>${n}</span><button data-a="cut" data-v="${id}:-1" aria-label="${less}">−</button><input type="range" id="cut-${id}" data-cut="${id}" min="0" max="100" step="1" aria-label="${n}"><button data-a="cut" data-v="${id}:1" aria-label="${more}">＋</button></div>`;
export const box = (kinds, on) => `<div class="cutbox">${kinds.length > 1 ? `<div class="chips" role="group" aria-label="頭像用哪一張圖">${kinds.map(k => `<button data-a="cutof" data-v="${k}" aria-pressed="${k === on}" class="${k === on ? 'on' : ''}">${k === 'stand' ? '用立繪' : '用另外上傳的圖'}</button>`).join('')}</div>` : ''}
  <div class="cutter"><canvas id="cut" width="${OUT * 2}" height="${OUT * 2}" role="img" aria-label="頭像取景。可以用手指或滑鼠拖動"></canvas><div class="crs"><p class="sm">在圖上拖動可以移動，兩指開合可以放大縮小。也可以用下面的滑桿。</p>${row('s', '大小', 0, 0, '縮小', '放大')}${row('x', '左右', 0, 0, '向左看', '向右看')}${row('y', '上下', 0, 0, '向上看', '向下看')}<button class="q" data-a="cutre">重設</button></div></div></div>`;
// 滑桿的數字（0 至 100）與取景互換
export const toBars = (o, v) => ({ s: big(o) === tiny(o) ? 0 : (big(o) - v.s) / (big(o) - tiny(o)) * 100, x: o.w > v.s ? v.x / (o.w - v.s) * 100 : 50, y: o.h > v.s ? v.y / (o.h - v.s) * 100 : 50 });
export function fromBar(o, v, k, n) { return k === 's' ? zoom(o, v, big(o) - n / 100 * (big(o) - tiny(o))) : fit(o, { ...v, [k]: n / 100 * ((k === 'x' ? o.w : o.h) - v.s) }); }
export function paint(o, v) { const c = document.getElementById('cut'); if (!c || !o) return; draw(c, o, v); const b = toBars(o, v); for (const k of ['s', 'x', 'y']) { const e = document.getElementById('cut-' + k), off = (k === 'x' && o.w - v.s < 1) || (k === 'y' && o.h - v.s < 1); if (!e) continue; if (document.activeElement !== e || !e.matches(':active')) e.value = Math.round(b[k]); e.disabled = off; e.closest('.cr').classList.toggle('off', off); e.closest('.cr').querySelectorAll('button').forEach(x => { x.disabled = off; }); } }
// 手勢：一指或滑鼠拖動，兩指縮放，滑鼠滾輪縮放。get 取得現在的 [來源, 取景]，set 寫回去
export function gestures(get, set) {
  const at = new Map(); const mine = e => e.target && e.target.id === 'cut';
  document.addEventListener('pointerdown', e => { if (!mine(e) || !get()) return; e.preventDefault(); at.set(e.pointerId, [e.clientX, e.clientY]); try { e.target.setPointerCapture(e.pointerId); } catch { /* 照樣可以拖 */ } });
  document.addEventListener('pointermove', e => {
    const was = at.get(e.pointerId), g = was && get(), c = document.getElementById('cut'); if (!g || !c) return; const r = c.getBoundingClientRect(); let [o, v] = g;
    const now = [e.clientX, e.clientY], other = [...at].find(([id]) => id !== e.pointerId);
    if (other) { const b = other[1], d = (p, q) => Math.max(20, Math.hypot(p[0] - q[0], p[1] - q[1])), mid = p => [((p[0] + b[0]) / 2 - r.left) / r.width, ((p[1] + b[1]) / 2 - r.top) / r.height], m0 = mid(was), m1 = mid(now); v = zoom(o, v, v.s * d(was, b) / d(now, b), m0[0], m0[1]); v = fit(o, { ...v, x: v.x - (m1[0] - m0[0]) * v.s, y: v.y - (m1[1] - m0[1]) * v.s }); }
    else v = fit(o, { ...v, x: v.x - (now[0] - was[0]) / r.width * v.s, y: v.y - (now[1] - was[1]) / r.height * v.s });
    at.set(e.pointerId, now); set(v);
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) document.addEventListener(n, e => at.delete(e.pointerId));
  document.addEventListener('wheel', e => { const g = mine(e) && get(); if (!g) return; e.preventDefault(); const r = e.target.getBoundingClientRect(); set(zoom(g[0], g[1], g[1].s * Math.exp(Math.max(-60, Math.min(60, e.deltaY)) / 300), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)); }, { passive: false });
}
