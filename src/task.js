// 個人任務的規則。全部記在 p.q：g 揀了哪個任務、gs 已算的故事、gn 已付的墨或試過的字、gd 做完了、gw 找到的那個字、a1 第二稿那一段 [哪一款, 選了甚麼]、a2 第四稿那一段 [哪種態度, 哪一款, 選了甚麼]、tl 中途那一段的態度、w 等着告訴本人的句子
// 只給本人看的一段自成一頁（node.type 是 own；v0.54 或以前放在這一稿的開場頁）：nd.my = { 誰: { k: 'g' | 1 | 2, v, d, r 選了甚麼 } }；進度的句子是 nd.qn = { 誰: [代號] }
import { QUEST } from './quest.js'; import { taleOf } from './tales.js';
export const NEED = 3, SPEND = 12, PART = 4;
const Q = p => QUEST[taleOf(p).y], live = (p, g) => !p.ai && p.q && p.q.g === g && !p.q.gd && p.q.e === undefined, tell = (p, c) => { p.q.w = [...(p.q.w || []), c]; };
export const tasksOf = p => Object.keys(Q(p).tasks);
// 這一段的兩個選項
export const partOf = (p, m) => (m.k === 1 ? Q(p).first[m.v] : Q(p).second[m.d][m.v]);
const chosen = (p, k) => { const a = p.q['a' + k]; return a && (k === 1 ? Q(p).first[a[0]].o[a[1]] : Q(p).second[a[0]][a[1]].o[a[2]]); };
// 到這一刻為止的態度：1 或 -1。相同便以第一段為準
export function leanOf(p) { const a = chosen(p, 1), b = chosen(p, 2), n = (a ? a.lean : 0) + (p.q.tl || 0) + (b ? b.lean : 0); return Math.sign(n) || (a ? a.lean : 1); }
// 開了門、還未走進下一稿，這個人要不要選甚麼：第一稿之前揀任務，第二、第四稿之前各一段。中途由舊版接上來的冒險沒有 g，便一直沒有
export function askOf(s, p, int) {
  if (p.ai || s.endless) return null; const q = p.q || (p.q = {});
  const L = s.layer + 1; if (L === 1) return q.g ? null : { k: 'g' }; if (!q.g) return null;
  if (!q.a1) return { k: 1, v: int(3) };
  return L >= 4 && !q.a2 ? { k: 2, d: leanOf(p) > 0 ? 0 : 1, v: int(2) } : null;
}
// 選好了。傳回這一項的態度，任務則是 0
export function take(p, m, i) {
  m.r = i; if (m.k === 'g') { p.q.g = tasksOf(p)[i]; return 0; }
  p.q['a' + m.k] = m.k === 1 ? [m.v, i] : [m.d, m.v, i]; return partOf(p, m).o[i].lean;
}
export const late = (p, m) => tell(p, 'a' + m.k); // 沒有及時選，下一頁才告訴本人結果
// 每個故事只算一次的任務
export function mark(s, g, ps = s.players) { for (const p of ps) if (live(p, g) && !(p.q.gs || []).includes(s.story)) { p.q.gs = [...(p.q.gs || []), s.story]; const n = p.q.gs.length; tell(p, 's' + (n - 1)); if (n >= NEED) p.q.gd = 1; } }
export function spend(p, n) { if (!p || !(n > 0) || !live(p, 'spend')) return; const a = p.q.gn || 0, b = p.q.gn = a + n; for (let i = Math.floor(a / PART); i < Math.min(NEED, Math.floor(b / PART)); i++) tell(p, 's' + i); if (b >= SPEND) p.q.gd = 1; }
export function found(s, w) { for (const p of s.players) if (live(p, 'line')) { p.q.gw = w; p.q.gd = 1; tell(p, 'd'); } }
export function missed(s) { for (const p of s.players) if (live(p, 'line') && (p.q.gn || 0) < NEED) { tell(p, 'm' + (p.q.gn || 0)); p.q.gn = (p.q.gn || 0) + 1; } }
// 把等着的句子放上這一頁
export function flush(s, nd) { for (const p of s.players) if (p.q && p.q.w) { nd.qn = { ...nd.qn, [p.id]: [...((nd.qn || {})[p.id] || []), ...p.q.w] }; delete p.q.w; } }
export const progress = p => { const q = p.q || {}; return !q.g ? null : q.g === 'spend' ? [Math.min(SPEND, q.gn || 0), SPEND] : q.g === 'line' ? [q.gd ? 1 : 0, 1] : [(q.gs || []).length, NEED]; };
// 第五稿之後可以選的結局，用 a 至 e 代表 0 至 4：原有兩個一定有
export const endsOf = p => { const q = p.q || {}, b = chosenHold(p); return ['a', 'b', ...(q.g && q.gd ? ['cd'[tasksOf(p).indexOf(q.g)]] : []), ...(q.g && q.a1 && leanOf(p) < 0 && !b ? ['e'] : [])]; };
const chosenHold = p => { const b = p.q && p.q.a2 && chosen(p, 2); return !!(b && b.hold); };
export const endAt = c => 'abcde'.indexOf(c);
