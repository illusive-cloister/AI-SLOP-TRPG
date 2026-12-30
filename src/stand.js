// 玩家自行上傳的立繪。每張統一成 3:4 的畫布，顏色和透明部分分開壓縮（手機瀏覽器不能輸出帶透明的小檔案），顯示前才合併。只存在這部裝置。
export const MOODS = { calm: ['平常', '一定要有'], hurt: ['受傷', '生命低於一半'], low: ['自我低落', '自我低於一半'], down: ['倒下', '歸零之後'], happy: ['高興', '打贏或大成功'] };
export const W = 540, H = 720;
const canvas = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
const okPic = x => typeof x === 'string' && x.length < 400000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x);
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error('圖片打不開')); i.src = src; });
const RING = Array.from({ length: 16 }, (_, i) => [Math.cos(i * Math.PI / 8), Math.sin(i * Math.PI / 8)]);

// 把一個圖片檔變成 { c 顏色, m 透明部分, top 最高一點, solid 是否沒有去底 }
export async function pack(file) {
  const u = URL.createObjectURL(file);
  try {
    const im = await load(u), k = Math.min(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
    if (!(w > 0 && h > 0)) throw Error('圖片沒有大小');
    const [a, x] = canvas(); x.imageSmoothingQuality = 'high'; x.drawImage(im, (W - w) / 2, H - h, w, h); // 左右置中，腳貼底邊
    const d = x.getImageData(0, 0, W, H), p = d.data; let top = H, clear = 0;
    for (let i = 3, n = 0; i < p.length; i += 4, n++) if (p[i] < 250) clear++; else if (top === H) top = Math.floor(n / W);
    if (top === H) throw Error('這張圖是空白的');
    // 透明部分的邊緣墊上相近的顏色，壓縮後輪廓才不會有黑邊
    const [c, y] = canvas(); y.fillStyle = '#888'; y.fillRect(0, 0, W, H); for (const r of [12, 8, 5, 3, 1]) for (const [q, s] of RING) y.drawImage(a, q * r, s * r); for (let i = 0; i < 6; i++) y.drawImage(a, 0, 0);
    for (let i = 0; i < p.length; i += 4) { p[i] = p[i + 1] = p[i + 2] = p[i + 3]; p[i + 3] = 255; }
    const [m, z] = canvas(); z.putImageData(d, 0, 0);
    let q = .84, col; do { col = c.toDataURL('image/jpeg', q); q -= .1; } while (col.length > 90000 && q > .3);
    return { c: col, m: m.toDataURL('image/jpeg', .8), top, solid: clear < (W * H - w * h) + w * h * .01 };
  } finally { URL.revokeObjectURL(u); }
}
// 整套左右反轉：角色面向右邊的立繪，反轉後便面向敵人。頭像的取景一併反轉
export async function flip(set) {
  const one = async (src, q) => { const i = await load(src), [c, x] = canvas(); x.translate(W, 0); x.scale(-1, 1); x.drawImage(i, 0, 0, W, H); let u; do { u = c.toDataURL('image/jpeg', q); q -= .06; } while (u.length > 90000 && q > .3); return u; }, pics = {};
  for (const [k, p] of Object.entries(set.pics)) pics[k] = { ...p, c: await one(p.c, .92), m: await one(p.m, .92) };
  const h = headOf(set); return { ...set, pics, hx: W - h.hx - h.hs };
}
// 狀態效果（九火繪製）：沒有放差分的狀態，在平常那張上面疊這兩張圖，只疊在人物有畫的地方。h 生命低（黑）、s 自我低（白）；兩樣都有時黑色在上
const FX = typeof FX_FILES === 'undefined' ? {} : FX_FILES, fxBase = typeof document !== 'undefined' && document.currentScript && document.currentScript.src ? new URL('fx/', document.currentScript.src).href : 'fx/', fxs = {};
const fxOf = k => fxs[k] || (fxs[k] = load(FX[k].startsWith('data:') ? FX[k] : fxBase + FX[k]).catch(() => { fxs[k] = null; return null; })); // 用到才下載；失敗便不加效果
// 合併成一張可以顯示的圖。edge：加上白色紙邊，像剪下來的紙人
async function join(x, edge, fx = '') {
  const [ci, mi] = await Promise.all([load(x.c), load(x.m)]), [a, g] = canvas(), [b, f] = canvas(); g.drawImage(ci, 0, 0, W, H); f.drawImage(mi, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H), m = f.getImageData(0, 0, W, H).data; for (let i = 0; i < m.length; i += 4) d.data[i + 3] = m[i] < 14 ? 0 : m[i] > 242 ? 255 : m[i];
  g.putImageData(d, 0, 0); for (const k of 'sh') if (fx.includes(k) && FX[k]) { const i = await fxOf(k); if (i) { g.globalCompositeOperation = 'source-atop'; g.drawImage(i, 0, 0, W, H); g.globalCompositeOperation = 'source-over'; } }
  if (!edge) return a;
  f.clearRect(0, 0, W, H); for (const [q, s] of RING) f.drawImage(a, q * 7, s * 7); f.globalCompositeOperation = 'source-in'; f.fillStyle = '#fff'; f.fillRect(0, 0, W, H); f.globalCompositeOperation = 'source-over'; f.drawImage(a, 0, 0); return b;
}
// 頭像：由立繪裁出一個正方形。at 是由頂部起計的位置，hx 由左邊起計，hs 是邊長。取景的畫面在 crop.js
export const flat = x => join(x);
export const HEAD = 270, HEAD_MAX = H - HEAD, headAt = x => Math.max(0, Math.min(HEAD_MAX, x.top - 14));

/* ---------- 存放 ---------- */
// 一份立繪 = { pics: { calm, hurt, … }, edge, at }。瀏覽器不准存放時，仍然可以在這一次使用
const all = new Map(), asked = new Set(); let db = null;
const open = () => db || (db = new Promise((ok, no) => { const r = indexedDB.open('slop.stand', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error || Error('不能存放')); }));
const run = (mode, f) => open().then(d => new Promise((ok, no) => { const t = d.transaction('s', mode), q = f(t.objectStore('s')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }));
export function fixSet(x) { if (!x || typeof x !== 'object' || !x.pics) return null; const pics = {}; for (const k of Object.keys(MOODS)) { const p = x.pics[k]; if (p && okPic(p.c) && okPic(p.m)) pics[k] = { c: p.c, m: p.m, top: Math.max(0, Math.min(H, +p.top || 0)), solid: !!p.solid }; } return pics.calm ? { pics, edge: x.edge !== false, ...headOf(x) } : null; }
export const headOf = x => { const hs = Math.max(24, Math.min(W, +x.hs || HEAD)), hx = Number.isFinite(x.hx) ? x.hx : (W - hs) / 2; return { at: Math.max(0, Math.min(H - hs, +x.at || 0)), hx: Math.max(0, Math.min(W - hs, hx)), hs }; }; // 舊的立繪只有 at：照舊置中、照舊大小
// 讀取某位角色的立繪；第一次會在背景載入，載入後呼叫 done
export function standOf(id, done) {
  if (all.has(id)) return all.get(id);
  if (id && !asked.has(id)) { asked.add(id); run('readonly', s => s.get(id)).then(fixSet, () => null).then(x => { if (!all.has(id)) { all.set(id, x); if (x) done?.(); } }); }
  return null;
}
export const ready = id => new Promise(ok => { if (all.has(id)) ok(); else { standOf(id); let n = 0; const t = setInterval(() => { if (all.has(id) || ++n > 40) { clearInterval(t); ok(); } }, 50); } });
export async function setStand(id, x) { x = fixSet(x); all.set(id, x); try { await run('readwrite', s => (x ? s.put(x, id) : s.delete(id))); return true; } catch { return !x; } }

// 另外上傳的頭像：{ c 原圖, x, y, s 取景 }，和立繪放在同一處，編號前面加 av:
export const getAv = id => run('readonly', s => s.get('av:' + id)).then(x => (x && okPic(x.c) && ['x', 'y', 's'].every(k => Number.isFinite(x[k])) ? x : null), () => null);
export const setAv = (id, x) => run('readwrite', s => (x ? s.put(x, 'av:' + id) : s.delete('av:' + id))).then(() => true, () => !x);

/* ---------- 顯示 ---------- */
const urls = new Map(); // 合併好的圖
export function urlOf(p, edge, done, fx = '') {
  const k0 = p.c + (edge ? 1 : 0), k = k0 + fx, o = urls.get(k); if (o) return o; if (o === '') return urls.get(k0) || ''; urls.set(k, ''); // 效果未疊好之前先顯示原圖，不會閃走
  join(p, edge, fx).then(c => new Promise(ok => c.toBlob(ok, 'image/png'))).then(b => { urls.set(k, URL.createObjectURL(b)); if (urls.size > 48) { const f = urls.keys().next().value; if (urls.get(f)) URL.revokeObjectURL(urls.get(f)); urls.delete(f); } done?.(); }).catch(() => {});
  return fx ? urls.get(k0) || '' : '';
}
// 按狀態選圖：{ down, low, hurt, happy }，可以同時受傷和自我低落。有差分便用差分；沒有的狀態用平常那張疊上效果。回傳 [用哪一張, 疊甚麼效果, 樣式]
export function pick(pics, st) {
  if (st.down) return pics.down ? ['down', '', ''] : ['calm', 'sh', 'as-down'];
  const k = st.low && pics.low ? 'low' : st.hurt && pics.hurt ? 'hurt' : st.happy && !st.low && !st.hurt && pics.happy ? 'happy' : 'calm';
  return [k, (st.low && k !== 'low' ? 's' : '') + (st.hurt && k !== 'hurt' ? 'h' : ''), ''];
}
export const moodName = st => Object.keys(MOODS).filter(k => st[k]).map(k => MOODS[k][0]).join('、') || MOODS.calm[0];

/* ---------- 隊友的立繪 ---------- */
// 圖的編號由內容算出。只在這一次遊玩期間留在記憶體，不會存進隊友的裝置
const hash = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return ((a ^ b >>> 15) >>> 0).toString(36) + ((b ^ a >>> 13) >>> 0).toString(36); };
const code = p => hash(p.c + p.m), far = new Map();
export const outgoing = set => (set ? { pics: Object.fromEntries(Object.entries(set.pics).map(([k, p]) => [k, { c: p.c, m: p.m }])), list: JSON.stringify({ e: set.edge ? 1 : 0, ...Object.fromEntries(Object.entries(set.pics).map(([k, p]) => [k, code(p)])) }) } : null);
export function listOf(x) { try { const o = JSON.parse(x), r = { edge: !!o.e, pics: {} }; for (const k of Object.keys(MOODS)) if (typeof o[k] === 'string' && /^[a-z0-9]{4,16}$/.test(o[k])) r.pics[k] = o[k]; return r.pics.calm ? r : null; } catch { return null; } }
// 下載一次便記住；失敗的話隔一會再試。內容與編號不符的不要
export function farPic(id, get, done) {
  const o = far.get(id); if (o && (o.p || Date.now() < o.t)) return o.p || null;
  far.set(id, { t: Date.now() + 15000 }); get().then(x => { if (x && okPic(x.c) && okPic(x.m) && code(x) === id) { far.set(id, { p: { c: x.c, m: x.m } }); done(); } }).catch(() => {}); return null;
}
