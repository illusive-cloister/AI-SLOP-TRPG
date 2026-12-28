// 覆蓋檢查：每個可捏的選項有多少句文字、多少個事件用到、一局平均被提到幾次。每次增加內容都要跑一次。
// 用法：node test/coverage.mjs [局數]。角色多了新欄位而沒有在這裡登記，會直接報錯；有選項從來沒有被提到，也會報錯。
import * as E from '../src/engine.js'; import * as C from '../src/content.js'; import * as Q from '../src/tales.js'; import * as O from '../src/origins.js';
const N = +process.argv[2] || 240, len = x => Object.values(x).flat().length, ev = f => C.EVENTS.filter(f).length;
// opts 選項；lines 句數；events 用到它的事件數；hit(node, p, s) 這一幕有沒有因為 p 的這個選項而出現文字
const KINDS = {
  trait: { n: '出身', opts: Object.keys(C.TRAITS), name: k => C.TRAITS[k].n, lines: k => O.GLANCE[k].length + Object.values(O.SEE).length + Object.values(O.WAY).filter(w => w[k]).length, events: k => ev(e => (O.WAY[e.id] || {})[k]), hit: (nd, p) => nd.see && nd.see.id === p.id },
  persona: { n: '性格', opts: Object.keys(C.PERSONAS), name: k => C.PERSONAS[k].n, lines: k => len(C.PERSONAS[k].l), events: () => '全部', hit: (nd, p) => (nd.say && nd.say.id === p.id) || (nd.feed || []).some(f => f.say && f.say.id === p.id) },
  skill: { n: '起始技能', opts: C.STARTERS, name: k => C.SKILLS[k].n, lines: k => (C.SKILLS[k].x ? 1 : 0), events: () => 0, soft: '只在戰鬥中使用，沒有劇情文字', hit: () => false },
  world: { n: '角色的世界', opts: Object.keys(Q.WORLDS), name: k => Q.WORLDS[k].n, get: p => p.tale.w, lines: k => ['x', 's', 'w'].filter(f => Q.WORLDS[k][f]).length, events: () => 0, hit: (nd, p) => nd.type === 'open' || (nd.type === 'tempt' && nd.t.includes(p.id)) },
  reason: { n: '走進去的原因', opts: Object.keys(Q.REASONS), name: k => Q.REASONS[k].n, get: p => p.tale.y, lines: k => Q.REASONS[k].clue.length + 1 + Q.REASONS[k].t.o.length + Q.REASONS[k].end.o.length, events: () => 1, hit: (nd, p) => nd.type === 'open' || nd.type === 'choice' || !!(nd.clue && nd.clue[p.id] !== undefined) || (nd.type === 'tempt' && nd.t.includes(p.id)) },
  facts: { n: '不會說錯的三件事', opts: ['filled'], name: () => '有填寫', get: () => 'filled', lines: () => 30, events: () => 0, hit: (nd, p) => nd.type === 'slip' && nd.who === p.id }
};
// 角色資料裡其他欄位：為甚麼不用檢查
const REST = { id: '編號', cid: '編號', name: '名字，各處都會用到', bio: '自由文字，只供隊友閱讀', color: '代表顏色，只用於頭像', stats: '能力', lines: '自訂台詞，與性格共用場合', tale: '見世界與原因' };
const char = i => { const o = {}; for (const [k, K] of Object.entries(KINDS)) o[k] = K.opts[i % K.opts.length]; return { name: '名' + i, bio: '', stats: { str: 40, dex: 40, int: 40, wil: 40, cha: 40 }, trait: o.trait, persona: o.persona, skill: o.skill, facts: ['甲', '乙'], tale: { w: o.world, y: o.reason, m: o.world === 'own' ? '關了燈' : '' } }; };
const INNER = ['learn', 'tick', 'cd', 'known', 'ed', 'op', 'q', 'ai', 'away', 'down', 'scar', 'hand', 'head', 'body', 'feet', 'charm', 'fresh', 'saved', 'hp', 'self', 'shaky', 'mis', 'tab', 'bare'];
const sum = {}, cnt = {}; let r = 7, miss = new Set(); const R = m => { r = (Math.imul(r, 1103515245) + 12345) & 0x7fffffff; return (r >> 8) % m; };
for (let g = 0; g < N; g++) { let s = E.newRoom({ code: E.SOLO, seed: g * 733 + 5, host: 'me', settings: { tutorial: false } }), now = 5, last = -1; s = E.reduce(s, { type: 'join', id: 'me', char: char(R(9999)), now: 1 }); s = E.reduce(s, { type: 'start', id: 'me', now: 2 });
  const me = () => s.players.find(p => p.id === 'me'), key = {}; for (const [k, K] of Object.entries(KINDS)) { const v = K.get ? K.get(me()) : me()[k]; key[k] = k + ':' + v; cnt[key[k]] = (cnt[key[k]] || 0) + 1; } for (const f of Object.keys(me())) if (!KINDS[f] && !REST[f] && !INNER.includes(f)) miss.add(f);
  while (s.phase !== 'end') { const nd = s.node; if (s.pid !== last) { last = s.pid; for (const [k, K] of Object.entries(KINDS)) if (K.hit(nd, me(), s)) sum[key[k]] = (sum[key[k]] || 0) + 1; }
    for (const p of s.players) if (!p.down) p.hp = Math.max(p.hp, 8); // 保證走得完，才量度得到整局
    const p = me(), a = s.phase === 'vote' ? { type: 'vote', i: nd.type === 'cross' ? 0 : R(nd.o.length) } : s.phase === 'combat' ? { type: 'act', act: p.down ? 'whisper' : 'hit' } : s.phase === 'pick' ? { type: 'pick', i: R(2) } : { type: 'ready' }; const t = E.reduce(s, { ...a, id: 'me', now: ++now }); if (!t) throw Error('卡住 ' + s.phase); s = t; } }
const zero = []; for (const [k, K] of Object.entries(KINDS)) { console.log(`\n${K.n}${K.soft ? `（${K.soft}）` : ''}`); for (const o of K.opts) { const id = k + ':' + o, avg = (sum[id] || 0) / (cnt[id] || 1); console.log(`  ${K.name(o).padEnd(8, '　')} 句數 ${String(K.lines(o)).padStart(3)}　專屬事件 ${K.events(o)}　每局提到 ${avg.toFixed(1)} 次`); if (!K.soft && !avg) zero.push(K.n + '：' + K.name(o)); } }
console.log(); if (miss.size) console.log('✗ 角色有未登記的欄位，請加入 KINDS 或 REST：', [...miss].join()); if (zero.length) console.log('✗ 從來沒有被提到：', zero.join('、')); if (!miss.size && !zero.length) console.log(`✓ 模擬 ${N} 局單人冒險，每個選項都有文字用到`); process.exitCode = miss.size || zero.length ? 1 : 0;
