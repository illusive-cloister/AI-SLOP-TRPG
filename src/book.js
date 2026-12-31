// 局外成長：每個角色一本行記，整個帳號一個行囊。這裡只有規則和資料整理，不碰畫面和存檔。
// 帳號資料（meta）內的欄位：
//   books[角色] = { p: { 哪一局: 篇數 }, f: { u, n } 較早的局數合成一項, x: { 哪一局或 o:事件: 經歷 }, del: [不再顯示的經歷], ti 題名, ps 後記, tt 改題名或後記的時間 }
//   past[角色] = { 原來的鍵: 經歷 } 舊頁：只供重看。放在最外層，舊版本的頁面才不會刪去
//   todo = [{ b 哪一局, c 角色, o: [可選的經歷], e: 1 這一局已經完結 }]；old 舊存檔折成的篇數；oldTo 由哪個角色收下；oldT 轉換的時間
//   kit = { 角色: { x: [帶着的經歷], k 裝備一格, v 選了哪一件, kp: { v 紀念品, w 挑好的字 } } }；rep = { 用處: { v 指定的代表, t 時間 } }
//   back = { v 帶回來的裝備或空, t 時間, r 最後一次改動它的一局 }；take = [{ b 哪一局, c 角色, g: [身上的裝備], e }]（v0.55 或以前另有 k: [這一局的紀念品]，讀到便收入收藏）；took = [選過了的局]
//   armOk 有資格挑一件用過的武器、armT 挑了的時間；pn 舊頁的提示：1 未看、2 已看
import { STORIES, EVENTS, EQUIP } from './content.js';
import { WORDS, EDITS, toOf, goodOf } from './words.js';
import { BLANK, BLANK_BOOK, fitBlank } from './blank.js';
import { ERRANDS, MOTIFS, ERRAND_KEEPS, errandId } from './shards.js';
import { WAY } from './origins.js';
import { WAYS } from './ways.js';
import { MT_KEEPS } from './multi.js';
import { P, REP_KEEP } from './plot.js';
import { UI } from './growth.js'; import { REWARD } from './tree.js';
import { REASONS, KEEPS, clean } from './tales.js';
import { CHAPTER } from './book-text.js';

export const TITLE_MAX = 12, NOTE_MAX = 40, X_MAX = 12;
export const LEVELS = [[1, '可以帶一段經歷出門'], [7, '可以替行記題名，隊友也看得見'], [21, '可以帶第二段經歷'], [42, '可以寫一句後記，寫下結局時會出現'], [63, '可以帶第三段經歷']];
export const slots = n => (n >= 63 ? 3 : n >= 21 ? 2 : n >= 1 ? 1 : 0);
const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), num = (n, max) => (Number.isFinite(n) ? Math.max(0, Math.min(max, Math.floor(n))) : 0);
const storyOf = id => (EVENTS.find(e => e.id === id) || {}).s;

