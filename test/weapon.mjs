// 武器：沒有武器便是赤手空拳；拿起武器換成武器的招式；每次給一件武器兩件裝備；舊存檔手上的東西照樣可用
import * as E from '../src/engine.js'; import * as C from '../src/content.js';
import { T as TN, torn } from './torn.mjs';
const ok = (n, x) => { console.log(x ? '✓' : '✗', n); if (!x) process.exitCode = 1; };
const st = { str: 50, dex: 30, int: 30, wil: 25, cha: 15 }, W = Object.keys(C.EQUIP).filter(k => C.EQUIP[k].k === 'hand');
ok('每件武器都有不同的技能', W.length === new Set(W.map(k => C.EQUIP[k].sk)).size && W.every(k => C.SKILLS[C.EQUIP[k].sk]));
ok('其他裝備沒有戰鬥技能', Object.values(C.EQUIP).every(e => e.k === 'hand' || !e.sk));

let s = E.newRoom({ code: E.SOLO, seed: 5, host: 'a', settings: { intro: false, tutorial: false, timer: 0 } });
s = E.reduce(s, { type: 'join', id: 'a', now: 1, char: { name: '甲', stats: st, trait: 'watch', persona: 'hot', skill: 'heavy', bare: 'allin' } });
s = E.reduce(s, { type: 'start', id: 'a', now: 2 });
const me = s.players[0], hg = s.players[1];
ok('沒有武器只有基本攻擊，沒有重複的徒手招式', !E.skillsOf(me).includes('fist') && E.weaponSkill(me) == null && E.skillsOf(me).includes('hit'));
ok('內置角色仍可有自己的徒手招式', E.weaponSkill({ ...me, hand: null, bare: 'sever' }) === 'sever');
ok('玩家不能自訂徒手招式', me.bare === undefined);
ok('迴觀用自己的武器', E.weaponSkill(hg) === 'circle');
ok('拿起武器便換成武器的招式', W.every(k => { const a = E.skillsOf({ ...me, hand: k }); return a.includes(C.EQUIP[k].sk) && !a.includes('fist'); }));

let r = 9, seen = 0, bad = 0, shop = 0, drain = 0, know = 0;
const R = m => { r = (Math.imul(r, 1103515245) + 12345) & 0x7fffffff; return (r >> 8) % m; }, hands = o => o.filter(k => W.includes(k)).length;
for (let g = 0; g < 80; g++) {
  let q = structuredClone(s), now = 3, c = 0; q.rng = g * 9173; q.players[0].hand = ['knife', 'bone', null][g % 3]; q.ink = 40;
  while (q.phase !== 'end' && c++ < 2500) {
    const p = q.players[0], nd = q.node; let a = { type: 'ready' };
    if (!p.down) { p.hp = Math.max(p.hp, 8); p.self = Math.max(p.self, 9); }
    if (q.phase === 'vote') a = { type: 'vote', i: nd.type === 'cross' ? 0 : TN(nd, R(nd.o.length)) };
    else if (q.phase === 'combat') { const can = E.skillsOf(p).filter(k => (p.cd[k] || 0) <= nd.round), w = E.weaponSkill(p); a = { type: 'act', act: p.down ? 'whisper' : can.includes(w) ? w : 'hit' }; }
    else if (q.phase === 'pick') { if (nd.kind === 'equip') { seen++; if (nd.offers.a.length !== 3 || hands(nd.offers.a) !== 1 || nd.offers.a.includes(p.hand)) bad++; } a = { type: 'pick', i: nd.kind === 'equip' ? 9 : 0 }; }
    else if (q.phase === 'shop') { shop++; if (hands(nd.goods.map(x => x.id)) !== (q.next.go === 'growth' ? 2 : 1)) bad++; }
    const t = E.reduce(q, { ...a, id: 'a', now: ++now }); if (!t) throw Error('卡住 ' + q.phase + JSON.stringify(a));
    for (const f of t.node.feed || []) { if (f.sk === 'sever' && f.fx.some(x => x.includes('生命 +1'))) drain++; if (f.sk === 'knock' && f.fx.some(x => x.includes('弱點是'))) know++; }
    q = t;
  }
}
ok(`每次一件武器兩件裝備（戰利品 ${seen} 次，攤檔 ${shop} 次）`, seen > 50 && shop > 20 && !bad);
ok('新效果有作用', drain > 0 && know > 0);
