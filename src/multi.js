// 只在多人房出現的內容。正文放在 multi-data.js（已打亂），載入時還原。規則在 engine.js 的「多人暗線」一節
import data from './multi-data.js';
import { turn } from './scramble.js';
import { EDITS, EDITS2 } from './words.js';
import { WAYS } from './ways.js';
import { scrub } from './scrub.js';
export const M = JSON.parse(turn(data, -1));
export const REPAIR = 'mt:' + M.REPAIR.id, ROOM = 'mt:' + M.ROOM.id, DESK = 'mt:' + M.DESK.id;
export const MT_EVENTS = { [REPAIR]: M.REPAIR, [ROOM]: M.ROOM, [DESK]: M.DESK };
// 和單人的個人事件一樣設為不可列舉：不算進事件總數，也不會存進收藏留到下一局
for (const [id, e] of Object.entries(MT_EVENTS)) for (const [o, value] of [[EDITS, e.edit], [WAYS, [e.way]], [EDITS2, M.E2[e.id]]]) Object.defineProperty(o, id, { value, enumerable: false });
export const MT_KEEPS = Object.entries(MT_EVENTS).filter(([, e]) => e.k).map(([id, e]) => ({ id, n: e.k, d: e.d }));
// 每個帳號的進度，只會變大。s、a 讀過哪些單據（每一位代表一張，次序不可改，只可在最後加，最多 31 張）；r 看過中間的一幕、b 與 c 看過另外兩件事
const FULL = { s: 2 ** M.SHEETS.length - 1, a: 2 ** M.AFTER.length - 1, r: 1, b: 1, c: 1 };
export const fitMt = x => Object.fromEntries(Object.entries(FULL).map(([k, m]) => [k, x && Number.isInteger(x[k]) && x[k] > 0 ? x[k] & m : 0]));
export const joinMt = (a, b) => { const x = fitMt(a), y = fitMt(b); return Object.fromEntries(Object.keys(FULL).map(k => [k, x[k] | y[k]])); };
export const count = n => { let c = 0; while (n) { c += n & 1; n >>>= 1; } return c; };
export const sheetText = x => Array.isArray(x) && x[0] === 'b' ? (M.BLANK_SHEETS[x[1]] || '').replace(/\{字\}/g, () => scrub(String(x[2]))) : (Array.isArray(x) && (x[0] === 'a' ? M.AFTER : M.SHEETS)[x[1]]) || '';
