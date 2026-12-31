// 分幕的故事：次序、記號、結尾、繞路、舊存檔、跨頁和墜落
import * as E from '../src/engine.js'; import * as C from '../src/content.js'; import { ACTS, ACTS_OLD, fitCoda, firstOf } from '../src/acts.js'; import { EDITS, WORDS, version } from '../src/words.js'; import { WAYS } from '../src/ways.js'; import { WAY } from '../src/origins.js'; import { fitTale } from '../src/tales.js'; import { join, meta } from '../src/store.js';
const ok = (n, x) => { console.log(x ? '✓' : '✗', n); if (!x) process.exitCode = 1; };
const KS = Object.keys(ACTS), bad = [], BAD = /[{}]|undefined|從前(?!面)|我不記得|切書|封面|訂單|未完(?!成)|slop/i;
// 每幕有幾款寫法的故事：逐款當作一份來查；picked 是某一稿實際抽到的幕
const sheets = k => { const A = ACTS[k], n = 1 + Math.max(0, ...Object.values(A.alt || {}).map(l => l.length)); return Array.from({ length: n }, (_, j) => ({ ...A, acts: A.acts.map(a => (j && ((A.alt || {})[a.id] || [])[j - 1]) || a) })); };
const picked = (k, alt) => ACTS[k].acts.map((a, i) => (alt && ((ACTS[k].alt || {})[a.id] || []).find(x => x.id === alt[i])) || a);
for (const k of KS) for (const A of sheets(k)) {
  const evs = A.acts.map(a => C.EVENTS.find(e => e.id === a.id)); if (A.acts.length < 3 || A.acts.length > 5 || evs.some(e => !e || e.s !== k)) bad.push(k + ' 幕數');
  if (Object.keys(C.MUTS).some(m => !A.mut[m])) bad.push(k + ' 異變'); if (A.end.mess.length < 10) bad.push(k + ' 結尾不足十段');
  for (const [p, a] of [...['fight', 'rest', 'shop'].map(p => [p, A.paths[p]]), ...A.acts.slice(1).map(a => [a.id, A.paths.to[firstOf(a.id)]])]) if (new Set(a).size < 10) bad.push(k + ' ' + p);
  const marks = A.acts.map((_, i) => sheets(k).flatMap(B => [...B.acts[i].marks, ...Object.values(B.acts[i].editMark)]).filter(Boolean)), Z = A.acts.length - 1, S = A.acts[Z].since; if (!S || !S.none || !A.end.since.none || !A.end.since.edit) bad.push(k + ' 欠預設句');
  for (const x of Object.keys(S || {})) if (x !== 'none' && x !== 'tally' /* 看穿着留下的記號，v59 測試另查 */ && !marks.slice(0, Z).flat().includes(x)) bad.push(`${k} 沒有人留下的記號 ${x}`);
  for (const x of Object.keys(A.end.since)) if (!['none', 'edit', 'fight', ...marks[Z]].includes(x)) bad.push(`${k} 結尾用了沒有的記號 ${x}`);
  for (const x of A.end.mess) if (x.no && !marks.flat().includes(x.no)) bad.push(`${k} 排除了沒有的記號 ${x.no}`);
  evs.forEach((e, i) => {
    const d = EDITS[e.id], last = i === Z; if (!A.acts[i].go !== last) bad.push(e.id + ' 過場'); if (e.x.split(d.at).length !== 2 || !Object.keys(d.to).length || Object.keys(d.to).length > 4) bad.push(e.id + ' 改字' + Object.keys(d.to).length); for (const [w, t] of Object.entries(d.to)) if (!WORDS.includes(w) || BAD.test(version(e.x, d.at, t.a))) bad.push(e.id + ' ' + w);
    if (e.o.length !== 3 || e.o.filter(o => !o.st).length < (['maze5', 'snow5', 'skin4'].includes(e.id) ? 0 : 2)) bad.push(e.id + ' 要有兩個不擲骰的選項'); for (const o of e.o) if (!o.st && o.okf.relic) bad.push(e.id + ' 不擲骰卻有異物'); if (last && e.o.some(o => (o.okf || {}).prog)) bad.push(e.id + ' 最後一幕不可抄近路');
    for (const w of [...WAYS[e.id], ...Object.values(WAY[e.id] || {})]) if (w.okf.relic || Math.abs(w.okf.prog || 0) > 1 || (last && w.okf.prog)) bad.push(e.id + ' 專屬做法的效果'); if (BAD.test([e.x, ...e.o.flatMap(o => [o.t, o.ok, o.no || ''])].join())) bad.push(e.id + ' 用了保留的字');
  });
  if (BAD.test(JSON.stringify([A.end.mess, A.end.since, Object.values(A.paths), A.mut, A.acts.map(a => [a.go, a.since || 0])]).replace(/[{}]/g, ''))) bad.push(k + ' 用了保留的字');
}
ok(`改好的故事（${KS.length} 個）內容齊全${bad.length ? '：' + bad.slice(0, 5).join('、') : ''}`, !bad.length);

