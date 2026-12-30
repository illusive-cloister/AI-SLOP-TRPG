// 成長樹：帳號的書架和每位角色的行記。資料和效果的規則在 tree.js；這裡是存檔整理、分配和畫面，不碰房間狀態。
// meta.grow = { s: { n: [節], t }, c: { 角色: { n: [節], sk 技能, t } }, fall 單人初讀連續輸了幾次, fr 最後計算的一局, ft 時間, w、got、ev 預留，原樣保存 }
import { SHELF, CHAR_TREE, PAGES, AID, UI, POINTS, nodesIn, fitGw, sumPt, trimPts, convertPts } from './tree.js';
import { STARTERS, SKILLS, TRAIT_SKILL } from './content.js';
import { doneOf, worth } from './annals.js';
import { bookOf, pages, runKey } from './book.js';
const obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), num = x => (Number.isFinite(x) ? x : 0);
// 不認識的節原樣保留：可能由較新的版本存下
const ids = a => [...new Set((Array.isArray(a) ? a : []).filter(x => typeof x === 'string' && /^[a-z]{1,4}\d{1,3}$/.test(x)))].slice(0, 200);
const fitOne = x => { x = obj(x); return { n: ids(x.n), ...(typeof x.sk === 'string' && /^[a-z]{1,12}$/.test(x.sk) ? { sk: x.sk } : {}), t: num(x.t) }; };
export function fitGrow(x) {
  x = obj(x); return { ...x, s: { n: ids(obj(x.s).n), t: num(obj(x.s).t) }, c: Object.fromEntries(Object.entries(obj(x.c)).filter(([k]) => k !== '__proto__' && k.length < 40).map(([k, v]) => [k, fitOne(v)])), fall: Math.max(0, Math.min(AID.max, Math.floor(num(x.fall)))), fr: typeof x.fr === 'string' ? x.fr.slice(0, 12) : '', ft: num(x.ft), w: obj(x.w), got: obj(x.got), ev: obj(x.ev) };
}
const later = (a, b) => (num(obj(b).t) > num(obj(a).t) ? b : a), keys = (a, b) => { const o = { ...b }; for (const [k, v] of Object.entries(a)) o[k] = k in b ? later(v, b[k]) : v; return o; };
// 兩部裝置：書架和每位角色各取較新的整份，不會逐節混合
export function joinGrow(a, b, gone = []) {
  a = fitGrow(a); b = fitGrow(b); const f = b.ft > a.ft ? b : a, c = Object.fromEntries(Object.entries(keys(a.c, b.c)).filter(([k]) => !gone.includes(k)));
  return { ...b, ...a, s: later(a.s, b.s), c, fall: f.fall, fr: f.fr, ft: f.ft, w: keys(a.w, b.w), got: keys(a.got, b.got), ev: keys(a.ev, b.ev) };
}

