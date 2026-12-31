// 九個故事各自的現象。規矩只寫在這裡和製作筆記，不可寫進畫面、說明、更新紀錄或 README；數字有變，便必定有一句話。
// 句子在 src/acts/more/ 各檔案的 RULE。H 是 engine.js 借給這裡用的工具。s.rl 只屬於這一稿；s.vo（寄存的聲音）和 s.ownL（自我上限）會跨到下一稿
import { RULE } from './acts.js';
import { STATS, STORIES } from './content.js'; import { setCount } from './sets.js';
const CN = ['', '一', '兩', '三', '四', '五', '六', '七', '八', '九', '十'], CN1 = ['', '一', '二', '三', '四', '五', '六', '七', '八'];
const EYE = 5, EYES = 3, VOICE = 10, FACE = 25, STEP = 5, STEPS = 2, THREAD = 5, STONE = 2, SEVEN0 = 3;
const SINK = [0, 1, 2, 3], SONG_SELF = [1, 2, 3];
export default H => {
  const inEvent = s => !!s.did && !!s.node && s.node.type === 'event', at = (s, k) => H.ruleOf(s) === k, rl = s => s.rl || (s.rl = {});
  const say = (s, k, g, m = {}) => H.fresh(s, k + '-' + g, RULE[k][g]).replace(/\{(名字|數|部位)\}/g, (_, x) => m[x]);
  // 白話寫明得失：已經發生了的才寫，未發生的一概不提。選擇的一頁放進 pf，結果的一頁放進 fx
  const told = (nd, x) => { (nd.pf = nd.pf || []).push(x); }, gone8 = n => (n === 7 ? '擲骰次數數到七：這一次必定成功' : n === 0 ? '擲骰次數數到八：這一次必定失手，之後由頭數起' : `擲骰次數：數到${CN1[n]}`), ahead = r => `最後一幕全部判定 −${STEP * r.step}，狼的生命 +${10 * r.step}%`;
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
    cold(s, p) { if (!eyes(s, p)) return false; if (!rl(s).cd) { rl(s).cd = 1; s.held = [s.held, say(s, 'snow', 'cold', { 名字: p.name })].filter(Boolean).join('\n\n'); } s.heldF = [...(s.heldF || []), `${p.name}眼裡有鏡，自我沒有恢復`]; return true; },
    // 影響這一次判定的原因，寫在選項旁邊
    why(s, p, st) {
      const v = voice(s), out = [], f = inEvent(s) ? forced(next7(s)) : null; if (f !== null) return [f ? '數到七，必定成功' : '數到八，必定失手'];
      if (v && st === 'cha') out.push(v === p.id ? '聲音不在身邊，只剩 5%' : `${nameOf(s, v)}沒有聲音，由別人代擲`); else if (v === p.id) out.push(`以聲音換來的腳步 +${VOICE}`);
      if (v === p.id && st === 'cha') return out; if (eyes(s, p)) out.push(`眼裡有鏡 +${eyes(s, p) * EYE}`); if (inEvent(s) && s.node.fc && s.node.fc.by) out.push(`借來的臉 +${FACE}`); return out;
    },
    // 仍然生效的效果：[名稱, 內容]
    status(s) {
      const out = [], v = voice(s), k = H.ruleOf(s), r = rl(s), add = (n, d) => out.push([n, d]);
      if (v) add('沒有聲音', `${nameOf(s, v)}的魅力判定${s.players.some(p => p.id !== v && !p.down) ? '由同伴代擲' : '只剩 5%'}，其他判定 +${VOICE}（戰鬥除外）。走到故事的盡頭便會取回。`);
      if (s.ownL && s.layer <= s.ownL) add('認得自己的臉', '全隊自我上限 +2，到' + (s.layer === s.ownL ? '這一稿' : '下一稿') + '完結為止。');
      if (k === 'snow') for (const p of s.players) if (eyes(s, p)) add('眼裡有鏡', `${p.name}的判定 +${eyes(s, p) * EYE}（戰鬥除外），但自我不能恢復。走完這個故事便會好。`);
      if (k === 'perseus') for (const p of s.players) if ((r.lk || {})[p.id]) add('身上有石頭', `${p.name}的生命上限 −${r.lk[p.id] * STONE}，走完這個故事便會好。`);
      if (k === 'hood' && r.step) add(`狼領先${CN[r.step]}步`, ahead(r) + '。'); if (k === 'maze' && r.th !== undefined && r.th < THREAD) add('線團', r.th ? `還有${CN[r.th]}段。` : '已經用完。');
      if (k === 'seven' && r.n !== undefined) add('擲骰次數', r.n ? `數到${CN1[r.n]}。` : '由頭數起。'); if (k === 'sirens' && r.wx !== undefined) add('蠟', r.wx ? `還有${CN[r.wx]}塊。` : '已經用完。');
      if (k === 'skin' && r.fn) add('借過的臉', `一共借了 ${r.fn} 次。`); if (k === 'bird') for (const p of s.players) if ((r.si || {})[p.id]) add('投進海裡的墨', `${p.name}一共投了 ${r.si[p.id]} 滴。`); return out;
    },
    foe: (s, id) => (at(s, 'hood') && s.act === H.acts(s).length - 1 && id === STORIES.hood.enemy ? 1 + 0.1 * (rl(s).step || 0) : 1),
    // 離開大路。託付也算
    detour(s) { const r = rl(s); if (at(s, 'hood')) { r.off = 1; r.sw = 1; r.step = Math.min(STEPS, (r.step || 0) + 1); } if (at(s, 'maze')) { r.th = Math.max(0, (r.th ?? THREAD) - 1); r.sp = 1; } },
    // 走進下一幕之前先發生的事。回傳 true 便是開了另一頁
    before(s, now) {
      const r = rl(s);
      if (at(s, 'maze') && s.act && (r.th ?? THREAD) < 1 && (r.bull || 0) < 2) { r.bull = (r.bull || 0) + 1; H.openCombat(s, STORIES.maze.enemy, now); s.node.x = say(s, 'maze', 'lost') + '\n\n' + s.node.x + '\n\n線團用完了，迷宮的主人追了上來。'; return true; }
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
      // kind 是共用的現象，新故事直接在 RULE 寫。worn：旁人按隊中穿這一套最多的人反應；曾經說過真話的，後兩幕多一句
      if ((RULE[k] || {}).kind === 'worn') { const p = up(s).slice().sort((a, b) => setCount(b, k) - setCount(a, k))[0], n = p ? setCount(p, k) : 0; if (p) pre(n > 2 ? 'bow' : n ? 'peek' : 'plain', { 名字: p.name }); if (p && s.act > 1 && s.marks.includes('truth')) node.pre = [node.pre, say(s, k, 'truth', { 名字: p.name })].filter(Boolean).join('\n\n'); }
      if (k === 'hood' && s.act) { if (last && r.step) { pre('late'); node.rm = { all: -STEP * r.step }; told(node, `狼先到了：這一幕全部判定 −${STEP * r.step}，狼的生命 +${10 * r.step}%`); } else if (r.sw && r.step) { pre('step'); told(node, `繞了路，狼領先${CN[r.step]}步：${ahead(r)}`); } else if (!r.step) pre('ahead'); r.sw = 0; }
      if (k === 'maze') { const n = r.th ?? THREAD; if (n > 0) pre(n > 2 ? 'long' : 'short'); if (r.sp) { node.pre = [say(s, k, 'spend'), node.pre].filter(Boolean).join('\n\n'); r.sp = 0; told(node, n ? `繞了路，線團短了一段，還有${CN[n]}段` : '繞了路，線團用完了'); } }
      if (k === 'bird' && !s.act) { const p = up(s).filter(p => p.sk > 0); if (p.length) { const q = H.pick(s, p); pre('know', { 數: q.sk > 10 ? `${q.sk} 粒` : CN[q.sk] + '粒' }); } }
      if (k === 'snow') { const ps = s.players.filter(p => eyes(s, p) && !p.down); if (ps.length) pre('lens', { 名字: H.pick(s, ps).name }); }
      if (k === 'mermaid' && voice(s) && s.act) pre('quiet', { 名字: nameOf(s, voice(s)) });
      if (k === 'perseus') { pre('hide'); node.hid = 1; }
      if (k === 'skin') { if (last && (r.fn || 0) > 2) { pre('strange', { 名字: nameOf(s, r.fb) }); told(node, `借臉滿三次：這一幕沒有人認得${nameOf(s, r.fb)}，不會出現專屬的做法`); } node.fc = { x: say(s, k, 'offer') }; }
      if (k === 'seven') pre('open', { 數: CN[r.n ?? SEVEN0] || '零' });
    },
    // 這一幕不會出現專屬做法的人
    gone: s => (at(s, 'skin') && s.act === H.acts(s).length - 1 && (rl(s).fn || 0) > 2 ? rl(s).fb : ''),
    // 一幕的結果。rolls 是 [[角色, 擲骰], …]，good 是做成了
    done(s, o, rolls, good, actor, res) {
      const k = H.ruleOf(s), r = rl(s); if (!k) return;
      if (k === 'maze' && rolls.some(x => !x[1].good) && (r.th ?? THREAD) > 0) { r.th = (r.th ?? THREAD) - 1; road(res, say(s, k, 'spend')); res.fx.push(r.th ? `失手了，線團短了一段，還有${CN[r.th]}段` : '失手了，線團用完了'); }
      if (k === 'snow' && actor && good && (o.tend === 'r' || o.tend === 'm') && !o.gw && !o.past) { const d = eye(s, actor, o.tend === 'r' ? 1 : -1); if (d) road(res, say(s, k, d > 0 ? 'in' : 'melt', { 名字: actor.name })); if (d) { const n = eyes(s, actor); res.fx.push(d > 0 ? `${actor.name}眼裡有鏡：判定共 +${n * EYE}，但自我不能恢復` : n ? `${actor.name}眼裡的鏡少了一片：判定加成減至 +${n * EYE}` : `${actor.name}眼裡的鏡化了：判定不再加，自我可以恢復`); } }
      if (k === 'seven' && rolls.length) { road(res, count7(s)); res.fx.push(gone8(r.n)); }
      if (k === 'bird') res.sk = { x: say(s, k, 'ask'), d: {} };
      if (k === 'mermaid' && s.act < 2 && !voice(s)) res.vo = { x: say(s, k, 'offer') };
    },
    // 擲骰之前：借來的臉由擲骰的人付
    pay(s, p, res) { const f = s.node.fc; if (!f || !f.by) return; const d = wound(s, p, 2), r = rl(s); r.fn = (r.fn || 0) + 1; r.fb = p.id; res.x = say(s, 'skin', 'wear', { 名字: p.name }); res.f = `借來的臉：這一次判定 +${FACE}`; res.fx = [d ? `${p.name} 自我 −${d}` : '', r.fn === 3 && s.act < H.acts(s).length - 1 ? `借臉滿三次：到了最後一幕，沒有人會認得${p.name}，不會出現專屬的做法` : ''].filter(Boolean).join('。'); },
    // 各人自己的動作，不算投票
    act(s, p, a) {
      const nd = s.node, r = rl(s); if (!p || p.down || p.away || !nd) return false;
      if (a.op === 'sink') { if (s.phase !== 'result' || !nd.sk || nd.sk.d[p.id] || s.ready[p.id] || !SINK.includes(a.n) || H.inkOf(s, p) < a.n) return false; if (a.n) { H.payInk(s, p, a.n); H.spend(p, a.n); r.si = { ...r.si, [p.id]: ((r.si || {})[p.id] || 0) + a.n }; p.sk = Math.min(99999, (p.sk || 0) + a.n); } nd.sk.d[p.id] = { n: a.n, x: say(s, 'bird', a.n ? 'sink' : 'keep') }; return true; }
      if (a.op === 'voice') { if (s.phase !== 'result' || !nd.vo || nd.vo.by || voice(s)) return false; s.vo = { id: p.id, L: s.layer }; nd.vo.by = p.id; nd.vo.y = say(s, 'mermaid', 'give', { 名字: p.name }); nd.vo.f = s.players.some(q => q !== p && !q.down) ? `之後的魅力判定，由同伴代${p.name}擲` : `沒有同伴可以代擲：${p.name}的魅力判定只剩 5%`; nd.vo.f = [nd.vo.f, `${p.name}的其他判定 +${VOICE}（戰鬥除外）`, '走到這個故事的盡頭便會取回聲音，那時魅力 +3']; return true; }
      if (a.op === 'look') { const n = (r.lk || {})[p.id] || 0; if (s.phase !== 'vote' || !nd.hid || nd.lk || n > 1) return false; r.lk = { ...r.lk, [p.id]: n + 1 }; const part = H.fresh(s, 'perseus-part', RULE.perseus.part); H.clampAll(s); nd.lk = { id: p.id, x: say(s, 'perseus', 'look', { 名字: p.name }), y: say(s, 'perseus', 'stone', { 名字: p.name, 部位: part }), f: [`${p.name} 生命上限 −${STONE}，走完這個故事便會好，那時力量 +2`, '這一幕的選項，全隊都看得清楚了'] }; return true; }
      if (a.op === 'face') { if (s.phase !== 'vote' || !nd.fc || !nd.o.some(o => o.st)) return false; if (nd.fc.by) delete nd.fc.by; else nd.fc.by = p.id; return true; }
      return false;
    },
    // 走到結尾。回傳多出的一句
    end(s, A, fx) {
      const k = H.ruleOf(s), r = rl(s), out = []; if (k !== 'mermaid' && s.vo) { out.push(say(s, 'mermaid', 'back', { 名字: nameOf(s, s.vo.id) })); fx.push(`${nameOf(s, s.vo.id)}取回聲音，判定回復平常`); delete s.vo; } // 帶着上一個故事欠下的聲音走到這裡
      if (k === 'hood' && !r.off) { s.loot = 1; fx.push('發現了裝備，每人可以挑一件'); out.push(say(s, k, 'won')); }
      if (k === 'maze' && (r.th ?? THREAD) > 0) { if ((r.th ?? THREAD) > 3) H.gainRelic(s, fx); else fx.push(H.inkNote(s, H.gainInk(s, 5))); out.push(say(s, k, 'gain')); }
      if (k === 'bird') { const ps = s.players.filter(p => (r.si || {})[p.id]); for (const p of ps) { const b = H.maxSelf(s, p), g = H.grow(p, 'wil', r.si[p.id] > 5 ? 4 : 2); if (!p.down) p.self += H.maxSelf(s, p) - b; if (g) fx.push(`${p.name} ${STATS.wil} +${g}`); } out.push(say(s, k, ps.length ? 'grow' : 'none')); }
      if (k === 'snow') { const ps = s.players.filter(p => eyes(s, p)); delete r.ey; if (!ps.length) { for (const p of H.standing(s)) H.heal(s, p, 'self', 3); fx.push('全隊 自我 +3', H.inkNote(s, H.gainInk(s, 5))); out.push(say(s, k, 'clear')); } else for (const p of ps) { fx.push(`${p.name}：${H.inkNote(s, s.purse && !p.ai ? H.ownInk(s, p, 6) : H.gainInk(s, 6))}`, `${p.name}眼裡的鏡掉了：判定不再加，自我可以恢復`); if (p === ps[0]) out.push(say(s, k, 'still', { 名字: ps.map(p => p.name).join('、') })); } }
      if (k === 'mermaid') { const p = s.players.find(p => p.id === voice(s)); if (!p) out.push(say(s, k, 'kept')); else { const g = s.vo.L === s.layer ? H.grow(p, 'cha', 3) : 0; if (g) fx.push(`${p.name} ${STATS.cha} +${g}`); fx.push(`${p.name}取回聲音，判定回復平常`); out.push(say(s, k, 'back', { 名字: p.name })); } delete s.vo; }
      if (k === 'perseus') { const ps = s.players.filter(p => (r.lk || {})[p.id]); delete r.lk; if (!ps.length) { s.loot = 1; fx.push('發現了裝備，每人可以挑一件'); out.push(say(s, k, 'whole')); } else { for (const p of ps) { const g = H.grow(p, 'str', 2); if (g) fx.push(`${p.name} ${STATS.str} +${g}`); fx.push(`${p.name}身上的石頭裂開，生命上限回復`); } out.push(say(s, k, 'crack', { 名字: ps.map(p => p.name).join('、') })); } }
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
