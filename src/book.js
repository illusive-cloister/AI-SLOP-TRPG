// 局外成長：每個角色一本行記，整個帳號一個行囊。這裡只有規則和資料整理，不碰畫面和存檔。
// 帳號資料（meta）內的欄位：
//   books[角色] = { p: { 哪一局: 篇數 }, f: { u, n } 較早的局數合成一項, x: { 哪一局或 o:事件: 經歷 }, del: [不再顯示的經歷], ti 題名, ps 後記, tt 改題名或後記的時間 }
//   todo = [{ b 哪一局, c 角色, o: [可選的經歷], e: 1 這一局已經完結 }]；old 舊存檔折成的篇數；oldTo 由哪個角色收下；oldT 轉換的時間
//   kit = { 角色: { x: [帶着的經歷], k 行囊, v 選了哪一件 } }
import { STORIES, EVENTS, EQUIP } from './content.js';
import { WORDS, EDITS, toOf } from './words.js';
import { BLANK, BLANK_BOOK, fitBlank } from './blank.js';
import { ERRANDS, MOTIFS, ERRAND_KEEPS } from './shards.js';
import { REASONS, KEEPS, clean } from './tales.js';
import { CHAPTER } from './book-text.js';

export const TITLE_MAX = 12, NOTE_MAX = 40, X_MAX = 12, RECALL = 20, RECALL_TEAM = 3;
export const LEVELS = [[1, '可以帶一段經歷出門'], [7, '可以替行記題名，隊友也看得見'], [21, '可以帶第二段經歷'], [42, '可以寫一句後記，寫下結局時會出現'], [63, '可以帶第三段經歷']];
export const slots = n => (n >= 63 ? 3 : n >= 21 ? 2 : n >= 1 ? 1 : 0);
const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), num = (n, max) => (Number.isFinite(n) ? Math.max(0, Math.min(max, Math.floor(n))) : 0);
const storyOf = id => (EVENTS.find(e => e.id === id) || {}).s;

/* ---------- 經歷 ---------- */
// 種類：w 改過的字、e 做完的託付、o 只有這個角色才想得到的做法、c 自己的抉擇、d 倒下又回來、s 走過的故事。不認識或資料不全的回傳 null
export function fitRec(r) {
  r = obj(r); const n = num(r.n, 9), base = { k: r.k, n };
  switch (r.k) {
    case 'w': if (r.w === BLANK) { const x = fitBlank(r.x); return has(EDITS, r.e) && x && storyOf(r.e) ? { ...base, e: r.e, w: BLANK, x } : null; } return has(EDITS, r.e) && has(EDITS[r.e].to, r.w) && storyOf(r.e) ? { ...base, e: r.e, w: r.w } : null;
    case 'o': { const t = clean(r.t, 40); return storyOf(r.e) && t ? { ...base, e: r.e, t } : null; }
    case 'c': return has(REASONS, r.y) && (r.i === 0 || r.i === 1) && has(STORIES, r.s) ? { ...base, y: r.y, i: r.i, s: r.s } : null;
    case 'e': return has(ERRANDS, r.s) && has(STORIES, r.s) ? { ...base, s: r.s } : null;
    case 'd': case 's': return has(STORIES, r.s) ? { ...base, s: r.s } : null;
    default: return null;
  }
}
export const recId = r => [r.k, r.e || r.s, r.w || (r.k === 'c' ? r.y + r.i : '')].join(':');
export const recStory = r => r.s || storyOf(r.e);
const bare = x => x.replace(/^[，。]+|[，。]+$/g, '');
const words = (r, name) => { const E = r.k === 'w' && EDITS[r.e]; return { 名字: name, 故事: STORIES[recStory(r)].n, ...(E ? { 舊: E.at, 新: bare(toOf(r.e, r).a), 字: r.x || r.w } : {}), 物: r.k === 'e' ? ERRANDS[r.s].it : '', 做法: r.t || '', 決定: r.k === 'c' ? REASONS[r.y].end.o[r.i].t : '' }; };
export const fillRec = (t, r, name) => { const m = words(r, name); return t.replace(/\{(名字|故事|舊|新|字|物|做法|決定)\}/g, (_, k) => m[k]); };
export const recTitle = r => fillRec({ w: '把「{舊}」改成「{新}」', e: '把{物}帶到別的故事', o: '{做法}', c: '{決定}', d: '倒下之後，又站了起來', s: '走過一趟' }[r.k], r, '');
export const recText = (r, name) => fillRec((r.w === BLANK ? BLANK_BOOK : CHAPTER[r.k])[r.n], r, name);