/* ---------- 經歷 ---------- */
// 種類：w 改過的字、e 做完的託付、o 只有這個角色才想得到的做法、g 做得特別好的做法。以前的種類只留在舊頁：c 自己的抉擇、d 倒下又回來、s 走過的故事。不認識或資料不全的回傳 null
export function fitRec(r) {
  r = obj(r); const n = num(r.n, 9), base = { k: r.k, n };
  switch (r.k) {
    case 'w': if (r.w === BLANK) { const x = fitBlank(r.x); return has(EDITS, r.e) && x && storyOf(r.e) ? { ...base, e: r.e, w: BLANK, x } : null; } return has(EDITS, r.e) && has(EDITS[r.e].to, r.w) && storyOf(r.e) ? { ...base, e: r.e, w: r.w } : null;
    case 'o': case 'g': { const t = clean(r.t, 40); return storyOf(r.e) && t ? { ...base, e: r.e, t } : null; }
    case 'c': return has(REASONS, r.y) && REASONS[r.y].end.o[r.i] && has(STORIES, r.s) ? { ...base, y: r.y, i: r.i, s: r.s } : null;
    case 'e': return has(ERRANDS, r.s) && has(STORIES, r.s) ? { ...base, s: r.s } : null;
    case 'd': case 's': return has(STORIES, r.s) ? { ...base, s: r.s } : null;
    default: return null;
  }
}
export const recId = r => [r.k, r.e || r.s, r.w || (r.k === 'c' ? r.y + r.i : r.k === 'g' ? r.t : '')].join(':');
export const recStory = r => r.s || storyOf(r.e);
// 現在還用得着嗎：文字改過而找不到的，便移到舊頁
const PUT = /\{([^{}]+)\}/g, safe = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// 做法的原文有外貌的空位，存下來的是填好的句子。對得上便回傳各個空位填了甚麼
export function likeWay(tpl, t) { const keys = [], re = tpl.split(PUT).map((x, i) => (i % 2 ? (keys.push(x), '(.+?)') : safe(x))).join(''), m = t.match(new RegExp(`^${re}$`)); return m && Object.fromEntries(keys.map((k, i) => [k, m[i + 1]])); }
export const wayFor = (e, t) => { for (const w of [...(WAYS[e] || []), ...Object.entries(WAY[e] || {}).map(([k, w]) => ({ ...w, c: 'trait:' + k }))]) { const m = likeWay(w.t, t); if (m) return { w, m }; } return null; };
export function usable(r) {
  if (!r) return false; if (r.k === 'w') return r.w === BLANK ? !!fitBlank(r.x) : !!goodOf(r.e, r.w); if (r.k === 'e') return true; // o（只有這個角色才想得到的做法）由 v0.57 起不再寫進行記，因為本來就會出現；寫下了的移到舊頁
  return r.k === 'g' && EVENTS.some(e => e.id === r.e && e.o.some(o => o.st && o.t === r.t));
}
const bare = x => x.replace(/^[，。]+|[，。]+$/g, '');
const words = (r, name) => { const E = r.k === 'w' && EDITS[r.e]; return { 名字: name, 故事: STORIES[recStory(r)].n, ...(E ? { 舊: E.at, 新: bare(toOf(r.e, r).a), 字: r.x || r.w } : {}), 物: r.k === 'e' ? ERRANDS[r.s].it : '', 做法: r.t || '', 決定: r.k === 'c' ? REASONS[r.y].end.o[r.i].t : '' }; };
export const fillRec = (t, r, name) => { const m = words(r, name); return t.replace(/\{(名字|故事|舊|新|字|物|做法|決定)\}/g, (_, k) => m[k]); };
export const recTitle = r => fillRec({ w: UI.recW, e: UI.recE, o: UI.recO, g: UI.recG, c: '{決定}', d: '倒下之後，又站了起來', s: '走過一趟' }[r.k], r, '');
export const recTip = r => ({ w: UI.recTipW, e: UI.recTipE, o: UI.recTipO, g: UI.recTipG }[r.k] || '');
export const recText = (r, name) => fillRec((r.w === BLANK ? BLANK_BOOK : CHAPTER[r.k])[r.n], r, name);

/* ---------- 一局之中 ---------- */
// 走完了幾稿：翻到下一稿，或者做完這一稿的成長檢定。寫下結局再多幾篇，按難度而定，無限冒險最多再多五篇
export function pagesOf(s, p) {
  const done = Math.max((s.layer || 0) - 1, s.grown || 0), main = Math.min(5, done), n = main + (s.ending ? 5 - main + REWARD[(s.settings || {}).diff || 1].end + Math.max(0, Math.min(5, done - 5)) : 0);
  return n && p && p.kit && p.kit.k === 'empty' && !p.kp ? n + 1 : n;
}
// 記下某人這一局真的做過的事
export function deed(s, id, r) { const p = s.players.find(p => p.id === id); if (!p || p.ai || !(r = fitRec(r))) return; delete r.n; const all = s.deeds || (s.deeds = {}), a = all[id] || (all[id] = []); if (!a.some(x => recId(x) === recId(r))) { a.push(r); if (a.length > 12) a.shift(); } }
// 結束時可選的三件：只有再走到同一幕用得着的事。各類輪流，同一局每次打開都一樣；行記裡已經有的不再出現
export function offers(s, p, have = []) {
  const seed = Math.abs(Math.floor((s.born || 0) / 7)) % 9973, all = ((s.deeds || {})[p.id] || []).filter(usable);
  const out = [], put = r => { r = fitRec(r); if (r && out.length < 3 && !out.some(x => recId(x) === recId(r))) out.push({ ...r, n: (seed + out.length * 3 + r.k.charCodeAt(0)) % 10 }); };
  const kinds = ['w', 'e', 'g'], turn = kinds.map((_, i) => kinds[(i + seed) % 3]);
  for (let i = 0; i < 12 && out.length < 3; i++) for (const k of turn) { const a = all.filter(r => r.k === k && !have.includes(recId(r))); if (a.length > i) put(a[a.length - 1 - i]); }
  return out;
}

