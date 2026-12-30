// 碎片與跨頁：資料齊全（加新種類不用改程式）、過半數才跨頁、五稿不變、第五稿沒有碎片、跨層任務、舊存檔
import * as E from '../src/engine.js'; import * as H from '../src/shards.js'; import { STORIES, EVENTS } from '../src/content.js';
const ok = (n, x) => { console.log(x ? '✓' : '✗', n); if (!x) process.exitCode = 1; }, copy = x => JSON.parse(JSON.stringify(x));
let r = 11; const R = m => { r = (Math.imul(r, 1103515245) + 12345) & 0x7fffffff; return (r >> 8) % m; };
/* ---------- 資料 ---------- */
const K = Object.keys(STORIES), M = Object.keys(H.MOTIFS), uniq = a => new Set(a).size === a.length;
const same = (a, b) => a.slice().sort().join() === b.slice().sort().join();
ok('每個故事都有標籤、痕跡、帶着來處的做法，而且沒有多餘的', same(Object.keys(H.TAGS), K) && same(Object.keys(H.TRACE), K) && same(Object.keys(H.CARRY), K));
ok('標籤都是已登記的種類；每種最少兩個故事', K.every(k => H.TAGS[k].length && H.TAGS[k].every(H.isMotif)) && M.every(m => H.storiesOf(m).length >= 2));
ok('每種都有名稱、聲音、圖示、十句做法和十句跨過去', M.every(m => { const x = H.MOTIFS[m]; return x.n && x.hint && /^M[\d.\-MLHVZhvlz ,]+$/i.test(x.i) && H.BORROW[m].length >= 10 && H.PASS[m].length >= 10 && uniq(H.BORROW[m].map(a => a[0])) && uniq(H.PASS[m]); }));
ok('每個故事最少兩種帶着來處的做法、三種痕跡；通用句各十句', K.every(k => H.CARRY[k].length >= 2 && H.TRACE[k].length >= 3) && H.KNOWN.length >= 10 && H.CARRYING.length >= 10);
ok('託付：接的事件屬於該故事，去的地方不是自己，三個做法各有紀念品', Object.entries(H.ERRANDS).every(([k, e]) => STORIES[k] && EVENTS.some(v => v.id === e.from && v.s === k) && H.isMotif(e.to) && !H.TAGS[k].includes(e.to) && e.o.length === 3 && [...e.o, e.own].every(o => o.k && o.d) && e.end && e.it && H.ERRAND_WAY[H.errandId(k)].length >= 2) && same(Object.keys(H.ERRANDS), K));
/* ---------- 對局 ---------- */
const st = { str: 30, dex: 30, int: 30, wil: 30, cha: 30 }, T = ['watch', 'healer', 'gambler', 'noble'];
const start = (n, g, set) => { let s = E.newRoom({ code: n === 1 ? E.SOLO : 'ABCDE', seed: g * 977 + 5, host: 'p0', settings: { diff: 1, timer: 60, tutorial: false, intro: false, ...set } }); for (let i = 0; i < n; i++) s = E.reduce(s, { type: 'join', id: 'p' + i, now: 1, char: { name: 'P' + i, stats: st, trait: T[i], persona: 'hot', skill: 'heavy', tale: { y: 'stray' } } }); return E.reduce(s, { type: 'start', id: 'p0', now: 2 }); };
const heal = s => { for (const p of s.players) if (!p.down) { p.hp = Math.max(p.hp, 12); p.self = Math.max(p.self, 12); } };
const hum = s => s.players.filter(p => !p.ai && !p.away);
// want(s) 回傳投票的選項；全隊一致
const turn = (s, now, want) => { const pid = s.pid; for (const p of hum(s)) { if (s.pid !== pid) break; const nd = s.node; let a; if (s.phase === 'vote') { if (!E.voters(s).some(q => q.id === p.id)) continue; const w = want && want(s); a = { type: 'vote', i: w >= 0 ? w : nd.type === 'cross' ? 0 : R(nd.o.filter(o => !o.leap && !o.quit).length) }; } else if (s.phase === 'combat') { if (!E.awaited(s).some(q => q.id === p.id)) continue; a = { type: 'act', act: p.down ? 'whisper' : E.skillsOf(p).find(k => k !== 'ward' && (p.cd[k] || 0) <= nd.round) }; } else if (s.phase === 'pick') a = { type: 'pick', i: R(2), drop: (p.learn || [])[0] }; else a = { type: 'ready' }; s = E.reduce(s, { ...a, id: p.id, now }) || s; } return s; };
const greedy = s => { const o = s.node.o; let i = o.findIndex(x => x.fl === 'take'); if (i < 0) i = o.findIndex(x => x.fl === 'shard'); if (i < 0) i = o.findIndex(x => x.leap); return i; };
const lazy = s => s.node.o.findIndex(x => x.fl === 'take'); // 三分之一的局接了託付，但從不跨頁
const N = 600, c = { leap: 0, games: 0, offered: 0, ev: 0, first: 0, five: 0, over: 0, skip: 0, bad: 0, same: 0, wrongTo: 0, take: 0, done: 0, end: 0, carry: 0, back: 0, late: 0, vis: 0, seenB: 0, full: 0, stuck: 0 }, kinds = {}, landed = {};
for (let g = 0; g < N; g++) {
  let s = start(1 + g % 4, g), now = 3, n = 0, L = 0, last = -1, from = null, took = 0, met = 0, leaps = 0, evs = 0, errTo = null, after = false, ended = 0;
  while (s.phase !== 'end' && n++ < 2500) {
    heal(s); const nd = s.node;
    if (s.pid !== last) { last = s.pid; const text = JSON.stringify(nd); if (/undefined|NaN|\{(名字|痕跡|託付|聲音|特徵|隨身物)\}/.test(text)) { c.bad++; console.log(text.slice(0, 300)); }
      if (E.shardsOf(s).length > H.SHARD_MAX) c.over++;
      if (s.layer - L > 1) c.skip++; L = s.layer;
      if (nd.type === 'event' && s.phase === 'vote') { evs++; c.ev++; const f = nd.o.filter(o => o.fl); if (nd.o.length > 5) c.five++; if (f.length > 1 || (f.length && nd.o.some(o => o.mutx))) c.five++; const b = f.find(o => o.fl === 'shard'); if (b) { c.offered++; kinds[b.m] = (kinds[b.m] || 0) + 1; if (evs === 1) c.first++; if (s.layer % 5 === 0) c.late++; }
        if (after && !f.some(o => o.fl === 'carry')) c.back++; after = false; }
      if (nd.type === 'layer' && nd.pass) { c.leap++; leaps++; landed[s.story] = (landed[s.story] || 0) + 1; if (s.story === from) c.same++; if (errTo && !H.TAGS[s.story].includes(errTo)) c.wrongTo++; if (!nd.carry || E.shardsOf(s).length > (['candy', 'perseus'].includes(from) ? 1 : 0)) c.bad++; after = true; }
      if (nd.toting) c.carry++; if (nd.type === 'boss' && nd.end) { c.end++; ended++; }
      if (nd.type === 'errand') { met++; c.done++; if (!H.TAGS[s.story].includes(errTo)) c.wrongTo++; errTo = null; }
      if (nd.type === 'result' && nd.shard && E.shardsOf(s).length === 2) c.full++;
      if (s.errand) { took = 1; errTo = H.ERRANDS[s.errand].to; } }
    from = s.story; s = turn(s, ++now, g % 3 ? greedy : lazy);
  }
  if (s.phase !== 'end') c.stuck++; if (took) { c.take++; if (met + ended !== 1) c.bad++; } if (leaps) c.games++; if (s.node.win && s.layer !== 5) c.skip++;
}
console.log(JSON.stringify(c), kinds, landed);
ok(`想跨頁的隊伍，${(c.games / N * 150).toFixed(0)}% 的局跨得成，平均 ${(c.leap / N * 1.5).toFixed(2)} 次`, c.games / N * 1.5 > 0.75);
ok('全部走得完，仍是五稿，沒有跳過一稿', !c.stuck && !c.skip); ok('最多五個選項，流動位置只放一項；碎片不超過兩塊', !c.five && !c.over);
ok('第一個事件和第五稿沒有碎片', !c.first && !c.late); ok('不會跨到眼前的故事；帶着託付必定去到要去的地方', !c.same && !c.wrongTo);
ok('跨頁後第一個事件必定有帶着來處的做法', !c.back); ok('文字沒有漏填，每件託付必定有到達或收尾其中一個', !c.bad); ok(`每種碎片都會出現，每個故事都到得了；接到 ${c.take} 局，走到 ${c.done} 局，途中句子 ${c.carry} 次，收尾 ${c.end} 次`, M.every(m => kinds[m]) && K.every(k => landed[k]) && c.carry > 0 && c.end > 0);
/* ---------- 過半數 ---------- */
const atFork = (n, g) => { let s = start(n, g), now = 3; for (let i = 0; i < 900 && s.phase !== 'end'; i++) { heal(s); if (s.phase === 'vote' && s.node.type === 'path' && s.node.o.some(o => o.leap) && E.shardsOf(s).length === 2 && s.story !== 'candy') return s; s = turn(s, ++now, x => { const k = x.node.o.findIndex(o => o.fl === 'shard'); return k; }); } return null; };
const forkAny = g => { let s; while (!(s = atFork(1, g++))); return s; };
const vote = (s, id, i, now = 1e6) => E.reduce(s, { type: 'vote', id, i, now }); let v = { two: 0, tie3: 0, most: 0, time: 0, none: 0, minor: 0, gone: 0, n: 0, keep: 0, solo: 0, back: 0 };
for (let g = 0; g < 60; g++) {
  const s1 = atFork(1, g), s4 = atFork(4, g + 100), s3 = atFork(3, g + 200); if (!s1 || !s4 || !s3) continue; v.n++;
  const X = s => s.node.o.findIndex(o => o.leap), past = s => { for (let i = 0; i < 60 && (s.then || s.node.type === 'own' || (s.next && s.next.go === 'leap')); i++) { heal(s); s = turn(s, 1e6 + i, () => 0); } return s; }, jumped = s => { s = past(s); return s.node.type === 'layer' && !!s.node.pass; }, stay = s => !jumped(s) && E.shardsOf(s).length === 2;
  if (X(s1) === s1.node.o.length - 1 && jumped(vote(s1, 'p0', X(s1)))) v.solo++;
  let a = s4; for (const [id, i] of [['p0', X(s4)], ['p1', X(s4)], ['p2', 0], ['p3', X(s4) === 1 ? 0 : 1]]) a = vote(a, id, i); if (stay(a)) v.two++; // 四人之中兩人，得票最多但不過半
  a = s4; for (const [id, i] of [['p0', X(s4)], ['p1', X(s4)], ['p2', 0], ['p3', X(s4)]]) a = vote(a, id, i); if (jumped(a)) v.most++;
  a = vote(vote(s4, 'p0', X(s4)), 'p1', X(s4)); a = E.reduce(a, { type: 'timeout', now: 9e9 }); if (a && stay(a)) v.time++;
  a = E.reduce({ ...s4, deadline: 5 }, { type: 'timeout', now: 9e9 }); if (stay(a)) v.none++;
  const m = copy(s3); m.cors = ['minority']; a = vote(vote(vote(m, 'p0', X(m)), 'p1', 0), 'p2', 0); if (stay(a)) v.minor++;
  // 斷線：在線人數變少，過半數的門檻跟着變；離線的人回來後狀態一致
  a = vote(vote(s3, 'p0', X(s3)), 'p1', X(s3)); a = E.reduce(a, { type: 'away', id: 'p0', who: 'p2', val: true, now: 1e6 }); if (jumped(a)) v.gone++; const b = E.reduce(a, { type: 'join', id: 'p2', char: { name: 'P2', stats: st }, now: 1e6 }); if (b && jumped(b) && past(b).layer === past(a).layer && !b.players.find(p => p.id === 'p2').away) v.back++;
}
ok(`單人一按即跨；四人之中兩人、逾時、沒有人投票、「少數服從」都不會跨（${v.n} 次）`, v.n > 30 && [v.solo, v.two, v.time, v.none, v.minor].every(x => x === v.n)); ok('四人之中三人同意便跨；有人斷線時按在線人數計，重連後一致', [v.most, v.gone, v.back].every(x => x === v.n)); if (process.exitCode) console.log(v);
/* ---------- 壞資料與舊存檔 ---------- */
{ const s = copy(forkAny(3)); s.shards = ['moon', 'constructor', 'sea']; ok('不認識的種類當作沒有，不會出錯', E.shardsOf(s).join() === 'sea' && !!vote(s, 'p0', 0)); s.shards = undefined; s.errand = 'zzz'; let z = s, now = 9, n = 0; while (z.phase !== 'end' && n++ < 900) { heal(z); z = turn(z, ++now); } ok('不認識的託付也走得完', z.phase === 'end'); }
{ const s = copy(forkAny(5)); s.ver = 9; delete s.shards; s.node = { type: 'door', n: '翻頁之處', x: '', o: [{ t: '甲', story: 'hood', mut: Object.keys((await import('../src/content.js')).MUTS)[0] }, { t: '一道裂縫', d: '', story: 'snow', mut: Object.keys((await import('../src/content.js')).MUTS)[1], rift: true }] }; const L = s.layer, u = E.upgrade(s, 5), a = (x => { while (x.node.type === 'own') x = E.reduce(x, x.phase === 'vote' ? { type: 'vote', id: 'p0', i: 0, now: 6 } : { type: 'ready', id: 'p0', now: 6 }) || x; return x; })(vote(u, 'p0', 1)); ok('舊存檔停在裂縫前，仍可走進去', u.ver === E.VER && u.shards.length === 0 && a.layer === L + 2 && a.relics.length === u.relics.length + 1); }
{ let s, now = 3, hit = 0, bad = 0; for (const sd of [7, 8, 9]) { s = start(1, sd, { }); let n = 0; while (n++ < 6000 && s.layer < 16 && s.phase !== 'end') { heal(s); for (const p of s.players) { p.hp = p.self = 30; } const lp = s.node.o && s.node.o.some(o => o.leap); if (lp) hit++; if (lp && s.layer % 5 === 0) bad++; s = turn(s, ++now, x => x.node.type === 'cross' ? 1 : greedy(x)); } } ok(`無限冒險照樣可以跨頁（到${E.draftName(s.layer)}，${hit} 次），五的倍數不能`, s.layer >= 16 && hit > 1 && !bad); }