/* ---------- 一局之中 ---------- */
// 走完了幾稿：翻到下一稿，或者做完這一稿的成長檢定。寫下結局再多兩篇，無限冒險最多再多五篇
export function pagesOf(s, p) {
  const done = Math.max((s.layer || 0) - 1, s.grown || 0), main = Math.min(5, done), n = main + (s.ending ? 5 - main + 2 + Math.max(0, Math.min(5, done - 5)) : 0);
  return n && p && p.kit && p.kit.k === 'empty' ? n + 1 : n;
}
// 記下某人這一局真的做過的事
export function deed(s, id, r) { const p = s.players.find(p => p.id === id); if (!p || p.ai || !(r = fitRec(r))) return; delete r.n; const all = s.deeds || (s.deeds = {}), a = all[id] || (all[id] = []); if (!a.some(x => recId(x) === recId(r))) { a.push(r); if (a.length > 12) a.shift(); } }
// 結束時可選的三件。各類輪流，同一局每次打開都一樣；已經寫過的不再出現，除非沒有別的
export function offers(s, p, have = []) {
  const seed = Math.abs(Math.floor((s.born || 0) / 7)) % 9973, all = [...((s.deeds || {})[p.id] || [])];
  const out = [], put = r => { r = fitRec(r); if (r && out.length < 3 && !out.some(x => recId(x) === recId(r))) out.push({ ...r, n: (seed + out.length * 3 + r.k.charCodeAt(0)) % 10 }); };
  const kinds = ['c', 'o', 'w', 'e', 'd'], turn = kinds.map((_, i) => kinds[(i + seed) % 5]), fresh = all.filter(r => !have.includes(recId(r)));
  for (let i = 0; i < 12 && out.length < 3; i++) for (const k of turn) { const a = fresh.filter(r => r.k === k); if (a[a.length - 1 - i]) put(a[a.length - 1 - i]); }
  const been = [...new Set(s.seen || [])].reverse().map(x => ({ k: 's', s: x })); for (const r of been) if (!have.includes(recId(r))) put(r); for (const r of been) put(r);
  return out;
}

/* ---------- 行囊 ---------- */
// 每局只帶一件。one：加在全隊身上，同一種只算一份。新增一件只要在這裡加一行，並在 engine.js 的 useKits 寫明效果
const weapons = m => (m.items || []).filter(id => has(EQUIP, id) && EQUIP[id].k === 'hand' && !EQUIP[id].own);
export const KITS = {
  empty: { n: '空的行囊', d: '沒有任何幫助。這一局的行記多寫一篇。', how: '一開始便有。', x: '甚麼也沒有帶，所以甚麼都裝得下。', open: () => true },
  ink: { n: '一瓶餘墨', d: '全隊開始時多 4 滴墨，夠多改兩次字。', how: '玩過一局，輸贏都可以。', x: '瓶口有一圈乾了的墨，要用點力才扭得開。', one: true, open: m => m.runs > 0 },
  arm: { n: '慣用的武器', d: '從收藏裡挑一件用過的武器，拿在手上出發。', how: '用過三種武器。', x: '握柄的凹痕，剛好是你的手指。', open: m => weapons(m).length >= 3, of: weapons, name: id => EQUIP[id].n },
  word: { n: '挑好的字', d: '出發時的兩個字，其中一個由你自己選。', how: '改過六個不同的事件。', x: '它在紙包裡睡得很安穩，知道自己會被用上。', one: true, open: m => Object.keys(m.edits || {}).length >= 6, of: () => WORDS, name: w => `「${w}」` },
  shard: { n: '縫裡的碎片', d: '帶着一塊自己選的碎片出發，可以較早走進另一個故事。', how: '完成一次別人的託付。', x: '貼近耳邊，聽得見另一邊有人翻書。', one: true, open: m => (m.keeps || []).some(k => ERRAND_KEEPS.some(e => e.id === k)), of: () => Object.keys(MOTIFS), name: k => `「${MOTIFS[k].n}」` },
  home: { n: '門外的小東西', d: '自己的自我第一次跌到一半時，恢復 3 點。', how: '在故事盡頭，作過三種不同的個人決定。', x: '在你的世界，它很普通。在這裡，它是唯一一件。', open: m => (m.keeps || []).filter(k => KEEPS.some(x => x.id === k)).length >= 3 }
};
// 只核對格式。有沒有解鎖由自己的裝置判斷，和其他角色資料一樣
export function fitKit(k) { k = obj(k); if (!has(KITS, k.k)) return null; const v = { arm: x => has(EQUIP, x) && EQUIP[x].k === 'hand' && !EQUIP[x].own, word: x => WORDS.includes(x), shard: x => has(MOTIFS, x) }[k.k]; return v ? (v(k.v) ? { k: k.k, v: k.v } : null) : { k: k.k }; }
// 帶進房間的行記：篇數、題名、後記、帶着的經歷
export function fitCarry(b) { b = obj(b); const n = num(b.n, 9999); if (!n) return null; const x = (Array.isArray(b.x) ? b.x : []).map(fitRec).filter(Boolean).slice(0, slots(n)), ti = n >= 7 ? clean(b.ti, TITLE_MAX) : '', ps = n >= 42 ? clean(b.ps, NOTE_MAX) : ''; return { n, ...(ti ? { ti } : {}), ...(ps ? { ps } : {}), x }; }

