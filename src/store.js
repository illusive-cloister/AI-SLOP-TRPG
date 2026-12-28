// 局外資料：角色、收集到的頁邊註、結局。先存在瀏覽器，登入後再同步到雲端。
import { validStats, fitStats, fitLines } from './engine.js';
import { STARTERS } from './content.js';
import { fitTale } from './tales.js';
const KEY = 'slop.meta';
const blank = () => ({ chars: [], cur: null, notes: [], ends: [], runs: 0, wins: 0, hg: 0, best: 0, items: [], keeps: [], opened: [], ops: [], gone: [] });
// 舊版角色：能力總和縮到新的上限，補上起始技能
const fix = c => ({ ...c, stats: validStats(c.stats) ? c.stats : fitStats(c.stats), skill: STARTERS.includes(c.skill) ? c.skill : 'read', lines: fitLines(c.lines), tale: fitTale(c.tale) });
export let meta = blank();
try { meta = { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; meta.chars = meta.chars.map(fix); } catch { /* 沒有舊資料 */ }
let cloud = null, timer = null;
export const useCloud = f => { cloud = f; };
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(meta)); } catch { /* 瀏覽器不准儲存 */ } };
export function saveMeta() { write(); if (cloud) { clearTimeout(timer); const f = cloud; timer = setTimeout(() => f(meta), 700); } }
const union = (a, b) => [...new Set([...a, ...b])];
// 合併兩份資料：同一角色取較新的版本，刪除過的不再出現，次數取較大者
export function merge(b) {
  if (!b) return; b = { ...blank(), ...b }; b.chars = b.chars.map(fix); const gone = union(meta.gone, b.gone).slice(-200), m = new Map();
  for (const c of [...b.chars, ...meta.chars]) { const o = m.get(c.id); if (!gone.includes(c.id) && (!o || (c.t || 0) > (o.t || 0))) m.set(c.id, c); }
  meta = { chars: [...m.values()].slice(0, 12), cur: m.has(meta.cur) ? meta.cur : m.has(b.cur) ? b.cur : null, notes: union(meta.notes, b.notes), ends: union(meta.ends, b.ends), runs: Math.max(meta.runs, b.runs), wins: Math.max(meta.wins, b.wins), hg: Math.max(meta.hg, b.hg), best: Math.max(meta.best, b.best), items: union(meta.items, b.items), keeps: union(meta.keeps, b.keeps), opened: union(meta.opened, b.opened).slice(-40), ops: meta.ops.length ? meta.ops : b.ops, gone, last: meta.last || b.last }; write();
}
// 登出時清走這部裝置上的副本，避免下一位使用者看到
export function wipe() { cloud = null; clearTimeout(timer); meta = blank(); write(); }

// 頭像圖片只存在這部裝置，從不上傳，登出時也會保留
const IMG = 'slop.img';
export let imgs = {};
try { imgs = JSON.parse(localStorage.getItem(IMG) || '{}') || {}; } catch { /* 沒有圖片 */ }
export function setImg(id, x) { if (x) imgs[id] = x; else delete imgs[id]; try { localStorage.setItem(IMG, JSON.stringify(imgs)); return true; } catch { return false; } }
