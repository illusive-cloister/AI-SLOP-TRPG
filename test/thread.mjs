// 多人房才有的內容：只檢查次序、進度和文字格式，不寫出內容。用法：node test/thread.mjs [幾組人]
import { readFileSync } from 'node:fs'; import * as E from '../src/engine.js'; import { M, MT_EVENTS, REPAIR, ROOM, DESK, fitMt, joinMt, count, sheetText } from '../src/multi.js'; import { P } from '../src/plot.js'; import { EDITS, WORDS, version } from '../src/words.js'; import * as L from '../src/looks.js'; import { PLAYABLE, TRAITS, SKILLS } from '../src/content.js'; import * as Q from '../src/tales.js';
import { T as TN, torn } from './torn.mjs';
const ok = (n, x, more) => { console.log(x ? '✓' : '✗', n); if (!x) { process.exitCode = 1; if (more) console.log(more); } }, BAD = /undefined|[{}]|。。|「」/, N = +process.argv[2] || 24;
const all = JSON.stringify(M), texts = [...M.SHEETS, ...M.AFTER, ...M.BROKEN, ...Object.values(MT_EVENTS).flatMap(e => [e.x, e.end])];
for (const f of ['src/multi-data.js', 'src/multi.js', 'src/engine.js', 'src/main.js', 'src/changes.js']) { const t = readFileSync(f, 'utf8'); ok(`${f} 沒有正文`, !texts.some(x => t.includes(x.slice(0, 9)))); }
ok('每組最少十句，沒有重複', [M.SHEETS, M.AFTER, M.BROKEN, M.BENT.any, M.BENT.word, M.MEND.any, M.MEND.word].every(a => a.length >= 10 && new Set(a).size === a.length));
ok('沒有提到單人故事的人和名字', ![P.ZT.n, '從前', 'slop', '來處'].some(x => all.includes(x)));
ok('可改的詞只出現一次，字囊有這些字，改後通順', Object.entries(MT_EVENTS).every(([id, e]) => e.x.split(e.edit.at).length === 2 && Object.entries(EDITS[id].to).every(([w, x]) => WORDS.includes(w) && !BAD.test(version(e.x, e.edit.at, x.a))))); ok('不算進事件總數', !Object.keys(EDITS).some(k => k.startsWith('mt:')));
ok('壞資料不會出錯，進度只會變大', fitMt({ s: -4, a: 'x', r: 9 }).s === 0 && fitMt({ s: 2 ** 31 }).s === 0 && joinMt({ s: 5 }, { s: 2, r: 1 }).s === 7 && count(7) === 3 && sheetText(['s', 99]) === '' && sheetText('x') === '');
let r = 5; const R = m => { r = (Math.imul(r, 1103515245) + 12345) & 0x7fffffff; return (r >> 8) % m; }, any = a => a[R(a.length)], st = { str: 30, dex: 30, int: 30, wil: 30, cha: 30 };
const char = (j, m) => { const look = {}; for (const k of L.LOOK_KEYS) if (R(3)) { const o = any(L.LOOKS[k].o); look[k] = L.LOOKS[k].many ? [o] : o; } return { name: '名' + j, stats: st, trait: any(PLAYABLE), persona: 'calm', skill: 'heavy', look, known: m.known, mt: m.mt, tale: { ...Q.fitTale(), w: any(Object.keys(Q.WORLDS)), y: any(Object.keys(Q.REASONS)) } }; };
const start = (code, seed, ms, guide = true) => { let s = E.newRoom({ code, seed, host: 'p0', settings: { diff: 1, tutorial: false, intro: false, timer: 0, guide } }); ms.forEach((m, j) => { s = E.reduce(s, { type: 'join', id: 'p' + j, char: char(j, m), now: 1 }); }); return E.reduce(s, { type: 'start', id: 'p0', now: 1 }); };
// 走一局。each 可以在每一幕插入斷線或重連
function run(s, o = {}) {
  let last = -1, c = 0; const g = { slop: [], ph: [], pre: 0, bad: [], ev: [], ways: 0, words: 0, L: {} };
  while (s.phase !== 'end' && c++ < 6000) {
    const nd = s.node; if (s.pid !== last) { last = s.pid; if (nd.slop) { g.slop.push(nd.slop); } if (nd.type === 'layer') g.ph.push(s.mt && s.mt.ph); if (nd.type === 'event' && (P.SLOP.includes(nd.pre) || /^(broken|bent|mend)/.test(nd.slop || ''))) g.pre++;
      if (nd.mt) { g.ev.push(nd.id); g.L[nd.id] = s.layer; if (nd.o.some(x => x.who)) g.ways++; } if (nd.sheet && (nd.note != null || !sheetText(nd.sheet))) g.bad.push('單據和頁邊註重疊'); for (const x of [nd.pre, nd.mt && nd.x, ...(nd.bits || []).map(b => b.x)]) if (x && BAD.test(x)) g.bad.push(x); if (o.each) { const t = o.each(s, g); if (t) { s = t; continue; } } }
    for (const p of s.players) { if (s.phase !== 'combat') p.down = false; if (p.down) continue; p.hp = Math.max(p.hp, 9); p.self = Math.max(p.self, 9); }
    if (s.phase === 'combat' && nd.round > 8) nd.hp = 1; // 這裡的人只會用「攻擊」，太長的一場直接了結
    const p = s.phase === 'combat' ? E.awaited(s).find(p => !s.acts[p.id]) : E.humans(s).find(p => (s.phase === 'vote' ? s.votes[p.id] === undefined && !(nd.type === 'slip' && !E.voters(s).includes(p)) : s.ready[p.id] === undefined)) || (nd.ask && E.voters(s).find(p => !nd.ask.yes[p.id])); let a;
    const w = nd.edit && !E.shut(nd) && WORDS.find(w => E.canWord(s, nd.id, w) && !E.tried(nd, w) && E.canEdit(s, w, p));
    if (s.phase === 'vote' && w && !nd.ask && R(2)) a = { type: 'word', w };
    else if (s.phase === 'vote' && nd.ask && p && !nd.ask.yes[p.id]) a = { type: 'ask', yes: true, n: nd.ask.n };
    else if (s.phase === 'vote') { const e = nd.o.findIndex(x => x.gw), can = nd.o.map((_, i) => i).filter(i => !nd.o[i].quit && !nd.o[i].leap && !torn(nd, i)); a = { type: 'vote', i: e >= 0 ? e : Object.values(s.votes)[0] ?? any(can) }; }
    else a = s.phase === 'combat' ? { type: 'act', act: p.down ? 'whisper' : 'hit' } : s.phase === 'pick' ? { type: 'pick', i: 0, drop: (p.learn || [])[0] } : { type: 'ready' };
    const t = E.reduce(s, { ...a, id: p.id, now: 2 }); if (!t) throw Error(`${s.phase} ${nd.type} ${JSON.stringify(a)}`); if (nd.mt && a.type === 'word') g.words++; s = t;
  }
  g.s = s; g.done = s.phase === 'end'; if (new Set(g.slop).size !== g.slop.length) g.bad.push('同一局重複 ' + g.slop); return g;
}
const fresh = () => ({ known: [], mt: {} }), after = (ms, g) => ms.map((m, j) => { const p = g.s.players.find(p => p.id === 'p' + j); return { known: [...new Set([...m.known, ...g.s.notes])], mt: joinMt(m.mt, p.mt) }; });
{ const at = [], bad = [], T = { games: 0, slop: 0, pre: 0, rep: 0, desk: 0, ways: 0, words: 0, again: 0 }; let phase = true, room3 = true;
  for (let k = 0; k < N; k++) { let ms = Array.from({ length: 1 + (k % 4) }, fresh), seen = 0; for (let g = 1; g <= 7; g++) { const x = run(start('T' + k, k * 97 + g * 13, ms, k % 3 > 0)); T.games++; T.slop += x.slop.length; T.pre += x.pre; T.ways += x.ways; T.words += x.words; bad.push(...x.bad); if (!x.done) bad.push('未走完'); if (x.pre > 3) bad.push('開頭多過三次');
    if (x.ev.includes(REPAIR)) { T.rep++; if (seen) phase = false; } if (x.ev.includes(DESK)) { T.desk++; if (!seen && !x.ev.includes(ROOM)) phase = false; } if (x.ev.filter(e => e !== ROOM).length > 1) bad.push('一局兩件');
    if (x.ev.includes(ROOM)) { if (seen) T.again++; else at.push(g); seen = g; if (![2, 3].includes(x.L[ROOM])) room3 = false; if (!x.s.keeps.includes(ROOM)) bad.push('沒有紀念品'); } if (x.slop.some(i => /^a|^mend/.test(i)) && !seen) phase = false; ms = after(ms, x); } }
  at.sort((a, b) => a - b); ok('句子齊全，同一局不重複，開頭最多三次，另外兩件每局最多一件', !bad.length, [...new Set(bad)].slice(0, 6)); ok('兩個階段的內容沒有混在一起', phase);
  ok(`中間的一幕：最快第 ${at[0]} 局，中位第 ${at[at.length >> 1]} 局，最慢第 ${at[at.length - 1]} 局，${at.length}/${N} 組遇到，都在走進第三或第四稿之前`, at.length === N && room3 && at[0] >= 2 && at[at.length - 1] <= 5 && !T.again);
  console.log(`  每局平均：有內容的場面 ${(T.slop / T.games).toFixed(1)}，事件開頭 ${(T.pre / T.games).toFixed(1)}，階段一的事 ${T.rep} 次、階段二的事 ${T.desk} 次（共 ${T.games} 局），專屬做法 ${T.ways}，改字 ${T.words}`); ok('兩件事都會遇到', T.rep && T.desk && T.ways && T.words); }
