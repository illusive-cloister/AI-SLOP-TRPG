// 單人劇情：只檢查次序、進度和文字格式，不寫出內容。用法：node test/plot.mjs [幾位玩家]
import { readFileSync } from 'node:fs'; import * as E from '../src/engine.js'; import { P, CH, MATE, chId, fitPlot, maxPlot } from '../src/plot.js'; import { EDITS, WORDS, version } from '../src/words.js'; import * as Q from '../src/tales.js'; import { TRAITS, PLAYABLE } from '../src/content.js';
const ok = (n, x, more) => { console.log(x ? '✓' : '✗', n); if (!x) { process.exitCode = 1; if (more) console.log(more); } }, BAD = /undefined|[{}]|。。|「」/;
const raw = readFileSync('src/plot-data.js', 'utf8'); ok('正文已打亂，看不到原文', !raw.includes('「我') && ![...CH.map(c => c.x), P.FULL.x].some(x => raw.includes(x.slice(0, 6))));
for (const f of ['src/plot.js', 'src/engine.js', 'src/main.js', 'src/changes.js']) { const t = readFileSync(f, 'utf8'); ok(`${f} 沒有正文`, ![...CH.flatMap(c => [c.x, c.end, c.note]), ...P.PAGES.map(p => p.t), ...P.CLEAN_NEXT].some(x => t.includes(x.slice(0, 12)))); }
ok('每件事的改字詞只出現一次，字囊有這些字', CH.every((c, i) => c.x.split(c.edit.at).length === 2 && Object.entries(EDITS[chId(i)].to).every(([w, e]) => WORDS.includes(w) && !BAD.test(version(c.x, c.edit.at, e.a))))); ok('不算進事件總數', !Object.keys(EDITS).some(k => k.startsWith('p:')));
ok('進度只會變大，壞資料不會出錯', JSON.stringify(maxPlot({ c: 2, o: 3 }, { c: 3, pg: 'x' })) === JSON.stringify(fitPlot({ c: 3, o: 3 })) && fitPlot(null).g === 0 && fitPlot({ c: 99, o: -4 }).c === CH.length);
let r = 7; const R = m => { r = (Math.imul(r, 1103515245) + 12345) & 0x7fffffff; return (r >> 8) % m; };
const st = { str: 40, dex: 40, int: 40, wil: 40, cha: 40 };
const start = (seed, meta, o = {}) => { let s = E.newRoom({ code: o.code || E.SOLO, seed, host: 'me', settings: { diff: 1, ...(o.mate === undefined ? {} : { mate: o.mate }), tutorial: !!o.tut, intro: !!o.intro } }); s = E.reduce(s, { type: 'join', id: 'me', char: { name: '小明', stats: st, trait: o.trait || 'cook', skill: 'heavy', known: meta.notes, tale: Q.fitTale(o.tale || { w: 'city' }), look: o.look, pl: meta.plot, nx: meta.nx }, now: 1 }); return E.reduce(s, { type: 'start', id: 'me', now: 1 }); };
// 走一局。norest：從不走進營火和攤檔
function run(s, o = {}) {
  let last = -1, c = 0; const seen = { ch: [], end: [], page: [], pages: 0, slop: 0, step: 0, bad: [], rest: 0, clean: 0, pre: [], L: {} };
  while (s.phase !== 'end' && c++ < 2500) {
    if (s.pid !== last) { last = s.pid; const nd = s.node; if (nd.type === 'rest') seen.rest++; if (nd.ch !== undefined) { seen.ch.push(nd.ch); seen.L['ch'] = s.layer; } if (nd.type === 'duel') { (seen.duel = seen.duel || []).push([nd.her, nd.me, !!nd.o]); for (const x of [nd.x, ...(nd.o || []).map(o => o.t)]) if (BAD.test(x)) seen.bad.push(x); if (nd.keep) seen.keep = nd.keep.n; } if (nd.type === 'first') seen.first = 1; if (nd.see2) seen.see = s.layer; if (nd.type === 'boss') seen.boss = 1; if (s.players.some(p => p.id === MATE.id)) seen.mate = 1; if (nd.pre) { seen.pre.push(nd.pre); if (P.SLOP.includes(nd.pre)) seen.slop++; }
      for (const b of nd.bits || []) { if (b.k === 'end') { seen.end.push(s.plot.e - 1); if (nd.type !== 'rest') seen.endOut = true; } if (b.k === 'page') { seen.page.push(b.i); seen.L.page = s.layer; } if (b.k === 'step') seen.step++; if (b.x !== undefined && BAD.test(b.x)) seen.bad.push(b.x); }
      if ((nd.bits || []).filter(b => ['end', 'page', 'admin', 'road'].includes(b.k)).length > 1) seen.bad.push('同一畫面兩段'); for (const x of [nd.x, ...(nd.o || []).flatMap(o => [o.t, o.ok, o.no])]) if (nd.ch !== undefined && x && BAD.test(x)) seen.bad.push(x); }
    for (const p of s.players) { p.down = false; p.hp = Math.max(p.hp, 9); p.self = Math.max(p.self, 9); }
    if (o.tell !== false && E.canTell(s)) { const t = E.reduce(s, { type: 'tell', id: 'me', pid: s.pid }); if (t) { seen.told = s.node.type; s = t; seen.end.push(CH.length - 1); if (t.node.bits.some(b => b.k === 'end' && BAD.test(b.x))) seen.bad.push('tell'); if (E.canTell(t)) seen.bad.push('仍可再說'); } }
    const nd = s.node; let a;
    if ((o.edit || (o.goal && E.doing(s) === 1)) && nd.edit && s.words.some(w => EDITS[nd.id].to[w]) && s.ink >= 3 && !nd.o.some(x => x.word)) { const w = s.words.find(w => EDITS[nd.id].to[w]), t = E.reduce(s, { type: 'word', w, id: 'me', now: 2 }); if (t) { s = t; continue; } }
    if (s.phase === 'vote') { let can = nd.o.map((_, i) => i).filter(i => !nd.o[i].quit && !nd.o[i].word); if (nd.type === 'path' && o.norest) { const k = can.filter(i => !['rest', 'shop'].includes(nd.o[i].to)); if (k.length) can = k; } if (o.goal && E.doing(s) === 2) { const k = can.filter(i => nd.o[i].st); if (k.length) can = k; } if (o.goal && nd.type === 'path' && !nd.o.some(x => x.leap && 0)) { const w = E.doing(s) === 0 ? 'fight' : 'event', k = can.filter(i => nd.o[i].to === w); if (k.length) can = k; } a = { type: 'vote', i: nd.type === 'cross' ? 0 : can[R(can.length)] }; }
    else a = s.phase === 'combat' ? { type: 'act', act: 'hit' } : s.phase === 'pick' ? { type: 'pick', i: 0 } : { type: 'ready' };
    const t = E.reduce(s, { ...a, id: 'me', now: 2 }); if (!t) throw new Error(`${s.phase} ${nd.type}`); s = t; o.each && (s = o.each(s) || s);
  }
  seen.s = s; seen.done = s.phase === 'end'; if (s.node.clean) { seen.clean++; if (BAD.test(s.node.clean)) seen.bad.push(s.node.clean); } return seen;
}
const N = +process.argv[2] || 40, need = [], bad = []; let order = true, one = true, first = 0, noPage = 0, games = 0, slops = 0, outside = 0, ends = 0, cleans = 0, nexts = 0, wantNext = 0;
for (let k = 0; k < N; k++) {
  const meta = { plot: {}, notes: [], nx: 0 }; let g = 0; const ch = [], pages = [], end = [];
  while (g < 30 && (meta.plot.e || 0) < CH.length) {
    g++; games++; const was = meta.nx, x = run(start(k * 131 + g * 7 + 1, meta, { trait: PLAYABLE[k % PLAYABLE.length], tale: { w: Object.keys(Q.WORLDS)[k % Object.keys(Q.WORLDS).length], s: k % 4 !== 0, m: k % 4 === 1 ? '貓還未餵' : '' }, look: { hair: ['銀白'], eyes: ['紅色'] } }), { norest: k % 2 === 0, edit: k % 3 !== 0, goal: k % 8 !== 7 });
    if (!x.done) bad.push('未走完'); bad.push(...x.bad); if (x.ch.length > 1 || x.page.length > 1) one = false; if (g <= 4 && !x.page.length) noPage++; if (g === 1 && x.ch.length) first++; ch.push(...x.ch); pages.push(...x.page); end.push(...x.end); slops += x.slop; if (x.slop > 2) one = false; ends += x.end.length; if (x.endOut || x.told) outside++;
    if (was) { wantNext++; if (P.CLEAN_NEXT.includes(x.pre[0])) nexts++; } else if (P.CLEAN_NEXT.some(t => x.pre.includes(t))) bad.push('不該出現的開頭');
    cleans += x.clean; if (E.cleanEnd(x.s.node) !== !!x.clean && !x.s.gone) bad.push('結局的反應'); meta.nx = E.cleanEnd(x.s.node) ? 1 : 0; meta.plot = maxPlot(meta.plot, x.s.plot); meta.notes = [...new Set([...meta.notes, ...x.s.notes])]; if (meta.plot.g !== g) bad.push('局數');
  }
  need.push(g); if (k % 8 === 7 && (meta.plot.e || 0) < CH.length) continue; if (String(ch) !== '0,1,2,3' || String(end) !== '0,1,2,3' || String(pages) !== String([0, 1, 2, 3].slice(0, pages.length))) { order = false; console.log(k, ch, end, pages); }
}
need.sort((a, b) => a - b); ok('四件事依次出現，各只一次，收尾也是', order); ok('每局最多一件事、一張散頁、兩次怪腔', one); ok('代入詞齊全，同一畫面最多附一段', !bad.length, [...new Set(bad)].slice(0, 5));
ok(`第一局遇到第一件事（${first}/${N}）`, first >= N * 0.97); ok(`頭四局每局都有散頁，包括從不走進營火的人（欠 ${noPage} 次）`, noPage === 0); ok(`結局的反應 ${cleans} 次，下一局開頭交代 ${nexts}/${wantNext}`, cleans > 0 && nexts === wantNext);
console.log(`  做完四件事要幾局：最快 ${need[0]}，中位 ${need[N >> 1]}，最慢 ${need[N - 1]}；怪腔每局平均 ${(slops / games).toFixed(2)} 次`);
// 中途離開、換裝置、舊存檔
{ const s = start(5, { plot: { c: 1, o: 1, e: 1, nt: 1, pg: 1, g: 1 }, notes: [] }); const w = E.withPlot(s, { c: 3, o: 3, e: 3, nt: 2, pg: 3, g: 5 }); ok('別處的進度較新時接上，不會重播', w.plot.o === 3 && w.plot.pg === 3 && E.withPlot(s, {}).plot.o === 1);
  const old = structuredClone(s); old.ver = 13; delete old.plot; const u = E.withPlot(E.upgrade(old, 1), {}), x = run(u); ok('舊存檔接得上，走得完', x.done && x.s.plot.o >= 1 && !x.bad.length); }
{ let s = E.newRoom({ code: 'ABCDE', seed: 3, host: 'me', settings: { diff: 1, tutorial: false, intro: true, timer: 0 } }); for (const id of ['me', 'b']) s = E.reduce(s, { type: 'join', id, char: { name: id, stats: st, trait: 'cook', skill: 'heavy', tale: Q.fitTale({}), nx: id === 'b', pl: { c: 2, o: 2 } }, now: 1 }); s = E.reduce(s, { type: 'start', id: 'me', now: 1 }); ok('多人房沒有劇情進度，開頭的一句照樣出現', !s.plot && !JSON.stringify(s).includes('"pl"') && P.CLEAN_NEXT.includes(s.node.pre) && !s.players.some(p => p.nx)); }