/* ---------- 行囊 ---------- */
// 裝備和紀念品各佔一格，兩格都可以空着。p.kit 是裝備一格（或下面的常備），p.kp 是紀念品一格。one：加在全隊身上，同一種只算一份。效果在 engine.js 的 useKits
const weapons = m => (m.items || []).filter(id => has(EQUIP, id) && EQUIP[id].k === 'hand' && !EQUIP[id].own);
// hid：暫時收起，日後由成長樹解鎖，屆時另佔一格。解鎖資料照舊保留；帶着它們走到一半的冒險不受影響
export const KITS = {
  empty: { n: '甚麼也不帶', d: '兩格都空着的話，這一局的行記多寫一篇。', how: '一開始便有。', x: '甚麼也沒有帶，所以甚麼都裝得下。', open: () => true },
  ink: { n: '一瓶餘墨', d: '全隊開始時多 4 滴墨，夠多改兩次字。', how: '玩過一局，輸贏都可以。', x: '瓶口有一圈乾了的墨，要用點力才扭得開。', one: true, hid: 1, open: m => m.runs > 0 },
  word: { n: '挑好的字', d: '出發時的兩個字，其中一個由你自己選。', how: '改過六個不同的事件。', x: '它在紙包裡睡得很安穩，知道自己會被用上。', one: true, hid: 1, open: m => Object.keys(m.edits || {}).length >= 6, of: () => WORDS, name: w => `「${w}」` }
};
// 紀念品：每一件都有一點用處。shard 開局有一塊碎片、self 和 hp 第一次跌到一半時恢復、word 自己選一個字。solo、multi：只可在那一種冒險帶
const KEEP = new Map([...KEEPS.map(k => [k.id, { ...k, kind: /[13]$/.test(k.id) ? 'hp' : 'self' }]), ...ERRAND_KEEPS.map(k => [k.id, { ...k, kind: 'shard', to: (Object.entries(ERRANDS).find(([e]) => k.id.startsWith(errandId(e)) && /^([0-9]|own)$/.test(k.id.slice(errandId(e).length))) || [])[1]?.to }]), ...MT_KEEPS.map(k => [k.id, { ...k, kind: 'word', multi: 1 }]), ['p:end', { id: 'p:end', n: P.DUEL.end.k, d: P.DUEL.end.d, kind: 'word', solo: 1 }], [REP_KEEP, { id: REP_KEEP, n: P.REPORT.k, d: P.REPORT.d, kind: 'word', solo: 1 }]]);
export const keepOf = id => KEEP.get(id) || null;
export const keepText = k => UI.keep[k.kind].replace('{碎片}', () => (k.to ? MOTIFS[k.to].n : ''));
export const keepOk = (id, solo) => { const k = keepOf(id); return !!k && !(solo ? k.multi : k.solo); };
export const oneOf = q => (!q ? '' : !q.k ? { shard: 'shard', word: 'word' }[(keepOf(q.v) || {}).kind] || '' : (KITS[q.k] || {}).one ? q.k : ''); // 加在全隊身上的是哪一種。沒有 k 的是紀念品
export const keepName = q => keepOf(q.v).n + (q.w ? `「${q.w}」` : ''), kitName = q => (!q ? KITS.empty.n : q.k === 'back' ? EQUIP[q.v].n : KITS[q.k] ? KITS[q.k].n + (KITS[q.k].of ? KITS[q.k].name(q.v) : '') : KITS.empty.n);
// 只核對格式。有沒有得到由自己的裝置判斷，和其他角色資料一樣
export const canBring = id => has(EQUIP, id) && !EQUIP[id].own;
export function fitKeep(q) { q = obj(q); const k = keepOf(q.v); return k ? { v: q.v, ...(k.kind === 'word' ? { w: WORDS.includes(q.w) ? q.w : WORDS[0] } : {}) } : null; }
export function fitKit(q) {
  q = obj(q); if (q.k === 'back') return canBring(q.v) ? { k: 'back', v: q.v } : null;
  if (!has(KITS, q.k)) return null; return q.k === 'word' ? (WORDS.includes(q.v) ? { k: q.k, v: q.v } : null) : { k: q.k };
}
// 帶進新房間的兩格。收起了的常備一律當作空着；舊版本的紀念品放在裝備一格，移到自己的一格
export function roomBag(q, kp) { const old = obj(q).k === 'keep' && fitKeep(q), k = old ? { k: 'empty' } : fitKit(q), y = fitKeep(kp) || old; return { ...(k ? { kit: (KITS[k.k] || {}).hid ? { k: 'empty' } : k } : {}), ...(y ? { kp: y } : {}) }; }
// 以前的行囊：碎片和門外的小東西改為相配的紀念品，慣用的武器改為挑一件帶回來
function newKit(q, keeps) {
  const own = f => keeps.find(id => { const k = keepOf(id); return k && f(k); }); if (q.k === 'home') { const v = own(k => k.kind === 'self' || k.kind === 'hp'); return v ? { ...q, k: 'keep', v } : q; }
  if (q.k === 'shard') { const v = own(k => k.kind === 'shard' && k.to === q.v) || own(k => k.kind === 'shard'); return v ? { ...q, k: 'keep', v } : q; } return q;
}
// 帶進房間的行記：篇數、題名、後記、帶着的經歷
export function fitCarry(b) { b = obj(b); const n = num(b.n, 9999); if (!n) return null; const x = (Array.isArray(b.x) ? b.x : []).map(fitRec).filter(Boolean).slice(0, slots(n)), ti = n >= 7 ? clean(b.ti, TITLE_MAX) : '', ps = n >= 42 ? clean(b.ps, NOTE_MAX) : ''; return { n, ...(ti ? { ti } : {}), ...(ps ? { ps } : {}), x }; }