const S8 = { s: 255 }, seenAll = { s: 255, r: 1 }, K = E.fitNotes([0, 1, 2, 10]);
// 一人未看過、一人看過：回到階段一；看過的人再看一次；中途斷線的人不算看過，重連後保留原有進度
{ let good = 0, off = 0, back = 0; for (let k = 0; k < N; k++) { let cut = 0; const g = run(start('X', k * 31 + 7, [{ known: K, mt: seenAll }, { known: K, mt: S8 }, { known: K, mt: S8 }]), { each: (s, g) => { if (s.node.id === ROOM && !cut) { cut = 1; return E.reduce(s, { type: 'away', id: 'p0', who: 'p2', val: true, now: 3 }); } if (cut === 1 && s.node.type === 'layer') { cut = 2; g.kept = s.mt.ph; return E.reduce(s, { type: 'join', id: 'p2', now: 3 }); } } });
  if (g.ph[0] === 1 && g.ev.includes(ROOM) && g.done) good++; const p = id => g.s.players.find(p => p.id === id).mt; if (p('p1').r === 1 && p('p0').r === 1 && p('p2').r === 0 && p('p2').s >= 255) off++; if (cut === 2 && g.kept === 2 && (g.L[ROOM] === 4 || g.ph[4] === 1)) back++; }
  ok(`有人未看過便是階段一，讀夠便遇到（${good}/${N}）`, good === N); ok(`斷線的人不算看過，進度沒有失去（${off}/${N}）`, off === N); ok(`只剩看過的人時轉到階段二，未看過的人回來後下一稿轉回（${back}/${N}）`, back === N); }
{ const a = run(start('Y', 5, [{ known: K, mt: { s: 7 } }, { known: K, mt: S8 }])); ok('有人未讀夠八張時，會先給未讀過的', a.slop.filter(x => /^s\d/.test(x)).length >= 4 && count(a.s.players[0].mt.s) >= 7 && a.ph.every(p => p === 1)); }
{ const g = run(start('Z', 9, [{ known: K, mt: { s: 2 ** M.SHEETS.length - 1, a: 2 ** M.AFTER.length - 1, r: 1, c: 1 } }])); ok('全部讀過之後仍然走得完，也有單據', g.done && g.slop.some(x => /^a\d/.test(x)) && !g.bad.length); const n = E.reduce(g.s, { type: 'again', id: 'p0', now: 5 }); ok('再來一局保留進度', n.players[0].mt.r === 1); }
{ const g = run(start(E.SOLO, 3, [{ known: K, mt: S8 }])); ok('單人冒險完全不會遇到', g.done && !g.slop.length && !g.ev.length && !g.s.mt); }