/* ---------- 計算 ---------- */
const cast = id => /^cast-/.test(id || ''), growOf = m => fitGrow(m.grow), mine = (m, id) => growOf(m).c[id] || fitOne();
// 真正生效的節：下面的一節先要長了，數目不超過現有的點數；超出的由後面起略過，但不會從存檔刪去
export function live(tree, n, pts) { const all = Object.values(tree).map(b => b.o.map(o => o.id)), out = []; for (const id of n) { const b = all.find(a => a.includes(id)); if (out.length < pts && b && b.slice(0, b.indexOf(id)).every(x => out.includes(x))) out.push(id); } return out; }
export const halves = m => doneOf(m.tl || {}).filter(k => worth(m.tl[k]) === 0.5).length, shelfPts = m => Math.floor(doneOf(m.tl || {}).reduce((n, k) => n + worth(m.tl[k]), 0) + 1e-9), bookPts = (m, id) => (cast(id) ? 0 : PAGES.filter(n => pages(bookOf(m, id)) >= n).length);
const onShelf = m => live(SHELF, growOf(m).s.n, shelfPts(m)), onBook = (m, id) => live(CHAR_TREE, mine(m, id).n, bookPts(m, id));
const sum = (tree, on, k) => nodesIn(tree).filter(o => on.includes(o.id)).reduce((n, o) => n + (o[k] || 0), 0);
export const shelfLeft = m => Math.min(shelfPts(m), nodesIn(SHELF).length) - onShelf(m).length, bookLeft = (m, id) => bookPts(m, id) - onBook(m, id).length;
/* 配點。可用點數＝起點＋書架＋這個角色的行記。存在 角色.pts；stats 是舊頁面讀的一份，不改。可以選用的內置角色沒有行記，每次由 stats 換算 */
export const poolOf = (m, c) => Math.min(POINTS.top, POINTS.base + Math.min(POINTS.shelf, sum(SHELF, onShelf(m), 'pt')) + Math.min(POINTS.char, sum(CHAR_TREE, onBook(m, c.id), 'pt')));
export const statsOf = (m, c) => { const n = poolOf(m, c); return trimPts(c.pts || convertPts(c.stats, n), n); };
export const spare = (m, c) => poolOf(m, c) - sumPt(statsOf(m, c));
// 舊角色只換算一次，回傳真的變了的角色編號
export function recount(m) { const out = []; for (const c of m.chars) if (!c.pts) { c.pts = convertPts(c.stats, poolOf(m, c)); if (sumPt(c.pts) < sumPt(c.stats)) out.push(c.id); } return out; }
const put = (m, id, x) => { const g = growOf(m); m.grow = { ...g, c: { ...g.c, [id]: { ...(g.c[id] || fitOne()), ...x, t: Math.max(Date.now(), num(obj(g.c[id]).t) + 1) } } }; };
export const goodSk = (c, k) => STARTERS.includes(k) && k !== c.skill && k !== TRAIT_SKILL[c.trait];
// 這一節還欠一個選擇
const lacksPick = (m, c, on) => on.includes('h2') && !goodSk(c, mine(m, c.id).sk);
export const shelfDot = m => shelfLeft(m) > 0, bookDot = (m, c) => !!c && !c.cast && (bookLeft(m, c.id) > 0 || lacksPick(m, c, onBook(m, c.id)));
export function grow(m, who, id) {
  const tree = who ? CHAR_TREE : SHELF, on = who ? onBook(m, who) : onShelf(m), left = who ? bookLeft(m, who) : shelfLeft(m), b = Object.values(tree).find(b => b.o.some(o => o.id === id)); if (!b || left < 1 || on.includes(id)) return false;
  const i = b.o.findIndex(o => o.id === id); if (i && !on.includes(b.o[i - 1].id)) return false;
  if (who) put(m, who, { n: [...on, id] }); else { const g = growOf(m), other = g.s.n.filter(x => !nodesIn(SHELF).some(o => o.id === x)); m.grow = { ...g, s: { n: [...on, id, ...other], t: Math.max(Date.now(), g.s.t + 1) } }; } return true;
}
export function regrow(m, who) { if (who) put(m, who, { n: [] }); else { const g = growOf(m); m.grow = { ...g, s: { n: [], t: Math.max(Date.now(), g.s.t + 1) } }; } }
export function choose(m, c, k, v) { if (k !== 'sk' || !goodSk(c, v)) return false; put(m, c.id, { [k]: v }); return true; }
// 帶進房間的效果
export function gwFor(m, c, solo) {
  const a = onShelf(m), b = onBook(m, c.id), q = mine(m, c.id), o = { bp: poolOf(m, c) - POINTS.base, n: b.length, team: {}, ...(solo && growOf(m).fall ? { aid: growOf(m).fall } : {}) };
  for (const [tree, on] of [[SHELF, a], [CHAR_TREE, b]]) for (const x of nodesIn(tree)) if (on.includes(x.id)) for (const [k, v] of Object.entries(x)) { if (typeof v !== 'number' || ['pt', 'sk', 'big', 'team'].includes(k)) continue; if (x.team) o.team[k] = 1; else o[k] = (o[k] || 0) + v; }
  if (b.includes('h2') && goodSk(c, q.sk)) o.sk = q.sk; return fitGw(o);
}
// 單人冒險完結時記一次：初讀輸了，下一局容易一點；寫下結局便由頭計
export function fallen(m, s) { const g = growOf(m), k = runKey(s.born); if (s.purse || s.phase !== 'end' || g.fr === k) return false; const n = s.ending ? 0 : s.settings.diff === AID.diff ? Math.min(AID.max, g.fall + 1) : g.fall; m.grow = { ...g, fall: n, fr: k, ft: Math.max(Date.now(), g.ft + 1) }; return true; }

