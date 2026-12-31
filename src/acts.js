// 各幕依次出現的規則所用的資料，由 src/acts/ 各檔案整理出來。每個檔案的欄位：
// STORY 開場；MUT_HERE 十二種異變各一句；PATHS_HERE 岔路的句子（event2、event3 分別通往檔案內的第二、第三幕）
// ACTS 各幕：mark 選項留給後面用的記號、editMark 改了某個字才有的記號、go 完結後接往下一幕的句子、since 最後一幕開頭按記號加的一句、indoor 室內不顯示環境句、
//   ways 外貌、技能或特質的專屬做法、origin 某種特質的做法、edit 可以改的詞
// END 結尾：since 按最後一幕的記號（另有 edit 改了字、fight 打了起來、none 其他），mess 其中一段；有 no 這個記號時不抽那一段
// 每個故事的幕數不一樣。加長了的故事，加寫的部分在 src/acts/more/
import { DATA, THREE, MID, MORE } from './acts/index.js'; import { MUTS_NEW } from './muts-text.js';
const act = (a, b) => ({ id: a.id, ...(b ? { b } : {}), st: (a.o.find(o => o.st) || {}).st, marks: a.o.map(o => o.mark || ''), editMark: a.editMark || {}, go: a.go || '', since: a.since || null, indoor: !!a.indoor }); // b：這是哪一幕的另一種寫法
const build = (k, m) => ({ mut: { ...Object.fromEntries(Object.entries(MUTS_NEW).filter(([, x]) => x.here[k]).map(([id, x]) => [id, x.here[k]])), ...m.MUT_HERE }, end: m.END, paths: { ...m.PATHS_HERE, to: { [THREE[k].ACTS[1].id]: m.PATHS_HERE.event2, [THREE[k].ACTS[2].id]: m.PATHS_HERE.event3, ...MORE[k].PATHS } }, acts: m.ACTS.map(a => act(a)), ...(m.ALT ? { alt: Object.fromEntries(Object.entries(m.ALT).map(([b, l]) => [b, l.map(a => act(a, b))])) } : {}) }), all = D => Object.fromEntries(Object.entries(D).map(([k, m]) => [k, build(k, m)]));
export const ACTS = all(DATA);
export const ACTS_OLD = all(THREE), ACTS_MID = all(MID); // 更新前走到一半的一稿照舊走完：v0.41 或以前三幕，v0.42 至 v0.50 只有三個故事是四幕
// 其他寫法的編號對回第一款。岔路、節點和託付都按第一款的編號寫
const FIRST = Object.fromEntries(Object.values(ACTS).flatMap(A => Object.values(A.alt || {}).flat().map(a => [a.id, a.b])));
export const firstOf = id => (Object.hasOwn(FIRST, id) ? FIRST[id] : id);
// 帳號見過哪些寫法，最近見過的排在最後。只記有多款寫法的幕
const VARY = new Set(Object.values(ACTS).flatMap(A => Object.entries(A.alt || {}).flatMap(([b, l]) => [b, ...l.map(a => a.id)])));
export const varies = id => VARY.has(id), fitVa = a => (Array.isArray(a) ? [...new Set(a.slice().reverse())].filter(id => VARY.has(id)).reverse() : []);
export const RULE = Object.fromEntries(Object.entries(MORE).map(([k, m]) => [k, m.RULE]));
export const RULED = ['candy', 'raksha', 'rapunzel']; // v0.50 或以前已經有自己現象的故事
// 每個故事自己的營火、攤檔、戰鬥句，以及用到角色的世界和重要之物的句子
export const LOCAL = Object.fromEntries(Object.entries(MORE).map(([k, { REST, DEAR, WORLD, SHOP, FIGHT }]) => [k, { REST, DEAR, WORLD, SHOP, FIGHT }]));
// 玩家看過哪些結尾：{ 故事: [編號] }。不認識的一律不要
export function fitCoda(x) { const o = {}; for (const k of Object.keys(ACTS)) { const a = x && typeof x === 'object' && Object.hasOwn(x, k) && x[k]; if (Array.isArray(a)) { const b = [...new Set(a)].filter(i => Number.isInteger(i) && ACTS[k].end.mess[i]); if (b.length) o[k] = b; } } return o; }