/* ---------- 存檔 ---------- */
const KEEP_RUNS = 60, PER_RUN = 18, born = k => parseInt(k, 36) || 0; // 每局最多 5 稿＋結局 7＋無限 5＋空的行囊 1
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
export function fitPacks(x, keeps = []) { const o = {}; for (const [id, k0] of Object.entries(obj(x)).slice(-30)) if (id !== '__proto__') { const k = newKit(obj(k0), keeps), old = k.k === 'keep' && fitKeep(k), q = old ? { k: 'empty' } : fitKit(k), kp = fitKeep(k.kp) || old; o[id] = { x: (Array.isArray(obj(k).x) ? k.x : []).filter(i => typeof i === 'string').slice(0, 3), ...(q || {}), ...(kp ? { kp } : {}) }; } return o; }
export const fitRep = x => Object.fromEntries(Object.entries(obj(x)).filter(([k, r]) => /^[a-z]{2,5}(:[a-z]{1,12})?$/.test(k) && k !== '__proto__' && typeof obj(r).v === 'string' && Number.isFinite(r.t)).map(([k, r]) => [k, { v: r.v.slice(0, 24), t: r.t }]));
// 舊頁。同一個鍵已在舊頁，便由 x 拿走
export const fitPast = x => Object.fromEntries(Object.entries(obj(x)).filter(([id]) => id !== '__proto__').map(([id, a]) => [id, Object.fromEntries(Object.entries(obj(a)).filter(([k]) => k.length < 24 && k !== '__proto__').map(([k, r]) => [k, fitRec(r)]).filter(x => x[1]))]).filter(([, a]) => Object.keys(a).length));
export const fitBack = b => { b = obj(b); return { v: canBring(b.v) ? b.v : '', t: Number.isFinite(b.t) ? b.t : 0, r: typeof b.r === 'string' ? b.r.slice(0, 12) : '' }; };
const strs = (a, f) => (Array.isArray(a) ? a : []).filter(x => typeof x === 'string' && f(x));
// 舊資料：未決定帶不帶的紀念品
export const takeKeeps = a => [...new Set((Array.isArray(a) ? a : []).flatMap(t => strs(obj(t).k, id => !!keepOf(id))))];
export const fitTake = a => (Array.isArray(a) ? a : []).map(obj).filter(t => typeof t.b === 'string' && typeof t.c === 'string').map(t => ({ b: t.b, c: t.c, g: strs(t.g, canBring).slice(0, 5), ...(t.solo ? { solo: 1 } : {}), ...(t.e ? { e: 1 } : {}) })).filter(t => t.g.length).slice(-3);
export const fitTook = a => [...new Set(strs(a, x => /^[a-z0-9]{1,12}$/.test(x)))].slice(-20);
// 每次讀取和合併都跑一次，跑多少次結果都一樣：用不着的經歷連原來的鍵移到舊頁，未寫完的一篇只留下用得着的
const DAY6 = 216e5;
export function convert(m) {
  const past = fitPast(m.past), add = (id, k, r) => { past[id] = { ...past[id], [k]: r }; }; m.books = { ...m.books };
  for (const [id, b] of Object.entries(m.books)) { const x = {}; for (const [k, r] of Object.entries(b.x)) if (!(past[id] || {})[k]) { if (usable(r)) x[k] = r; else add(id, k, r); } if (Object.keys(x).length !== Object.keys(b.x).length) m.books[id] = { ...b, x }; }
  m.todo = m.todo.map(t => { const o = t.o.filter(usable); if (!o.length && (t.e || Date.now() - born(t.b) > DAY6)) add(t.c, 't:' + t.b, t.o[0]); return { ...t, o }; }).filter(t => t.o.length && !(past[t.c] || {})[t.b]);
  m.past = past; return m;
}
// 第一次由舊版本讀到的資料：用過三種武器的，可以挑一件；有東西移到舊頁的，打開行記時說一聲
export const firstTime = m => { m.armOk = weapons(m).length >= 3 ? 1 : 0; m.pn = Object.keys(m.past).length ? 1 : 0; };
// 舊存檔折成的篇數：只在第一次讀到沒有行記的資料時計算
export const oldPages = m => Math.min(42, num(m.runs, 999) * 3 + num(m.wins, 999) * 4);
// 兩部裝置的同一本：逐局取較大的篇數，經歷合在一起，題名取較新的
function joinBook(a, b) {
  const f = (obj(a.f).u || 0) >= (obj(b.f).u || 0) ? a.f : b.f, p = { ...b.p }; for (const [k, v] of Object.entries(a.p)) p[k] = Math.max(v, p[k] || 0);
  const n = (a.tt || 0) >= (b.tt || 0) ? a : b; return fitBook({ p, f, x: { ...b.x, ...a.x }, del: [...new Set([...b.del, ...a.del])], ti: n.ti, ps: n.ps, tt: n.tt });
}
const whole = m => ({ ...m, books: m.books || {}, todo: m.todo || [], kit: m.kit || {}, past: m.past || {}, back: fitBack(m.back), take: m.take || [], took: m.took || [], old: m.old || 0, oldT: m.oldT || 0, oldTo: m.oldTo || '' });
export function joinBooks(a, b, gone) {
  a = whole(a); b = whole(b);
  const books = {}; for (const id of new Set([...Object.keys(b.books), ...Object.keys(a.books)])) if (!gone.includes(id)) books[id] = a.books[id] && b.books[id] ? joinBook(a.books[id], b.books[id]) : a.books[id] || b.books[id];
  const oldTo = [a.oldTo, b.oldTo].filter(Boolean).sort()[0] || ''; if (oldTo) for (const [id, q] of Object.entries(books)) if (id !== oldTo && q.p.old) { const { old, ...p } = q.p; books[id] = { ...q, p }; }
  const past = {}; for (const id of new Set([...Object.keys(b.past), ...Object.keys(a.past)])) if (!gone.includes(id)) past[id] = { ...b.past[id], ...a.past[id] };
  const took = fitTook([...b.took, ...a.took]), take = [...new Map([...b.take, ...a.take].filter(t => !took.includes(t.b) && !gone.includes(t.c)).map(t => [t.b, t])).values()];
  const done = new Set([...Object.values(books).flatMap(q => [...Object.keys(q.x), ...q.del]), ...Object.values(past).flatMap(Object.keys)]), todo = new Map([...b.todo, ...a.todo].filter(t => !done.has(t.b) && !gone.includes(t.c)).map(t => [t.b, t]));
  return convert({ books, past, back: a.back.t >= b.back.t ? a.back : b.back, take: fitTake(take), took, armOk: Math.max(a.armOk || 0, b.armOk || 0), armT: Math.max(a.armT || 0, b.armT || 0), pn: Math.max(a.pn || 0, b.pn || 0), oldTo, old: oldTo ? 0 : Math.max(a.old, b.old), oldT: Math.min(a.oldT || Infinity, b.oldT || Infinity) % Infinity || 0, todo: [...todo.values()].slice(-6), kit: Object.fromEntries(Object.entries({ ...b.kit, ...a.kit }).filter(([id]) => !gone.includes(id))) });
}

