// 通過的故事紀錄：走完過哪些故事、看過哪些結尾、把哪些詞改成甚麼。全部只會變多，所以兩部裝置合在一起不會遺失
// meta.tl = { 故事: { d 走完過, e: [結尾編號], w: ['事件:字'], m: [遇過的異變], h: [走完時的難度], q: [用初讀走完的那幾局，最多兩個] } }
import { STORIES, MUTS, EVENTS } from './content.js';
import { ACTS } from './acts.js';
import { EDITS, toOf } from './words.js';
import { BLANK } from './blank.js';
const obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), arr = x => (Array.isArray(x) ? x : []), has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), uniq = a => [...new Set(a)];
export const TALES = Object.keys(ACTS);
const HOME = new Map(EVENTS.filter(e => e.s).map(e => [e.id, e.s])), okWord = (k, x) => { if (typeof x !== 'string') return false; const i = x.lastIndexOf(':'), e = x.slice(0, i); return HOME.get(e) === k && has(EDITS, e) && has(EDITS[e].to, x.slice(i + 1)); };
// 只用初讀走完的算半節，兩次便足一節。加入這條規則之前已經走完的當作滿了，不會倒扣
const half = (h, q) => { h = arr(h); q = uniq(arr(q)).filter(x => typeof x === 'string' && /^[a-z0-9.]{1,16}$/.test(x)).sort().slice(0, 2); return h.length && h.every(d => d === 1) && !q.length ? ['0', '1'] : q; };
export const worth = t => (!t || !t.d ? 0 : !(t.h || []).length || t.h.some(d => d > 1) ? 1 : Math.min(1, (t.q || []).length / 2));
const one = (k, x) => { x = obj(x); return { q: half(x.h, x.q), d: x.d ? 1 : 0, e: uniq(arr(x.e)).filter(i => Number.isInteger(i) && ACTS[k].end.mess[i]), w: uniq(arr(x.w)).filter(w => okWord(k, w)), m: uniq(arr(x.m)).filter(m => has(MUTS, m)), h: uniq(arr(x.h)).filter(d => [1, 2, 3].includes(d)).sort() }; };
export const fitTl = x => Object.fromEntries(TALES.filter(k => has(obj(x), k)).map(k => [k, one(k, x[k])]));
export function joinTl(a, b) { const x = fitTl(a), y = fitTl(b), o = {}; for (const k of TALES) if (x[k] || y[k]) { const p = x[k] || one(k), q = y[k] || one(k); o[k] = { d: p.d | q.d, e: uniq([...p.e, ...q.e]), w: uniq([...p.w, ...q.w]), m: uniq([...p.m, ...q.m]), h: uniq([...p.h, ...q.h]).sort(), q: uniq([...p.q, ...q.q]).sort().slice(0, 2) }; } return o; }
// 由以前的紀錄補回：看過的結尾、改過的字、寫進行記的經歷
export function oldTl(m) {
  const o = {}, at = k => o[k] || (o[k] = { d: 0, e: [], w: [], m: [] });
  for (const [k, e] of Object.entries(obj(m.coda))) if (has(ACTS, k) && arr(e).length) { at(k).d = 1; at(k).e.push(...e); }
  const word = (e, w) => { const k = HOME.get(e); if (k && w !== BLANK) at(k).w.push(e + ':' + w); };
  for (const [e, x] of Object.entries(obj(m.edits))) word(e, obj(x).w);
  for (const b of Object.values(obj(m.books))) for (const r of Object.values(obj(obj(b).x))) { if (r.k === 'w') word(r.e, r.w); if (r.k === 's' && has(ACTS, r.s)) at(r.s); }
  return fitTl(o);
}
// 每次房間狀態改變都可以呼叫。只在真的多了東西時回傳新的一份
export function noteTl(tl, s, mp, edits) {
  const k = s.story; if (!mp || !s.layer || !has(ACTS, k)) return null; const add = { [k]: { m: [s.mut] } }, nd = s.node || {};
  if (nd.type === 'coda') { add[k].d = 1; add[k].e = [nd.i]; const d = (s.settings || {}).diff; add[k].h = [d]; if (d === 1) add[k].q = [`${Number(s.born || 0).toString(36)}.${s.layer}`]; }
  const more = joinTl({ [k]: add[k] }, oldTl({ edits })), out = joinTl(tl, more); return JSON.stringify(out) === JSON.stringify(joinTl(tl)) ? null : out;
}
const bare = x => x.replace(/^[，。]+|[，。]+$/g, '');
export const doneOf = tl => TALES.filter(k => tl[k] && tl[k].d);
// 收藏的一格。還未走完的只有空位，不寫名稱
export function taleItem(k, m, x) {
  const t = m.tl[k]; if (!t || !t.d) return `<li class="tl no"><div class="tpic" aria-hidden="true"></div><div><b>▢▢▢▢</b><br><small class="dim">還未走完的故事</small></div></li>`;
  const all = ACTS[k].end.mess, blank = Object.entries(m.edits).filter(([e, v]) => HOME.get(e) === k && v.w === BLANK).map(([e, v]) => [e, v]), ws = [...t.w.map(w => { const i = w.lastIndexOf(':'), e = w.slice(0, i); return [e, { w: w.slice(i + 1) }]; }), ...blank];
  const line = ([e, v]) => { const to = toOf(e, v); return to ? `<li>「${x.esc(bare(EDITS[e].at))}」改成「<b>${x.esc(bare(to.a))}</b>」</li>` : ''; };
  return `<li class="tl"><div class="tpic">${x.art(k)}</div><div><h3>${STORIES[k].n}</h3><small class="dim">${STORIES[k].src}</small>
  <p class="sm">看過 ${t.e.length} 種結尾${ws.length ? `，留下 ${ws.length} 處改寫` : ''}${t.m.length ? `<br>遇過的樣子：${t.m.map(i => MUTS[i].n).join('、')}` : ''}</p>
  <details><summary>結尾</summary><ol class="fx sm">${t.e.map(i => `<li>${x.esc(all[i].x)}</li>`).join('')}</ol>${t.e.length < all.length ? '<p class="sm dim">▢▢▢▢　這個故事還有別的收場。</p>' : ''}</details>
  ${ws.length ? `<details><summary>改寫</summary><ul class="fx sm">${ws.map(line).join('')}</ul></details>` : ''}</div></li>`;
}
