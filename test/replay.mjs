// 重看單人故事：進度分開、不會失去原有進度、那張紙用了才消失、合併不會多出一張。只檢查規則，不寫出內容。用法：node test/replay.mjs [幾位玩家]
import { readFileSync } from 'node:fs'; import * as E from '../src/engine.js'; import { P, CH, fitPlot, maxPlot } from '../src/plot.js'; import { T as RT, fitRe, joinRe, activeRe, copyOf } from '../src/replay.js'; import * as Q from '../src/tales.js';
import { T as TN, torn } from './torn.mjs';
const ok = (n, x, more) => { console.log(x ? '✓' : '✗', n); if (!x) { process.exitCode = 1; if (more !== undefined) console.log(more); } }, J = JSON.stringify, BAD = /undefined|[{}]|。。|「」/;
const mem = {}; globalThis.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } }; let sn = 0;
const tidy = async v => { delete mem['slop.meta.bak']; mem['slop.meta'] = J(v); return (await import('../src/store.js?' + sn++)).meta; }, { join } = await import('../src/store.js');
const src = f => readFileSync(f, 'utf8'), all = [...RT.REPLAY.road, ...Object.values(RT.REPLAY.at), RT.REPLAY.back, ...RT.AGAIN, ...Object.values(RT.UI).flat()].filter(x => x.length > 8 && x !== RT.UI.lose[0]); // 約好的事在公開的更新紀錄已經提過
for (const f of ['src/replay.js', 'src/replay-data.js', 'src/engine.js', 'src/main.js', 'src/changes.js']) ok(`${f} 沒有正文`, !all.some(x => src(f).includes(x.slice(0, 9))) && ![RT.UI.n, RT.UI.on, RT.UI.tag].some(x => src(f).includes(x)));
ok('同行的話至少十句，收到下一張的話至少十句', RT.REPLAY.road.length >= 10 && RT.AGAIN.length >= 10);
const FULL = { ...Object.fromEntries(Object.keys(fitPlot({})).map(k => [k, 99])), g: 40 }, NOTES = Array.from({ length: 40 }, (_, i) => i), st = { str: 30, dex: 30, int: 30, wil: 30, cha: 30 };
let r = 7; const R = m => { r = (Math.imul(r, 1103515245) + 12345) & 0x7fffffff; return (r >> 8) % m; };
const room = (seed, meta, set = {}, code = E.SOLO) => { let s = E.newRoom({ code, seed, host: 'me', settings: { diff: 1, tutorial: false, intro: false, timer: 0 } }); s = E.reduce(s, { type: 'join', id: 'me', char: { name: '阿墨', stats: st, trait: 'cook', skill: 'heavy', tale: Q.fitTale({}), known: E.fitNotes(meta.notes), pl: meta.plot } }); return Object.keys(set).length ? E.reduce(s, { type: 'settings', id: 'me', set }) || s : s; };
const begin = s => E.reduce(s, { type: 'start', id: 'me', now: 1 });
// 和 main.js 收到新狀態時的做法一樣
const save = (meta, s) => { const q = E.mainPlot(s), re = E.reOf(s); if (q) meta.plot = { ...maxPlot(meta.plot, q), ...(meta.plot.re || re ? { re: joinRe(meta.plot.re, re) } : {}) }; meta.notes = [...new Set([...meta.notes, ...s.notes])]; };
function run(s, meta, o = {}) { let c = 0, last = -1; const seen = { x: [], proj: [], duel: 0, ch: 0, pre: [], max: 0 };
  while (s.phase !== 'end' && c++ < 2500) {
    if (s.pid !== last) { last = s.pid; const nd = s.node; if (nd.type === 'duel') seen.duel++; if (nd.ch !== undefined && s.phase === 'vote') seen.ch++; seen.x.push(nd.x || ''); if (nd.pre) seen.pre.push(nd.pre); for (const b of nd.bits || []) if (b.k === 'proj') seen.proj.push(b.x); }
    if (o.stop && o.stop(s)) break;
    for (const p of s.players) { p.down = false; p.hp = 9999; p.self = 9999; } if (s.phase === 'combat' && s.node.atk) s.node.atk.d = 1; if (s.phase === 'combat' && !E.awaited(s).length) s.node.turn = E.isFast(s, s.players.find(p => p.id === 'me')) ? 'fast' : 'slow'; // 只看劇情，不讓人倒下
    if (E.canTell(s)) s = E.reduce(s, { type: 'tell', id: 'me', pid: s.pid }) || s; const nd = s.node; let a;
    if (E.doing(s) === 1 && nd.edit && nd.o && !nd.o.some(x => x.word) && s.ink >= 3) for (const w of s.words) { const t = E.reduce(s, { type: 'word', w, id: 'me', now: 2 }); if (t) { s = t; break; } }
    if (s.phase === 'vote') { const n = s.node.o, w = n.findIndex(x => x.word); let can = n.map((_, i) => i).filter(i => !n[i].quit && !torn(s.node, i)); a = { type: 'vote', i: w >= 0 && E.doing(s) === 1 ? w : can[R(can.length)] }; }
    else a = s.phase === 'combat' ? { type: 'act', act: 'hit' } : s.phase === 'pick' ? { type: 'pick', i: 0, drop: s.players.find(p => !p.ai)?.learn?.[0] } : { type: 'ready' };
    const t = E.reduce(s, { ...a, id: 'me', now: 2 }); if (!t) throw new Error(`${s.phase} ${s.node.type} ${J([s.acts, s.plot, s.settings, s.duel, s.players.map(p => [p.id, p.hp, p.self, p.out, p.down, p.hand, p.away])])} ${E.version}`); s = t; if (meta) save(meta, s);
  }
  seen.s = s; return seen; }
