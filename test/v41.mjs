// v0.41：技能上限、技能限制說明、感受句子、收尾三步、重置單人劇情
import { T as TN } from './torn.mjs';
import * as C from '../src/content.js';
import * as E from '../src/engine.js';
import * as F from '../src/feel.js';
let bad = 0; const ok = (n, t, x = '') => { console.log(t ? '✓' : '✗', n, t ? '' : x); if (!t) bad++; };
// 說明
const lim = Object.entries(C.SKILLS).filter(([k]) => k !== 'hit' && k !== 'ward');
const miss = lim.filter(([, x]) => !/回合|每場/.test(x.d)).map(([k]) => k);
ok('每個有限制的技能都寫明限制', !miss.length, miss.join());
ok('感受句子每組十句而且不重複', [...Object.values(F.GROW), ...Object.values(F.GEAR), ...Object.values(F.INTRO)].every(a => a.length >= 10 && new Set(a).size === a.length) && C.STARTERS.every(k => F.LEARN[k]));
// 技能上限：滿了要換掉一招或放棄；舊存檔超出的全部保留
const stats = { str: 50, dex: 30, int: 30, wil: 25, cha: 15 };
let s = E.newRoom({ code: E.SOLO, seed: 5, host: 'a', settings: { intro: false, tutorial: false, timer: 0 } });
s = E.reduce(s, { type: 'join', id: 'a', now: 1, char: { name: '甲', stats, trait: 'watch', persona: 'hot', skill: 'heavy' } }); s = E.reduce(s, { type: 'start', id: 'a', now: 2 });
const all = C.STARTERS.filter(k => k !== 'heavy');
const drive = (q, stop) => { let now = 3, c = 0; while (q.phase !== 'end' && c++ < 2500 && !stop(q)) { const nd = q.node; let a = { type: 'ready' }; for (const m of q.players) { m.down = false; m.hp = Math.max(m.hp, 30); m.self = Math.max(m.self, 30); }
  if (q.phase === 'vote') a = { type: 'vote', i: nd.type === 'cross' ? 0 : TN(nd, c % nd.o.length) }; else if (q.phase === 'combat') a = { type: 'act', act: 'hit' }; else if (q.phase === 'pick') a = { type: 'pick', i: nd.kind === 'choice' ? 0 : nd.kind === 'skill' ? 9 : 0 };
  const t = E.reduce(q, { ...a, id: 'a', now: ++now }); if (!t) throw Error('卡住 ' + q.phase + ' ' + nd.type + ' ' + nd.kind); q = t; } return q; };
const pickNode = drive(structuredClone(s), q => q.phase === 'pick' && q.node.kind === 'skill');
const at = learn => { const q = structuredClone(pickNode); q.players[0].learn = learn; q.node.offers.a = [all[8], all[9]]; return q; };
const go = (q, a) => E.reduce(q, { type: 'pick', id: 'a', now: 9, ...a }), L = q => q.players[0].learn;
ok('未滿可以直接學', L(go(at(all.slice(0, 2)), { i: 0 })).length === 3);
ok('滿了而沒有說放下哪一招，不會學', go(at(all.slice(0, 3)), { i: 0 }) === null && go(at(all.slice(0, 3)), { i: 0, drop: 'heavy' }) === null);
const x = L(go(at(all.slice(0, 3)), { i: 0, drop: all[1] })); ok('滿了可以換', x.length === 3 && x.includes(all[8]) && !x.includes(all[1]));
ok('滿了可以不學', L(go(at(all.slice(0, 3)), { i: 9 })).join() === all.slice(0, 3).join());
ok('舊存檔超出上限全部保留', L(go(at(all.slice(0, 6)), { i: 9 })).length === 6 && L(E.upgrade(at(all.slice(0, 6)), 3)).length === 6);
// 收尾三步
const seen = { 1: 0, 2: 0, 3: 0 }; let stray = 0, how = 0;
for (let g = 0; g < 40; g++) { const q = structuredClone(s); q.rng = g * 9173; let was = null;
  try { drive(q, z => { const nd = z.node, k = typeof nd.last === 'number' && z.layer + ':' + nd.last; if (k && k !== was) { seen[nd.last]++; if (nd.last === 3 && nd.chose) how++; } was = k; return false; }); } catch (e) { stray++; console.log(e.message); } }
ok(`收尾依次三步（${Object.values(seen).join('、')}）`, seen[1] > 5 && seen[2] >= seen[1] * .8 && seen[3] >= seen[2] * .8 && how === seen[3] && !stray);
// 重置單人劇情
const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
const S = await import('../src/store.js'), cc = i => ({ id: 'k' + i, name: '丙' + i, color: 1, stats, trait: 'watch', persona: 'hot', skill: 'heavy', t: 1 });
const old = { chars: Array.from({ length: 9 }, (_, i) => cc(i)), plot: { g: 9, pg: 4, sv: 2, o: 1 }, runs: 5 };
S.merge(structuredClone(old)); const before = JSON.stringify([S.meta.chars, S.meta.runs]), n0 = S.meta.plot.g; S.resetPlot(1000);
ok('重置只清單人進度', n0 > 0 && !S.meta.plot.g && JSON.stringify([S.meta.chars, S.meta.runs]) === before && S.meta.chars.length === 9);
S.merge(structuredClone(old)); ok('舊裝置帶不回舊進度', !S.meta.plot.g && S.meta.pz === 1000 && S.meta.po.pg === 4);
const other = structuredClone({ ...S.meta, ...old, pz: 0, po: {} }), j = S.join(other, structuredClone(S.meta)); ok('另一部裝置收到重置', !j.plot.g && j.pz === 1000);
const j2 = S.join({ ...structuredClone(S.meta), plot: { ...S.meta.plot, g: 1 } }, { ...structuredClone(S.meta), plot: { ...S.meta.plot, g: 2 } }); ok('重置之後照常累積', j2.plot.g === 2);
process.exit(bad ? 1 : 0);
