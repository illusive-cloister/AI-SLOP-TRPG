// 改字：平手、逾時、斷線不會自動用去字和墨；舊存檔得到兩個字；進行中的事件不受影響；第一局必定遇到
import * as E from '../src/engine.js';
import { WORDS, OLD_WORDS, NEW_WORDS, EDITS, EDITS2, goodOf, toOf, GOT, BAG_MAX, EDIT_INK, PAST, version, halve } from '../src/words.js';
import { EVENTS, HG } from '../src/content.js';
const ok = (n, x) => { console.log(x ? '✓' : '✗', n); if (!x) process.exitCode = 1; }, copy = x => JSON.parse(JSON.stringify(x));
const st = { str: 30, dex: 30, int: 30, wil: 30, cha: 30 }, char = i => ({ name: 'P' + i, stats: st, trait: 'watch', persona: 'hot', skill: 'heavy' });
const start = (code, n, seed, set) => { let s = E.newRoom({ code, seed, host: 'p0', settings: { intro: false, tutorial: false, ...set } }); for (let i = 0; i < n; i++) s = E.reduce(s, { type: 'join', id: 'p' + i, char: char(i), now: 1 }); return E.reduce(s, { type: 'start', id: 'p0', now: 2 }); };
const all = (s, a, now = 1e4) => { const pid = s.pid; for (const p of s.players.filter(p => !p.ai && !p.away)) if (s.pid === pid) s = E.reduce(s, { ...a, id: p.id, now }) || s; return s; };
const toEvent = (n, seed) => { let s = start(n === 1 ? E.SOLO : 'ABCDE', n, seed); s = all(s, { type: 'vote', i: seed % 2 }); while (['own', 'layer'].includes(s.node.type)) s = all(s, { type: 'ready' }); if (s.node.type === 'song') s = all(all(s, { type: 'vote', i: 0 }), { type: 'ready' }); return { ...s, w6: [...WORDS] }; };
const fit = s => s.words.find(w => E.canWord(s, s.node.id, w)), key = s => WORDS.find(w => goodOf(s.node.id, w)), kept = (a, b) => a.words.join() === b.words.join() && a.ink <= b.ink;

ok('每一幕原有的六個字都放得進，改後的詞和原文對得上', Object.values(EDITS2).every(e => OLD_WORDS.every(w => e.plain[w] || e.good[w])) && GOT.length === 10 && Object.entries(EDITS).every(([id, e]) => { const x = EVENTS.find(v => v.id === id).x; return x.split(e.at).length === 2 && Object.keys(e.to).length > 0 && Object.keys(e.to).length < 5 && Object.keys(e.to).every(w => WORDS.includes(w)); }));
let first = 0, use = 0; const deal = {}; for (let i = 0; i < 600; i++) { const s = toEvent(1 + i % 4, i * 71 + 5); if (s.node.type === 'event' && s.node.edit) first++; if (s.words.length === 2 && s.words[0] !== s.words[1] && s.words.every(w => E.canWord(s, s.node.id, w))) use++; for (const w of s.words) deal[w] = (deal[w] || 0) + 1; }
ok(`第一個事件必定可以改字（${first}/600），手上的兩個字不同，都放得進（${use}/600）`, first === 600 && use === 600); ok('十二個字派得平均 ' + JSON.stringify(deal), WORDS.every(w => Math.abs(deal[w] - 100) < 40));

