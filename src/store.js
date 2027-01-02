// 局外資料：角色、收集到的頁邊註、結局。先存在瀏覽器，登入後再同步到雲端。
import { okPts } from './tree.js';
import { validStats, fitStats, fitLines, fitEdits, fitFacts, BIO_MAX } from './engine.js';
import { STARTERS, PLAYABLE, PERSONAS } from './content.js';
import { LOOK_KEYS, fitLook } from './looks.js';
import { fitPlot, maxPlot, REP_KEEP } from './plot.js';
import { fitMt, joinMt } from './multi.js';
import { fitRe, joinRe } from './replay.js';
import { fitCoda } from './acts.js';
import { clean, fitTale, WORLDS, REASONS } from './tales.js'; import { QUEST } from './quest.js';
import { fitTl, joinTl, oldTl } from './annals.js';
import { fitEn, joinEn } from './ends.js'; import { fitGrow, joinGrow } from './shelf.js';
import { fitFt, joinFt, fitFl } from './feats.js';
import { fitSt, joinSt } from './tally.js'; import { fitNt, joinNt } from './more.js'; import { WORDS } from './words.js';
import { fitRep, joinRep, fitBooks, fitTodo, fitPacks, oldPages, joinBooks, fitPast, fitBack, fitTake, takeKeeps, fitTook, convert, firstTime } from './book.js';
const union = (a, b) => [...new Set([...a, ...b])];
const KEY = 'slop.meta';
const blank = () => ({ rs: 0, bn: Date.now(), chars: [], cur: null, notes: [], ends: [], runs: 0, wins: 0, hg: 0, best: 0, items: [], keeps: [], opened: [], ops: [], edits: {}, gone: [], plot: {}, nx: 0, coda: {}, books: {}, todo: [], kit: {}, old: 0, oldT: 0, oldTo: '', team: 3, mt: {}, po: {}, pz: 0, tl: {}, ft: {}, fl: [], pre: {}, past: {}, back: { v: '', t: 0, r: '' }, take: [], took: [], armOk: 0, armT: 0, pn: 0, en: {}, lb: '', grow: {}, sk: 0, hd: 0, rep: {}, st: fitSt(), nt: fitNt(), wd: [], va: [] }); // rs 是整份資料上一次清空或還原的時間，bn 是這份資料由甚麼時候開始（0：以前的資料）。pz 是上一次重置單人劇情的時間，po 是重置之前讀過的進度，只供收藏顯示。tl 走過的故事、ft 成就、fl 成就用的記號、pre 上次出發的選擇、va 見過哪些寫法（有多款的幕，最近的排在最後）
const obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
// 這個版本不認識的選項（由較新版本的頁面存下）：暫時用預設值顯示，原值收在 later，等認識的版本讀到時還原
const PICKS = { trait: [k => PLAYABLE.includes(k), 'scribe'], persona: [k => own(PERSONAS, k), 'calm'], skill: [k => STARTERS.includes(k), 'read'], w: [k => own(WORLDS, k), 'own'], y: [k => own(REASONS, k), 'stray'] };
// 整理一位角色：舊版能力總和縮到新的上限，補上欠缺的欄位；完全讀不懂的不要
export function fixChar(c) {
  if (!c || typeof c !== 'object' || typeof c.id !== 'string' || !c.id) return null;
  const old = obj(c.tale), later = { ...obj(c.later) }, now = {};
  for (const [k, [knows, base]] of Object.entries(PICKS)) {
    const v = k in c && k.length > 1 ? c[k] : old[k];
    if (typeof v === 'string' && v && !knows(v)) later[k] = v;
    now[k] = knows(v) ? v : base;
    if (k in later) { if (now[k] !== base) delete later[k]; else if (knows(later[k])) { now[k] = later[k]; delete later[k]; } }
  }
  // 原因的選填題：選項跟着原因走，所以要等原因確定才查得到
  const has = a => a === 'own' || a === 'none' || own(QUEST[now.y].q.o, a); let a = typeof old.a === 'string' ? old.a : ''; if (a && !has(a)) later.a = a; else if (a) delete later.a; else if (later.a && !later.y && has(later.a)) { a = later.a; delete later.a; }
  const o = { ...c, name: typeof c.name === 'string' && c.name ? c.name : '無名氏', bio: clean(c.bio, BIO_MAX), facts: fitFacts(c.facts), look: { ...Object.fromEntries(Object.entries(obj(c.look)).filter(([k]) => !LOOK_KEYS.includes(k) && k !== 'len' && k !== 'style')), ...fitLook(c.look) }, stats: validStats(c.stats) ? c.stats : fitStats(obj(c.stats)), trait: now.trait, persona: now.persona, skill: now.skill, lines: fitLines(c.lines), tale: { ...old, ...fitTale({ ...old, w: now.w, y: now.y, a }) } };
  if (!okPts(o.pts)) delete o.pts; // 配點讀不懂的，由 stats 再換算
  if (Object.keys(later).length) o.later = later; else delete o.later;
  return o;
}
// 整理整份資料：格式不對的欄位用預設值，不認識的欄位原樣保留
// hd：用重讀或異讀寫下過結局，才可以選異讀。以前沒有這個記號的，寫下過結局便當作走過
function tidy(x) { const o = { ...blank(), ...obj(x) }; if (!Object.hasOwn(obj(x), 'bn')) o.bn = 0; if (!Object.hasOwn(obj(x), 'hd')) o.hd = o.wins > 0 || (Array.isArray(o.fl) && o.fl.includes('hard')) ? 1 : 0; const first = !Object.hasOwn(obj(x), 'books'); for (const [k, v] of Object.entries(blank())) if (Array.isArray(v) ? !Array.isArray(o[k]) : typeof v === 'number' && !Number.isFinite(o[k])) o[k] = v; o.chars = o.chars.map(fixChar).filter(Boolean); o.edits = { ...obj(o.edits), ...fitEdits(o.edits) }; o.plot = { ...obj(o.plot), ...fitPlot(o.plot), ...(obj(o.plot).re ? { re: fitRe(o.plot.re) } : {}) }; o.coda = { ...obj(o.coda), ...fitCoda(o.coda) }; o.mt = { ...obj(o.mt), ...fitMt(o.mt) }; o.po = fitPlot(o.po); o.en = fitEn(o.en); o.grow = fitGrow(o.grow); if (typeof o.lb !== 'string') o.lb = ''; const old = !Object.hasOwn(obj(x), 'tl'); o.ft = fitFt(o.ft); o.fl = fitFl(o.fl); o.pre = fitPre(o.pre);
  // 行記：第一次讀到舊資料時，把以前的冒險折成篇數，等玩家選一位角色收下
  o.books = fitBooks(o.books); o.todo = fitTodo(o.todo); o.kit = fitPacks(o.kit, o.keeps); o.rep = fitRep(o.rep); o.past = fitPast(o.past); o.back = fitBack(o.back); o.keeps = union(o.keeps, takeKeeps(o.take)); o.take = fitTake(o.take); if (maxPlot(o.plot, o.po).rp && !o.keeps.includes(REP_KEEP)) o.keeps = [...o.keeps, REP_KEEP]; o.took = fitTook(o.took); if (typeof o.oldTo !== 'string') o.oldTo = ''; if (first) { o.old = oldPages(o); o.oldT = o.runs ? Date.now() : 0; } o.tl = old ? oldTl(o) : fitTl(o.tl); convert(o); if (!Object.hasOwn(obj(x), 'past')) firstTime(o); o.st = fitSt(o.st); o.nt = fitNt(o.nt); o.va = o.va.filter(x => typeof x === 'string').slice(-300); o.wd = [...new Set([...o.wd.filter(w => typeof w === 'string').slice(0, 40), ...usedWords(o)])]; return o; }