/* ---------- 讀寫一位角色的行記 ---------- */
export const oldPast = (m, id) => (m.past || {})[id] || {};
export const bookOf = (m, id) => m.books[id] || fitBook();
export const pages = b => Object.values(b.p).reduce((n, v) => n + v, 0) + (b.f ? b.f.n : 0);
const put = (m, id, b) => { m.books = { ...m.books, [id]: fitBook(b) }; };
// 走完一稿、寫下結局或者完結時記下。回傳有沒有改變
export function record(m, s, p, over) {
  const n = pagesOf(s, p), id = p && p.cid, k = runKey(s.born); if (!n || !id || m.gone.includes(id)) return false;
  const b = bookOf(m, id), more = !b.f || born(k) > b.f.u, was = JSON.stringify([b.p[k], m.todo]); if (more && !(b.p[k] >= n)) put(m, id, { ...b, p: { ...b.p, [k]: n } });
  const o = b.x[k] || b.del.includes(k) || (oldPast(m, id)[k]) ? [] : offers(s, p, Object.values(b.x).map(recId));
  if (o.length) { const t = { b: k, c: id, o, ...(over ? { e: 1 } : {}) }, i = m.todo.findIndex(x => x.b === k); m.todo = i < 0 ? [...m.todo, t].slice(-6) : m.todo.map((x, j) => (j === i ? t : x)); }
  return was !== JSON.stringify([bookOf(m, id).p[k], m.todo]);
}
// 選一件寫進行記；swap 是要換走的一段，放進舊頁。r 為 null 表示這一局不寫
export function write(m, k, i, swap) {
  const t = m.todo.find(x => x.b === k); if (!t) return false; const b = bookOf(m, t.c), r = t.o[i], full = Object.keys(b.x).length >= X_MAX; if (r && full && !b.x[swap]) return false;
  const x = { ...b.x }, del = [...b.del]; if (r) { if (full) { m.past = { ...m.past, [t.c]: { ...oldPast(m, t.c), [swap]: x[swap] } }; delete x[swap]; } x[k] = r; } else del.push(k);
  put(m, t.c, { ...b, x, del }); m.todo = m.todo.filter(y => y !== t); return true;
}
// 以前改過的字：只限轉換之前的，而且當時的角色同名
export function oldEdits(m, c) { const b = bookOf(m, c.id); return m.oldT ? Object.entries(m.edits).filter(([ev, e]) => e.n === c.name && e.t < m.oldT && !b.x['o:' + ev] && !b.del.includes('o:' + ev)).map(([ev, e]) => [ev, fitRec({ k: 'w', e: ev, w: e.w, n: Object.keys(EDITS).indexOf(ev) * 3 % 10 })]).filter(x => usable(x[1]) && !oldPast(m, c.id)['o:' + x[0]]) : []; }
export function writeOld(m, c, ev) { const b = bookOf(m, c.id), r = oldEdits(m, c).find(x => x[0] === ev); if (!r || Object.keys(b.x).length >= X_MAX) return false; put(m, c.id, { ...b, x: { ...b.x, ['o:' + ev]: r[1] } }); return true; }
// 放棄了的一局：照樣可以補寫
export const close = (m, k) => { m.todo = m.todo.map(t => (t.b === k ? { ...t, e: 1 } : t)); };
export function giveOld(m, id) { if (!m.old || m.oldTo) return false; const b = bookOf(m, id); put(m, id, { ...b, p: { ...b.p, old: m.old } }); m.old = 0; m.oldTo = id; return true; }
export function sign(m, id, x) { const b = bookOf(m, id); put(m, id, { ...b, ...x, tt: Date.now() }); }
export function drop(m, id) { m.books = { ...m.books }; delete m.books[id]; m.todo = m.todo.filter(t => t.c !== id); m.kit = { ...m.kit }; delete m.kit[id]; m.past = { ...m.past }; delete m.past[id]; m.take = (m.take || []).filter(t => t.c !== id); if (m.grow && m.grow.c && m.grow.c[id]) { const { [id]: _, ...c } = m.grow.c; m.grow = { ...m.grow, c }; } }
// 帶得了嗎：裝備要在手上，紀念品要得到過，而且這一種冒險可以帶。solo 省略時不分單人多人
export function kitOk(m, q) { if (!q) return false; if (q.k === 'back') return !!q.v && (m.back || {}).v === q.v; const K = KITS[q.k]; return !!K && !K.hid && K.open(m); }
// 同一種用處的紀念品，出門時當作同一款。單人和多人限定的分開。一款由一件作代表：在收藏指定了的一件，否則是最新得到的。
// 沒有記下得到的時間，但存檔一向由舊至新排列，所以排在最後的當作最新
export const sortOf = k => k.kind + (k.to ? ':' + k.to : k.solo ? ':solo' : k.multi ? ':multi' : '');
export const sameSort = (m, id) => { const k = keepOf(id); return k ? (m.keeps || []).map(keepOf).filter(y => y && sortOf(y) === sortOf(k)) : []; };
export function repOf(m, id) { const a = sameSort(m, id), r = a.length && obj((m.rep || {})[sortOf(a[0])]).v; return a.length ? (a.find(y => y.id === r) || a[a.length - 1]).id : ''; }
export const chosen = (m, id) => { const k = keepOf(id); return !!k && obj((m.rep || {})[sortOf(k)]).v === id; };
// 指定代表；再按一次便改回最新的一件
export function setRep(m, id) { const k = keepOf(id); if (!k || !(m.keeps || []).includes(id)) return false; const g = sortOf(k), was = obj((m.rep || {})[g]); m.rep = { ...m.rep, [g]: { v: was.v === id ? '' : id, t: Math.max(Date.now(), (was.t || 0) + 1) } }; return true; }
export const joinRep = (a, b) => { const o = { ...fitRep(b) }; for (const [k, r] of Object.entries(fitRep(a))) if (!o[k] || r.t >= o[k].t) o[k] = r; return o; };
// 每一款一件，次序跟存檔一樣，最新的在前
export const sorts = m => { const o = new Map(); for (const id of m.keeps || []) { const k = keepOf(id); if (k) { o.delete(sortOf(k)); o.set(sortOf(k), k); } } return [...o.values()].reverse().map(k => keepOf(repOf(m, k.id))); };
// 出發前的選擇。沒有選過的，預設帶最新的經歷，兩格都空着
export function packOf(m, id, solo) {
  const b = bookOf(m, id), n = slots(pages(b)), q = m.kit[id], x = (q ? q.x.filter(k => b.x[k]) : Object.keys(b.x).slice(-n)).slice(0, n), k = q && fitKit(q), y = q && fitKeep(q.kp), r = y && repOf(m, y.v), kp = r && (solo === undefined || keepOk(r, solo)) ? fitKeep({ ...y, v: r }) : null;
  return { x, ...(kitOk(m, k) ? k : { k: 'empty' }), ...(kp ? { kp } : {}) };
}
export const setPack = (m, id, q) => { m.kit = fitPacks({ ...m.kit, [id]: { ...packOf(m, id), ...q } }); };
export function carryOf(m, id, solo) { const b = bookOf(m, id), q = packOf(m, id, solo); return { bk: fitCarry({ n: pages(b), ti: b.ti, ps: b.ps, x: q.x.map(k => b.x[k]) }), kit: fitKit(q), kp: q.kp || null }; }

