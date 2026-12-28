// 遊戲規則。reduce(舊狀態, 動作) → 新狀態；動作無效時回傳 null。
// 狀態是純資料，亂數種子也在裡面，所以每個人的畫面必定一致。
import { STATS, TRAITS, PERSONAS, STORIES, EVENTS, MUTS, CORS, EQUIP, RELICS, ENEMIES, BOSSES, HG, HG_LINES, HG_REST, PROLOGUE, TIP_FIGHT, NOTES } from './content.js';

export const LAYERS = 5;
export const STAT_MIN = 20, STAT_MAX = 75, STAT_SUM = 250;
export const ACTS = {
  str: { n: '強攻', d: '成功造成 4 點傷害，失敗仍有 1 點。' },
  dex: { n: '巧取', d: '成功造成 3 點傷害，並躲開這回合的攻擊。' },
  int: { n: '看破', d: '成功造成 2 點傷害，之後全隊傷害 +1（最多 +3），並找出弱點。' },
  cha: { n: '勸說', d: '成功造成 2 點傷害，敵人這回合的攻擊減弱 2 點。' },
  wil: { n: '守護', d: '成功替全隊擋下 2 點傷害，自己恢復 1 點自我。' }
};
export const DIFFS = {
  1: { n: '初讀', d: '第 4 層起，侵蝕異變加入。', c: [0, 0, 0, 0, 1, 1], e: 1.0 },
  2: { n: '重讀', d: '第 3 層起加入，第 5 層疊加兩個。', c: [0, 0, 0, 1, 1, 2], e: 1.3 },
  3: { n: '異讀', d: '第 2 層起加入，第 4 層起疊加兩個，敵人更強。', c: [0, 0, 1, 1, 2, 2], e: 1.6 }
};
const KEYS = Object.keys(STATS);
const NODE_NAMES = { event: '未讀的段落', fight: '敵人的氣息', rest: '可以歇腳的空行', shop: '頁邊的攤檔' };