/* ---------- 存檔 ---------- */
const KEEP_RUNS = 60, PER_RUN = 13, born = k => parseInt(k, 36) || 0; // 每局最多 5 稿＋結局 2＋無限 5＋空的行囊 1
export const runKey = b => Math.floor(b || 0).toString(36);
export function fitBook(b) {
  b = obj(b); const p = {}, x = {}, f = { u: num(obj(b.f).u, 1e15), n: num(obj(b.f).n, 99999) }, del = (Array.isArray(b.del) ? b.del : []).filter(k => typeof k === 'string').slice(-60);
  for (const [k, v] of Object.entries(obj(b.p))) if (/^[a-z0-9]{1,12}$/.test(k) && num(v, 42) && (k === 'old' || born(k) > f.u)) p[k] = num(v, k === 'old' ? 42 : PER_RUN);
  const ks = Object.keys(p).filter(k => k !== 'old').sort((a, c) => born(a) - born(c)); while (ks.length > KEEP_RUNS) { const k = ks.shift(); f.n += p[k]; f.u = born(k); delete p[k]; }
  for (const [k, v] of Object.entries(obj(b.x)).slice(0, 40)) { const r = !del.includes(k) && k.length < 24 && fitRec(v); if (r) x[k] = r; }
  return { p, ...(f.n ? { f } : {}), x, del, ti: clean(b.ti, TITLE_MAX), ps: clean(b.ps, NOTE_MAX), tt: Number.isFinite(b.tt) ? b.tt : 0 };
}
export const fitBooks = x => Object.fromEntries(Object.entries(obj(x)).filter(([k]) => k !== '__proto__').map(([k, b]) => [k, fitBook(b)]));
export const fitTodo = a => (Array.isArray(a) ? a : []).map(obj).filter(t => typeof t.b === 'string' && typeof t.c === 'string' && Array.isArray(t.o)).map(t => ({ b: t.b, c: t.c, o: t.o.map(fitRec).filter(Boolean).slice(0, 3), ...(t.e ? { e: 1 } : {}) })).filter(t => t.o.length).slice(-6);
export function fitPacks(x) { const o = {}; for (const [id, k] of Object.entries(obj(x)).slice(-30)) if (id !== '__proto__') { const q = fitKit(k); o[id] = { x: (Array.isArray(obj(k).x) ? k.x : []).filter(i => typeof i === 'string').slice(0, 3), ...(q || {}) }; } return o; }
// 舊存檔折成的篇數：只在第一次讀到沒有行記的資料時計算
export const oldPages = m => Math.min(42, num(m.runs, 999) * 3 + num(m.wins, 999) * 4);
// 兩部裝置的同一本：逐局取較大的篇數，經歷合在一起，題名取較新的
function joinBook(a, b) {
  const f = (obj(a.f).u || 0) >= (obj(b.f).u || 0) ? a.f : b.f, p = { ...b.p }; for (const [k, v] of Object.entries(a.p)) p[k] = Math.max(v, p[k] || 0);
  const n = (a.tt || 0) >= (b.tt || 0) ? a : b; return fitBook({ p, f, x: { ...b.x, ...a.x }, del: [...new Set([...b.del, ...a.del])], ti: n.ti, ps: n.ps, tt: n.tt });
}
const whole = m => ({ ...m, books: m.books || {}, todo: m.todo || [], kit: m.kit || {}, old: m.old || 0, oldT: m.oldT || 0, oldTo: m.oldTo || '' });
export function joinBooks(a, b, gone) {
  a = whole(a); b = whole(b);
  const books = {}; for (const id of new Set([...Object.keys(b.books), ...Object.keys(a.books)])) if (!gone.includes(id)) books[id] = a.books[id] && b.books[id] ? joinBook(a.books[id], b.books[id]) : a.books[id] || b.books[id];
  const oldTo = [a.oldTo, b.oldTo].filter(Boolean).sort()[0] || ''; if (oldTo) for (const [id, q] of Object.entries(books)) if (id !== oldTo && q.p.old) { const { old, ...p } = q.p; books[id] = { ...q, p }; }
  const done = new Set(Object.values(books).flatMap(q => [...Object.keys(q.x), ...q.del])), todo = new Map([...b.todo, ...a.todo].filter(t => !done.has(t.b) && !gone.includes(t.c)).map(t => [t.b, t]));
  return { books, oldTo, old: oldTo ? 0 : Math.max(a.old, b.old), oldT: Math.min(a.oldT || Infinity, b.oldT || Infinity) % Infinity || 0, todo: [...todo.values()].slice(-6), kit: Object.fromEntries(Object.entries({ ...b.kit, ...a.kit }).filter(([id]) => !gone.includes(id))) };
}