/* ---------- 紀念品和帶回來的裝備 ---------- */
// 這一局得到的紀念品，全部自動收入收藏。s.keeps 是全隊的，個人的結局另記在 p.q.e
export const keepsNow = (s, p) => [...new Set([...(p && p.q && p.q.e !== undefined ? [((p.tale || {}).y || 'stray') + p.q.e] : []), ...(s.keeps || [])])].filter(id => keepOf(id));
export function gainKeeps(m, s, p) { const n = keepsNow(s, p).filter(id => !m.keeps.includes(id)); if (!p || !n.length) return false; m.keeps = [...m.keeps, ...n]; return true; }
const tick = b => Math.max(Date.now(), (fitBack(b).t || 0) + 1); // 一定比上一次新，兩部裝置合併時才分得出先後
// 出發了：帶着的裝備由這一刻起只在房間裡，倒下或放棄便沒有了。同一局只清一次，不會清走這一局帶回來的
export function leftHome(m, s, p) { const k = runKey(s.born), b = fitBack(m.back); if (!p || !p.kit || p.kit.k !== 'back' || b.r === k || b.v !== p.kit.v) return false; m.back = { v: '', t: tick(b), r: k }; return true; }
// 寫下結局之後，記下可以帶走哪些
export function offerTake(m, s, p, over) {
  const k = runKey(s.born); if (!s.ending || !p || !p.cid || m.gone.includes(p.cid) || m.took.includes(k)) return false;
  const g = ['hand', 'head', 'body', 'feet', 'charm'].map(x => p[x]).filter(canBring);
  const t = fitTake([{ b: k, c: p.cid, g, solo: !s.purse, e: over }])[0], was = m.take.find(x => x.b === k); if (JSON.stringify(t) === JSON.stringify(was)) return false;
  m.take = fitTake([...m.take.filter(x => x.b !== k), ...(t ? [t] : [])]); return true;
}
// v：g:裝備，或空（甚麼也不帶）。每局只可以選一次
export function take(m, b, v) {
  const t = m.take.find(x => x.b === b), [k, id] = [v[0], v.slice(2)]; if (!t || (v && !(k === 'g' && t.g.includes(id)))) return false;
  if (k === 'g') { m.back = { v: id, t: tick(m.back), r: b }; setPack(m, t.c, { k: 'back', v: id }); }
  m.take = m.take.filter(x => x !== t); m.took = fitTook([...m.took, b]); return true;
}
// 用過三種武器的舊帳號，可以挑一件當作已經帶回來。只有一次
export const armList = m => (m.armOk && !m.armT ? weapons(m) : []);
export function pickArm(m, id, who) { if (!armList(m).includes(id)) return false; m.armT = Date.now(); m.back = { v: id, t: tick(m.back), r: '' }; if (who) setPack(m, who, { k: 'back', v: id }); return true; }
