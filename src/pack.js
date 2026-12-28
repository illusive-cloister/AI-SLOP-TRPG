// 房間資料的寫入格式。新格式會壓縮，並在外面列出成員 m 和是否仍在等人 o，讓資料庫規則可以核對；規則未更新的資料庫仍用舊格式。
import { deflateSync, inflateSync, strToU8, strFromU8 } from 'fflate';
import { DICT } from './dict.js';
const dictionary = strToU8(DICT), MARK = 'z1:', MAX = 400000;
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
export function pack(s, t, plain) {
  const j = JSON.stringify(s); if (plain) return { v: s.v, t, j };
  const m = { [s.host]: true }; for (const p of s.players) if (!p.ai) m[p.id] = true;
  return { v: s.v, t, j: MARK + b64(deflateSync(strToU8(j), { level: 6, dictionary })), m, o: s.phase === 'lobby' };
}
// 讀不懂便回傳 null。解壓後的大小有上限，壞資料不能塞滿記憶體
export function unpack(x) {
  try { const j = x.j; if (!j.startsWith(MARK)) return JSON.parse(j); const s = JSON.parse(strFromU8(inflateSync(Uint8Array.from(atob(j.slice(MARK.length)), c => c.charCodeAt(0)), { dictionary, out: new Uint8Array(MAX) }))); return s && typeof s === 'object' ? s : null; } catch { return null; }
}