/* ---------- 畫面 ---------- */
// 一枝由上至下長：第一節在最上，日後的新節接在下面。未長的照樣寫明全部內容
const tick = '<svg class="nk" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 22 12 12 22 2 12z"/></svg>';
function treeView(tree, on, left, who, x, extra) {
  return `<div class="tree">${Object.values(tree).map(b => `<section><h4>${b.n}</h4><ol>${b.o.map((o, i) => { const got = on.includes(o.id), can = !got && (!i || on.includes(b.o[i - 1].id)); return `<li class="${got ? 'on' : can ? 'can' : ''}${o.big ? ' big' : ''}">${tick}<div><b>${o.n}</b>${got ? '<small class="red">已經長好</small>' : ''}<p class="sm">${o.d}</p><p class="sm dim">${o.x}</p>${got ? extra(o.id) : can ? (left > 0 ? `<button data-a="grow" data-v="${x.esc(who)}:${o.id}" aria-label="${UI.grow}：${o.n}">${UI.grow}</button>` : '') : `<small class="dim">${UI.lock}</small>`}</div></li>`; }).join('')}</ol></section>`).join('')}</div>${on.length ? `<div class="row"><button data-a="regrow" data-v="${x.esc(who)}">${UI.undo}</button><small class="dim">${UI.undoX}</small></div>` : ''}`;
}
const going = x => (x.going ? `<p class="sm red">${UI.going}</p>` : ''), leftLine = (n, more) => `<p>${n > 0 ? `<b class="red">${UI.left.replace('{數}', n)}</b>` : more}</p>`;
export function shelfView(m, x) {
  const on = onShelf(m), left = shelfLeft(m), pts = shelfPts(m);
  return `<section class="shelf"><p class="sm">${UI.shelfX}</p>${halves(m) ? `<p class="sm">${UI.half.replace('{數}', halves(m))}</p>` : ''}${!on.length && pts ? `<p class="note">${UI.first}</p>` : ''}${leftLine(left, pts >= nodesIn(SHELF).length ? UI.full : UI.none)}${sum(SHELF, on, 'pt') ? '<p class="sm dim">多出來的配點，在捏角色的「能力」一頁分配。</p>' : ''}${going(x)}${treeView(SHELF, on, left, '', x, () => '')}</section>`;
}
export function bookTree(m, c, x) {
  if (c.cast) return ''; const on = onBook(m, c.id), left = bookLeft(m, c.id), n = pages(bookOf(m, c.id)), next = PAGES.find(p => p > n), q = mine(m, c.id);
  const chips = (k, a, label) => `<p class="sm"><b>${label}</b></p><div class="chips" role="group" aria-label="${label}">${a.map(([v, t]) => `<button data-a="growpick" data-v="${x.esc(c.id)}:${k}:${v}" class="${q[k] === v ? 'on' : ''}" aria-pressed="${q[k] === v}">${t}</button>`).join('')}</div>`;
  const extra = id => (id === 'h2' ? chips('sk', STARTERS.filter(k => goodSk(c, k)).map(k => [k, SKILLS[k].n]), UI.pickSk) + (goodSk(c, q.sk) ? `<p class="sm dim">${SKILLS[q.sk].d}</p>` : '') : '');
  return `<section class="shelf"><p class="sm">${UI.bookX}</p>${leftLine(left, next ? UI.next.replace('{數}', next - n) : UI.bookFull)}${going(x)}${treeView(CHAR_TREE, on, left, c.id, x, extra)}</section>`;
}
// 樹有自己的一頁。收藏和行記只放入口：長了多少節，有沒有還未用的
export function treeDoor(m, c) {
  if (c && c.cast) return ''; const on = c ? onBook(m, c.id) : onShelf(m), all = nodesIn(c ? CHAR_TREE : SHELF).length, dot = c ? bookDot(m, c) : shelfDot(m), left = c ? bookLeft(m, c.id) : shelfLeft(m);
  return `<button class="tdoor" data-a="${c ? 'tree' : 'shelf'}"><b>${c ? UI.tree : UI.shelf}</b><span class="pc">${on.length}/${all} 節</span><small class="${dot ? 'red' : 'dim'}">${left > 0 ? UI.left.replace('{數}', left) : dot ? '還有一個選擇未作' : c ? UI.bookX : UI.shelfX}</small></button>`;
}