let good = 0; for (let i = 0; i < 200; i++) { const s = toEvent(1, i * 31 + 9), w = fit(s), n = E.reduce(s, { type: 'word', id: 'p0', w, now: 2e4 }); if (n.phase === 'vote' && n.pid === s.pid && n.node.ed && n.node.ed.x && n.node.x === s.node.x && !n.words.includes(w) && n.words.length === 1 && n.tend.r === s.tend.r && n.ink >= s.ink - EDIT_INK && n.ink <= s.ink && n.node.o.length === s.node.o.length + (n.node.o.some(o => o.gw) ? 1 : 0) && !/undefined|[{}]/.test(JSON.stringify(n.node.ed.x) + n.node.ed.gain) && s.words.length === 2) good++; }
ok(`單人改字立即生效，留在同一幕，用去一個字和 ${EDIT_INK} 滴墨（${good}/200）`, good === 200);
{ let s = toEvent(1, 9); s = { ...copy(s), words: [...WORDS], w6: [...WORDS], ink: 99 }; const g = WORDS.filter(w => !goodOf(s.node.id, w)), n0 = s.node.o.length; let t = s, seen = []; for (const w of g) { const u = E.reduce(t, { type: 'word', id: 'p0', w, now: 2e4 }); if (u && u.node.ed.a !== (t.node.ed || {}).a && !E.reduce(u, { type: 'word', id: 'p0', w, now: 2e4 })) seen.push(w); t = u; }
  ok('可以一改再改，試過的字不可再試，原來的選項一項不少', seen.length === g.length && t.phase === 'vote' && t.node.o.length === n0); ok('自我只在第一次改字時恢復', t.edT === 1); const k = key(s), u = E.reduce(t, { type: 'word', id: 'p0', w: k, now: 2e4 }), i = u.node.o.findIndex(o => o.gw); ok('最多多出一項做法，之後不可再改', u.node.o.length === n0 + 1 && i === n0 && E.shut(u.node) && !u.words.includes(k) && WORDS.every(w => !E.reduce(copy({ ...u, words: [...WORDS] }), { type: 'word', id: 'p0', w, now: 2e4 })));
  const v = E.reduce(u, { type: 'vote', id: 'p0', i, now: 2e4 }), z = E.reduce(u, { type: 'vote', id: 'p0', i: 0, now: 2e4 }); ok('選了它才算改了故事', v.phase === 'result' && !v.node.roll && v.node.edited && v.done[s.node.id].w === k && v.tend.r === u.tend.r && z.phase === 'result' && !z.node.edited && !(z.done || {})[s.node.id]);
  ok('句子換了之後，舊畫面的票不算', !E.reduce(u, { type: 'vote', id: 'p0', i: 0, ep: 0, now: 2e4 }) && !!E.reduce(u, { type: 'vote', id: 'p0', i: 0, ep: u.node.ep, now: 2e4 })); }
const one = toEvent(1, 4), W1 = fit(one);
ok('字囊沒有的字、墨不足，都不能提出', !E.reduce(one, { type: 'word', id: 'p0', w: WORDS.find(w => !one.words.includes(w)), now: 2e4 }) && !E.reduce({ ...copy(one), ink: EDIT_INK - 1 }, { type: 'word', id: 'p0', w: W1, now: 2e4 }) && !E.reduce(one, { type: 'word', id: 'p0', w: 'constructor', now: 2e4 }));

const word = (s, id, w = fit(s)) => E.reduce(s, { type: 'word', id, w, now: 2e4 }), vote = (s, id, i) => E.reduce(s, { type: 'vote', id, i, now: 2e4 });
const ask = (s, id, yes = true) => E.reduce(s, { type: 'ask', id, yes, n: s.node.ask.n, now: 2e4 });
const out = s => s.phase === 'result' && !s.node.edited && !s.edT, done = s => s.phase === 'vote' && !!s.node.ed && s.words.length === 1;
let t = { tie: 0, time: 0, agree: 0, most: 0, two: 0, leave: 0, minor: 0 }; const N = 120;
for (let i = 0; i < N; i++) {
  const s2 = toEvent(2, i * 17 + 3), s3 = toEvent(3, i * 13 + 1), s4 = toEvent(4, i * 19 + 2); let a;
  a = vote(vote(word(s2, 'p0'), 'p0', 0), 'p1', 0); if (a.phase === 'vote' && a.node.ask) { a = E.reduce(a, { type: 'timeout', now: a.deadline + 1 }); if (out(a) && a.words.length === 2 && a.node.chose === s2.node.o[0].t) t.time++; }
  a = word(word(s2, 'p0'), 'p1'); if (done(a) && !Object.keys(a.votes).length && a.pid === s2.pid) t.agree++;
  a = ask(word(s3, 'p0'), 'p2'); if (done(a)) t.most++;
  a = ask(word(s2, 'p0'), 'p1', false); if (!a.node.ask) a = vote(vote(a, 'p0', 1), 'p1', 1); if (out(a) && a.words.length === 2 && a.node.chose === s2.node.o[1].t) t.tie++;
  a = ask(ask(ask(word(s4, 'p0'), 'p1'), 'p2', false), 'p3', false); if (a.phase === 'vote' && !a.node.ask && a.words.length === 2) t.two++;
  a = word(s3, 'p0'); a = E.reduce(a, { type: 'away', id: 'p1', who: 'p0', val: true, now: 2e4 }); a = vote(vote(a, 'p1', 0), 'p2', 0); const back = E.reduce(a, { type: 'join', id: 'p0', char: char(0), now: 3e4 }); if (out(a) && a.words.length === 2 && back && !back.players[0].away && back.words.length === 2) t.leave++;
  const m = copy(s3); m.cors = ['minority']; a = ask(ask(word(m, 'p0'), 'p1', false), 'p2', false); if (a.phase === 'vote' && !a.node.ed && !a.node.ask) t.minor++;
}
ok('有人不附議而不可能過半：不改字，照票走', t.tie === N); ok('時間到而附議不過半：不改字', t.time === N); ok('兩人都同意：改字', t.agree === N); ok('三人之中兩人附議：改字，不用等第三人', t.most === N);
ok('四人之中只有兩人附議：不改字', t.two === N); ok('提出的人斷線：不改字，回來後照常', t.leave === N); ok('「少數服從」不會令少數人的改字成立', t.minor === N);
const near = vote(word(toEvent(2, 8), 'p0'), 'p0', 0), q = E.reduce(near, { type: 'timeout', now: near.deadline - 1 }); ok('時間未到不會結算', !q);

