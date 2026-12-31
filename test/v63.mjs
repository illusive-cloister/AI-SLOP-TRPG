// v0.63 的規則：變舊的格不再抽中；復活的句子在選門之前便看得到；停在兩稿之間的舊存檔照樣走得下去
import * as E from '../src/engine.js'; import * as C from '../src/content.js'; import { torn } from './torn.mjs';
const ok = (n, x, m) => { console.log(x ? '✓' : '✗', n); if (!x) { process.exitCode = 1; if (m !== undefined) console.log('  ', JSON.stringify(m).slice(0, 900)); } }, copy = x => structuredClone(x), st = { str: 30, dex: 30, int: 30, wil: 30, cha: 30 };
const mk = (n, seed) => { let s = E.newRoom({ code: n > 1 ? 'ABCDE' : E.SOLO, seed, host: 'p0', settings: { intro: false, tutorial: false, guide: false, timer: 60 } }); for (let i = 0; i < n; i++) s = E.reduce(s, { type: 'join', id: 'p' + i, char: { name: '名' + i, stats: st, trait: 'noble', persona: 'calm', skill: 'heavy', cid: 'c' + i }, now: 1 }); return E.reduce(s, { type: 'start', id: 'p0', now: 2 }); };
const all = (s, a) => { const pid = s.pid; for (const p of s.players.filter(p => !p.ai)) if (s.pid === pid) s = E.reduce(s, { ...a, id: p.id, now: 9 }) || s; return s; };
const step = (s, watch) => { s = copy(s); const nd = s.node; for (const p of s.players) if (!p.ai && !p.down) p.hp = p.self = 9; const m = nd.my && nd.my.p0; if (m && m.r === undefined) for (const p of s.players) s = E.reduce(s, { type: 'own', id: p.id, i: 0, now: 8 }) || s;
  if (s.phase === 'combat') { s.node.hp = 1; s.node.bk = 0; return all(s, { type: 'act', act: E.talesOf.forced(s, s.players.find(p => p.id === 'p0')) || 'hit' }); }
  return all(s, s.phase === 'vote' ? { type: 'vote', i: nd.type === 'watch' && watch ? 2 : nd.type === 'watch' ? 3 : Math.max(0, nd.o.findIndex((o, i) => !o.st && !o.leap && !o.suit && !torn(nd, i))) } : s.phase === 'pick' ? nd.kind === 'node' ? { type: 'node', op: 'leave' } : { type: 'pick', i: 9 } : { type: 'ready' }); };
const to = (s, f, watch, n = 700) => { for (let i = 0; i < n && s && s.phase !== 'end'; i++) { if (f(s)) return copy(s); s = step(s, watch); } return null; };

// ── 變舊
const enter = seed => { let s = copy(mk(1, seed)); for (const o of s.node.o) o.story = 'lanke'; return to(all(s, { type: 'vote', i: 0 }), s => s.node.type === 'watch'); };
const G = Object.keys(C.EQUIP).filter(k => !C.EQUIP[k].own), of = k => G.filter(id => C.EQUIP[id].k === k), KS = Object.keys(C.SLOTS);
{ const w = enter(5); ok('走到看棋', !!w); let bad = 0, two = 0; const bare = s => { const p = s.players.find(p => p.id === 'p0'); for (const k of KS) p[k] = null; delete p.ag; return p; };
  for (let g = 0; g < 40; g++) { const s = copy(w); s.rng += g * 977; const p = bare(s); p.hand = of('hand')[0]; p.ag = { charm: { id: of('charm')[0] } }; p.charm = of('charm')[1]; const t = all(s, { type: 'vote', i: 2 }), q = t.players.find(p => p.id === 'p0'); if (q.ag.charm.id !== of('charm')[0] || q.charm !== of('charm')[1]) bad++; if (q.ag.hand) two++; }
  ok('同一格已有變舊的：四十次都不再抽中，第一件仍在', !bad && two === 40, [bad, two]);
  const s = copy(w), p = bare(s); p.self = 9; p.ag = { charm: { id: of('charm')[0] } }; p.charm = of('charm')[1]; const t = all(s, { type: 'vote', i: 2 }), q = t.players.find(p => p.id === 'p0'); ok('沒有別的格可抽：自我 −2，兩件都在', q.self === 7 && q.charm === of('charm')[1] && q.ag.charm.id === of('charm')[0] && t.node.fx.some(f => f.includes('自我 −2')), [q, t.node.fx]);
  const end = to(t, s => s.node.type === 'layer'), z = end && end.players.find(p => p.id === 'p0'), n = C.EQUIP[of('charm')[0]].n; ok('離開之後：第一件有交代，同一格的第二件仍在', z && !z.ag && z.charm === of('charm')[1] && JSON.stringify([end.node, end.heldF, end.held]).includes(`「${n}」變回原樣`), z && [z.charm, z.ag, end.node.fx, end.heldF]); }

// ── 兩稿之間
const door = s => s.node.type === 'door' && s.layer > 0;
for (const n of [1, 3]) { let seen = 0, late = 0, twice = 0, kinds = {}, noDoor = 0;
  for (let g = 0; g < 24; g++) { let s = to(mk(n, g * 31 + 7), s => s.layer === 1 + g % 4 && s.phase === 'pick' && s.node.kind === 'skill'); if (!s) continue; const v = s.players.filter(p => !p.ai), p = v[v.length - 1]; if (n > 1) { p.down = true; p.hp = 0; } else { const m = s.players.find(p => p.ai); if (!m) continue; m.down = true; m.hp = 0; }
    let hits = 0, up = null, L = s.layer; for (let i = 0; i < 60 && s.layer === L && s.phase !== 'end'; i++) { const rs = (s.node.rs || []).filter(x => x.includes('重新釘回')); if (rs.length) { hits++; kinds[s.node.type] = 1; } if (up === null && !s.players.some(p => p.down)) up = hits; if (door(s) && !hits) noDoor++; s = step(s); }
    if (s.phase === 'end' || up === null) continue; seen++; if (!up) late++; if (hits !== 1 || (s.node.fx || []).some(f => f.includes('重新釘回'))) twice++; }
  ok(`${n} 人：站起來的同一頁便寫出來，選門之前看得見，只寫一次`, seen > 8 && !late && !twice && !noDoor, { seen, late, twice, noDoor, kinds }); ok(`${n} 人：有個人劇情和沒有的都試過`, kinds.door && Object.keys(kinds).length > 1, kinds); }
// 舊存檔：v0.62 停在個人劇情，句子仍在 s.risen
{ let s = null; for (let g = 0; g < 40 && !s; g++) s = to(mk(1, g * 13 + 3), s => !!s.then && s.phase === 'vote'); ok('找到停在兩稿之間的一頁', !!s); s = copy(s); s.ver = 44; s.v0 = 1; s.risen = { out: ['名0被重新釘回書中，生命與自我上限 −1'], back: '她回來了。' }; const u = E.upgrade ? E.upgrade(copy(s)) || s : s; const d = to(u, door); ok('舊存檔：句子在選門那頁補上，之後不再重複', d && d.node.rs && d.node.rs.length === 1 && d.node.pre.includes('她回來了') && !d.risen, d && d.node); const l = to(d, s => s.node.type === 'layer'); ok('照樣翻到下一稿', l && !(l.node.fx || []).some(f => f.includes('重新釘回')) && l.layer === d.layer + 1); }
