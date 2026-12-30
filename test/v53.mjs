// 專屬做法的判定要照抄到選項上；專屬做法不可交給玩家選不到的特質；用上以前的改寫時，舊正文仍在
import * as E from '../src/engine.js'; import { TRAITS, SKILLS } from '../src/content.js'; import { WAYS } from '../src/ways.js'; import { ACTS } from '../src/acts.js'; import { EDITS } from '../src/words.js';
const ok = (n, x) => { console.log(x ? '✓' : '✗', n); if (!x) process.exitCode = 1; }, copy = x => JSON.parse(JSON.stringify(x));
const ids = Object.values(ACTS).flatMap(A => A.acts.map(a => a.id)), list = ids.flatMap(id => (WAYS[id] || []).map(w => ({ id, w })));
ok('專屬做法的特質和技能，玩家都選得到', list.every(({ w }) => w.c.split('|').every(c => { const [k, a] = c.split(':'); return k === 'trait' ? TRAITS[a] && !TRAITS[a].own : k !== 'skill' || !!SKILLS[a]; })));
const rolls = list.filter(x => x.w.st); ok(`要判定的專屬做法有成功和失手兩種結果（${rolls.length} 個）`, rolls.length === 12 && rolls.every(({ w }) => w.no && w.nof && w.mod !== undefined));

/* ---------- 走進這三個故事 ---------- */
const st = { str: 30, dex: 30, int: 30, wil: 30, cha: 30 };
const start = (n, seed, ch) => { let s = E.newRoom({ code: n === 1 ? E.SOLO : 'ABCDE', seed, host: 'p0', settings: { diff: 1, tutorial: false, intro: false, timer: 60 } }); for (let i = 0; i < n; i++) s = E.reduce(s, { type: 'join', id: 'p' + i, char: { name: '名' + i, stats: st, trait: ch.trait, persona: 'hot', skill: ch.skill, look: { height: 'tall', hair: 'white', build: 'broad' } }, now: 1 }); return E.reduce(s, { type: 'start', id: 'p0', now: 1 }); };
const all = (s, a) => { const pid = s.pid; for (const p of s.players.filter(p => !p.ai && !p.away)) if (s.pid === pid) s = E.reduce(s, { ...a, id: p.id, now: 50 }) || s; return s; };
const enter = (k, n = 1, seed = 5, set) => { let s = copy(start(n, seed, set)); for (let i = 0; i < 9 && s.node.type !== 'door'; i++) s = all(s, s.phase === 'vote' ? { type: 'vote', i: 0 } : s.phase === 'combat' ? (s = copy(s), s.node.hp = 1, { type: 'act', act: 'hit' }) : { type: 'ready' }); s = copy(s); for (const o of s.node.o) o.story = k; s = all(s, { type: 'vote', i: 0 }); while (['layer', 'errand'].includes(s.node.type)) s = all(s, s.phase === 'vote' ? { type: 'vote', i: 0 } : { type: 'ready' }); return s; };
const calm = nd => Math.max(0, nd.o.findIndex(o => !o.st && !(o.okf || {}).prog && !o.fl));
const go = (s, stop, pick = nd => (nd.type === 'path' ? Math.max(0, nd.o.findIndex(o => ['event', 'coda'].includes(o.to))) : calm(nd))) => { for (let c = 0; c < 200 && s.phase !== 'end' && !stop(s); c++) { s = copy(s); for (const p of s.players) if (!p.down) { p.hp = Math.max(p.hp, 12); p.self = Math.max(p.self, 12); } if (s.phase === 'combat') s.node.hp = 1; const t = all(s, s.phase === 'vote' ? { type: 'vote', i: pick(s.node) } : s.phase === 'pick' ? s.node.kind === 'node' ? { type: 'node', op: 'leave' } : { type: 'pick', i: 9 } : s.phase === 'combat' ? { type: 'act', act: 'hit' } : { type: 'ready' }); if (t === s) throw Error('停住 ' + s.phase + s.node.type); s = t; } return s; };
const seen = new Set(), bad = [];
for (let g = 0; g < 360; g++) {
  const k = ['skin', 'snow', 'maze'][g % 3]; const s = enter(k, 1, g * 97 + 5, { trait: ['courier', 'mapper', 'bard'][(g / 3 | 0) % 3], skill: ['heavy', 'taunt', 'wish'][(g / 9 | 0) % 3] });
  go(s, x => x.layer > 1 || x.node.type === 'coda', nd => {
    if (nd.type === 'path') return Math.max(0, nd.o.findIndex(o => ['event', 'coda'].includes(o.to)));
    const j = nd.type === 'event' ? nd.o.findIndex(o => o.who && o.by) : -1; if (j < 0) return calm(nd);
    const o = nd.o[j], w = (WAYS[nd.id] || []).find(w => w.st && w.t.slice(0, 4) === o.t.slice(0, 4)); if (!w) { if (o.st || o.no) bad.push(nd.id + ' 多了判定'); return calm(nd); }
    seen.add(nd.id); if (o.st !== w.st || o.mod !== w.mod || !o.no || !o.nof || /[{}]|undefined/.test(o.ok + o.no)) bad.push(nd.id + o.t); return j;
  });
}
ok(`三幕的專屬做法照樣擲骰，其他幕照舊不用（${[...seen].join('、')}）${bad.slice(0, 3).join()}`, seen.size === 3 && !bad.length);
ok('每個可以改的字都留着改後的詞和正文，以前的改寫重遇時仍有得看', ids.every(id => Object.values(EDITS[id].to).every(e => e.a && e.ok && e.fx)));