// 舊存檔
const old = copy(toEvent(1, 77)); old.ver = 4; delete old.words; delete old.node.edit; for (const p of old.players) if (p.id === HG.id) delete p.bare;
const up = E.upgrade(old, 5e4); ok('v0.11 的冒險得到兩個不同的字，進行中的事件不變', up.ver === E.VER && new Set(up.words).size === 2 && !up.node.edit && JSON.stringify(up.node) === JSON.stringify(old.node) && up.v === old.v + 1 && !E.reduce(up, { type: 'word', id: 'p0', w: up.words[0], now: 6e4 }));
ok('舊事件照常可以投票', out(vote(up, 'p0', 0))); ok('舊存檔的迴觀換上自己的武器', E.weaponSkill(up.players.find(p => p.id === HG.id)) === 'circle');
const lob = E.upgrade({ ...copy(E.newRoom({ code: 'ABCDE', seed: 1, host: 'p0', settings: {} })), ver: 4, words: undefined }, 1); ok('未出發的舊房間，出發時才得到字', lob.words.length === 0);

// 整局：字囊不超過上限、不重複；三個事件出現的次數；攤檔有字
let r = 3, bad = 0, shops = 0, met = 0, wins = 0, bought = 0; const R = m => { r = (Math.imul(r, 1103515245) + 12345) & 0x7fffffff; return (r >> 8) % m; }, G = 300;
for (let g = 0; g < G; g++) {
  let s = start(g % 2 ? 'ABCDE' : E.SOLO, g % 2 ? 1 + g % 4 : 1, g * 7919 + 1), now = 1e5, c = 0;
  while (s.phase !== 'end') {
    if (++c > 3000) throw Error('卡住'); const pid = s.pid, before = s;
    for (const p of s.players) if (!p.down) { p.hp = Math.max(p.hp, 12); p.self = Math.max(p.self, 12); }
    if (s.node.edit) met++; if (s.phase === 'shop' && s.node.goods.some(x => x.k === 'word')) shops++;
    for (const p of s.players.filter(p => !p.ai && !p.away)) {
      if (s.pid !== pid) break; const nd = s.node; let a;
      if (s.phase === 'vote') { const w = nd.edit && !E.shut(nd) && R(3) && s.words.find(w => E.canWord(s, nd.id, w) && !E.tried(nd, w)); a = w && s.ink >= EDIT_INK ? { type: 'word', w } : { type: 'vote', i: nd.type === 'cross' ? 0 : R(nd.o.filter(o => !o.quit).length) }; }
      else if (s.phase === 'combat') a = { type: 'act', act: p.down ? 'whisper' : 'hit' }; else if (s.phase === 'pick') a = { type: 'pick', i: 0, drop: s.players.find(p => !p.ai)?.learn?.[0] };
      else { if (s.phase === 'shop') { const i = nd.goods.findIndex(x => x.k === 'word'), n = i >= 0 && E.reduce(s, { type: 'buy', id: p.id, i, now }); if (n) { s = n; bought++; } } a = { type: 'ready' }; }
      s = E.reduce(s, { ...a, id: p.id, now: ++now }) || s;
    }
    if (s.words.length > BAG_MAX || new Set(s.words).size !== s.words.length || s.ink < 0 || /undefined|NaN|\{字\}/.test(JSON.stringify(s))) bad++;
  }
  wins += s.node.win;
}
ok(`${G} 局：字囊從不重複或超過 ${BAG_MAX} 個，墨滴不會變成負數`, !bad); ok(`平均每局遇到 ${(met / G).toFixed(1)} 次可以改字的事件，買字 ${bought} 次`, met / G >= 1 && bought > 20 && wins > 100);
ok('稿的寫法', [1, 5, 10, 12, 20, 34].map(E.draftName).join() === '第一稿,第五稿,第十稿,第十二稿,第二十稿,第三十四稿');