/* ---------- 亂數 ---------- */
function rnd(s) { s.rng = (s.rng + 0x6D2B79F5) | 0; let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const int = (s, n) => Math.floor(rnd(s) * n);
const pick = (s, arr) => arr[int(s, arr.length)];
function shuffle(s, arr) { const b = arr.slice(); for (let i = b.length - 1; i > 0; i--) { const j = int(s, i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; }

/* ---------- 查詢 ---------- */
export const hasRelic = (s, id) => s.relics.includes(id);
const relicSum = (s, k) => s.relics.reduce((n, id) => n + (RELICS[id][k] || 0), 0);
const gear = p => [p.hand, p.wear].filter(Boolean).map(id => EQUIP[id]);
const gearSum = (p, k) => gear(p).reduce((n, g) => n + (g[k] || 0), 0);
export const standing = s => s.players.filter(p => !p.down);
export const humans = s => s.players.filter(p => !p.ai && !p.away);
export const voters = s => humans(s);
export const hasCor = (s, id) => s.cors.includes(id);
export function statOf(s, p, k) {
  let v = p.stats[k];
  if (hasCor(s, 'invert')) v = 100 - v;
  for (const g of gear(p)) v += (g.st && g.st[k]) || 0;
  for (const id of s.relics) v += (RELICS[id].st && RELICS[id].st[k]) || 0;
  return v;
}
const mutMod = (s, k) => (s.mut && MUTS[s.mut].mod[k]) || 0;
export const maxHp = (s, p) => Math.max(1, 8 + Math.floor(p.stats.str / 10) + gearSum(p, 'mhp') + relicSum(s, 'mhp') - p.scar);
export const maxSelf = (s, p) => Math.max(1, 8 + Math.floor(p.stats.wil / 10) + gearSum(p, 'mself') + relicSum(s, 'mself') - p.scar);
// 成功率。sup：除執行者外的支持者人數
export function chance(s, p, opt, sup, trap) {
  let v = statOf(s, p, opt.st) + mutMod(s, opt.st) + (opt.mod || 0) + sup * (5 + relicSum(s, 'assist'));
  if (p.trait === 'liar' && sup === 0) v += 15;
  if (p.trait === 'reader' && p.fresh) v += 20;
  if (trap) v -= 30;
  return Math.max(5, Math.min(95, v));
}
export function bestActor(s, opt, ids) {
  const list = s.players.filter(p => ids.includes(p.id) && !p.down);
  const pool = list.length ? list : standing(s);
  return pool.reduce((b, p) => (!b || chance(s, p, opt, 0) > chance(s, b, opt, 0) ? p : b), null);
}
export const teamSize = s => s.players.length;

/* ---------- 建立 ---------- */
export function newRoom({ code, seed, host, settings, now }) {
  return { v: 1, code, rng: seed | 0, phase: 'lobby', pid: 1, deadline: 0, born: now || 0, host, settings: { diff: 1, timer: 60, tutorial: true, guide: true, ...settings },
    players: [], ink: 5, relics: [], layer: 0, step: 0, story: null, mut: null, cors: [], used: [], seen: [], notes: [], rerolls: 0, restN: 0, tend: { m: 0, r: 0 }, node: null, votes: {}, ready: {}, next: null, log: [], stats: { rolls: 0, ok: 0, crit: 0, fumble: 0, fights: 0 } };
}
const clean = (x, n) => String(x == null ? '' : x).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);
export function validStats(st) {
  return !!st && KEYS.every(k => Number.isInteger(st[k]) && st[k] >= STAT_MIN && st[k] <= STAT_MAX && st[k] % 5 === 0) && KEYS.reduce((n, k) => n + st[k], 0) <= STAT_SUM;
}
function makePlayer(id, c) {
  const lines = {}; for (const k of ['ok', 'crit', 'no', 'hurt', 'down', 'win']) { const t = clean(c.lines && c.lines[k], 40); if (t) lines[k] = t; }
  return { id, cid: clean(c.cid, 24), name: clean(c.name, 12) || '無名氏', color: Math.abs(c.color | 0) % 6, stats: { ...c.stats }, trait: TRAITS[c.trait] ? c.trait : 'scribe', persona: PERSONAS[c.persona] || c.persona === 'hg' ? c.persona : 'calm', lines,
    ai: !!c.ai, away: false, down: false, scar: 0, hand: null, wear: null, fresh: true, saved: false, hp: 0, self: 0 };
}

/* ---------- 流程工具 ---------- */
function setPhase(s, phase, now) { s.phase = phase; s.pid++; s.votes = {}; s.ready = {}; s.deadline = 0; s.now = now || s.now || 0; armTimer(s); }
function armTimer(s) {
  const t = s.settings.timer;
  s.deadline = 0;
  if (!t || humans(s).length < 2) return;
  if (['vote', 'combat', 'pick'].includes(s.phase)) s.deadline = s.now + t * 1000;
}
function log(s, t) { s.log.push(t); if (s.log.length > 50) s.log.splice(0, s.log.length - 50); }
function say(s, p, k) {
  if (!p) return null;
  const own = p.lines && p.lines[k];
  const pool = p.persona === 'hg' ? HG_LINES[k] : PERSONAS[p.persona].l[k];
  return { id: p.id, name: p.name, t: own || pick(s, pool) };
}
const fill = (s, t) => { const st = STORIES[s.story]; return st ? t.replaceAll('{a}', st.cast[0]).replaceAll('{b}', st.cast[1]) : t; };

/* ---------- 效果 ---------- */
function hurt(s, p, kind, d, out) {
  if (p.down || d <= 0) return 0;
  d = Math.max(0, d - gearSum(p, kind === 'hp' ? 'arm' : 'sarm'));
  if (!d) return 0;
  p[kind] -= d;
  if (p[kind] <= 0) {
    if (p.trait === 'watch' && !p.saved) { p.saved = true; p[kind] = 1; out.push(`${p.name}守住了最後一點（守夜人）`); }
    else { p[kind] = 0; p.down = true; out.push(`${p.name}變成了殘頁`); (s.fell = s.fell || []).push(p.id); }
  }
  return d;
}
function heal(s, p, kind, d) { if (p.down) return 0; const m = kind === 'hp' ? maxHp(s, p) : maxSelf(s, p); const b = p[kind]; p[kind] = Math.max(b, Math.min(m, b + d)); return p[kind] - b; }
const KN = { hp: '生命', self: '自我' };
function gainInk(s, n) { const g = n + relicSum(s, 'ink'); s.ink += g; return g; }
function gainRelic(s, out) {
  const left = Object.keys(RELICS).filter(id => !s.relics.includes(id));
  if (!left.length) { out.push(`墨滴 +${gainInk(s, 6)}`); return; }
  const id = pick(s, left); s.relics.push(id);
  const r = RELICS[id]; if (r.mhp) for (const p of standing(s)) { p.hp += r.mhp; p.self += r.mself; }
  out.push(`獲得異物「${r.n}」：${r.d}`);
}
function clampAll(s) { for (const p of s.players) { p.hp = Math.min(p.hp, maxHp(s, p)); p.self = Math.min(p.self, maxSelf(s, p)); } }
function equipItem(s, p, id) { const e = EQUIP[id], bh = maxHp(s, p), bs = maxSelf(s, p); p[e.k] = id; if (!p.down) { p.hp = Math.max(1, p.hp + Math.max(0, maxHp(s, p) - bh)); p.self = Math.max(1, p.self + Math.max(0, maxSelf(s, p) - bs)); } clampAll(s); }
function grow(p, k, n) { const b = p.stats[k]; p.stats[k] = Math.min(90, b + n); return p.stats[k] - b; }
// 執行效果，回傳文字列表；特殊去向寫進 s.next
function apply(s, fx, actor, out) {
  fx = fx || {};
  for (const kind of ['hp', 'self']) {
    if (fx[kind] && actor) { if (fx[kind] < 0) { const d = hurt(s, actor, kind, -fx[kind], out); if (d) out.push(`${actor.name} ${KN[kind]} −${d}`); } else { const d = heal(s, actor, kind, fx[kind]); if (d) out.push(`${actor.name} ${KN[kind]} +${d}`); } }
    const v = fx[kind + 'All'];
    if (v) { if (v < 0) { for (const p of standing(s)) hurt(s, p, kind, -v, out); out.push(`全隊 ${KN[kind]} −${-v}`); } else { for (const p of standing(s)) heal(s, p, kind, v); out.push(`全隊 ${KN[kind]} +${v}`); } }
  }
  if (fx.ink) out.push(`墨滴 +${gainInk(s, fx.ink)}`);
  if (fx.relic) gainRelic(s, out);
  if (fx.grow && actor) out.push(`${actor.name} ${STATS[fx.grow]} +${grow(actor, fx.grow, 5)}`);
  if (fx.equip) { s.loot = 1; out.push('發現了裝備，每人可以挑一件'); }
  if (fx.fight) s.next = { go: 'combat', enemy: fx.fight };
  if (fx.warp) { s.next = { go: fx.warp }; out.push(fx.warp === 'skip' ? '穿越：直接跳到這一層的盡頭' : '墜落：掉進同一層的另一個故事'); }
  if (fx.end) s.ending = fx.end;
}

/* ---------- 各個場景 ---------- */
function openVote(s, node, now) { s.node = node; setPhase(s, 'vote', now); }
function showResult(s, node, now) { s.node = node; setPhase(s, 'result', now); }

function eligibleCors(s) {
  const h = humans(s).length, seers = h + (s.players.some(p => p.ai) ? 1 : 0);
  return Object.keys(CORS).filter(k => (!CORS[k].humans || h >= CORS[k].humans) && (!CORS[k].seers || seers >= CORS[k].seers));
}
function rollCors(s, layer) {
  const n = DIFFS[s.settings.diff].c[layer] || 0, out = [];
  // 換層時盡量不重複上一層的侵蝕
  const pool = shuffle(s, eligibleCors(s)).sort((x, y) => s.cors.includes(x) - s.cors.includes(y));
  for (const k of pool) { if (out.length >= n) break; if (!out.some(o => (CORS[o].no || []).includes(k) || (CORS[k].no || []).includes(o))) out.push(k); }
  return out;
}
function doorOptions(s) {
  let st = shuffle(s, Object.keys(STORIES).filter(k => !s.seen.includes(k)));
  if (st.length < 2) st = shuffle(s, Object.keys(STORIES).filter(k => k !== s.story));
  const mu = shuffle(s, Object.keys(MUTS).filter(k => k !== s.mut));
  const o = [0, 1].map(i => ({ t: `${STORIES[st[i]].n} × ${MUTS[mu[i]].n}`, d: MUTS[mu[i]].d, story: st[i], mut: mu[i] }));
  if (s.layer >= 1 && s.layer <= 3 && rnd(s) < 0.35) o.push({ t: '一道裂縫', d: '看不見通往哪裡。會跳過一層，附近有甚麼在發光。', story: pick(s, st), mut: mu[2], rift: true });
  return o;
}
function openDoor(s, now) {
  const first = s.layer === 0;
  openVote(s, { type: 'door', n: first ? '第一扇門' : '翻頁之處', x: first ? '門後有風。每扇門上都寫着一個故事的名字，以及它出錯的方式。' : '這一頁到了盡頭。下一頁還未定稿，幾個版本同時在紙上顯影，等你們選定其中一個。', o: doorOptions(s) }, now);
}
function enterLayer(s, o, now) {
  const out = [], first = s.layer === 0;
  s.layer += o.rift ? 2 : 1; s.step = 1; s.story = o.story; s.mut = o.mut; s.seen.push(o.story); s.rerolls = 0;
  s.cors = rollCors(s, s.layer);
  for (const p of s.players) {
    p.fresh = true;
    if (p.down) { p.down = false; p.scar += 1; p.hp = Math.ceil(maxHp(s, p) / 2); p.self = Math.ceil(maxSelf(s, p) / 2); out.push(`${p.name}被重新釘回書中，生命與自我上限 −1`); }
    if (p.trait === 'scribe' && !first) out.push(`抄寫員${p.name}沿途收集：墨滴 +${gainInk(s, 3)}`);
  }
  if (o.rift) gainRelic(s, out);
  showLayer(s, out, now);
}
function showLayer(s, out, now) {
  const st = STORIES[s.story], left = NOTES.map((_, i) => i).filter(i => !s.notes.includes(i));
  let note = null;
  if (left.length) { const i = Math.min(...left); s.notes.push(i); note = i; }
  s.next = { go: 'event' };
  log(s, `第 ${s.layer} 層：${st.n} × ${MUTS[s.mut].n}`);
  showResult(s, { type: 'layer', n: st.n, src: st.src, x: st.intro, x2: fill(s, MUTS[s.mut].x), fx: out, note }, now);
}
function openEvent(s, now) {
  let pool = EVENTS.filter(e => e.s === s.story && !s.used.includes(e.id));
  if (!pool.length) pool = EVENTS.filter(e => e.s === s.story);
  const e = pick(s, pool); s.used.push(e.id);
  const m = MUTS[s.mut], o = e.o.map(x => ({ ...x }));
  o.push({ ...m.ex[s.step % m.ex.length], mutx: true });
  const node = { type: 'event', id: e.id, n: e.n, x: e.x, at: fill(s, pick(s, m.at)), o };
  if (hasCor(s, 'witness')) {
    const seers = [...humans(s), ...s.players.filter(p => p.ai)].map(p => p.id);
    if (seers.length >= 2) {
      const order = shuffle(s, o.map((_, i) => i)); node.trap = order[0]; const safe = order.slice(1);
      node.view = {}; seers.forEach(id => { node.view[id] = []; });
      for (let i = 0; i < Math.max(safe.length, seers.length); i++) node.view[seers[i % seers.length]].push(safe[i % safe.length]);
      node.shown = {};
    }
  }
  openVote(s, node, now);
}
function openPath(s, now) {
  const types = shuffle(s, ['event', 'fight', 'rest', 'shop']).slice(0, 3);
  const D = { event: '遇上這個故事的另一段情節。', fight: '打贏可以挑選裝備，並取得墨滴。', rest: '恢復生命或自我，或補回殘頁。', shop: `用墨滴換東西。現有 ${s.ink} 滴。` };
  openVote(s, { type: 'path', n: '分岔的句子', x: '故事在這裡斷開，接出三種寫法。', at: fill(s, pick(s, MUTS[s.mut].at)), o: types.map(k => ({ t: NODE_NAMES[k], d: D[k], to: k })) }, now);
}
function openRest(s, now) {
  const hg = s.players.find(p => p.id === HG.id && !p.down);
  let x = '兩段文字之間有一行空白，沒有敵人，也沒有劇情。你們在這裡生起了火。';
  if (hg) { x += '\n\n' + HG_REST[s.restN % HG_REST.length]; s.restN++; }
  const o = [{ t: '包紮傷口', d: '全隊生命 +5', r: 'hp' }, { t: '輪流說自己的事', d: '全隊自我 +5', r: 'self' }, { t: '翻找四周', d: '墨滴 +6', r: 'ink' }];
  if (s.players.some(p => p.down)) o.unshift({ t: '修補殘頁', d: '一位倒下的隊友歸隊，恢復一半生命與自我', r: 'mend' });
  openVote(s, { type: 'rest', n: '空行', x, o }, now);
}
function openShop(s, now) {
  const e = shuffle(s, Object.keys(EQUIP)).slice(0, 3).map(id => ({ k: 'equip', id, cost: 7 }));
  const r = shuffle(s, Object.keys(RELICS).filter(id => !s.relics.includes(id))).slice(0, 2).map(id => ({ k: 'relic', id, cost: 11 }));
  s.node = { type: 'shop', n: '頁邊的攤檔', x: '攤主沒有臉，只有一行小字：「歡迎光臨，概不賒帳，概不解釋。」墨滴由全隊共用，誰都可以買，先商量好。', goods: [...e, ...r, { k: 'heal', cost: 4 }] };
  s.next = { go: 'after' }; setPhase(s, 'shop', now);
}
function openCombat(s, id, now, boss) {
  const e = boss ? BOSSES[id] : ENEMIES[id], n = teamSize(s), d = DIFFS[s.settings.diff].e;
  const hp = id === 'typo' ? 3 + 2 * n : Math.round(e.hp * n * (0.85 + 0.075 * n) * (boss ? 1.3 : 0.75 + 0.1 * s.layer) * d);
  s.stats.fights++;
  s.node = { type: 'combat', id, boss: !!boss, n: e.n, x: e.x, hp, mhp: hp, round: 1, expose: 0, known: hasRelic(s, 'lens'), half: false, tip: id === 'typo' ? TIP_FIGHT : null, last: null, atk: null };
  planAttack(s, e);
  s.acts = {}; setPhase(s, 'combat', now);
}
function planAttack(s, e) {
  const nd = s.node, a = e.at[(nd.round - 1) % e.at.length], alive = standing(s);
  let d = a.d; if (nd.id !== 'typo') d += (s.layer >= 4 && a.to === 'one' ? 1 : 0) + (nd.round > 6 ? Math.floor((nd.round - 5) / 2) : 0);
  if (nd.id !== 'typo') d += (s.settings.diff === 3 && a.to === 'one' ? 1 : 0) + (nd.boss && nd.half && a.to === 'one' ? 1 : 0);
  const t = a.to === 'all' ? alive.map(p => p.id) : shuffle(s, alive).slice(0, alive.length >= 4 ? 2 : 1).map(p => p.id);
  nd.atk = { n: a.n, kind: a.kind, d, t, all: a.to === 'all' };
}
function aiAct(s, p) {
  const nd = s.node, low = standing(s).some(q => q[nd.atk.kind] <= nd.atk.d + 1 && nd.atk.t.includes(q.id));
  if (low && chance(s, p, { st: 'wil' }, 0) >= 45) return 'wil';
  if (nd.expose < 2 && nd.hp > 6 && chance(s, p, { st: 'int' }, 0) >= 50) return 'int';
  const val = { str: 4, dex: 3.6, int: 2.4, cha: 2.4, wil: 1.5 };
  return KEYS.reduce((b, k) => (chance(s, p, { st: k }, 0) * val[k] > chance(s, p, { st: b }, 0) * val[b] ? k : b), 'dex');
}

/* ---------- 擲骰 ---------- */
function rollFor(s, p, target) {
  const one = () => {
    const r = int(s, 100) + 1, g = p.trait === 'gambler' ? 2 : 1;
    const critAt = Math.max(5, Math.floor(target / 5)) * g, fumAt = 100 - (5 * g);
    let k = r <= target ? (r <= critAt ? 'crit' : 'ok') : (r > fumAt ? 'fumble' : 'no');
    if (hasCor(s, 'hungry') && r < 100 && r % 11 === 0) k = 'fumble';
    return { r, k };
  };
  let x = one(), re = null; const good = z => z.k === 'ok' || z.k === 'crit';
  if (!good(x) && s.phase !== 'combat' && s.rerolls < relicSum(s, 'reroll')) { s.rerolls++; re = x.r; x = one(); }
  s.stats.rolls++; if (good(x)) s.stats.ok++; if (x.k === 'crit') s.stats.crit++; if (x.k === 'fumble') s.stats.fumble++;
  p.fresh = false;
  return { ...x, target, re, good: good(x) };
}
export const ROLL_NAMES = { crit: '大成功', ok: '成功', no: '失敗', fumble: '大失敗' };

/* ---------- 投票結算 ---------- */
export function winner(s) {
  const n = s.node.o.length, cnt = Array(n).fill(0);
  for (const id in s.votes) if (s.votes[id] >= 0 && s.votes[id] < n) cnt[s.votes[id]]++;
  const some = cnt.filter(x => x > 0);
  if (!some.length) return { i: int(s, n), cnt, none: true };
  const m = hasCor(s, 'minority') ? Math.min(...some) : Math.max(...some);
  const tied = cnt.map((x, i) => (x === m ? i : -1)).filter(i => i >= 0);
  return { i: pick(s, tied), cnt, tie: tied.length > 1 };
}
function resolveVote(s, now) {
  const w = winner(s), nd = s.node, o = nd.o[w.i], ids = Object.keys(s.votes).filter(id => s.votes[id] === w.i);
  const how = w.none ? '沒有人投票，由故事自行決定。' : w.tie ? '票數相同，由故事自行決定。' : (hasCor(s, 'minority') && w.cnt.filter(x => x).length > 1 ? '少數服從：得票最少的一方勝出。' : '');
  if (nd.type === 'door') return enterLayer(s, o, now);
  if (nd.type === 'path') { s.next = null; if (o.to === 'event') return openEvent(s, now); if (o.to === 'rest') return openRest(s, now); if (o.to === 'shop') return openShop(s, now); return openCombat(s, STORIES[s.story].enemy, now); }
  if (nd.type === 'rest') return resolveRest(s, o, how, now);
  // 事件、序章、終章
  const out = []; s.next = null; s.loot = 0; s.fell = [];
  let roll = null, actor = null, text, sayer = null;
  const trapped = nd.trap === w.i;
  if (o.st) {
    actor = bestActor(s, o, ids);
    const sup = s.players.filter(p => ids.includes(p.id) && p.id !== actor.id).length;
    roll = rollFor(s, actor, chance(s, actor, o, sup, trapped));
    text = roll.good ? o.ok : o.no;
    if (o.tend && roll.good) s.tend[o.tend]++;
    apply(s, roll.good ? o.okf : o.nof, actor, out);
    if (roll.k === 'crit' && nd.type === 'event') { const g = grow(actor, o.st, 5); if (g) out.push(`大成功：${actor.name} ${STATS[o.st]} +${g}`); }
    if (roll.k === 'fumble' && nd.type === 'event') { const d = hurt(s, actor, 'self', 1, out); if (d) out.push(`大失敗：${actor.name} 自我 −${d}`); }
    if (!roll.good && hasCor(s, 'bleed')) { const d = hurt(s, actor, 'self', 1, out); if (d) out.push(`墨蝕：${actor.name} 自我 −${d}`); }
    sayer = say(s, actor, actor.down ? 'down' : roll.k === 'crit' ? 'crit' : roll.good ? 'ok' : 'no');
  } else {
    actor = s.players.find(p => ids.includes(p.id) && !p.down) || standing(s)[0]; text = o.ok; if (o.tend) s.tend[o.tend]++;
    apply(s, o.okf, actor, out);
  }
  if (trapped) { for (const p of standing(s)) hurt(s, p, 'self', 1, out); out.push('這個選項被動過手腳：全隊自我 −1'); }
  log(s, `${nd.n}：${o.t}${roll ? `（${actor.name} ${roll.r}/${roll.target} ${ROLL_NAMES[roll.k]}）` : ''}`);
  if (nd.type === 'prologue') s.next = nd.k === 0 ? { go: 'pro', k: 1 } : { go: 'combat', enemy: 'typo' };
  else if (nd.type === 'epilogue') s.next = { go: 'win' };
  else if (!s.next) s.next = { go: 'after' };
  showResult(s, { type: 'result', n: nd.n, chose: o.t, x: text, fx: out, roll, actor: actor && actor.id, st: o.st || null, how, say: sayer, trapped, from: nd.type }, now);
  checkWipe(s);
}
function resolveRest(s, o, how, now) {
  const out = [], x2 = s.players.filter(p => p.trait === 'healer' && !p.down).length * 2;
  let x = '火光很小，但足夠了。';
  if (o.r === 'hp') { for (const p of standing(s)) heal(s, p, 'hp', 5 + x2); out.push(`全隊 生命 +${5 + x2}`); if (x2) { for (const p of standing(s)) heal(s, p, 'self', x2); out.push(`醫者的照料：全隊 自我 +${x2}`); } }
  if (o.r === 'self') { for (const p of standing(s)) heal(s, p, 'self', 5 + x2); out.push(`全隊 自我 +${5 + x2}`); if (x2) { for (const p of standing(s)) heal(s, p, 'hp', x2); out.push(`醫者的照料：全隊 生命 +${x2}`); } x = '你們輪流說了一件小事。說出來的事，好像就不會那麼容易被刪掉。'; }
  if (o.r === 'ink') { out.push(`墨滴 +${gainInk(s, 6)}`); x = '你們在空白處的摺縫裡，找到一小瓶沒有乾的墨。'; }
  if (o.r === 'mend') { const p = s.players.find(q => q.down); if (p) { p.down = false; p.hp = Math.ceil(maxHp(s, p) / 2); p.self = Math.ceil(maxSelf(s, p) / 2); out.push(`${p.name}歸隊`); } x = '你們把碎片一片片對好，用火烘乾。紙上的人睜開了眼。'; }
  s.next = { go: 'after' }; log(s, `空行：${o.t}`);
  showResult(s, { type: 'result', n: '空行', chose: o.t, x, fx: out, how, from: 'rest' }, now);
}
function checkWipe(s) { if (!standing(s).length) s.next = { go: 'lose' }; }

/* ---------- 戰鬥結算 ---------- */
function resolveRound(s, now) {
  const nd = s.node, e = nd.boss ? BOSSES[nd.id] : ENEMIES[nd.id], lines = [], out = [], dodge = [];
  let guard = 0, soften = relicSum(s, 'soft'); s.fell = [];
  const fell0 = s.players.filter(p => p.down).map(p => p.id);
  // 殘頁低語：每位倒下的玩家替隊友加 5
  const whisper = s.players.filter(p => p.down && s.acts[p.id]).length;
  const order = standing(s).slice().sort((x, y) => (y.act === 'int') - (x.act === 'int'));
  const exposeNow = nd.expose;
  for (const p of order) {
    const act = s.acts[p.id] || (p.ai ? aiAct(s, p) : 'wil');
    const r = rollFor(s, p, chance(s, p, { st: act }, whisper));
    let dmg = 0;
    if (act === 'str') dmg = r.good ? 4 : 1;
    if (act === 'dex' && r.good) { dmg = 3; dodge.push(p.id); }
    if (act === 'int' && r.good) { dmg = 2; nd.expose = Math.min(3, nd.expose + 1); nd.known = true; }
    if (act === 'cha' && r.good) { dmg = 2; soften += 2; }
    if (act === 'wil' && r.good) { guard += 2; heal(s, p, 'self', 1); }
    if (dmg && r.good) { dmg += exposeNow + gearSum(p, 'dmg') + relicSum(s, 'dmg') + (nd.boss ? relicSum(s, 'boss') : 0); if (nd.round === 1) dmg += relicSum(s, 'first'); if (act === e.weak) dmg += 2; if (r.k === 'crit') dmg = Math.round(dmg * 1.5); }
    if (r.k === 'fumble') { const d = hurt(s, p, 'self', 1, out); if (d) out.push(`${p.name} 自我 −${d}`); }
    if (!r.good && hasCor(s, 'bleed')) hurt(s, p, 'self', 1, out);
    nd.hp = Math.max(0, nd.hp - dmg);
    lines.push({ id: p.id, name: p.name, act, r: r.r, target: r.target, k: r.k, dmg, weak: r.good && act === e.weak });
  }
  let foe = null;
  if (nd.hp > 0) {
    const a = nd.atk, base = Math.max(a.all || nd.id === 'typo' ? 0 : 1, a.d - guard - soften);
    const hit = [];
    for (const id of a.t) { const p = s.players.find(q => q.id === id); if (!p || p.down) continue; if (dodge.includes(id)) { hit.push(`${p.name}躲開了`); continue; } const d = hurt(s, p, a.kind, base, out); hit.push(d ? `${p.name} ${KN[a.kind]} −${d}` : `${p.name}毫髮無損`); }
    foe = { n: a.n, hit };
  }
  const newDown = s.players.find(p => p.down && !fell0.includes(p.id));
  const hurtOne = foe && s.players.find(p => nd.atk.t.includes(p.id) && !p.down && !dodge.includes(p.id));
  const sayer = newDown ? say(s, newDown, 'down') : hurtOne && rnd(s) < 0.5 ? say(s, hurtOne, 'hurt') : null;
  nd.last = { round: nd.round, lines, foe, fx: out, say: sayer };
  if (nd.hp <= 0) return winCombat(s, lines, out, now);
  if (!standing(s).length) { log(s, `全隊倒在「${nd.n}」面前`); s.next = { go: 'lose' }; return showResult(s, { type: 'result', n: nd.n, x: '最後一個人倒下時，發出了紙頁合上的聲音。', fx: [], from: 'combat', last: nd.last }, now); }
  if (nd.boss && !nd.half && nd.hp <= nd.mhp / 2) { nd.half = true; nd.turn = true; } else nd.turn = false;
  nd.round++; planAttack(s, e); s.acts = {}; setPhase(s, 'combat', now);
}
function winCombat(s, lines, out, now) {
  const nd = s.node, fx = out.slice(), g = nd.id === 'typo' ? 2 : nd.boss ? 0 : 5 + s.layer;
  if (g) fx.push(`墨滴 +${gainInk(s, g)}`);
  for (const k of [['postHp', 'hp'], ['postSelf', 'self']]) { const v = relicSum(s, k[0]); if (v) { for (const p of standing(s)) heal(s, p, k[1], v); fx.push(`全隊 ${KN[k[1]]} +${v}`); } }
  const top = lines.slice().sort((x, y) => y.dmg - x.dmg).map(l => s.players.find(p => p.id === l.id)).find(p => p && !p.down);
  log(s, `戰勝「${nd.n}」`);
  s.loot = nd.id === 'typo' || nd.boss ? 0 : 1;
  s.next = nd.boss ? { go: 'epilogue', boss: nd.id } : { go: nd.id === 'typo' ? 'door' : 'after' };
  const x = nd.id === 'typo' ? '錯字晃了兩晃，筆畫一根一根歸位，變成了一個端正的「人」字。迴觀看着它，看了好一會。「……真好呢。」她轉過身來，「好了，你們都學會了。出發吧！」'
    : nd.boss ? '它停了下來。整個世界，頭一次安靜得像一張等人下筆的紙。' : '它散成一地筆畫。墨水慢慢滲進紙裡，很快便看不出這裡發生過甚麼。';
  showResult(s, { type: 'result', n: nd.n, x, fx, from: 'combat', last: nd.last, say: say(s, top, 'win') }, now);
  if (!standing(s).length) s.next = { go: 'lose' };
}

/* ---------- 推進 ---------- */
function advance(s, now) {
  const nx = s.next || { go: 'after' };
  if (nx.go !== 'lose' && s.loot) { s.loot = 0; return openPick(s, 'equip', now); }
  s.next = null;
  switch (nx.go) {
    case 'pro': return openPrologue(s, nx.k, now);
    case 'door': return openDoor(s, now);
    case 'event': return openEvent(s, now);
    case 'combat': return openCombat(s, nx.enemy, now);
    case 'boss': return openCombat(s, nx.boss, now, true);
    case 'epilogue': { const b = BOSSES[nx.boss]; s.cors = []; return openVote(s, { type: 'epilogue', n: '最後一行', x: '筆就在你們手邊。這個故事最後一行，由你們決定。', boss: nx.boss, o: b.o.map(o => ({ ...o })) }, now); }
    case 'skip': s.step = 3; return nextStep(s, now);
    case 'fall': return fall(s, now);
    case 'win': return finish(s, true, now);
    case 'lose': return finish(s, false, now);
    default: return nextStep(s, now);
  }
}
function fall(s, now) {
  const left = Object.keys(STORIES).filter(k => !s.seen.includes(k)), st = pick(s, left.length ? left : Object.keys(STORIES).filter(k => k !== s.story));
  s.story = st; s.mut = pick(s, Object.keys(MUTS).filter(k => k !== s.mut)); s.seen.push(st); s.step = 3; showLayer(s, ['你們仍在同一層，但腳下已經是另一個故事'], now);
}
function nextStep(s, now) {
  s.step++;
  if (s.step === 2) return openPath(s, now);
  if (s.step === 3) return openEvent(s, now);
  s.next = s.layer >= LAYERS ? { go: 'bossIntro' } : { go: 'door' };
  openPick(s, 'grow', now);
}
function openPick(s, kind, now) {
  const offers = {};
  for (const p of s.players) offers[p.id] = kind === 'grow' ? shuffle(s, KEYS).slice(0, 3) : shuffle(s, Object.keys(EQUIP).filter(id => p.hand !== id && p.wear !== id)).slice(0, 3);
  s.node = { type: 'pick', kind, n: kind === 'grow' ? '寫下新的一筆' : '挑一件裝備', x: kind === 'grow' ? '走過這一層之後，你對自己的了解又多了一點。選一項能力 +5。' : '每人可以從三件裡挑一件，同一位置的舊裝備會被換走。', offers };
  setPhase(s, 'pick', now);
}
function takePick(s, p, i) {
  const nd = s.node, id = nd.offers[p.id][i];
  if (nd.kind === 'grow') { if (id) { const bh = maxHp(s, p), bs = maxSelf(s, p); grow(p, id, 5); if (!p.down) { p.hp += maxHp(s, p) - bh; p.self += maxSelf(s, p) - bs; } log(s, `${p.name} ${STATS[id]} +5`); } }
  else if (id) { equipItem(s, p, id); log(s, `${p.name}裝備了「${EQUIP[id].n}」`); }
}
function aiPick(s, p) {
  const nd = s.node, of = nd.offers[p.id];
  if (nd.kind === 'grow') return of.reduce((b, k, i) => (p.stats[k] > p.stats[of[b]] ? i : b), 0);
  const i = of.findIndex(id => !p[EQUIP[id].k]); return i < 0 ? 9 : i;
}
function endPick(s, now) {
  for (const p of s.players) if (p.ai) takePick(s, p, aiPick(s, p));
  if (s.next && s.next.go === 'bossIntro') {
    const id = s.tend.r > s.tend.m || (s.tend.r === s.tend.m && rnd(s) < 0.5) ? 'proof' : 'ever', b = BOSSES[id];
    for (const p of s.players) if (p.down) { p.down = false; p.hp = Math.ceil(maxHp(s, p) / 2); p.self = Math.ceil(maxSelf(s, p) / 2); } else { heal(s, p, 'hp', 3); heal(s, p, 'self', 3); }
    s.next = { go: 'boss', boss: id }; s.boss = id;
    return showResult(s, { type: 'boss', n: b.n, x: b.why, x2: '翻到最後一頁之前，全隊恢復 3 點生命與自我，殘頁也被重新釘好。', fx: [`修補了 ${s.tend.m} 次，改寫了 ${s.tend.r} 次`] }, now);
  }
  advance(s, now);
}
function openPrologue(s, k, now) { const e = PROLOGUE[k]; openVote(s, { type: 'prologue', k, n: e.n, x: e.x, tip: e.tip, o: e.o.map(o => ({ ...o })) }, now); }
function finish(s, win, now) {
  s.node = { type: 'end', win, n: win ? s.ending : '未完', boss: s.boss || null }; s.cors = []; s.endAt = now; setPhase(s, 'end', now);
  log(s, win ? `結局：${s.ending}` : '冒險在此中斷');
}
function begin(s, now) {
  if (s.settings.guide && s.players.length < 4) s.players.push(makePlayer(HG.id, HG));
  for (const p of s.players) { p.hp = maxHp(s, p); p.self = maxSelf(s, p); }
  s.born = now;
  if (s.settings.tutorial) openPrologue(s, 0, now); else openDoor(s, now);
}

/* ---------- 入口 ---------- */
const allIn = (s, map, list) => list.length > 0 && list.every(p => map[p.id] !== undefined);
function maybeResolve(s, now) {
  if (s.phase === 'vote' && allIn(s, s.votes, voters(s))) resolveVote(s, now);
  else if (s.phase === 'combat' && s.players.some(p => !p.ai) && (humans(s).filter(p => !p.down).length ? allIn(s, s.acts, humans(s).filter(p => !p.down)) : allIn(s, s.acts, humans(s)))) resolveRound(s, now);
  else if (s.phase === 'pick' && allIn(s, s.ready, humans(s))) endPick(s, now);
  else if ((s.phase === 'result' || s.phase === 'shop') && allIn(s, s.ready, humans(s))) advance(s, now);
}
export function reduce(old, a) {
  if (!old) return null;
  if (a.pid !== undefined && a.pid !== old.pid) return null;
  const s = structuredClone(old), now = a.now || 0, me = s.players.find(p => p.id === a.id);
  s.now = now;
  switch (a.type) {
    case 'join': {
      if (me) { if (s.phase === 'lobby' && a.char && validStats(a.char.stats)) s.players[s.players.indexOf(me)] = makePlayer(a.id, { ...a.char, ai: false }); else if (me.away) me.away = false; else return null; break; }
      if (s.phase !== 'lobby' || s.players.length >= 4 || !a.char || !validStats(a.char.stats)) return null;
      s.players.push(makePlayer(a.id, { ...a.char, ai: false, persona: PERSONAS[a.char.persona] ? a.char.persona : 'calm' })); break;
    }
    case 'leave': {
      if (!me) return null;
      if (s.phase === 'lobby') s.players = s.players.filter(p => p !== me); else me.away = true;
      if (s.host === a.id) { const h = s.players.find(p => !p.ai && !p.away && p.id !== a.id); if (h) s.host = h.id; }
      maybeResolve(s, now); break;
    }
    case 'away': { // 由在線的人回報誰斷線、誰回來
      const t = s.players.find(p => p.id === a.who); if (!t || t.ai || t.away === a.val || s.phase === 'lobby') return null;
      t.away = a.val;
      if (a.val && s.host === t.id) { const h = humans(s)[0]; if (h) s.host = h.id; }
      if (a.val) { if (humans(s).length < 2) s.deadline = 0; maybeResolve(s, now); } else if (!s.deadline) armTimer(s);
      break;
    }
    case 'settings': { if (a.id !== s.host || s.phase !== 'lobby') return null; const t = a.set || {};
      if (DIFFS[t.diff]) s.settings.diff = t.diff; if ([0, 30, 60, 90].includes(t.timer)) s.settings.timer = t.timer;
      for (const k of ['tutorial', 'guide']) if (typeof t[k] === 'boolean') s.settings[k] = t[k]; break; }
    case 'start': if (a.id !== s.host || s.phase !== 'lobby' || !s.players.length) return null; begin(s, now); break;
    case 'vote': if (s.phase !== 'vote' || !me || !(a.i >= 0 && a.i < s.node.o.length) || s.votes[a.id] === a.i) return null; s.votes[a.id] = a.i; maybeResolve(s, now); break;
    case 'show': { const nd = s.node; if (s.phase !== 'vote' || !me || !nd.view) return null; const w = a.who === HG.id ? HG.id : a.id; if (!nd.view[w] || nd.shown[w]) return null; nd.shown[w] = true; break; }
    case 'act': if (s.phase !== 'combat' || !me || !ACTS[a.act] || s.acts[a.id] === a.act) return null; s.acts[a.id] = a.act; maybeResolve(s, now); break;
    case 'pick': if (s.phase !== 'pick' || !me || s.ready[a.id] !== undefined) return null; takePick(s, me, a.i); s.ready[a.id] = a.i; maybeResolve(s, now); break;
    case 'buy': {
      if (s.phase !== 'shop' || !me) return null; const g = s.node.goods[a.i]; if (!g || g.sold || s.ink < g.cost) return null;
      s.ink -= g.cost; g.sold = me.name;
      if (g.k === 'equip') equipItem(s, me, g.id); else if (g.k === 'relic') { s.relics.push(g.id); const r = RELICS[g.id]; if (r.mhp) for (const p of standing(s)) { p.hp += r.mhp; p.self += r.mself; } } else for (const p of standing(s)) { heal(s, p, 'hp', 3); heal(s, p, 'self', 3); }
      log(s, `${me.name}買下了${g.k === 'heal' ? '熱湯' : `「${(g.k === 'equip' ? EQUIP : RELICS)[g.id].n}」`}`); break;
    }
    case 'ready': {
      if (!['result', 'shop'].includes(s.phase) || !me || s.ready[a.id]) return null; s.ready[a.id] = 1;
      if (!s.deadline && s.settings.timer && humans(s).length > 1) s.deadline = now + 25000;
      maybeResolve(s, now); break;
    }
    case 'timeout':
      if (!s.deadline || now < s.deadline) return null;
      if (s.phase === 'vote') resolveVote(s, now); else if (s.phase === 'combat') resolveRound(s, now); else if (s.phase === 'pick') endPick(s, now); else if (s.phase === 'result' || s.phase === 'shop') advance(s, now); else return null;
      break;
    case 'again': { if (a.id !== s.host || s.phase !== 'end') return null;
      const n = newRoom({ code: s.code, seed: (s.rng ^ now) | 0, host: s.host, settings: s.settings, now }); n.settings.tutorial = false;
      n.players = s.players.filter(p => !p.ai && !p.away).map(p => makePlayer(p.id, { ...p, stats: (a.chars && a.chars[p.id]) || s.base[p.id] })); n.base = s.base; n.v = s.v; n.pid = s.pid + 1; n.v++; return n; }
    default: return null;
  }
  if (s.phase === 'lobby') { s.base = {}; for (const p of s.players) s.base[p.id] = { ...p.stats }; }
  s.v++;
  return s;
}
