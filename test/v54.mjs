// v0.54：改字練習、按下之後講明得失、仍然生效的效果、旁白開口的一小幕、收起常備行囊
import * as E from '../src/engine.js'; import * as SL from '../src/slip.js'; import * as B from '../src/book.js'; import { PRACTICE_ID } from '../src/practice.js'; import { TEACH } from '../src/wait.js';
const ok = (n, x) => { console.log(x ? '✓' : '✗', n); if (!x) process.exitCode = 1; }, copy = x => JSON.parse(JSON.stringify(x)), st = { str: 30, dex: 30, int: 30, wil: 30, cha: 30 };
const start = (n, seed, set = {}, c = {}) => { let s = E.newRoom({ code: n === 1 ? E.SOLO : 'ABCDE', seed, host: 'p0', settings: { intro: false, tutorial: true, ...set } }); for (let i = 0; i < n; i++) s = E.reduce(s, { type: 'join', id: 'p' + i, char: { name: '名' + i, stats: st, trait: 'watch', persona: 'hot', skill: 'heavy', facts: [`甲${i}`, `乙${i}`], ...c }, now: 1 }); return E.reduce(s, { type: 'start', id: 'p0', now: 2 }); };
const each = (s, a, now = 50) => { const pid = s.pid; for (const p of s.players.filter(p => !p.ai && !p.away)) if (s.pid === pid) s = E.reduce(s, { ...a, id: p.id, now }) || s; return s; };
const toPrac = (n, seed, set) => { let s = start(n, seed, set), c = 0; while (!(s.node.prac && s.phase === 'vote')) { if (++c > 40) throw Error('走不到練習：' + s.node.type); s = each(s, s.phase === 'vote' ? { type: 'vote', i: 0 } : { type: 'ready' }); } return s; };
const word = (s, w) => { s = E.reduce(s, { type: 'word', w, id: 'p0', pid: s.pid, now: 60 }) || s; for (const p of s.players.filter(p => !p.ai)) if (s.node.ask) s = E.reduce(s, { type: 'ask', yes: true, n: s.node.ask.n, id: p.id, now: 61 }) || s; return s; };
for (const n of [1, 2, 4]) {
  let s = toPrac(n, 7 + n); ok(`${n} 人：選了教學必定遇到改字練習，手上有兩個借來的字`, s.node.id === PRACTICE_ID && s.words.length === 2 && E.freeEdit(s) && !!TEACH[s.node.teach]);
  const ink = JSON.stringify([s.ink, s.players.map(p => p.ink)]), self = JSON.stringify(s.players.map(p => p.self)), base = s.node.o.length;
  let t = word(s, '睡'); ok('　換了普通的字：句子改了，沒有多一條路，也不用墨', t.node.ed && t.node.o.length === base && JSON.stringify([t.ink, t.players.map(p => p.ink)]) === ink && E.freeEdit(t));
  t = word(t, '光'); ok('　再換另一個字：多出一條路，仍然不用墨，自我沒有變', t.node.o.length === base + 1 && t.node.o.at(-1).gw === '光' && JSON.stringify([t.ink, t.players.map(p => p.ink)]) === ink && JSON.stringify(t.players.map(p => p.self)) === self);
  for (const i of [0, 1, 2]) { let u = each(t, { type: 'vote', i }); if (u.phase !== 'result') { ok('　選項有結果 ' + i, false); continue; } const o = u.node.x; u = each(u, { type: 'ready' }); ok(`　選第 ${i + 1} 項：接着是練習戰鬥，字已收回，沒有留下紀錄`, o.length > 20 && u.phase === 'combat' && !u.words.length && !u.edL && !u.edT && !(u.done || {})[PRACTICE_ID] && u.taught === 1); }
  const z = E.reduce(copy(E.upgrade ? E.upgrade(copy(s)) : s), { type: 'vote', id: 'p0', i: 0, now: 70 }); ok('　重新載入之後照常', !!z);
}
{ const s = start(1, 3, { tutorial: false }); ok('沒有選教學便沒有練習', s.layer === 1 || s.node.type !== 'prologue'); }
// 旁白開口
{ const groups = Object.entries(SL).filter(([, a]) => Array.isArray(a) && a !== SL.FALSE); ok('旁白的十五組各十句，沒有重複', groups.length === 15 && groups.every(([, a]) => a.length === 10 && new Set(a).size === 10)); ok('代入時原樣保留奇怪的符號', SL.fillSlip('{名字}和{事}', { 名字: '{事}$&', 事: '{名字}' }) === '{事}$&和{名字}' && SL.inSpeech('記得：貓。') === '記得，貓'); }
// 收起的常備行囊
{ const m = { runs: 9, edits: Object.fromEntries(Array.from({ length: 9 }, (_, i) => ['e' + i, {}])), books: {}, keeps: [], back: {} }; ok('餘墨和挑好的字已收起', !B.kitOk(m, { k: 'ink' }) && !B.kitOk(m, { k: 'word', v: '睡' }) && B.kitOk(m, { k: 'empty' })); const s = start(1, 5, { tutorial: false }, { kit: { k: 'ink' } }); ok('舊頁面仍帶着它進新房間，轉為不帶', s.players[0].kit.k === 'empty'); }