// 由第四件事之後走到最後：最後一幕、其後的開場、同行的人、最後的一件
{ let good = 0, m = 0, bad = []; const n = Math.min(N, 40), lost = { me1: 0 }; const all = { d: 0, f: 0, hello: 0, mate: 0, see: 0, pages: 0 };
  for (let k = 0; k < n; k++) { const meta = { plot: { g: 5, o: 4, c: 4, e: 4, nt: 4, pg: 4 }, notes: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], nx: 0 }; const go = o => { const x = run(start(k * 977 + (++m) * 13, meta, { tale: { w: Object.keys(Q.WORLDS)[k % Object.keys(Q.WORLDS).length], s: k % 3 > 0 }, tut: true, ...o })); if (!x.done) bad.push('未走完'); bad.push(...x.bad); meta.plot = maxPlot(meta.plot, x.s.plot); meta.notes = [...new Set([...meta.notes, ...x.s.notes])]; return x; };
    const a = go({}); if (a.duel && !a.boss && a.s.node.win && a.s.ending === P.DUEL.end.n && meta.plot.d && a.keep && a.duel.slice(0, -1).every(([, me]) => me >= 1 && me <= 3)) all.d++; else { console.log(k, a.duel && a.duel.length, a.boss, a.s.ending, a.s.gone && 1, a.s.node.n, a.s.layer); }
    const b = go({}); if (b.first && !b.duel && !b.mate && b.page.length === 2) all.f++; if (b.page.length === 2) all.pages++; const c = go({}); if (!c.first && c.pre.some(x => P.HELLO.some(h => x.includes(h.slice(-6))))) all.hello++; if (c.mate) all.mate++; if (c.page.length === 2 && !c.see) all.pages++; const d = go({ mate: false }); if (d.see === 4 && !d.mate) all.see++; if (go({}).see) bad.push('重複'); }
  ok(`最後一幕代替首領，寫下結局（${all.d}/${n}）`, all.d === n); ok(`其後第一局的開場 ${all.f}，再之後的問候 ${all.hello}，同行 ${all.mate}，共 ${n} 位`, all.f >= n * 0.95 && all.hello === n && all.mate === n); ok(`第六、七局每局兩張散頁（${all.pages}/${2 * n}），第八局遇到最後的一件（${all.see}/${n}）`, all.pages >= 2 * n * 0.95 && all.see >= n * 0.95); ok('以上全部走得完，代入詞齊全', !bad.length, [...new Set(bad)].slice(0, 6)); }
{ const t = readFileSync('docs/app.js', 'utf8'), names = ['src/engine.js', 'src/main.js', 'src/plot.js', 'src/changes.js', 'README.md'].filter(f => readFileSync(f, 'utf8').includes(MATE.name)); ok('公開的程式沒有寫出第二位同行者的名字', !names.length && !t.includes(MATE.name), names); }