// 甚麼時候有那張紙
ok('未看完便沒有，看完便有', !copyOf({ ...FULL, rp: 0 }, {}) && copyOf(FULL, undefined)); ok('壞資料不會出錯', J(fitRe('x')) === J({ n: 0, b: 0, k: 0 }) && J(fitRe({ n: 2, b: 9, k: 9 })) === J({ n: 2, b: 2, k: 2 }) && fitRe({ n: 1, p: 'x' }).p.g === 0);
{ const m = { plot: { ...FULL }, notes: NOTES }, a = begin(room(3, m)); ok('沒有拿出來便照常出發', !E.replaying(a) && a.plot.d === 1 && !E.reOf(a)); const e = begin(room(3, { plot: { g: 3 }, notes: [] }, { re: true })); ok('未看完的人不能重看', !E.replaying(e));
  const l = room(3, m, { re: true }), off = E.reduce(l, { type: 'settings', id: 'me', set: { re: false } }); ok('出發前可以反悔，教學會跟着開關', E.replaying(l) && l.settings.tutorial && !E.replaying(off) && !off.settings.tutorial && E.guideOn(l) && !E.mateOn(l) && !E.canPick(l));
  const h = begin(room(3, m, { hg: false, mate: false })), h2 = E.reduce(room(3, m, { hg: false, mate: false }), { type: 'settings', id: 'me', set: { re: true } }); ok('平時選了自己一人，重看時仍然有迴觀，沒有第二位', h.players.length === 1 && begin(h2).players.length === 2 && begin(h2).players[1].id === 'huiguan');
  const b = begin(l); save(m, b); ok('用了但第一件事未出現：紙還在', copyOf(m.plot, m.plot.re) && b.plot.g === 1 && b.plot.d === 0 && b.node.pre); ok('原有進度不變', J(fitPlot(m.plot)) === J(fitPlot(FULL))); }
// 多人房：不可以用，狀態裡也沒有
{ let s = room(4, { plot: { ...FULL, re: { n: 1, b: 0, k: 0 } }, notes: NOTES }, { re: true }, 'ABCDE'); s = E.reduce(s, { type: 'join', id: 'b', char: { name: '乙', stats: st, trait: 'cook', skill: 'heavy', tale: Q.fitTale({}) } }); s = E.reduce(s, { type: 'settings', id: 'me', set: { re: true } }) || s; s = begin(s); ok('多人房不能重看，狀態裡沒有任何記號', !E.replaying(s) && !s.re && !s.settings.re && !s.players.some(p => p.re || p.pl)); }
// 合併
{ const p = x => ({ g: x, o: x, c: x }), a = { n: 2, b: 1, k: 1, p: p(3) }, b = { n: 1, b: 1, k: 1 }, c = { n: 2, b: 2, k: 1 }; const same = (x, y) => J(joinRe(x, y)) === J(joinRe(y, x));
  ok('合併：次數較多的為準，次序不影響結果', same(a, b) && same(a, c) && joinRe(a, b).p.o === 3 && !activeRe(joinRe(a, c)) && joinRe({ n: 2, b: 1, p: p(1) }, { n: 1, b: 0, p: p(4) }).p.o === 1);
  const m = await tidy({ plot: { ...FULL, re: a } }), n = await tidy({ plot: { ...FULL } }); ok('存檔整理和兩部裝置合併都保留重看的進度，不會多出一張', m.plot.re.p.o === 3 && join(m, n).plot.re.n === 2 && join(n, m).plot.re.n === 2 && !copyOf(join(n, m).plot, join(n, m).plot.re)); const o = await tidy({ plot: { g: 3 } }); ok('舊存檔不會多出欄位', !('re' in o.plot) && !('re' in join(o, await tidy({})).plot)); }