/* ---------- 讀寫一位角色的行記 ---------- */
export const bookOf = (m, id) => m.books[id] || fitBook();
export const pages = b => Object.values(b.p).reduce((n, v) => n + v, 0) + (b.f ? b.f.n : 0);
const put = (m, id, b) => { m.books = { ...m.books, [id]: fitBook(b) }; };
// 走完一稿、寫下結局或者完結時記下。回傳有沒有改變
export function record(m, s, p, over) {
  const n = pagesOf(s, p), id = p && p.cid, k = runKey(s.born); if (!n || !id || m.gone.includes(id)) return false;
  const b = bookOf(m, id), more = !b.f || born(k) > b.f.u, was = JSON.stringify([b.p[k], m.todo]); if (more && !(b.p[k] >= n)) put(m, id, { ...b, p: { ...b.p, [k]: n } });
  if (!b.x[k] && !b.del.includes(k)) { const t = { b: k, c: id, o: offers(s, p, Object.values(b.x).map(recId)), ...(over ? { e: 1 } : {}) }, i = m.todo.findIndex(x => x.b === k); m.todo = i < 0 ? [...m.todo, t].slice(-6) : m.todo.map((x, j) => (j === i ? t : x)); }
  return was !== JSON.stringify([bookOf(m, id).p[k], m.todo]);
}
// 選一件寫進行記；swap 是要換走的一段。r 為 null 表示這一局不寫
export function write(m, k, i, swap) {
  const t = m.todo.find(x => x.b === k); if (!t) return false; const b = bookOf(m, t.c), r = t.o[i], full = Object.keys(b.x).length >= X_MAX; if (r && full && !b.x[swap]) return false;
  const x = { ...b.x }, del = [...b.del]; if (r) { if (full) { delete x[swap]; del.push(swap); } x[k] = r; } else del.push(k);
  put(m, t.c, { ...b, x, del }); m.todo = m.todo.filter(y => y !== t); return true;
}
// 以前改過的字：只限轉換之前的，而且當時的角色同名
export function oldEdits(m, c) { const b = bookOf(m, c.id); return m.oldT ? Object.entries(m.edits).filter(([ev, e]) => e.n === c.name && e.t < m.oldT && !b.x['o:' + ev] && !b.del.includes('o:' + ev)).map(([ev, e]) => [ev, fitRec({ k: 'w', e: ev, w: e.w, n: Object.keys(EDITS).indexOf(ev) * 3 % 10 })]).filter(x => x[1]) : []; }
export function writeOld(m, c, ev) { const b = bookOf(m, c.id), r = oldEdits(m, c).find(x => x[0] === ev); if (!r || Object.keys(b.x).length >= X_MAX) return false; put(m, c.id, { ...b, x: { ...b.x, ['o:' + ev]: r[1] } }); return true; }
// 放棄了的一局：照樣可以補寫
export const close = (m, k) => { m.todo = m.todo.map(t => (t.b === k ? { ...t, e: 1 } : t)); };
export function giveOld(m, id) { if (!m.old || m.oldTo) return false; const b = bookOf(m, id); put(m, id, { ...b, p: { ...b.p, old: m.old } }); m.old = 0; m.oldTo = id; return true; }
export function sign(m, id, x) { const b = bookOf(m, id); put(m, id, { ...b, ...x, tt: Date.now() }); }
export function drop(m, id) { m.books = { ...m.books }; delete m.books[id]; m.todo = m.todo.filter(t => t.c !== id); m.kit = { ...m.kit }; delete m.kit[id]; }
// 出發前的選擇。沒有選過的，預設帶最新的經歷和空的行囊
export function packOf(m, id) {
  const b = bookOf(m, id), n = slots(pages(b)), q = m.kit[id], x = (q ? q.x.filter(k => b.x[k]) : Object.keys(b.x).slice(-n)).slice(0, n), k = q && fitKit(q);
  const K = k && KITS[k.k]; return { x, ...(K && K.open(m) && (!K.of || K.of(m).includes(k.v)) ? k : { k: 'empty' }) };
}
export const setPack = (m, id, q) => { m.kit = fitPacks({ ...m.kit, [id]: { ...packOf(m, id), ...q } }); };
export function carryOf(m, id) { const b = bookOf(m, id), q = packOf(m, id); return { bk: fitCarry({ n: pages(b), ti: b.ti, ps: b.ps, x: q.x.map(k => b.x[k]) }), kit: fitKit(q) }; }
