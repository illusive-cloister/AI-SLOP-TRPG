// 單人模式：一切在自己的瀏覽器裡進行，每一步自動存檔。
import { reduce, newRoom, upgrade, SOLO } from './engine.js';
const KEY = 'slop.solo';
export const soloSave = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.phase !== 'end' ? upgrade(s, Date.now()) : null; } catch { return null; } };
export function soloNet(onState, resume, tutorial, intro) {
  let s = resume || newRoom({ code: SOLO, seed: (Math.random() * 2 ** 32) | 0, host: 'me', settings: { timer: 0, tutorial, intro }, now: Date.now() });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 無法存檔時照樣可以玩 */ } };
  setTimeout(() => onState(s), 0);
  return { uid: 'me', solo: true, code: null, now: () => Date.now(), chat() {},
    async dispatch(a) { const n = reduce(s, { id: 'me', ...a, now: Date.now() }); if (n) { s = n; save(); onState(s); } return !!n; },
    leave() { } };
}