const st = { str: 30, dex: 30, int: 30, wil: 30, cha: 30 }, T = Object.keys(C.TRAITS).filter(k => C.PLAYABLE.includes(k)); let seed = 1;
const R = n => { seed = Math.imul(seed ^ 0x9E3779B9, 0x85EBCA6B) >>> 0; seed ^= seed >>> 13; return (seed >>> 0) % n; };
// 走完一局，記下每次進入改好的故事時遇到的幕
function run(n, g, opt = {}) {
  let s = E.newRoom({ code: n === 1 ? E.SOLO : 'ABCDE', seed: g * 77 + n, host: 'p0', settings: { diff: 1, tutorial: false, intro: false, timer: 0, guide: true } });
  for (let i = 0; i < n; i++) s = E.reduce(s, { type: 'join', id: 'p' + i, char: { name: '甲乙丙丁'[i], stats: st, trait: opt.trait || T[(g + i) % T.length], skill: 'heavy', persona: 'calm', tale: fitTale({}), look: { hair: '紅色' }, co: opt.co }, now: 1 });
  s = E.reduce(s, { type: 'start', id: 'p0', now: 2 }); const vis = []; let cur = null, last = -1, sN = 0; const gaps = {};
  for (let k = 0; k < 4000 && s.phase !== 'end'; k++) {
    const nd = s.node;
    if (s.pid !== last) {
      last = s.pid; if (JSON.stringify(s).includes('undefined')) bad.push('undefined');
      if (nd.type === 'layer') { cur = ACTS[s.story] ? { dn: 0, k: s.story, ev: [], coda: null, path: [], det: 0, max: 0, L: s.layer, words: (nd.words || []).length, x2: nd.x2, mut: s.mut, side: 0, acts: picked(s.story, s.alt) } : null; if (cur) vis.push(cur); }
      if (cur && nd.type === 'event' && cur.acts.some(a => a.id === nd.id)) { cur.ev.push(nd.id); cur.at = (cur.at || 0) + (nd.at ? 1 : 0); cur.det = 0; if (cur.ev.length === ACTS[cur.k].acts.length) { cur.go = nd.go; cur.marks = [...s.marks]; } if (/[{}]|undefined/.test(JSON.stringify([nd.x, nd.go, nd.o.map(o => [o.t, o.ok])]).replace(/[{}]/g, m => m))) cur.bad = 1; }
      if (nd.type === 'tempt' || nd.ch !== undefined || nd.mt || nd.see2) { if (cur && !cur.coda && !s.then) cur.side++; gaps[s.layer] = (gaps[s.layer] || 0) + 1; }
      if (cur && nd.type === 'path' && !nd.to) { cur.path.push(nd.o.map(o => o.to)); if (!nd.x && !nd.pre) cur.bad = 1; }
      if (cur && nd.type === 'coda') { cur.coda = nd; cur.end = [...s.marks]; }
    }
    if (opt.hp) for (const p of s.players) { p.hp = 40; p.self = 40; }
    let a;
    if (s.phase === 'vote') { let i = nd.type === 'cross' ? 0 : R(nd.o.length); if (nd.type === 'path' && !nd.to) { const e = nd.o.findIndex(o => o.to === 'event'); i = opt.leap && nd.o.some(o => o.leap) ? nd.o.length - 1 : opt.straight && e >= 0 ? e : R(nd.o.filter(o => !o.leap).length); if (cur && nd.o[i].to && !['event', 'wait', 'coda'].includes(nd.o[i].to)) { cur.det++; cur.dn++; cur.max = Math.max(cur.max, cur.det); } } const e = nd.type === 'event' && nd.edit && !E.shut(nd) && R(2) && s.words.find(w => E.canWord(s, nd.id, w) && !E.tried(nd, w)); if (nd.tn && !nd.tn.by && nd.tn.i === i) i = (i + 1) % nd.o.length; a = e && s.ink >= 2 ? { type: 'word', w: e } : { type: 'vote', i }; }
    else if (s.phase === 'result' || s.phase === 'shop') a = { type: 'ready' };
    else if (s.phase === 'pick') a = { type: 'pick', i: 0, drop: s.players.find(p => !p.ai)?.learn?.[0] };
    else if (s.phase === 'combat') { const boss = s.node; boss.hp = Math.min(boss.hp, 1); a = { type: 'act', act: 'hit' }; }
    const pid = s.pid; let moved = false; for (const p of s.players.filter(p => !p.ai)) if (s.pid === pid) { const t = E.reduce(s, { ...a, id: p.id, now: 10 + k }); if (t) { s = t; moved = true; } }
    if (!moved) { const t = E.reduce(s, { type: 'timeout', now: (s.deadline || 0) + 1e6 }) || E.reduce(s, { type: 'act', id: 'p0', act: 'whisper', now: 10 + k }); if (!t) { if (++sN > 5) return { vis, stuck: s.phase + nd.type, s }; } else s = t; }
  }
  return { gaps, vis, s, stuck: s.phase !== 'end' && 'long' };
}
const all = [], stuck = []; let twice = 0; for (let g = 0; g < 240; g++) { const r = run(1 + g % 4, g, { hp: 1, straight: g % 3 === 0, leap: g % 5 === 0 }); if (r.stuck) stuck.push(r.stuck); all.push(...r.vis); if (Object.values(r.gaps || {}).some(n => n > 1)) twice++; }
const want = v => v.acts.map(a => a.id).join(), done = all.filter(v => v.coda);
ok(`每局都走得完${stuck.length ? '：' + stuck[0] : ''}`, !stuck.length);
ok(`各幕依次出現，走完才有結尾（${done.length}／${all.length} 次走到結尾）`, done.length > 20 && done.every(v => v.ev.join() === want(v)) && all.every(v => want(v).startsWith(v.ev.join())));
ok('兩幕之間最多繞路一次；自己的事只在走完一稿之後，每次最多一件', all.every(v => v.max <= 1 && !v.side) && !twice); ok(`三、四幕的故事每稿通常只繞路一次（多過一次 ${all.filter(v => v.dn > 1).length}／${all.length}，都因為撤退或耽擱）`, all.filter(v => v.dn > 1).length < all.length * 0.15); ok('一般的岔路必有往下一幕的路', all.flatMap(v => v.path).filter(p => p.includes('event')).length > all.length * 0.6 && all.flatMap(v => v.path).every(p => p.filter(x => x === 'event').length <= 1 && new Set(p).size === p.length));
ok('每稿兩個字，第一稿多一個空白的字（墜落進來的不另給）；異變用這個故事自己的句子', all.every(v => (v.words === 3 || v.words === 0 || v.L > 1) && v.x2 === ACTS[v.k].mut[v.mut]) && all.some(v => v.L > 1 && v.words === 2)); ok('文字沒有漏字', all.every(v => !v.bad));
ok('最後一幕和結尾都回應之前的選擇', done.every(v => { const A = { ...ACTS[v.k], acts: v.acts }, Z = A.acts.length - 1, S = A.acts[Z].since; const m = v.marks.slice(0, Z).reverse().find(x => x && S[x]) || 'none'; return v.go && v.go.endsWith(S[m]) && v.coda.x.startsWith(A.end.since[v.end[Z]] || A.end.since.none) && !v.end.includes(A.end.mess[v.coda.i].no); }));
ok('室內的一幕沒有戶外的環境句', done.every(v => v.at === v.acts.filter(a => !a.indoor).length));
{ let w = 0, n = 0; for (let g = 0; g < 400; g++) { let s = E.newRoom({ code: E.SOLO, seed: g * 13, host: 'p0', settings: { diff: 1, tutorial: false, intro: false, timer: 0 } }); s = E.reduce(s, { type: 'join', id: 'p0', char: { name: '甲', stats: st, trait: 'watch', skill: 'heavy' }, now: 1 }); s = E.reduce(s, { type: 'start', id: 'p0', now: 2 }); const i = s.node.o.findIndex(o => ACTS[o.story]); if (i < 0) continue; s = E.reduce(s, { type: 'vote', id: 'p0', i, now: 3 }); for (let k = 0; k < 4 && ['own', 'layer'].includes(s.node.type); k++) s = E.reduce(s, { type: 'ready', id: 'p0', now: 4 }); if (s.node.type === 'song') s = E.reduce(E.reduce(s, { type: 'vote', id: 'p0', i: 0, now: 5 }), { type: 'ready', id: 'p0', now: 6 }); n++; if (s.node.type === 'event' && s.words.every(x => E.canWord(s, s.node.id, x))) w++; } ok(`出發的第一幕必定改得到字（${w}/${n}）`, n > 0 && w === n); }
// 看過的結尾
{ const co = Object.fromEntries(KS.map(k => [k, Array.from({ length: ACTS[k].end.mess.length - 1 }, (_, i) => i)])); let hit = 0, n = 0; for (let g = 0; g < 60; g++) for (const v of run(1, g + 900, { hp: 1, straight: 1, co }).vis) if (v.coda && v.k && n++ < 999 && v.coda.i === ACTS[v.k].end.mess.length - 1) hit++; ok(`未看過的結尾先出（${hit}/${n}）`, n > 5 && hit === n);
  const k = KS[0];  ok('壞的紀錄不會令遊戲出錯', !Object.keys(fitCoda({ [k]: 'x', constructor: [1] })).length && fitCoda({ [k]: [0, 0, 99, 'a'] })[k].join() === '0' && !Object.keys(fitCoda(null)).length); const j = join({ ...meta, coda: { [k]: [1] } }, { coda: { [k]: [1, 2] } }); ok('兩部裝置的紀錄合併', j.coda[k].length === 2); }
