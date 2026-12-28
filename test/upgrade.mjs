// 舊存檔測試：用第一版的程式玩到不同位置，轉成新版後必須能玩到結束。
// 先取出第一版：mkdir /tmp/old；git show 349a455:src/engine.js > /tmp/old/engine.mjs；git show 349a455:src/content.js > /tmp/old/content.js；echo '{"type":"module"}' > /tmp/old/package.json
import * as O from '/tmp/old/engine.mjs'; import * as N from '../src/engine.js';
let seen = {}, cnt = 0, r = 7; const R = m => { r = (Math.imul(r, 1103515245) + 12345) & 0x7fffffff; return (r >> 8) % m; }, KS = ['str', 'dex', 'int', 'wil', 'cha'];
const step = (E, s, now) => { const V = E === N, pid = s.pid; for (const p of s.players.filter(p => !p.ai && !p.away)) { if (s.pid !== pid) break; const nd = s.node; let a;
  if (s.phase === 'vote') a = { type: 'vote', i: nd.type === 'cross' ? 0 : R(nd.o.length) }; else if (s.phase === 'combat') { if (V && !N.awaited(s).some(q => q.id === p.id)) continue; a = { type: 'act', act: p.down ? (V ? 'whisper' : 'str') : V ? 'hit' : KS[R(5)] }; } else if (s.phase === 'pick') a = { type: 'pick', i: 0 }; else a = { type: 'ready' };
  const t = E.reduce(s, { ...a, id: p.id, now }); if (t) s = JSON.parse(JSON.stringify(t)); } return s; };
for (let g = 0; g < 150; g++) { const n = 1 + g % 4; let s = O.newRoom({ code: 'T', seed: g * 977, host: 'p0', settings: { diff: 1 + g % 3, tutorial: g % 2 === 0 } }), now = 1000;
  for (let i = 0; i < n; i++) s = O.reduce(s, { type: 'join', id: 'p' + i, now, char: { name: 'P' + i, color: i, stats: { str: 75, dex: 50, int: 50, wil: 50, cha: 25 }, trait: 'gambler', persona: 'hot' } });
  const test = o => { let s = N.upgrade(o, now); if (!s || s.ver !== N.VER) throw Error('不能轉換'); if (/undefined|NaN|null,null/.test(JSON.stringify(s.players))) throw Error('壞資料'); const k = o.phase + '/' + (o.node?.type || '') + ' → ' + s.phase + '/' + (s.node?.type || ''); seen[k] = (seen[k] || 0) + 1; cnt++; if (s.layer > 5) throw Error('層數'); if (s.phase === 'lobby') s = N.reduce(s, { type: 'start', id: s.host, now }); let c = 0; while (s.phase !== 'end') { const b = JSON.stringify(s); s = step(N, s, ++now); if (JSON.stringify(s) === b || ++c > 3000) throw Error('卡住 ' + k + s.phase); } };
  test(s); s = O.reduce(s, { type: 'start', id: 'p0', now }); let c = 0; while (c++ < 900) { if (R(6) === 0 || s.phase === 'end' || s.node.type === 'epilogue' || s.next?.go === 'win') test(s); if (s.phase === 'end') break; s = step(O, s, ++now); } }
console.log(cnt, '個舊存檔全部可以繼續'); console.log(seen);
