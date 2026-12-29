// 十二個故事的正文，每個故事一個檔案。加故事：加一個檔案，再在這裡加一行；故事的名稱、敵人、碎片和託付放在 content.js、shards.js 或 src/stories/
import * as hood from './hood.js';
import * as candy from './candy.js';
import * as mermaid from './mermaid.js';
import * as snow from './snow.js';
import * as maze from './maze.js';
import * as skin from './skin.js';
import * as bird from './bird.js';
import * as raksha from './raksha.js';
import * as perseus from './perseus.js';
import * as rapunzel from './rapunzel.js';
import * as seven from './seven.js';
import * as sirens from './sirens.js';
import * as candyMore from './more/candy.js';
import * as rakshaMore from './more/raksha.js';
import * as rapunzelMore from './more/rapunzel.js';
import { EDITS2, MARKS, SOFTEN } from '../edits2.js';
// 三幕的原樣，只供更新前已走到一半的冒險使用
export const THREE = { hood, candy, mermaid, snow, maze, skin, bird, raksha, perseus, rapunzel, seven, sirens };
// 加長了的故事：把加寫的一幕按 ORDER 插進去。想再加長一個故事，在 more/ 加一個檔案，再在這裡加一行
export const MORE = { candy: candyMore, raksha: rakshaMore, rapunzel: rapunzelMore };
const longer = (m, x) => ({ ...m, ACTS: x.ORDER.map((id, i) => { const a = id === x.ACT.id ? x.ACT : m.ACTS.find(a => a.id === id); return { ...a, ...(x.GO[id] ? { go: x.GO[id] } : {}), ...(i === x.ORDER.length - 1 ? { since: { ...a.since, ...x.SINCE } } : {}) }; }) });
export const DATA = Object.fromEntries(Object.entries(THREE).map(([k, m]) => [k, MORE[k] ? longer(m, MORE[k]) : m]));
export const ALL_ACTS = Object.values(DATA).flatMap(m => m.ACTS);

// 改字的正文（src/edits2.js）補回的記號、換過的可改詞和緩和過的效果，套用到各幕的資料上
const actOf = id => ALL_ACTS.find(a => a.id === id);
for (const [id, w, mark, x] of MARKS) { const m = Object.values(DATA).find(m => m.ACTS.some(a => a.id === id)), last = m.ACTS[m.ACTS.length - 1]; actOf(id).editMark = { ...actOf(id).editMark, [w]: mark }; last.since = { ...last.since, [mark]: x }; }
for (const a of ALL_ACTS) if (EDITS2[a.id].at) a.edit.at = EDITS2[a.id].at;
for (const [id, t, k, fx] of SOFTEN) actOf(id).o.find(o => o.t.startsWith(t))[k] = fx;
