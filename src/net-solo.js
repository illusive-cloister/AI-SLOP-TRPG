// 單人模式：一切在自己的瀏覽器裡進行，每一步自動存檔。
import { reduce, newRoom } from './engine.js';
const KEY = 'slop.solo';
export const soloSave = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.phase !== 'end' ? s : null; } catch { return null; } };
export function soloNet(onState, resume, tutorial) {
  let s = resume || newRoom({ code: '單人', seed: (Math.random() * 2 ** 32) | 0, host: 'me', settings: { timer: 0, tutorial }, now: Date.now() });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 無法存檔時照樣可以玩 */ } };
  setTimeout(() => onState(s), 0);
  return { uid: 'me', solo: true, code: null, now: () => Date.now(), avatars: {}, chat() {},
    async dispatch(a) { const n = reduce(s, { id: 'me', ...a, now: Date.now() }); if (n) { s = n; save(); onState(s); } return !!n; },
    setAvatar(x) { this.avatars.me = x; }, leave() { } };
}
