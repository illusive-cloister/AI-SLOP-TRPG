// v0.49 的規則：遇到哪位首領、一路上的紀錄和登場回顧、改字的反應、結局紀錄
import * as E from '../src/engine.js'; import { TEXT, choose, LED_MAX, LED_TURN } from '../src/entrance.js'; import { ED_FIT, ED_OFF } from '../src/edits2.js'; import { fitEn, joinEn, noteEnd, endItem } from '../src/ends.js'; import { EQUIP, STORIES, BOSSES } from '../src/content.js';
let bad = 0; const ok = (n, x, m = '') => { console.log(x ? '✓' : '✗', n, x ? '' : JSON.stringify(m)); if (!x) { bad++; process.exitCode = 1; } };
let seed = 7; const R = n => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return (seed >> 8) % n; }, st = { str: 30, dex: 30, int: 30, wil: 30, cha: 30 };
const room = (n, g, more = () => ({})) => { let s = E.newRoom({ code: n === 1 ? E.SOLO : 'ABCDE', seed: g * 733 + 5, host: 'p0', settings: { diff: 1 + g % 3, tutorial: false, intro: false, guide: g % 2 === 0 }, now: 1 }); for (let i = 0; i < n; i++) s = E.reduce(s, { type: 'join', id: 'p' + i, char: { name: '名' + i, stats: st, trait: 'reader', persona: 'calm', skill: 'heavy', tale: { y: 'seek', w: 'city' }, ...more(i) }, now: 1 }); return E.reduce(s, { type: 'start', id: 'p0', now: 2 }); };
// 隨意走一步。edit 為真便常常改字
function step(s, now, c) {
  let nd = s.node; for (const p of s.players) if (p.down ? R(3) === 0 : p.hp < 4) { p.hp = 8; p.self = Math.max(p.self, 8); }
  if (s.players.every(p => p.down)) for (const p of s.players) { p.down = false; p.hp = 9; p.self = 9; }
  if (s.phase === 'vote' && nd.edit && !E.shut(nd) && R(10) < 5) { const ws = s.words.filter(w => E.canWord(s, nd.id, w) && !E.tried(nd, w)), w = ws[R(ws.length || 1)]; if (w) { let x = s; const ep = nd.ep || 0; for (const p of s.players.filter(p => !p.ai)) x = E.reduce(x, { type: 'word', id: p.id, w, now }) || x; if ((x.node.ep || 0) > ep && x.node.ed) { c.ed = (c.ed || 0) + 1; const e = x.node.ed; if (!(e.g ? ED_FIT : ED_OFF).includes(e.rx) || !!e.g !== x.node.o.some(o => o.gw)) c.bad = e; return x; } } }
  let any = false; const pid = s.pid, vi = R((nd.o || [1]).length), flee = R(12) === 0;
  for (const p of s.players.filter(p => !p.ai && !p.away)) { if (s.pid !== pid) break; const mine = s.node.my && s.node.my[p.id] && s.node.my[p.id].r === undefined; const as = s.phase === 'vote' ? [{ type: 'vote', i: vi }] : s.phase === 'combat' ? [{ type: 'act', act: p.down ? 'whisper' : flee ? 'flee' : 'hit' }, { type: 'act', act: 'hit' }] : s.phase === 'pick' ? [{ type: 'pick', i: R(2), drop: p.learn && p.learn[0] }] : mine ? [{ type: 'own', i: R(2) }, { type: 'ready' }] : s.phase === 'shop' && R(2) ? [{ type: 'buy', i: R(4) }, { type: 'ready' }] : [{ type: 'ready' }]; for (const a of as) { const x = E.reduce(s, { ...a, id: p.id, now }); if (x) { s = x; any = true; break; } } }
  if (any) return s; const x = E.reduce({ ...s, deadline: now }, { type: 'timeout', now: now + 1 }); if (!x) throw Error('卡住 ' + s.phase + JSON.stringify(s.node).slice(0, 300)); return x;
}
/* ---------- 登場 ---------- */
ok('兩位首領各十四組，每組十句', ['proof', 'ever'].every(b => Object.keys(TEXT[b]).length === 14 && Object.values(TEXT[b]).every(a => a.length === 10 && new Set(a).size === 10)));
let met = 0, full = 0, errs = [], most = 0, long = 0, kinds = {}, size = 0; const c = {}, bosses = {};
for (let g = 0; g < 320; g++) {
  const n = 1 + g % 4; let s = room(n, g), now = 9, last = null; for (let k = 0; k < 5000 && s.phase !== 'end' && s.node.type !== 'boss'; k++) { last = s; s = step(s, ++now, c); most = Math.max(most, (s.led || []).length); size = Math.max(size, JSON.stringify(s.led || []).length); }
  if (s.node.type !== 'boss') continue; met++; bosses[s.boss] = (bosses[s.boss] || 0) + 1; const en = s.node.en, t = en.join('\n'), names = s.players.filter(p => !p.ai).map(p => p.name);
  for (const r of last.led) kinds[r.k] = (kinds[r.k] || 0) + 1; long = Math.max(long, [...t].length);
  if (/undefined|[{}]|null/.test(t)) errs.push('空位 ' + t); if (n === 1 && /你們/.test(t.replace(/「[^」]*」/g, ''))) errs.push('單人 ' + t); if (s.led.length) errs.push('沒有由頭記起'); if (s.node.seep || s.node.say) errs.push('夾雜其他句子');
  const facts = en.length - 2; if (facts > 3) errs.push('太多'); const few = Object.values(TEXT).flatMap(b => b.few).some(x => t.includes(x.split('{')[0]) && x.split('{')[0].length > 5); if (facts === 3 && !few) full++;
  if (s.boss === 'proof') for (const l of en.slice(1, -1)) { const m = l.match(/^第(.)稿，〈(.+?)〉。/); if (m && !last.led.concat([]).some(r => E.draftName(r.L) === `第${m[1]}稿` && STORIES[r.s].n === m[2]) && !/倒|脫頁|撕|釘|缺/.test(l)) errs.push('找不到出處 ' + l); }
}
ok(`走到首領前 ${met} 局，句子齊全、有出處、單人不說「你們」`, met > 220 && !errs.length, errs.slice(0, 3)); ok(`湊得足三件的有 ${(100 * full / met).toFixed(0)}%`, full / met >= 0.9);
ok(`最長一次 ${long} 字，紀錄最多 ${most} 件、${size} 個字元`, long < 260 && most <= LED_MAX && size < 5000); console.log('  各類次數', JSON.stringify(kinds)); ok('除送裝備外，十類都記得到', ['word', 'fumble', 'fell', 'flee', 'leap', 'errand', 'rest', 'take', 'task'].every(k => kinds[k]), kinds);
ok(`改字 ${c.ed} 次，兩種反應都對應有沒有多出一條路`, c.ed > 500 && !c.bad, c.bad); ok('兩組反應各有十句，沒有考試字眼', [ED_FIT, ED_OFF].every(a => a.length >= 10 && new Set(a).size === a.length && !a.some(x => /正解|正確|錯誤|答/.test(x))));
{ const rows = ['word', 'blank', 'gift', 'rest', 'take'].map((k, i) => ({ k, L: 1 + i % 3, s: 'x', p: '名0', q: '名1' })), x = choose(rows, Math.random); ok('三件的類別不重複，由前到後', new Set(x.map(r => r.k)).size === 3 && x.every((r, i) => !i || r.L >= x[i - 1].L)); }
// 舊存檔：沒有紀錄也走得下去，不說「痕跡很少」；送裝備和自己寫的字
{ let s = room(2, 3), now = 9; for (let k = 0; k < 900 && s.layer < 5; k++) { s = structuredClone(s); for (const p of s.players) if (!p.down) { p.hp = Math.max(p.hp, 12); p.self = Math.max(p.self, 6); } s = step(s, ++now, {}); } const o = structuredClone(s); o.ver = 30; delete o.led; let u = E.upgrade(o, 99); ok('舊存檔接得上', u && u.led.length === 0 && u.ledO === 1); for (let k = 0; k < 900 && u.node.type !== 'boss' && u.phase !== 'end'; k++) u = step(u, ++now, {}); ok('舊存檔到了首領前，只提更新後的事', u.node.type === 'boss' && !u.node.en.some(x => ['proof', 'ever'].some(b => TEXT[b].few.includes(x))) && !u.ledO, u.node); }
/* ---------- 首領的比例 ---------- */
const P = (m, r, lb = '', n = 1) => E.proofChance({ tend: { m, r }, boss: null, players: Array.from({ length: n }, () => ({ lb })) });
ok('做得多的一邊較常出現，但兩位都有機會', P(12, 2) === 0.25 && P(2, 12) === 0.75 && P(5, 5) === 0.5 && P(2, 12, 'proof') < 0.6 && P(12, 2, 'ever') > 0.4 && P(0, 99, 'ever') < 1 && P(99, 0, 'proof') > 0);
{ const share = (m, r) => { let lb = '', proof = 0; for (let i = 0; i < 20000; i++) { const x = R(10000) / 10000 < P(m, r, lb); proof += x; lb = x ? 'proof' : 'ever'; } return proof / 20000; }; const a = share(2, 12), b = share(12, 2); ok(`連續玩下去，極端的玩法也有約三成遇到另一位（${((1 - a) * 100).toFixed(0)}%、${(b * 100).toFixed(0)}%）`, a <= 0.71 && b >= 0.29); }
ok('上一局遇過誰，只接受認識的首領', room(1, 1, () => ({ lb: 'proof' })).players[0].lb === 'proof' && !room(1, 1, () => ({ lb: 'constructor' })).players[0].lb);
/* ---------- 結局紀錄 ---------- */
{ const s = { ending: '圓滿', endB: 'ever', players: [{ name: '<b>甲' }, { name: '乙' }] }, esc = x => x.replace(/</g, '&lt;'), D = { esc, duel: { n: '單人', x: '祕密' } }; let en = noteEnd({}, s, s.players[0], false, 1798000000000); en = noteEnd(en, s, s.players[1], true, 1799000000000);
  ok('第一次的人和日期不變，次數增加', en.圓滿.c === 2 && en.圓滿.p === '<b>甲' && en.圓滿.m.join() === '乙' && en.圓滿.t === 1798000000000 && !en.圓滿.o); const h = endItem('圓滿', { ends: ['圓滿'], en }, '提示', D); ok('按開有正文、首領、角色、隊友、日期和次數', [BOSSES.ever.o[1].ok.split('\n\n')[0], '從此以後', '&lt;b>甲', '乙', '2 次', '2026 年'].every(x => h.includes(x)) && !h.includes('<b>甲'), h);
  const old = endItem('圓滿', { ends: ['圓滿'], en: {} }, '提示', D); ok('以前的結局有正文，其餘留空不猜', old.includes('有紀錄之前') && !old.includes('日期') && old.includes('沒有紀錄')); ok('未得到的只有提示，不洩露正文', endItem('圓滿', { ends: [], en: {} }, '提示', D).includes('提示') && !endItem('單人', { ends: [], en: {} }, '提示', D).includes('祕密'));
  ok('兩部裝置合併：以較早的為準，次數取較大', (j => j.圓滿.t === 5 && j.圓滿.c === 7)(joinEn({ 圓滿: { c: 7, t: 9, p: '後' } }, { 圓滿: { c: 1, t: 5, p: '先' } }))); ok('壞資料不會出錯', JSON.stringify(fitEn({ a: 1, b: { c: 'x' }, c: { c: 2, m: 'x', t: 'y', b: 'constructor' } })) === '{"c":{"c":2,"t":0,"p":"","m":[],"b":"","x":""}}' && JSON.stringify(fitEn(null)) === '{}'); }
console.log(bad ? `有 ${bad} 項不對` : '全部通過');
