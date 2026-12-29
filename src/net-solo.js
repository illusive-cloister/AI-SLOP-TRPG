// 單人模式：一切在自己的瀏覽器裡進行，每一步自動存檔。
import { reduce, newRoom, upgrade, SOLO } from './engine.js';
const KEY = 'slop.solo', SEAT = 'slop.solo.tab';
// lobby：還未出發的不算上次的冒險，只有同一局在另一分頁接手時才讀
export const soloSave = lobby => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.phase !== 'end' && (lobby === true || s.phase !== 'lobby') ? upgrade(s, Date.now()) : null; } catch { return null; } };
export const soloDrop = () => { try { localStorage.removeItem(KEY); } catch { /* 沒有存檔 */ } };
export function soloNet(onState, resume, tutorial, intro) {
  // 同一個瀏覽器開了兩個分頁：最後接手的一頁可以玩，另一頁停下，避免互相覆蓋進度
  const tab = Math.random().toString(36).slice(2), seat = () => { try { localStorage.setItem(SEAT, tab); } catch { /* 不影響遊玩 */ } }, held = () => { try { const x = localStorage.getItem(SEAT); return !x || x === tab; } catch { return true; } };
  let s = resume || newRoom({ code: SOLO, seed: (Math.random() * 2 ** 32) | 0, host: 'me', settings: { timer: 0, tutorial, intro }, now: Date.now() });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 無法存檔時照樣可以玩 */ } };
  const heard = e => { if (e.key === SEAT && !net.taken && !held()) { net.taken = true; onState(s); } };
  seat(); globalThis.addEventListener?.('storage', heard);
  setTimeout(() => onState(s), 0);
  const net = { uid: 'me', solo: true, code: null, now: () => Date.now(), chat() {}, taken: false,
    async claim() { s = soloSave(true) || s; seat(); net.taken = false; onState(s); return true; },
    async dispatch(a) { if (!held()) { net.taken = true; onState(s); return false; } const n = reduce(s, { id: 'me', ...a, now: Date.now() }); if (n) { s = n; save(); onState(s); } return !!n; },
    leave() { globalThis.removeEventListener?.('storage', heard); } };
  return net;
}