// 信差
{ let r = 0; for (let g = 0; g < 80; g++) { const x = run(1, g, { hp: 1, straight: 1, trait: 'courier' }); if (x.s.log && x.vis.some(v => v.coda)) r++; } ok('信差可以正常走完', r > 0); }
// 舊存檔：走到一半的一稿照舊規則，下一稿起用新規則
{ let n = 0, good = 0; for (let g = 0; g < 200; g++) { let s = E.newRoom({ code: E.SOLO, seed: g * 7, host: 'p0', settings: { diff: 1, tutorial: false, intro: false, timer: 0 } }); s = E.reduce(s, { type: 'join', id: 'p0', char: { name: '甲', stats: st, trait: 'watch', skill: 'heavy' }, now: 1 }); s = E.reduce(s, { type: 'start', id: 'p0', now: 2 }); const i = s.node.o.findIndex(o => ACTS[o.story]); if (i < 0) continue; s = E.reduce(s, { type: 'vote', id: 'p0', i, now: 3 }); while (s.node.type === 'own') s = E.reduce(s, { type: 'ready', id: 'p0', now: 3 }); n++; const old = structuredClone(s); for (const x of ['act', 'did', 'side', 'marks', 'det', 'skip', 'oldL']) delete old[x]; old.ver = 15; let u = E.upgrade(old, 5); let steps = 0, coda = 0; const was = u.story; for (let k = 0; k < 400 && u.layer === 1 && u.phase !== 'end'; k++) { if (u.node.type === 'coda' && u.story === was) coda++; for (const p of u.players) { p.hp = 40; p.self = 40; } if (u.phase === 'combat') u.node.hp = Math.min(1, u.node.hp); steps = Math.max(steps, u.prog); u = E.reduce(u, u.phase === 'vote' ? { type: 'vote', id: 'p0', i: 0, now: 9 } : u.phase === 'pick' ? { type: 'pick', id: 'p0', i: 0, now: 9 } : u.phase === 'combat' ? { type: 'act', id: 'p0', act: 'hit', now: 9 } : { type: 'ready', id: 'p0', now: 9 }) || E.reduce(u, { type: 'act', id: 'p0', act: 'whisper', now: 9 }) || u; } if (u.layer === 2 && !coda && (steps >= 1 || u.story !== was)) good++; } ok(`走到一半的舊冒險可以走完（${good}/${n}）`, n > 5 && good === n); }
