// 統計：帳號一份、每位角色一份。只記自己擲的骰、自己改的字、自己在場的戰鬥
// meta.st = { t 由甚麼時候開始計, a: {…}, c: { 角色: {…} }, r: { 哪一局: { c 角色, v: {…} } } }。r 是最近幾局已經計入多少，所以同一局不會重複計，半途離開也不會失去
import { runKey } from './book.js';
const obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), KEYS = ['n', 'w', 'l', 'r', 'o', 'c', 'f', 'e', 'k', 'z'], RUNS = 6;
const num = v => (Number.isInteger(v) && v > 0 ? Math.min(9999999, v) : 0), row = x => { x = obj(x); const o = {}; for (const k of KEYS) if (num(x[k])) o[k] = num(x[k]); return o; }, okId = k => /^[\w-]{1,24}$/.test(k);
const top = (a, b) => { const x = row(a), y = row(b), o = {}; for (const k of KEYS) { const v = Math.max(x[k] || 0, y[k] || 0); if (v) o[k] = v; } return o; }, trim = r => Object.fromEntries(Object.entries(r).sort((a, b) => parseInt(b[0], 36) - parseInt(a[0], 36)).slice(0, RUNS));
export function fitSt(x) { x = obj(x); return { t: Number.isFinite(x.t) && x.t > 0 ? x.t : Date.now(), a: row(x.a), c: Object.fromEntries(Object.entries(obj(x.c)).filter(([k]) => okId(k)).slice(0, 80).map(([k, v]) => [k, row(v)])), r: trim(Object.fromEntries(Object.entries(obj(x.r)).filter(([k, v]) => /^[0-9a-z]{1,16}$/.test(k) && okId(obj(v).c)).map(([k, v]) => [k, { c: v.c, v: row(v.v) }]))) }; }
// 兩部裝置各有一份：逐項取較大的，不會加兩次
export function joinSt(a, b, gone = []) {
  const x = fitSt(a), y = fitSt(b), c = {}, r = {}; for (const k of new Set([...Object.keys(x.c), ...Object.keys(y.c)])) if (!gone.includes(k)) c[k] = top(x.c[k], y.c[k]);
  for (const k of new Set([...Object.keys(x.r), ...Object.keys(y.r)])) r[k] = { c: (x.r[k] || y.r[k]).c, v: top((x.r[k] || {}).v, (y.r[k] || {}).v) }; return { t: Math.min(x.t, y.t), a: top(x.a, y.a), c, r: trim(r) };
}
// 把這一局多出來的數目加進去。有新東西才回傳 true
export function note(m, s, mp) {
  if (!mp || !mp.cid || !s.layer || s.phase === 'lobby') return false; const st = m.st, k = runKey(s.born), old = st.r[k]; if (!old && Object.keys(st.r).length >= RUNS && Object.keys(st.r).every(q => parseInt(q, 36) > s.born)) return false; // 太舊的一局，分不清計過沒有
  const now = row({ ...mp.sn, n: 1, l: s.layer, w: s.phase === 'end' && s.node.win ? 1 : 0 }), was = old ? old.v : {}, add = KEYS.filter(q => (now[q] || 0) > (was[q] || 0)); if (!add.length) return false;
  const a = { ...st.a }, c = { ...st.c[mp.cid] }; for (const q of add) { const d = now[q] - (was[q] || 0); a[q] = (a[q] || 0) + d; c[q] = (c[q] || 0) + d; }
  m.st = { ...st, a, c: { ...st.c, [mp.cid]: c }, r: trim({ ...st.r, [k]: { c: mp.cid, v: top(was, now) } }) }; return true;
}
const rate = (a, b) => (b ? `　<small class="dim">${Math.round(a / b * 100)}%</small>` : '');
const day = t => { const d = new Date(t); return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`; };
const list = x => [['出發', x.n, '局'], ['寫下結局', x.w, '局', rate(x.w, x.n)], ['走過', x.l, '稿'], ['擲骰', x.r, '次'], ['成功', x.o, '次', rate(x.o, x.r)], ['大成功', x.c, '次', rate(x.c, x.r)], ['大失敗', x.f, '次', rate(x.f, x.r)], ['改字', x.e, '處'], ['擊倒敵人', x.k, '個'], ['打敗首領', x.z, '個']];
const table = x => `<dl class="tally">${list(Object.fromEntries(KEYS.map(k => [k, x[k] || 0]))).map(([n, v, u, r]) => `<div><dt>${n}</dt><dd><b>${v}</b> ${u}${r || ''}</dd></div>`).join('')}</dl>`;
const since = m => `<p class="sm dim">由 ${day(m.st.t)}開始計。之前的冒險沒有留下這些記錄，所以沒有算進去。</p>`;
export const accountView = m => `${table(m.st.a)}${since(m)}<p class="sm dim">只計你自己擲的骰和改的字；戰鬥要你在場，敵人才算在內。</p>`;
export const charView = (m, c) => `${table(m.st.c[c.id] || {})}${since(m)}`;