// 由第一日看到最後，再回到外面
const N = +process.argv[2] || 12, at = [], bad = [], lines = new Set(); let done = 0, back = 0, twice = 0, now = 0, off = 0, keep = 0, refund = 0;
for (let k = 0; k < N; k++) { const m = { plot: { ...FULL }, notes: NOTES }; let g = 0, x;
  do { g++; const l = room(k * 311 + g * 7 + 1, m, g === 1 ? { re: true } : {}); if (!E.replaying(l)) { bad.push('沒有預設接着看'); break; } x = run(begin(l), m); if (J({ ...fitPlot(m.plot), g: 0 }) !== J({ ...fitPlot(FULL), g: 0 })) bad.push('原有進度變了'); /* g 是局數，中間照常玩過一局便會加一 */ for (const t of x.proj) { lines.add(t); if (BAD.test(t)) bad.push(t); } if (x.ch && !activeRe(m.plot.re) && !m.plot.re.b) bad.push('開始了卻沒有記下');
    if (g === 2) { const v = begin(room(k + 9, m, { re: false })), was = J(m.plot.re); const y = run(v, m); if (y.s.plot.d === 1 && !y.proj.length && J(m.plot.re) === was) now++; }
    if (g === 3) { const w = run(begin(room(k + 19, m, { pj: false })), null, {}); if (!w.proj.length && w.ch <= 1) off++; }
  } while (activeRe(m.plot.re) && g < 30);
  at.push(g); if (x.duel && m.plot.re.b === 1 && !copyOf(m.plot, m.plot.re) && x.x.some(t => t.includes(RT.REPLAY.at.done.slice(0, 9))) && x.x.some(t => t.includes(RT.REPLAY.at.before.slice(0, 9))) && x.x.some(t => t.includes(RT.REPLAY.at.pity.slice(0, 9))) && x.x.some(t => t.includes(RT.REPLAY.at.enter.slice(0, 9)))) done++;
  // 同一個房間直接再來一局，也要回到外面
  let s = E.reduce(x.s, { type: 'again', id: 'me', now: 3 }); if (s && s.phase === 'lobby' && !E.replaying(s)) { s = begin(s); save(m, s); if (s.node.pre && s.node.pre.includes(RT.REPLAY.back.slice(0, 6)) && copyOf(m.plot, m.plot.re)) back++; }
  const z = begin(room(k, m)); if (!(z.node.pre || '').includes(RT.REPLAY.back.slice(0, 6))) keep++; const y = run(begin(room(k + 5, m, { re: true })), m, { stop: s => s.plot.o > 0 }); if (m.plot.re.n === 2 && m.plot.re.b === 1 && m.plot.re.p.o === 1) twice++; }
at.sort((a, b) => a - b); ok('原有進度由始至終不變，沒有未代入的字', !bad.length, [...new Set(bad)].slice(0, 5)); ok(`看到最後，最後一幕的話都齊（${done}/${N}），局數 ${at}`, done === N && at[0] >= 5); ok(`看完後第一次回到外面會交代，並收到下一張（${back}/${N}），只交代一次（${keep}/${N}）`, back === N && keep === N); ok(`第二張一樣可以用（${twice}/${N}）`, twice === N);
ok(`看到一半選擇回到現在，那一局照常，進度留着（${now}/${N}）`, now === N); ok(`不要投影同行，便一句也沒有（${off}/${N}）`, off === N); ok(`路上的話出現過 ${lines.size} 種`, lines.size >= 10);
// 換裝置接着玩：進行中的一局不會把兩邊的進度混在一起
{ const m = { plot: { ...FULL }, notes: NOTES }, x = run(begin(room(77, m, { re: true })), m, { stop: s => s.plot.o > 0 }), w = E.withPlot(x.s, { ...FULL, g: 41, re: { n: 1, b: 0, k: 0, p: { g: 2, o: 2, c: 2, e: 1 } } }); ok('換裝置接着玩：兩邊各自補上', w.plot.d === 0 && w.plot.o === 2 && E.mainPlot(w).g === 41 && E.mainPlot(w).d === 1); const old = E.withPlot(x.s, {}); ok('另一邊沒有資料也照常', old.plot.o === x.s.plot.o); }
