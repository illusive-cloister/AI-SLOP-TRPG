// 局外資料：角色、收集到的頁邊註、結局。先存在瀏覽器，登入後再同步到雲端。
import { validStats, fitStats, fitLines } from './engine.js';
import { STARTERS, TRAITS, PERSONAS } from './content.js';
import { fitTale, WORLDS, REASONS } from './tales.js';
const KEY = 'slop.meta';
const blank = () => ({ chars: [], cur: null, notes: [], ends: [], runs: 0, wins: 0, hg: 0, best: 0, items: [], keeps: [], opened: [], ops: [], gone: [] });
const obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
// 這個版本不認識的選項（由較新版本的頁面存下）：暫時用預設值顯示，原值收在 later，等認識的版本讀到時還原
const PICKS = { trait: [k => own(TRAITS, k), 'scribe'], persona: [k => own(PERSONAS, k), 'calm'], skill: [k => STARTERS.includes(k), 'read'], w: [k => own(WORLDS, k), 'own'], y: [k => own(REASONS, k), 'stray'] };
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
  const o = { ...c, name: typeof c.name === 'string' && c.name ? c.name : '無名氏', stats: validStats(c.stats) ? c.stats : fitStats(obj(c.stats)), trait: now.trait, persona: now.persona, skill: now.skill, lines: fitLines(c.lines), tale: { ...old, ...fitTale({ ...old, w: now.w, y: now.y }) } };
  if (Object.keys(later).length) o.later = later; else delete o.later;
  return o;
}
// 整理整份資料：格式不對的欄位用預設值，不認識的欄位原樣保留
function tidy(x) { const o = { ...blank(), ...obj(x) }; for (const [k, v] of Object.entries(blank())) if (Array.isArray(v) ? !Array.isArray(o[k]) : typeof v === 'number' && !Number.isFinite(o[k])) o[k] = v; o.chars = o.chars.map(fixChar).filter(Boolean); return o; }
export let meta = blank();
try {
  const raw = localStorage.getItem(KEY);
  // 讀不懂的原文另存一份，以便日後找回
  if (raw) { let x = null; try { x = JSON.parse(raw); } catch { /* 下面處理 */ } if (!x || !Array.isArray(x.chars) || x.chars.some(c => !fixChar(c))) localStorage.setItem(KEY + '.bak', raw); meta = tidy(x); }
} catch { /* 瀏覽器不准讀取 */ }
let cloud = null, timer = null;
export const useCloud = f => { cloud = f; };
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(meta)); } catch { /* 瀏覽器不准儲存 */ } };
export function saveMeta() { write(); if (cloud) { clearTimeout(timer); const f = cloud; timer = setTimeout(() => f(meta), 700); } }
const union = (a, b) => [...new Set([...a, ...b])];
// 合併兩份資料：同一角色取較新的版本，刪除過的不再出現，次數取較大者
export function merge(b) {
  if (!b) return; b = tidy(b); const gone = union(meta.gone, b.gone).slice(-200), m = new Map();
  for (const c of [...b.chars, ...meta.chars]) { const o = m.get(c.id); if (!gone.includes(c.id) && (!o || (c.t || 0) > (o.t || 0))) m.set(c.id, c); }
  meta = { ...b, ...meta, chars: [...m.values()], cur: m.has(meta.cur) ? meta.cur : m.has(b.cur) ? b.cur : null, notes: union(meta.notes, b.notes), ends: union(meta.ends, b.ends), runs: Math.max(meta.runs, b.runs), wins: Math.max(meta.wins, b.wins), hg: Math.max(meta.hg, b.hg), best: Math.max(meta.best, b.best), items: union(meta.items, b.items), keeps: union(meta.keeps, b.keeps), opened: union(meta.opened, b.opened).slice(-40), ops: meta.ops.length ? meta.ops : b.ops, gone, last: meta.last || b.last }; write();
}
// 登出時清走這部裝置上的副本，避免下一位使用者看到
export function wipe() { cloud = null; clearTimeout(timer); meta = blank(); write(); }

// 頭像圖片只存在這部裝置，從不上傳，登出時也會保留
const IMG = 'slop.img';
export let imgs = {};
try { imgs = JSON.parse(localStorage.getItem(IMG) || '{}') || {}; } catch { /* 沒有圖片 */ }
export function setImg(id, x) { if (x) imgs[id] = x; else delete imgs[id]; try { localStorage.setItem(IMG, JSON.stringify(imgs)); return true; } catch { return false; } }
