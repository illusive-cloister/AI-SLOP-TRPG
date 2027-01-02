// 首頁房號格子的測試碼。全部要再輸入密碼才生效。密碼只防碰巧輸入：儲存庫是公開的，擋不住會看程式的人
import { NOTES, EQUIP, RELICS, MUTS } from './content.js'; import { ACTS } from './acts.js'; import { TALES, joinTl } from './annals.js'; import { EDITS, WORDS, goodOf } from './words.js';
import { fitPlot, maxPlot } from './plot.js'; import { fitMt } from './multi.js'; import { fitNt } from './more.js'; import { END_NOTES, END_KEYS } from './more.js'; import { EVENTS } from './content.js'; import { FEATS } from './feats.js'; import { fitCoda } from './acts.js'; import { joinEn } from './ends.js';
const hash = x => { let a = 2166136261; for (let r = 0; r < 4000; r++) for (const c of 'slop:' + x + r) a = Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0; return a.toString(36); };
export const pass = x => hash(String(x).trim()) === 'rbdso9';
// 房號不會用 0、O、1、I，所以不會和真的房號相撞。0 和 O 當作一樣
export const CODES = {
  '0PAGE': { k: 'zero', n: '重置單人故事', go: '重置', x: ['單人故事會由第一局重新開始，重看的進度也會清走。未完成的單人冒險會一併結束。', '角色、行記和收藏全部保留。這一步不能還原，登入同一帳號的其他裝置也會一起重置。'] },
  '0V0ID': { k: 'void', n: '變回新帳號', go: '全部清空', x: ['角色、行記、收藏、成長、單人故事和未完成的單人冒險全部清空，好像第一次玩。登入同一帳號的其他裝置也會一起清空。', '清空之前會在這部裝置留一份備份，之後輸入 0BACK 便可以還原。'] },
  '0FULL': { k: 'full', n: '解鎖全部內容', go: '全部解鎖', x: ['收藏的每一格都會打開，單人故事當作全部讀完。角色和行記不變。書架會有足夠的點數，要自己分配。', '解鎖之前會在這部裝置留一份備份，之後輸入 0BACK 便可以還原。'] },
  '0BACK': { k: 'undo', n: '還原備份', go: '還原', x: ['回到上一次清空或解鎖之前的樣子。那之後的紀錄會失去，登入同一帳號的其他裝置也會一起還原。'] }
};
export const codeOf = x => { const c = String(x).replace(/O/g, '0'); return Object.hasOwn(CODES, c) ? c : ''; };
// 全部打開的一份。角色、行記和成長的分配不動
export function full(m, { ends, keeps, name, now }) {
  const all = a => [...new Set(a)], items = [...Object.keys(EQUIP), ...Object.keys(RELICS)].filter(id => !(EQUIP[id] || RELICS[id]).own), mess = k => ACTS[k].end.mess.map((_, i) => i);
  const tl = Object.fromEntries(TALES.map(k => [k, { d: 1, e: mess(k), w: EVENTS.filter(e => e.s === k && Object.hasOwn(EDITS, e.id)).flatMap(e => Object.keys(EDITS[e.id].to).filter(w => goodOf(e.id, w)).map(w => `${e.id}:${w}`)), m: Object.keys(MUTS), h: [1, 2, 3], q: [] }]));
  return { ...m, notes: NOTES.map((_, i) => i), ends: all([...m.ends, ...ends]), en: joinEn(m.en, Object.fromEntries(ends.map(n => [n, { c: 1, t: now, p: name, o: 1 }]))), items: all([...m.items, ...items]), keeps: all([...m.keeps, ...keeps]), wd: [...WORDS], tl: joinTl(m.tl, tl), coda: fitCoda(Object.fromEntries(TALES.map(k => [k, mess(k)]))),
    mt: { ...m.mt, ...fitMt({ s: 2 ** 30 - 1, a: 2 ** 30 - 1, r: 1, b: 1, c: 1 }) }, nt: fitNt({ g: Object.keys(END_NOTES), k: END_KEYS.map(q => q.k) }), plot: { ...m.plot, ...maxPlot(m.plot, fitPlot(Object.fromEntries(Object.keys(fitPlot()).map(k => [k, 1e6])))) }, ft: { ...Object.fromEntries(FEATS.map(f => [f.id, now])), ...m.ft }, hd: 1, runs: Math.max(1, m.runs), wins: Math.max(1, m.wins) };
}
