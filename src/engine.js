// 遊戲規則。reduce(舊狀態, 動作) → 新狀態；動作無效時回傳 null。
// 狀態是純資料，亂數種子也在裡面，所以每個人的畫面必定一致。
import { STATS, TRAITS, PERSONAS, STORIES, EVENTS, MUTS, CORS, SLOTS, EQUIP, RELICS, SKILLS, STARTERS, TRAIT_SKILL, BARE, PATHS, PACE, NARR, ENEMIES, STORY_BOSS, BOSSES, HG, HG_LINES, HG_REST, HG_REST_SOLO, PROLOGUE, TIP_FIGHT, NOTES, NOTES_SOLO, NOTE_KEY } from './content.js';
import { MOVES } from './moves.js';
import { ACTS, ACTS_OLD, ACTS_MID, RULE, RULED, LOCAL, fitCoda, firstOf, varies, fitVa } from './acts.js';
import lore from './lore.js'; import warp, { N as WN } from './warp.js'; import taleRules, { N as TN } from './tale-rules.js';
import { WORDS, OLD_WORDS, NEW_WORDS, BAG_MAX, EDIT_INK, WORD_COST, EDITS, EDITS2, GOT, PAST, version, halve, toOf, goodOf, sameAs } from './words.js';
import { MAIN_NEXT, GAIN, ANY, ANY_X, ED_FIT, ED_OFF } from './edits2.js';
import { NOTICE, USE, TOLD_BACK, KEEP_USE, GEAR } from './growth.js';
import { BLANK, BLANK_GOT, BLANK_OK, BLANK_END, fitBlank } from './blank.js'; import { WAY as OWN_WAY, WAY_K, WAY_FX, FOLLOW as OWN_FOLLOW, GUARD as OWN_GUARD, ECHO as OWN_ECHO, LAST as OWN_LAST } from './blank-way.js';
import { SEE, WAY, GLANCE } from './origins.js';
import { WAYS } from './ways.js';
import { LOOKS, fitLook, lookList, lookWords, lookFits, linesFor, fillLook } from './looks.js';
import * as SL from './slip.js';
import { PRACTICE, PRACTICE_ID } from './practice.js';
import { WHO, WAY_T, BACK_X, YES_T, NO_T, YES_X, NO_X, TAIL_X, TURN_X, RULE_X } from './wait.js';
import { OWN_PASS } from './own-pages.js';
import { MOTIFS, TAGS, BORROW, PASS, TRACE, KNOWN, CARRY, CARRYING, LEAP, SHARD_MAX, SHARD_COST, ERRAND_WAY, storiesOf, isMotif, errandOf, errandId } from './shards.js';
import { N as HX, active, fxOf, inkUp } from './hooks.js'; import { HABITS, CHARGERS, CAP, EAT, THORN, HASTE, HASTE_MAX, ODD_HIT, ODD_UP, EYE, BIG, ODD_MIN, STRAY_P } from './habits.js'; import * as FT from './fight-text.js'; import { GAIN_SAY } from './gain-say.js'; import { S as SX, setOf, setOn, setName, setsOn, itemsOf, setCount } from './sets.js'; import { FIRE, SUIT_FX, WEAR as WORN } from './set-text.js';
import { SEEP, SEEP_LEAD } from './seep.js'; import { HG_TALE, ODD } from './odd.js';
import { accent, slotsOf } from './accents.js';
import { OWN_SEEP } from './worlds.js';
import { HG_DOOR, HG_PHASE, HG_DRIP, HG_GONE, HG_BACK, HG_DRIP_TEAM, HG_NAME, HG_FOE } from './huiguan.js';
import { REASONS, ENTER, clean, fitTale, taleOf, temptNode, temptFill, factsOf, homeOf } from './tales.js';
import * as T_ from './task.js'; import { clueOk } from './quest.js';
import { fitGw, nodeWith, share as uses, okPts, convertPts, POINTS, PRESET_150, FOES, REWARD, MULTI, AID, UI as TU } from './tree.js';
import { entrance, LED_TURN, LED_MAX } from './entrance.js';
import { deed, fitCarry, roomBag, fillRec, recTitle, recStory, usable, wayFor, keepOf, keepOk, oneOf } from './book.js';
import { HG_READ } from './book-text.js';
import { KNOWS, KNOWS_MORE, KNOWN_DOOR } from './trace-text.js';
import { INTRO } from './feel.js';
import { inkOf, inkHere, storyInk, flow, own as ownInk, pay as payInk, lacks, putIn, refund, hasBlank, split, share, OLD_WORTH } from './purse.js';
import { GIVE_INK, GIVE_GEAR, SWAP_GEAR, REFUSE_GEAR, POOL_OK, POOL_NO, OLD_INK } from './share.js';
import { NODES } from './nodes.js';
import { M, MT_EVENTS, REPAIR, ROOM, DESK, fitMt, count } from './multi.js';
import { P, CH, CH_N, chId, fitPlot, maxPlot, MATE, SEE_ID, REP_ID, REP_KEEP } from './plot.js';
import { T as RE, fitRe, joinRe, activeRe, copyOf } from './replay.js';
import { END_NOTES, END_KEYS, FOUND, NOTE_ODDS, HELLO_ALONE_NEW, REST_ALONE_NEW, fitNt } from './more.js';
import { BOLD_X } from './word-text.js';

export const VER = 46; // 規則版本。改動規則、內容編號或狀態格式都要加一，令新舊頁面不會同房；並在 upgrade() 補上轉換，不可令舊存檔失效
export { inkOf, inkSum, hasBlank } from './purse.js';
const VER_ACTS = 17, VER_GAP = 25, VER_PURSE = 26, VER_NOTE = 28; // 由這幾版起：改好的故事依次出現；故事長短不一、自己的事改在兩稿之間；多人各有一份墨；改字留在原幕、經歷由玩家決定用不用
export const LAYERS = 5, GOAL = 5; // GOAL：走完一稿需要的探索步數
export const STAT_MIN = POINTS.min, STAT_MAX = POINTS.max, STAT_CAP = 90, POOL = POINTS.base;
const OLD_MAX = 60, OLD_SUM = 200, OLD_E = { 1: 0.68, 2: 0.85, 3: 1 }; // v0.49 或以前的配點上限和敵人強弱：角色的 stats 仍然照這個範圍存，舊頁面才讀得到；走到一半的舊冒險，敵人照舊
export const DIFFS = {
  1: { n: '初讀', tag: '簡易', d: '適合想看故事的人，或者第一次玩。第四稿起，故事才開始被侵蝕。單人連續失敗的話，下一局會容易一點。帶回去的東西較少：行記的篇數約 0.8 倍，走完一個新故事，書架先算半節。', c: [0, 0, 0, 0, 1, 1], e: FOES.e[1] },
  2: { n: '重讀', tag: '標準', d: '遊戲以這個難度為準。第三稿起被侵蝕，第五稿疊加兩個。人愈多，愈需要互相配合。走完被侵蝕的一稿，全隊多 3 滴墨。行記的篇數 1 倍，走完一個新故事，書架多一節。', c: [0, 0, 0, 1, 1, 2], e: FOES.e[2] },
  3: { n: '異讀', tag: '困難', d: '第二稿起被侵蝕，第四稿起疊加兩個，敵人更強。走完被侵蝕的一稿，全隊多 3 滴墨；走完第二和第四稿，可以選一件異物。寫下結局的話，行記的篇數約 1.3 倍。', c: [0, 0, 1, 1, 2, 2], e: FOES.e[3] }
};
const KEYS = Object.keys(STATS);

/* ---------- 亂數 ---------- */
function rnd(s) { s.rng = (s.rng + 0x6D2B79F5) | 0; let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const int = (s, n) => Math.floor(rnd(s) * n);
const pick = (s, arr) => arr[int(s, arr.length)];
function shuffle(s, arr) { const b = arr.slice(); for (let i = b.length - 1; i > 0; i--) { const j = int(s, i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; }

// 抽一句，避開最近用過的一半。紀錄放在狀態裡，重新開啟也不會重複
function fresh(s, key, arr) {
  const rec = s.rec[key] || (s.rec[key] = []), keep = Math.floor(arr.length / 2), can = arr.map((_, i) => i).filter(i => !rec.includes(i)), i = pick(s, can.length ? can : arr.map((_, j) => j));
  rec.push(i); while (rec.length > keep) rec.shift(); return arr[i];
}

/* ---------- 查詢 ---------- */
// 「稿」是遊戲裡對「層」的稱呼：第一稿、第十二稿……
const DIGIT = '零一二三四五六七八九';
export const draftName = n => `第${n > 99 || n < 1 ? n : (n > 19 ? DIGIT[Math.floor(n / 10)] : '') + (n > 9 ? '十' : '') + (n % 10 ? DIGIT[n % 10] : '')}稿`;
export const hasRelic = (s, id) => active(s).includes(id);
export const relicSum = (s, k) => active(s).reduce((n, id) => n + (RELICS[id][k] || 0), 0);
// 加工過的裝備：每項能力再加 5；生命、自我、速度各加原來的一半；只加傷害的，傷害再加 1；只擋傷害的，相應的上限加 2。p.fg 是這個人身上加工過的裝備
const WORDY = [['mhp', '生命上限'], ['mself', '自我上限'], ['spd', '速度'], ['dmg', '戰鬥傷害']], sign = n => (n < 0 ? '−' + -n : '+' + n);
const FORGED = Object.fromEntries(Object.entries(EQUIP).map(([id, e]) => {
  const g = { ...e, st: { ...e.st }, fg: true }; let hit = 0; for (const k of KEYS) if (g.st[k] > 0) { g.st[k] += 5; hit = 1; }
  for (const k of ['mhp', 'mself', 'spd']) if (g[k] > 0) { g[k] += Math.max(1, Math.floor(e[k] / 2)); hit = 1; }
  if (!hit && g.dmg) { g.dmg++; hit = 1; } if (!hit) g[g.sarm ? 'mself' : 'mhp'] = (g[g.sarm ? 'mself' : 'mhp'] || 0) + 2;
  g.d = [...(g.arm ? [`每次受到的生命傷害 −${g.arm}`] : []), ...(g.sarm ? [`每次受到的自我傷害 −${g.sarm}`] : []), ...KEYS.filter(k => g.st[k]).map(k => `${STATS[k]} ${sign(g.st[k])}`), ...WORDY.filter(([k]) => g[k]).map(([k, n]) => `${n} ${sign(g[k])}`)].join('，'); return [id, g];
}));
export const forgedOf = id => FORGED[id];
export const isForged = (p, id) => (p.fg || []).includes(id);
export const gearIn = (p, k) => (p[k] ? (isForged(p, p[k]) ? FORGED : EQUIP)[p[k]] : null);
const gear = p => Object.keys(SLOTS).map(k => gearIn(p, k)).filter(Boolean);
const gearSum = (p, k) => gear(p).reduce((n, g) => n + (g[k] || 0), 0);
export const standing = s => s.players.filter(p => !p.down && !p.out); // out：迴觀退出了這一場戰鬥
const guide = s => s.players.find(p => p.trait === 'navi' && !p.down && !p.out); // 領航員在場
export const humans = s => s.players.filter(p => !p.ai && !p.away);
// 有權投票的人。旁白說錯了的時候，由隊友認出來，本人不投票；只剩本人在線時才由本人決定
export const voters = s => { const h = humans(s); if (!s.node || s.node.type !== 'slip') return h; const o = h.filter(p => p.id !== s.node.who); return o.length ? o : h; };
export const hasCor = (s, id) => s.cors.includes(id);
export function statOf(s, p, k) {
  if (k === 'best') return Math.max(statOf(s, p, 'str'), statOf(s, p, 'dex'));
  let v = p.stats[k];
  if (hasCor(s, 'invert')) v = 100 - v;
  for (const g of gear(p)) v += (g.st && g.st[k]) || 0;
  for (const id of active(s)) v += (RELICS[id].st && RELICS[id].st[k]) || 0;
  return v;
}
export const bestStat = (s, p) => (statOf(s, p, 'str') + mutMod(s, 'str') >= statOf(s, p, 'dex') + mutMod(s, 'dex') ? 'str' : 'dex');
export const speedOf = (s, p) => statOf(s, p, 'dex') + gearSum(p, 'spd');
// 武器的招式；沒有武器便只有基本的攻擊
export const weaponSkill = p => (p.hand ? EQUIP[p.hand].sk : p.bare === undefined ? BARE : p.bare);
// 學來的技能有上限。迴觀等同行者自帶的不算；舊存檔已經超出的全部保留，再學便要換走一個
export const LEARN_MAX = 3;
export const learned = p => p.learn.filter(k => STARTERS.includes(k));
export const learnFull = p => learned(p).length >= LEARN_MAX;
const WEAPONS = Object.keys(EQUIP).filter(id => EQUIP[id].k === 'hand' && !EQUIP[id].own), WEAR = Object.keys(EQUIP).filter(id => EQUIP[id].k !== 'hand' && !EQUIP[id].own);
// 每次給三件：一件武器、兩件裝備。have 是已經擁有的，ps 是看這幾件的人。
// 眼前這個故事的一套較易出現（LOCAL_P，不保證）；身上已有同套的較易出現；最近見過而沒有拿的較少出現
const LOCAL_P = 0.65, SEEN_MAX = 10;
function gearOffer(s, have = [], more = 0, ps = []) {
  const wt = id => (ps.some(p => setsOn(p).some(([k]) => k === setOf(id))) ? 2.5 : 1) * ((s.gs || []).includes(id) ? 0.3 : 1), not = [...have, ...ps.flatMap(p => Object.keys(SLOTS).map(k => p[k]))];
  const draw = (pool, n) => { const a = pool.filter(id => !not.includes(id)), out = []; while (a.length && out.length < n) { let x = rnd(s) * a.reduce((t, id) => t + wt(id), 0), i = 0; while (i < a.length - 1 && (x -= wt(a[i])) >= 0) i++; out.push(a.splice(i, 1)[0]); } return out; };
  const w = draw(WEAPONS, 1), b = draw(WEAR, 2 + more), near = itemsOf(s.story).filter(id => !not.includes(id));
  if (near.length && !near.some(id => w.includes(id) || b.includes(id)) && rnd(s) < LOCAL_P) { const id = draw(near, 1)[0]; if (EQUIP[id].k === 'hand') w[0] = id; else b[b.length - 1] = id; }
  s.gs = [...new Set([...w, ...b, ...(s.gs || [])])].slice(0, SEEN_MAX); return [...w, ...b];
}
export const skillsOf = p => [...new Set(['hit', 'ward', p.tn && 'guidetune', p.skill, p.gw && p.gw.sk, TRAIT_SKILL[p.trait], weaponSkill(p), ...p.learn].filter(Boolean))];
// 局外成長帶來的效果。小節只看本人；teamGw 是全隊的大節：used 是已用次數，還有得用便回傳這一次算是誰帶來的（逐次輪流）和還剩多少次。離開了房間也算
export const gwOf = (p, k) => (p && p.gw && p.gw[k]) || 0;
const USED = { path: 'gwP', word: 'gwW', rest: 'gwT' };
export function teamGw(s, k) { const a = s.players.filter(p => !p.ai && p.gw && p.gw.team && p.gw.team[k]), used = s[USED[k]] || 0, left = uses(a.length) - used; return left > 0 ? { p: a[used % a.length], left } : null; }
export const aidOf = (s, p) => (isSolo(s) && s.settings.diff === AID.diff ? gwOf(p, 'aid') * AID.each : 0);
export const fromGw = (g, k) => TU.from.replace('{名字}', () => g.p.name).replace('{節}', nodeWith(k).n);
// 每一稿第一次由他做事件判定
export const edgeOf = (s, p) => (s.phase === 'vote' && s.layer > 0 && p.gwE !== s.layer ? gwOf(p, 'edge') : 0);
// 描粗：擲骰之前，由擲骰的人付墨。先說好（nd.bo），輪到自己擲時才付，所以中途斷線、改由別人擲、墨用光了都不會白付。每一幕只擲一次，所以也只付一次
export const BOLD_INK = 3, BOLD_UP = 15;
export const canBold = s => s.phase === 'vote' && s.layer > 0 && !s.node.prac && ['event', 'tempt', 'errand', 'epilogue'].includes(s.node.type) && s.node.o.some(o => o.st);
export const boldOn = (s, p) => !!p && canBold(s) && !!(s.node.bo || {})[p.id] && !p.down && !p.away && inkOf(s, p) >= BOLD_INK;
// 真正擲骰時所用的成功率。有規律的骰（必定成功或失手）描粗也沒有用，不會收墨
export const boldAt = (s, p, pc) => boldOn(s, p) && pc > 0 && pc < 95;
export const oddsOf = (s, p, o, sup, trap) => { const pc = chance(s, p, o, sup, trap); return boldAt(s, p, pc) ? Math.min(95, pc + BOLD_UP) : pc; };
// 大成功和大失敗的加減。戰鬥中：大成功傷害加倍，用的一招立即可以再用；大失敗失去自我，用的一招多隔一個回合
export const CRIT = { stat: 5, ink: 3, self: 2, dmg: 2 }, FUM = { hp: 1, self: 2, fight: 1 };
// 個人紀錄，只記真人：r 擲骰、o 成功、c 大成功、f 大失敗、e 改字、k 擊倒敵人、z 打敗首領
const tick = (p, k) => { if (p && !p.ai) { p.sn = p.sn || {}; p.sn[k] = (p.sn[k] || 0) + 1; } };
const mutMod = (s, k) => (s.mut && MUTS[s.mut].mod[k]) || 0;
export const maxHp = (s, p) => Math.max(1, 10 + Math.floor(p.stats.str / 10) + gearSum(p, 'mhp') + relicSum(s, 'mhp') + (p.plump || 0) + gwOf(p, 'hp') + aidOf(s, p) - (isNew(s) ? LR.hpOff(s, p) : 0) - p.scar);
export const maxSelf = (s, p) => Math.max(1, 10 + Math.floor(p.stats.wil / 10) + gearSum(p, 'mself') + relicSum(s, 'mself') + gwOf(p, 'self') + aidOf(s, p) + LR.selfUp(s) - p.scar);
// 某些故事在某一幕令判定變得容易或困難。all 人人一樣；st 只看這一項能力，最低的人加，最高的人減（ed 這一稿改過字，不減）
function twist(p, st, rm) {
  if (rm.all) return rm.all; if (rm.st !== st) return 0; const v = KEYS.map(k => p.stats[k]);
  return p.stats[st] === Math.min(...v) ? 25 : p.stats[st] === Math.max(...v) && !rm.ed ? -15 : 0;
}
// 成功率。sup：除執行者外的支持者人數
export function chance(s, p, opt, sup, trap) {
  if (opt.st === 'best') opt = { ...opt, st: bestStat(s, p) };
  let v = statOf(s, p, opt.st) + mutMod(s, opt.st) + (opt.mod || 0) + sup * (5 + relicSum(s, 'assist'));
  // liar：有真人隊友沒有支持，或隊伍裡沒有其他真人，事件判定 +15；戰鬥一律 +5
  if (p.trait === 'liar') { const mates = humans(s).filter(q => q.id !== p.id).length; v += s.phase === 'combat' ? 5 : !mates || sup < mates ? 15 : 0; }
  if (p.trait === 'reader' && p.fresh) v += 20;
  if (p.trait === 'grave' && (p.hp <= maxHp(s, p) / 2 || p.self <= maxSelf(s, p) / 2)) v += 10;
  if (s.phase !== 'combat' && opt.st === 'int' && guide(s)) v += 10; // 領航員
  if (s.phase === 'combat' && ready4(s, p)) return 100; // 記仇的繃帶：這一次必定成功
  if (s.phase === 'combat' && !isFast(s, p)) v += HX.late * fxOf(s, 'late'); if (s.phase === 'combat' && s.node.se) v += missOf(s, p) * SX.missUp + (humOf(s, p) ? SX.hum : 0);
  v += edgeOf(s, p); if (trap) v -= 30;
  if (isNew(s)) v += WP.mod(s, p);
  if (s.phase === 'vote' && s.node && s.node.rm) v += twist(p, opt.st, s.node.rm);
  const L = isNew(s) && LR.chance(s, p, opt.st); if (L) { if (L.set !== undefined) return L.set; v += L.add; }
  return Math.max(5, Math.min(95, v));
}
// 影響這一次判定的原因：只列這個故事帶來的，能力、裝備和異變照舊不逐項寫
export function whyRoll(s, p, o) {
  const rm = s.phase === 'vote' && s.node && s.node.rm, t = rm ? twist(p, o.st, rm) : 0, L = isNew(s) ? LR.why(s, p, o.st) : []; if (LR.forced(isNew(s) && s.did && s.node.type === 'event' ? LR.next7(s) : 0) !== null) return L;
  if (isNew(s)) L.push(...WP.why(s, p)); if (t) L.push(`${rm.all ? { hood: '狼先到了', rapunzel: '頭髮夠長' }[s.story] || '這一幕' : t > 0 ? '告示說不擅長最好看' : '告示說太擅長不好看'} ${t > 0 ? '+' : '−'}${Math.abs(t)}`); return L;
}
// 仍然生效的效果，寫在狀態欄。戰鬥中的另見 effectsOf
export function statusOf(s) {
  if (!s.layer || ['lobby', 'end'].includes(s.phase)) return []; const out = isNew(s) ? [...WP.status(s), ...LR.status(s), ...TR.status(s)] : TR.status(s), k = ruleOf(s), rl = s.rl || {};
  if (k === 'candy') for (const p of s.players) if ((rl.ate || {})[p.id]) { const n = rl.ate[p.id], all = actCount(s), paid = s.act >= all || (s.act === all - 1 && s.did); out.push(['吃過點心', `${p.name}吃了 ${n} 口。${paid ? '帳已經還了。' : `走到這個故事的最後一幕便要還：生命 −${s.edL ? Math.floor((n * 2 + 1) / 2) : n * 2 + 1}${s.edL ? '（因為改過字，只收一半）' : ''}，不會因此倒下。`}`]); } if (k === 'rapunzel' && rl.hair) out.push(['頭髮', `長了 ${rl.hair} 段。`]);
  for (const p of s.players) if (p.scar) out.push(['補過的痕跡', `${p.name}的生命和自我上限 −${p.scar}。`]); return out;
}
// 由誰擲骰：與誰投了票無關，所以未有人投票便已經定了。成功率與最高的一位相差 10 以內的真人之中，由這一局擲得最少的一位去做；同樣少便取成功率較高的，再同分取先進房的。真人全部倒下才輪到同行角色
export function bestActor(s, opt) {
  const own = opt.who && s.players.find(p => p.id === opt.who && !p.down); if (own) return own; // 只有這個人才想得到的做法，由這個人擲
  const star = opt.st && isNew(s) && WP.star(s); if (star) return star; // 主角缺席：由上場的人擲
  const no = isNew(s) && opt.st ? LR.mute(s, opt.st) : '', all = standing(s), ex = no && all.some(p => p.id !== no) ? no : '', up = humans(s).filter(p => !p.down && p.id !== ex), pool = up.length ? up : all.filter(p => p.id !== ex), sc = p => chance(s, p, opt, 0);
  if (up.length > 1) { const v = new Map(up.map(p => [p, sc(p)])), top = Math.max(...v.values()); return up.filter(p => v.get(p) >= top - MULTI.near).reduce((b, p) => (!b || (p.rn || 0) < (b.rn || 0) || ((p.rn || 0) === (b.rn || 0) && v.get(p) > v.get(b)) ? p : b), null); }
  return pool.reduce((b, p) => (!b || sc(p) > sc(b) ? p : b), null);
}
// 連過兩關的第二關：由另一位真人擲；只有一個人時，自己再擲一次
export const secondActor = (s, o, first) => { const up = humans(s).filter(p => !p.down && p !== first), sc = p => chance(s, p, { st: o.st2, mod: o.mod }, 0); return up.length ? up.reduce((b, p) => (sc(p) > sc(b) ? p : b)) : first; };
// 執行者以外有多少位真人支持這個選項。每一位令成功率提高
export const backers = (s, i, actor) => s.players.filter(p => s.votes[p.id] === i && p.id !== (actor && actor.id)).length;
export const teamSize = s => s.players.length;
// 真人最多四位。同行的內置角色由系統操控，不佔名額：單人必定有迴觀，多人由房主決定。日後新增同行者，在這裡加
export const PARTY_MAX = 4;
// 重看：出發前在 s.settings.re，未選過便接着看；出發後在 s.re（on 這一局是不是重看，main 原有的進度）
const canRe = s => { const p = s.players[0]; return isSolo(s) && !!p && (activeRe(p.re) || copyOf(p.pl, p.re)); };
export const replaying = s => (s.phase === 'lobby' ? canRe(s) && (s.settings.re === undefined ? activeRe(s.players[0].re) : s.settings.re) : !!(s.re && s.re.on));
const proj = s => replaying(s) && s.settings.pj !== false; // 有沒有投影同行。投影只說話，不是隊員
const projSay = (s, k) => (proj(s) ? '\n\n' + tell(s, RE.REPLAY.at[k]) : '');
// 這一局之後，重看的進度應該是怎樣。第一件事還未出現，便當作沒有開始過
export function reOf(s) { const r = s.re; if (!r) return null; if (!r.on) return fitRe(r); return r.n > r.n0 && !s.plot.o ? fitRe({ n: r.n0, b: r.b, k: r.k }) : fitRe({ n: r.n, b: s.plot.d ? r.n : r.b, k: r.k, p: s.plot }); }
export const reState = s => ({ can: canRe(s), on: replaying(s), active: isSolo(s) && !!s.players[0] && activeRe(s.players[0].re) });
export const mainPlot = s => (s.re && s.re.on ? s.re.main : s.plot);
export const companions = s => [...((isSolo(s) ? guideOn(s) : s.settings.guide) ? [HG] : []), ...(mateOn(s) ? [MATE] : [])];
// 單人的同行安排：最後一幕之前只有迴觀；之後兩位必定一起；全部看完才可以自由選擇，也可以自己一人
// 重看時讀的是重看的進度，所以必定只有迴觀同行
const prog = s => s.plot || (replaying(s) ? fitRe(s.players[0].re).p : (s.players[0] || {}).pl) || {};
export const canPick = s => isSolo(s) && !!prog(s).rp;
export const guideOn = s => isSolo(s) && !(canPick(s) && s.settings.hg === false);
export const mateOn = s => isSolo(s) && !!prog(s).d && !!prog(s).f && !(canPick(s) && s.settings.mate === false);
const mate = s => s.players.find(p => p.id === MATE.id && !p.down && !p.out);
// 舊版的單人冒險可能沒有迴觀：在下一次翻頁時加入，能力按已走過的層數補上
function lateJoin(s, out) {
  for (const c of [HG]) if (guideOn(s) && !s.gone && !s.players.some(p => p.id === c.id)) {
    const p = outfit(s, makePlayer(c.id, c)); for (const k of KEYS) p.stats[k] = Math.min(STAT_CAP, p.stats[k] + 3 * (s.layer - 1));
    p.hp = maxHp(s, p); p.self = maxSelf(s, p); s.players.push(p); out.push(`${c.name}坐在門邊，像是已經等了一會。她理了理披肩，跟了上來`); log(s, `${c.name}加入隊伍`);
  }
}

// 迴觀的專屬特質、武器、裝備和帶入物。舊存檔裡的她也由這裡換上
function outfit(s, p, c = HG) {
  delete p.bare; Object.assign(p, { trait: c.trait, skill: c.skill, ...c.gear, learn: [...new Set([...c.learn, ...(p.learn || [])])], ...(c === HG ? { ph: p.ph || 0 } : {}) });
  if (!s.relics.includes(c.relic)) s.relics.push(c.relic); return p;
}
/* 知覺滴漏：每局一次，首領戰和教學不算。單人時戰鬥立即結束，她離隊（狀態原封不動放在 s.gone），翻到下一稿或首領之前歸隊；多人時她退出這一場 */
const canDrip = (s, p) => s.phase === 'combat' && !s.drip && s.layer > 0 && !s.node.boss && s.node.id !== 'typo' && !p.ai && !!guide(s);
function drip(s, p, out) {
  s.drip = 1; out.push(`${p.name}剩下最後一點（知覺滴漏）`);
  if (isSolo(s)) { s.node.drip = p.id; return; }
  guide(s).out = true; s.dripT = fresh(s, 'dripteam', HG_DRIP_TEAM).replaceAll('{名字}', () => p.name); out.push('迴觀退出這一場戰鬥');
}
function dripAway(s, now) {
  const nd = s.node, p = s.players.find(q => q.id === nd.drip), hg = guide(s), first = !p.dr; p.dr = 1;
  const m = s.players.find(q => q.id === MATE.id); if (m) s.goneM = m; // 他跟着她走
  s.gone = hg; s.players = s.players.filter(q => q !== hg && q !== m); s.extra = 0; s.loot = 0; s.next = { go: nd.sb ? 'coda' : 'after' }; log(s, nd.n, '知覺滴漏');
  showResult(s, { type: 'result', n: '知覺滴漏', x: (first ? HG_DRIP[0] : fresh(s, 'drip', HG_DRIP.slice(1))).replaceAll('{名字}', () => p.name), fx: ['戰鬥結束了，沒有戰利品', '迴觀不在隊伍裡。走完這一稿，她便會回來'], from: 'combat', feed: nd.feed.slice(-6) }, now);
}
// 她歸隊：回傳一段文字，放進當時的畫面
// 一路上做過的事，首領登場時回顧。只記真人，存編號，顯示時才換成名字。每遇一次首領便由頭記起
function led(s, k, p, o = {}) {
  if (!s.layer || (p && (p.ai || (o.q && !s.players.some(x => x.id === o.q && !x.ai))))) return; const a = s.led || (s.led = []); if (a.filter(r => r.k === k && r.L === s.layer).length >= LED_TURN) return;
  a.push({ k, L: s.layer, s: s.story, ...(p ? { p: p.id } : {}), ...o }); if (a.length > LED_MAX) { const i = ['rest', 'take', 'word'].map(k => a.findIndex(r => r.k === k)).find(i => i >= 0); a.splice(i ?? 0, 1); }
}
const quoted = x => String(x).replace(/「/g, '『').replace(/」/g, '』');
function meetBoss(s, id) {
  const who = i => { const p = s.players.find(p => p.id === i); return p && !p.away ? p.name : ''; }, tale = k => (STORIES[k] ? STORIES[k].n : ''), it = k => (EQUIP[k] ? EQUIP[k].n : k);
  const rows = (s.led || []).filter(r => (!r.p || who(r.p)) && (!r.q || who(r.q)) && tale(r.s) && (!r.s2 || tale(r.s2))).map(r => ({ ...r, s: tale(r.s), ...(r.s2 ? { s2: tale(r.s2) } : {}), ...(r.p ? { p: who(r.p) } : {}), ...(r.q ? { q: who(r.q) } : {}), ...(r.it ? { it: it(r.it) } : {}), ...(r.st ? { st: STATS[r.st] } : {}), ...(r.w ? { w: quoted(r.w) } : {}), ...(r.was ? { was: quoted(r.was) } : {}) }));
  const x = entrance(id, rows, { you: isSolo(s) ? '你' : '你們', known: !s.ledO, rnd: () => rnd(s), one: (k, a) => fresh(s, 'boss-' + k, a), draft: draftName, open: s.endless ? '頁尾傳來熟悉的聲音。它又在等你們了，而且這次讀得更仔細。' : '' }); s.led = []; delete s.ledO; return x;
}
// 遇到哪一位首領：修補和改寫哪樣做得多，哪一位便較常出現，但沒有必然。上一次遇過的一位，這次機會略低。改字本身不計，只計選了甚麼做法
const BOSS_MIN = 0.25, BOSS_LAST = 0.2;
export function proofChance(s) {
  const { m, r } = s.tend, ps = s.players.filter(p => !p.ai), last = k => (k === 'proof' ? -1 : k === 'ever' ? 1 : 0), seen = s.boss ? last(s.boss) : ps.reduce((n, p) => n + last(p.lb), 0) / Math.max(1, ps.length);
  return Math.max(BOSS_MIN, Math.min(1 - BOSS_MIN, 0.5 + 0.5 * (r - m) / (r + m + 2))) + BOSS_LAST * seen;
}
function comeBack(s) { if (!s.gone) return {}; s.players.push(s.gone); s.gone = null; if (s.goneM) { s.players.push(s.goneM); delete s.goneM; } return { back: fresh(s, 'hgback', HG_BACK) }; }

/* ---------- 改字 ---------- */
// 得到一個字囊裡沒有的字；字囊滿了便得不到。from：限定從哪些字裡選
// s.w6：這一局用哪六個字，出發時抽三個舊的、三個新的。沒有這一欄的是更新前已經出發的冒險，照舊用原本六個
export const wordsOf = s => s.w6 || OLD_WORDS;
function drawWords(s) { const want = s.players.map(p => p.kp && p.kp.w).filter(Boolean), three = a => { const b = shuffle(s, a); return [...b.filter(w => want.includes(w)), ...b.filter(w => !want.includes(w))].slice(0, 3); }; s.w6 = [...three(OLD_WORDS), ...three(NEW_WORDS)]; }
function giveWord(s, from = wordsOf(s)) {
  s.words = s.words || []; if (s.words.length >= BAG_MAX) return null;
  const can = a => a.filter(w => !s.words.includes(w)), pool = can(from).length ? can(from) : can(wordsOf(s)), w = pick(s, pool); if (!w) return null;
  s.words.push(w); return w;
}
// 玩家親手寫的字：整理之後是空的，或者寫了兩位同行者的名字，都不算
export const okBlank = x => { const t = fitBlank(x); return t.includes(HG.name) || t.includes(MATE.name) ? '' : t; };
// 空白的字放得進哪些句子：故事裡的事件和個人的誘惑。單人劇情和多人暗線有自己的安排，放不進去
export const blankAt = nd => !!nd && !!nd.edit && !nd.prac && nd.ch === undefined && !nd.see2 && !nd.mt;
const inkIn = (t, x, name) => t.replace(/\{(字|名字)\}/g, (_, k) => (k === '字' ? x : name));
// 寫下之後的結果：四組抽一組，組內抽一句。stay：寫完故事還會繼續，所以給得少一點，禮物也少一半機會
const BLANK_STAY = { heal: { hpAll: 2 }, self: { selfAll: 2 }, ink: { ink: 3 }, gift: { equip: 1 } };
function blankEnd(s, x, name, stay) { const ks = Object.keys(BLANK_OK), g = pick(s, stay ? [...ks, ...ks.filter(k => k !== 'gift')] : ks); return { ok: inkIn(fresh(s, 'blank-' + g, BLANK_OK[g].x), x, name), fx: stay ? BLANK_STAY[g] : BLANK_OK[g].fx }; }
// 自己寫的字必定多出一個從來沒有人用過的做法。每個故事十組，種類按次序固定（WAY_K）
function ownWay(s, nd, x, by, half, more = {}) {
  const L = OWN_WAY[s.story]; if (!L) return; const i = L.indexOf(fresh(s, 'bway-' + s.story, L)), fx = WAY_FX[WAY_K[i]];
  nd.o.push({ t: inkIn(L[i][0], x, by), tend: '', ok: inkIn(L[i][1], x, by), okf: half ? halve(fx) : fx, gw: BLANK, tx: x, by, ...more });
}
// 選了那個做法，字便跟着走。s.bo = [{ x 字, n 誰寫的, L 哪一稿, g 替你們擋一下, e 之後有人提起 }]，用過便刪去 g、e
function keepOwn(s, o) { s.bo = [...(s.bo || []), { x: o.tx, n: o.by, L: s.layer, g: 1, e: 1 }].slice(-4); }
function ownEcho(s, node) { const b = (s.bo || []).find(b => b.e && b.L < s.layer); if (!b || node.past) return; delete b.e; node.past = inkIn(fresh(s, 'becho', OWN_ECHO), b.x, b.n); }
const ownGuard = s => { const nd = s.node, b = nd.se && nd.id !== 'typo' && (s.bo || []).find(b => b.g); if (!b) return false; delete b.g; feed(s, { turn: inkIn(fresh(s, 'bguard', OWN_GUARD), b.x, b.n).replaceAll('{敵}', () => nd.n) }); feed(s, { note: `「${b.x}」擋下了這一招，沒有人受傷` }); return true; };
const ownLast = s => { const b = (s.bo || []).at(-1); return b && s.ending !== OWN_END ? '\n\n' + inkIn(fresh(s, 'blast', OWN_LAST), b.x, b.n) : ''; };
// 最近一次親手寫的字：先看這一局，再看收藏
function wroteOf(s) { const f = o => Object.values(o || {}).filter(e => e.w === BLANK && okBlank(e.x)).sort((a, b) => b.t - a.t)[0], me = s.players.find(p => !p.ai), e = f(s.done) || f(me && me.ed); return e ? okBlank(e.x) : ''; }
// 玩家收藏裡改過的字：{ 事件: { w 字, x 親手寫的字, n 當時改字的角色, t 時間 } }。不認識的一律不要
export function fitEdits(x) { const o = {}; for (const id of Object.keys(EDITS)) { const e = x && typeof x === 'object' && Object.hasOwn(x, id) && x[id]; const own = e && e.w === BLANK, x2 = own ? okBlank(e.x) : ''; if (e && typeof e.w === 'string' && (own ? x2 : Object.hasOwn(EDITS[id].to, e.w))) o[id] = { w: e.w, ...(own ? { x: x2 } : {}), n: clean(e.n, 12) || '無名氏', t: Number.isFinite(e.t) ? e.t : 0 }; } return o; }
// 從全隊的收藏裡隨機抽一個改過的版本，只留一句痕跡，沒有選項，也沒有收益。結果放進狀態，重連也不會變
// v0.56 或以前走到一半的一幕，可能仍有「走進那個版本」（o.past、o.pw），照舊可以選
const hasPast = (s, id) => !!EDITS[id] && s.players.some(p => !p.ai && p.ed && p.ed[id]);
function pastVersion(s, node) {
  const all = s.players.filter(p => !p.ai && p.ed && p.ed[node.id]).map(p => p.ed[node.id]); if (!all.length) return;
  const c = pick(s, all), { n } = c, e = toOf(node.id, c); if (!e) return;
  const m = { 版本: version(node.x, node.edit, e.a), 名字: n };
  node.past = fresh(s, 'past', PAST).replace(/\{(版本|名字)\}/g, (_, k) => m[k]).replace('。』，', '』，');
  s.pastN = 1;
}
// 屬於某個人的文字：因特質、技能或外貌而留意到的事、旁人的反應，以及只有這個人才有的做法
// 三類輪流出現，用得最少的先用。做法由那個角色執行；預兆必定來自同一個人。迴觀從不參與
const cast = s => s.players.filter(p => !p.ai && !p.away && !p.down);
const KINDS3 = ['trait', 'look', 'skill'];
const least = (s, rec, keys) => { const m = Math.min(...keys.map(k => rec[k] || 0)); return pick(s, keys.filter(k => (rec[k] || 0) === m)); };
// 這個人符合條件嗎？符合便回傳 { k 哪一類, n 名稱, words 代入的外貌 }
function fits(p, cond) {
  for (const c of cond.split('|')) {
    const [k, a, b] = c.split(':');
    if (k === 'trait' && p.trait === a) return { k, n: TRAITS[a].n };
    if (k === 'skill' && skillsOf(p).includes(a)) return { k, n: SKILLS[a].n };
    if (k === 'look') { const m = lookFits(p, a, b); if (m) return { k, n: LOOKS[m.f].n, ...m }; }
  }
  return null;
}
// 看穿着改變結果：選項不變，只多一句預兆；穿着的人仍然穿着，選了那個做法，結果便不同。文字在 set-text.js 的 WEAR
const WORN_AT = { hood1: { g: 'cloak', i: 0, okf: { equip: 1, hpAll: 2 }, nof: { selfAll: -1 } }, hood4: { g: 'axe', i: 2, okf: { ink: 6 }, mark: 'tally' } };
const wearer = (s, id) => (Object.hasOwn(WORN_AT, id) ? cast(s).find(p => p[EQUIP[WORN_AT[id].g].k] === WORN_AT[id].g) : null);
// 按這一套穿了幾件分兩段（文字是 WEAR 的 1 和 3）：看隊中穿得最多的一位，標了 worn 的做法便有不同的結果
const suited = (s, id) => { if (Object.hasOwn(WORN_AT, id) || !Object.hasOwn(WORN, id)) return null; const p = cast(s).sort((a, b) => setCount(b, s.story) - setCount(a, s.story))[0], n = p ? setCount(p, s.story) : 0; return n ? { p, n, W: WORN[id][n > 2 ? 3 : 1] } : null; };
function wornLead(s, node) { const z = suited(s, node.id); if (z) { node.wr = { id: z.p.id, x: z.W.see.replaceAll('{名字}', () => z.p.name) }; return; } const p = wearer(s, node.id); if (p) node.wr = { id: p.id, x: WORN[node.id].see.replaceAll('{名字}', () => p.name) }; }
function wornTale(s, nd, i) { if (nd.wr && nd.o[i].worn) { const z = suited(s, nd.id), f = t => t.replaceAll('{名字}', () => z.p.name), o = nd.o[i]; return z && { p: z.p, o: { ...o, ok: f(z.W.ok), okf: z.W.okf, no: f(z.W.no), nof: z.W.nof }, fx: `因為${z.p.name}穿着${z.n > 2 ? `整套「${setName(s.story)}」` : `「${setName(s.story)}」其中${['', '一', '兩'][z.n]}件`}，事情有了不同` }; } if (!Object.hasOwn(WORN_AT, nd.id)) return null; const o = nd.o[i], p = nd.wr && i === WORN_AT[nd.id].i && wearer(s, nd.id), W = WORN[nd.id], A = WORN_AT[nd.id]; if (!p) return null; const f = t => t.replaceAll('{名字}', () => p.name); return { p, o: { ...o, ok: f(W.ok), okf: A.okf, ...(A.mark ? { mk: A.mark } : {}), ...(o.st ? { no: f(W.no), nof: A.nof } : {}) }, fx: `因為${p.name}${EQUIP[A.g].k === 'hand' ? '拿着' : '穿着'}「${EQUIP[A.g].n}」，事情有了不同` }; }
export function waysOf(s, id, ps = cast(s)) {
  const out = [], pay = w => inkHere(s) + Math.min(0, w.okf.ink || 0) >= 0;
  for (const p of ps) { const o = (WAY[id] || {})[p.trait]; if (o && pay(o)) out.push({ p, w: { ...o, see: SEE[id][p.trait] }, k: 'trait', n: TRAITS[p.trait].n }); for (const w of WAYS[id] || ERRAND_WAY[id] || []) { const f = pay(w) && fits(p, w.c); if (f) out.push({ p, w, ...f }); } }
  return out;
}
// 旁人提到外貌的一句。每個角色選過的項目輪流提，提得最少的先提
function lookLine(s, at) {
  const rec = s.lk || (s.lk = {}), all = cast(s).flatMap(p => lookList(p).map(([k, x, c]) => ({ p, k, x, c, id: p.id + ':' + k }))).filter(l => linesFor(l.k, l.c, at).length && (rec[l.id] || 0) <= s.layer && (at === 'any' || !rec[at + ':' + l.id])); if (!all.length) return null; // 同一項每一稿大約提一次
  const l = pick(s, all.filter(y => (rec[y.id] || 0) === Math.min(...all.map(z => rec[z.id] || 0)))), pool = linesFor(l.k, l.c, at), own = at === 'any' ? linesFor(l.k, l.c, 'own') : [];
  rec[l.id] = (rec[l.id] || 0) + 1; if (at !== 'any') rec[at + ':' + l.id] = 1;
  const x = own.length && rnd(s) < 0.4 ? fresh(s, `look-${l.k}-${l.c}`, own) : fresh(s, `look-${at}-${l.k}`, pool);
  return { id: l.p.id, k: 'look', f: l.k, x: fillLook(x, l.p.name, { ...lookWords(l.p), [l.k]: l.x }) };
}
function personView(s, node) {
  const gone = isNew(s) && s.did ? LR.gone(s) : '', ps = cast(s).filter(p => p.id !== gone); if (!ps.length) return;
  const rec = s.pk || (s.pk = {}), ways = waysOf(s, node.id, ps);
  if (ways.length) {
    const k = least(s, rec, KINDS3.filter(k => ways.some(y => y.k === k))), y = pick(s, ways.filter(y => y.k === k)), say = t => fillLook(t, y.p.name, y.words || {}), { t, tend, ok, okf, see, st, mod, no, nof } = y.w;
    rec[k] = (rec[k] || 0) + 1; if (y.f) { s.lk = s.lk || {}; s.lk[y.p.id + ':' + y.f] = (s.lk[y.p.id + ':' + y.f] || 0) + 1; }
    node.see = { id: y.p.id, k, x: say(see), ...(y.f ? { f: y.f } : {}) }; node.o.push({ t: say(t), tend, ok: say(ok), okf, ...(st ? { st, mod, no: say(no), nof } : {}), who: y.p.id, by: k, bn: y.n }); return;
  }
  const p = pick(s, ps), sn = s.sn || (s.sn = {}), can = [];
  // 通用句每稿最多一次；加長了的故事，後半再多一次
  const g2 = isNew(s) && (s.act || 0) > 1 ? s.layer + 0.5 : s.layer; if (SEE[node.id] || !(s.glanceL >= g2)) can.push('trait'); if (ps.some(q => lookList(q).length)) can.push('look'); if (!can.length) return;
  const k = least(s, sn, can); sn[k] = (sn[k] || 0) + 1;
  if (k === 'look') { const l = lookLine(s, 'any'); if (l) node.see = l; if (l || !can.includes('trait')) return; }
  let x; if (SEE[node.id]) x = SEE[node.id][p.trait]; else { s.glanceL = g2; x = fresh(s, 'glance-' + p.trait, GLANCE[p.trait]); }
  node.see = { id: p.id, k: 'trait', x: fillLook(x, p.name, {}) };
}
const seen = (s, node, at, odds = 1) => { if (odds < 1 && rnd(s) >= odds) return node; const x = lookLine(s, at); if (x) node.see = x; return node; };
// 改字的條件：過半數在線的真人同意。平手、逾時或有人離線都不會自動用去字和墨
// 多人時由提出的人付墨，所以要看那個人（p）有沒有；結算時已經付不起或不在場，那一項便作廢
// 教學帶着做的第一次不用墨
export const freeEdit = s => !!s.node && !!s.node.teach && (!s.node.ed || !!s.node.prac);
export const canEdit = (s, w, p) => (w === BLANK ? hasBlank(s, p) : (s.words || []).includes(w)) && (freeEdit(s) || inkOf(s, p) >= EDIT_INK);
const payer = (s, o) => (s.purse ? s.players.find(p => p.id === o.pid) : null);
export const editNeed = s => Math.floor(voters(s).length / 2) + 1;
// 同意某一項的人數（要過半數的選項用）
const editVotes = (s, i) => voters(s).filter(p => s.votes[p.id] === i).length;
// 這一幕接受哪些字：這一局的六個字、手上已有的字都可以（改字練習借來的兩個，不一定在這一局之內），單人劇情只有自己的三個
export const canWord = (s, id, w) => (Object.hasOwn(EDITS2, id) ? wordsOf(s).includes(w) || (WORDS.includes(w) && (s.words || []).includes(w)) : !!EDITS[id] && Object.hasOwn(EDITS[id].to, w));
// 換上這個字之後的詞。沒有逐幕寫過的新字，直接顯示那個字
export const wordTo = (id, w) => { const e = EDITS2[id], o = toOf(id, { w }); return e && Object.hasOwn(e.plain, w) ? e.plain[w].a : o ? o.a : w; };
const trim = x => x.replace(/^[，。]+|[，。]+$/g, ''), wasOf = nd => (nd.ed ? trim(nd.ed.a) : nd.edit);
// 試過的字和已經找到出路的一幕，都不可再改。st 是這一幕試過的字
export const shut = nd => !!nd.ed && !!nd.ed.g;
export const tried = (nd, w) => !!nd.ed && (nd.ed.st || []).includes(w);
// 句子換了：加了甚麼選項或刪了甚麼選項之後，舊畫面按下的編號便不算數
const turned = nd => { nd.ep = (nd.ep || 0) + 1; };
/* ---------- 改字的提議 ---------- */
// nd.ask = { w 字, tx 自己寫的, by 誰提出, yes, no, n 第幾個提議 }。與選項的票完全分開，同時只有一個；過半數附議便立即改，不可能過半便作罷
// nd.nay：各人在這一幕提過而不成的寫法，不可再提。nd.asked：上一個提議的下場
export const ASK_MS = 20000;
export const askKey = (w, tx) => (w === BLANK ? '＝' + tx : w);
export const naySaid = (nd, id, w, tx) => (((nd.nay || {})[id]) || []).includes(askKey(w, tx));
export const askText = (nd, w, tx) => ({ was: wasOf(nd), a: w === BLANK ? tx : trim(wordTo(nd.id, w)) });
function openAsk(s, me, w, tx, now) {
  const nd = s.node; nd.askN = (nd.askN || 0) + 1; delete nd.asked; nd.ask = { w, ...(w === BLANK ? { tx } : {}), by: me.id, yes: { [me.id]: 1 }, no: {}, n: nd.askN };
  const x = nd.askX || (nd.askX = {}); if (s.deadline && s.deadline - now < ASK_MS && !x[me.id] && voters(s).length > 1) { x[me.id] = 1; s.deadline = now + ASK_MS; } // 剩下的時間太少便補到 20 秒，每人每幕一次
}
function settleAsk(s, now, gone) {
  const nd = s.node, q = nd && nd.ask; if (!q || s.phase !== 'vote') return;
  const by = s.players.find(p => p.id === q.by), vs = voters(s), need = editNeed(s), n = k => vs.filter(p => q[k][p.id]).length, t = askText(nd, q.w, q.tx), off = k => { delete nd.ask; nd.asked = { k, by: by ? by.name : '', ...t }; };
  if (!by || by.away || !canEdit(s, q.w, by)) return off('void');
  if (gone && vs.length < 2) return off('alone'); // 其他人都離線了：不可自動用去字和墨，由留下的人自己再決定
  if (n('yes') >= need) { delete nd.ask; return doEdit(s, { word: q.w, tx: q.tx, by: by.name, pid: by.id }, '', now); }
  if (vs.length - n('no') < need) { nd.nay = { ...nd.nay, [by.id]: [...((nd.nay || {})[by.id] || []), askKey(q.w, q.tx)] }; off('no'); }
}
// 多出來的一條路。選了它，才算改了這個故事
function wayOut(s, nd, w, by, more = {}) {
  const main = !Object.hasOwn(EDITS2, nd.id), e = EDITS[nd.id].to[w]; nd.o.push({ t: main ? MAIN_NEXT.t : goodOf(nd.id, w).t, tend: '', ok: nd.type === 'tempt' ? temptFill(s.players.filter(p => nd.t.includes(p.id)), e.ok) : e.ok, okf: e.fx, gw: w, by, ...more });
}
// 同意改字之後：只換掉句子，留在原處重新投票。普通的字故事照舊走；有些字會多出一條路
function doEdit(s, o, how, now) {
  const nd = s.node, main = !Object.hasOwn(EDITS2, nd.id), own = o.word === BLANK, by = payer(s, o) || s.players.find(p => p.id === o.pid) || s.players.find(p => !p.ai), w = own ? sameAs(nd.id, o.tx) : o.word, good = w && (main || goodOf(nd.id, w)), was = wasOf(nd), a = own ? o.tx : wordTo(nd.id, w), first = !nd.ed, out = [], fx = [];
  let x, half = s.bkN; if (own) { if (s.purse) { by.blank = 0; s.bkL = s.layer; s.bkN = (s.bkN || 0) + 1; } else s.blank = 0; s.bw = o.tx; } else s.words = s.words.filter(y => y !== o.word);
  const free = freeEdit(s); if (!free) { payInk(s, by, EDIT_INK); T_.spend(by, EDIT_INK); } fx.push(`${s.purse ? by.name : ''}用去${own ? '空白的字' : `「${o.word}」`}${free ? '，這一次不用墨' : `和 ${EDIT_INK} 滴墨`}`);
  if (good) x = main ? MAIN_NEXT.x : good.x;
  else if (own) { const e = blankEnd(s, o.tx, o.by, true); s.loot = 0; apply(s, half ? halve(e.fx) : e.fx, by, out); if (s.loot) { s.loot = 0; nd.loot = 1; out[out.length - 1] = '發現了裝備，這一幕完結之後，每人可以挑一件'; } x = e.ok; s.done = { ...s.done, [nd.id]: { w: BLANK, x: o.tx, n: o.by, t: now } }; }
  else x = (EDITS2[nd.id].plain[w] || {}).x || fresh(s, 'any-' + w, ANY[w] || ANY_X);
  let gain = ''; if (first && !nd.prac) { // 同一幕只算一次。練習的一頁不計
    s.edT = (s.edT || 0) + 1; tick(by, 'e'); if (!own || good) { const d = heal(s, by, 'self', 1); gain = fresh(s, 'gain', GAIN); if (d) out.push(`${by.name} 自我 +1`); else if (good) { ownInk(s, by, 1); out.push(`${s.purse ? by.name + ' ' : ''}墨滴 +1`); } }
    const t = {}; step(s, 'edit', t); if (own && plotOn(s)) bit(s, t, 'road', inkIn(fresh(s, 'bhg', P.BLANK_HG), o.tx, o.by)); if (t.bits) nd.bits = [...(nd.bits || []), ...t.bits]; out.push(...(t.fx || []));
  }
  if (own) ownWay(s, nd, o.tx, o.by, half);
  s.lastW = o.word; nd.ed = { a, x, by: o.by, st: [...((nd.ed || {}).st || []), ...(own ? [] : [o.word]), ...(own && w ? [w] : [])], ...(gain ? { gain } : {}), fx: [...fx, ...out], ...(how ? { how } : {}), ...(good ? { g: w } : own ? { g: BLANK } : {}), ...(own ? { tx: o.tx } : {}) };
  nd.ed.rx = fresh(s, good || own ? 'edfit' : 'edoff', good || own ? ED_FIT : ED_OFF); if (!main && !nd.prac && nd.type !== 'tempt') led(s, own ? 'blank' : 'word', by, own ? { w: o.tx } : { was, w: trim(a) });
  delete nd.ask; delete nd.asked; if (good) wayOut(s, nd, w, o.by, own ? { tx: o.tx } : {}); if (good || own) noMoreW(nd);
  if (!main && !nd.prac) { if (!good) T_.missed(s); T_.mark(s, 'edit'); T_.flush(s, nd); }
  turned(nd); s.votes = {}; s.now = now || s.now; armTimer(s); log(s, nd.n, `把「${was}」改成「${trim(a)}」`, null, nd.ed.fx); if (!standing(s).length) checkWipe(s);
}

/* ---------- 用上帶着的經歷 ---------- */
// 走到用得着的一幕：角色先察覺，由主人自己決定用不用，不可自動發動。nd.rc = [{ id 誰, i 第幾段經歷, k 種類, x 察覺的一句（同一人只說一次）, st 1 用了 2 先不用 }]
const recOf = (s, c) => { const p = s.players.find(p => p.id === c.id); return p && p.bk && p.bk.x[c.i]; };
const noMoreW = nd => { for (const c of nd.rc || []) if (c.k === 'w' && !c.st) c.st = 2; };
const canTake = (s, k) => !s.errand && !s.errandN && s.layer <= 3 && !s.endless && !!errandOf(k);
// 專屬做法填回當時的外貌。填不齊便當作用不着
function wayBack(p, r) { const f = wayFor(r.e, r.t); if (!f) return null; const L = lookWords(p), v = t => fillLook(t.replace(/\{([^{}]+)\}/g, (m, k) => f.m[k] ?? m), p.name, L), o = { t: r.t, tend: f.w.tend, ok: v(f.w.ok), okf: f.w.okf }; return /\{[^{}]+\}/.test(o.ok) ? null : o; }
const optOf = (nd, r) => nd.o.findIndex(o => o.st && o.t === r.t && !o.mutx && !o.fl && !o.who);
function carriedHere(s, id) {
  const e = EVENTS.find(e => e.id === id), out = []; if (!e) return out;
  for (const p of cast(s)) ((p.bk || {}).x || []).forEach((r, i) => { if (!(p.ru || []).includes(i) && (usable(r) || r.k === 'o') && (r.k === 'e' ? r.s === s.story && errandOf(r.s).from === firstOf(id) && canTake(s, r.s) : r.e === id) && !(r.k === 'o' && !wayBack(p, r))) out.push({ id: p.id, i, k: r.k }); });
  return out;
}
function notice(s, node, list) {
  const said = {}; node.rc = list.filter(c => { const p = s.players.find(p => p.id === c.id), r = p.bk.x[c.i]; return c.k === 'g' ? optOf(node, r) >= 0 : c.k !== 'o' || !node.o.some(o => o.who === c.id && o.t === r.t); });
  for (const c of node.rc) if (!said[c.id]) { const p = s.players.find(p => p.id === c.id), k = NOTICE[p.persona] ? p.persona : 'calm'; said[c.id] = 1; c.x = fillRec(fresh(s, 'notice-' + k, NOTICE[k]), recOf(s, c), p.name); }
  if (!node.rc.length) delete node.rc;
}
function addOption(s, o) { s.node.o.push(o); turned(s.node); }
function useRec(s, me, j, on) {
  const nd = s.node, c = (nd.rc || [])[j]; if (!c || c.id !== me.id || c.st || me.down) return false; if (!on) { c.st = 2; return true; }
  const r = recOf(s, c), rc = { id: c.id, i: c.i }; if (!r) return false;
  if (c.k === 'w') { if (shut(nd)) return false; delete nd.ask; delete nd.asked; const mine = r.w === BLANK; if (mine) ownWay(s, nd, r.x, me.name, true, { rc }); else wayOut(s, nd, r.w, me.name, { rc }); nd.ed = { a: toOf(nd.id, r).a, x: mine ? blankEnd(s, r.x, me.name, true).ok : goodOf(nd.id, r.w).x, by: me.name, st: (nd.ed || {}).st || [], g: r.w, rc: 1, rx: fresh(s, 'edfit', ED_FIT), fx: [] }; s.votes = {}; turned(nd); armTimer(s); }
  else if (c.k === 'g') { const i = optOf(nd, r); if (i < 0) return false; Object.assign(nd.o[i], { sure: 1, rc }); }
  else if (c.k === 'o') { const o = wayBack(me, r); if (!o) return false; addOption(s, { ...o, who: me.id, rc }); }
  else { const e = errandOf(r.s), i = int(s, e.o.length), o = e.o[i]; addOption(s, { t: TOLD_BACK.opt, tend: 'm', ok: fillRec(fresh(s, 'told', TOLD_BACK.x), r, me.name), okf: o.okf || {}, back: r.s, ki: i, rc }); }
  c.st = 1; c.u = fillRec(fresh(s, 'use-' + c.k, USE[c.k]), r, me.name); if (c.k === 'w') noMoreW(nd); return true;
}

/* ---------- 碎片與跨頁 ---------- */
// 手上的碎片。不認識的種類（例如來自較新的版本）當作沒有
export const shardsOf = s => (s.shards || []).filter(isMotif);
const deadEnd = s => s.layer % LAYERS === 0; // 有首領守着的一稿：不能跨頁，也不會得到碎片
const SHARD_P = [0.7, 1], SHARD_ACT = [0.4, 0.6], SHARD_OWN = 0.6; // 手上有零塊、一塊時，每個事件出現別處做法的機會；碎片跟隨眼前故事的機會。數值由模擬調校
// 跨頁要用幾塊碎片，以及此刻能不能跨頁。有些故事的牆較薄，有些故事要先走一段路
const thinWall = s => ['candy', 'perseus'].includes(ruleOf(s)), shutIn = s => ruleOf(s) === 'rapunzel' && s.act < 2;
export const leapCost = s => (thinWall(s) ? 1 : SHARD_MAX);
const canLeap = s => !deadEnd(s) && shardsOf(s).length >= leapCost(s) && !shutIn(s);
const canShard = s => !deadEnd(s) && shardsOf(s).length < SHARD_MAX;
const errandNow = s => (s.errand ? errandOf(s.errand) : null);
// 這塊碎片屬於哪一種意象。帶着託付時偏向要去的地方
function motifFor(s) {
  const all = Object.keys(MOTIFS).filter(isMotif), own = TAGS[s.story].filter(isMotif), e = errandNow(s), rest = all.filter(k => !own.includes(k));
  if (e && rnd(s) < SHARD_OWN) return e.to;
  return pick(s, own.length && (!rest.length || rnd(s) < SHARD_OWN) ? own : rest);
}
function gainShard(s, m, out) {
  if (!isMotif(m) || shardsOf(s).length >= SHARD_MAX) return;
  s.shards = [...shardsOf(s), m]; out.push(`得到一塊「${MOTIFS[m].n}」的碎片，現在有 ${s.shards.length}／${SHARD_MAX} 塊`);
  if (s.shards.length >= leapCost(s)) s.lp = 1; // 剛湊齊：下一個停頓便問要不要走進夾縫
}
// 分岔口多出的一條路。只透露縫裡的聲音，不透露是哪個故事
function leapOption(s) {
  const e = errandNow(s), ms = e ? [e.to] : [...new Set(shardsOf(s))];
  return { t: leapCost(s) < 2 ? LEAP.t1 : LEAP.t, n: leapCost(s), d: LEAP.d.replace('{聲音}', ms.map(m => MOTIFS[m].hint).join('和')), leap: true };
}
// 跨到另一個故事，算是下一稿。先定意象，再抽有這個意象的故事，優先抽未去過的，不會抽到眼前這個
function leap(s, now) {
  if (askKept(s, now, { go: 'leap' }) || askBack(s, now, { go: 'leap' })) return;
  const from = s.story, e = errandNow(s), m = e ? e.to : pick(s, shardsOf(s)), ok = a => a.filter(k => k !== from && STORIES[k]), can = ok(storiesOf(m)).length ? ok(storiesOf(m)) : ok(Object.keys(STORIES)), left = can.filter(k => !s.seen.includes(k));
  const left1 = shardsOf(s).slice(); left1.splice(Math.max(0, left1.indexOf(m)), 1); s.shards = leapCost(s) < 2 ? left1 : []; s.from = from; s.pace = 0; s.extra = 0; s.moved = 0; s.next = null; s.stats.leaps = (s.stats.leaps || 0) + 1; log(s, '分岔的句子', LEAP.t); const to = pick(s, left.length ? left : can); led(s, 'leap', null, { s2: to });
  enter(s, { story: to, mut: pickMut(s), leap: m, from }, now);
}
// 剛湊齊碎片，而接下來不是分岔口：先問一次。不走便照原定的方向（to）繼續，碎片留到之後的分岔口再用
function askLeap(s, now, to) {
  if (!s.lp || !canLeap(s)) return false; s.lp = 0; const o = leapOption(s), A = actsOf(s), end = to.go === 'coda' || (to.go === 'after' && s.did && s.act + 1 >= A.acts.length);
  if (end) o.d = o.d.replace(LEAP.cut, LEAP.cutEnd); if (to.go === 'door') o.d = o.d.replace(LEAP.cut, '');
  openVote(s, { type: 'path', to, n: LEAP.n, x: fresh(s, 'ask', LEAP.ask), o: [{ t: fresh(s, 'stay', LEAP.stay), d: LEAP.keep, stay: true }, o] }, now); return true;
}
const named2 = (x, m) => x.replace(/\{(名字|痕跡|託付)\}/g, (_, k) => m[k]);
// 翻到新的一稿時多出的句子：跨過來的一刻、有人認得來處、帶着託付上路
function arrival(s, o) {
  const p = pick(s, humans(s).length ? humans(s) : s.players), e = errandNow(s), x = {};
  if (o.leap) { x.pass = fresh(s, 'pass-' + o.leap, PASS[o.leap]); x.carry = named2(fresh(s, 'known', KNOWN), { 名字: p.name, 痕跡: pick(s, TRACE[o.from]) }); }
  if (e && !TAGS[s.story].includes(e.to)) x.toting = named2(fresh(s, 'carrying', CARRYING), { 名字: p.name, 託付: e.it });
  return x;
}
// 託付去到了：在這個故事的第一個事件之前多一幕
function openErrand(s, now) {
  const e = errandNow(s); if (!e || !TAGS[s.story].includes(e.to)) return false;
  const node = { type: 'errand', id: errandId(s.errand), n: e.n, x: e.x, o: e.o.map(({ k, d, ...o }) => ({ ...o })) };
  s.errand = null; s.dn = (s.dn || 0) + 1; if (s.rl) s.rl.hair = (s.rl.hair || 0) + 1; if (isNew(s)) LR.detour(s); personView(s, node); openVote(s, node, now); return true; // 託付當作繞了一次路
}
// 事件的流動位置，只放一項。次序：帶着來處的做法、接受託付、別處的做法、異變選項（回傳 null）
function flexFor(s, id) {
  if (s.from) { const c = CARRY[s.from]; s.from = null; if (c) { const [t, ok, okf] = pick(s, c); return { t, ok, okf, fl: 'carry' }; } }
  const e = errandOf(s.story); if (!actsOf(s) && e && e.from === id && !s.errand && !s.errandN && s.layer <= 3 && !s.endless) return { t: e.take[0], ok: e.take[1], okf: { errand: s.story }, fl: 'take' };
  const free = canShard(s) && s.used.length > 1;
  if (free && rnd(s) < (actsOf(s) ? SHARD_ACT : SHARD_P)[shardsOf(s).length]) { const m = motifFor(s), [t, ok] = fresh(s, 'bor-' + m, BORROW[m]); return { t, ok, okf: { shard: m }, fl: 'shard', m }; }
  return null;
}

/* ---------- 旁白說錯了 ---------- */
// 自我受過傷的真人角色（shaky）：第一次跌到九成便算，其後要跌到六成，走到營火前，會被旁白說錯一件事。全隊每一稿最多一次。迴觀從不參與
const SHAKY = 0.6, SHAKY_1 = 0.9; // 數值由模擬調校。這一局還未遇過，便放寬一點，令多數冒險至少遇到一次
const lookFacts = (s, p) => shuffle(s, lookList(p).map(([k, x]) => LOOKS[k].f(x)));
function openSlip(s, then, now) {
  if (s.slipL === s.layer) return false;
  const can = s.players.filter(p => !p.ai && !p.down && !p.away && p.shaky).map(p => ({ p, own: p.facts || [], all: [...(p.facts || []), ...lookFacts(s, p), ...factsOf(p)] })).filter(x => x.all.length > 1); if (!can.length) return false;
  const { p, own, all } = pick(s, can), real = own.length > 1 ? shuffle(s, own).slice(0, 2) : all.slice(0, 2);
  const mates = s.players.filter(q => !q.ai && q.id !== p.id).flatMap(q => q.facts || []).filter(x => !all.includes(x)), fake = mates.length ? pick(s, mates) : fresh(s, 'false', SL.FALSE.filter(x => !own.includes(x)));
  s.slipL = s.layer; p.shaky = false; const list = shuffle(s, [...real, fake]);
  // 一小幕：故事停下來（x）、旁白的開場白（gr）、三句介紹（f，畫面才代入那件事）、說完之後（ask，單人、隊友、本人各看一組）
  const m = { 名字: p.name }, say = (k, a) => SL.fillSlip(fresh(s, 'sl' + k, a), m), gr = s.slipR === undefined ? say('g', SL.GREET) : s.slipR ? say('r', SL.AGAIN_RIGHT) : say('w', SL.AGAIN_WRONG);
  openVote(s, { type: 'slip', who: p.id, n: '旁白開口', x: say('b', SL.BREAK), gr, f: [SL.FACT1, SL.FACT2, SL.FACT3].map((a, i) => fresh(s, 'sf' + i, a)), aft: { solo: say('as', SL.ASK_SOLO), ...(isSolo(s) ? {} : { team: say('at', SL.ASK_TEAM), self: say('ae', SL.ASK_SELF) }) }, o: list.map(t => ({ t })), fake: list.indexOf(fake), then }, now); return true;
}
function resolveSlip(s, i, how, now) {
  const nd = s.node, p = s.players.find(q => q.id === nd.who), right = i === nd.fake, wrong = nd.o[nd.fake].t, out = [];
  if (right) { const d = heal(s, p, 'self', 3); out.push(d ? `${p.name} 自我 +${d}` : `${p.name}的自我已經滿了`); p.mis = null; } else { const d = hurt(s, p, 'self', 1, out); out.push(d ? `${p.name} 自我 −${d}` : `${p.name}的自我沒有減少`); p.mis = wrong; }
  const by = s.players.find(q => s.votes[q.id] === i), m = { 名字: p.name, 主: isSolo(s) ? '你' : p.name, 誰: by ? by.name : '', 劃: SL.inSpeech(nd.o[i].t), 錯的事: SL.inSpeech(wrong) }, cut = !by ? 'CUT_NONE' : isSolo(s) ? 'CUT_SOLO' : by === p ? '' : 'CUT_TEAM';
  const x = [...(cut ? [fresh(s, cut, SL[cut])] : []), right ? fresh(s, 'right', SL.RIGHT) : fresh(s, 'wrong', SL.WRONG)].map(t => SL.fillSlip(t, m)).join('\n\n'); s.slipR = right ? 1 : 0; if (!by) how = '';
  log(s, '旁白開口', `劃去「${nd.o[i].t}」`, null, out); s.next = nd.then;
  showResult(s, { type: 'result', n: '旁白開口', x, how, fx: out, from: 'slip', slip: { o: nd.o.map(o => o.t), cut: i, right, wrong } }, now); checkWipe(s);
}

/* ---------- 角色原本的世界 ---------- */
// 某個人的世界偶爾滲進故事裡，只作背景。每次一位真人，輪流；離線、倒下和迴觀都不會被提到
// 用到角色的世界的句子，每個故事最多一次。自己寫的世界缺了那一格，便不抽那一句
// 每局每位角色第一次遇到自己世界的東西，先交代它不屬於這個故事
const leadIn = (s, p) => { const u = s.sl || (s.sl = {}); if (u[p.id]) return ''; u[p.id] = 1; return fresh(s, 'seep-lead', SEEP_LEAD).replaceAll('{名字}', () => p.name); };
// 有人順口說這個故事哪裡怪。每個故事最多一句：迴觀在場由她說，不在場由一位玩家角色按性格說（第二幕起）
const ODD_P = 0.55;
function oddLine(s, node) {
  const rl = s.rl || (s.rl = {}); if (rl.od || (node.bits || []).length || (node.see && node.seep) || node.teach) return; const hg = hgHere(s), L = hg && (HG_TALE[s.story] || []).filter(([id]) => id === node.id).map(a => a[1]);
  if (hg ? !L.length : !s.act || s.players.some(p => p.id === HG.id)) return; if (rnd(s) >= ODD_P) return;
  if (hg) { rl.od = 1; node.odd = { id: HG.id, x: fresh(s, 'odd-hg-' + node.id, L) }; return; }
  const p = pick(s, cast(s).filter(p => ODD[p.persona])); if (p) { rl.od = 1; node.odd = { id: p.id, t: fresh(s, 'odd-' + p.persona, ODD[p.persona]) }; }
}
function worldLine(s) {
  const L = local(s), rl = s.rl || (s.rl = {}), ps = L && !rl.wd ? cast(s) : []; if (!ps.length) return {}; const p = pick(s, ps), t = taleOf(p), W = slotsOf(p), can = L.WORLD.filter(x => (!x.includes('{物}') || t.w !== 'own' || t.h) && (!x.includes('{地}') || t.w !== 'own' || t.n)); if (!W || !can.length) return {};
  rl.wd = 1; const m = { 名字: p.name, 物: pick(s, W.物), 地: pick(s, W.地) }; return { seep: { id: p.id, x: leadIn(s, p) + pick(s, can).replace(/\{(名字|物|地)\}/g, (_, k) => m[k]) } };
}
function seep(s, inside) {
  if (inside && rnd(s) < 0.5) { const w = worldLine(s); if (w.seep) return w; }
  const ps = cast(s); if (!ps.length) return {};
  const rec = s.sp || (s.sp = {}), m = Math.min(...ps.map(p => rec[p.id] || 0)), p = pick(s, ps.filter(p => (rec[p.id] || 0) === m)), w = SEEP[taleOf(p).w] ? taleOf(p).w : 'own';
  rec[p.id] = m + 1; const t = taleOf(p), more = w !== 'own' ? [] : [...(t.n ? OWN_SEEP.n : []), ...(t.h ? OWN_SEEP.h : [])], own = more.length && rnd(s) < 0.6, L = { 名字: p.name, 世界: t.n, 物: t.h }; // 自己寫了名稱或東西，便多用這些
  return { seep: { id: p.id, x: leadIn(s, p) + (own ? fresh(s, 'seep-own-' + (t.n ? 'n' : '') + (t.h ? 'h' : ''), more) : fresh(s, 'seep-' + w, SEEP[w])).replace(/\{(名字|世界|物)\}/g, (_, k) => L[k]) } };
}
// 翻到新的一稿：五稿之中兩次，無限冒險每兩稿一次。剛跨頁的一稿已經有很多句子，留給下一稿
const seepLayer = (s, busy) => { if (s.layer < 2 || busy) return {}; const n = s.spL || 0; if (s.endless ? s.layer % 2 : n >= (s.layer < 4 ? 1 : 2)) return {};
  s.spL = n + 1; return seep(s); };

/* ---------- 頁邊註 ---------- */
export const SOLO = '單人'; // 單人模式的房號
const isSolo = s => s.code === SOLO;
export const fitNotes = a => (Array.isArray(a) ? [...new Set(a)].filter(i => Number.isInteger(i) && i >= 0 && i < NOTES.length) : []);
// 跨局累積：由最前一條「仍有真人未看過」的開始給。全部看過便不再出現
function nextNote(s) {
  const h = humans(s), i = NOTES.findIndex((_, i) => !s.notes.includes(i) && (isSolo(s) || !NOTES_SOLO.includes(i)) && h.some(p => !(p.known || []).includes(i)));
  return i < 0 ? null : i;
}
const knows = (s, i) => s.notes.includes(i) || humans(s).every(p => (p.known || []).includes(i));

/* ---------- 多人暗線 ---------- */
// 只在多人房出現。跨局進度在每位玩家的 p.mt，只替在場的真人記下；s.mt 只屬於這一局：ph 階段、u 這一局出過的單據、sn 出過的開頭、nm 各人被提到幾次
const MT_NEED = 8, MT_PRE = 3;
const mtRun = s => s.mt || (s.mt = { ph: 1, u: [], sn: [], nm: {}, gr: {}, at: int(s, 3) });
const mtOf = p => p.mt || fitMt();
const mtMark = (s, k, bitv) => { for (const p of humans(s)) { const m = mtOf(p); p.mt = { ...m, [k]: m[k] | bitv }; } };
// 翻到新的一稿：按當時在場的人重新決定階段。沒有別的頁邊註時附一張單據，先給最多人未讀過的，同一局不重複
function mtTurn(s, note) {
  const m = mtRun(s), h = humans(s); if (!h.length) return null; m.ph = h.every(p => mtOf(p).r) ? 2 : 1; if (note != null) return null;
  if (m.ph === 1 && s.bw && !m.bs) { m.bs = 1; return ['b', int(s, M.BLANK_SHEETS.length), s.bw]; } // 有人親手寫過字，管理處有話要說
  const k = m.ph === 2 ? 'a' : 's', all = (k === 'a' ? M.AFTER : M.SHEETS).map((_, i) => i).filter(i => !m.u.includes(k + i)); if (!all.length) return null;
  const miss = i => h.filter(p => !((mtOf(p)[k] >> i) & 1)).length, top = Math.max(...all.map(miss)), i = pick(s, all.filter(i => miss(i) === top));
  m.u.push(k + i); mtMark(s, k, 1 << i); return [k, i];
}
// 事件開頭多出的一句，每局最多三次，每稿最多一次，幾類輪流
function mtPre(s, node) {
  const n = s.slopN || 0, m = mtRun(s); if (node.pre) return;
  if (m.ph === 2 && s.bw && !m.bl) { const p = cast(s)[0]; if (p) { m.bl = 1; m.pl = s.layer; node.pre = inkIn(fresh(s, 'blearn', M.BLANK_LEARN), s.bw, pick(s, cast(s)).name); return; } }
  if (n >= MT_PRE || m.pl === s.layer || rnd(s) >= 0.3) return; m.pl = s.layer;
  const kind = m.ph === 2 ? ['mend', 'slop'][n % 2] : ['broken', 'bent', 'slop'][(n + m.at) % 3];
  s.slopN = n + 1; if (kind === 'slop') { node.pre = fresh(s, 'slop', P.SLOP); return; }
  if (kind === 'broken') { node.pre = fresh(s, 'broken', M.BROKEN); node.slop = 'broken' + M.BROKEN.indexOf(node.pre); return; }
  const x = mtLine(s, kind, kind === 'mend' ? M.MEND : M.BENT); if (x) { node.pre = x.x; node.slop = x.id; }
}
// 會提到隊中一位角色的句子。各人輪流，種類也輪流；沒有填的外貌、沒有改過的字都不會用到
function mtLine(s, kind, B) {
  const m = mtRun(s), ps = cast(s); if (!ps.length) return null; const id = least(s, m.nm, ps.map(p => p.id)), p = ps.find(q => q.id === id), words = [...new Set(Object.values(s.done || {}).map(d => d.w))].filter(w => w !== BLANK), L = lookWords(p), can = {};
  const add = (g, k, t, w) => { const i = `${kind}-${g}-${k}`; if (!m.sn.includes(i)) (can[g] = can[g] || []).push({ id: i, t, w }); };
  B.any.forEach((t, i) => add('any', i, t, {})); if (words.length) B.word.forEach((t, i) => add('word', i, t.replaceAll('{字}', pick(s, words)), {}));
  for (const [k, x] of lookList(p)) if (B.look[k]) add('look', k, B.look[k], { ...L, [k]: x }); if (L.style) add('look', 'style', B.look.style, L);
  if (B.trait && B.trait[p.trait]) add('trait', p.trait, B.trait[p.trait], {});
  const gs = Object.keys(can); if (!gs.length) return null; const g = least(s, m.gr, gs), y = pick(s, can[g]); m.gr[g] = (m.gr[g] || 0) + 1; m.nm[id] = (m.nm[id] || 0) + 1; m.sn.push(y.id);
  return { id: y.id, x: fillLook(y.t, p.name, y.w) };
}
const mtNode = (s, id) => { const c = MT_EVENTS[id]; return { type: 'event', id, mt: 1, slop: id, n: c.n, x: c.x, edit: c.edit.at, o: c.o.map(o => ({ ...o })) }; };
// 每局最多一件。在場的人都看過之後較少遇到
function openMt(s, now) {
  if (isSolo(s)) return false; const m = mtRun(s), h = humans(s); if (m.ev || !h.length) return false;
  const id = m.ph === 2 ? DESK : REPAIR, k = id === DESK ? 'c' : 'b', full = temptsLeft(s).length >= LAYERS - s.layer, late = h.some(p => !mtOf(p)[k]); // full：餘下的機會只夠給各人自己的事，便多半讓開
  if (rnd(s) >= (late ? (full ? 0.15 : 0.6) : full ? 0 : 0.2)) return false;
  m.ev = 1; const node = mtNode(s, id), flex = flexFor(s, id); if (flex) node.o.push(flex);
  if (waysOf(s, id).length) personView(s, node); openVote(s, node, now); return true;
}
// 未看過的人都讀夠單據之後，走進第三或第四稿之前必定遇到一次
function openRoom(s, now) {
  const L = s.layer + 1; if (isSolo(s) || L < 3 || L > 4) return false; const m = mtRun(s), h = humans(s).filter(p => !mtOf(p).r);
  if (m.rm || m.ph === 2 || !h.length || h.some(p => count(mtOf(p).s) < MT_NEED)) return false;
  if (L === 3) { if (m.r3) return false; m.r3 = 1; if (rnd(s) < 0.5) return false; }
  m.rm = 1; const node = mtNode(s, ROOM); if (hgHere(s)) node.bits = [{ k: 'road', x: M.ROOM.hg }];
  if (waysOf(s, ROOM).length) personView(s, node); openVote(s, node, now); return true;
}
// 完結時在場的真人才算看過
function mtDone(s, nd, res) {
  const c = MT_EVENTS[nd.id]; mtMark(s, { [REPAIR]: 'b', [ROOM]: 'r', [DESK]: 'c' }[nd.id], 1);
  res.bits = [...(res.bits || []), { k: 'end', x: c.end }, ...(c.note ? [{ k: 'admin', x: c.note }] : [])]; if (c.k) { s.keeps = [...(s.keeps || []), nd.id]; res.keep = { n: c.k, d: c.d }; }
}

/* ---------- 單人劇情 ---------- */
// 跨局進度在 s.plot（只有單人才有，由收藏帶進來，再存回收藏）；s.plot.r 只屬於這一局。文字以 node.bits 附在各個場面上
const RUN = () => ({ t: 0 });
const hgHere = s => s.players.some(p => p.id === HG.id && !p.down);
const plotOn = s => !!s.plot && !s.endless && s.layer > 0 && hgHere(s);
export function withPlot(s, pl) { // 接着玩舊冒險時，用收藏裡較新的進度補上
  if (!s || !isSolo(s) || s.phase === 'lobby') return s; const far = fitRe((pl || {}).re);
  if (s.re && s.re.on) { s = { ...s, re: { ...s.re, main: maxPlot(s.re.main, pl) } }; pl = far.n === s.re.n && far.p ? far.p : {}; } else if (far.n) s = { ...s, re: joinRe(s.re, far) };
  const a = s.plot, b = maxPlot(a, pl);
  return { ...s, plot: { ...b, r: a && a.r && a.o === b.o && a.c === b.c ? a.r : { ...RUN(), ch: a && a.r ? a.r.ch : 0 } } };
}
const tell = (s, x) => { const p = s.players.find(p => !p.ai); return x.replace(/\{(名字|來處)\}/g, (_, k) => (k === '名字' ? p.name : homeOf(p))); };
const bit = (s, node, k, x, i) => { (node.bits = node.bits || []).push({ k, ...(x ? { x: tell(s, x) } : {}), ...(i !== undefined ? { i } : {}) }); return node; };
// 這一局是誰同行。暫時離隊的也算同行
const comp = s => { const a = !!s.gone || s.players.some(p => p.id === HG.id), b = !!s.goneM || s.players.some(p => p.id === MATE.id); return a ? (b ? 'duo' : 'hg') : b ? 'zt' : 'alone'; };
const alone = s => !!s.plot && !!s.plot.rp && !s.endless && s.layer > 0 && ['zt', 'alone'].includes(comp(s)); // 全部看完之後，選擇不帶迴觀
// 迴觀不在隊伍時的頁邊和路上，每稿各最多一段
function quiet(s, node) {
  const r = s.plot.r, L = s.layer, zt = comp(s) === 'zt'; if (node.type === 'rest' || L < 2 || rnd(s) >= 0.6) return node;
  if (node.type === 'layer') { if (r.adL === L) return node; r.adL = L; r.mg = !r.mg; return zt || r.mg ? bit(s, node, 'admin', fresh(s, 'margin', P.HG_MARGIN)) : bit(s, node, 'admin', fresh(s, 'admin', P.ADMIN)); }
  if (!zt || !mate(s) || r.rdL === L) return node; r.rdL = L; const me = humans(s)[0];
  return bit(s, node, 'road', me && me.self <= maxSelf(s, me) / 2 ? `${P.ZT.n}說：「${fresh(s, 'mateself', P.ZT.lines.self)}」` : fresh(s, 'roadzt', P.ROAD_ZT));
}
// 停下來的時候（翻頁、打贏、攤檔、營火）：每次最多附一段。收尾最先，其次是散頁；散頁到了第四稿便必定出現，不會只靠營火
function pause(s, node) {
  if (alone(s) && !node.bits) return quiet(s, node);
  if (!plotOn(s) || node.bits) return node;
  const q = s.plot, r = q.r, L = s.layer, turn = node.type === 'layer';
  if (q.e < q.c) return bit(s, node, 'end', CH[q.e++].end);
  if (q.pg < (q.d ? P.PAGES.length : 4) && (r.pg || 0) < (q.d ? 2 : 1) && r.pgL !== L && L >= (turn ? 4 : 2)) { r.pg = (r.pg || 0) + 1; r.pgL = L; return bit(s, node, 'page', '', q.pg++); }
  if (turn && r.see) { const x = r.see === 2 ? P.REPORT.note : P.SEE.note; r.see = 0; r.adL = L; return bit(s, node, 'admin', x); }
  if (turn && L > 1 && q.nt < q.e) { r.adL = L; return bit(s, node, 'admin', CH[q.nt++].note); }
  if (turn && L > 1 && q.o > q.c && !r.ch && !r.rem) { r.rem = 1; bit(s, node, 'again', fresh(s, 'again' + q.c, P.PACT[CH[q.c].id].again)); return bit(s, node, 'task', '', q.c); } // 上一局未做完的事
  if (proj(s) && node.type !== 'rest' && L > 1 && r.pjL !== L && rnd(s) < 0.5) { r.pjL = L; return bit(s, node, 'proj', fresh(s, 'proj', RE.REPLAY.road)); }
  if (node.type === 'rest' || L < 2 || rnd(s) >= 0.6) return node;
  if (turn && q.g > 1 && r.adL !== L) { r.adL = L; return bit(s, node, 'admin', fresh(s, 'admin', P.ADMIN)); }
  if (r.rdL !== L && (q.d || knows(s, NOTE_KEY))) {
    r.rdL = L; const me = humans(s)[0]; if (mate(s) && me && me.self <= maxSelf(s, me) / 2) return bit(s, node, 'road', `${P.ZT.n}說：「${fresh(s, 'mateself', P.ZT.lines.self)}」`);
    const duo = q.d && mate(s) && rnd(s) < 0.65; return bit(s, node, 'road', fresh(s, duo ? 'road3' : q.d ? 'road2' : 'road', duo ? P.DUO_ROAD : q.d ? P.ROAD_AFTER : P.ROAD));
  }
  return node;
}
// 以下幾項都在走完一稿、翻到下一稿之前發生，由 gap 決定次序。個人事件：每局最多一件，第一件最早在走進第三稿之前，其餘在走進第二稿之前。做完上一件才有下一件
function openChapter(s, now) {
  if (!plotOn(s)) return false; const q = s.plot, i = q.o;
  if (i >= CH.length || q.c < i || q.e < i || q.r.ch || s.layer + 1 < (i ? 2 : 3)) return false;
  if (i >= CH_N && (!q.f || !mate(s) || (i === CH.length - 1 && (!q.sv || q.r.sv)))) return false; // 其後的三件要兩位都在；最後一件要等上一局看完散頁的事
  const c = CH[i], node = { type: 'event', id: chId(i), ch: i, n: c.n, x: tell(s, c.x), edit: c.edit.at, o: c.o.map(o => ({ ...o, t: tell(s, o.t), ok: tell(s, o.ok), ...(o.no ? { no: tell(s, o.no) } : {}) })) };
  const flex = flexFor(s, node.id); if (flex) node.o.push(flex); // 一樣有機會得到碎片
  if (waysOf(s, node.id).length) personView(s, node);
  openVote(s, node, now); return true;
}
// 讀完全部散頁的下一局，走進第四稿之前必定遇到
function openSee(s, now) {
  if (openReport(s, now)) return true;
  if (!plotOn(s) || s.layer !== 3 || s.plot.sv || s.plot.pg < P.PAGES.length || s.plot.r.pg) return false;
  const c = P.SEE, node = { type: 'event', id: SEE_ID, see2: 1, n: c.n, x: tell(s, c.x), edit: c.edit.at, o: c.o.map(o => ({ ...o, t: tell(s, o.t), ok: tell(s, o.ok) })) };
  if (waysOf(s, node.id).length) personView(s, node);
  openVote(s, node, now); return true;
}
// 其後三件做完的下一局，同一個時候必定遇到
function openReport(s, now) {
  const q = s.plot; if (!plotOn(s) || s.layer !== 3 || !q.sv || q.rp || q.e < CH.length || q.r.fin || !mate(s)) return false;
  const c = P.REPORT, node = { type: 'event', id: REP_ID, see2: 1, rep: 1, n: c.n, x: tell(s, c.x), edit: c.edit.at, o: c.o.map(o => ({ ...o, t: tell(s, o.t), ok: tell(s, o.ok) })) };
  if (waysOf(s, node.id).length) personView(s, node);
  openVote(s, node, now); return true;
}
// 最後一幕：代替第五稿的首領。畫面像戰鬥，全部是對話，不擲骰，不會輸。s.duel：i 第幾回合、me 玩家剩下幾格
const FINAL_G = 5; // 最快第幾局
export const finalReady = s => plotOn(s) && !s.plot.d && s.plot.g >= FINAL_G && s.layer === LAYERS && s.plot.e >= CH_N && Array.from({ length: 10 }, (_, i) => i).every(i => knows(s, i));
const ROUNDS = P.DUEL.r.length;
const duelWord = u => (u.i === 3 && u.bl >= 0 && u.bx ? P.BLANK_DUEL[u.bl] : null);
function openDuel(s, now) {
  const D = P.DUEL, u = s.duel || (s.duel = { i: 0, me: 3 }), r = D.r[u.i] || (u.i === ROUNDS ? D.last : D.ask); s.cors = [];
  const node = { type: 'duel', n: r.n || (u.i === ROUNDS ? P.UI.last : P.UI.ask), her: Math.max(0, ROUNDS - u.i), me: u.me };
  if (r.enter && !u.en) { u.en = 1; s.next = { go: 'duel' }; return showResult(s, { ...node, x: tell(s, r.enter) + projSay(s, 'enter'), fx: [] }, now); }
  if (r.slip && !u.sl) u.sl = shuffle(s, [...r.truth, P.WORN[taleOf(humans(s)[0] || s.players[0]).w]]);
  if (u.i === 3 && u.bl === undefined) { u.bx = wroteOf(s); u.bl = u.bx ? int(s, P.BLANK_DUEL.length) : -1; } // 寫過空白的字，便多一句可以說
  const o = r.slip ? u.sl.map(t => ({ t })) : r.words ? Object.entries(r.to).map(([w, e]) => ({ t: `用「${w}」字，把「${r.at}」改成「${e.a}」` })) : r.o.map(o => ({ t: tell(s, o.t) })); if (duelWord(u)) o.push({ t: inkIn(duelWord(u).t, u.bx, '') });
  openVote(s, { ...node, x: tell(s, (u.i ? '' : D.open + '\n\n') + r.say), o, ...(r.slip ? { slip: true } : {}) }, now);
}
function answerDuel(s, i, now) {
  const D = P.DUEL, u = s.duel, nd = s.node, last = u.i === ROUNDS, r = D.r[u.i] || (last ? D.last : D.ask); let x, on = true;
  if (r.slip) { if (r.truth.includes(u.sl[i])) { x = r.no; u.me--; u.sl = u.sl.filter((_, j) => j !== i); on = false; } else x = r.ok; }
  else { const a = r.words ? Object.values(r.to) : r.o; x = a[i] ? a[i].ok : inkIn(duelWord(u).ok, u.bx, ''); u.me -= r.cost || 0; }
  if (on && r.after) x += '\n\n' + r.after; if (last) { u.me = 3; x += projSay(s, 'pity'); } if (u.me < 1) { u.me = 1; x += '\n\n' + D.save; }
  if (on) u.i++; s.next = { go: u.i > ROUNDS + 1 ? 'dueled' : 'duel' };
  showResult(s, { type: 'duel', n: nd.n, chose: nd.o[i].t, x: tell(s, x), fx: [], her: Math.max(0, ROUNDS - u.i), me: u.me }, now);
}
function endDuel(s, now) {
  const e = P.DUEL.end; s.plot.d = 1; s.ending = e.n; s.endB = 'duel'; delete s.duel; s.keeps = [...(s.keeps || []), 'p:end']; s.next = { go: 'win' }; log(s, e.n);
  showResult(s, { type: 'duel', n: e.n, x: tell(s, e.x) + projSay(s, 'done'), fx: [], keep: { n: e.k, d: e.d } }, now);
}
function openFirst(s, now) { const f = P.FIRST; openVote(s, { type: 'first', n: P.UI.first, x: f.x, o: f.o.map(o => ({ t: o.t, ok: tell(s, o.ok) })) }, now); }
// 做了第 i 件事所要求的動作。齊了便算做完，收尾留到下一個停頓
export const doing = s => (s.plot && s.plot.o > s.plot.c ? s.plot.c : -1);
const HOOK = ['fight', 'edit', 'roll', 'tell', ...P.CH2.map(c => c.task.hook)];
function step(s, hook, node) {
  const i = doing(s); if (!plotOn(s) || HOOK[i] !== hook) return; const q = s.plot, k = CH[i].task, n = Math.min(q.r.t++, k.step.length - 1); // v0.30 的舊冒險可能已多做了一次，當作還差一次
  bit(s, node, 'step', k.step[n]); node.fx = [...(node.fx || []), `${k.n} ${n + 1}／${k.step.length}`]; if (n + 1 >= k.step.length) { q.c++; q.r.t = 0; if (q.c >= CH.length) q.r.fin = 1; }
}
// 最後一件事隨時可以做：營火、攤檔、翻頁
export const canTell = s => plotOn(s) && HOOK[doing(s)] === 'tell' && (doing(s) < CH_N || (!!mate(s) && s.plot.r.tl !== s.pid)) && ((s.phase === 'vote' && s.node.type === 'rest') || s.phase === 'shop' || (s.phase === 'result' && s.node.type === 'layer'));

/* ---------- 建立 ---------- */
export function newRoom({ code, seed, host, settings, now }) {
  return { ver: VER, v: 1, code, rng: seed | 0, phase: 'lobby', pid: 1, deadline: 0, born: now || 0, host, settings: { diff: 1, timer: 60, tutorial: true, guide: true, intro: true, ...settings },
    players: [], ink: 5, words: [], relics: [], layer: 0, prog: 0, exN: 0, endless: false, story: null, mut: null, cors: [], used: [], seen: [], notes: [], shards: [], rerolls: 0, restN: 0, led: [], tend: { m: 0, r: 0 }, node: null, votes: {}, ready: {}, next: null, rec: {}, log: [], stats: { rolls: 0, ok: 0, crit: 0, fumble: 0, fights: 0 } };
}
// 舊版角色的能力總和較高，按比例縮到新的範圍
export function fitStats(st) {
  const o = {}, raw = k => Math.max(STAT_MIN, Number.isFinite(+st?.[k]) ? +st[k] : 40), sum = KEYS.reduce((n, k) => n + raw(k), 0), f = sum > OLD_SUM ? OLD_SUM / sum : 1;
  for (const k of KEYS) o[k] = Math.max(STAT_MIN, Math.min(OLD_MAX, Math.floor(raw(k) * f / 5) * 5));
  for (let i = 0; KEYS.reduce((n, k) => n + o[k], 0) > OLD_SUM && i < 50; i++) { const k = KEYS.reduce((b, x) => (o[x] > o[b] ? x : b)); o[k] -= 5; }
  return o;
}
// 角色的 stats 欄位（舊範圍）。進房的配點由 okPts 核對
export function validStats(st) {
  return !!st && KEYS.every(k => Number.isInteger(st[k]) && st[k] >= STAT_MIN && st[k] <= OLD_MAX) && KEYS.reduce((n, k) => n + st[k], 0) <= OLD_SUM;
}
// 一按即用的配點，總和都是起點的 150
const PS = (n, d) => ({ n, d, st: Object.fromEntries(['str', 'dex', 'int', 'wil', 'cha'].map((k, i) => [k, PRESET_150[n][i]])) }), okRoom = c => okPts(c.stats, POINTS.base + ((fitGw(c.gw) || {}).bp || 0));
export const PRESETS = [PS('平均', '甚麼都會一點，沒有明顯弱點。第一次玩可以選這個。'), PS('強壯', '生命最多，擅長正面打架和用力氣解決問題。'), PS('敏捷', '通常比敵人先行動，逃走也最容易，但不太耐打。'), PS('博學', '擅長看穿機關和謎題，打架時靠頭腦。'), PS('堅定', '自我最多，不容易被故事改寫，適合保護隊友。'), PS('能言善道', '擅長說服和交涉，遇到會說話的角色時很有用。')];
export const FACT_N = 3, FACT_MAX = 12; // 「無論由誰來說，都不會說錯的事」：幾件、每件最多幾個字
export const fitFacts = a => (Array.isArray(a) ? [...new Set(a.slice(0, FACT_N).map(x => clean(x, FACT_MAX)).filter(Boolean))] : []);
export const BIO_MAX = 80; // 角色簡介的字數上限
// 自訂台詞：每個場合最多 5 句。舊角色每個場合只有一句文字，這裡一併轉成列表
export const LINE_MAX = 5, LINE_KEYS = ['ok', 'crit', 'no', 'hurt', 'down', 'win'];
export function fitLines(x) {
  const o = {}; for (const k of LINE_KEYS) { const v = x && x[k], a = (Array.isArray(v) ? v : [v]).map(t => clean(t, 40)).filter(Boolean).slice(0, LINE_MAX); if (a.length) o[k] = a; }
  return o;
}
function makePlayer(id, c) {
  const lines = fitLines(c.lines), gw = c.ai ? null : fitGw(c.gw);
  return { id, cid: clean(c.cid, 24), name: clean(c.name, 12) || '無名氏', bio: clean(c.bio, BIO_MAX), facts: fitFacts(c.facts), look: c.ai ? {} : fitLook(c.look), color: Math.abs(c.color | 0) % 6, stats: Object.fromEntries(Object.entries(c.stats).map(([k, v]) => [k, Math.min(STAT_CAP, v)])), ...(gw ? { gw } : {}), trait: TRAITS[c.trait] && (c.ai || !TRAITS[c.trait].own) ? c.trait : 'scribe', persona: PERSONAS[c.persona] || c.persona === 'hg' || (c.ai && c.persona === 'mate') ? c.persona : 'calm', skill: STARTERS.includes(c.skill) || (c.ai && SKILLS[c.skill]) ? c.skill : 'read', learn: [], tick: {}, cd: {}, known: fitNotes(c.known), ed: fitEdits(c.ed), tale: fitTale(c.tale), ...(c.co && !c.ai ? { co: fitCoda(c.co) } : {}), ...(!c.ai && fitVa(c.va).length ? { va: fitVa(c.va) } : {}), ...(!c.ai && Number.isInteger(c.sk) && c.sk > 0 ? { sk: Math.min(99999, c.sk) } : {}), op: Array.isArray(c.op) ? c.op.filter(i => Number.isInteger(i) && ENTER[i]).slice(-5) : [], q: {}, lines,
    ...(c.dr && !c.ai ? { dr: 1 } : {}), ...(c.nx && !c.ai ? { nx: 1 } : {}), ...(!c.ai && Object.hasOwn(BOSSES, c.lb) ? { lb: c.lb } : {}), ...(c.kn && !c.ai ? { kn: 1 } : {}), ...(c.pl && !c.ai ? { pl: fitPlot(c.pl) } : {}), ...(c.mt && !c.ai ? { mt: fitMt(c.mt) } : {}), ...(!c.ai && (c.re || (c.pl && c.pl.re)) ? { re: fitRe(c.re || c.pl.re) } : {}), ...(!c.ai && c.nt ? { nt: fitNt(c.nt) } : {}), ...(!c.ai && fitCarry(c.bk) ? { bk: fitCarry(c.bk) } : {}), ...(!c.ai ? roomBag(c.kit, c.kp) : {}), ...(c.ai && c.bare !== undefined ? { bare: SKILLS[c.bare] ? c.bare : null } : {}), ai: !!c.ai, away: false, down: false, scar: 0, hand: null, head: null, body: null, feet: null, charm: null, fresh: true, saved: false, hp: 0, self: 0 };
}

/* ---------- 流程工具 ---------- */
function setPhase(s, phase, now) { s.phase = phase; clampAll(s); if (s.node && phase !== 'combat') s.qt = s.node.see || s.node.dear || s.node.seep || (s.node.o || []).some(o => o.who) ? 0 : (s.qt || 0) + 1; if (phase !== 'combat') for (const p of s.players) delete p.out; for (const p of s.players) if (!p.ai && !p.down && p.self > 0 && p.self <= maxSelf(s, p) * (s.slipL ? SHAKY : SHAKY_1)) p.shaky = true; s.pid++; if (s.offer) dropOffer(s); for (const p of s.players) if (p.old && (phase === 'combat' || phase === 'end' || s.pid - p.old.pid > 1)) melt(s, p); s.votes = {}; s.ready = {}; s.deadline = 0; delete s.xt; s.now = now || s.now || 0; if (phase !== 'combat') armTimer(s); }
// 限時的一頁先不倒數，有第一個人選了才開始（kick）。s.xt 是這一頁多給的秒數
// s.hush：有人要等別人先選（例如戰鬥中較慢的人），而那些人一直不動。到了這一刻，便當作有人選了，開始倒數
export const GRACE = 45;
const timed = s => s.settings.timer && humans(s).length > 1 && ['vote', 'combat', 'pick'].includes(s.phase);
const canStart = s => (s.phase === 'combat' ? [...awaited(s), ...humans(s).filter(p => p.down)] : s.phase === 'vote' ? voters(s) : humans(s));
function armTimer(s) {
  s.deadline = 0; delete s.hush; if (!timed(s)) return;
  if (s.phase === 'combat' && s.node.go === s.node.round) return kick(s); // 這個回合已經有真人出過手，較慢的人接着倒數
  if (humans(s).some(p => !canStart(s).includes(p))) s.hush = s.now + GRACE * 1000;
}
function kick(s) { if (s.deadline || !timed(s)) return; delete s.hush; s.deadline = s.now + (s.settings.timer + (s.xt || 0)) * 1000; if (s.phase === 'combat') s.node.go = s.node.round; }
const chosen = s => Object.keys(s.phase === 'vote' ? s.votes : s.phase === 'combat' ? s.acts || {} : s.ready).some(id => humans(s).some(p => p.id === id));
// 有人回來之後：已經有人選了便接着倒數
const reArm = s => { if (s.deadline || !timed(s)) return; if (chosen(s)) kick(s); else if (!s.hush) armTimer(s); };
// 紀錄：L 層數、h 標題、c 做了甚麼、r 擲骰、f 結果
function log(s, h, c, r, f) { const e = { L: s.layer, h }; if (c) e.c = c; if (r) e.r = r; if (f && f.length) e.f = f.slice(0, 6); s.log.push(e); if (s.log.length > 60) s.log.splice(0, s.log.length - 60); }
function say(s, p, k) {
  if (!p) return null;
  const v = p.lines && p.lines[k], own = Array.isArray(v) ? v : v ? [v] : [];
  const ac = !own.length && !p.ai && accent(p, k, rnd(s), (key, a) => fresh(s, key, a), a => pick(s, a)); if (ac) return { id: p.id, name: p.name, ...ac }; // 按世界和特質變化
  const pool = p.persona === 'mate' ? P.ZT.lines[k] : p.persona === 'hg' ? (s.plot && s.plot.d ? P.LINES : HG_LINES)[k] : PERSONAS[p.persona].l[k];
  return { id: p.id, name: p.name, t: own.length ? fresh(s, p.id + k, own) : fresh(s, p.persona + (p.persona === 'hg' && s.plot && s.plot.d ? '2' : '') + k, pool) };
}
const fill = (s, t) => { const st = STORIES[s.story]; return st ? t.replaceAll('{a}', st.cast[0]).replaceAll('{b}', st.cast[1]) : t; };

/* ---------- 效果 ---------- */
function hurt(s, p, kind, d, out) {
  const nd = s.phase === 'combat' ? s.node : {}; if (p.down || p.out || nd.drip || d <= 0) return 0;
  d = Math.max(0, d - gearSum(p, kind === 'hp' ? 'arm' : 'sarm') - (p.id === HG.id ? nd.ph || 0 : 0));
  if (!d) return 0;
  p[kind] -= d;
  if (p[kind] <= 0) {
    if (p.trait === 'watch' && !p.saved) { p.saved = true; p[kind] = 1; out.push(`${p.name}守住了最後一點（${TRAITS.watch.n}）`); }
    else if (kind === 'self' && p.id !== MATE.id && mate(s) && mate(s).adm !== s.layer) { mate(s).adm = s.layer; p.self = 1; out.push(`${p.name}守住了最後一點（${TRAITS[MATE.trait].n}）`); const T = P.ZT.trait, x = p.id === HG.id ? fresh(s, 'adm-hg', T.hg) : fresh(s, 'adm', T.x).replaceAll('{名字}', () => p.name); if (s.phase === 'combat' && !s.dripT) s.dripT = x; else s.held = x; }
    else if (s.layer > 0 && s.lbL !== s.layer && fxOf(s, 'lastbr')) { s.lbL = s.layer; p[kind] = 1; out.push(`${p.name}留住了 1 點${KN[kind]}（${RELICS.lastbr.n}，這一稿不會再有）`); const x = fresh(s, 'lastbr', FT.LASTBR).replaceAll('{名字}', () => p.name); if (s.phase === 'combat') nd.after = x; else s.held = [s.held, x].filter(Boolean).join('\n\n'); }
    else if (canDrip(s, p)) { p[kind] = 1; drip(s, p, out); }
    else { p[kind] = 0; p.down = true; out.push(`${p.name}變成了殘頁`); (s.fell = s.fell || []).push(p.id); }
  }
  const K = p.kp && !p.kitU && !p.down && s.layer > 0 && keepOf(p.kp.v); if (K && K.kind === kind && p[kind] > 0 && p[kind] <= (kind === 'hp' ? maxHp(s, p) : maxSelf(s, p)) / 2) { p.kitU = 1; const g = heal(s, p, kind, KEEP_HEAL); out.push(`${p.name}碰了碰〈${K.n}〉：${KN[kind]} +${g}`); s.held = [s.held, keepLine(s, p, kind, K), kind === 'self' ? homeLine(s, p) : ''].filter(Boolean).join('\n\n'); }
  if (kind === 'self' && p.kit && p.kit.k === 'home' && !p.kitU && !p.down && s.layer > 0 && p.self <= maxSelf(s, p) / 2) { p.kitU = 1; out.push(`${p.name}摸了摸門外的小東西：自我 +${heal(s, p, 'self', 3)}`); s.held = [s.held, homeLine(s, p)].filter(Boolean).join('\n\n'); }
  if (kind === 'self' && gwOf(p, 'keep') && !p.gwU && !p.down && s.layer > 0 && p.self > 0 && p.self <= maxSelf(s, p) / 2) { p.gwU = 1; out.push(`${p.name}記起自己是誰（${nodeWith('keep').n}）：自我 +${heal(s, p, 'self', gwOf(p, 'keep'))}`); }
  return d;
}
function heal(s, p, kind, d) { if (p.down || (kind === 'self' && d > 0 && isNew(s) && LR.cold(s, p))) return 0; const m = kind === 'hp' ? maxHp(s, p) : maxSelf(s, p); const b = p[kind]; p[kind] = Math.max(b, Math.min(m, b + d)); if (d > 0 && s.phase === 'combat' && s.node.type === 'combat' && b + d > m) s.node.sp = (s.node.sp || 0) + b + d - m; return p[kind] - b; }
// 自己世界的一句話；沒有選世界的角色用通用的一句
const homeLine = (s, p) => fresh(s, 'seep-' + taleOf(p).w, SEEP[taleOf(p).w] || SEEP.own).replaceAll('{名字}', () => p.name);
/* ---------- 帶出門的東西 ---------- */
const KEEP_HEAL = 3, keepLine = (s, p, k, K, m = {}) => fresh(s, 'keep-' + k, KEEP_USE[k]).replace(/\{(名字|紀念品|碎片|字)\}/g, (_, x) => ({ 名字: p.name, 紀念品: K.n, ...m })[x]);
const gearLine = (s, k, p, id, m = {}) => fresh(s, 'gear-' + k, GEAR[k]).replace(/\{(名字|裝備|換|故事)\}/g, (_, x) => ({ 名字: p.name, 裝備: EQUIP[id].n, ...m })[x]);
// 加在全隊身上的，同一種只算一份：以最先進房的人為準。回傳那個人
const teamKit = (s, k) => s.players.find(p => oneOf(p.kit) === k || oneOf(p.kp) === k);
// p.bg：由門外帶進來的裝備，記號跟着那一件走。換下它不給墨
export const fromHome = (p, id) => (p.bg || []).includes(id);
const setHome = (p, off, on) => { p.bg = [...(p.bg || []).filter(x => x !== off), ...(on ? [on] : [])]; if (!p.bg.length) delete p.bg; };
function useKits(s) {
  const at = []; for (const p of s.players) if (p.kit && p.kit.k === 'back') { p[EQUIP[p.kit.v].k] = p.kit.v; setHome(p, '', p.kit.v); at.push(gearLine(s, 'start', p, p.kit.v)); } if (at.length) s.sg = at.join('\n\n');
  const k = teamKit(s, 'ink'), h = teamKit(s, 'shard'); if (k) ownInk(s, k, 4); if (h) { s.shards = [keepOf(h.kp.v).to]; s.ks = h.id; }
}
// 受託的紀念品：第一次走上分岔路時說一句
function keepShard(s) { const p = s.ks && s.players.find(p => p.id === s.ks); delete s.ks; if (!p || !p.kp) return ''; const K = keepOf(p.kp.v); return keepLine(s, p, 'shard', K, { 碎片: MOTIFS[K.to].n }); }
const KN = { hp: '生命', self: '自我' };
const gainInk = (s, n) => flow(s, n < 0 ? n : n + relicSum(s, 'ink')); // 故事給的墨
const gainOwn = (s, p, n) => ownInk(s, p, n + relicSum(s, 'ink')); // 特質、技能和行囊帶來的墨，歸那個人
const evenly = s => (s.purse && humans(s).length > 1 ? '，平均分給各人' : '');
const inkNote = (s, g) => (g < 0 ? `墨滴 −${-g}${s.purse && humans(s).length > 1 ? '，由墨最多的人付' : ''}` : `墨滴 +${g}${evenly(s)}`);
function gainRelic(s, out) {
  const left = Object.keys(RELICS).filter(id => !s.relics.includes(id) && !RELICS[id].own);
  if (!left.length) { out.push(inkNote(s, gainInk(s, 6))); return; }
  const id = pick(s, left); s.relics.push(id);
  const r = RELICS[id]; if (r.mhp) for (const p of standing(s)) { p.hp += r.mhp; p.self += r.mself; }
  out.push(`獲得異物「${r.n}」：${r.d}`);
}
function clampAll(s) { for (const p of s.players) { p.hp = Math.min(p.hp, maxHp(s, p)); p.self = Math.min(p.self, maxSelf(s, p)); } }
function equipItem(s, p, id) { const e = EQUIP[id], bh = maxHp(s, p), bs = maxSelf(s, p); p[e.k] = id; if (!p.down) { p.hp = Math.max(1, p.hp + Math.max(0, maxHp(s, p) - bh)); p.self = Math.max(1, p.self + Math.max(0, maxSelf(s, p) - bs)); } clampAll(s); }
// 不回復生命和自我的換法：轉贈、交換和節點都用這個，否則來回交換便可以無限補血。f 是加工過沒有
function wear(s, p, k, id, f, b) { setHome(p, p[k]); if (b) setHome(p, id, id); p.fg = (p.fg || []).filter(x => x !== p[k] && x !== id); p[k] = id || null; if (id && f) p.fg.push(id); if (!p.fg.length) delete p.fg; clampAll(s); }
/* 換上整套：原本的裝備由別人保管（p.kept = { s: 故事, 格: { id, f 加工過, b 由門外帶來 } }，q 是因此少了的生命和自我）。離開這個故事之前逐格問換不換回；借來的幾件在那之前不可以轉贈、交換或賣掉 */
const SLOT_KEYS = Object.keys(SLOTS), keptOf = p => SLOT_KEYS.filter(k => p.kept && p.kept[k]);
export const onLoan = (p, k) => !!(p && p.kept && p.kept[k] && p[k] && setOf(p[k]) === p.kept.s);
function putSuit(s, p, out) {
  if (!p) return; const h = p.hp, m = p.self, kept = p.kept || { s: s.story };
  for (const id of itemsOf(s.story)) { const k = EQUIP[id].k, was = p[k]; if (was === id) continue; if (was && !kept[k]) kept[k] = { id: was, ...(isForged(p, was) ? { f: 1 } : {}), ...(fromHome(p, was) ? { b: 1 } : {}) }; wear(s, p, k, id); led(s, 'take', p, { it: id }); }
  if (SLOT_KEYS.some(k => kept[k])) { const q = { hp: h - p.hp, self: m - p.self }; for (const x of ['hp', 'self']) if (q[x] > 0) kept[x] = (kept[x] || 0) + q[x]; p.kept = kept; }
  out.push((SUIT_FX[s.story] || '{名字}換上了整套裝備').replaceAll('{名字}', () => p.name));
}
// 逐格交代：keep 是留下現在這一件的格。沒有留下的一件照平常化成墨，借來的一件不會
function handBack(s, p, keep) {
  const out = [], K = p.kept, gone = (id, b) => { if (b || EQUIP[id].own) return ''; ownInk(s, p, OLD_WORTH); return `，「${EQUIP[id].n}」化成 ${OLD_WORTH} 滴墨`; };
  for (const k of keptOf(p)) {
    const o = K[k], now = p[k], loan = onLoan(p, k); if (now && keep(k)) { out.push(`${p.name}留下「${EQUIP[now].n}」${gone(o.id, o.b)}`); continue; }
    const b = now && fromHome(p, now); wear(s, p, k, o.id, o.f || (now === o.id && isForged(p, now)), o.b); out.push(`${p.name}換回「${EQUIP[o.id].n}」${now && !loan && now !== o.id ? gone(now, b) : ''}`);
  }
  delete p.kept; for (const x of ['hp', 'self']) if (K[x] && !p.down) heal0(s, p, x, K[x]); return out;
}
const heal0 = (s, p, k, n) => { p[k] = Math.min(k === 'hp' ? maxHp(s, p) : maxSelf(s, p), p[k] + n); };
const giveBack = s => s.players.flatMap(p => (p.kept ? handBack(s, p, () => false) : []));
// 離開之前問一次。to 是之後要去的地方。那個人不在線便全部換回
function askKept(s, now, to) {
  const ps = s.players.filter(p => keptOf(p).length); if (!ps.length) return false; const here = humans(s), own = ps.filter(p => here.includes(p));
  if (!own.length) { s.heldF = [...(s.heldF || []), ...giveBack(s)]; return false; }
  const R = RULE[own[0].kept.s] || {}; s.next = to; s.node = { type: 'pick', kind: 'kept', n: '原本的裝備', x: R.kept ? fresh(s, 'kept-' + own[0].kept.s, R.kept).replaceAll('{名字}', () => own[0].name) : '保管裝備的人把東西送了回來。', offers: Object.fromEntries(own.map(p => [p.id, keptOf(p)])) };
  setPhase(s, 'pick', now); for (const p of here) if (!own.includes(p)) s.ready[p.id] = 0; return true;
}
// 變舊的、給人拿走又要回來的裝備：那一格已經有別的，便逐格問留哪一件；沒有相撞的直接復原。to 是之後要去的地方
const clashOf = p => SLOT_KEYS.filter(k => p.ag && p.ag[k] && p[k] && p[k] !== p.ag[k].id);
function askBack(s, now, to) {
  const here = humans(s), own = here.filter(p => clashOf(p).length); if (!own.length) { const a = TR.renew(s); if (a.length) s.heldF = [...(s.heldF || []), ...a]; return false; }
  s.next = to; s.node = { type: 'pick', kind: 'kept', bk: 1, n: '回來的裝備', x: fresh(s, 'gearback', FT.GEAR_BACK).replaceAll('{名字}', () => own[0].name), offers: Object.fromEntries(own.map(p => [p.id, clashOf(p)])) };
  setPhase(s, 'pick', now); for (const p of here) if (!own.includes(p)) s.ready[p.id] = 0; return true;
}
function endKept(s, now) {
  const of = s.node.offers; if (s.node.bk) { const a = TR.renew(s, (p, k) => (of[p.id] || []).includes(k) && !((s.ready[p.id] || 0) >> of[p.id].indexOf(k) & 1)); log(s, s.node.n, '離開之前，選好留下哪一件', null, a); s.heldF = [...(s.heldF || []), ...a]; return advance(s, now); }
  s.heldF = [...(s.heldF || []), ...s.players.flatMap(p => (p.kept ? handBack(s, p, k => !!((s.ready[p.id] || 0) >> (of[p.id] || []).indexOf(k) & 1)) : []))]; log(s, s.node.n, '離開之前，交還換下的裝備', null, s.heldF); advance(s, now); }
// 撿到或買到新裝備。換下來的一件化成墨；多人時，可以留給那一格空着的隊友
function newGear(s, p, id) {
  if (p[EQUIP[id].k] === id) { if (!EQUIP[id].own) { ownInk(s, p, OLD_WORTH); log(s, p.name, `已經有「${EQUIP[id].n}」，多出的一件化成 ${OLD_WORTH} 滴墨`); } return; } // 同一件：留下身上那件（連同加工）
  const k = EQUIP[id].k, old = p[k], lent = onLoan(p, k), f = old && isForged(p, old), b = old && fromHome(p, old); if (b) setHome(p, old); equipItem(s, p, id); if (old) p.fg = (p.fg || []).filter(x => x !== old && x !== id); if (p.fg && !p.fg.length) delete p.fg; clampAll(s); led(s, 'take', p, { it: id });
  if (!old || old === id || EQUIP[old].own || p.ai || lent) return; if (p.old) melt(s, p); p.old = { id: old, k, pid: s.pid, ...(f ? { f: 1 } : {}), ...(b ? { b: 1 } : {}) }; if (!s.purse || !matesFor(s, p).length) melt(s, p);
}
const others = (s, p) => humans(s).filter(q => q !== p && q.id !== p.id);
export const matesFor = (s, p) => (p && p.old ? others(s, p).filter(q => !q[p.old.k]) : []);
function melt(s, p) { const { id, b, k } = p.old; delete p.old; if (s.offer && s.offer.old && s.offer.from === p.id) delete s.offer; if (b) { tellAll(s, [gearLine(s, 'swap', p, id, { 換: p[k] ? EQUIP[p[k]].n : '別的東西' })], 'home', {}, p.id); log(s, p.name, `放下由門外帶來的「${EQUIP[id].n}」`); return; } ownInk(s, p, OLD_WORTH); tellAll(s, OLD_INK, 'old', { 物: EQUIP[id].n }, p.id); log(s, p.name, `「${EQUIP[id].n}」化成 ${OLD_WORTH} 滴墨`); }
// 彈出的一句。w 只讓一個人看見
function tellAll(s, arr, key, m, w) { const a = s.nt || [], k = (a.length ? a[a.length - 1].k : 0) + 1; s.nt = [...a, { k, x: fresh(s, 'sh-' + key, arr).replace(/\{(甲|乙|物二|物|數|貨)\}/g, (_, x) => m[x]), ...(w ? { w } : {}) }].slice(-6); }
/* ---------- 轉贈 ---------- */
// s.offer：等人收下的一件裝備。同時只有一個，翻頁、斷線或任何一方那一格有變便取消
const offerPh = s => !['lobby', 'end', 'combat'].includes(s.phase);
function offerOk(s) {
  const o = s.offer, a = s.players.find(p => p.id === o.from), b = s.players.find(p => p.id === o.to); if (!offerPh(s) || o.pid !== s.pid || !a || !b || a.away || b.away || (b[o.k] || null) !== o.h) return false;
  return o.old ? !!a.old && a.old.id === o.g && !o.h : a[o.k] === o.g;
}
function dropOffer(s) { const o = s.offer; if (!o) return; delete s.offer; const a = o.old && s.players.find(p => p.id === o.from); if (a && a.old) melt(s, a); }
export function canOffer(s, me, to, k, old) {
  if (!s.purse || !offerPh(s) || s.offer || !me || me.away || !others(s, me).includes(to)) return false; if (old) return !!me.old && !to[me.old.k];
  return Object.hasOwn(SLOTS, k) && !!me[k] && !EQUIP[me[k]].own && !onLoan(me, k) && !onLoan(to, k) && !(to[k] && EQUIP[to[k]].own) && me[k] !== to[k];
}
export const canGive = (s, me, to, n) => !!s.purse && !['lobby', 'end'].includes(s.phase) && !!me && !me.away && others(s, me).includes(to) && Number.isInteger(n) && n > 0 && n <= inkOf(s, me);
function takeOffer(s, yes) {
  const o = s.offer, a = s.players.find(p => p.id === o.from), b = s.players.find(p => p.id === o.to), m = { 甲: a.name, 乙: b.name, 物: EQUIP[o.g].n, 物二: o.h ? EQUIP[o.h].n : '' };
  if (!yes) { tellAll(s, REFUSE_GEAR, 'no', m); return dropOffer(s); } delete s.offer;
  const f = o.old ? a.old.f : isForged(a, o.g), g = o.h && isForged(b, o.h), f2 = o.old ? a.old.b : fromHome(a, o.g), g2 = o.h && fromHome(b, o.h); if (o.old) delete a.old; else wear(s, a, o.k, o.h, g, g2); wear(s, b, o.k, o.g, f, f2);
  tellAll(s, o.h ? SWAP_GEAR : GIVE_GEAR, o.h ? 'swap' : 'gear', m); if (!o.h) led(s, 'gift', a, { q: b.id, it: o.g }); log(s, a.name, o.h ? `和${b.name}交換：「${m.物}」換「${m.物二}」` : `把「${m.物}」送給${b.name}`);
}
// 有人斷線或離開：碟子裡的墨退回，待收的取消，換下來的舊裝備化成墨
function letGo(s, p) { refund(s, p.id); if (s.offer && (s.offer.from === p.id || s.offer.to === p.id)) dropOffer(s); if (p.old) melt(s, p); }
function grow(p, k, n) { const b = p.stats[k]; p.stats[k] = Math.min(STAT_CAP, b + n); return p.stats[k] - b; }
// 執行效果，回傳文字列表；特殊去向寫進 s.next
function apply(s, fx, actor, out) {
  fx = fx || {};
  for (const kind of ['hp', 'self']) {
    if (fx[kind] && actor) { if (fx[kind] < 0) { const d = hurt(s, actor, kind, -fx[kind], out); if (d) out.push(`${actor.name} ${KN[kind]} −${d}`); } else { const full = actor[kind] >= (kind === 'hp' ? maxHp(s, actor) : maxSelf(s, actor)), d = heal(s, actor, kind, fx[kind]); if (d) out.push(`${actor.name} ${KN[kind]} +${d}`); else if (full && !actor.down) out.push(`${actor.name} ${KN[kind]}已滿，沒有再加`); } }
    const v = fx[kind + 'All'];
    if (v) { if (v < 0) { for (const p of standing(s)) hurt(s, p, kind, -v, out); out.push(`全隊 ${KN[kind]} −${-v}`); } else { for (const p of standing(s)) heal(s, p, kind, v); out.push(`全隊 ${KN[kind]} +${v}`); } }
  }
  let paid = 0; if (fx.ink) { paid = gainInk(s, fx.ink); out.push(inkNote(s, paid)); } if (isNew(s)) TR.fx(s, fx, actor, out, paid);
  if (isNew(s)) WP.lend(s, fx, actor, out);
  if (fx.shard) gainShard(s, fx.shard, out);
  if (fx.errand && errandOf(fx.errand)) { s.errand = fx.errand; s.errandN = 1; out.push(`帶着${errandOf(fx.errand).it}上路`); }
  if (fx.prog && s.then) { // 兩稿之間沒有路可以抄：近路省下力氣，耽擱了便用多一點墨
    if (fx.prog > 0) { for (const p of standing(s)) heal(s, p, 'hp', fx.prog); out.push(`少走了一段路：全隊 生命 +${fx.prog}`); } else { const g = gainInk(s, fx.prog); if (g) out.push(`耽擱了一會：${inkNote(s, g)}`); }
  } else if (fx.prog) s.extra += fx.prog;
  if (fx.relic) gainRelic(s, out);
  if (fx.grow && actor) out.push(`${actor.name} ${STATS[fx.grow]} +${grow(actor, fx.grow, 5)}`);
  if (fx.equip) { s.loot = 1; out.push('發現了裝備，每人可以挑一件'); }
  if (fx.fight) { s.next = { go: 'combat', enemy: fx.fight }; out.push('接着要打一場'); }
  if (fx.suit) putSuit(s, actor && !actor.ai ? actor : cast(s)[0], out);
  if (fx.warp) { s.next = { go: 'fall' }; out.push('墜落：掉進同一稿的另一個故事'); }
  if (fx.end) { s.ending = fx.end; s.endB = s.boss || ''; }
}

/* ---------- 各個場景 ---------- */
// 有些時候，失敗的代價只有一半
const soften = fx => Object.fromEntries(Object.entries(fx || {}).map(([k, v]) => [k, typeof v === 'number' && v < 0 && k !== 'prog' ? Math.trunc(v / 2) : v]).filter(([, v]) => v !== 0));
function openVote(s, node, now) { s.node = node; setPhase(s, 'vote', now); }
// 故事長了，連續幾頁沒有提到同行的人，便在這一頁的結果補一眼
const QUIET = 3;
function glimpse(s, node) { if (!isNew(s) || node.type !== 'result' || !['event', 'wait'].includes(node.from) || (s.qt || 0) < QUIET) return; if (seen(s, node, 'any').see || s.glR === s.layer) return; if (cast(s).length) s.glR = s.layer; glance(s, node); }
function glance(s, node) { const ps = cast(s); if (!ps.length || node.see || node.seep) return node; const p = pick(s, ps); node.see = { id: p.id, k: 'trait', x: fillLook(fresh(s, 'glance-' + p.trait, GLANCE[p.trait]), p.name, {}) }; return node; }
function showResult(s, node, now) { s.node = node; glimpse(s, node); if (s.held) { (node.bits = node.bits || []).push({ k: 'sign', x: s.held }); delete s.held; } if (s.heldF) { node.fx = [...new Set([...(node.fx || []), ...s.heldF])]; delete s.heldF; } if (s.layer && ['event', 'tempt', 'errand', 'wait', 'node'].includes(node.from) && !(node.fx || []).length && !node.keep) node.fx = ['沒有額外的得失，故事照樣往下走']; if (node.type === 'layer') pause(s, node); T_.flush(s, node); setPhase(s, 'result', now); }

function eligibleCors(s) {
  const h = humans(s).length, seers = h + (s.players.some(p => p.ai) ? 1 : 0);
  return Object.keys(CORS).filter(k => !(CORS[k].noMut || []).includes(s.mut) && (!CORS[k].humans || h >= CORS[k].humans) && (!CORS[k].seers || seers >= CORS[k].seers));
}
function rollCors(s, layer) {
  const c = DIFFS[s.settings.diff].c, n = layer <= LAYERS ? c[layer] || 0 : Math.min(3, c[LAYERS] + 1 + Math.floor((layer - LAYERS - 1) / 4)), out = [];
  // 換稿時盡量不重複上一稿的侵蝕
  const pool = shuffle(s, eligibleCors(s)).sort((x, y) => s.cors.includes(x) - s.cors.includes(y));
  for (const k of pool) { if (out.length >= n) break; if (!out.some(o => (CORS[o].no || []).includes(k) || (CORS[k].no || []).includes(o))) out.push(k); }
  return out;
}
// 故事認得你：誰帶着這些故事的經歷。回傳 [角色, 經歷]
const carried = (s, f) => humans(s).flatMap(p => ((p.bk || {}).x || []).filter(r => f(recStory(r))).map(r => [p, r]));
// 行記裡的門：出發時每段經歷各抽一次，一半機會得到一扇，再抽在第幾次選門出現。同一個故事只開一扇；多人合共最多兩扇。沒有人帶經歷便不抽籤
const DOOR_P = 0.5, DOOR_MAX = 2;
function drawDoors(s) {
  const all = carried(s, k => STORIES[k]).filter(([, r]) => usable(r)); if (!all.length) return; let out = [];
  for (const [p, r] of all) if (rnd(s) < DOOR_P) { const k = recStory(r), at = int(s, LAYERS); if (!out.some(d => d.s === k)) out.push({ p: p.id, s: k, at }); }
  if (!isSolo(s)) { const by = shuffle(s, [...new Set(out.map(d => d.p))]), two = []; while (two.length < DOOR_MAX && out.length) for (const id of by) { const mine = out.filter(d => d.p === id); if (!mine.length || two.length >= DOOR_MAX) continue; const d = pick(s, mine); two.push(d); out = out.filter(x => x !== d); } out = two; }
  if (out.length) s.kdl = out;
}
// 這一次選門輪到哪一扇。撞期的順延，走過的故事不再出現
function oldDoor(s) {
  if (s.endless || !s.kdl) return ''; const a = s.kdl.filter(d => d.s !== s.story && !s.seen.includes(d.s)), i = a.findIndex(d => d.at <= s.layer); if (i < 0) return '';
  const d = a[i]; s.kdl = a.filter(x => x !== d); return d.s;
}
// 門後的故事有人帶着經歷：書籤和一句話
function markOf2(s, k) { const all = carried(s, x => x === k).filter(([, r]) => usable(r)); if (!all.length) return null; const [p, r] = pick(s, all); return { m: recTitle(r), x: fillLook(fresh(s, 'kdoor', KNOWN_DOOR), p.name, {}) }; }
// 走進那個故事時，留下來的痕跡。髮色那一句只給填了髮色的人；改過的字和專屬做法再多一句
function traceOf(s) {
  const all = carried(s, k => k === s.story); if (!all.length || !KNOWS[s.story]) return null;
  const p = pick(s, [...new Set(all.map(a => a[0]))]), r = pick(s, all.filter(a => a[0] === p))[1], w = lookWords(p), can = KNOWS[s.story].filter(t => !t.includes('{髮色}') || w.hair);
  const x = fillLook(fresh(s, 'knows-' + s.story + (w.hair ? '1' : ''), can), p.name, w), more = KNOWS_MORE[r.k];
  return { id: p.id, x: x + (more ? '\n\n' + fillRec(fresh(s, 'knows-' + r.k, more), r, p.name) : '') };
}
// 較危險的異變。初讀不出現；重讀由第二稿起，每次最多一扇門；異讀由第一稿起，偶然兩扇都是
const RISK = { 1: [0, 0], 2: [0.5, 0], 3: [0.7, 0.25] }, riskAt = (s, i) => (s.layer < (s.settings.diff > 2 ? 0 : 1) ? 0 : RISK[s.settings.diff][i]);
function pickMuts(s) {
  const all = shuffle(s, Object.keys(MUTS).filter(k => k !== s.mut)), bad = all.filter(k => MUTS[k].risk), ok = all.filter(k => !MUTS[k].risk), n = (rnd(s) < riskAt(s, 0) ? 1 : 0) + (rnd(s) < riskAt(s, 1) ? 1 : 0);
  return shuffle(s, [...bad.slice(0, n), ...ok].slice(0, 2));
}
const pickMut = s => pickMuts(s)[int(s, 2)];
function doorOptions(s) {
  let st = shuffle(s, Object.keys(STORIES).filter(k => !s.seen.includes(k)));
  if (st.length < 2) st = shuffle(s, Object.keys(STORIES).filter(k => k !== s.story));
  const been = k => s.players.reduce((n, p) => n + ((p.co || {})[k] || []).length, 0); st = st.map(k => [k, been(k)]).sort((x, y) => x[1] - y[1]).map(x => x[0]); // 以前走完次數較少的故事先出現
  const kn = oldDoor(s); if (kn) { const other = st.find(x => x !== kn); st = int(s, 2) ? [other, kn] : [kn, other]; } // 另一扇是全隊走完次數最少的故事
  const mu = pickMuts(s);
  const o = [0, 1].map(i => { const b = markOf2(s, st[i]); return { t: STORIES[st[i]].door, d: MUTS[mu[i]].door + '。' + (b ? b.x : ''), story: st[i], mut: mu[i], ...(b ? { rec: b.m } : {}) }; });
  if (s.endless) o.push({ t: '合上書，就此離開', d: '帶着目前的一切結算。', quit: true });
  return o;
}
function openDoor(s, now) {
  const first = s.layer === 0, o = doorOptions(s), g = guide(s), odd = o.findIndex(x => (MUTS[x.mut] || {}).risk), i = !g ? 0 : odd >= 0 ? odd : int(s, 2); // 有一扇較危險，便提示那一扇
  openVote(s, { type: 'door', ...(g ? { lead: { i, x: fresh(s, 'lead-' + o[i].mut, HG_DOOR[o[i].mut]) } } : {}), n: first ? '第一扇門' : '翻頁之處', x: first ? '白色的盡頭立着兩扇門。門上沒有名字，只能靠看、靠聽，猜猜另一邊是個怎樣的故事。' : fresh(s, 'turn', TURN_X), o }, now);
}
// 走完一稿之後、走進下一稿之前：最多發生一件自己的事，輪不到的留到下一次。單人劇情和多人暗線優先，其次是個人的誘惑。then 是之後要去的地方
function gap(s, now, then) {
  if (s.endless || !s.layer || s.layer >= LAYERS || s.gapL === s.layer) return false;
  s.gapL = s.layer; Object.assign(s, { next: null, extra: 0, owe: 0, pace: 0, then }); const { back } = rise(s);
  if (back) s.risen.back = back;
  if (!(openSee(s, now) || openRoom(s, now) || openChapter(s, now) || openMt(s, now) || openTempt(s, now))) { s.then = null; return false; }
  tellRisen(s); return true;
}
// 站起來和歸隊的句子，寫在兩稿之間的第一頁：有個人劇情便在那裡，沒有便在選門那頁。舊存檔停在兩稿之間時，留到選門那頁
function tellRisen(s) { const o = s.risen; if (!o) return; delete s.risen; if (o.out.length) s.node.rs = o.out; if (o.back) s.node.pre = [o.back, s.node.pre].filter(Boolean).join('\n\n'); }
// 倒下的人重新站起來，離隊的人歸隊。句子由 tellRisen 寫出；直接跨進另一個故事的，留到翻開下一稿時才顯示
function rise(s) {
  const o = s.risen || (s.risen = { out: [] });
  for (const p of s.players) if (p.down) { p.down = false; led(s, 'fell', p); deed(s, p.id, { k: 'd', s: s.story }); p.scar += 1; p.hp = Math.ceil(maxHp(s, p) / 2); p.self = Math.ceil(maxSelf(s, p) / 2); o.out.push(`${p.name}被重新釘回書中，生命與自我上限 −1`); }
  return comeBack(s);
}
// 用碎片跨頁而沒有個人劇情時：有人倒下，便在紙縫裡停一頁，讓大家即時看見他站起來
function standUp(s, now) {
  if (!s.layer) return false; const who = s.players.find(p => p.down), { back } = rise(s), o = s.risen; if (back) o.back = back; if (!o.out.length) return false;
  s.then = s.next = { go: 'leap' }; showResult(s, { type: 'result', n: '紙縫裡', x: fresh(s, 'standup', FT.STAND_UP).replaceAll('{名字}', () => (who || humans(s)[0] || s.players[0]).name), fx: [], from: 'path' }, now); tellRisen(s); return true;
}
function enterLayer(s, o, now) {
  { const a = [...giveBack(s), ...TR.leave(s)]; if (a.length) s.heldF = [...(s.heldF || []), ...a]; } // 照理早已問過；無論由哪一條路離開，都不可以弄丟
  delete s.bs;
  const first = s.layer === 0, came = rise(s), { out, back: was } = s.risen, bill = WP.settle(s, out), back = came.back ? came : was ? { back: was } : {}; delete s.risen; s.then = null;
  s.layer += o.rift ? 2 : 1; // rift：v0.20 或以前的隨機裂縫，只有舊存檔仍會遇到
  startActs(s); s.prog = 0; s.story = o.story; s.mut = o.mut; s.seen.push(o.story); s.rerolls = 0;
  pickAlt(s); s.cors = rollCors(s, s.layer);
  for (const p of s.players) {
    p.fresh = true;
    if (!first) { heal(s, p, 'hp', 3); heal(s, p, 'self', 3); }
    if (p.trait === 'cook' && !first) { for (const q of s.players) heal(s, q, 'hp', 2); out.push(`${p.name}煮了一鍋熱的：全隊生命 +2`); }
    if (p.trait === 'scribe' && !first) out.push(`${p.name}沿途記下見聞：墨滴 +${gainOwn(s, p, 3)}`);
  }
  if (!first) for (const id of s.relics) if (RELICS[id].turn) { for (const p of standing(s)) heal(s, p, 'self', RELICS[id].turn); out.push(`${RELICS[id].n}：全隊自我 +${RELICS[id].turn}`); }
  if (!first) lateJoin(s, out);
  if (!first) out.push('翻頁時喘了一口氣：全隊生命與自我 +3');
  if (o.rift || o.leap) gainRelic(s, out);
  if (o.leap && teamSize(s) >= 4) gainRelic(s, out); // 人愈多，跳過的學習和戰利品愈多，所以多掉一件（模擬調校）
  // 每稿兩個字，完全隨機，只保證兩個不相同。帶着挑好的字，出發時第一個便是它
  const mk = first && teamKit(s, 'word'), mine = mk && ((mk.kp && mk.kp.w) || mk.kit.v), K = mk && mk.kp && mk.kp.w && keepOf(mk.kp.v), got = [mine ? giveWord(s, [mine]) : giveWord(s), giveWord(s)];
  const words = got.filter(Boolean).map((w, i) => ({ w, x: K && !i && w === mine ? keepLine(s, mk, 'word', K, { 字: w }) : fresh(s, 'got', GOT).replace('{字}', w) }));
  if (first && (s.blank || s.purse)) words.push({ w: BLANK, x: fresh(s, 'bgot', BLANK_GOT) }); // 每局一個，由玩家自己寫
  if (bill) s.held = [s.held, bill].filter(Boolean).join('\n\n');
  if (s.sg) { s.held = [s.held, s.sg].filter(Boolean).join('\n\n'); delete s.sg; }
  const more = arrival(s, o); showLayer(s, out, now, words, { ...more, ...back, ...seepLayer(s, more.pass || more.toting || back.back || (s.plot && s.plot.e < s.plot.c)) });
}
// 這一稿的標題：（異變）的（故事名稱）。t 是讀來不通順的名稱在標題中的寫法，日後新增異變或故事時留意
const TITLE_MUT = { paper: '紙造', weather: '借來天氣' }, TITLE_STORY = { bird: '填海記', perseus: '不可直視之物' };
const titleBits = (mut, story) => [TITLE_MUT[mut] || MUTS[mut].n, TITLE_STORY[story] || STORIES[story].n];
export const titleFor = (mut, story) => titleBits(mut, story).join('的'), titleParts = s => titleBits(s.mut, s.story);
export const titleOf = s => (MUTS[s.mut] && STORIES[s.story] ? titleFor(s.mut, s.story) + ((s.cors || []).length ? '．' + s.cors.map(c => CORS[c].n).join('、') : '') : '');
function showLayer(s, out, now, words = [], more = {}) {
  const st = STORIES[s.story], note = nextNote(s), mem = traceOf(s), sheet = isSolo(s) ? null : mtTurn(s, note);
  if (note != null) s.notes.push(note);
  s.next = { go: 'event' };
  log(s, titleOf(s), `異變「${MUTS[s.mut].n}」${s.cors.length ? '，侵蝕「' + s.cors.map(c => CORS[c].n).join('」「') + '」' : ''}`);
  // 第一層的線索：編號放在狀態裡，畫面只讓本人看見自己的一段
  let clue = null;
  if (s.layer === 1) for (const p of s.players) if (!p.ai && !(p.q && p.q.c !== undefined)) { const t = taleOf(p), can = REASONS[t.y].clue.map((_, i) => i).filter(i => clueOk(t.y, i, t.a)); p.q = { ...p.q, c: pick(s, can) }; (clue = clue || {})[p.id] = p.q.c; }
  showResult(s, { type: 'layer', n: st.n, src: st.src, x: st.intro, x2: (actsOf(s) && actsOf(s).mut[s.mut]) || fill(s, MUTS[s.mut].x), fx: out, note, ...(sheet ? { sheet, slop: sheet.join('') } : {}), ...(mem ? { mem } : {}), ...more, ...(words.length ? { words } : {}), ...(clue ? { clue } : {}) }, now);
}
// 走進下一稿。開門之後、故事開始之前，輪到有自己的事要想的人，先停一頁：各人只看見自己的，沒有的人看到等候的一頁
function enter(s, o, now) {
  let my = null; for (const p of s.players) { const m = T_.askOf(s, p, n => int(s, n)); if (m) (my = my || {})[p.id] = { ...m, a: fresh(s, 'own-in', OWN_PASS) }; }
  if (!my) return enterLayer(s, o, now); if (s.layer) { const { back } = rise(s); if (back) s.risen.back = back; }
  s.next = { go: 'enter', o }; s.node = { type: 'own', n: '你自己的事', x: '', my }; if (s.risen && s.risen.out.length) { s.node.rs = s.risen.out; s.risen.out = []; } setPhase(s, 'result', now);
}
// 個人任務的誘惑：每次翻頁之前最多一段，原因相同的人共用。剩下的機會剛好夠時必定出現
function temptsLeft(s) { return [...new Set(s.players.filter(p => !p.ai).map(p => taleOf(p).y))].filter(y => !(s.tempted || []).includes(y)); }
function openTempt(s, now) {
  const left = temptsLeft(s), room = LAYERS - s.layer;
  if (!left.length || (left.length < room && rnd(s) >= left.length / room)) return false;
  const y = pick(s, left); s.tempted = [...(s.tempted || []), y];
  const node = temptNode(y, s.players.filter(p => !p.ai && taleOf(p).y === y), humans(s).length < 2);
  if (waysOf(s, node.id).length) personView(s, node); // 只有某些角色才看得見的做法
  openVote(s, node, now); return true;
}
const SUIT_D = '換下的裝備由侍從保管';
// 現場的一句。借來的東西，不會借自眼前這個故事
const atLine = s => { const m = MUTS[s.mut], a = m.src ? m.at.filter((_, i) => m.src[i] !== s.story) : m.at; return fill(s, fresh(s, 'at' + s.mut + (a.length < m.at.length ? s.story : ''), a)); };
function openEvent(s, now) {
  const A = actsOf(s), act = A && A.acts[s.act];
  let pool = EVENTS.filter(e => e.s === s.story && !s.used.includes(e.id));
  if (!pool.length) pool = EVENTS.filter(e => e.s === s.story);
  if (A) { pool = EVENTS.filter(e => e.id === act.id); s.did = 1; }
  const keep = f => { const a = pool.filter(f); if (a.length) pool = a; };
  if (!s.pastN) keep(e => hasPast(s, e.id)); // 這一局還未重遇改過的故事，便先選它
  keep(e => cast(s).some(p => (WAY[e.id] || {})[p.trait] || (WAYS[e.id] || []).some(w => w.c === 'trait:' + p.trait))); // 其次是隊中特質用得着的事件
  keep(e => waysOf(s, e.id).length);
  const e = pick(s, pool); s.used.push(e.id); if (varies(e.id)) for (const p of s.players) if (!p.ai) p.va = fitVa([...(p.va || []), e.id]);
  const m = MUTS[s.mut], o = e.o.map(x => ({ ...x }));
  const rc = carriedHere(s, e.id), take = !actsOf(s) && rc.some(c => c.k === 'e') && errandOf(s.story), flex = take ? { t: take.take[0], ok: take.take[1], okf: { errand: s.story }, fl: 'take' } : rc.length ? null : flexFor(s, e.id); const risky = m.risk && isNew(s), prev = isNew(s) && s.act && EVENTS.find(e => e.id === A.acts[s.act - 1].id);
  for (const x of o) if (x.suit) x.d = SUIT_D;
  const node = { type: 'event', id: e.id, n: e.n, x: e.x, ...(act && act.indoor ? {} : { at: atLine(s) }), o };
  if (isNew(s)) WP.odd(s, node, o, prev && prev.o); if (risky) o.push(...WP.ex(s, m.ex, s.exN++, !!flex || rc.length > 0)); else if (!flex && !rc.length) o.push({ ...m.ex[s.exN++ % m.ex.length], mutx: true });
  if (A) actLead(s, node, A);
  if (EDITS[e.id]) node.edit = EDITS[e.id].at; // 改字的選項由玩家提出時才加進 o 的末尾
  if (hasCor(s, 'witness')) {
    const seers = [...humans(s), ...s.players.filter(p => p.id === HG.id)].map(p => p.id);
    if (seers.length >= 2) {
      const order = shuffle(s, o.map((_, i) => i)); node.trap = order[0]; const safe = order.slice(1);
      node.view = {}; seers.forEach(id => { node.view[id] = []; });
      for (let i = 0; i < Math.max(safe.length, seers.length); i++) node.view[seers[i % seers.length]].push(safe[i % safe.length]);
      node.shown = {};
    }
  }
  if (A) ruleLead(s, node, A); if (isNew(s)) { WP.lead(s, node, tell1); TR.lead(s, node, tell1); }
  wornLead(s, node);
  if (!isSolo(s)) mtPre(s, node);
  else if (!node.pre && (s.slopN || 0) < 2 && rnd(s) < 0.3) { s.slopN = (s.slopN || 0) + 1; node.pre = fresh(s, 'slop', P.SLOP); } // 旁白的怪腔，每局最多兩次
  // 在異文之後加入，不會被動手腳
  if (flex) o.push(flex); if (!rc.some(c => c.k === 'w')) pastVersion(s, node); ownEcho(s, node); // 帶着這一段經歷的，由角色自己察覺，不再重複一句
  personView(s, node); if (rc.length) notice(s, node, rc);
  if (node.edit && s.settings.tutorial && !s.taught) { s.taught = 1; node.teach = ['hg', 'duo'].includes(comp(s)) ? 'hg' : 'me'; } // 第一處可以改字的地方，帶着做一次
  oddLine(s, node); openVote(s, node, now);
}
// 一定要繞路時的一句
const MUST = ['前面的路給倒下來的樹擋住了，要先繞開。', '你們走錯了一個彎，發現時已經走了很遠。', '耽擱得太久，原來的路已經看不清楚。', '直路上有人在修路，牌子寫着「請稍後再來」。', '橋斷了一截，不算長，但跳不過去。', '霧忽然濃了，只好揀看得見的地方走。', '剛才跑得太急，誰也沒有留意是往哪邊跑。', '前面的腳印亂成一團，分不出哪一行才對。', '路口站着一群鵝，怎樣也不肯讓開。', '鞋底濕透了，你們只好揀乾的地方落腳。'];
const GOES = { event: '前面有事發生', fight: '前面有敵人', rest: '前面可以歇腳', shop: '前面有攤檔', node: '前面有人等着和你們交換', wait: '前面有人想託你們一件事' };
// 分幕的故事，幕數由各故事自己決定。s.act 走完了幾幕、s.did 正在這一幕、s.marks 各幕留下的記號、s.dn 這一稿繞過幾次路、s.det 這次有沒有繞路、s.skip 沒有經過岔路。
// oldA：更新前已走到一半的一稿，照舊走三幕。
// oldL：更新前已走到一半的一稿，照舊規則走完
// oldB：v0.50 或以前走到一半的一稿，照舊的幕數和現象走完
const ALTED = new Map();
const altered = (s, A) => { if (!A || !A.alt || !s.alt) return A; const k = s.story + '|' + s.alt.join(); if (!ALTED.has(k)) ALTED.set(k, { ...A, acts: A.acts.map((a, i) => (A.alt[a.id] || []).find(x => x.id === s.alt[i]) || a) }); return ALTED.get(k); };
// 走進故事時，每一幕抽一款：先抽最少人見過的，都見過便抽隔得最久的
function pickAlt(s) {
  delete s.alt; const A = ACTS[s.story]; if (!A || !A.alt) return; const hs = s.players.filter(p => !p.ai);
  s.alt = A.acts.map(a => { const l = [a.id, ...(A.alt[a.id] || []).map(x => x.id)]; if (l.length < 2) return a.id; const age = id => hs.map(p => fitVa(p.va).indexOf(id)), n = id => age(id).filter(i => i >= 0).length, m = Math.min(...l.map(n)), c = l.filter(id => n(id) === m); return m ? c.reduce((x, y) => (Math.max(...age(y)) < Math.max(...age(x)) ? y : x)) : pick(s, c); });
}
const actsOf = s => (s.layer && s.oldL !== s.layer && altered(s, (s.oldA === s.layer ? ACTS_OLD : s.oldB === s.layer ? ACTS_MID : ACTS)[s.story])) || null; // 每幕有幾款寫法的故事，按這一稿抽定的 s.alt 換上
const isNew = s => !!s.layer && ![s.oldL, s.oldA, s.oldB].includes(s.layer) && !!actsOf(s), local = s => (isNew(s) && LOCAL[s.story]) || null;
const ACT_OF = Object.fromEntries(EVENTS.map(e => [e.id, e.s])); // 有故事首領的五幕故事本身已經較長，只繞一次路
const detMax = A => (A.acts.length > 4 && !Object.hasOwn(STORY_BOSS, ACT_OF[A.acts[0].id]) ? 2 : 1);
export const actCount = s => (actsOf(s) ? actsOf(s).acts.length : 0);
export const acting = s => !!actsOf(s);
export const actNow = s => (actsOf(s) ? Math.min(actCount(s), (s.act || 0) + (s.did ? 1 : 0)) : 0);
function startActs(s) { delete s.alt; Object.assign(s, { act: 0, did: 0, marks: [], det: 0, dn: 0, skip: 0, edL: 0, rl: {} }); }
const RUN_INK = 3; // 信差每稿第一次沒有繞路，順路送一封信
// 這一幕正文之前的句子：沒有經過岔路時的過場，以及最後一幕按之前選擇加的一句
const tell1 = (nd, x) => { (nd.pf = nd.pf || []).push(x); }; // 走進這一頁便生效的得失：不寫進正文，畫面排在角色的反應之下、選項之上
function actLead(s, node, A) {
  const a = A.acts[s.act], x = []; if (s.skip && s.act) x.push(A.acts[s.act - 1].go);
  if (s.act && !s.det && s.runL !== s.layer) { const p = cast(s).find(p => p.trait === 'courier'); if (p) { s.runL = s.layer; tell1(node, `${p.name}抄了熟路，順便送了一封信：墨滴 +${gainOwn(s, p, RUN_INK)}`); } }
  if (a.since) x.push(a.since[[...s.marks].reverse().find(k => k && a.since[k])] || a.since.none);
  if (x.length) node.go = x.join('\n\n'); s.skip = 0; s.det = 0;
}
// 選了甚麼，留給後面的句子用。擲骰失敗不留記號，因為事情沒有照做
function keepMark(s, i, o, roll) {
  const A = actsOf(s), a = A && A.acts[s.act], w = o.gw || o.pw, last = a && s.act === A.acts.length - 1; if (!a) return;
  if (o.tw) { s.marks[s.act] = ''; return; }
  s.marks[s.act] = w ? (last ? 'edit' : a.editMark[w] || (w === BLANK && Object.values(a.editMark)[0]) || '') : roll && !roll.good ? ((o.nof || {}).fight ? 'fight' : '') : o.mk || a.marks[i] || '';
}
// 一個場景完結：走完一幕便到岔路，繞完路便到下一幕。n 是抄近路（正）或多繞一段（負）
function actStep(s, now) {
  const n = (s.extra || 0) + (s.owe || 0), A = actsOf(s), rl = s.rl || (s.rl = {}); s.owe = 0; s.extra = 0; s.pace = 0;
  if (s.did) {
    if (TR.after(s, now)) { s.owe = n; return; } // 一幕的結果之後，有些故事先問一次
    s.did = 0; s.act++; rl.hair = (rl.hair || 0) + 1; if (s.act >= A.acts.length) return waitOpen(s) ? openWait(s, now, 'tail') : openCoda(s, now);
    if (isNew(s) && !rl.mid && firstOf(A.acts[s.act - 1].id) === NODES[s.story].at) { s.owe = n; return openMid(s, now); } // 每個故事必經的一處，不算繞路。抄近路或耽擱了，留到之後才計
    const last = s.layer === 4 && !s.endless && !s.fireN && s.act === A.acts.length - 1; // 第四稿之前沒有歇過腳，最後一次岔路不可錯過
    if (n >= 0 && !canLeap(s) && !last && (n > 0 || (s.dn || 0) >= detMax(A))) { s.skip = 1; return skipTo(s, now); } // 每稿繞路有上限，繞夠了便直接往下一幕；可以跨頁時仍要經過岔路，否則會錯過
    return openPath(s, now, n < 0);
  }
  if (rl.hold) { const h = rl.hold; rl.hold = 0; s.owe = n; return h > 3 ? skipTo(s, now) : h > 1 ? goEvent(s, now) : openEvent(s, now); } // 走進這一幕之前的事做完了
  if (rl.mi) { rl.mi = 0; s.owe = n; if (canLeap(s)) return openPath(s, now, false, '', true); s.skip = 1; return goEvent(s, now); }
  if (s.det) { rl.hair = (rl.hair || 0) + (rl.fire ? 2 : 1); rl.rest = rl.fire; } rl.fire = 0;
  if (n < 0 && s.act && !s.det) return openPath(s, now, true); // 耽擱了：還未繞過路時才繞
  s.owe = n; goEvent(s, now);
}
// 走進下一幕。有些故事在這之前還有一件事
function skipTo(s, now) { const rl = s.rl || (s.rl = {}); if (isNew(s)) { rl.hold = 4; if (TR.before(s, now)) return; rl.hold = 1; if (WP.before(s, now)) return; rl.hold = 0; } openEvent(s, now); }
function goEvent(s, now) { const rl = s.rl || (s.rl = {}); if (isNew(s)) { rl.hold = 2; if (TR.before(s, now) || WP.before(s, now)) return; rl.hold = 1; if (LR.before(s, now)) return; rl.hold = 0; } openEvent(s, now); }
// 必經的一處：特色節點約六成，營火和攤檔各兩成，每一稿開頭抽定。沒有人用得着特色節點，便改為營火或攤檔。未抽中的特色節點，會在之後的岔路出現
const MID_NODE = 0.6, midOf = s => { const rl = s.rl || (s.rl = {}); return rl.way || (rl.way = rnd(s) < MID_NODE ? 'node' : pick(s, ['rest', 'shop'])); };
function openMid(s, now) {
  const rl = s.rl; let k = midOf(s); rl.mid = 1; rl.mi = 1; s.det = 0;
  if (s.layer === 4 && !s.endless && !s.fireN && s.act === actsOf(s).acts.length - 1) k = 'rest'; // 第四稿之前沒有歇過腳，這是最後一次機會
  else if (waitOpen(s) && rnd(s) < WAIT_MID) return openWait(s, now, 'mid'); // 抽中的特色節點留到之後的岔路
  if (k === 'node') { if (nodeOpen(s, true)) { rl.nd = 1; return openNode(s, now); } k = pick(s, ['rest', 'shop']); }
  if (k === 'shop') return openShop(s, now); for (const p of s.players) if (p.mis) p.mis = null; return openSlip(s, { go: 'rest' }, now) || openRest(s, now);
}
/* ---------- 各故事自己的現象 ---------- */
// 規矩只寫在這裡和製作筆記，不可寫進畫面、說明、更新紀錄或 README。畫面只有現象：數字有變，便必定有一句話
// s.rl 只屬於這一稿：ate 每人吃了幾口、hair 頭髮、fire 正在歇腳、rest 剛歇過腳。s.edL 這一稿改過幾次字
const ruleOf = s => (s.layer && s.oldA !== s.layer && s.oldL !== s.layer && (s.oldB !== s.layer || RULED.includes(s.story)) && RULE[s.story] && actsOf(s) ? s.story : '');
const EAT_HP = 3; // 吃一口恢復多少生命。滿血時改為生命上限 +1，每人在每一稿只有一次
function ruleLead(s, node, A) {
  const k = ruleOf(s), last = s.act === A.acts.length - 1, R = RULE[k], rl = s.rl || (s.rl = {}); if (!k) return;
  const say = g => { node.pre = fresh(s, k + '-' + g, R[g]); };
  if (k === 'candy') {
    if (!last) { say('plate'); node.eat = R.eat[s.act % R.eat.length]; node.ate = {}; return; }
    const ps = s.players.filter(p => (rl.ate || {})[p.id]); if (!ps.length) return say('none'); say('owe'); node.fx = [];
    for (const p of ps) { let d = rl.ate[p.id] * 2 + 1; if (s.edL) d = Math.floor(d / 2); d = Math.max(0, Math.min(d, p.hp - 1)); p.hp -= d; node.fx.push(d ? `${p.name} 生命 −${d}（吃過 ${rl.ate[p.id]} 口${s.edL ? '，因為改過字，只收一半' : ''}）` : `${p.name}沒有失去生命`); }
  }
  if (k === 'rapunzel' && s.act) {
    if (last && rl.hair >= 4) { say('long'); node.rm = { all: 15 }; node.half = 1; tell1(node, '頭髮夠長：這一幕全部判定 +15，失手的代價減半'); } else say(rl.rest ? 'rest' : 'grow'); rl.rest = 0;
  }
  if (isNew(s)) LR.lead(s, node, A);
  if (k === 'raksha') { const st = A.acts[s.act].st; node.pre = fresh(s, 'notice-' + st, R.notice[st]); node.rm = { st, ...(s.edL ? { ed: 1 } : {}) }; tell1(node, `這一幕的${STATS[st]}判定：${STATS[st]}是自己最弱的一項便 +25，是最強的一項便 ${s.edL ? '不加不減（因為改過字）' : '−15'}`); }
}
// 走到結尾才有的一段。回傳多出的一句
function ruleEnd(s, A, fx) {
  const k = ruleOf(s), R = RULE[k], rl = s.rl || {}, all = A.acts.length - 1; if (!k) return '';
  if (k === 'candy') {
    const ate = rl.ate || {}, ps = s.players.filter(p => ate[p.id] >= all && !p.down); if (!Object.keys(ate).length) { s.loot = 1; fx.push('發現了裝備，每人可以挑一件'); return fresh(s, 'candy-clean', R.clean); }
    for (const p of ps) { const b = maxHp(s, p), g = grow(p, 'str', 3 + int(s, 4)); p.hp += maxHp(s, p) - b; if (g) fx.push(`${p.name} ${STATS.str} +${g}`); } return ps.length ? fresh(s, 'candy-full', R.full) : '';
  }
  if (k === 'rapunzel' && rl.hair > 5) { fx.push(inkNote(s, gainInk(s, 5))); if (rl.hair > 6) { for (const p of standing(s)) heal(s, p, 'self', 2); fx.push('全隊 自我 +2'); } return fresh(s, 'rapunzel-tail', R.tail); }
  return isNew(s) ? LR.end(s, A, fx) : '';
}
// 故事草草收場：先回應玩家在最後一幕做過的事，再接一段。全隊看過最少次的先出
// 爛尾之後，地上偶然有一張紙。每個故事只有自己那一張；落空後，下次走到這個故事的盡頭時機會較高。多人時全隊抽一次，未有的人都得到
// 另外的一種只限單人：拾到的張數夠了才會出現，被代替的那一張保留機會，以後仍可拾到
function endNote(s) {
  const k = s.story, hs = humans(s); if (!END_NOTES[k] || !hs.length) return null; for (const p of hs) p.nt = fitNt(p.nt);
  const need = hs.filter(p => !p.nt.g.includes(k)), me = hs[0], q = isSolo(s) && END_KEYS.find(q => !me.nt.k.includes(q.k)), key = q && me.nt.g.length >= q.need ? q : null, hit = n => rnd(s) < Math.min(1, NOTE_ODDS.first + NOTE_ODDS.step * n);
  const take = id => ({ k: id, f: fresh(s, 'found', FOUND) }), gain = () => { me.nt.k.push(key.k); me.nt.n = me.nt.z = 0; return take(key.k); };
  if (!need.length) { if (!key) return null; if (hit(me.nt.z)) return gain(); me.nt.z++; return null; }
  if (!hit(Math.max(...need.map(p => p.nt.m[k] || 0)))) { for (const p of need) p.nt.m[k] = (p.nt.m[k] || 0) + 1; return null; }
  if (key) { if (rnd(s) < Math.min(1, NOTE_ODDS.key + NOTE_ODDS.keyStep * me.nt.n)) return gain(); me.nt.n++; }
  for (const p of need) { p.nt.g.push(k); delete p.nt.m[k]; } return take(k);
}
function openCoda(s, now) {
  if (askKept(s, now, { go: 'coda' })) return;
  if (TR.take(s, now)) return;
  const B = TR.boss(s), rl = s.rl || (s.rl = {}); if (B && isNew(s) && !rl.sb) { rl.sb = 1; s.next = { go: 'combat', enemy: B.id }; return showResult(s, { type: 'result', n: B.n, x: B.lead, fx: [], from: 'sboss' }, now); } // 故事首領：結尾之前必定一場
  if (askBack(s, now, { go: 'coda' })) return;
  const E = actsOf(s).end, hs = s.players.filter(p => !p.ai), n = i => hs.filter(p => ((p.co || {})[s.story] || []).includes(i)).length;
  const can = E.mess.map((_, i) => i).filter(i => !s.marks.includes(E.mess[i].no)), i = pick(s, can.filter(i => n(i) === Math.min(...can.map(n))));
  for (const p of hs) { const a = (p.co || {})[s.story] || []; p.co = { ...p.co, [s.story]: a.length + 1 >= E.mess.length ? [i] : [...new Set([...a, i])] }; } // 全部看過便由頭再來
  const A = actsOf(s), fx = [], more = [ruleEnd(s, A, fx), isNew(s) && WP.settle(s, fx)].filter(Boolean).join('\n\n'), x = E.since[s.marks[A.acts.length - 1]] || E.since.none;
  s.next = { go: ruleOf(s) === 'raksha' ? 'fair' : 'growth' }; const nt = endNote(s); showResult(s, { type: 'coda', n: '從此以後', x: more ? x + '\n\n' + more : x, x2: E.mess[i].x, i, fx, ...(nt ? { nt } : {}) }, now);
}
function openPath(s, now, must, not, only) { // not：重抽時，原本那條不用戰鬥的路。only：剛剛停過一處，只問往下走還是跨頁
  // 三條路：內容隨機，快慢隨機。玩家只看到描述，選了才知道遇上甚麼
  const pool = shuffle(s, ['event', 'event', 'fight', 'fight', 'rest', 'shop']), types = [];
  for (const k of pool) if (types.length < 3 && (!types.includes(k) || k === 'event' || k === 'fight')) types.push(k);
  if (new Set(types).size < 2) types[2] = pick(s, ['rest', 'shop']);
  const needFire = s.layer === 4 && !s.endless && !s.fireN; if (needFire && !types.includes('rest')) types[types.length - 1] = 'rest'; // 第四稿之前沒有歇過腳，必定有一條路通往營火
  const A = actsOf(s);
  if (A) { // 往下一幕，或者先繞一段路；must：這次一定要繞
    // 只要可以繞路，必定同時有一條戰鬥的路和一條不用戰鬥的路，想打和不想打的人都有得選
    const calm = needFire ? 'rest' : not ? (not === 'rest' ? 'shop' : 'rest') : pick(s, ['rest', 'shop']); types.length = 0; types.push(...shuffle(s, only ? [] : must ? ['fight', 'rest', 'shop'] : (s.dn || 0) >= detMax(A) ? (needFire ? ['rest'] : []) : ['fight', calm]));
    if (!must) types.splice(int(s, types.length + 1), 0, 'event');
  }
  if (isNew(s) && !only && !must) { const f = [...WP.fewer(s, types, needFire)]; types.length = 0; types.push(...f); }
  const N = A && !not && !only && !(s.mut === 'rush' && isNew(s) && types.length < 2) && nodeOpen(s); if (N) { const at = types.map((k, i) => (['event', 'fight'].includes(k) || (k === 'rest' && needFire) ? -1 : i)).filter(i => i >= 0); if (at.length) types[pick(s, at)] = 'node'; else if (types.length > 1) types.splice(int(s, types.length + 1), 0, 'node'); if (types.includes('node')) s.rl.nd = 1; } // 特殊節點佔用不用戰鬥的一條路；那條路是必須的營火時才另加一條
  if (A && !only && waitOpen(s) && types.length > 1 && rnd(s) < WAIT_WAY) types.splice(int(s, types.length + 1), 0, 'wait');
  const pace = shuffle(s, [1, 2, 3]);
  const o = types.map((k, i) => { if (k === 'wait') return waitOption(s); if (k === 'node') return { t: fresh(s, 'node-' + N, NODES[N].path), d: '', to: k }; if (A) { const id = A.acts[s.act] && firstOf(A.acts[s.act].id), b = k === 'event' ? id : k; return { t: fresh(s, s.story + b, k === 'event' ? A.paths.to[id] : A.paths[k]), d: '', to: k }; } const t = fresh(s, k, PATHS[k]); return { t, d: fresh(s, 'pace' + pace[i], PACE[pace[i]]), to: k, pace: pace[i] }; });
  const free = shuffle(s, o.map((_, i) => i)); for (const p of cast(s)) if (p.trait === 'mapper' && free.length) { const q = o[free.pop()]; q.d += `（${p.name}認得這條路：${GOES[q.to]}）`; }
  const R = RULE[ruleOf(s)], odd = !R ? '' : canLeap(s) && shardsOf(s).length < SHARD_MAX ? fresh(s, 'thin', R.thin) : shutIn(s) && !deadEnd(s) && shardsOf(s).length >= SHARD_MAX ? fresh(s, 'shut', R.shut) : '';
  if (canLeap(s)) { s.lp = 0; o.push(leapOption(s)); } // 必須放在最後：要過半數同意才算
  const ks = s.ks ? keepShard(s) : '', home = s.layer === LAYERS && !s.spE ? (s.spE = 1, seep(s, true)) : {}; // 首領登場那一頁不放角色的世界，改在最後一稿第一個分岔出現
  const mk = home.seep ? (a, nd) => nd : seen; openVote(s, mk(s, { type: 'path', ...(shutIn(s) && !deadEnd(s) && shardsOf(s).length >= SHARD_MAX && R ? { pf: ['碎片齊了，但這裡暫時用不到；再走一段便可以'] } : {}), ...home, ...(ks ? { pre: ks } : {}), n: '分岔的句子', x: A ? [s.det ? '' : A.acts[s.act - 1].go, must ? fresh(s, 'must', MUST) : '', odd].filter(Boolean).join('\n\n') : '故事在這裡斷開，接出三種寫法。', at: atLine(s), o }, 'any', 0.5), now);
}
/* ---------- 委託：有人在等你們 ---------- */
// 走過有人想託付東西的一幕之後，必經的一處和岔路都可能遇到他，由岔路走過去便算繞了一次路。那一幕是最後一幕的故事，在結尾之前直接出現。看完才決定接不接。
// s.rl.wl 已經看過。fk 是要回去的岔口，只有 v0.54 或以前走到一半的冒險才有
const WAIT_MID = 0.5, WAIT_WAY = 0.85;
const waitOpen = s => { const e = errandOf(s.story), A = actsOf(s); return !!e && !!A && !(s.rl || {}).wl && canTake(s, s.story) && A.acts.slice(0, s.act).some(a => firstOf(a.id) === e.from); };
// 走完最後一幕之後，會不會先遇到他
const tailNext = s => waitOpen({ ...s, act: s.act + 1 });
const waitSay = (s, k, list) => fresh(s, 'wait-' + k, list).replace(/\{(誰|託付)\}/g, (_, x) => (x === '誰' ? WHO[s.story] : errandOf(s.story).it));
const waitOption = s => ({ t: waitSay(s, 'way', WAY_T), d: '', to: 'wait' });
// at：way 由岔路走過去、mid 必經的一處、tail 結尾之前
function openWait(s, now, at) {
  const e = errandOf(s.story), solo = isSolo(s), lead = at === 'tail' ? fresh(s, 'tail-x', TAIL_X) : at === 'mid' ? waitSay(s, 'way', WAY_T) : ''; s.rl.wl = 1;
  openVote(s, glance(s, { ...worldLine(s), type: 'wait', at2: at, n: e.n, x: [lead, waitSay(s, 'back', BACK_X), `你們${e.take[0]}。`, e.take[1]].filter(Boolean).join('\n\n'), rule: RULE_X(e.it, MOTIFS[e.to].n, solo), o: [{ t: waitSay(s, 'no', NO_T) }, { t: waitSay(s, 'yes', YES_T), maj: true, fl: 'take' }] }), now);
}
function answerWait(s, yes, how, now) {
  const out = [], n = s.node.n, bk = s.rl.fk; if (yes) apply(s, { errand: s.story }, null, out); const x = waitSay(s, yes ? 'yesx' : 'nox', yes ? YES_X : NO_X); log(s, n, yes ? '接下了' : '沒有接下', null, out);
  if (bk && bk.o.length > 1) return backFork(s, now, [how, x].filter(Boolean).join('\n\n'), out);
  s.next = { go: bk ? 'fork' : s.node.at2 === 'tail' ? 'tail' : 'after' }; s.extra = 0; showResult(s, { type: 'result', n, x, fx: out, how, from: 'wait' }, now);
}
function backFork(s, now, pre, fx) {
  const bk = s.rl.fk; delete s.rl.fk; if (bk && bk.o.length > 1) return openVote(s, { type: 'path', ...bk, ...(pre ? { pre } : {}), ...(fx && fx.length ? { fx } : {}) }, now);
  return !actsOf(s) ? nextStep(s, now) : bk && bk.o[0].to === 'coda' ? openCoda(s, now) : goEvent(s, now);
}
/* ---------- 特殊節點 ---------- */
// 每個故事一種，每次進入故事最多出現一次。畫面只寫付出和得到（rule）；與故事規矩的配合只寫在這裡：
// candy 不算進吃過的東西；rapunzel 有人加工過便剪短一截頭髮；raksha 告示貶低的那項能力，必定有一件相關的異物
const FORGE_INK = 4;
const swappable = (p, k) => !!p[k] && !EQUIP[p[k]].own && !onLoan(p, k), forgeable = (p, k) => swappable(p, k) && !isForged(p, p[k]);
const typeOf = nk => (NODES[nk] || {}).type || '';
export const nodeSlots = (nk, p) => Object.keys(SLOTS).filter(k => (typeOf(nk) === 'swap-gear' ? swappable : typeOf(nk) === 'forge' ? forgeable : () => false)(p, k));
export const forgeCost = (s, p) => FORGE_INK - ((s.node.more || {})[p.id] ? NODES[s.node.nk].way.less : 0);
const dealable = s => s.relics.filter(id => RELICS[id] && !RELICS[id].own);
// 用生命、自我或墨去換的節點：每個人要付多少。不會令人倒下。海巫的兩種減免不疊加
const NODE_PAY = { bird: ['hp', 4], mermaid: ['self', 4], perseus: ['self', 3], skin: ['self', 3] }, NODE_RELIC = 2, BET_MAX = 6;
const midRelic = s => (s.nr || 0) < NODE_RELIC && Object.keys(RELICS).some(id => !RELICS[id].own && !s.relics.includes(id)); // 每局最多由節點得到兩件異物
export function nodeCost(s, p) { const k = s.node && s.node.nk ? s.node.nk : s.story, c = NODE_PAY[k]; if (!c) return 0; const w = NODES[k].way, less = Math.max(k === 'mermaid' && LR.voice(s) === p.id ? NODES[k].less : 0, w.less && ((s.node || {}).more || {})[p.id] ? w.less : 0); return Math.max(1, c[1] - less); }
const canPay = (s, p) => !p.down && !p.away && p[NODE_PAY[s.story][0]] > nodeCost(s, p);
// 有人用得着才出現。回傳故事編號。mid：在必經的一處；抽中了在那裡出現的，岔路上便不會先見到
function nodeOpen(s, mid) {
  const k = ruleOf(s), ty = typeOf(k); if (!NODES[k] || (s.rl || {}).nd || (!mid && isNew(s) && midOf(s) === 'node' && !s.rl.mid)) return '';
  if (ty === 'fight') return k !== 'sirens' || midRelic(s) ? k : ''; if (ty === 'swap-relic') return dealable(s).length ? k : '';
  if (k === 'seven') return humans(s).some(p => !p.down && inkOf(s, p) > 0) ? k : '';
  if (NODE_PAY[k]) return (k === 'bird' || k === 'perseus' || midRelic(s)) && humans(s).some(p => canPay(s, p)) ? k : '';
  return humans(s).some(p => nodeSlots(k, p).length) ? k : '';
}
const wayText = (t, p, f) => fillLook(t, p.name, f.words || {}), PAYN = { hp: '生命', self: '自我' };
// 全隊投票的節點（交換異物、險鬥、搬石頭、喝藥、乞丐的賭局）和各人自己決定的節點（裝備、山泉、七隻杯）
const TEAM = ['swap-relic', 'fight'], teamNode = k => TEAM.includes(typeOf(k)) || ['bird', 'mermaid', 'skin'].includes(k);
function dealOptions(s) {
  const nd = s.node, k = nd.nk, N = NODES[k], solo = isSolo(s), out = { t: N.out };
  if (k === 'raksha') return [out, ...dealable(s).map(id => ({ t: N.t.replace('{舊}', `「${RELICS[id].n}」`), d: RELICS[id].d, maj: true, id }))];
  if (N.type === 'fight') return [out, { t: N.t, d: '', maj: true, go: 1 }];
  const kd = NODE_PAY[k][0], odds = k === 'skin' ? p => `，${50 + (nd.more[p.id] ? N.way.luck : 0)}% 機會得到異物` : () => '';
  return [out, ...humans(s).filter(p => canPay(s, p)).map(p => { const c = nodeCost(s, p), pay = `${solo ? '' : p.name + ' '}${PAYN[kd]} −${c}`; return { t: solo ? N.t : `${N.t}（由${p.name}去）`, d: pay + odds(p), maj: true, by: p.id, pay }; })];
}
function openNode(s, now) {
  const k = ruleOf(s), N = NODES[k], solo = isSolo(s), way = {}, team = teamNode(k), mid = !!(s.rl || {}).mi; if (!N) return openEvent(s, now); const w = N.way;
  for (const p of humans(s)) { const f = !p.down && (!NODE_PAY[k] || canPay(s, p)) && fits(p, w.c); if (f && (!team || !Object.keys(way).length)) way[p.id] = { see: wayText(w.see, p, f), t: wayText(w.t, p, f), ok: wayText(w.ok, p, f) }; }
  const x = fresh(s, 'nodex-' + k, N.scene), node = { type: team ? 'node' : 'pick', nk: k, n: N.n, x: mid ? [N.lead, fresh(s, 'node-' + k, N.path), x].join('\n\n') : x, rule: solo ? N.rule1 || N.rule : N.rule, way, more: {}, ...(mid ? { mid: 1 } : {}) };
  if (k === 'bird' && !canShard(s)) node.rule = node.rule.replace('換一塊海或石的碎片', '換 5 滴墨');
  if (team) { s.node = { ...node, step: 1 }; return openVote(s, seen(s, { ...node, step: 1, o: dealOptions(s) }, 'any'), now); }
  s.node = { ...node, kind: 'node', offers: Object.fromEntries(s.players.map(p => [p.id, []])), two: {}, did: {}, fxs: {} }; setPhase(s, 'pick', now);
}
const nodeText = (s, k, m, lose) => fresh(s, (lose ? 'nodef-' : 'noded-') + k, NODES[k][lose ? 'lose' : 'done']).replace(/\{(名字|舊|新)\}/g, (_, x) => m[x]);
// 賭：第幾次擲骰有規律的故事，這一次也算
export const betOdds = (s, p) => LR.forced(LR.next7(s)) ?? 50 + ((s.node.more || {})[p.id] ? NODES[s.node.nk].way.luck : 0);
// 各人自己的步驟：way 專屬做法、put 放進模子、take 揀走一件、forge 加工、dip 留下倒影、bet 押墨、leave 甚麼也不做
function nodeAct(s, p, a, now) {
  const nd = s.node, k = nd.nk, ty = typeOf(k); if (!k || p.away) return false; const deal = nd.type === 'node'; if (deal ? s.phase !== 'vote' || nd.step !== 1 : s.phase !== 'pick' || s.ready[p.id] !== undefined) return false;
  const two = !deal && nd.two[p.id], fxs = nd.fxs || (nd.fxs = {}), done = (x, f) => { if (x) nd.did[p.id] = x; if (f) fxs[p.id] = f; s.ready[p.id] = x ? 1 : 9; kick(s); maybeResolve(s, now); return true; };
  if (a.op === 'way') { if (!nd.way[p.id] || nd.more[p.id] || two) return false; nd.more[p.id] = 1; if (deal && k !== 'raksha') { const o = dealOptions(s); if (o.length === nd.o.length) nd.o = o; } return true; }
  if (deal) return false; if (a.op === 'leave') return !two && done(''); if (p.down) return false;
  if (ty === 'swap-gear' && a.op === 'put') { if (two || !Object.hasOwn(SLOTS, a.k) || !swappable(p, a.k)) return false; const old = p[a.k]; nd.two[p.id] = { k: a.k, old, o: shuffle(s, Object.keys(EQUIP).filter(id => EQUIP[id].k === a.k && !EQUIP[id].own && id !== old)).slice(0, 2 + (nd.more[p.id] ? NODES[k].way.more : 0)) }; return true; }
  if (ty === 'swap-gear' && a.op === 'take') {
    const id = two && two.o[a.i]; if (!id) return false; if (p[two.k] !== two.old) { delete nd.two[p.id]; return true; } // 等候期間那一格換了東西，便由頭再來
    wear(s, p, two.k, id); log(s, p.name, `「${EQUIP[two.old].n}」換成「${EQUIP[id].n}」`); if (NODES[k].extra === 'melt') LR.eye(s, p, -1); return done(nodeText(s, k, { 名字: p.name, 舊: EQUIP[two.old].n, 新: EQUIP[id].n }), `${p.name}的「${EQUIP[two.old].n}」換成「${EQUIP[id].n}」`);
  }
  if (ty === 'forge' && a.op === 'forge') {
    const c = forgeCost(s, p); if (!Object.hasOwn(SLOTS, a.k) || !forgeable(p, a.k) || inkOf(s, p) < c) return false; payInk(s, p, c); T_.spend(p, c); p.fg = [...(p.fg || []), p[a.k]]; const n = EQUIP[p[a.k]].n;
    if (k === 'rapunzel' && !s.rl.cut) { s.rl.cut = 1; s.rl.hair = Math.max(0, (s.rl.hair || 0) - 1); } log(s, p.name, `加工「${n}」，用去 ${c} 滴墨`); return done(nodeText(s, k, { 名字: p.name, 新: n }), `${p.name}的一件裝備加成提高了`);
  }
  if (k === 'perseus' && a.op === 'dip') { if (two || !canPay(s, p)) return false; const c = nodeCost(s, p); p.self -= c; nd.two[p.id] = { c, o: gearOffer(s, [], 0, [p]).slice(0, 2) }; return true; }
  if (k === 'perseus' && a.op === 'take') { const id = two && two.o[a.i]; if (!id) return false; newGear(s, p, id); log(s, p.name, `用 ${two.c} 點自我換來「${EQUIP[id].n}」`); return done(nodeText(s, k, { 名字: p.name, 新: EQUIP[id].n }), `${p.name} 自我 −${two.c}，得到「${EQUIP[id].n}」`); }
  if (k === 'seven' && a.op === 'bet') {
    if (!Number.isInteger(a.n) || a.n < 1 || a.n > BET_MAX || inkOf(s, p) < a.n) return false; const win = int(s, 100) < betOdds(s, p), tail = LR.count7(s); payInk(s, p, a.n); if (win) ownInk(s, p, a.n * 2); else T_.spend(p, a.n);
    log(s, p.name, `押了 ${a.n} 滴墨，${win ? '猜中了' : '猜錯了'}`); return done(nodeText(s, k, { 名字: p.name }, !win) + '\n\n' + tail, `${s.purse ? p.name + ' ' : ''}墨滴 ${win ? '+' : '−'}${a.n}`);
  }
  return false;
}
const nodeOut = s => [s.node.mid ? NODES[s.node.nk].pass : '', fresh(s, 'nodel-' + s.node.nk, NODES[s.node.nk].leave)].filter(Boolean).join('\n\n');
function endNode(s, now) {
  const nd = s.node; for (const p of s.players) { const t = nd.two[p.id]; if (nd.nk === 'perseus' && t && !nd.did[p.id] && !p.down) { newGear(s, p, t.o[0]); nd.did[p.id] = nodeText(s, nd.nk, { 名字: p.name, 新: EQUIP[t.o[0]].n }); nd.fxs[p.id] = `${p.name} 自我 −${t.c}，得到「${EQUIP[t.o[0]].n}」`; } } // 付了而沒有及時揀
  const x = s.players.map(p => nd.did[p.id]).filter(Boolean), fx = s.players.filter(p => nd.did[p.id]).map(p => (nd.fxs || {})[p.id]).filter(Boolean);
  s.next = { go: 'after' }; s.extra = 0; showResult(s, { type: 'result', n: nd.n, x: x.length ? x.join('\n\n') : nodeOut(s), fx, from: 'node' }, now);
}
// 全隊一起決定的節點。揀異物的分兩步：先決定付出甚麼，再揀走一件。上限只減不補，也不會令人倒下
function resolveDeal(s, i, how, now) {
  const nd = s.node, o = nd.o[i], k = nd.nk, N = NODES[k], end = (x, fx) => { log(s, nd.n, o.t, null, fx); s.next = { go: 'after' }; s.extra = 0; showResult(s, { type: 'result', n: nd.n, chose: o.t, how, x, fx, from: 'node' }, now); };
  const by = o.by && s.players.find(p => p.id === o.by), left = () => shuffle(s, Object.keys(RELICS).filter(id => !RELICS[id].own && !s.relics.includes(id)));
  if (nd.step === 1) {
    if (!i) return end(nodeOut(s), []); const more = Object.keys(nd.more).length ? N.way.more || 0 : 0;
    if (o.go) { const soft = Object.keys(nd.more).length || (N.soft0 && !s.rl.heard); log(s, nd.n, o.t); openCombat(s, STORIES[s.story].enemy, now, false, { nk: k, ...(soft ? { soft: 1 } : {}) }); return; }
    if (o.by) {
      if (!by || !canPay(s, by)) return end(nodeOut(s), []); const c = nodeCost(s, by), kd = NODE_PAY[k][0], fx = [`${by.name} ${PAYN[kd]} −${c}`]; by[kd] -= c;
      if (k === 'bird') { if (canShard(s)) gainShard(s, pick(s, TAGS.bird.filter(isMotif)), fx); else fx.push(inkNote(s, gainInk(s, 5))); return end(nodeText(s, k, { 名字: by.name }), fx); }
      if (k === 'skin' && int(s, 100) >= 50 + (nd.more[by.id] ? N.way.luck : 0)) return end(nodeText(s, k, { 名字: by.name }, true), fx);
      if (k === 'skin') { const n = s.relics.length; s.nr = (s.nr || 0) + 1; gainRelic(s, fx); const id = s.relics[n]; return end(nodeText(s, k, { 名字: by.name, 新: id ? RELICS[id].n : '一小瓶墨' }), fx); }
      const two = left().slice(0, 2); return openVote(s, { type: 'node', nk: k, step: 2, n: nd.n, x: `${by.name}喝了下去。架上${two.length > 1 ? '兩件東西' : '一件東西'}亮了起來，叫你們揀一件帶走。`, pre: '', by: by.id, way: {}, more: {}, fx, o: two.map(id => ({ t: `拿走「${RELICS[id].n}」`, d: RELICS[id].d, id })) }, now);
    }
    const st = (((actsOf(s) || {}).acts || [])[Math.max(0, s.act - 1)] || {}).st, can = left(), hit = can.find(id => RELICS[id].st && RELICS[id].st[st]), two = shuffle(s, [...(hit ? [hit] : []), ...can.filter(id => id !== hit)].slice(0, 2 + more));
    if (!two.length) return end(nodeOut(s), []); return openVote(s, { type: 'node', nk: nd.nk, step: 2, n: nd.n, x: `「${RELICS[o.id].n}」放在布上了。鮫人把燈移過來，照着另外${two.length > 2 ? '三' : two.length > 1 ? '兩' : '一'}件，叫你們揀一件帶走。`, old: o.id, way: {}, more: {}, o: two.map(id => ({ t: `拿走「${RELICS[id].n}」`, d: RELICS[id].d, id })) }, now);
  }
  if (!nd.old) { s.nr = (s.nr || 0) + 1; const r = RELICS[o.id]; s.relics.push(o.id); if (r.mhp) for (const p of standing(s)) { p.hp += r.mhp; p.self += r.mself; } return end(nodeText(s, k, { 名字: (s.players.find(p => p.id === nd.by) || s.players[0]).name, 新: r.n }), [`獲得異物「${r.n}」：${r.d}`]); }
  s.relics = [...s.relics.filter(id => id !== nd.old), o.id]; clampAll(s); const p = cast(s)[0] || s.players[0];
  end(nodeText(s, 'raksha', { 名字: p.name, 舊: RELICS[nd.old].n, 新: RELICS[o.id].n }), [`「${RELICS[nd.old].n}」換成「${RELICS[o.id].n}」：${RELICS[o.id].d}`]);
}
const GO_ON = { t: '不停留，繼續走', d: '', r: 'go' }, WORLD_P = 0.5;
const nameLine = (s, p) => fresh(s, 'hgname', HG_NAME).replaceAll('{名字}', () => p.name);
// 認錯人：歇腳的地方和攤檔的人都怕你們
const shy = s => (isNew(s) && WP.fooled(s) ? WN.rest : 0);
function restOptions(s) {
  const L = (local(s) || {}).REST, N = L ? L.o : { hp: '包紮傷口', self: '輪流說自己的事', ink: '翻找四周' }, o = [{ t: N.hp, d: `全隊生命 +${5 - shy(s)}`, r: 'hp' }, { t: N.self, d: `全隊自我 +${5 - shy(s)}`, r: 'self' }, { t: N.ink, d: `墨滴 +${storyInk(s, 6 - shy(s))}${evenly(s)}`, r: 'ink' }];
  if (s.players.some(p => p.down)) o.unshift({ t: '修補殘頁', d: '一位倒下的隊友歸隊，恢復一半生命與自我', r: 'mend' }); return o;
}
function openRest(s, now) {
  s.fireN = 1; led(s, 'rest');
  const hg = s.players.find(p => p.id === HG.id && !p.down);
  const L = (local(s) || {}).REST; let x = L ? fresh(s, 'rest-' + s.story, L.x) : fresh(s, 'rest', NARR.rest);
  // 三次之中約有一次改為點評名字，全隊輪流；迴觀離隊期間另有一組句子
  const hs = humans(s); if (s.gone) x += '\n\n' + fresh(s, 'hggone', HG_GONE);
  else if (hg && !(s.plot && s.plot.d) && !s.hgRead && hs.some(p => p.bk) && rnd(s) < 0.4) { // 她想看你的行記：每局最多一次
    const p = pick(s, hs.filter(p => p.bk)), L = HG_READ.filter(l => (!l.t || p.bk.ti) && p.bk.n >= (l.n || 1)); s.hgRead = 1; x += '\n\n' + fresh(s, 'hgread' + (p.bk.ti ? 1 : 0) + (p.bk.n > 1 ? 1 : 0), L.map(l => l.x)).replace(/\{(名字|題名)\}/g, (_, k) => (k === '名字' ? p.name : p.bk.ti));
  }
  else if (hg && hs.length && rnd(s) < 0.35) { s.nmN = (s.nmN || 0) + 1; x += '\n\n' + nameLine(s, hs[s.nmN % hs.length]); }
  else if (hg && s.plot && s.plot.d) { const duo = mate(s) && rnd(s) < 0.6; x += '\n\n' + tell(s, fresh(s, duo ? 'duo' : 'hgrest2', duo ? P.DUO : P.REST)); }
  else if (alone(s)) { const zt = comp(s) === 'zt'; if (!zt || mate(s)) x += '\n\n' + tell(s, fresh(s, zt ? 'restzt' : 'restal', zt ? P.REST_ZT : ALONE_REST)); }
  else if (hg) { x += '\n\n' + fresh(s, 'hgrest', isSolo(s) && knows(s, NOTE_KEY) ? [...HG_REST, ...HG_REST_SOLO, ...P.REST_SOLO] : HG_REST); }
  const o = restOptions(s); if ((s.rl || {}).mi) o.push(GO_ON);
  const node = { type: 'rest', n: '空行', x, o }; if (s.layer >= 2 && !s.spR) { s.spR = 1; Object.assign(node, seep(s, true)); } else if (local(s) && !s.rl.wd && rnd(s) < WORLD_P) Object.assign(node, worldLine(s));
  pause(s, node); openVote(s, node.seep ? node : seen(s, node, 'any'), now);
}
// fair：市集送行，貨架全部換成裝備，每件便宜一滴墨。有異物的話，走到尾會比跨頁好得多（模擬調校）
export const SHOP_OURS = '各人用自己的墨；全隊用得着的，可以一起湊。';
// 每過一稿，貨物便貴一點。第一稿照原價，第九稿起不再加
export const DEAR = 0.15;
const dearer = (s, c) => Math.round(c * DEAR * Math.max(0, Math.min(9, s.layer) - 1));
function openShop(s, now, fair) {
  const who = humans(s).length < 2 ? humans(s) : [], first = gearOffer(s, [], 0, who), e = [...first, ...(fair ? gearOffer(s, first, 0, who) : [])].map(id => ({ k: 'equip', id, cost: 7 }));
  const r = shuffle(s, Object.keys(RELICS).filter(id => !s.relics.includes(id) && !RELICS[id].own)).slice(0, fair ? 0 : 2).map(id => ({ k: 'relic', id, cost: 11 }));
  s.node = { type: 'shop', n: '頁邊的攤檔', x: (fair ? fresh(s, 'fair', RULE.raksha.fair) : local(s) ? fresh(s, 'shop-' + s.story, LOCAL[s.story].SHOP) : fresh(s, 'shop', NARR.shop)) + (s.purse ? '\n\n' + SHOP_OURS : ''), goods: [...e, ...r, { k: 'heal', cost: 4 }] };
  const w = shuffle(s, wordsOf(s).filter(x => !(s.words || []).includes(x)))[0]; if (w) s.node.goods.push({ k: 'word', id: w, cost: WORD_COST });
  if (canShard(s)) s.node.goods.push({ k: 'shard', id: motifFor(s), cost: SHARD_COST });
  for (const g of s.node.goods) g.cost += dearer(s, g.cost);
  if (cast(s).some(p => p.trait === 'noble')) for (const g of s.node.goods) g.cost = Math.max(1, g.cost - 2);
  if (fair) for (const g of s.node.goods) g.cost = Math.max(1, g.cost - 1);
  if (shy(s) && !fair) for (const g of s.node.goods) g.cost += WN.price;
  seen(s, s.node, 'shop'); pause(s, s.node);
  s.next = { go: fair ? 'growth' : 'after' }; setPhase(s, 'shop', now); log(s, '頁邊的攤檔');
}
// 隊伍人數（連同行者）對敵人的影響：[難度一, 二, 三]。hp 是生命倍數，d 是每次攻擊加多少。數字由模擬調校
const CROWD = { 1: { hp: [1, 1, 1], d: [0, 0, 0] }, 2: { hp: [1, 1.15, 1.08], d: [0, 0, 0] }, 3: { hp: [1.35, 1.25, 1.2], d: [0, 1, 1] }, 4: { hp: [1.35, 1.2, 1.07], d: [0, 1, 1] } };
// 第二位同行者只保護人，幾乎不造成傷害，所以敵人不會因為他而加到三人份（模擬調校）
const MATE_HP = 0.8, foeSize = s => teamSize(s) - (mate(s) ? 1 : 0);
const crowd = (s, k) => CROWD[Math.min(4, foeSize(s))][k][s.settings.diff - 1];
const SB_CREW = 0.6; // 多人時故事首領的生命倍數。每次必打，人多時照原本的倍數會拖得太久（模擬調校）
const FOE_FAST = 6; // 敵人每一稿快多少。角色會靠裝備和成長愈來愈快，敵人不跟着快的話，第三稿起人人都比它先出手
// more：nk 特色節點的險鬥、soft 敵人開場少兩成生命
// 走錯進來的敵人：第二稿起，普通的一場偶爾換成別的故事的
const HOME_OF = Object.fromEntries(Object.keys(STORIES).map(k => [STORIES[k].enemy, k]));
function strayOf(s, id, boss, more) { return boss || id === 'typo' || more.nk || ENEMIES[id].s || s.layer < 2 || rnd(s) >= STRAY_P ? '' : pick(s, Object.keys(HOME_OF).filter(k => k !== id && k !== STORIES[s.story]?.enemy)); }
function openCombat(s, id, now, boss, more = {}) {
  const other = strayOf(s, id, boss, more); if (other) { id = other; more = { ...more, stray: HOME_OF[other] }; }
  const e = boss ? BOSSES[id] : ENEMIES[id], n = foeSize(s) + (mate(s) ? MATE_HP : 0), d = s.oldE === 1 ? OLD_E[s.settings.diff] : (s.oldE ? FOES.v50[s.settings.diff] : DIFFS[s.settings.diff].e * (boss ? FOES.boss[s.settings.diff] : 1)) * FOES.crew[Math.min(4, s.players.filter(p => !p.ai).length) - 1], deep = Math.max(0, s.layer - LAYERS);
  const hp = id === 'typo' ? 3 + 3 * n : Math.round((boss ? 1 : LR.foe(s, id)) * (more.soft ? 0.8 : 1) * (e.s && humans(s).length > 1 ? SB_CREW : 1) * e.hp * n * (n === 1 ? 0.72 : 0.85 + 0.075 * n) * (boss ? 1.45 : 0.8 + 0.1 * Math.min(s.layer, LAYERS)) * d * (1 + deep * 0.13) * crowd(s, 'hp') * (id === 'typo' ? 1 : 1 + MULTI.foe * Math.max(0, s.players.filter(p => !p.ai && gwOf(p, 'n') >= MULTI.grownAt).length - 1)));
  const tough = id === 'typo' ? 0 : s.upN || 0; if (tough) s.upN = 0;
  s.stats.fights++;
  for (const p of s.players) p.cd = {};
  const word = id !== 'typo' && guide(s) && rnd(s) < 0.35 ? '\n\n迴觀打量着它。' + fresh(s, 'hgfoe', HG_FOE).replaceAll('{敵名}', e.n) : '';
  const HP = Math.round(hp * (1 + HX.upside * Math.min(HX.upMax, tough))), lead = other ? fresh(s, 'stray', FT.STRAY).replaceAll('{敵名}', e.n).replaceAll('{本來}', STORIES[HOME_OF[id]].n) + '\n\n' : '';
  s.node = { type: 'combat', ...more, id, boss: !!boss, n: e.n, x: lead + e.x + word, hp: HP, mhp: HP, tr: boss ? 'boss' : HABITS[id] ? id : '', st0: 0, ...(tough ? { up: tough } : {}), spd: e.spd + (id === 'typo' ? 0 : FOE_FAST * Math.min(s.layer, LAYERS) + deep * 2), round: 1, expose: 0, known: hasRelic(s, 'lens') || standing(s).some(p => p.trait === 'seer'), half: false, tip: id === 'typo' ? (tut(s) ? TIP_FIGHT.replace(/^「[^」]*」/, () => tut(s).fight) : TIP_FIGHT) : null, atk: null, feed: [], seq: 0, exits: 0, guard: standing(s).some(p => p.trait === 'bard') ? 2 : 0, soften: 0, dodge: [], turn: 'fast' };
  if (id !== 'typo') { seen(s, s.node, 'fight'); if (s.gwB !== s.layer) { s.gwB = s.layer; s.node.br = 1; } }
  s.node.se = 1; if (!boss && ENEMIES[id].s) s.node.sb = 1; if (standing(s).some(p => setOn(p, 'skin', 2))) s.node.known = true; if (standing(s).some(p => setOn(p, 'rapunzel', 3))) s.node.guard += SX.wall;
  if (HABITS[s.node.tr] && calmed1(s)) fire(s, 'clothes2', standing(s).find(p => setOn(p, 'clothes', 2)));
  planAttack(s, e); habitTurn(s); TR.open(s); if (s.node.hp <= 0) { setPhase(s, 'combat', now); return winCombat(s, now); } startGroup(s, 'fast', now);
}
// 敵人這一輪做甚麼：wind 蓄力（不攻擊）、big 蓄力之後的大招、none 甚麼也做不到。沒有 tr 的是更新前已經開打的一場，照舊
export const isIdle = a => !!(a && (a.wind || a.none));
const idle = (n, x) => ({ n, kind: 'hp', d: 0, t: [], all: false, ...x });
function planAttack(s, e) {
  const nd = s.node, tr = nd.tr, ch = CHARGERS[tr], was = nd.atk;
  if (nd.stun) { delete nd.stun; nd.atk = idle('站不穩', { none: 1 }); return; }
  const off = calmed1(s); const mild = !!(was && was.mild); let big = !!(was && was.wind) && !mild; if (!big && !mild && ((ch && ch[nd.st0 % ch.length]) || (tr === 'boss' && nd.half && !nd.bc))) { if (tr === 'boss') nd.bc = 1; const n = FT.BIG[ch ? tr : 'boss']; nd.atk = idle('蓄力', { wind: 1, next: n, ...(off && tr !== 'boss' ? { mild: 1 } : {}) }); return; } // 皇家認證：照樣蓄力，但下一擊只當普通攻擊
  const cp = tr === 'nodder' && nd.cp, one = cp && e.at.filter(x => x.to === 'one'), a = TR.plan(s, e) || (cp ? { ...one[nd.round % one.length], n: cp.n } : big ? e.at.reduce((x, y) => (y.d > x.d ? y : x)) : e.at[(ch ? nd.st0 || 0 : nd.round - 1) % e.at.length]), alive = standing(s), deep = Math.max(0, s.layer - LAYERS); nd.st0 = (nd.st0 || 0) + 1;
  let d = a.d; if (nd.id !== 'typo') d += crowd(s, 'd') + (s.layer >= 4 && a.to === 'one' ? 1 : 0) + (nd.round > 6 ? Math.floor((nd.round - 5) / 2) : 0) + (s.settings.diff === 3 && a.to === 'one' ? 1 : 0) + (nd.boss && nd.half && a.to === 'one' ? 1 : 0) + Math.floor(deep / 3) - (teamSize(s) === 1 && a.d > 1 ? 1 : 0);
  if (big) d = Math.round(d * BIG[s.settings.diff]); if (cp) { nd.atk = { n: a.n, kind: a.kind, d, t: [cp.id], all: false, cp: 1 }; return; } if (tr === 'bones' && !off) d += a.to === 'all' ? 1 : ODD_UP;
  let t = a.to === 'all' ? alive.map(p => p.id) : shuffle(s, alive).slice(0, alive.length >= 5 ? 3 : alive.length >= 4 ? 2 : 1).map(p => p.id);
  const eye = tr === 'shard' && a.to !== 'all' && alive.filter(p => (nd.dm || {})[p.id]).sort((x, y) => nd.dm[y.id] - nd.dm[x.id])[0]; if (eye && !t.includes(eye.id)) t[0] = eye.id; if (eye) nd.eyed = eye.id;
  nd.atk = { n: big ? FT.BIG[ch ? tr : 'boss'] : a.n, kind: a.kind, d, t, all: a.to === 'all', ...(big ? { big: 1 } : {}), ...(tr === 'bones' && !off ? { odds: ODD_HIT } : {}) }; TR.planned(s, a);
}
// 敵人這一招有多少機會打中。平常必定打中
export const foeOdds = s => { const nd = s.node, base = nd.atk.odds || 100; return nd.blind ? Math.max(ODD_MIN, base - nd.blind) : base; };
// 每個回合開始時的變化：換臉、眨眼、量度標準、愈跳愈快
const habitLine = (s, k, m = {}) => fresh(s, 'hb-' + k, FT.HABIT[k]).replace(/\{(名字|敵名|招|能力)\}/g, (_, x) => ({ 敵名: s.node.n, ...m })[x] ?? '');
// 套裝：第一回合，敵人的習慣不起作用
const calmed1 = s => !!s.node.se && s.node.round === 1 && s.node.id !== 'typo' && standing(s).some(p => setOn(p, 'clothes', 2));
const moveName = (p, id) => (id === 'flee' ? '尋找退路' : SKILLS[id].n);
function habitTurn(s) {
  const nd = s.node, tr = nd.tr, e = nd.boss ? BOSSES[nd.id] : ENEMIES[nd.id]; if (!tr || calmed1(s)) { if (tr === 'nodder') nd.off = 1; return; }
  // 記下上一回合最重的一招，這一回合照樣還給那個人；沒有人傷到它便不出手。已經給人改掉的一招照舊作廢
  if (tr === 'nodder' && nd.round > 1) { const off = nd.off; delete nd.off; if (!off && !nd.atk.none) { if (nd.cp) { const q = s.players.find(p => p.id === nd.cp.id), sd = nd.atk.sd; planAttack(s, e); if (sd) { nd.tu = sd; TR.steer(s); } feed(s, { turn: habitLine(s, 'nodder', { 名字: q.name, 招: nd.cp.n }) }); } else nd.atk = idle('點頭', { none: 1, nod: 1 }); } delete nd.cp; }
  if (tr === 'painted' && nd.round % 2 === 1) { const was = nd.wk || e.weak; if (nd.round > 1) { nd.wk = pick(s, KEYS.filter(k => k !== was)); feed(s, { turn: habitLine(s, 'painted') }); if (nd.known) feed(s, { note: `弱點變成了${STATS[nd.wk]}` }); } }
  if (tr === 'dragon') { nd.eye = nd.round % 2; if (nd.round > 1) feed(s, { turn: habitLine(s, nd.eye ? 'dragon' : 'dragon2') }); }
  if (tr === 'ruler') { nd.ban = pick(s, KEYS.filter(k => k !== nd.ban)); feed(s, { turn: habitLine(s, 'ruler', { 能力: STATS[nd.ban] }) }); }
  if (tr === 'slipper' && nd.round > 1) { nd.sp0 = nd.sp0 ?? nd.spd; if (nd.calmed) { if (nd.spd !== nd.sp0) feed(s, { note: '它的速度回到原來的樣子' }); nd.spd = nd.sp0; } else if (nd.spd < nd.sp0 + HASTE_MAX) { nd.spd += HASTE; feed(s, { turn: habitLine(s, 'slipper') }); } delete nd.calmed; }
}
export const weakOf = s => s.node.wk || (s.node.boss ? BOSSES : ENEMIES)[s.node.id].weak;
/* 套裝。nd.se 是這一場計不計套裝（更新前已經開打的一場不計）；nd.st 按人記下次數。文字在 set-text.js 的 FIRE */
const by = (k) => `（${setName(k)}）`, geared = (s, p, k, n) => !!s.node.se && !p.down && setOn(p, k, n);
const mem = (s, p, k) => ((s.node.sm || {})[p.id] || {})[k] || 0, note = (s, p, k, v) => { const m = s.node.sm = { ...s.node.sm }; m[p.id] = { ...m[p.id], [k]: v }; };
// 有些句子提到某一件裝備；湊兩件的人可能沒有那一件，便抽另一句
const NAMED = { 斗篷: 'cloak', 頭紗: 'veil', 零號: 'ticket', 蠟滴: 'wings', 軟鞋: 'softshoes', 羽毛: 'feather', 蠟燭: 'candle' };
const wornOk = (p, x) => Object.keys(NAMED).every(w => !x.includes(w) || p[EQUIP[NAMED[w]].k] === NAMED[w]);
const fireX = (s, k, p, m = {}) => { let x = fresh(s, 'set-' + k, FIRE[k]); for (let i = 0; i < 5 && !wornOk(p, x); i++) x = fresh(s, 'set-' + k, FIRE[k]); if (!wornOk(p, x)) x = FIRE[k].find(y => wornOk(p, y)); return x.replace(/\{(名字|敵名|招)\}/g, (_, y) => ({ 名字: p.name, 敵名: s.node.n, ...m })[y] ?? ''); };
const fire = (s, k, p, m) => feed(s, { turn: fireX(s, k, p, m) });
// 連續失手幾次（銜石的一套）；上一位出手成功的人有沒有替他開路（歌聲的一套）
const missOf = (s, p) => (geared(s, p, 'bird', 2) ? mem(s, p, 'miss') : 0);
const humOf = (s, p) => !!s.node.hum && (s.node.hum !== p.id || standing(s).length < 2);
const thinOf = (s, p) => (geared(s, p, 'mermaid', 3) ? Math.min(SX.thinMax, Math.floor((maxSelf(s, p) - p.self) / SX.thinEach)) : 0);
// 打中之前的加成。回傳加多少，並逐項寫在 out
function setHit(s, p, id, out) {
  let n = 0; const add = (v, k) => { if (v) { n += v; out.push(`傷害 +${v}${by(k)}`); } };
  if (geared(s, p, 'hood', 3)) add(id === mem(s, p, 'last') ? 0 : mem(s, p, 'mix'), 'hood');
  add(thinOf(s, p), 'mermaid'); if (TR.owing(s, p)) { add(TN.owedDmg, 'piper'); if (!mem(s, p, 'owed')) { note(s, p, 'owed', 1); fire(s, 'piper3', p); } } if (geared(s, p, 'bird', 3)) add(mem(s, p, 'miss') * SX.missDmg, 'bird'); if (geared(s, p, 'perseus', 2) && mem(s, p, 'ready')) add(SX.ready, 'perseus');
  return n;
}
// 出手之後。hit 是有沒有造成傷害，guard 是這一招有沒有加上防護
function setAfter(s, p, id, good, hit, guard, out) {
  const nd = s.node; if (!nd.se) return;
  if (geared(s, p, 'hood', 3) && id !== 'flee') { note(s, p, 'mix', id === mem(s, p, 'last') ? 0 : Math.min(SX.mixMax, mem(s, p, 'mix') + 1)); note(s, p, 'last', id); }
  if (hit && mem(s, p, 'ready')) note(s, p, 'ready', 0); if (good && guard) { if (geared(s, p, 'perseus', 2)) note(s, p, 'ready', 1); if (geared(s, p, 'perseus', 3)) note(s, p, 'shield', 1); }
  if (good) { if (mem(s, p, 'miss')) { if (mem(s, p, 'miss') >= 2 && geared(s, p, 'bird', 2)) fire(s, 'bird', p); note(s, p, 'miss', 0); } } else { if (geared(s, p, 'bird', 2)) note(s, p, 'miss', Math.min(SX.missMax, mem(s, p, 'miss') + 1)); if (geared(s, p, 'candy', 3)) { const d = heal(s, p, 'hp', SX.mealMiss); if (d) out.push(`${p.name} 生命 +${d}${by('candy')}`); } }
  if (hit && geared(s, p, 'snow', 2) && (nd.chill || 0) < SX.chillMax) { nd.chill = (nd.chill || 0) + SX.chill; nd.slow = (nd.slow || 0) + SX.chill; nd.slowed = (nd.slowed || 0) + SX.chill; out.push(`敵人速度 −${SX.chill}，下一回合起生效${by('snow')}`); }
  if (hit && geared(s, p, 'snow', 3) && !nd.cold && nd.id !== 'typo') { nd.cold = 1; nd.blind = (nd.blind || 0) + SX.cold; out.push(`敵人下一招打中的機會 −${SX.cold}%${by('snow')}`); }
  if (nd.hum && humOf(s, p)) delete nd.hum; if (good && geared(s, p, 'sirens', 2)) nd.hum = p.id;
}
// 三、六、九……回合開始時，敵人聽得入神
function setTurn(s) { const nd = s.node, p = nd.se && nd.id !== 'typo' && nd.round % SX.lullAt === 0 && standing(s).find(p => setOn(p, 'sirens', 3)); if (p) { nd.blind = (nd.blind || 0) + SX.lull; fire(s, 'sirens3', p); feed(s, { note: `敵人下一招打中的機會 −${SX.lull}%${by('sirens')}` }); } }
export const breaks = (s, p, k) => !!k.break || geared(s, p, 'maze', 3);
export const aims = (s, p, st) => geared(s, p, 'skin', 3) || st === weakOf(s);
// 大招被打斷。牛首人還會停一個回合
function breakIt(s, p, out, why = '') {
  const nd = s.node; if (!nd.atk.big) return; feed(s, { turn: fresh(s, 'break', FT.BREAK).replace(/\{(名字|敵名|招)\}/g, (_, x) => ({ 名字: p.name, 敵名: nd.n, 招: nd.atk.n })[x]) }); out.push(`打斷了「${nd.atk.n}」${why}`); nd.atk = idle('站不穩', { none: 1 }); if (nd.tr === 'bull') nd.stun = 1; nd.broke = 1;
}
const ready4 = (s, p) => s.node.type === 'combat' && !!(s.node.gr || {})[p.id];
export const isFast = (s, p) => speedOf(s, p) >= s.node.spd;
export const group = s => standing(s).filter(p => isFast(s, p) === (s.node.turn === 'fast'));
// 速度由高至低；同速時先進房的先出手
export const bySpeed = (s, a) => a.map((p, i) => [p, speedOf(s, p), i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map(x => x[0]);
// 這一刻要等誰行動。全部真人都倒下時，改為等他們低語
export function awaited(s) {
  if (s.phase !== 'combat') return [];
  const up = humans(s).filter(p => !p.down);
  return up.length ? group(s).filter(p => !p.ai && !p.away) : s.node.turn === 'fast' ? humans(s) : [];
}
function feed(s, e) { const nd = s.node; nd.feed.push({ q: ++nd.seq, rd: nd.round, ...e }); if (nd.feed.length > 24) nd.feed.shift(); }
function startGroup(s, turn, now) { s.node.turn = turn; s.acts = {}; setPhase(s, 'combat', now); armTimer(s); stepCombat(s, now); }
function stepCombat(s, now, force) {
  if (s.phase !== 'combat') return;
  if (!force && !awaited(s).every(p => s.acts[p.id])) return;
  const nd = s.node;
  // 沒有能行動的真人時，同調即時解除，否則她不倒、敵人也不倒，戰鬥不會完
  if (nd.ph && !humans(s).some(p => !p.down)) { nd.ph = 0; feed(s, { note: '沒有人看着她了。迴觀的輪廓重新變得清楚（同調解除）' }); }
  // 同一組選齊之後，由速度最高的開始逐一出手。中途打倒了敵人、找到退路或者自己倒下，後面的便不用出手
  for (const p of bySpeed(s, group(s))) { if (nd.hp <= 0 || nd.drip || (nd.exits >= exitsNeeded(s))) break; if (p.down) continue; const a = s.acts[p.id] || (p.ai ? aiAct(s, p) : TR.forced(s, p) || 'ward'); useSkill(s, p, a); if (a !== 'still' && TR.twice(s, p) && nd.hp > 0 && !nd.drip && !p.down) { useSkill(s, p, ['flee', 'call'].includes(a) || !SKILLS[a] || (p.cd[a] || 0) > nd.round ? 'hit' : a); s.acts[p.id] = a; } }
  if (nd.drip) return dripAway(s, now);
  if (nd.hp <= 0) return winCombat(s, now);
  if (!standing(s).length) return loseCombat(s, now);
  if (nd.exits >= exitsNeeded(s)) return escape(s, now);
  if (nd.turn === 'fast') { foeAct(s); if (nd.drip) return dripAway(s, now); if (nd.hp <= 0) return winCombat(s, now); if (!standing(s).length) return loseCombat(s, now); return startGroup(s, 'slow', now); }
  nd.round++; if (nd.slowed) { nd.spd -= nd.slowed; nd.slowed = 0; } // 速度到新回合才改變，否則有人會在回合中途換組
  nd.rl = 0; habitTurn(s); setTurn(s); TR.turn(s); if (nd.hp <= 0) return winCombat(s, now); startGroup(s, 'fast', now);
}
export const exitsNeeded = s => Math.max(1, Math.ceil(humans(s).filter(p => !p.down).length / 2));
export const fleeOpt = (s, p) => ({ st: 'dex', mod: Math.max(-15, Math.min(20, Math.round((speedOf(s, p) - s.node.spd) / 2) + 16)) });
function aiAct(s, p) {
  const nd = s.node, can = skillsOf(p).filter(k => (p.cd[k] || 0) <= nd.round && !SKILLS[k].sure), pc = k => chance(s, p, SKILLS[k], 0) / 100;
  const danger = standing(s).some(q => nd.atk.t.includes(q.id) && q[nd.atk.kind] <= nd.atk.d + 1);
  // 迴觀：這一擊打得到她，她自己快撐不住，而沒有其他人有危險時，才用同調。用得太早會令全隊變弱（模擬調校）
  if (p.id === HG.id && nd.ph === undefined && nd.id !== 'typo' && nd.atk.t.includes(p.id) && p[nd.atk.kind] <= nd.atk.d + 2 && !standing(s).some(q => q !== p && nd.atk.t.includes(q.id) && q[nd.atk.kind] <= nd.atk.d + 1)) return 'phase';
  if (canCall(s) && !humans(s).some(q => !q.down)) return 'call'; // 平常由玩家決定說不說破
  if (p.id === MATE.id) return mateAct(s, p, can, danger);
  if (danger && can.includes('lead')) return 'lead';
  if (danger && pc('ward') >= 0.4) return 'ward';
  const val = k => { const x = SKILLS[k]; return pc(k) * ((x.dmg || 0) * (nd.ban && nd.ban === (x.st === 'best' ? bestStat(s, p) : x.st) ? 0.5 : 1) + (x.expose && nd.expose < 3 ? 1.6 : 0) + (x.guard || 0) * 0.5 + (x.soften || 0) * 0.5 + (x.slow && (nd.slow || 0) < 20 && s.players.some(q => !q.ai && !q.down && !isFast(s, q)) ? 1.5 : 0)) + (1 - pc(k)) * (x.miss || 0); };
  return can.reduce((b, k) => (val(k) > val(b) ? k : b), 'hit');
}
// 他只管保住別人：先印刻，其次削弱重擊，有閒才出手。敵人瞄準迴觀時，偶爾有一段不佔行動的對話
function mateAct(s, p, can, danger) {
  const nd = s.node, q = markOf(s, p), aimed = q && nd.atk.t.includes(q.id);
  if (can.includes(MATE.skill) && nd.atk.t.includes(HG.id) && hgHere(s) && !nd.asked && q && rnd(s) < 0.3) { nd.asked = 1; feed(s, { turn: fresh(s, 'mark-hg', P.ZT.skill.hg).replaceAll('{名字}', () => q.name) }); }
  if (can.includes(MATE.skill) && q && (aimed || q.self < maxSelf(s, q) - 2)) return MATE.skill;
  if (can.includes(MATE_MOVE) && !nd.soften && (danger || nd.atk.d >= 3)) return MATE_MOVE;
  return danger ? 'ward' : 'hit';
}
function phase(s, p) {
  const nd = s.node, n = p.ph = (p.ph || 0) + 1; nd.ph = n; s.acts[p.id] = 'phase';
  feed(s, { turn: HG_PHASE[n > 5 ? 2 : n > 2 ? 1 : 0] }); feed(s, { note: `迴觀使出「同調」：這一場，她受到和造成的傷害都 −${n}` });
}
function useSkill(s, p, id) {
  if (id === 'call') { if (canCall(s)) return callOut(s, p); id = 'hit'; } // 另一個人先說了，這一次便改為普通出手
  if (id === 'still') return TR.canRest(s, p) ? TR.rest(s, p) : useSkill(s, p, 'hit'); if (TR.special(id)) return TR.use(s, p, id, (s.node.tt || {})[p.id]); // 不用擲骰的兩招
  if (SKILLS[id]?.sure) return phase(s, p);
  const nd = s.node, e = nd.boss ? BOSSES[nd.id] : ENEMIES[nd.id], k = SKILLS[id], out = []; let suit = 0; s.fell = [];
  const st = id === 'flee' ? 'dex' : k.st === 'best' ? bestStat(s, p) : k.st, sure4 = ready4(s, p), pc4 = chance(s, p, id === 'flee' ? fleeOpt(s, p) : { st }, nd.whisper || 0); let r = rollFor(s, p, pc4, st), flip = '';
  if (sure4) { delete nd.gr[p.id]; nd.grU = { ...nd.grU, [p.id]: 1 }; }
  if (r.k === 'fumble' && fxOf(s, 'upside')) { r = { ...r, k: 'crit', good: true }; s.upN = (s.upN || 0) + fxOf(s, 'upside'); out.push(`大失敗倒轉成大成功，下一場的敵人會強壯一點（${RELICS.upside.n}）`); flip = fresh(s, 'upside', FT.UPSIDE).replaceAll('{名字}', () => p.name); }
  if (!r.good && geared(s, p, 'clothes', 3) && !mem(s, p, 'suit')) { note(s, p, 'suit', 1); r = { ...r, k: 'ok', good: true }; suit = 1; out.push(`這一場第一次失手，當作成功${by('clothes')}`); }
  let dmg = 0, tale = '', twice = 0; const act = Object.hasOwn(MOVES, id) ? fresh(s, 'mv-' + id, MOVES[id]).replaceAll('{敵名}', nd.n) : '';
  if (id === 'flee') { if (r.good) { const n = r.k === 'crit' && exitsNeeded(s) > 1 ? 2 : 1; nd.exits += n; out.push(n > 1 ? '大成功：找到了退路，算作兩次' : '找到了退路'); } }
  else {
    if (!k.base) p.cd[id] = r.k === 'crit' ? nd.round : nd.round + Math.max(1, (k.cool || 2) - (geared(s, p, 'seven', 2) ? 1 : 0)) + (r.k === 'fumble' ? 1 : 0);
    dmg = r.good ? k.dmg || 0 : k.miss || 0;
    if (dmg && r.good) { dmg += nd.expose + gearSum(p, 'dmg') + relicSum(s, 'dmg') + (nd.boss ? relicSum(s, 'boss') : 0); if (nd.round === 1) dmg += relicSum(s, 'first'); if (aims(s, p, st)) dmg += SX.weak; if (st !== weakOf(s) && geared(s, p, 'skin', 3)) out.push(`當作擊中弱點，傷害 +${SX.weak}${by('skin')}`); dmg += setHit(s, p, id, out); if (!p.ai && fxOf(s, 'belly')) dmg += inkUp(s, inkOf(s, p)) * fxOf(s, 'belly'); if (!isFast(s, p)) dmg += HX.lateDmg * fxOf(s, 'late'); if (fxOf(s, 'relay')) { dmg += Math.min(HX.relay, nd.rl || 0) * fxOf(s, 'relay'); } for (let i = fxOf(s, 'glass'); i > 0; i--) dmg = Math.ceil(dmg * HX.glass); if (r.k === 'crit') { const b = dmg; dmg = Math.round(dmg * CRIT.dmg); out.push(`大成功：傷害由 ${b} 增至 ${dmg}`); } }
    if (r.k === 'crit' && !k.base) out.push('大成功：下一回合可以再用這一招');
    if (p.id === HG.id) dmg = Math.max(0, dmg - (nd.ph || 0));
    if (dmg && r.good && geared(s, p, 'seven', 3)) { const n = mem(s, p, 'beat') + 1; note(s, p, 'beat', n % SX.third); if (n >= SX.third) { out.push(`第 ${SX.third} 次打中，傷害計兩次：由 ${dmg} 增至 ${dmg * 2}${by('seven')}`); dmg *= 2; twice = 1; } }
    dmg = habitHit(s, p, id, st, dmg, r, out); if (dmg && r.good) nd.rl = (nd.rl || 0) + 1;
    if (r.good) {
      if (k.expose) { if (nd.expose < 3) { nd.expose++; out.push('敵人露出破綻，全隊傷害 +1'); } }
      if (k.know && !nd.known) { nd.known = true; out.push(`弱點是${STATS[e.weak]}`); }
      if (k.drain) { const d = heal(s, p, 'hp', k.drain); if (d) out.push(`${p.name} 生命 +${d}`); }
      if (k.guard) { nd.guard += k.guard; out.push(`全隊下一次受到的傷害 −${k.guard}`); }
      if (k.blind) { nd.blind = (nd.blind || 0) + k.blind; if (k.calmMiss) nd.bCalm = k.calmMiss; if (k.exposeMiss) nd.bExp = 1; if (!isIdle(nd.atk)) out.push(`敵人下一招要擲骰，${foeOdds(s)} 或以下才打中`); else out.push('敵人下一招要擲骰才打得中'); }
      if (k.soften || k.slow || k.break) nd.calmed = 1;
      if (breaks(s, p, k)) breakIt(s, p, out, k.break ? '' : by('maze'));
      if (k.soften) { nd.soften += k.soften; out.push(`敵人下一次攻擊 −${k.soften}`); }
      if (k.slow && (nd.slow || 0) < 20) { nd.slow = (nd.slow || 0) + k.slow; nd.slowed = (nd.slowed || 0) + k.slow; out.push(`敵人速度 −${k.slow}，下一回合起生效`); }
      if (k.mark) { const q = markOf(s, p); if (q) { (nd.seal = nd.seal || []).push(q.id); const d = heal(s, q, 'self', k.mark); out.push(`${q.name}受到的下一次攻擊無效${d ? `，自我 +${d}` : ''}`); tale = fresh(s, 'mark', P.ZT.skill.ok).replaceAll('{名字}', () => q.name); } }
      if (id === MATE_MOVE && !nd.moved) { nd.moved = 1; tale = fresh(s, 'move', P.ZT.weapon.move.ok); }
      if (k.dodge) { nd.dodge.push(p.id); out.push('會躲開下一次攻擊'); }
      if (k.ink) out.push(`${s.purse && !p.ai ? p.name + ' ' : ''}墨滴 +${p.ai ? gainInk(s, k.ink) : gainOwn(s, p, k.ink)}`);
      if (k.heal) { const q = standing(s).reduce((b, x) => (x.hp / maxHp(s, x) < b.hp / maxHp(s, b) ? x : b)); out.push(`${q.name} 生命 +${heal(s, q, 'hp', k.heal)}`); }
      if (k.calm) { for (const q of standing(s)) heal(s, q, 'self', k.calm); out.push(`全隊 自我 +${k.calm}`); }
    } else if (k.cost) { const d = hurt(s, p, 'hp', k.cost, out); if (d) out.push(`${p.name} 生命 −${d}`); }
  }
  if (r.k === 'crit') breakIt(s, p, out);
  if (r.k === 'fumble') { const d = hurt(s, p, 'self', FUM.fight, out), w = id !== 'flee' && !k.base; if (d || w) out.push(`大失敗：${[d ? `${p.name} 自我 −${d}` : '', w ? '這一招要多等一個回合' : ''].filter(Boolean).join('，')}`); }
  if (!r.good && hasCor(s, 'bleed')) { const d = hurt(s, p, 'self', 1, out); if (d) out.push(`墨蝕：${p.name} 自我 −${d}`); }
  const b = id !== 'flee' && k.dmg ? fightLine(s, r.good && dmg ? 'hit' : !dmg ? 'miss' : '', p) : '';
  setAfter(s, p, id, r.good, r.good && dmg > 0, !!(k && k.guard), out);
  if (nd.sp && fxOf(s, 'spill')) { const d = Math.min(HX.spillMax, nd.sp) * fxOf(s, 'spill'); dmg += d; out.push(`滿出來的恢復變成 ${d} 點傷害（${RELICS.spill.n}）`); } delete nd.sp;
  if (dmg && nd.tr === 'nodder' && !calmed1(s) && dmg > ((nd.cp || {}).d || 0)) nd.cp = { id: p.id, n: moveName(p, id), d: dmg };
  if (dmg) nd.dm = { ...nd.dm, [p.id]: ((nd.dm || {})[p.id] || 0) + dmg };
  const all = dmg; dmg = TR.bank(s, p, dmg, out); if (all && r.good) TR.shoo(s, out); TR.did(s, p, id);
  nd.hp = Math.max(0, nd.hp - dmg); s.acts[p.id] = id;
  feed(s, { id: p.id, name: p.name, sk: id, st, r: r.r, target: r.target, k: r.k, dmg, ...(all > dmg ? { bk: all } : {}), weak: dmg > 0 && r.good && aims(s, p, st), hp: nd.hp, fx: out, ...(act ? { a: act } : {}), ...(b ? { b } : {}) }); if (tale) feed(s, { turn: tale }); if (twice) fire(s, 'seven3', p); if (suit) fire(s, 'clothes3', p); if (flip) feed(s, { turn: flip }); dripNote(s); afterNote(s);
  if (nd.boss && !nd.half && nd.hp > 0 && nd.hp <= nd.mhp / 2) { nd.half = true; feed(s, { turn: e.p2 }); } TR.halfway(s, p);
}
// 說破：用一次出手，不用擲骰，之後整場有效
const e0 = nd => ENEMIES[nd.id];
export const canCall = s => s.phase === 'combat' && !!s.node.sb && !!e0(s.node).act && (s.node.id === 'mayor' ? TR.canCall(s) : !s.node.told);
function callOut(s, p) { const nd = s.node, e = e0(nd); if (nd.id === 'mayor') return TR.call(s, p); nd.told = 1; s.acts[p.id] = 'call'; feed(s, { turn: fresh(s, 'tell-' + nd.id, e.tell).replaceAll('{名字}', () => p.name) }); feed(s, { note: `${p.name}「${e.act.n}」：之後全隊的傷害恢復正常` }); }
// 敵人的習慣怎樣改變這一擊
function habitHit(s, p, id, st, dmg, r, out) {
  const nd = s.node, tr = nd.tr, last = (nd.last || {})[p.id]; if (!tr || id === 'flee') return dmg; nd.last = { ...nd.last, [p.id]: id };
  if (tr === 'oven' && !r.good && !calmed1(s) && nd.hp < nd.mhp) { const d = Math.min(EAT, nd.mhp - nd.hp); nd.hp += d; feed(s, { turn: habitLine(s, 'oven', { 名字: p.name }) }); out.push(`它恢復 ${d} 點生命`); }
  if (!dmg) return 0; const was = dmg; if (calmed1(s)) return dmg;
  if (nd.sb && nd.id === 'newsuit' && !nd.told) { dmg = Math.ceil(dmg / 2); feed(s, { turn: fresh(s, 'half-' + nd.id, e0(nd).half).replaceAll('{名字}', () => p.name) }); out.push(`還沒有人說破：傷害由 ${was} 減至 ${dmg}`); }
  if (tr === 'wolf' && last === id) { dmg = Math.ceil(dmg / 2); feed(s, { turn: habitLine(s, 'wolf', { 名字: p.name }) }); out.push(`牠記得這一招：傷害由 ${was} 減至 ${dmg}`); }
  if (tr === 'ruler' && nd.ban === st) { dmg = Math.ceil(dmg / 2); out.push(`${STATS[st]}這個回合不及格：傷害由 ${was} 減至 ${dmg}`); }
  if (tr === 'dragon') { dmg = nd.eye ? dmg + EYE : Math.max(1, dmg - EYE); out.push(nd.eye ? `牠睜着眼：傷害 +${EYE}` : `牠閉着眼：傷害由 ${was} 減至 ${dmg}`); }
  if (tr === 'foam' && dmg > CAP) { dmg = CAP; if (!nd.fmL || nd.fmL !== nd.round) feed(s, { turn: habitLine(s, 'foam', { 名字: p.name }) }); nd.fmL = nd.round; out.push(`它散開了：傷害由 ${was} 減至 ${dmg}`); }
  if (tr === 'thorn' && r.good && (st === 'str' || st === 'dex')) { const d = p.hp > 1 ? hurt(s, p, 'hp', THORN, out) : 0; if (d) { if (nd.thL !== nd.round) feed(s, { turn: habitLine(s, 'thorn', { 名字: p.name }) }); nd.thL = nd.round; out.push(`${p.name}給刺了一下：生命 −${d}`); } }
  return dmg;
}
const afterNote = s => { if (s.node.after) { feed(s, { turn: s.node.after }); delete s.node.after; } };
const MATE_MOVE = MATE.gear && EQUIP[MATE.gear.hand].sk;
// 印刻在誰身上：這一擊會打中的人之中自我最低的。永遠不會是迴觀
const markOf = (s, p) => { const nd = s.node, can = standing(s).filter(q => q !== p && q.id !== HG.id && !(nd.seal || []).includes(q.id)), hit = can.filter(q => nd.atk.t.includes(q.id)); return (hit.length ? hit : can).sort((a, b) => a.self / maxSelf(s, a) - b.self / maxSelf(s, b))[0]; };
// 紅筆頭：每場一次，用一個字把敵人的下一招改掉
export const strikesLeft = s => (s.phase === 'combat' && s.node.id !== 'typo' ? Math.max(0, fxOf(s, 'strike') - (s.node.stU || 0)) : 0);
export const canStrike = (s, p) => !!p && !p.down && !p.away && !p.ai && strikesLeft(s) > 0 && !isIdle(s.node.atk) && (s.words || []).length > 0 && inkOf(s, p) >= EDIT_INK;
function strike(s, p, w) {
  const nd = s.node, n = nd.atk.n; s.words.splice(s.words.indexOf(w), 1); payInk(s, p, EDIT_INK); T_.spend(p, EDIT_INK); nd.stU = (nd.stU || 0) + 1; tick(p, 'e');
  feed(s, { turn: fresh(s, 'strike-' + w, FT.STRIKE[w]).replace(/\{(名字|敵名|招|字)\}/g, (_, x) => ({ 名字: p.name, 敵名: nd.n, 招: n, 字: w })[x]) }); feed(s, { note: `${p.name}用「${w}」和 ${EDIT_INK} 滴墨改掉了「${n}」，它這一招甚麼也做不到` });
  if (nd.tr === 'bull' && nd.atk.big) nd.stun = 1; nd.atk = idle(w, { none: 1, by: w }); log(s, nd.n, `把「${n}」改成「${w}」`);
}
function dripNote(s) { if (s.dripT) { feed(s, { turn: s.dripT }); delete s.dripT; } }
// 戰鬥中正在生效的效果：w 誰（foe 敵人、all 全隊，其餘是角色編號）、n 名稱、d 內容、t 還剩多久。只列會改變數字或結果的，裝備和出身的固定加成不列
export function effectsOf(s) {
  const nd = s.node, e = nd.boss ? BOSSES[nd.id] : ENEMIES[nd.id], out = [], add = (w, n, d, t) => out.push({ w, n, d, t }), ONE = '直至敵人出手', ALL = '整場戰鬥';
  TR.effects(s, add); if (nd.id === 'newsuit' && canCall(s) && !calmed1(s)) add('foe', e.habit.n, '受到的傷害減半', `直至有人${e.act.n}`);
  if (HABITS[nd.tr] && calmed1(s)) add('foe', `套裝「${setName('clothes')}」`, '習慣不起作用', '這個回合');
  if (nd.expose) add('foe', '破綻', `受到的傷害 +${nd.expose}`, ALL);
  if (nd.blind) add('foe', '看不清楚', `要擲出 ${foeOdds(s)} 或以下才打中`, '下一次出手');
  if (nd.ban) add('foe', `${STATS[nd.ban]}不及格`, `用${STATS[nd.ban]}的招式，傷害減半`, '這個回合');
  if (nd.eye !== undefined) add('foe', nd.eye ? '睜眼' : '閉眼', nd.eye ? `每一擊傷害 +${EYE}` : `每一擊傷害 −${EYE}`, '這個回合');
  if (nd.stun) add('foe', '站不穩', '再停一個回合', '下一次出手');
  if (nd.up) add('foe', '強壯', '生命較多', ALL);
  if (nd.known) add('foe', '弱點已知', `受到${STATS[weakOf(s)]}招式的傷害 +2`, ALL);
  if (nd.soften) add('foe', '攻擊減弱', `下一招 −${nd.soften}`, ONE);
  if (nd.slow) add('foe', '遲緩', `速度 −${nd.slow}`, nd.slowed ? '下回合起，整場戰鬥' : ALL);
  if (nd.boss && nd.half) add('foe', '生命過半已失', '單體攻擊 +1', ALL);
  if (nd.id !== 'typo' && nd.round > 6) add('foe', '久戰', `攻擊 +${Math.floor((nd.round - 5) / 2)}`, '每兩回合再 +1');
  if (nd.guard) add('all', '防護', `受到的傷害 −${nd.guard}`, ONE);
  if (nd.hum && standing(s).some(p => p.id === nd.hum)) add(standing(s).length < 2 ? nd.hum : 'all', `套裝「${setName('sirens')}」`, `成功率 +${SX.hum}`, standing(s).length < 2 ? '下一次出手' : `${s.players.find(p => p.id === nd.hum).name}以外的下一位`);
  if (nd.whisper) add('all', '低語', `成功率 +${nd.whisper * (5 + relicSum(s, 'assist'))}`, ONE);
  for (const p of standing(s)) {
    if ((nd.seal || []).includes(p.id)) add(p.id, SKILLS[MATE.skill].n, '下一次打中自己的攻擊無效', '直至被攻擊');
    if (nd.dodge.includes(p.id)) add(p.id, '閃避', '躲開敵人的下一招', ONE);
    if (p.id === HG.id && nd.ph) add(p.id, '同調', `受到和造成的傷害 −${nd.ph}`, ALL);
    if (nd.se) { const c = k => `套裝「${setName(k)}」`;
      if (nd.id !== 'typo' && geared(s, p, 'hood', 2) && !mem(s, p, 'wolf')) add(p.id, c('hood'), '敵人打中自己的下一招無效', '每場一次');
      if (nd.id !== 'typo' && geared(s, p, 'mermaid', 2) && !mem(s, p, 'foam')) add(p.id, c('mermaid'), '令自己失去自我的下一招無效', '每場一次');
      if (geared(s, p, 'hood', 3) && mem(s, p, 'mix')) add(p.id, c('hood'), `換一招不同的，傷害 +${mem(s, p, 'mix')}`, '重複同一招便由頭計起');
      if (thinOf(s, p)) add(p.id, c('mermaid'), `傷害 +${thinOf(s, p)}`, '隨自我改變');
      if (missOf(s, p)) add(p.id, c('bird'), `成功率 +${missOf(s, p) * SX.missUp}${setOn(p, 'bird', 3) ? `，傷害 +${missOf(s, p) * SX.missDmg}` : ''}`, '直至成功');
      if (geared(s, p, 'perseus', 2) && mem(s, p, 'ready')) add(p.id, c('perseus'), `傷害 +${SX.ready}`, '下一次打中');
      if (geared(s, p, 'perseus', 3) && mem(s, p, 'shield')) add(p.id, c('perseus'), '敵人打在自己身上的一招會彈回去', ONE);
      if (geared(s, p, 'seven', 3) && mem(s, p, 'beat')) add(p.id, c('seven'), `再打中 ${SX.third - mem(s, p, 'beat')} 次，那一次傷害計兩次`, ALL);
    }
    if (ready4(s, p)) add(p.id, RELICS.grudge.n, '必定成功', '下一次出手');
    if (braced(s, p)) add(p.id, nodeWith('brace').n, '受到的傷害 −1，最少 1', ONE);
    if (p.trait === 'reader' && p.fresh) add(p.id, TRAITS.reader.n, '成功率 +20', '下一次判定');
    if (p.trait === 'grave' && (p.hp <= maxHp(s, p) / 2 || p.self <= maxSelf(s, p) / 2)) add(p.id, TRAITS.grave.n, '成功率 +10', '生命或自我不過半時');
  }
  return out;
}
// 這一稿的第一場戰鬥，頭一個回合：長了那一節的人少受 1 點傷害，最少仍受 1 點
export const braced = (s, p) => !!(s.node.br && gwOf(p, 'brace') && s.node.round <= gwOf(p, 'brace') && !(s.node.hitN >= s.node.round));
export const hitOn = (s, p, base) => (base > 1 && braced(s, p) ? base - 1 : base);
// 敵人這一擊會被擋下多少、餘下多少。畫面的預告也用這一條
export function foeHit(s) { const nd = s.node, cut = nd.guard + nd.soften + relicSum(s, 'soft'); return { cut, base: isIdle(nd.atk) ? 0 : Math.max(nd.atk.all || nd.id === 'typo' ? 0 : 1, nd.atk.d + HX.glassHurt * fxOf(s, 'glass') * (nd.id === 'typo' ? 0 : 1) - cut) }; }
// 這個故事的敵人專用的打鬥句
function fightLine(s, k, p) { const nd = s.node; if (nd.stray) return k ? fresh(s, 'sf-' + k, FT.STRAY_FT[k]).replace(/\{(名字|武器|敵名)\}/g, (_, x) => (x === '名字' ? p.name : x === '敵名' ? nd.n : p.hand ? EQUIP[p.hand].n : '拳頭')) : ''; return k && !nd.boss && local(s) && nd.id === STORIES[s.story].enemy ? fresh(s, `ft-${k}-${s.story}`, LOCAL[s.story].FIGHT[k]).replace(/\{(名字|武器)\}/g, (_, x) => (x === '名字' ? p.name : p.hand ? EQUIP[p.hand].n : '拳頭')) : ''; }
function foeAct(s) {
  const nd = s.node, a = nd.atk, e = nd.boss ? BOSSES[nd.id] : ENEMIES[nd.id], out = [], hit = [], t = [], { cut, base } = foeHit(s); s.fell = [];
  const next = () => { nd.whisper = 0; const r = nd.round; nd.round++; planAttack(s, e); nd.round = r; nd.dm = {}; if (nd.eyed) { const q = s.players.find(p => p.id === nd.eyed); delete nd.eyed; if (nd.atk.t.includes(q.id)) feed(s, { turn: habitLine(s, 'shard', { 名字: q.name }) }); } };
  if (a.wind) { feed(s, { turn: fresh(s, 'charge-' + (FT.CHARGE[nd.tr] ? nd.tr : 'boss'), FT.CHARGE[nd.tr] || FT.CHARGE.boss).replaceAll('{敵名}', nd.n) }); feed(s, { note: a.mild ? `${nd.n}想蓄力，但沒有成形：下一次出手只是普通攻擊（${setName('clothes')}）` : `${nd.n}在蓄力，下一次出手便是「${a.next}」` }); return next(); }
  if (a.none) { feed(s, { note: a.nod ? `${nd.n}上一回合沒有受傷，只是點了點頭` : `${nd.n}${a.by ? '這一招已經改掉' : '站不穩'}，沒有出手` }); return next(); }
  if (a.me) { nd.hp = Math.max(0, nd.hp - a.d); feed(s, { foe: a.n, t: [], d: a.d, cut: 0, hit: [`打中了它自己：傷害 ${a.d}`], fx: [] }); TR.halfway(s); nd.guard = 0; nd.soften = 0; nd.dodge = []; delete nd.blind; delete nd.bCalm; delete nd.bExp; delete nd.cold; delete nd.sp; return next(); }
  const odds = foeOdds(s), roll = odds < 100 ? int(s, 100) + 1 : 0, miss = roll > odds, clearUp = () => { if (nd.br) nd.hitN = nd.round; const left = fxOf(s, 'fold') ? Math.max(0, nd.guard - (miss ? 0 : a.d)) : 0; if (left) feed(s, { note: `剩下的 ${left} 點防護留到下一回合（${RELICS.fold.n}）` }); nd.guard = left; nd.soften = 0; nd.dodge = []; nd.whisper = 0; delete nd.blind; delete nd.bCalm; delete nd.bExp; delete nd.cold; for (const p of s.players) if (mem(s, p, 'shield')) note(s, p, 'shield', 0); };
  if (ownGuard(s)) { if (a.big && nd.tr === 'bull') crash(s); delete nd.sp; clearUp(); return next(); }
  if (nd.tr === 'bull' && a.big) feed(s, { turn: habitLine(s, 'bull') }); if (nd.tr === 'bones' && nd.round % 2 && a.odds) feed(s, { turn: habitLine(s, 'bones') });
  if (miss) {
    const own = nd.tr === 'bones' && nd.blind === undefined, x = own ? fresh(s, 'offkey', FT.OFF_KEY).replace(/\{(敵名|招)\}/g, (_, x) => (x === '招' ? a.n : nd.n)) : fresh(s, 'foemiss', FT.FOE_MISS).replace(/\{(敵名|招)\}/g, (_, x) => (x === '招' ? a.n : nd.n)), fx = [];
    if (nd.bCalm) { for (const q of standing(s)) heal(s, q, 'self', nd.bCalm); fx.push(`全隊 自我 +${nd.bCalm}`); } if (nd.bExp && nd.expose < 3) { nd.expose++; fx.push('敵人露出破綻，全隊傷害 +1'); }
    const back = fxOf(s, 'echo') * a.d; if (back) { nd.hp = Math.max(0, nd.hp - back); fx.push(`打中它自己：傷害 ${back}（${RELICS.echo.n}）`); }
    feed(s, { foe: a.n, t: [], d: a.d, cut: 0, hit: ['落空了'], fx, r: roll, odds, miss: 1, b: x }); if (back) feed(s, { turn: fresh(s, 'echo', FT.ECHO).replace(/\{(敵名|招)\}/g, (_, x) => (x === '招' ? a.n : nd.n)) }); delete nd.sp;
    if (a.big && nd.tr === 'bull') crash(s); clearUp(); return next();
  }
  let sayer = null, sore = null, back = 0; const lit = [];
  for (const id of a.t) { const p = s.players.find(q => q.id === id); if (!p || p.down || p.out) continue; t.push(p.name);
    if ((nd.seal || []).includes(id)) { nd.seal = nd.seal.filter(x => x !== id); hit.push(`${p.name}毫髮無損（${SKILLS[MATE.skill].n}）`); continue; }
    if (nd.dodge.includes(id)) { hit.push(`${p.name}躲開了`); continue; }
    const m = { 招: a.n }, wall = geared(s, p, 'hood', 2) && !mem(s, p, 'wolf') ? 'hood' : a.kind === 'self' && geared(s, p, 'mermaid', 2) && !mem(s, p, 'foam') ? 'mermaid' : '';
    if (geared(s, p, 'perseus', 3) && mem(s, p, 'shield')) { back += a.d; out.push(`${nd.n}受到同樣的 ${a.d} 點傷害${by('perseus')}`); lit.push(['perseus3', p, m]); }
    if (wall && nd.id !== 'typo') { note(s, p, wall === 'hood' ? 'wolf' : 'foam', 1); hit.push(`${p.name}毫髮無損${by(wall)}`); lit.push([wall + '2', p, m]); continue; }
    const d = hurt(s, p, a.kind, hitOn(s, p, base), out); if (d && nd.id !== 'typo' && setOn(p, 'rapunzel', 2) && nd.se) { back += SX.prick; out.push(`${nd.n} 生命 −${SX.prick}${by('rapunzel')}`); } hit.push(d ? `${p.name} ${KN[a.kind]} −${d}` : `${p.name}毫髮無損`); if (d && !sore) sore = p; if (d && !p.ai && !p.down && fxOf(s, 'grudge') > ((nd.grU || {})[id] || 0)) nd.gr = { ...nd.gr, [id]: 1 };
    if (p.down) sayer = say(s, p, 'down'); else if (d && !sayer && rnd(s) < 0.45) sayer = say(s, p, 'hurt'); }
  if (!t.length) { t.push('空白的地方'); hit.push('撲了個空'); }
  const b = sore ? fightLine(s, 'hurt', sore) : ''; if (back) { nd.hp = Math.max(0, nd.hp - back); TR.halfway(s); }
  feed(s, { foe: a.n, ...(b ? { b } : {}), t: a.all ? ['全隊'] : t, d: a.d, cut: Math.min(cut, a.d), hit, fx: out, say: sayer, ...(roll ? { r: roll, odds } : {}) }); for (const x of lit) fire(s, ...x); dripNote(s); afterNote(s); delete nd.sp;
  if (a.big && nd.tr === 'bull' && !sore) crash(s); if (a.big && nd.tr === 'statue') feed(s, { turn: habitLine(s, 'statue') }); clearUp(); next();
}
const crash = s => { s.node.stun = 1; feed(s, { turn: fresh(s, 'crash', FT.CRASH).replaceAll('{敵名}', s.node.n) }); };
function escape(s, now) {
  const nd = s.node; s.extra = 0; led(s, 'flee'); TR.keep(s); const lost = TR.lostFx(s); s.next = { go: nd.sb ? 'coda' : 'after' }; log(s, nd.n, '全隊撤退');
  const thief = nd.se && nd.id !== 'typo' && !nd.boss && nd.nk !== 'sirens' && standing(s).find(p => setOn(p, 'maze', 2)); if (thief) s.loot = 1;
  showResult(s, { type: 'result', n: '撤退', x: nd.nk && NODES[nd.nk].lost ? NODES[nd.nk].lost : fresh(s, 'flee', NARR.flee) + (thief ? '\n\n' + fireX(s, 'maze2', thief) : ''), fx: [thief ? `照樣拿到戰利品${by('maze')}` : '沒有戰利品', ...(lost ? [lost] : [])], from: 'combat', feed: nd.feed.slice(-6) }, now);
}
function loseCombat(s, now) {
  const nd = s.node; log(s, nd.n, '全隊倒下'); s.next = { go: 'lose' };
  showResult(s, { type: 'result', n: nd.n, x: '最後一個人倒下時，發出了紙頁合上的聲音。', fx: [], from: 'combat', feed: nd.feed.slice(-6) }, now);
}

/* ---------- 擲骰 ---------- */
function rollFor(s, p, target, st) {
  const sure = target === 100 || target === 0; // 有規律的骰：必定成功或失手，沒有重擲，也沒有大失敗
  if (st && s.layer > 0) p.tick[st] = 1;
  const one = () => {
    const r = int(s, 100) + 1, g = p.trait === 'gambler' ? 2 : 1;
    const critAt = 5 * g, fumAt = 100 - (5 * g);
    let k = r <= critAt ? 'crit' : r > fumAt ? 'fumble' : r <= target ? 'ok' : 'no';
    if (sure) return { r: target ? r : Math.max(6, r), k: !target ? 'no' : r <= critAt ? 'crit' : 'ok' };
    if (hasCor(s, 'hungry') && r < 100 && r % 11 === 0) k = 'fumble';
    return { r, k };
  };
  let x = one(), re = null; const good = z => z.k === 'ok' || z.k === 'crit';
  if (!sure && !good(x) && s.phase !== 'combat' && s.rerolls < relicSum(s, 'reroll')) { s.rerolls++; re = x.r; x = one(); }
  let by; if (!sure && !good(x) && s.phase !== 'combat' && s.layer > 0 && p.trait === 'clock' && p.wound !== s.layer) { p.wound = s.layer; re = x.r; x = one(); by = 'clock'; }
  tick(p, 'r'); if (good(x)) tick(p, 'o'); if (x.k === 'crit') tick(p, 'c'); if (x.k === 'fumble') tick(p, 'f');
  s.stats.rolls++; if (good(x)) s.stats.ok++; if (x.k === 'crit') s.stats.crit++; if (x.k === 'fumble') s.stats.fumble++;
  p.fresh = false; if (s.phase !== 'combat' && s.layer > 0) { p.rn = (p.rn || 0) + 1; if (gwOf(p, 'edge')) p.gwE = s.layer; }
  return { ...x, target, re, good: good(x), ...(by ? { by } : {}) };
}
export const ROLL_NAMES = { crit: '大成功', ok: '成功', no: '失敗', fumble: '大失敗' };

/* ---------- 投票結算 ---------- */
export function winner(s) {
  const n = s.node.o.length, cnt = Array(n).fill(0);
  for (const id in s.votes) if (s.votes[id] >= 0 && s.votes[id] < n) cnt[s.votes[id]]++;
  // 跨頁、交換和託付要過半數同意；不足便當作沒有這一項，由其餘的票決定
  const ed = s.node.o.findIndex((o, i) => (o.leap || o.maj) && editVotes(s, i) >= editNeed(s)); if (ed >= 0) return { i: ed, cnt };
  const plain = s.node.o.filter(o => !o.leap && !o.maj).length, lost = cnt.slice(plain).some(x => x); cnt.length = plain;
  const some = cnt.filter(x => x > 0);
  if (!some.length && TR.idle(s.node) >= 0) return { i: TR.idle(s.node), cnt, none: true, lost };
  if (!some.length) return { i: s.node.type === 'cross' ? 0 : pick(s, s.node.o.map((o, i) => i).filter(i => i < s.node.o.filter(o => !o.quit && !o.leap && !o.maj).length && !WP.hidden(s.node, i))), cnt, none: true, lost };
  const m = hasCor(s, 'minority') && s.node.type !== 'slip' ? Math.min(...some) : Math.max(...some);
  const tied = cnt.map((x, i) => (x === m ? i : -1)).filter(i => i >= 0);
  return { i: pick(s, tied), cnt, tie: tied.length > 1, lost };
}
// 大成功和大失敗在故事裡的得失，全部用白話寫明
function critGain(s, p, st, out) {
  const a = [], g = grow(p, st, CRIT.stat); a.push(g ? `${p.name} ${STATS[st]} +${g}` : `${STATS[st]}已到上限，沒有再加`);
  const d = heal(s, p, 'self', CRIT.self); if (d) a.push(`自我 +${d}`); if (CRIT.ink) a.push(`墨滴 +${gainOwn(s, p, CRIT.ink)}`); out.push(`大成功：${a.join('，')}`);
}
function fumLoss(s, p, out) {
  const a = [], d = hurt(s, p, 'self', FUM.self, out); if (d) a.push(`自我 −${d}`);
  const h = p.down || p.hp <= FUM.hp ? 0 : hurt(s, p, 'hp', FUM.hp, out); if (h) a.push(`生命 −${h}`); out.push(a.length ? `大失敗：${p.name} ${a.join('，')}` : `大失敗：${p.name}沒有因此受傷`); // 不會因為這一點生命而倒下
}
function resolveVote(s, now) {
  const w = winner(s), nd = s.node, ids = Object.keys(s.votes).filter(id => s.votes[id] === w.i); let o = nd.o[w.i];
  const how = (w.lost ? nd.type === 'node' ? (nd.nk === 'raksha' ? '同意交換的人不過半，東西仍在你們手上。' : '同意的人不過半，你們沒有這樣做。') : nd.type === 'wait' ? '同意接下的人不過半，當作不接。' : '同意走進縫裡的人不過半，碎片仍在你們手上。' : '') + (w.none ? w.lost ? '由故事自行決定。' : '沒有人投票，由故事自行決定。' : w.tie ? '票數相同，由故事自行決定。' : (hasCor(s, 'minority') && nd.type !== 'slip' && w.cnt.filter(x => x).length > 1 ? '孤本為準：得票最少的一方勝出。' : ''));
  if (nd.type === 'slip') return resolveSlip(s, w.i, how, now);
  if (nd.type === 'door') return o.quit ? finish(s, true, now) : enter(s, { story: o.story, mut: o.mut, ...(o.rift ? { rift: true } : {}) }, now);
  if (nd.type === 'cross') { if (!o.on) return finish(s, true, now); s.endless = true; log(s, '翻到書外的下一頁'); s.next = null; return openDoor(s, now); }
  if (nd.type === 'path' && o.leap) return gap(s, now, { go: 'leap' }) || standUp(s, now) || leap(s, now);
  if (nd.type === 'path' && o.stay) { log(s, nd.n, o.t); s.next = nd.to; return advance(s, now); }
  if (nd.type === 'path' && o.to === 'wait') { log(s, '分岔的句子', o.t); if (nd.o.some(x => x.to === 'coda')) return openWait(s, now, 'tail'); s.next = null; s.det = 1; s.dn = (s.dn || 0) + 1; if (isNew(s)) LR.detour(s); T_.mark(s, 'mark'); return openWait(s, now, 'way'); }
  if (nd.type === 'path' && o.to === 'coda') { log(s, '分岔的句子', o.t); return actsOf(s) ? openCoda(s, now) : nextStep(s, now); }
  if (nd.type === 'wait') return answerWait(s, w.i === 1, how, now);
  if (nd.type === 'path') { s.next = null; s.pace = o.pace; if (o.to !== 'event') { s.det = 1; s.dn = (s.dn || 0) + 1; if (isNew(s)) LR.detour(s); if (s.layer) T_.mark(s, 'mark'); if (o.to === 'rest' && s.rl) s.rl.fire = 1; } log(s, '分岔的句子', o.t); if (o.to === 'event') return actsOf(s) ? goEvent(s, now) : openEvent(s, now); if (o.to === 'rest') { for (const p of s.players) if (p.mis) p.mis = null; return openSlip(s, { go: 'rest' }, now) || openRest(s, now); } if (o.to === 'shop') return openShop(s, now); if (o.to === 'node') return openNode(s, now); return WP.yield(s, ENEMIES[STORIES[s.story].enemy], now) || openCombat(s, STORIES[s.story].enemy, now); }
  if (['rush', 'stage', 'yield'].includes(nd.type)) { log(s, nd.n, o.t); return WP.resolve(s, w.i, how, now, STORIES[s.story].enemy) === 'go' ? goEvent(s, now) : undefined; }
  if (['toll', 'watch'].includes(nd.type)) { log(s, nd.n, o.t); const x = TR.resolve(s, w.i, how, s.players.find(p => ids.includes(p.id) && !p.down), now); if (!x) return; if (x === 'go') return (s.rl.hold > 3 ? skipTo : goEvent)(s, now); nextStep(s, now); if (!s.node.pre) s.node.pre = x; return; }
  if (nd.type === 'song') return LR.song(s, w.i, how, now);
  if (nd.type === 'node') return resolveDeal(s, w.i, how, now);
  if (nd.type === 'duel') return answerDuel(s, w.i, now);
  if (nd.type === 'relics') return takeRelic(s, o, now);
  if (nd.type === 'rest') return resolveRest(s, o, how, now);
  // 事件、序章、終章
  const worn = nd.type === 'event' && !o.tw && !o.wf ? wornTale(s, nd, w.i) : null; if (worn) o = worn.o;
  const out = worn ? [worn.fx] : []; s.next = null; s.loot = nd.loot || 0; s.extra = 0; s.fell = [];
  let roll = null, actor = null, text, sayer = null; const face = {};
  const trapped = nd.trap === w.i, warped = (f, good) => (nd.type === 'event' && isNew(s) ? WP.fx(s, f, good) : f);
  const own = o.rc && s.players.find(p => p.id === o.rc.id && !p.down); // 用上經歷的一項，由經歷的主人去做
  if (o.st && !(o.sure && own)) {
    actor = bestActor(s, o);
    const sup = backers(s, w.i, actor), pc0 = chance(s, actor, o, sup, trapped), thick = boldAt(s, actor, pc0), pc = oddsOf(s, actor, o, sup, trapped), two = o.st2 && secondActor(s, o, actor), pc2 = two && chance(s, two, { st: o.st2, mod: o.mod }, backers(s, w.i, two), trapped); if (isNew(s)) LR.pay(s, actor, face);
    if (thick) { payInk(s, actor, BOLD_INK); T_.spend(actor, BOLD_INK); }
    roll = rollFor(s, actor, pc, o.st); if (thick) { roll.bo = pc - pc0; roll.bx = fresh(s, 'bold', BOLD_X); out.push(`${humans(s).length > 1 ? actor.name : ''}用 ${BOLD_INK} 滴墨描粗了這一行，成功率 +${pc - pc0}%`); }
    if (two) { const r2 = rollFor(s, two, pc2, o.st2), both = roll.good && r2.good; roll.two = { ...r2, actor: two.id, st: o.st2 }; roll.any = roll.good || r2.good; if (!both) o = roll.any ? { ...o, no: o.mid, nof: o.midf } : o; roll.k1 = roll.good; roll.all = both; }
    const good = two ? roll.all : roll.good; text = good ? o.ok : o.no; if (face.f) out.push(face.f); if (face.fx) out.push(face.fx);
    if (o.tend && (roll.good || roll.any)) s.tend[o.tend]++; if (roll.k === 'fumble') led(s, 'fumble', actor, { st: o.st });
    apply(s, warped(good ? o.okf : nd.half ? soften(o.nof) : o.nof, good), actor, out); if (isNew(s)) text = WP.done(s, o, { good }, actor, text, out);
    if (roll.k === 'crit' && ['event', 'tempt', 'errand'].includes(nd.type)) { critGain(s, actor, o.st, out); } else if (roll.k === 'crit') out.push('大成功：這一頁沒有額外的得益');
    if (roll.k === 'fumble' && ['event', 'tempt', 'errand'].includes(nd.type)) { fumLoss(s, actor, out); } else if (roll.k === 'fumble') out.push('大失敗：這一頁沒有額外的代價');
    if (!roll.good && hasCor(s, 'bleed')) { const d = hurt(s, actor, 'self', 1, out); if (d) out.push(`墨蝕：${actor.name} 自我 −${d}`); }
    sayer = say(s, actor, actor.down ? 'down' : roll.k === 'crit' ? 'crit' : roll.good ? 'ok' : 'no');
  } else {
    actor = own || (o.who && s.players.find(p => p.id === o.who && !p.down)) || s.players.find(p => ids.includes(p.id) && !p.down) || standing(s)[0]; text = o.ok; if (o.tend && !o.gw && !o.past) s.tend[o.tend]++; // 改字之後多出的一條路不計傾向
    if (o.gw && !nd.prac) { s.edL = (s.edL || 0) + 1; if (s.did && s.rl) s.rl.hair = (s.rl.hair || 0) + 1; s.done = { ...s.done, [nd.id]: { w: o.gw, ...(o.gw === BLANK ? { x: o.tx } : {}), n: o.by, t: now } }; if (o.gw === BLANK) { keepOwn(s, o); text += '\n\n' + inkIn(fresh(s, 'bfol', OWN_FOLLOW), o.tx, o.by); } else if (Object.hasOwn(EDITS2, nd.id)) T_.found(s, o.tx || o.gw); }
    if (nd.type === 'event' && isNew(s) && !o.who) actor = WP.star(s) || actor; apply(s, warped(o.okf, true), actor, out); if (isNew(s)) text = WP.done(s, o, null, actor, text, out); if (o.back) s.errandN = 1; if (o.sure) sayer = say(s, actor, 'ok');
  }
  if (nd.type === 'tempt') for (const p of s.players) if (nd.t.includes(p.id) && p.q && p.q.g) { const v = nd.o[s.votes[p.id]]; if (v && v.l) p.q.tl = v.l; }
  if (roll && roll.good && s.layer && nd.type !== 'epilogue') T_.mark(s, 'roll', s.players.filter(p => ids.includes(p.id))); // 判定者是固定的，所以按誰選了這個做法計算
  if (own) own.ru = [...(own.ru || []), o.rc.i];
  if (nd.type === 'event' && nd.ch === undefined && !nd.see2 && !nd.mt && !o.rc) { // 只記下再走到同一幕用得着的事
    if (o.gw) for (const id of ids) deed(s, id, { k: 'w', e: nd.id, w: o.gw, ...(o.gw === BLANK ? { x: o.tx } : {}) });
    else if (roll && roll.k === 'crit' && !o.mutx && !o.fl && !o.past && !o.tw) deed(s, actor.id, { k: 'g', e: nd.id, t: o.t });
  }
  if (nd.type === 'errand') { const k = nd.id.slice(errandId('').length); led(s, 'errand', actor, { s2: k, it: errandOf(k).it }); for (const p of humans(s)) deed(s, p.id, { k: 'e', s: k }); }
  if (s.did && nd.type === 'event') keepMark(s, w.i, o, roll && roll.two ? { good: roll.any } : roll);
  const mine = nd.type === 'tempt' && ((roll && !roll.good ? o.nof : o.okf) || {}).me;
  if (mine) for (const p of s.players.filter(p => nd.t.includes(p.id))) { const d = mine < 0 ? -hurt(s, p, 'self', -mine, out) : heal(s, p, 'self', mine); if (d) out.push(`${p.name} 自我 ${d < 0 ? '−' + -d : '+' + d}`); }
  if (trapped) { for (const p of standing(s)) hurt(s, p, 'self', 1, out); out.push('這個選項被動過手腳：全隊自我 −1'); }
  log(s, nd.n, o.t, roll && `${actor.name}的${STATS[o.st]}判定：擲出 ${roll.r}，需要 ${roll.target} 或以下，${ROLL_NAMES[roll.k]}`, out);
  if (nd.type === 'prologue' && nd.k === 0 && w.i === 0 && guide(s)) text += '\n\n' + nameLine(s, actor); // 說了名字，她必定點評一句
  if (nd.type === 'prologue') { s.next = nd.k < 2 ? { go: 'pro', k: nd.k + 1 } : { go: 'combat', enemy: 'typo' }; if (nd.prac) s.words = []; }
  else if (nd.type === 'epilogue') { if (s.ending === OWN_END) s.endX = text; text += ownLast(s); openCross(s, now, { chose: o.t, how, x: text }); return moreTime(s); } // 結局和「合上書還是走下去」放在同一頁
  else if (nd.type === 'first') { s.next = { go: 'door' }; s.plot.f = 1; }
  else if (nd.type === 'errand') { s.owe = s.extra; s.next = { go: 'told' }; } // 任務一幕不算走路；前進或後退留到下一個場景才計
  else if (!s.next) s.next = { go: 'after' };
  // 走快了或耽擱了，也要寫明。最後一幕之後沒有路，不用寫
  if (s.did && s.extra && s.act < actsOf(s).acts.length - 1) out.push(s.extra > 0 ? '抄了近路：往下的路會短一點' : '耽擱了：往下的路會長一點');
  let keep; if (o.back) { const e = errandOf(o.back).o[o.ki]; keep = { n: e.k, d: e.d }; s.keeps = [...(s.keeps || []), errandId(o.back) + o.ki]; }
  if (nd.type === 'errand') { const k = nd.id.slice(errandId('').length), e = errandOf(k), src = o.who ? e.own : e.o[w.i]; keep = { n: src.k, d: src.d }; s.keeps = [...(s.keeps || []), nd.id + (o.who ? 'own' : w.i)]; }
  const res = { type: 'result', n: nd.n, chose: o.t, ...(keep ? { keep, errandDone: true } : {}), ...(o.fl === 'shard' ? { shard: o.m } : {}), x: text, fx: out, roll, actor: actor && actor.id, st: o.st || null, how, say: sayer, trapped, from: nd.type, ...(o.gw ? { edited: { w: o.gw, was: nd.edit, a: nd.ed.a, src: nd.x } } : {}) };
  if (face.x) (res.bits = res.bits || []).push({ k: 'sign', x: face.x });
  { const B = s.did && nd.type === 'event' && isNew(s) && s.act + 1 >= actsOf(s).acts.length && !(s.rl || {}).sb && TR.boss(s); if (B && B.omen) (res.bits = res.bits || []).push({ k: 'sign', x: B.omen }); } // 首領登場前的預兆
  if (s.did && nd.type === 'event' && isNew(s)) LR.done(s, o, roll ? [[actor, roll], ...(roll.two ? [[s.players.find(p => p.id === roll.two.actor), roll.two]] : [])] : [], !roll || roll.good || !!roll.any, actor, res);
  if (nd.mt) mtDone(s, nd, res);
  else if (nd.ch !== undefined && s.plot) { s.plot.o = Math.max(s.plot.o, nd.ch + 1); Object.assign(s.plot.r, { ch: 1, t: 0 }); const T = P.PACT[CH[nd.ch].id], key = o.gw || (o.who ? 'way' : o.fl || o.mutx ? 'else' : 'abc'[w.i] + (roll ? +!!roll.good : '')); bit(s, res, 'turn', T.turn[key] || T.turn.else); bit(s, res, 'ask', T.ask); bit(s, res, 'task', '', nd.ch); if (proj(s) && RE.REPLAY.at[CH[nd.ch].id]) bit(s, res, 'proj', RE.REPLAY.at[CH[nd.ch].id]); }
  else if (nd.rep && s.plot) { const R = P.REPORT; s.plot.rp = 1; s.plot.r.see = 2; bit(s, res, 'end', R.end); bit(s, res, 'end', R.gift); s.keeps = [...(s.keeps || []), REP_KEEP]; res.fx = [...out, `紀念品：${R.k}`]; }
  else if (nd.type === 'first' && s.plot) { for (const c of companions(s)) if (!s.players.some(p => p.id === c.id)) { const p = outfit(s, makePlayer(c.id, c), c); p.hp = maxHp(s, p); p.self = maxSelf(s, p); s.players.push(p); bit(s, res, 'end', P.JOIN); } }
  else if (nd.see2 && s.plot) { s.plot.sv = 1; s.plot.r.see = s.plot.r.sv = 1; bit(s, res, 'end', P.SEE.end); res.fx = [...out, `「收藏」的散頁多了一篇〈${P.FULL.n}〉`]; }
  else if (roll && roll.good) step(s, 'roll', res);
  showResult(s, res, now); checkWipe(s);
}
function resolveRest(s, o, how, now) {
  if (o.r === 'go') { s.next = { go: 'after' }; s.extra = 0; return advance(s, now); }
  const more = p => gwOf(p, 'mend'), plus = () => { for (const p of standing(s)) if (more(p)) out.push(`${p.name}再 +${more(p)}（${nodeWith('mend').n}）`); };
  const out = [], x2 = s.players.filter(p => p.trait === 'healer' && !p.down).length * 2;
  const L = (local(s) || {}).REST; let x = fresh(s, 'fire', NARR.fire); const said = {}; if (L && o.r !== 'mend' && s.rl.dear !== 1) for (const p of humans(s)) { const d = taleOf(p).i; if (d) { said[p.id] = fresh(s, 'dear-' + s.story, LOCAL[s.story].DEAR).replaceAll('{重要}', () => d); s.rl.dear = 1; } }
  const dear = Object.keys(said).length ? { dear: said } : {};
  if (o.r === 'hp') { for (const p of standing(s)) heal(s, p, 'hp', 5 - shy(s) + x2 + more(p)); out.push(`全隊 生命 +${5 - shy(s) + x2}`); plus(); if (x2) { for (const p of standing(s)) heal(s, p, 'self', x2); out.push(`細心的照料：全隊 自我 +${x2}`); } }
  if (o.r === 'self') { for (const p of standing(s)) heal(s, p, 'self', 5 - shy(s) + x2 + more(p)); out.push(`全隊 自我 +${5 - shy(s) + x2}`); plus(); if (x2) { for (const p of standing(s)) heal(s, p, 'hp', x2); out.push(`細心的照料：全隊 生命 +${x2}`); } x = '你們輪流說了一件小事。說出來的事，好像就不會那麼容易被刪掉。'; }
  if (o.r === 'ink') { out.push(inkNote(s, gainInk(s, 6 - shy(s)))); x = '你們在空白處的摺縫裡，找到一小瓶沒有乾的墨。'; }
  if (o.r === 'mend') { const p = s.players.find(q => q.down); if (p) { p.down = false; led(s, 'fell', p); deed(s, p.id, { k: 'd', s: s.story }); p.hp = Math.ceil(maxHp(s, p) / 2); p.self = Math.ceil(maxSelf(s, p) / 2); out.push(`${p.name}歸隊`); } x = '你們把碎片一片片對好，用火烘乾。紙上的人睜開了眼。'; }
  if (L && L.ok[o.r]) x = L.ok[o.r];
  s.next = { go: 'after' }; s.extra = 0; log(s, '空行', o.t, null, out);
  const by = !s.node.again && s.layer > 0 && teamGw(s, 'rest'); // 再做一件事。同一次歇腳最多兩件
  if (by) { s.gwT = (s.gwT || 0) + 1; const o2 = restOptions(s).filter(q => q.r !== o.r); return openVote(s, { type: 'rest', n: '空行', again: 1, chose: o.t, how, x: `${x}\n\n${TU.rest}${fromGw(by, 'rest')}`, fx: out, ...dear, o: [...o2, { t: '收拾東西，起行', d: '', r: 'go' }] }, now); }
  showResult(s, { type: 'result', n: '空行', chose: o.t, x, fx: out, how, ...dear, from: 'rest' }, now);
}
function checkWipe(s) { if (!standing(s).length) s.next = { go: 'lose' }; }

/* ---------- 戰鬥結束 ---------- */
const WIN_HEAL = 3, SB_HEAL = 6, WIN_RELIC = 2; // 第三場起，每隔一場一件異物
function winCombat(s, now) {
  for (const p of humans(s)) tick(p, s.node.boss ? 'z' : 'k');
  TR.keep(s); const nd = s.node, fx = [], g = nd.id === 'typo' ? 2 : (nd.boss ? (s.endless ? 15 : 0) : 5 + Math.min(s.layer, 10)), fr = standing(s).find(p => p.trait === 'forager'), mine = fr && s.purse && !fr.ai;
  if (g || fr) { const n = g + (fr && !mine ? 3 : 0); if (n) fx.push(inkNote(s, gainInk(s, n))); if (mine) fx.push(`${fr.name}多找到一些：墨滴 +${ownInk(s, fr, 3)}`); }
  if (nd.se && nd.id !== 'typo') for (const p of standing(s)) { if (setOn(p, 'candy', 2)) { const d = heal(s, p, 'hp', SX.mealWin); if (d) fx.push(`${p.name} 生命 +${d}${by('candy')}`); } if (setOn(p, 'raksha', 2)) fx.push(`${s.purse && !p.ai ? p.name + ' ' : ''}墨滴 +${p.ai ? gainInk(s, SX.ink) : gainOwn(s, p, SX.ink)}${by('raksha')}`); }
  for (const k of [['postHp', 'hp'], ['postSelf', 'self']]) { const v = relicSum(s, k[0]); if (v) { for (const p of standing(s)) heal(s, p, k[1], v); fx.push(`全隊 ${KN[k[1]]} +${v}`); } }
  // 打贏普通敵人：喘一口氣，打得多另有異物。令專門戰鬥的玩法和避開戰鬥的玩法差不多走得遠（模擬調校）
  if (!nd.boss && nd.id !== 'typo') { const h = standing(s); s.foesN = (s.foesN || 0) + 1; for (const k of ['hp', 'self']) { let any = 0; const v = nd.sb ? SB_HEAL : WIN_HEAL; for (const p of h) any += heal(s, p, k, v); if (any) fx.push(`全隊 ${KN[k]} +${v}`); } if (s.foesN > WIN_RELIC && s.foesN % 2 === (WIN_RELIC + 1) % 2) gainRelic(s, fx); }
  if (nd.id === 'piperman') TR.giveBack(s, fx);
  const top = nd.feed.filter(l => l.id).slice().sort((x, y) => y.dmg - x.dmg).map(l => s.players.find(p => p.id === l.id)).find(p => p && !p.down);
  log(s, nd.n, `戰勝，用了 ${nd.round} 回合`, null, fx); s.extra = 0;
  s.loot = nd.id === 'typo' || (nd.boss && !s.endless) || nd.nk === 'sirens' ? 0 : 1; if (nd.nk === 'sirens') { s.nr = (s.nr || 0) + 1; gainRelic(s, fx); } if (nd.nk === 'hood') s.rl.step = Math.max(0, (s.rl.step || 0) - 1); if (nd.boss && s.endless) gainRelic(s, fx);
  if (nd.stray && canShard(s)) gainShard(s, pick(s, TAGS[nd.stray].filter(isMotif)), fx);
  s.next = nd.boss ? (s.endless ? { go: 'cross' } : { go: 'choice', boss: nd.id }) : { go: nd.id === 'typo' ? 'door' : nd.sb ? 'coda' : 'after' };
  const x = nd.id === 'typo' ? '錯字晃了兩晃，筆畫一根一根歸位，變成了一個端正的「人」字。' + (['zt', 'alone'].includes(comp(s)) ? '它向你點了點頭，沿着來路走遠了。門後的路，亮了起來。' : '迴觀看着它，看了好一會。「……真好呢。」她轉過身來，「好了，你們都學會了。出發吧！」')
    : nd.sb ? e0(nd).fall : nd.boss ? '它停了下來。整個世界，頭一次安靜得像一張等人下筆的紙。' + (s.endless ? '' : '\n\n書只剩最後幾頁。你先了結自己走進來的原因，再和大家寫下結尾，然後決定合上書，還是繼續走。') : nd.nk ? fresh(s, 'noded-' + nd.nk, NODES[nd.nk].done) : fightLine(s, 'fall', top || s.players[0]) || fresh(s, 'win', NARR.win);
  const res = { type: 'result', n: nd.n, x, fx, from: 'combat', foe: nd.id, feed: nd.feed.slice(-6), say: say(s, top, 'win') }; if (nd.id !== 'typo') { step(s, 'fight', res); pause(s, res); }
  showResult(s, res, now);
  if (!standing(s).length) s.next = { go: 'lose' };
}

/* ---------- 推進 ---------- */
// 個人任務的一段選好了：每次給本人一點點。late 是沒有及時選，由故事代選
function takeOwn(s, p, i, late) {
  const m = s.node.my[p.id], l = T_.take(p, m, i); if (l) { if (l > 0 && heal(s, p, 'self', 1)) m.fx = '自我 +1'; else { ownInk(s, p, 1); m.fx = '墨滴 +1'; } }
  if (late) T_.late(p, m);
}
function advance(s, now) {
  if (s.phase === 'result' && s.node.my) for (const p of s.players) { const m = s.node.my[p.id]; if (m && m.r === undefined) takeOwn(s, p, int(s, 2), true); }
  if (s.phase === 'shop') { const g = refund(s); if (g.length) tellAll(s, POOL_NO, 'pool0', { 貨: goodName(g[0]) }); }
  const nx = s.next || { go: 'after' };
  if (nx.go !== 'lose' && s.loot) { s.loot = 0; return openPick(s, 'equip', now); }
  s.next = null; if ((nx.go === 'tail' || nx.go === 'coda') && !actsOf(s)) nx.go = 'after'; // 舊規則的一稿沒有結尾
  switch (nx.go) {
    case 'pro': return openPrologue(s, nx.k, now);
    case 'door': return askLeap(s, now, { go: 'door' }) || gap(s, now, { go: 'door' }) || (openDoor(s, now), tellRisen(s));
    case 'leap': return leap(s, now);
    case 'enter': return enterLayer(s, nx.o, now);
    case 'tail': return askLeap(s, now, { go: 'coda' }) || openCoda(s, now);
    case 'coda': return openCoda(s, now);
    case 'fork': return backFork(s, now);
    case 'fair': return openShop(s, now, true);
    case 'event': case 'told': return openErrand(s, now) || (actsOf(s) ? goEvent(s, now) : openEvent(s, now));
    case 'rest': return openRest(s, now);
    case 'combat': return openCombat(s, nx.enemy, now);
    case 'boss': return openCombat(s, nx.boss, now, true);
    case 'duel': return openDuel(s, now);
    case 'dueled': return endDuel(s, now);
    case 'begin': if (s.plot && s.plot.d) { if (!s.plot.f) return openFirst(s, now); if (s.settings.tutorial) openPrologue(s, 1, now); else openDoor(s, now); s.node.pre = backSay(s) || tell(s, hello(s)); return; } return s.settings.tutorial ? openPrologue(s, 0, now) : openDoor(s, now);
    case 'choice': return openChoice(s, nx.boss, now);
    case 'epilogue': if (nx.boss === 'duel') return openDuel(s, now); return openLine(s, nx.boss, now);
    case 'cross': return openCross(s, now);
    case 'paced': return openPath(s, now);
    case 'growth': return growth(s, now);
    case 'fall': return fall(s, now);
    case 'win': return finish(s, true, now);
    case 'lose': return finish(s, false, now);
    default: return nextStep(s, now);
  }
}
function fall(s, now) {
  if (askKept(s, now, { go: 'fall' }) || askBack(s, now, { go: 'fall' })) return;
  const left = Object.keys(STORIES).filter(k => !s.seen.includes(k)), st = pick(s, left.length ? left : Object.keys(STORIES).filter(k => k !== s.story));
  { const a = TR.leave(s); if (a.length) s.heldF = [...(s.heldF || []), ...a]; } startActs(s); s.oldL = 0; s.oldA = 0; s.oldB = 0; s.then = null; s.story = st; s.mut = pickMut(s); s.cors = s.cors.filter(k => !(CORS[k].noMut || []).includes(s.mut)); s.seen.push(st); s.pace = 1; pickAlt(s); showLayer(s, ['你們仍在同一稿，但腳下已經是另一個故事'], now);
}
// 一個場景完結：推進探索步數，到頂便離開這一稿
function nextStep(s, now) {
  if (s.then) { const t = s.then; Object.assign(s, { then: null, extra: 0, owe: 0, pace: 0, next: t }); return advance(s, now); } // 兩稿之間的事做完了，照原定的方向走
  if (actsOf(s)) return (!(s.did && (s.act + 1 < actCount(s) || tailNext(s))) && askLeap(s, now, { go: 'after' })) || (!s.did && s.act >= actCount(s) ? openCoda(s, now) : actStep(s, now)); // 走完一幕本來便到分岔口，不用另外問
  const run = s.pace && s.runL !== s.layer && cast(s).some(p => p.trait === 'courier') ? 1 : 0; if (run) s.runL = s.layer;
  const add = (s.pace || 1) + (s.extra || 0) + run + (s.owe || 0); s.owe = 0; s.pace = 0; s.extra = 0;
  const b = s.prog; s.prog = Math.max(0, Math.min(GOAL, s.prog + add)); s.moved = s.prog - b;
  if (s.prog < GOAL) return openPath(s, now);
  growth(s, now);
}
// 成長檢定：這一稿擲過骰的能力各擲一次，擲出的數字高過能力值便成長。能力愈低，愈容易成長
function growth(s, now) {
  const rows = []; s.grown = s.layer; T_.mark(s, 'finish');
  for (const p of s.players) { for (const k of KEYS) if (p.tick[k]) { const r = int(s, 100) + 1, ok = r > p.stats[k], bh = maxHp(s, p), bs = maxSelf(s, p), g = ok ? grow(p, k, 3 + int(s, 4)) : 0; if (g && !p.down) { p.hp += maxHp(s, p) - bh; p.self += maxSelf(s, p) - bs; } rows.push({ id: p.id, name: p.name, k, r, v: p.stats[k] - g, g }); } p.tick = {}; }
  const boss = s.layer >= LAYERS && s.layer % LAYERS === 0;
  s.next = boss ? { go: 'bossIntro' } : { go: 'door' };
  log(s, `走完${draftName(s.layer)}`, null, null, rows.filter(x => x.g).map(x => `${x.name} ${STATS[x.k]} +${x.g}`));
  const R = REWARD[s.settings.diff], kind = s.layer % 2 === 0 ? 'skill' : 'grow', fx = []; // 難度愈高，途中收穫愈多。無限冒險不變
  if (R && R.ink && s.cors.length && !s.endless) fx.push(`走完了被侵蝕的一稿：${inkNote(s, gainInk(s, R.ink))}`);
  const can = R && !s.endless && R.relicAt.includes(s.layer) ? shuffle(s, Object.keys(RELICS).filter(id => !RELICS[id].own && !s.relics.includes(id))).slice(0, 3) : [];
  if (can.length) return openRelics(s, can, { kind, rows, fx }, now);
  openPick(s, kind, now, rows, fx);
}
// 在幾件異物中選一件，全隊一起投票。then 是選完之後的成長一頁
function openRelics(s, ids, then, now) {
  openVote(s, { type: 'relics', n: '留在頁腳的東西', x: '這一稿比平常難走。翻頁之前，頁腳整齊地放着幾件東西，像是有人算好了你們會走到這裡。你們只拿得動一件。', then, o: ids.map(id => ({ t: `拿走「${RELICS[id].n}」`, d: RELICS[id].d, id })) }, now);
}
function takeRelic(s, o, now) {
  const r = RELICS[o.id], t = s.node.then; s.relics.push(o.id); if (r.mhp) for (const p of standing(s)) { p.hp += r.mhp; p.self += r.mself; } log(s, s.node.n, o.t);
  openPick(s, t.kind, now, t.rows, [...t.fx, `獲得異物「${r.n}」：${r.d}`]);
}
// 第五稿首領之後，各人同時決定自己的事，不經投票。時限是平時的兩倍；離線或逾時的由系統隨機代行
function openChoice(s, boss, now) {
  const offers = {}; for (const p of s.players) if (!p.ai) offers[p.id] = T_.endsOf(p);
  s.node = { type: 'pick', kind: 'choice', n: '你自己的事', offers, boss, ...(boss === 'duel' ? {} : { last: 1 }) }; setPhase(s, 'pick', now);
  s.xt = s.settings.timer;
}
function endChoice(s, now) {
  const boss = s.node.boss, auto = [];
  for (const p of s.players) if (!p.ai) { const of = s.node.offers[p.id] || ['a', 'b']; let i = s.ready[p.id]; if (!of[i]) { i = int(s, of.length); auto.push(p.id); } i = T_.endAt(of[i]); p.q = { ...p.q, e: i }; log(s, p.name, REASONS[taleOf(p).y].end.o[i].t); }
  s.next = { go: 'epilogue', boss }; showResult(s, { type: 'choice', n: '你自己的事', boss: boss === 'duel' ? null : boss, auto, fx: [], ...(boss === 'duel' ? {} : { last: 1 }) }, now); // 自己的決定自成一頁，之後才寫最後一行
}
// 這一局改過三次字：最後一行多一個寫法
function lastWord(s) { const x = s.bw || s.lastW; if (!((s.edT || 0) >= 3 || (s.bo || []).length) || !x) return []; const p = pick(s, cast(s).length ? cast(s) : s.players); return [{ t: BLANK_END.t, tend: 'r', ok: inkIn(fresh(s, 'bend', BLANK_END.x), x, p.name), okf: { end: OWN_END } }]; }
export const OWN_END = '自己的字';
// 收尾的第二步：寫下這本書的最後一行
function openLine(s, boss, now) {
  s.cors = []; openVote(s, { type: 'epilogue', last: 2, n: '最後一行', x: `${BOSSES[boss].n}停下來之後，這個故事便沒有人替它寫結尾了。筆就在你們手邊，最後一行由你們來寫。`, boss, o: [...BOSSES[boss].o.map(o => ({ ...o })), ...lastWord(s)] }, now); moreTime(s);
}
const moreTime = s => { if (s.phase === 'vote') s.xt = 30; }; // 一頁要讀兩段，多給半分鐘
// 收尾的第三步。done 是剛寫下的結局
function openCross(s, now, done) {
  if (done) return openVote(s, { type: 'cross', last: 3, n: `結局：${s.ending}`, chose: done.chose, how: done.how, x: `${done.x}\n\n結局已經寫下，誰也擦不掉。你們可以在這裡合上書。不過，封底後面還有一頁，沒有頁碼，也沒有寫過的痕跡。`, o: CROSS(s) }, now);
  openVote(s, { type: 'cross', n: '第五稿之後', x: s.endless ? '又一位守在頁尾的倒下了。書沒有變薄。' : `你們已經寫下結局「${s.ending}」。這次冒險可以在這裡圓滿結束。\n\n不過，封底後面還有一頁。那裡沒有頁碼，也沒有寫過的痕跡。`,
    o: CROSS(s) }, now);
}
const CROSS = s => [{ t: '合上書，結束冒險', d: `以結局「${s.ending}」結算。` }, { t: '翻到書外的下一頁', d: '進入無限冒險：愈走愈難，獎勵也愈多。每五稿有一位首領。每次選門時都可以離開；倒下也不會失去結局。', on: true }];
function openPick(s, kind, now, rows, fx) {
  const offers = {}; let kd = kind;
  if (kd === 'skill' && s.players.some(p => !p.ai && STARTERS.every(k => skillsOf(p).includes(k)))) kd = 'grow';
  for (const p of s.players) {
    const have = Object.keys(SLOTS).map(k => p[k]), sk = STARTERS.filter(k => !skillsOf(p).includes(k));
    offers[p.id] = kd === 'grow' ? KEYS.slice() : kd === 'skill' ? shuffle(s, sk).slice(0, 3) : gearOffer(s, have, gwOf(p, 'gear'), [p]);
  }
  const T = { grow: '寫下新的一筆', skill: '學會新的一句', equip: '有人留下的東西' }[kd];
  s.node = { type: 'pick', kind: kd, n: T, x: fresh(s, 'in-' + kd, INTRO[kd]), offers, rows: rows || null, ...(fx && fx.length ? { fx } : {}) };
  setPhase(s, 'pick', now); aiGain(s);
}
// 同行的角色先選好，讓大家在同一頁看見得到了甚麼，再說一句自己的話
function aiGain(s) {
  const nd = s.node; for (const p of s.players) { if (!p.ai) continue; const i = aiPick(s, p); takePick(s, p, i); (nd.ai = nd.ai || []).push({ id: p.id, x: gotLine(nd, p, i), ...sayGain(s, p, nd, i) }); }
}
const gotLine = (nd, p, i) => { const id = (nd.offers[p.id] || [])[i]; return !id ? '' : nd.kind === 'grow' ? `${STATS[id]} +5` : nd.kind === 'skill' ? `學會「${SKILLS[id].n}」` : `得到「${EQUIP[id].n}」`; };
function sayGain(s, p, nd, i) { const id = (nd.offers[p.id] || [])[i], G = GAIN_SAY[p.id]; return id && G && G[nd.kind] ? { t: fresh(s, `gain-${nd.kind}-${p.id}`, G[nd.kind]).replaceAll('{物}', () => (nd.kind === 'grow' ? STATS : nd.kind === 'skill' ? SKILLS : EQUIP)[id].n || STATS[id]) } : {}; }
// drop：學來的技能滿了，要放下哪一個
function takePick(s, p, i, drop) {
  const nd = s.node, id = (nd.offers[p.id] || [])[i]; if (!id || nd.kind === 'kept') return;
  if (nd.kind === 'grow') { const bh = maxHp(s, p), bs = maxSelf(s, p); grow(p, id, 5); if (!p.down) { p.hp += maxHp(s, p) - bh; p.self += maxSelf(s, p) - bs; } log(s, p.name, `${STATS[id]} +5`); }
  else if (nd.kind === 'skill') { const full = learnFull(p); if (full && !learned(p).includes(drop)) return; if (full) p.learn = p.learn.filter(k => k !== drop); p.learn.push(id); log(s, p.name, `學會「${SKILLS[id].n}」${full ? `，放下「${SKILLS[drop].n}」` : ''}`); }
  else { newGear(s, p, id); log(s, p.name, `裝備「${EQUIP[id].n}」`); }
}
function aiPick(s, p) {
  const nd = s.node, of = nd.offers[p.id];
  if (nd.kind === 'grow') return of.reduce((b, k, i) => (p.stats[k] > p.stats[of[b]] ? i : b), 0);
  if (nd.kind === 'skill') return learnFull(p) ? 9 : 0;
  const i = of.findIndex(id => !p[EQUIP[id].k]); return i < 0 ? 9 : i;
}
function endPick(s, now) {
  if (s.node.kind === 'choice') return endChoice(s, now); if (s.node.kind === 'node') return endNode(s, now); if (s.node.kind === 'kept') return endKept(s, now);
  const nd0 = s.node, got = s.players.filter(p => !p.ai).map(p => [p.id, gotLine(nd0, p, s.ready[p.id])]).filter(x => x[1]);
  if (!nd0.ai) for (const p of s.players) if (p.ai) takePick(s, p, aiPick(s, p)); // 更新前已經打開的一頁
  leavePick(s, now); if (got.length && humans(s).length > 1 && s.node !== nd0) s.node.gl = got; // 隊友選了甚麼，寫在下一頁下方
}
function leavePick(s, now) {
  if (s.next && s.next.go === 'bossIntro') {
    const left = shardsOf(s).length, e = errandNow(s), more = comeBack(s); s.shards = []; s.errand = null;
    if (e) more.end = { n: e.n, x: e.end }; // 託付沒有走到：一小段收尾，不算失敗
    if (finalReady(s)) { s.next = { go: 'choice', boss: 'duel' }; const x = [more.back, more.end && more.end.x, proj(s) && tell(s, RE.REPLAY.at.before)].filter(Boolean).join('\n\n'); return x ? showResult(s, { type: 'result', n: `${draftName(s.layer)}的盡頭`, x, fx: [] }, now) : advance(s, now); }
    const id = rnd(s) < proofChance(s) ? 'proof' : 'ever', b = BOSSES[id];
    for (const p of s.players) if (p.down) { p.down = false; led(s, 'fell', p); deed(s, p.id, { k: 'd', s: s.story }); p.hp = Math.ceil(maxHp(s, p) / 2); p.self = Math.ceil(maxSelf(s, p) / 2); } else { heal(s, p, 'hp', 3 + left); heal(s, p, 'self', 3 + left); }
    s.next = { go: 'boss', boss: id }; s.boss = id; s.bs = 1; // bs：由這一刻到下一稿，畫面都留在首領的場景
    return showResult(s, { type: 'boss', n: b.n, x: '', ...more, en: meetBoss(s, id), x2: `這裡是${draftName(s.layer)}的盡頭。${s.endless ? '' : '打敗守在這裡的首領，便會寫下結局。'}翻頁之前，全隊恢復 3 點生命與自我，倒下的人也會站起來。`, fx: left ? [`用剩的 ${left} 塊碎片補進書脊：全隊生命與自我再 +${left}`] : [] }, now);
  }
  advance(s, now);
}
// 看完一次重看之後，第一次回到外面。同時會收到下一張
function backSay(s) { const r = s.re; if (!r || r.on || r.b <= r.k) return ''; r.k = r.b; return tell(s, RE.REPLAY.back + '\n\n' + fresh(s, 'reagain', RE.AGAIN)); }
// 走過最後一幕之後，教學按同行的人換說話；判定、效果和規則說明不變。只有迴觀時照用原文
const tut = s => (s.plot && s.plot.d ? P.TUT[comp(s)] : null);
function openPrologue(s, k, now) { if (k === 2) return openPractice(s, now); const e = PROLOGUE[k], T = k && tut(s), d = T && T.door; openVote(s, { type: 'prologue', k, n: d ? d.n : e.n, x: d ? d.x : e.x, tip: e.tip, o: e.o.map((o, i) => ({ ...o, ...(d ? { t: d.o[i][0], ok: d.o[i][1], no: d.o[i][2] } : {}) })) }, now); if (!k && proj(s) && s.plot.g === 1) s.node.pre = tell(s, RE.REPLAY.at.start); }
// 改字練習：選了教學便必定遇到。借兩個字，不用墨，也不計入任何紀錄；離開這一頁便收回。走過這一頁，之後第一處改得到字的地方不再重複教
function openPractice(s, now) {
  const hg = ['hg', 'duo'].includes(comp(s)), T = PRACTICE[hg ? 'hg' : 'me']; s.taught = 1; s.words = [...PRACTICE.words];
  openVote(s, { type: 'prologue', k: 2, prac: 1, id: PRACTICE_ID, n: PRACTICE.n, x: T.x, edit: EDITS[PRACTICE_ID].at, teach: hg ? 'hg' : 'me', tip: PRACTICE.tip, o: T.o.map(([t, ok]) => ({ t, tend: '', ok, okf: {} })) }, now);
}
// 每局第一句
const ALONE_HI = [...P.HELLO_ALONE, ...HELLO_ALONE_NEW], ALONE_REST = [...P.REST_ALONE, ...REST_ALONE_NEW];
function hello(s) { const k = comp(s); return k === 'zt' ? fresh(s, 'hellozt', P.HELLO_ZT) : k === 'alone' ? fresh(s, 'helloal', ALONE_HI).replaceAll('{名字}', () => humans(s)[0].name) : k === 'duo' && rnd(s) < 0.6 ? fresh(s, 'hello2', P.HELLO_DUO) : fresh(s, 'hello', P.HELLO); }
const CLEAN_END = '此處無誤'; // 上一局以這個結局收場，下一局開頭會交代為甚麼又沒有記錄
export const cleanEnd = nd => !!nd && nd.type === 'end' && nd.win && nd.n === CLEAN_END;
function finish(s, win, now) {
  giveBack(s); TR.leave(s);
  const w = win || !!s.ending; s.node = { type: 'end', win: w, fell: !win, deep: s.endless ? s.layer : 0, n: w ? s.ending : '未完', boss: s.boss || null }; s.cors = [];
  if (win && !s.endless && s.ending === CLEAN_END && s.plot && hgHere(s)) { const q = s.plot, k = q.d ? 'ca' : 'cb', C = P.CLEAN[q.d ? 'after' : 'before']; s.node.clean = tell(s, q[k] ? fresh(s, 'clean', C.more) : C.first) + (q.d && mate(s) ? '\n\n' + fresh(s, 'cduo', P.CLEAN.duo) : ''); q[k] = 1; }
  if (!w) { const st = STORIES[s.story], lost = {}; for (const p of s.players) { const id = Object.keys(SLOTS).map(k => p[k]).find(id => id && fromHome(p, id)); if (id && st) lost[p.id] = gearLine(s, 'lost', p, id, { 故事: st.n }); } if (Object.keys(lost).length) s.node.lost = lost; }
  s.endAt = now; setPhase(s, 'end', now);
  log(s, w ? `結局：${s.ending}` : '冒險在此中斷', !win && w ? `倒在${draftName(s.layer)}` : null);
}
function begin(s, now) {
  for (const p of s.players) if (!p.ai && !okRoom(p)) { p.stats = convertPts(p.stats, POINTS.base + gwOf(p, 'bp')); s.base[p.id] = { ...p.stats }; } // 由舊版大廳帶過來的配點
  if (isSolo(s)) {
    const p = s.players[0], on = replaying(s), re = fitRe(p.re), go = activeRe(re), main = fitPlot(p.pl), q = on ? fitPlot(go ? re.p : {}) : { ...main, ...(main.rp ? { cz: 1 } : {}) }; delete s.settings.re;
    if (on) s.re = { on: 1, n0: re.n, n: go ? re.n : re.n + 1, b: re.b, k: re.k, main }; else if (re.n) s.re = re;
    s.plot = { ...q, g: q.g + 1, r: RUN() };
  }
  const pre = s.players.some(p => p.nx) && !(s.plot && s.plot.d && !s.plot.f) && fresh(s, 'cnext', P.CLEAN_NEXT); for (const p of s.players) { delete p.nx; delete p.pl; delete p.re; }
  setOut(s, now); if (pre) s.node.pre = pre + (s.node.pre ? '\n\n' + s.node.pre : '');
}
function setOut(s, now) {
  for (const c of companions(s)) s.players.push(outfit(s, makePlayer(c.id, c), c));
  if (isSolo(s)) s.blank = 1; else { const n = s.ink; s.purse = 1; s.ink = 0; for (const p of s.players) if (!p.ai) { p.ink = 0; p.blank = 1; } flow(s, n); for (const p of s.players) if (!p.ai) p.ink = Math.max(p.ink, EDIT_INK); } useKits(s); for (const p of s.players) if (gwOf(p, 'ink')) { if (s.purse) p.ink += gwOf(p, 'ink'); else s.ink += gwOf(p, 'ink'); } for (const p of s.players) { p.hp = maxHp(s, p); p.self = maxSelf(s, p); }
  { const p = s.players[0], n = aidOf(s, p); if (n) s.sg = [s.sg, TU.aid.replace('{數}', n)].filter(Boolean).join('\n\n'); }
  drawWords(s); drawDoors(s); s.born = now;
  s.next = { go: 'begin' };
  if (s.settings.intro === false) return advance(s, now);
  // 開場：各人只看見自己的一段，避開最近看過的入頁句
  for (const p of s.players) if (!p.ai) { const can = ENTER.map((_, i) => i).filter(i => !(p.op || []).includes(i)); p.q = { ...p.q, o: pick(s, can) }; }
  showResult(s, { type: 'open', n: '入頁之前', fx: [] }, now);
}

/* ---------- 舊存檔 ---------- */
// 已經出發的舊冒險補上兩個字；未出發的，走進第一扇門時照常得到
function startWords(s, layer = s.layer) { s.words = []; if (layer > 0) { giveWord(s); giveWord(s); } }
// 進行中的多人房：墨和空白的字改為每人一份。提出了的改字，由提出的人付
function toPurse(s) {
  split(s); const nd = s.node || {}, who = o => s.players.find(p => p.id === o.pid) || s.players.find(p => !p.ai && p.name === o.by) || s.players.find(p => !p.ai);
  for (const o of nd.o || []) if (o.word && !o.pid) o.pid = who(o).id;
  if (nd.type === 'shop' && nd.x) nd.x = nd.x.replace(/墨滴由全隊共用，[^。]*。/, SHOP_OURS);
}
// 進行中的冒險：未表決的改字換成新的寫法；想起的記號拿走；未用過的經歷照樣可以用，之後的門重新抽
function toNote(s) {
  const nd = s.node; if (nd && s.phase === 'vote' && nd.o) { for (const o of nd.o) { delete o.rem; if (o.word && !o.pid) o.pid = (s.players.find(p => !p.ai && p.name === o.by) || s.players.find(p => !p.ai)).id; if (o.word && o.word !== BLANK) { delete o.ok; delete o.okf; } } }
  if (s.phase === 'lobby') for (const p of s.players) { const g = roomBag(p.kit, p.kp); delete p.kit; delete p.kp; Object.assign(p, g); } delete s.recN;
  if (s.layer && s.phase !== 'end' && !s.kd) drawDoors(s); delete s.kd;
}
// v0.51 或以前，改字的提議是選項之一：改為獨立的提議，原本同意的人照樣算附議，其餘的票不變
function toAsk(s) {
  const nd = s.node, i = nd.o.findIndex(o => o.word), o = nd.o[i], p = s.players.find(p => p.id === o.pid) || s.players.find(p => !p.ai && p.name === o.by); nd.o = nd.o.filter(o => !o.word); turned(nd);
  if (p && !p.away && nd.edit && !shut(nd)) { nd.askN = 1; nd.ask = { w: o.word, ...(o.word === BLANK ? { tx: o.tx } : {}), by: p.id, yes: { [p.id]: 1 }, no: {}, n: 1 }; for (const id in s.votes) if (s.votes[id] === i) nd.ask.yes[id] = 1; }
  for (const id in s.votes) if (s.votes[id] >= nd.o.length) delete s.votes[id];
}
// 第一版（沒有 ver）轉為第二版。角色、裝備、異物、墨滴和層數保留，從當層開頭的門重新出發；已打敗首領的，直接回到最後一行。
export function upgrade(old, now) {
  if (!old || !Array.isArray(old.players)) return null;
  if (old.ver === VER) return old;
  if (old.ver >= 2 && old.ver < VER) { // 第二版起格式相容，欠缺的欄位在使用時才補
    const s = { ...structuredClone(old), ver: VER, v: (old.v || 0) + 1 };
    if (!s.words) startWords(s);
    if (!Array.isArray(s.shards)) s.shards = []; // v0.20 或以前：手上沒有碎片
    if (old.ver < 12) { for (const p of s.players) if (p.id === HG.id) outfit(s, p); clampAll(s); } // v0.23 或以前的迴觀：換上專屬特質和裝備
    if (old.ver < VER_ACTS) { startActs(s); s.oldL = s.layer; } // 走到一半的一稿照舊規則走完
    if (old.ver < VER_GAP) { s.oldA = s.layer; if (s.phase !== 'lobby' && s.phase !== 'end') s.blank = 1; delete s.side; } // 走到一半的一稿照舊走三幕；空白的字補一個
    if (old.ver < VER_PURSE && s.code !== SOLO && s.phase !== 'lobby') toPurse(s);
    if (old.ver < VER_NOTE) toNote(s);
    if (old.ver < 30 && s.phase === 'combat') s.acts = {}; // v0.47 或以前是一選便出手，現在選齊才出手
    if (old.ver < 32 && s.phase !== 'lobby') s.oldE = 1;
    if (old.ver < 33 && s.phase !== 'lobby' && !s.oldE) s.oldE = 2;
    if (old.ver < 34 && s.phase === 'vote' && s.node && (s.node.o || []).some(o => o.word)) toAsk(s);
    if (old.ver < 33 && s.layer) { s.oldB = s.layer; delete s.fled; } // 走到一半的一稿照舊的幕數走完
    if (old.ver < 31) { s.led = []; if (s.layer) s.ledO = 1; for (const p of s.players) if (p.q && p.q.gd) p.q.gl = 1; } // v0.48 或以前沒有一路上的紀錄，之後做的事照樣會提
    if (old.ver < 37) for (const p of s.players) if (p.kit && p.kit.k === 'keep') { const { v, w } = p.kit; p.kp = { v, ...(w ? { w } : {}) }; p.kit = { k: 'empty' }; } // v0.54 或以前，紀念品和裝備共用一格
    for (const p of s.players) if (p.look && !p.ai) p.look = fitLook(p.look); // 髮長和髮型轉為新的分類；已轉換的不會再變，所以不看版本號
    return s;
  }
  if (old.ver !== undefined) return null;
  const o = structuredClone(old), s = newRoom({ code: o.code, seed: o.rng, host: o.host, settings: o.settings, now: o.born });
  for (const k of ['v', 'pid', 'ink', 'used', 'notes', 'tend', 'stats', 'ending', 'boss']) if (o[k] !== undefined) s[k] = o[k];
  s.relics = (o.relics || []).filter(id => RELICS[id]); s.seen = (o.seen || []).filter(id => STORIES[id]);
  // 舊版能力總和是 250，新版是 200：起始能力按上限縮，途中升過的部分照比例保留
  const old01 = v => Math.max(STAT_MIN, Math.min(STAT_CAP, Math.round(v * OLD_SUM / 250 / 5) * 5));
  s.players = o.players.map(p => {
    const hg = p.id === HG.id, q = makePlayer(p.id, { ...p, stats: o.phase === 'lobby' ? fitStats(p.stats) : Object.fromEntries(KEYS.map(k => [k, old01(p.stats[k])])), skill: hg ? HG.skill : 'read' });
    Object.assign(q, { away: !!p.away, down: !!p.down, scar: p.scar || 0, saved: !!p.saved });
    for (let id of [p.hand, p.wear]) if ((id = { scale: 'bone', gown: 'veil' }[id] || id) && EQUIP[id]) q[EQUIP[id].k] = id;
    return q;
  });
  for (const p of s.players) if (p.id === HG.id) outfit(s, p);
  for (const p of s.players) if (!p.down) { const w = o.players.find(x => x.id === p.id); p.hp = Math.max(1, Math.min(maxHp(s, p), w.hp + 2)); p.self = Math.max(1, Math.min(maxSelf(s, p), w.self + 2)); }
  s.base = {}; for (const p of s.players) s.base[p.id] = fitStats((o.base && o.base[p.id]) || p.stats);
  now = now || o.now || 0; s.v++;
  if (o.phase === 'lobby') return s;
  s.oldE = 1; startWords(s, o.layer);
  if (o.phase === 'end') { s.layer = o.layer; s.node = { ...o.node, fell: false, deep: 0 }; setPhase(s, 'end', now); if (s.code !== SOLO) toPurse(s); return s; }
  const nx = o.next || {}, nd = o.node || {};
  s.layer = o.layer; s.story = o.story; s.mut = o.mut;
  if (o.ending && nx.go === 'win') { s.next = { go: 'cross' }; advance(s, now); }
  else if (nd.type === 'epilogue' || nx.go === 'epilogue') { s.next = { go: 'epilogue', boss: nd.boss && BOSSES[nd.boss] ? nd.boss : nx.boss }; advance(s, now); }
  else if (nx.go === 'lose' || !standing(s).length) finish(s, false, now);
  else if (!o.layer) { if (s.settings.tutorial) openPrologue(s, 0, now); else openDoor(s, now); }
  else { s.layer = o.layer - 1; s.seen = s.seen.filter(k => k !== o.story); if (nx.go !== 'door') s.used = s.used.filter(id => !EVENTS.some(e => e.id === id && e.s === o.story)); else s.layer = Math.min(LAYERS - 1, o.layer); openDoor(s, now); }
  if (s.code !== SOLO && !s.purse) toPurse(s);
  log(s, '舊冊新裝', '這段冒險由舊版帶過來，從翻頁之處繼續');
  return s;
}

/* ---------- 入口 ---------- */
// 同一次按鍵只算一次：每次打開對話框都有新的記號
const again2 = (p, a) => { const k = typeof a.key === 'string' ? a.key.slice(0, 16) : ''; if (!k) return false; if (p.gk === k) return true; p.gk = k; return false; };
const canSell = (s, g) => !(g.k === 'shard' && !canShard(s)) && !(g.k === 'word' && (s.words.length >= BAG_MAX || s.words.includes(g.id)));
const goodName = g => (g.k === 'heal' ? '熱湯' : g.k === 'shard' ? `「${MOTIFS[g.id].n}」的碎片` : g.k === 'word' ? `「${g.id}」字` : `「${(g.k === 'equip' ? EQUIP : RELICS)[g.id].n}」`);
function sell(s, me, g) {
  const many = Object.keys(g.pool || {}).length > 1; for (const [id, n] of Object.entries(g.pool || {})) T_.spend(s.players.find(p => p.id === id), n); g.sold = many ? '大家' : me.name; delete g.pool;
  if (g.k === 'shard') gainShard(s, g.id, []); else if (g.k === 'word') s.words.push(g.id); else if (g.k === 'equip') newGear(s, me, g.id); else if (g.k === 'relic') { s.relics.push(g.id); const r = RELICS[g.id]; if (r.mhp) for (const p of standing(s)) { p.hp += r.mhp; p.self += r.mself; } } else for (const p of standing(s)) { heal(s, p, 'hp', 3); heal(s, p, 'self', 3); }
  if (many) tellAll(s, POOL_OK, 'pool', { 貨: goodName(g) }); log(s, many ? '一起湊墨' : me.name, `買下${g.k === 'shard' ? '一塊' : g.k === 'word' ? '一個' : ''}${goodName(g)}`);
}
// 自己付錢買的價錢：各人的折扣只對自己有效。已經有人湊了墨的，照原價付清餘數
export function priceOf(s, p, g) { if (g.pool && Object.keys(g.pool).length) return lacks(g); const off = (g.k === 'heal' ? gwOf(p, 'salve') : 0) + (p && !p.gwC ? gwOf(p, 'cheap') : 0); const c = p && setOn(p, 'raksha', 3) ? Math.ceil(g.cost * (1 - SX.cheap)) : g.cost; return off || c < g.cost ? Math.max(1, c - off) : g.cost; }
// 賒帳：只限自己付錢的貨品
export const tabOf = (s, p, g) => (s.purse && g.k !== 'equip' ? 0 : TR.credit(s, p));
// 重抽岔路：只有歇腳和攤檔可以互換，其他路和跨頁的選項不變。必須經過營火、或者沒有可以換的路時不出現
export function canRepath(s) { const nd = s.node; return s.phase === 'vote' && nd.type === 'path' && !nd.to && !!teamGw(s, 'path') && acting(s) && nd.o.filter(o => o.to === 'rest' || o.to === 'shop').length === 1 && !nd.o.some(o => o.to === 'node') && !(s.layer === 4 && !s.endless && !s.fireN); }
export const swapWords = s => (s.words || []).filter(w => w !== BLANK);
export const canReword = s => s.phase === 'result' && s.node.type === 'layer' && s.layer === 1 && !!s.node.words && !!teamGw(s, 'word');
const allIn = (s, map, list) => list.length > 0 && list.every(p => map[p.id] !== undefined);
function maybeResolve(s, now, gone) {
  if (s.phase === 'vote') settleAsk(s, now, gone);
  if (s.phase === 'vote' && allIn(s, s.votes, voters(s))) {
    if (!s.node.ask) return resolveVote(s, now);
    if (!s.node.ask.z) { s.node.ask.z = 1; s.deadline = Math.min(s.deadline || Infinity, now + ASK_MS); } // 人人都選好了，提議仍未有結果：最多再等 20 秒
  }
  else if (s.phase === 'combat' && humans(s).length) stepCombat(s, now);
  else if (s.phase === 'pick' && allIn(s, s.ready, humans(s))) endPick(s, now);
  else if ((s.phase === 'result' || s.phase === 'shop') && allIn(s, s.ready, humans(s))) advance(s, now);
}
// 有些紀念品只可在單人冒險帶，有些只可在多人帶
const kitHere = (s, p) => { if (p.kp && !keepOk(p.kp.v, isSolo(s))) delete p.kp; return p; };
export function reduce(old, a) {
  if (!old) return null;
  if (a.pid !== undefined && a.pid !== old.pid) return null;
  if (old.ver !== VER) return null;
  const s = structuredClone(old), now = a.now || 0, me = s.players.find(p => p.id === a.id);
  s.now = now;
  // 同一帳號在兩處開啟：座位只聽最後接手的一處（tab），另一處的操作無效
  const tab = typeof a.tab === 'string' ? a.tab.slice(0, 16) : ''; if (me && me.tab && tab && tab !== me.tab && a.type !== 'join' && a.type !== 'seat') return null;
  switch (a.type) {
    case 'lore': if (!isNew(s) || !LR.act(s, me, a)) return null; break; // 故事裡各人自己的小動作，不算投票
    case 'seat': if (!me || !tab || (me.tab === tab && !me.away)) return null; me.tab = tab; me.away = false; reArm(s); break;
    case 'join': {
      if (me) { if (s.phase === 'lobby' && a.char && okRoom(a.char)) s.players[s.players.indexOf(me)] = kitHere(s, makePlayer(a.id, { ...a.char, ai: false })); else if (me.away || (tab && me.tab !== tab)) me.away = false; else return null; if (tab) s.players.find(p => p.id === a.id).tab = tab; break; }
      if (s.phase !== 'lobby' || s.players.length >= PARTY_MAX || !a.char || !okRoom(a.char)) return null;
      s.players.push(kitHere(s, makePlayer(a.id, { ...a.char, ai: false, persona: PERSONAS[a.char.persona] ? a.char.persona : 'calm' }))); if (tab) s.players[s.players.length - 1].tab = tab; break;
    }
    case 'leave': {
      if (!me) return null;
      if (s.phase === 'lobby') s.players = s.players.filter(p => p !== me); else { letGo(s, me); me.away = true; const rest = humans(s); if (s.purse && rest.length) { const n = me.ink || 0; me.ink = 0; share(s, n, rest); } }
      if (s.host === a.id) { const h = s.players.find(p => !p.ai && !p.away && p.id !== a.id); if (h) s.host = h.id; }
      maybeResolve(s, now, true); break;
    }
    case 'away': { // 由在線的人回報誰斷線、誰回來
      const t = s.players.find(p => p.id === a.who); if (!t || t.ai || t.away === a.val || s.phase === 'lobby') return null;
      if (a.val) letGo(s, t); t.away = a.val;
      if (a.val && s.host === t.id) { const h = humans(s)[0]; if (h) s.host = h.id; }
      if (a.val) { if (humans(s).length < 2) { s.deadline = 0; delete s.hush; } maybeResolve(s, now, true); } else reArm(s);
      if (a.val && !s.deadline && timed(s) && !chosen(s) && !s.hush) armTimer(s);
      break;
    }
    case 'settings': { if (a.id !== s.host || s.phase !== 'lobby') return null; const t = a.set || {};
      if (DIFFS[t.diff]) s.settings.diff = t.diff; if ([0, 30, 60, 90].includes(t.timer)) s.settings.timer = t.timer;
      if (typeof t.re === 'boolean' && canRe(s)) { s.settings.re = t.re; if (!activeRe(s.players[0].re)) s.settings.tutorial = t.re; } if (typeof t.pj === 'boolean') s.settings.pj = t.pj;
      if (canPick(s)) for (const k of ['hg', 'mate']) if (typeof t[k] === 'boolean') s.settings[k] = t[k];
      for (const k of ['tutorial', 'guide', 'intro']) if (typeof t[k] === 'boolean') s.settings[k] = t[k]; break; }
    case 'start': if (a.id !== s.host || s.phase !== 'lobby' || !s.players.length) return null; begin(s, now); break;
    case 'vote': if (s.phase !== 'vote' || !me || !(a.i >= 0 && a.i < s.node.o.length) || (s.node.type === 'slip' && !voters(s).includes(me)) || WP.hidden(s.node, a.i) || s.votes[a.id] === a.i || (a.ep !== undefined && a.ep !== (s.node.ep || 0))) return null; s.votes[a.id] = a.i; kick(s); maybeResolve(s, now); break;
    case 'word': { // 提出改字。有人已經提出同一個寫法，便當作附議；單人立即改
      const nd = s.node, own = a.w === BLANK, tx = own ? okBlank(a.tx) : ''; if (s.phase !== 'vote' || !me || !nd.edit || shut(nd) || (!own && tried(nd, a.w)) || !(own ? tx && blankAt(nd) : canWord(s, nd.id, a.w))) return null;
      if (nd.ask) { if (nd.ask.w !== a.w || (own && nd.ask.tx !== tx) || nd.ask.yes[a.id]) return null; delete nd.ask.no[a.id]; nd.ask.yes[a.id] = 1; maybeResolve(s, now); break; }
      if (!canEdit(s, a.w, me) || naySaid(nd, a.id, a.w, tx)) return null; openAsk(s, me, a.w, tx, now); maybeResolve(s, now); break;
    }
    case 'mend': if (!me || !WP.canMend(s, me)) return null; WP.mend(s, me); break; // 缺頁：付出自我，看清楚被撕走的一行
    case 'bold': { // 描粗這一行：說好，或者收回。輪到自己擲骰時才付墨
      const nd = s.node, on = !!a.on; if (!me || me.down || !canBold(s) || !!(nd.bo || {})[a.id] === on || (on && (inkOf(s, me) < BOLD_INK || !nd.o.some(o => o.st && bestActor(s, o) === me)))) return null;
      nd.bo = { ...nd.bo }; if (on) nd.bo[a.id] = 1; else delete nd.bo[a.id]; break;
    }
    case 'ask': { // 附議、不附議；提出的人按不附議便是收回。n 是第幾個提議，舊畫面按下的不算數
      const q = s.phase === 'vote' && s.node.ask; if (!q || !me || !voters(s).includes(me) || a.n !== q.n) return null; const k = a.yes ? 'yes' : 'no'; if (q[k][a.id]) return null;
      if (q.by === a.id) delete s.node.ask; else { delete q.yes[a.id]; delete q.no[a.id]; q[k][a.id] = 1; } maybeResolve(s, now); break;
    }
    case 'eat': { // 只影響自己，不算投票
      const nd = s.node; if (s.phase !== 'vote' || !me || me.down || !nd.eat || nd.ate[a.id]) return null; const c = s.rl.ate || (s.rl.ate = {});
      c[a.id] = (c[a.id] || 0) + 1; { const d = heal(s, me, 'hp', EAT_HP); const up = !d && !(s.rl.pl || {})[a.id]; if (up) { s.rl.pl = { ...s.rl.pl, [a.id]: 1 }; me.plump = (me.plump || 0) + 1; me.hp++; } nd.ate[a.id] = { x: fresh(s, 'candy-ate', RULE.candy.ate), d, ...(up ? { up: 1 } : {}) }; } break;
    }
    case 'use': if (s.phase !== 'vote' || !me || !s.node.rc || !useRec(s, me, a.x, !!a.on)) return null; break; // 帶着的經歷：用上，或者這次先不用
    case 'show': { const nd = s.node; if (s.phase !== 'vote' || !me || !nd.view) return null; const w = a.who === HG.id ? HG.id : a.id; if (!nd.view[w] || nd.shown[w]) return null; nd.shown[w] = true; break; }
    case 'strike': if (!me || !canStrike(s, me) || !s.words.includes(a.w) || (a.rd !== undefined && (a.rd !== s.node.round || a.n !== s.node.atk.n))) return null; strike(s, me, a.w); break;
    case 'act': {
      if (s.phase !== 'combat' || !me || (s.acts[a.id] === a.act && (a.act !== 'guidetune' || ((s.node.tt || {})[a.id] || 'foe') === (a.to || 'foe')))) return null; const nd = s.node;
      if (me.down) { if (a.act !== 'whisper') return null; s.acts[a.id] = 'whisper'; kick(s); nd.whisper = (nd.whisper || 0) + 1; feed(s, { note: `${me.name}低語：隊友的成功率 +5` }); maybeResolve(s, now); break; }
      if (!group(s).includes(me)) return null;
      if (a.act === 'flee') { if (nd.boss || nd.id === 'typo') return null; } else if (TR.forced(s, me) && a.act !== TR.forced(s, me)) return null; else if (a.act === 'call') { if (!canCall(s)) return null; } else if (a.act === 'still') { if (!TR.canRest(s, me)) return null; } else if (!skillsOf(me).includes(a.act) || (me.cd[a.act] || 0) > nd.round) return null;
      if (a.act === 'guidetune') nd.tt = { ...nd.tt, [a.id]: s.players.some(p => p.id === a.to && !p.down) ? a.to : 'foe' }; s.acts[a.id] = a.act; kick(s); stepCombat(s, now); // 先記下選了甚麼，選齊才出手；未選齊之前可以改
      break;
    }
    case 'tell': { if (!me || !canTell(s)) return null; const q = s.plot, i = doing(s); if (i < CH_N) { q.c = q.e = i + 1; bit(s, s.node, 'end', CH[i].end); } else { q.r.tl = s.pid; step(s, 'tell', s.node); } break; }
    case 'pick': if (s.phase !== 'pick' || !me || s.ready[a.id] !== undefined || (s.node.kind === 'kept' && !(Number.isInteger(a.i) && a.i >= 0 && a.i < 32)) || (s.node.kind === 'choice' && !(s.node.offers[a.id] || [])[a.i])) return null; if (s.node.kind === 'skill' && s.node.offers[me.id][a.i] && learnFull(me) && !learned(me).includes(a.drop)) return null; if (s.node.kind !== 'choice') takePick(s, me, a.i, a.drop); s.ready[a.id] = a.i; kick(s); maybeResolve(s, now); break;
    case 'repath': { const nd = s.node; if (!me || a.id !== s.host || !canRepath(s)) return null; s.gwP = (s.gwP || 0) + 1; const was = nd.o.find(o => o.to === 'rest' || o.to === 'shop').to, lp = nd.o.find(o => o.leap); log(s, nd.n, TU.path); openPath(s, now, false, was); if (lp && !s.node.o.some(o => o.leap)) s.node.o.push(lp); for (const k of ['seep', 'see', 'pre']) { if (nd[k]) s.node[k] = nd[k]; else delete s.node[k]; } s.node.x = nd.x; break; }
    case 'reword': { if (!me || !canReword(s) || !swapWords(s).includes(a.w)) return null; const i = s.words.indexOf(a.w), w = pick(s, wordsOf(s).filter(x => !s.words.includes(x) && !(s.gwX || []).includes(x))); s.gwW = (s.gwW || 0) + 1; s.gwX = [...(s.gwX || []), a.w]; s.words[i] = w; const g = s.node.words.find(g => g.w === a.w); if (g) { g.w = w; g.x = fresh(s, 'got', GOT).replace('{字}', w); } log(s, me.name, `把「${a.w}」換成「${w}」`); break; }
    case 'buy': { // 多人時，裝備用自己的墨；全隊用得着的，買的人付清碟子裡還欠的數目
      if (s.phase !== 'shop' || !me) return null; const g = s.node.goods[a.i]; const c = g && priceOf(s, me, g); if (!g || g.sold || !canSell(s, g) || inkOf(s, me) + tabOf(s, me, g) < c) return null;
      if (s.purse && g.k !== 'equip' && c === lacks(g)) { putIn(s, me, g, c); sell(s, me, g); } else { const k = Math.min(c, inkOf(s, me)); payInk(s, me, k); T_.spend(me, k); if (k < c) { TR.onTab(s, me, c - k); (s.node.bits = s.node.bits || []).push({ k: 'sign', x: fireX(s, 'piper2', me) + `\n\n（賒帳 ${c - k} 滴，之後得到的墨先用來還）` }); } sell(s, me, g); } me.gwC = 1; break;
    }
    case 'pool': { // 湊墨。夠數便自動買下；n 是 0 即是取回自己那一份
      if (s.phase !== 'shop' || !me || !s.purse || again2(me, a)) return null; const g = s.node.goods[a.i]; if (!g || g.sold || g.k === 'equip' || !Number.isInteger(a.n) || a.n < 0) return null;
      if (!a.n) { const n = (g.pool || {})[me.id]; if (!n) return null; me.ink += n; delete g.pool[me.id]; if (!Object.keys(g.pool).length) delete g.pool; break; }
      if (!canSell(s, g) || a.n > lacks(g) || a.n > inkOf(s, me)) return null; putIn(s, me, g, a.n); if (!lacks(g)) sell(s, me, g); break;
    }
    case 'give': { // 送墨：隨時可以，立即收到
      const t = s.players.find(p => p.id === a.to); if (!canGive(s, me, t, a.n) || again2(me, a)) return null; me.ink -= a.n; t.ink = (t.ink || 0) + a.n;
      tellAll(s, GIVE_INK, 'ink', { 甲: me.name, 乙: t.name, 數: a.n }); log(s, me.name, `分了 ${a.n} 滴墨給${t.name}`); break;
    }
    case 'offer': { const t = s.players.find(p => p.id === a.to); if (!canOffer(s, me, t, a.k, a.old)) return null; const k = a.old ? me.old.k : a.k; s.offer = { from: me.id, to: t.id, k, g: a.old ? me.old.id : me[k], h: t[k] || null, pid: s.pid, ...(a.old ? { old: 1 } : {}) }; break; }
    case 'take': if (!me || !s.offer || s.offer.to !== a.id || s.offer.g !== a.g || !offerOk(s)) return null; takeOffer(s, !!a.yes); break;
    case 'unoffer': if (!me || !s.offer || s.offer.from !== a.id) return null; dropOffer(s); break;
    case 'melt': if (!me || !me.old) return null; melt(s, me); break;
    case 'node': if (!me || !nodeAct(s, me, a, now)) return null; break;
    case 'own': { // 個人任務的一段：各自選，不經投票
      const m = s.phase === 'result' && me && s.node.my && s.node.my[a.id]; if (!m || m.r !== undefined || s.ready[a.id] || (a.i !== 0 && a.i !== 1)) return null; takeOwn(s, me, a.i); break;
    }
    case 'ready': {
      if (!['result', 'shop'].includes(s.phase) || !me || s.ready[a.id]) return null; s.ready[a.id] = 1;
      if (!s.deadline && s.settings.timer && humans(s).length > 1) s.deadline = now + (s.node.my ? 90000 : ['open', 'choice', 'layer'].includes(s.node.type) ? 60000 : 35000);
      maybeResolve(s, now); break;
    }
    case 'timeout':
      if (!s.deadline && s.hush && now >= s.hush) { kick(s); break; }
      if (!s.deadline || now < s.deadline) return null;
      if (s.phase === 'vote') { delete s.node.ask; resolveVote(s, now); } else if (s.phase === 'combat') stepCombat(s, now, true); else if (s.phase === 'pick') endPick(s, now); else if (s.phase === 'result' || s.phase === 'shop') advance(s, now); else return null;
      break;
    case 'again': { if (a.id !== s.host || s.phase !== 'end') return null;
      const n = newRoom({ code: s.code, seed: (s.rng ^ now) | 0, host: s.host, settings: s.settings, now }); n.settings.tutorial = false; n.settings.intro = false;
      n.players = s.players.filter(p => !p.ai && !p.away).map(p => makePlayer(p.id, { ...p, kit: p.kit && p.kit.k === 'back' ? null : p.kit, known: [...(p.known || []), ...s.notes], ed: { ...p.ed, ...s.done }, nx: cleanEnd(s.node), lb: s.boss || p.lb, pl: mainPlot(s), re: reOf(s), stats: (a.chars && a.chars[p.id]) || s.base[p.id] })); for (const p of n.players) { const w = s.players.find(q => q.id === p.id); if (w.tab) p.tab = w.tab; } n.base = s.base; n.v = s.v; n.pid = s.pid + 1; n.v++; return n; }
    default: return null;
  }
  for (const p of s.players) if (p.q && p.q.gd && !p.q.gl) { p.q.gl = 1; led(s, 'task', p); } // 剛做到答應自己的一件事
  if (s.offer && !offerOk(s)) dropOffer(s);
  if (s.phase === 'combat' && humans(s).length && !awaited(s).length) stepCombat(s, now); // 重連的人比敵人慢，而其他人都倒下了：這一組沒有人可以等，直接往下走
  if (s.phase === 'lobby') { s.base = {}; for (const p of s.players) s.base[p.id] = { ...p.stats }; }
  TR.sweep(s); s.v++;
  return s;
}
const WP = warp({ isNew, fresh, pick, rnd, humans, standing, inkOf, payInk, gainInk, inkNote, heal, hurt, maxSelf, openVote, openCombat, showResult, apply, hasCor, count: actCount, canShard, motifFor, checkWipe });
export const warpOf = WP;
const TR = taleRules({ isNew, fresh, pick, rnd, humans, standing, cast, inkHere, inkOf, gainInk, ownInk, inkNote, heal, hurt, maxHp, maxSelf, clampAll, wear, isForged, fromHome, onLoan, setOn, geared, mem, note, fire, feed, habitLine, calmed1, openVote, showResult, checkWipe, worth: OLD_WORTH, setName });
export const talesOf = TR;
const LR = lore({ seen, fresh, pick, ruleOf, humans, standing, inkOf, payInk, ownInk, gainInk, inkNote, gainRelic, heal, grow, maxSelf, clampAll, openCombat, openVote, showResult, acts: s => actsOf(s).acts, spend: T_.spend });
export { OLD_WORTH };
