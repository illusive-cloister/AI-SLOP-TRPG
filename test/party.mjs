// 同行規則：單人必定有迴觀；多人不佔名額，四位真人也能帶；舊的單人冒險沒有她時，下次翻頁補上
import * as E from '../src/engine.js';
import { T as TN, torn } from './torn.mjs';
const ok = (n, x) => { console.log(x ? '✓' : '✗', n); if (!x) process.exitCode = 1; }, HG = 'huiguan', has = s => s.players.filter(p => p.id === HG).length;
const st = { str: 30, dex: 30, int: 30, wil: 30, cha: 30 }, char = i => ({ name: 'P' + i, stats: st, trait: 'watch', persona: 'hot', skill: 'heavy' });
const room = (code, n, set) => { let s = E.newRoom({ code, seed: n * 91 + 7, host: 'p0', settings: { intro: false, tutorial: false, ...set } }); for (let i = 0; i < n; i++) s = E.reduce(s, { type: 'join', id: 'p' + i, char: char(i), now: 1 }) || s; return s; };
const start = s => E.reduce(s, { type: 'start', id: 'p0', now: 2 });
let r = 3; const R = m => { r = (Math.imul(r, 1103515245) + 12345) & 0x7fffffff; return (r >> 8) % m; };
const run = (s, stop) => { let now = 3, c = 0; while (s.phase !== 'end' && !stop(s)) { if (++c > 3000) throw Error('卡住'); const pid = s.pid; for (const p of s.players.filter(p => !p.ai)) { if (!p.down) { p.hp = Math.max(p.hp, 12); p.self = Math.max(p.self, 12); } } for (const p of s.players.filter(p => !p.ai)) { if (s.pid !== pid) break; const nd = s.node, a = s.phase === 'vote' ? { type: 'vote', i: nd.type === 'cross' ? 0 : TN(nd, R(nd.o.length)) } : s.phase === 'combat' ? { type: 'act', act: p.down ? 'whisper' : 'hit' } : s.phase === 'pick' ? { type: 'pick', i: 0 } : { type: 'ready' }; s = E.reduce(s, { ...a, id: p.id, now: ++now }) || s; } } return s; };
ok('單人關掉同行也必定有迴觀', has(start(room(E.SOLO, 1, { guide: false }))) === 1);
const four = start(room('ABCDE', 4)); ok('四位真人加迴觀共五人', four.players.length === 5 && has(four) === 1);
ok('第五位真人不能加入', !E.reduce(room('ABCDE', 4), { type: 'join', id: 'p9', char: char(9), now: 1 }));
ok('多人可以選擇不帶', has(start(room('ABCDE', 4, { guide: false }))) === 0);
let e = run(four, () => false); e = E.reduce(e, { type: 'again', id: 'p0', now: 9e6 }); ok('再來一次時名額正確', e.players.length === 4 && has(e) === 0 && start(e).players.length === 5);
let late = 0, twice = 0, bad = 0; for (let g = 0; g < 60; g++) { let s = start(room(E.SOLO, 1)); s.rng = g * 7717; s.players = s.players.filter(p => p.id !== HG); const L = 1 + g % 4; s = run(s, s => s.layer >= L && s.phase === 'vote' && s.node.type !== 'door'); if (s.phase === 'end') continue; const at = s.layer; if (at === 1 || !has(s)) s.players = s.players.filter(p => p.id !== HG); s = JSON.parse(JSON.stringify(s)); s = run(s, s => s.layer > at); if (s.layer > at) { late++; if (has(s) !== 1) twice++; const h = s.players.find(p => p.id === HG); if (!h || !(h.hp > 0) || Object.values(h.stats).some(v => !(v <= 90))) bad++; } s = run(s, () => false); }
ok(`沒有迴觀的舊單人冒險，翻頁後補上（${late} 次）`, late > 20 && !twice && !bad);
const m = start(room('ABCDE', 2, { guide: false })); ok('多人不會中途補上', has(run(m, s => s.layer >= 3)) === 0);
