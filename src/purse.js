// 墨滴和空白的字歸誰。單人只有一份，放在 s.ink、s.blank；多人（s.purse）每人一份，放在 p.ink、p.blank。
// 任何時候，墨的總數都等於 inkSum(s)：各人手上的，加上攤檔碟子裡還未湊夠的
export const TIMES = [1, 1, 1.25, 1.5, 1.75]; // 故事給的墨，按在場真人數目乘上去，然後平均分
export const OLD_WORTH = 3; // 換下來的舊裝備化成幾滴墨
const people = s => s.players.filter(p => !p.ai);
const here = s => { const a = people(s).filter(p => !p.away); return a.length ? a : people(s); }; // 全部人都斷線時，照樣算給全部人
export const inkOf = (s, p) => (s.purse ? (p && p.ink) || 0 : s.ink || 0);
export const inkHere = s => (s.purse ? here(s).reduce((n, p) => n + (p.ink || 0), 0) : s.ink || 0);
const pooled = g => Object.values(g.pool || {}).reduce((n, x) => n + x, 0);
export const inkSum = s => (s.purse ? people(s).reduce((n, p) => n + (p.ink || 0), 0) + ((s.node && s.node.goods) || []).reduce((n, g) => n + pooled(g), 0) : s.ink || 0);
export const storyInk = (s, n) => (s.purse ? Math.round(n * TIMES[Math.min(4, here(s).length)]) : n);
// 平均分，除不盡的逐滴給墨最少的人
export function share(s, n, who = here(s)) {
  if (!who.length) return; const each = Math.floor(n / who.length); for (const p of who) p.ink = (p.ink || 0) + each;
  for (let i = n - each * who.length; i > 0; i--) who.reduce((b, p) => (p.ink < b.ink ? p : b)).ink++;
}
// 故事給或扣的墨，回傳實際增減。扣的時候逐滴由墨最多的人付
export function flow(s, n) {
  if (!s.purse) { const b = s.ink; s.ink = Math.max(0, b + n); return s.ink - b; }
  if (n >= 0) { n = storyInk(s, n); share(s, n); return n; }
  const who = here(s); let k = 0; for (; k < -n; k++) { const p = who.reduce((b, x) => ((x.ink || 0) > (b.ink || 0) ? x : b)); if (!p.ink) break; p.ink--; } return -k;
}
// 某個人自己的墨。內置角色沒有墨瓶，當作故事給的
export function own(s, p, n) { if (s.purse && p && !p.ai) { p.ink = Math.max(0, (p.ink || 0) + n); return n; } return flow(s, n); }
export function pay(s, p, n) { if (s.purse) p.ink -= n; else s.ink -= n; }
/* 湊墨：g.pool 是 { 誰: 幾滴 } */
export const paid = pooled;
export const lacks = g => g.cost - pooled(g);
export function putIn(s, p, g, n) { pay(s, p, n); g.pool = { ...g.pool, [p.id]: ((g.pool || {})[p.id] || 0) + n }; }
// 退回未用的墨。id 省略即是全部人。回傳退回了哪些貨品
export function refund(s, id) {
  const out = []; for (const g of (s.node && s.node.goods) || []) for (const k of Object.keys(g.pool || {})) if (!id || k === id) { const p = s.players.find(p => p.id === k); if (p) p.ink = (p.ink || 0) + g.pool[k]; delete g.pool[k]; if (!Object.keys(g.pool).length) delete g.pool; if (!out.includes(g)) out.push(g); }
  return out;
}
export const hasBlank = (s, p) => (s.purse ? !!(p && p.blank) && s.bkL !== s.layer : !!s.blank); // 多人時，同一稿全隊只可用一個
// 由全隊一份轉為每人一份：平均分，餘數給房主
export function split(s) {
  const all = people(s), n = Math.max(0, Math.floor(s.ink || 0)), each = all.length ? Math.floor(n / all.length) : 0; for (const p of all) { p.ink = each; p.blank = s.blank ? 1 : 0; }
  const h = all.find(p => p.id === s.host) || all[0]; if (h) h.ink += n - each * all.length; s.purse = 1; s.ink = 0; delete s.blank;
}
