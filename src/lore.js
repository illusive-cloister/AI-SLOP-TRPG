// 九個故事各自的現象。規矩只寫在這裡和製作筆記，不可寫進畫面、說明、更新紀錄或 README；數字有變，便必定有一句話。
// 句子在 src/acts/more/ 各檔案的 RULE。H 是 engine.js 借給這裡用的工具。s.rl 只屬於這一稿；s.vo（寄存的聲音）和 s.ownL（自我上限）會跨到下一稿
import { RULE } from './acts.js';
import { STATS, STORIES } from './content.js';
const CN = ['', '一', '兩', '三', '四', '五', '六', '七', '八', '九', '十'], CN1 = ['', '一', '二', '三', '四', '五', '六', '七', '八'];
const EYE = 5, EYES = 3, VOICE = 10, FACE = 25, STEP = 5, STEPS = 2, THREAD = 5, STONE = 2, SEVEN0 = 3;
const SINK = [0, 1, 2, 3], SONG_SELF = [1, 2, 3];
export default H => {
  const inEvent = s => !!s.did && !!s.node && s.node.type === 'event', at = (s, k) => H.ruleOf(s) === k, rl = s => s.rl || (s.rl = {});
  const say = (s, k, g, m = {}) => H.fresh(s, k + '-' + g, RULE[k][g]).replace(/\{(名字|數|部位)\}/g, (_, x) => m[x]);
  const road = (nd, x) => { (nd.bits = nd.bits || []).push({ k: 'sign', x }); }, up = s => H.humans(s).filter(p => !p.down), nameOf = (s, id) => (s.players.find(p => p.id === id) || {}).name || '';
  const eyes = (s, p) => (at(s, 'snow') && (rl(s).ey || {})[p.id]) || 0, voice = s => (s.vo && s.players.some(p => p.id === s.vo.id) ? s.vo.id : '');
  // 下一次擲骰是第幾次：7 必定成功，8 必定失手
  const next7 = s => (at(s, 'seven') ? (rl(s).n ?? SEVEN0) + 1 : 0), forced = n => (n === 7 ? 100 : n === 8 ? 0 : null);
  function count7(s) { const r = rl(s), n = next7(s); r.n = n >= 8 ? 0 : n; return say(s, 'seven', n === 7 ? 'luck' : n === 8 ? 'bad' : 'count', { 數: CN1[n] }); }
  const eye = (s, p, d) => { const e = rl(s).ey || (rl(s).ey = {}), b = e[p.id] || 0, n = Math.max(0, Math.min(EYES, b + d)); if (n) e[p.id] = n; else delete e[p.id]; return n - b; };
  const wound = (s, p, n) => { const d = Math.min(n, p.self - 1); if (d > 0) p.self -= d; return Math.max(0, d); };
  return {
    eyes, voice, next7, forced, count7, eye,
    // 成功率：回傳 { add } 或 { set }
    chance(s, p, st) {
      if (s.phase === 'combat') return null; const v = voice(s); if (inEvent(s)) { const f = forced(next7(s)); if (f !== null) return { set: f }; }
      if (v === p.id && st === 'cha') return { set: 5 };
      return { add: eyes(s, p) * EYE + (v === p.id ? VOICE : 0) + (inEvent(s) && s.node.fc && s.node.fc.by ? FACE : 0) };
    },
    // 不能擲這一項的人
    mute: (s, st) => (st === 'cha' && s.phase !== 'combat' ? voice(s) : ''),
    hpOff: (s, p) => (at(s, 'perseus') ? ((rl(s).lk || {})[p.id] || 0) * STONE : 0),
    selfUp: s => (s.ownL && s.layer <= s.ownL ? 2 : 0),
    // 眼裡有鏡的人不能回復自我
    cold(s, p) { if (!eyes(s, p)) return false; if (!rl(s).cd) { rl(s).cd = 1; s.held = [s.held, say(s, 'snow', 'cold', { 名字: p.name })].filter(Boolean).join('\n\n'); } return true; },
    foe: (s, id) => (at(s, 'hood') && s.act === H.acts(s).length - 1 && id === STORIES.hood.enemy ? 1 + 0.1 * (rl(s).step || 0) : 1),
    // 離開大路。託付也算
    detour(s) { const r = rl(s); if (at(s, 'hood')) { r.off = 1; r.sw = 1; r.step = Math.min(STEPS, (r.step || 0) + 1); } if (at(s, 'maze')) { r.th = Math.max(0, (r.th ?? THREAD) - 1); r.sp = 1; } },
    // 走進下一幕之前先發生的事。回傳 true 便是開了另一頁
    before(s, now) {
      const r = rl(s);
      if (at(s, 'maze') && s.act && (r.th ?? THREAD) < 1 && (r.bull || 0) < 2) { r.bull = (r.bull || 0) + 1; H.openCombat(s, STORIES.maze.enemy, now); s.node.x = say(s, 'maze', 'lost') + '\n\n' + s.node.x; return true; }
      if (at(s, 'sirens')) {
        const x = say(s, 'sirens', 'song'); r.wx = r.wx ?? 2; const o = RULE.sirens.o; if (r.wx < 1) { hear(s, now, x + '\n\n' + say(s, 'sirens', 'gone')); return true; }
        H.openVote(s, H.seen(s, { type: 'song', n: '水面上的歌', x, o: [{ t: o.plug, d: `還有${CN[r.wx]}塊蠟` }, { t: o.hear, d: '' }] }, 'any'), now); return true;
      }
      return false;
    },
    song(s, i, how, now) { if (i === 1) return hear(s, now, '', how); rl(s).wx--; H.showResult(s, { type: 'result', n: s.node.n, chose: s.node.o[0].t, how, x: say(s, 'sirens', 'plug'), fx: [`蠟還有${rl(s).wx ? CN[rl(s).wx] + '塊' : '……沒有了'}`], from: 'song' }, now); s.next = { go: 'after' }; },
    // 每一幕開頭
    lead(s, node, A) {
      const r = rl(s), last = s.act === A.acts.length - 1, k = H.ruleOf(s), pre = (g, m) => { node.pre = say(s, k, g, m); };
      if (k === 'hood' && s.act) { if (last && r.step) { pre('late'); node.rm = { all: -STEP * r.step }; } else if (r.sw) pre('step'); else if (!r.step) pre('ahead'); r.sw = 0; }
      if (k === 'maze') { const n = r.th ?? THREAD; if (n > 0) pre(n > 2 ? 'long' : 'short'); if (r.sp) { node.pre = [say(s, k, 'spend'), node.pre].filter(Boolean).join('\n\n'); r.sp = 0; } }
      if (k === 'bird' && !s.act) { const p = up(s).filter(p => p.sk > 0); if (p.length) { const q = H.pick(s, p); pre('know', { 數: q.sk > 10 ? `${q.sk} 粒` : CN[q.sk] + '粒' }); } }
      if (k === 'snow') { const ps = s.players.filter(p => eyes(s, p) && !p.down); if (ps.length) pre('lens', { 名字: H.pick(s, ps).name }); }
      if (k === 'mermaid' && voice(s) && s.act) pre('quiet', { 名字: nameOf(s, voice(s)) });
      if (k === 'perseus') { pre('hide'); node.hid = 1; }
      if (k === 'skin') { if (last && (r.fn || 0) > 2) { pre('strange', { 名字: nameOf(s, r.fb) }); } node.fc = { x: say(s, k, 'offer') }; }
      if (k === 'seven') pre('open', { 數: CN[r.n ?? SEVEN0] || '零' });
    },
    // 這一幕不會出現專屬做法的人
    gone: s => (at(s, 'skin') && s.act === H.acts(s).length - 1 && (rl(s).fn || 0) > 2 ? rl(s).fb : ''),
    // 一幕的結果。rolls 是 [[角色, 擲骰], …]，good 是做成了
    done(s, o, rolls, good, actor, res) {
      const k = H.ruleOf(s), r = rl(s); if (!k) return;
      if (k === 'maze' && rolls.some(x => !x[1].good) && (r.th ?? THREAD) > 0) { r.th = (r.th ?? THREAD) - 1; road(res, say(s, k, 'spend')); }
      if (k === 'snow' && actor && good && (o.tend === 'r' || o.tend === 'm') && !o.gw && !o.past) { const d = eye(s, actor, o.tend === 'r' ? 1 : -1); if (d) road(res, say(s, k, d > 0 ? 'in' : 'melt', { 名字: actor.name })); }
      if (k === 'seven' && rolls.length) road(res, count7(s));
      if (k === 'bird') res.sk = { x: say(s, k, 'ask'), d: {} };
      if (k === 'mermaid' && s.act < 2 && !voice(s)) res.vo = { x: say(s, k, 'offer') };
    },
    // 擲骰之前：借來的臉由擲骰的人付
    pay(s, p, res) { const f = s.node.fc; if (!f || !f.by) return; const d = wound(s, p, 2), r = rl(s); r.fn = (r.fn || 0) + 1; r.fb = p.id; res.x = say(s, 'skin', 'wear', { 名字: p.name }); if (d) res.fx = `${p.name} 自我 −${d}`; },
    // 各人自己的動作，不算投票
    act(s, p, a) {
      const nd = s.node, r = rl(s); if (!p || p.down || p.away || !nd) return false;
      if (a.op === 'sink') { if (s.phase !== 'result' || !nd.sk || nd.sk.d[p.id] || s.ready[p.id] || !SINK.includes(a.n) || H.inkOf(s, p) < a.n) return false; if (a.n) { H.payInk(s, p, a.n); H.spend(p, a.n); r.si = { ...r.si, [p.id]: ((r.si || {})[p.id] || 0) + a.n }; p.sk = Math.min(99999, (p.sk || 0) + a.n); } nd.sk.d[p.id] = { n: a.n, x: say(s, 'bird', a.n ? 'sink' : 'keep') }; return true; }
      if (a.op === 'voice') { if (s.phase !== 'result' || !nd.vo || nd.vo.by || voice(s)) return false; s.vo = { id: p.id, L: s.layer }; nd.vo.by = p.id; nd.vo.y = say(s, 'mermaid', 'give', { 名字: p.name }); return true; }
      if (a.op === 'look') { const n = (r.lk || {})[p.id] || 0; if (s.phase !== 'vote' || !nd.hid || nd.lk || n > 1) return false; r.lk = { ...r.lk, [p.id]: n + 1 }; const part = H.fresh(s, 'perseus-part', RULE.perseus.part); H.clampAll(s); nd.lk = { id: p.id, x: say(s, 'perseus', 'look', { 名字: p.name }), y: say(s, 'perseus', 'stone', { 名字: p.name, 部位: part }) }; return true; }
      if (a.op === 'face') { if (s.phase !== 'vote' || !nd.fc || !nd.o.some(o => o.st)) return false; if (nd.fc.by) delete nd.fc.by; else nd.fc.by = p.id; return true; }
      return false;
    },
    // 走到結尾。回傳多出的一句
    end(s, A, fx) {
      const k = H.ruleOf(s), r = rl(s), out = []; if (k !== 'mermaid' && s.vo) { out.push(say(s, 'mermaid', 'back', { 名字: nameOf(s, s.vo.id) })); delete s.vo; } // 帶着上一個故事欠下的聲音走到這裡
      if (k === 'hood' && !r.off) { s.loot = 1; fx.push('發現了裝備，每人可以挑一件'); out.push(say(s, k, 'won')); }
      if (k === 'maze' && (r.th ?? THREAD) > 0) { if ((r.th ?? THREAD) > 3) H.gainRelic(s, fx); else fx.push(H.inkNote(s, H.gainInk(s, 5))); out.push(say(s, k, 'gain')); }
      if (k === 'bird') { const ps = s.players.filter(p => (r.si || {})[p.id]); for (const p of ps) { const b = H.maxSelf(s, p), g = H.grow(p, 'wil', r.si[p.id] > 5 ? 4 : 2); if (!p.down) p.self += H.maxSelf(s, p) - b; if (g) fx.push(`${p.name} ${STATS.wil} +${g}`); } out.push(say(s, k, ps.length ? 'grow' : 'none')); }
      if (k === 'snow') { const ps = s.players.filter(p => eyes(s, p)); delete r.ey; if (!ps.length) { for (const p of H.standing(s)) H.heal(s, p, 'self', 3); fx.push('全隊 自我 +3', H.inkNote(s, H.gainInk(s, 5))); out.push(say(s, k, 'clear')); } else for (const p of ps) { fx.push(`${p.name}：${H.inkNote(s, s.purse && !p.ai ? H.ownInk(s, p, 6) : H.gainInk(s, 6))}`); if (p === ps[0]) out.push(say(s, k, 'still', { 名字: ps.map(p => p.name).join('、') })); } }
      if (k === 'mermaid') { const p = s.players.find(p => p.id === voice(s)); if (!p) out.push(say(s, k, 'kept')); else { const g = s.vo.L === s.layer ? H.grow(p, 'cha', 3) : 0; if (g) fx.push(`${p.name} ${STATS.cha} +${g}`); out.push(say(s, k, 'back', { 名字: p.name })); } delete s.vo; }
      if (k === 'perseus') { const ps = s.players.filter(p => (r.lk || {})[p.id]); delete r.lk; if (!ps.length) { s.loot = 1; fx.push('發現了裝備，每人可以挑一件'); out.push(say(s, k, 'whole')); } else { for (const p of ps) { const g = H.grow(p, 'str', 2); if (g) fx.push(`${p.name} ${STATS.str} +${g}`); } out.push(say(s, k, 'crack', { 名字: ps.map(p => p.name).join('、') })); } }
      if (k === 'skin') { if (r.fn) out.push(say(s, k, 'off', { 名字: nameOf(s, r.fb) })); else { s.ownL = s.layer + 1; for (const p of H.standing(s)) p.self += 2; fx.push('全隊 自我上限 +2，到下一稿完結為止'); out.push(say(s, k, 'own')); } }
      if (k === 'sirens') out.push(say(s, k, 'end'));
      return out.join('\n\n');
    }
  };
  // 聽歌：愈後的一段，得到的愈多，付出的也愈多。不會令人倒下
  function hear(s, now, x, how) {
    const fx = [], i = Math.min(2, s.act), ps = H.standing(s), chose = x ? null : s.node.o[1].t; rl(s).heard = 1; s.loot = 0;
    for (const p of ps) wound(s, p, SONG_SELF[i]); fx.push(`全隊 自我 −${SONG_SELF[i]}`);
    if (!i) fx.push(H.inkNote(s, H.gainInk(s, 4))); else if (i === 1) { s.loot = 1; fx.push('發現了裝備，每人可以挑一件'); } else H.gainRelic(s, fx);
    s.next = { go: 'after' }; H.showResult(s, { type: 'result', n: '水面上的歌', ...(chose ? { chose, how } : {}), x: [x, say(s, 'sirens', 'hear')].filter(Boolean).join('\n\n'), fx, from: 'song' }, now);
  }
};