// 改寫會留下來
const evs = Object.keys(EDITS), mine = (w = 0) => Object.fromEntries(evs.map(id => [id, { w: Object.keys(EDITS[id].to)[w], n: '舊人' + w, t: 5 }]));
const withEd = (n, seed, eds) => { let s = E.newRoom({ code: n === 1 ? E.SOLO : 'ABCDE', seed, host: 'p0', settings: { intro: false, tutorial: false } }); for (let i = 0; i < n; i++) s = E.reduce(s, { type: 'join', id: 'p' + i, char: { ...char(i), ed: eds[i] }, now: 1 }); s = E.reduce(s, { type: 'start', id: 'p0', now: 2 }); s = all(s, { type: 'vote', i: seed % 2 }); while (['own', 'layer'].includes(s.node.type)) s = all(s, { type: 'ready' }); if (s.node.type === 'song') s = all(all(s, { type: 'vote', i: 0 }), { type: 'ready' }); return s; };
ok('另一個版本有十句，每句都有版本和名字', PAST.length === 10 && PAST.every(x => x.includes('{版本}') && x.includes('{名字}')));
ok('版本的句子完整', version(EVENTS.find(e => e.id === 'hood1').x, '捲起來', '睡着了') === '床底下有一條灰色的尾巴，悄悄睡着了。' && version(EVENTS.find(e => e.id === 'candy2').x, '再養一天', '笑一個看看') === '笑一個看看。' && version(EVENTS.find(e => e.id === 'maze2').x, '被撕去', '空着') === '每一頁的結尾都空着。');
ok('效果減半，異物和裝備改為墨滴', JSON.stringify([halve({ hpAll: 3 }), halve({ hpAll: 1, selfAll: 2 }), halve({ relic: 1, self: -1 }), halve({ selfAll: 2, ink: 4 }), halve({ equip: 1 })]) === '[{"hpAll":1},{"hpAll":1,"selfAll":1},{"ink":3,"self":-1},{"selfAll":1,"ink":2},{"ink":3}]');
let who = {}, fine = 0, same = 0; for (let i = 0, j = 0; i < 150; j++) { const s = withEd(3, j * 23 + 1, [mine(0), undefined, mine(1)]); i++; const k = s.node.o.findIndex(o => o.past), n = /舊人\d/.exec(s.node.past)[0]; who[n] = 1; if (k < 0 && s.node.o.length <= 5 && !/[{}]/.test(s.node.past)) fine++; let a = E.reduce(s, { type: 'away', id: 'p1', who: 'p0', val: true, now: 9 }); a = E.reduce(a, { type: 'join', id: 'p0', char: { ...char(0), ed: mine(2) }, now: 10 }); if (a.node.past === s.node.past) same++; { const z = copy(s); z.node.o.push({ t: '走進那個版本', tend: 'r', ok: '好', okf: { ink: 1 }, past: true, pw: s.words[0] }); const e = all(z, { type: 'vote', i: z.node.o.length - 1 }); if (e.phase === 'result' && e.words.length === 2 && !e.done) fine++; } }
ok('從全隊的收藏隨機抽一句痕跡，沒有選項；更新前留下的選項照舊可以選', Object.keys(who).length === 2 && fine === 300); ok('斷線重連後版本不變', same === 150);
{ const s = copy(toEvent(2, 6)), w = key(s); s.words = [w, WORDS.find(x => x !== w)]; let e = word(word(s, 'p1', w), 'p0', w); const id = s.node.id, i = e.node.o.findIndex(o => o.gw); e = vote(vote(e, 'p0', i), 'p1', i); ok('同一局不會出現；記下提出的人', !s.node.past && e.done[id].w === w && e.done[id].n === 'P1'); e.phase = 'end'; const n = E.reduce(e, { type: 'again', id: 'p0', now: 3e4 }); ok('再來一局時，全隊都帶着剛才的改法', n.players.every(p => p.ed[id].w === w)); }
ok('壞資料不會被帶進房間', JSON.stringify(E.fitEdits({ hood1: { w: 'constructor', n: 'x' }, candy2: { w: '笑', n: '<b>一二三四五六七八九十甲乙' }, maze2: 5, zzz: { w: '睡' } })).length < 90 && E.fitEdits(null) && Object.keys(E.fitEdits({ hood1: { w: 'constructor' }, zzz: 1 })).length === 0);
{ let s = toEvent(2, 6); s = E.reduce(s, { type: 'join', id: 'p0', char: char(0), tab: 'aaa', now: 5 }); const b = E.reduce(s, { type: 'join', id: 'p0', char: char(0), tab: 'bbb', now: 6 }); ok('雙開：舊的一處操作無效，也不能令人離隊；改回後才有效', b.players[0].tab === 'bbb' && !E.reduce(b, { type: 'vote', id: 'p0', i: 0, tab: 'aaa', now: 7 }) && !E.reduce(b, { type: 'leave', id: 'p0', tab: 'aaa', now: 7 }) && !!E.reduce(b, { type: 'vote', id: 'p0', i: 0, tab: 'bbb', now: 7 }) && !!E.reduce(E.reduce(b, { type: 'seat', id: 'p0', tab: 'aaa', now: 8 }), { type: 'vote', id: 'p0', i: 0, tab: 'aaa', now: 9 })); }
