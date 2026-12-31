// 四種較危險的異變和三種侵蝕的規則。數值集中在 N，由模擬調校。文字在 muts-text.js 和 cors-text.js
// 只用在 v0.61 或之後走進的一稿；狀態放在 s.rl（只屬於這一稿）：
//   mo 已經解釋清楚不是那些人；ru 趕着收場已經出現過幾次、rc 上一次坐下來是第幾幕；sg 這一幕誰上場（空白是沒有人）、sa 已經問過第幾幕、si 下一幕不上場；wt 借來的天氣疊了幾層；db 每人欠多少
import { STAGE, STAGE_UI, RUSH_PICK, RUSH_N, YIELD } from './muts-text.js';
import { CORS_NEW } from './cors-text.js';
export const RISKY = ['mistake', 'rush', 'absent', 'weather'];
export const N = { rest: 3, price: 3, rushMax: 2, rushP: 0.6, rush: 8, rushCap: 24, stage: 10, stageInk: 3, stageHurt: 2, wt: 6, wtMax: 5, torn: 1, interest: 4, owed: 2 };
// 兩件事同時發生：次序與 RUSH_PICK 相同，左邊救人，右邊拿東西
const RUSH_FX = [[{ equip: 1, hpAll: -1 }, { ink: 7, selfAll: -2 }], [{ ink: 5 }, { selfAll: 1 }], [{ selfAll: 2 }, { hpAll: 2 }], [{ selfAll: 2 }, { equip: 1, selfAll: -1 }], [{ hpAll: 2 }, { relic: 1, ink: -6 }], [{ selfAll: 2 }, { ink: 6, selfAll: -2 }], [{ selfAll: 2 }, { relic: 1, selfAll: -3 }], [{ hpAll: 3 }, { equip: 1, selfAll: -2 }], [{ selfAll: 2 }, { ink: 6, selfAll: -2 }], [{ hpAll: 1, selfAll: 1 }, { hpAll: 3, selfAll: -2 }]];
const KN = { hp: '生命', self: '自我' };
export default ({ isNew, fresh, pick, rnd, humans, standing, inkOf, payInk, gainInk, inkNote, heal, hurt, maxSelf, openVote, openCombat, showResult, apply, hasCor, count, canShard, motifFor, checkWipe }) => {
  const on = (s, k) => isNew(s) && s.mut === k, cor = (s, k) => isNew(s) && hasCor(s, k), rl = s => s.rl || (s.rl = {}), boss = s => s.phase === 'combat' && s.node && s.node.boss;
  const fooled = s => on(s, 'mistake') && !rl(s).mo;
  const haste = s => (on(s, 'rush') ? Math.min(N.rushCap, Math.max(0, (s.act || 0) - (rl(s).rc || 0)) * N.rush) : 0), layers = s => (on(s, 'weather') ? (rl(s).wt ?? 1) : 0);
  const star = s => { const id = on(s, 'absent') && s.did && s.node && s.node.type === 'event' && rl(s).sg; const p = id && s.players.find(p => p.id === id); return p && !p.down && !p.away ? p : null; }; // 上場的人倒下或斷線，便照平時的方法決定由誰去做
  const empty = s => on(s, 'absent') && s.did && s.node && s.node.type === 'event' && rl(s).sg === '';
  const debtOf = (s, p) => ((s.rl || {}).db || {})[p.id] || 0, owe = (s, p, n) => { if (n > 0 && !p.ai) { const r = rl(s); r.db = { ...r.db, [p.id]: (r.db || {})[p.id] + n || n }; } };
  return {
    fooled, star, layers, debtOf,
    // 判定的加減。首領不屬於任何一個故事，所以不受影響
    mod: (s, p) => (boss(s) ? 0 : -haste(s) - layers(s) * N.wt) + (star(s) === p ? N.stage : 0),
    why(s, p) { const a = [], h = haste(s), w = layers(s); if (h) a.push(`趕着收場 −${h}`); if (w) a.push(`借來的天氣 −${w * N.wt}`); if (star(s) === p) a.push(`在台上 +${N.stage}`); return a; },
    status(s) {
      const a = [], h = haste(s), w = layers(s); if (on(s, 'mistake')) a.push(fooled(s) ? ['認錯人', `敵人會讓路，但沒有戰利品。歇腳的收穫少 ${N.rest}，攤檔每件貴 ${N.price} 滴墨。把話說清楚便會解除。`] : ['認錯人', '已經解釋清楚，一切照常。']);
      if (h) a.push(['趕着收場', `全部判定 −${h}。每走過一幕再 −${N.rush}，坐下來歇一歇便由頭計算。`]); if (w) a.push(['借來的天氣', `疊了 ${w} 層，全部判定 −${w * N.wt}。把天氣塞回去可以減一層。`]);
      for (const p of s.players) if (debtOf(s, p)) a.push(['借了未還', `${p.name}欠 ${debtOf(s, p) + N.interest} 滴墨（連利息 ${N.interest} 滴）。離開這個故事時先用墨還，不足的每 ${N.owed} 滴扣 1 點自我，最少留 1 點。`]); return a;
    },
    // 異變帶來的選項。i 是輪到第幾款。別處的做法已經佔了位置（busy）時只出一款
    ex(s, ex, i, busy) {
      const r = rl(s), up = x => ({ ...x, mutx: true }), [a, b] = ex;
      if (s.mut === 'mistake') return r.mo ? [] : [up(i % 2 ? a : { ...b, wf: 'clear' })];
      if (s.mut === 'rush') return [up(i % 2 ? a : { ...b, wf: 'calm' })];
      if (s.mut === 'absent') return [up(i % 2 ? a : { ...b, wf: 'sit' })];
      const w = layers(s), take = up({ ...a, okf: canShard(s) ? { shard: motifFor(s), ink: 3 } : { ink: 9 }, wf: 'more' }), back = up({ ...b, wf: 'less' });
      if (w >= N.wtMax) return [back]; return !w ? [take] : busy ? [i % 2 ? take : back] : [take, back];
    },
    // 走進一幕之前。回傳真，便是停了一頁
    before(s, now) {
      const r = rl(s);
      if (on(s, 'rush') && s.act && (r.ru || 0) < N.rushMax && r.ra !== s.act) { r.ra = s.act; if (rnd(s) < N.rushP || (s.act === count(s) - 1 && !r.ru)) { r.ru = (r.ru || 0) + 1; const k = pick(s, RUSH_PICK.map((_, i) => i).filter(i => !(s.rsx || []).includes(i)).concat((s.rsx || []).length >= RUSH_PICK.length ? [0] : [])), R = RUSH_PICK[k]; s.rsx = [...(s.rsx || []), k].slice(-RUSH_PICK.length + 1); openVote(s, { type: 'rush', k, n: RUSH_N, x: R.x, o: [{ t: R.a[0] }, { t: R.b[0] }] }, now); return true; } }
      if (on(s, 'absent') && r.sa !== s.act) { r.sa = s.act; r.sg = ''; if (r.si) { r.si = 0; return false; } const up = humans(s).filter(p => !p.down); if (!up.length) return false;
        openVote(s, { type: 'stage', n: STAGE_UI.n, x: fresh(s, 'stage-x', STAGE_UI.x), o: [...up.map(p => ({ t: up.length < 2 && s.players.filter(p => !p.ai).length < 2 ? STAGE_UI.go : `讓${p.name}走到那個位置上`, by: p.id })), { t: STAGE_UI.out }] }, now); return true; }
      return false;
    },
    // 進入一幕：第三幕起天氣自己再滲進來一層。回傳要寫在這一頁的句子
    lead(s, node, tell) {
      const r = rl(s); if (on(s, 'absent')) { const p = r.sg && s.players.find(p => p.id === r.sg && !p.down); if (!p) r.sg = ''; node.pre = node.pre || (p ? fresh(s, 'stage', STAGE).replaceAll('{名字}', () => p.name) : fresh(s, 'stage-0', STAGE_UI.none)); tell(node, p ? `這一幕由${p.name}上場：判定 +${N.stage}，做得好多得 ${N.stageInk} 滴墨；失去的生命和自我全部由${p.name}承受，每樣再多 ${N.stageHurt} 點` : '這一幕沒有人上場：得到的墨滴、生命和自我減半'); }
      if (on(s, 'weather')) { r.wt = r.wt ?? 1; if (s.act === 2 && r.wt < N.wtMax && !r.w3) { r.w3 = 1; r.wt++; tell(node, `天氣自己又滲進來一點：現在 ${r.wt} 層，全部判定 −${r.wt * N.wt}`); } }
      const who = s.act && cor(s, 'overdue') ? s.players.filter(p => debtOf(s, p)) : []; if (who.length && !node.pre) node.pre = fresh(s, 'due', CORS_NEW.overdue.due).replaceAll('{名字}', () => pick(s, who).name);
    },
    // 換進來的、撕走的選項。o 是這一幕原有的選項，prev 是上一幕的
    odd(s, node, o, prev) {
      // 上一幕的敵人不在這裡，所以失手也不會打起來
      if (cor(s, 'twice') && prev) { const can = prev.filter(x => x.st && !x.st2 && !(x.okf || {}).fight && !(x.okf || {}).warp && !(x.okf || {}).end), at = o.map((x, i) => i).filter(i => o[i].st || o.filter(x => !x.st).length > 1); if (can.length && at.length) { const x = pick(s, can), i = pick(s, at), { prog: a, ...okf } = x.okf || {}, { prog: b, ...nof } = (x.nof || {}).fight || (x.nof || {}).warp ? { hp: -2, self: -1 } : x.nof || {}; o[i] = { t: x.t, st: x.st, mod: x.mod || 0, ok: '', no: '', okf, nof, tw: fresh(s, 'tw', CORS_NEW.twice.hint) }; } }
      if (cor(s, 'torn')) { const free = o.filter(x => !x.st).length, at = o.map((_, i) => i).filter(i => !o[i].tw && (o[i].st || free > 1)); if (at.length && o.length > 2) node.tn = { i: pick(s, at), h: fresh(s, 'torn', CORS_NEW.torn.hint) }; }
    },
    hidden: (nd, i) => !!nd && !!nd.tn && !nd.tn.by && nd.tn.i === i,
    canMend: (s, p) => s.phase === 'vote' && !!s.node.tn && !s.node.tn.by && !!p && !p.down && !p.away && p.self > N.torn,
    mend(s, p) { p.self -= N.torn; s.node.tn = { ...s.node.tn, by: p.id, x: fresh(s, 'mend', CORS_NEW.torn.show).replaceAll('{名字}', () => p.name) }; },
    // 上場、沒有人上場時的得失
    fx(s, fx, good) {
      const p = star(s); fx = { ...(fx || {}) };
      if (p) { for (const k of ['hp', 'self']) { const v = Math.min(0, fx[k] || 0) + Math.min(0, fx[k + 'All'] || 0); if (fx[k + 'All'] < 0) delete fx[k + 'All']; if (v) fx[k] = v - N.stageHurt; } if (good) fx.ink = (fx.ink || 0) + N.stageInk; }
      else if (empty(s)) for (const k of ['ink', 'hp', 'self', 'hpAll', 'selfAll']) if (fx[k] > 1) fx[k] = Math.floor(fx[k] / 2);
      return fx;
    },
    // 逾期未還：故事給的墨、生命和自我多一份，記在得益的人身上
    lend(s, fx, actor, out) {
      if (!cor(s, 'overdue') || s.then) return; let who = null; const got = [], hs = humans(s); if (!hs.length) return;
      if (fx.ink > 0) { const g = gainInk(s, fx.ink); got.push(inkNote(s, g)); for (const p of hs) owe(s, p, Math.ceil(g / hs.length)); who = hs[0]; }
      for (const k of ['hp', 'self']) for (const [v, ps] of [[fx[k], actor ? [actor] : []], [fx[k + 'All'], standing(s)]]) if (v > 0) for (const p of ps) { const d = heal(s, p, k, v); if (d) { got.push(`${p.name} ${KN[k]} +${d}`); owe(s, p, d); if (!p.ai) who = p; } }
      if (got.length) { out.push(`多借了一份：${got.join('，')}。離開這個故事時要還`); if (who) s.held = [s.held, fresh(s, 'lend', CORS_NEW.overdue.lend).replaceAll('{名字}', () => who.name)].filter(Boolean).join('\n\n'); }
    },
    // 離開這一稿之前結算。回傳要加在正文的句子
    settle(s, out) {
      const db = (s.rl || {}).db; if (!db) return ''; delete s.rl.db; const x = [];
      for (const p of s.players) { const d = db[p.id]; if (!d || p.down) continue; const all = d + N.interest, n = Math.min(all, inkOf(s, p)), left = all - n; if (n) payInk(s, p, n); const cut = Math.min(Math.ceil(left / N.owed), p.self - 1); if (cut > 0) p.self -= cut;
        out.push(`${p.name}還了 ${n} 滴墨${left ? `，還欠 ${left} 滴：自我 −${Math.max(0, cut)}` : '，全部還清'}`); if (x.length < 2) x.push(fresh(s, left ? 'owed' : 'paid', CORS_NEW.overdue[left ? 'owed' : 'paid']).replace(/\{(名字|還)\}/g, (_, k) => (k === '名字' ? p.name : `${n} 滴墨`))); }
      return x.join('\n\n');
    },
    // 做完之後：帶記號的選項改變往後的情況。回傳新的正文
    done(s, o, roll, actor, text, out) {
      const r = rl(s), good = !roll || roll.good; if (o.tw) text = fresh(s, good ? 'tw-ok' : 'tw-bad', CORS_NEW.twice[good ? 'ok' : 'bad']).replaceAll('{名字}', () => actor.name);
      if (o.wf === 'clear') { r.mo = 1; out.push('他們認清楚了你們是誰：往後的敵人不再讓路，歇腳和攤檔照常'); }
      if (o.wf === 'calm') { r.rc = s.act + 1; out.push('不趕了：判定的減幅由頭計算'); }
      if (o.wf === 'sit') { r.si = 1; out.push('下一幕沒有人上場'); }
      if (o.wf === 'more') { r.wt = Math.min(N.wtMax, (r.wt ?? 1) + 1); out.push(`借來的天氣多了一層：現在 ${r.wt} 層，全部判定 −${r.wt * N.wt}`); }
      if (o.wf === 'less') { r.wt = Math.max(0, (r.wt ?? 1) - 1); out.push(r.wt ? `借來的天氣少了一層：現在 ${r.wt} 層，全部判定 −${r.wt * N.wt}` : '借來的天氣全部退去了'); }
      return text;
    },
    // 岔路上，遇敵的一條路：對方認錯了人，先讓路
    yield(s, foe, now) { if (!fooled(s)) return false; openVote(s, { type: 'yield', n: YIELD.n, x: fresh(s, 'yield', YIELD.x).replaceAll('{敵名}', () => foe.n), o: YIELD.o.map(t => ({ t })) }, now); return true; },
    // 三種頁面的結算
    resolve(s, i, how, now, foe) {
      const nd = s.node; s.next = null; s.extra = 0;
      if (nd.type === 'stage') { rl(s).sg = nd.o[i].by || ''; return 'go'; }
      if (nd.type === 'yield') { if (i) { rl(s).mo = 1; openCombat(s, foe, now); s.node.x = fresh(s, 'yield-no', YIELD.no) + '\n\n' + s.node.x; return; } s.next = { go: 'after' }; return showResult(s, { type: 'result', n: nd.n, chose: nd.o[0].t, how, x: fresh(s, 'yield-ok', YIELD.ok), fx: ['沒有動手，也沒有戰利品'], from: 'yield' }, now); }
      const R = RUSH_PICK[nd.k], out = [], who = standing(s)[0]; apply(s, RUSH_FX[nd.k][i], who, out); out.push('另一件事沒有了'); s.next = { go: 'after' }; s.extra = 0; checkWipe(s); return showResult(s, { type: 'result', n: nd.n, chose: nd.o[i].t, how, x: R[i ? 'b' : 'a'][1], fx: out, from: 'rush' }, now);
    },
    // 趕着收場：岔路愈來愈少。往下一幕的路和必須經過的營火永遠在
    fewer(s, types, need) { if (!on(s, 'rush')) return types; let cut = Math.min(types.length - 1, Math.max(0, (s.act || 0) - 1)); return types.filter(k => k === 'event' || (k === 'rest' && need) || cut-- <= 0); }
  };
};