// 改字圖鑑：用過的字，必定拾到過。以前沒有記下拾到過哪些字，由改過的字補回
function usedWords(o) { const a = [...Object.values(o.edits).map(e => e.w), ...Object.values(o.tl).flatMap(t => t.w.map(w => w.slice(w.lastIndexOf(':') + 1)))]; return WORDS.filter(w => a.includes(w)); }
// 上次出發時的選擇：教學、開場、難度、時限、迴觀同行。沒有選過的項目不存
export function fitPre(p) { p = obj(p); const o = {}; for (const k of ['tutorial', 'intro', 'guide']) if (typeof p[k] === 'boolean') o[k] = p[k]; if ([1, 2, 3].includes(p.diff)) o.diff = p.diff; if ([0, 30, 60, 90].includes(p.timer)) o.timer = p.timer; if (Number.isFinite(p.t)) o.t = p.t; return o; }
export let meta = blank();
try {
  const raw = localStorage.getItem(KEY);
  // 讀不懂的原文另存一份，以便日後找回
  if (raw) { let x = null; try { x = JSON.parse(raw); } catch { /* 下面處理 */ } if (!x || !Array.isArray(x.chars) || x.chars.some(c => !fixChar(c))) localStorage.setItem(KEY + '.bak', raw); try { meta = tidy(x); } catch (e) { localStorage.setItem(KEY + '.bak', raw); throw e; } }
} catch (e) { console.error(e); /* 瀏覽器不准讀取，或資料壞了 */ }
let cloud = null, timer = null;
export const useCloud = f => { cloud = f; };
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(meta)); } catch { /* 瀏覽器不准儲存 */ } };
export function saveMeta() { write(); if (cloud) { clearTimeout(timer); const f = cloud; timer = setTimeout(async () => { const x = await f(meta); if (x && cloud === f) merge(x); }, 700); } }
// 合併兩份資料：同一角色取較新的版本，刪除過的不再出現，次數取較大者
const newer = (a, b) => { const o = { ...b }; for (const [k, v] of Object.entries(a)) if (!o[k] || !(o[k].t > v.t)) o[k] = v; return o; }; // 每個事件只留最近一次改字
// 看過的結尾：同一個故事取看得較多的一份。看完一輪會由頭再計，所以不能直接合併
const mostCoda = (a, b) => { const o = { ...b }; for (const [k, v] of Object.entries(obj(a))) if (!Array.isArray(o[k]) || !(o[k].length > v.length)) o[k] = v; return o; };
// 重置過的進度，不會被另一部裝置或雲端的舊進度蓋回去：先比重置的時間，同一次才逐項取較大者
function joinPlot(a, b) {
  const x = a.plot || {}, y = b.plot || {}, za = a.pz || 0, zb = b.pz || 0, po = maxPlot(a.po, b.po);
  if (za !== zb) { const old = za > zb ? y : x; return { plot: za > zb ? x : y, pz: Math.max(za, zb), po: maxPlot(po, old) }; }
  return { plot: { ...y, ...x, ...maxPlot(x, y), ...(x.re || y.re ? { re: joinRe(x.re, y.re) } : {}) }, pz: za, po };
}
export function resetPlot(t) { meta.po = maxPlot(meta.po, meta.plot); meta.plot = fitPlot(); meta.pz = Math.max(t, (meta.pz || 0) + 1); meta.nx = 0; saveMeta(); }
export function join(meta, b) {
  b = tidy(b); // 清空或還原過的一份，不會被另一部裝置或雲端的舊資料合併回來。清空之後才開始的（例如以訪客身份新捏的角色）照常合併
  const ra = meta.rs || 0, rb = b.rs || 0; if (ra !== rb) { const [hi, lo] = ra > rb ? [meta, b] : [b, meta]; if (!(lo.bn > hi.rs)) return hi; }
  const gone = union(meta.gone, b.gone).slice(-200), m = new Map();
  for (const c of [...b.chars, ...meta.chars]) { const o = m.get(c.id); if (gone.includes(c.id)) continue; if (!o || (c.t || 0) > (o.t || 0)) m.set(c.id, c.pts || !o || !o.pts ? c : { ...c, pts: o.pts }); else if (!o.pts && c.pts) m.set(c.id, { ...o, pts: c.pts }); }
  return { ...b, ...meta, rs: Math.max(ra, rb), bn: Math.min(meta.bn || 0, b.bn || 0), edits: newer(meta.edits, b.edits), chars: [...m.values()], cur: m.has(meta.cur) || /^cast-/.test(meta.cur) ? meta.cur : m.has(b.cur) || /^cast-/.test(b.cur) ? b.cur : null, notes: union(meta.notes, b.notes), ends: union(meta.ends, b.ends), en: joinEn(meta.en, b.en), grow: joinGrow(meta.grow, b.grow, gone), lb: meta.lb || b.lb, sk: Math.max(meta.sk, b.sk), hd: Math.max(meta.hd, b.hd), runs: Math.max(meta.runs, b.runs), wins: Math.max(meta.wins, b.wins), hg: Math.max(meta.hg, b.hg), best: Math.max(meta.best, b.best), items: union(meta.items, b.items), keeps: union(meta.keeps, b.keeps), opened: union(meta.opened, b.opened).slice(-40), ...joinPlot(meta, b), mt: { ...b.mt, ...meta.mt, ...joinMt(meta.mt, b.mt) }, coda: mostCoda(meta.coda, b.coda), ops: meta.ops.length ? meta.ops : b.ops, ...joinBooks(meta, b, gone), rep: joinRep(meta.rep, b.rep), st: joinSt(meta.st, b.st, gone), nt: joinNt(meta.nt, b.nt), wd: union(meta.wd || [], b.wd), va: [...b.va.filter(x => !(meta.va || []).includes(x)), ...(meta.va || [])].slice(-300), gone, tl: joinTl(meta.tl, b.tl), ft: joinFt(meta.ft, b.ft), fl: fitFl([...(meta.fl || []), ...b.fl]), pre: (b.pre.t || 0) > (obj(meta.pre).t || 0) ? b.pre : obj(meta.pre), last: meta.last || b.last };
}
export function merge(b) { if (!b) return; meta = join(meta, b); write(); }
// 記下這次冒險改過的字
export function keepEdits(done) { const o = newer(meta.edits, fitEdits(done)); if (JSON.stringify(o) !== JSON.stringify(newer({}, meta.edits))) { meta.edits = o; saveMeta(); } }
// 同一個瀏覽器的另一個分頁存了新資料：併入這一頁的副本，之後儲存便不會蓋掉它。另一頁登出時，這一頁也清空
export function follow(done) { globalThis.addEventListener?.('storage', e => { try { if (e.key === KEY + '.out') { cloud = null; clearTimeout(timer); meta = blank(); } else if (e.key === KEY && e.newValue) meta = join(meta, JSON.parse(e.newValue)); else return; done(); } catch { /* 讀不懂便不理會 */ } }); }
/* 測試碼用的備份：只存在這部裝置，按帳號分開，最多五份。還原時取最近一份；還原之後的一份比雲端新，所以會蓋過雲端 */
const SAFE = 'slop.safe', safes = () => { try { const a = JSON.parse(localStorage.getItem(SAFE)); return Array.isArray(a) ? a : []; } catch { return []; } };
export const hasSafe = who => safes().some(x => x.who === who);
function keepSafe(who, now) { const a = safes(), mine = a.filter(x => x.who === who); let solo = null; try { solo = localStorage.getItem('slop.solo'); } catch { /* 沒有存檔 */ } if (mine.length > 4) a.splice(a.indexOf(mine[1]), 1); localStorage.setItem(SAFE, JSON.stringify([...a, { who, t: now, meta, solo }])); }
// 備份存不下時會丟出錯誤，之後的步驟不會做
export function clearAll(who, now) { keepSafe(who, now); const rs = Math.max(now, (meta.rs || 0) + 1); meta = { ...blank(), rs, bn: rs, pz: rs }; saveMeta(); }
export function fillAll(who, now, f) { keepSafe(who, now); meta = tidy(f(meta)); saveMeta(); }
export function undoAll(who, now) { const a = safes(), i = a.map(x => x.who).lastIndexOf(who); if (i < 0) return false; const [x] = a.splice(i, 1), rs = Math.max(now, (meta.rs || 0) + 1); meta = { ...tidy(x.meta), rs }; saveMeta(); try { localStorage.setItem(SAFE, JSON.stringify(a)); if (x.solo) localStorage.setItem('slop.solo', x.solo); else localStorage.removeItem('slop.solo'); } catch { /* 不影響遊玩 */ } return true; }
// 登出時清走這部裝置上的副本，避免下一位使用者看到
export function wipe() { cloud = null; clearTimeout(timer); meta = blank(); write(); try { localStorage.setItem(KEY + '.out', Date.now()); } catch { /* 不影響遊玩 */ } }

// 頭像圖片只存在這部裝置，從不上傳，登出時也會保留
const IMG = 'slop.img';
export let imgs = {};
try { imgs = JSON.parse(localStorage.getItem(IMG) || '{}') || {}; } catch { /* 沒有圖片 */ }
export function setImg(id, x) { if (x) imgs[id] = x; else delete imgs[id]; try { localStorage.setItem(IMG, JSON.stringify(imgs)); return true; } catch { return false; } }
