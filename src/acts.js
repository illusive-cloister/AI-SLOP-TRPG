// 三幕依次出現的規則所用的資料，由 src/acts/ 各檔案整理出來。每個檔案的欄位：
// STORY 開場；MUT_HERE 八種異變各一句；PATHS_HERE 岔路的句子（event2、event3 分別通往第二、第三幕）
// ACTS 三幕：mark 選項留給後面用的記號、editMark 改了某個字才有的記號、go 完結後接往下一幕的句子、since 第三幕開頭按記號加的一句、indoor 室內不顯示環境句、
//   ways 外貌、技能或特質的專屬做法、origin 某種特質的做法、edit 可以改的詞
// END 結尾：since 按第三幕的記號（另有 edit 改了字、fight 打了起來、none 其他），mess 其中一段；有 no 這個記號時不抽那一段
import { DATA } from './acts/index.js';
export const ACT_N = 3;
export const ACTS = Object.fromEntries(Object.entries(DATA).map(([k, m]) => [k, { mut: m.MUT_HERE, paths: m.PATHS_HERE, end: m.END, acts: m.ACTS.map(a => ({ id: a.id, marks: a.o.map(o => o.mark || ''), editMark: a.editMark || {}, go: a.go || '', since: a.since || null, indoor: !!a.indoor })) }]));
// 玩家看過哪些結尾：{ 故事: [編號] }。不認識的一律不要
export function fitCoda(x) { const o = {}; for (const k of Object.keys(ACTS)) { const a = x && typeof x === 'object' && Object.hasOwn(x, k) && x[k]; if (Array.isArray(a)) { const b = [...new Set(a)].filter(i => Number.isInteger(i) && ACTS[k].end.mess[i]); if (b.length) o[k] = b; } } return o; }
