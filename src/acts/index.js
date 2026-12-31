import { WAY as WAY58 } from '../fight-text.js';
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
import * as hoodMore from './more/hood.js';
import * as mazeMore from './more/maze.js';
import * as birdMore from './more/bird.js';
import * as snowMore from './more/snow.js';
import * as mermaidMore from './more/mermaid.js';
import * as perseusMore from './more/perseus.js';
import * as skinMore from './more/skin.js';
import * as sevenMore from './more/seven.js';
import * as sirensMore from './more/sirens.js';
import * as raksha5 from './more/raksha5.js';
import * as trio from './more/trio.js';
import { EDITS2, MARKS, SOFTEN } from '../edits2.js'; import { mergeInto } from '../stories/index.js';
import { GOOD_NEW } from '../more.js'; import { PLAIN_NEW } from '../plain-new.js';
// 三幕的原樣，只供更新前已走到一半的冒險使用
export const THREE = { hood, candy, mermaid, snow, maze, skin, bird, raksha, perseus, rapunzel, seven, sirens };
// v0.42 至 v0.50 加長過的三個故事
const MORE1 = { candy: candyMore, raksha: rakshaMore, rapunzel: rapunzelMore };
const rakshaAll = { ...rakshaMore, ORDER: raksha5.ORDER, ACTS: [rakshaMore.ACT, ...raksha5.ACTS], GO: { ...rakshaMore.GO, ...raksha5.GO }, SINCE: { ...rakshaMore.SINCE, ...raksha5.SINCE }, PATHS: { ...rakshaMore.PATHS, ...raksha5.PATHS }, RULE: { ...rakshaMore.RULE, notice: { ...rakshaMore.RULE.notice, str: raksha5.NOTICE_STR } } };
// 加寫的幕按 ORDER 插進去。想再加長一個故事，在 more/ 加一個檔案，再在這裡加一行。ACTS 是新幕（可以沒有，也可以幾幕），舊檔案的 ACT 只有一幕
export const MORE = { hood: hoodMore, candy: { ...candyMore, ...trio.candy }, mermaid: mermaidMore, snow: snowMore, maze: mazeMore, skin: skinMore, bird: birdMore, raksha: { ...rakshaAll, ...trio.raksha }, perseus: perseusMore, rapunzel: { ...rapunzelMore, ...trio.rapunzel }, seven: sevenMore, sirens: sirensMore };
mergeInto(THREE, 'ACTS'); mergeInto(MORE, 'MORE');
// 同一幕的其他寫法：{ 故事: { 第一款的編號: [其餘各款] } }。每次走進故事，每一幕抽一款，優先抽未見過的（engine.js 的 pickAlt）。舊故事想補第二款，在這裡加一項便可以
export const ALT = mergeInto({}, 'ALT'); // 新故事的幕在 stories/ 之下：ACTS 是前三幕，MORE 是其餘的幕、節點、本地句子和自己的現象
const addOf = x => x.ACTS || (x.ACT ? [x.ACT] : []);
const longer = (m, x) => ({ ...m, ACTS: x.ORDER.map((id, i) => { const a = [...addOf(x), ...m.ACTS].find(a => a.id === id); return { ...a, ...((x.GO || {})[id] ? { go: x.GO[id] } : {}), ...(i === x.ORDER.length - 1 ? { since: { ...a.since, ...x.SINCE } } : {}) }; }) });
const make = more => Object.fromEntries(Object.entries(THREE).map(([k, m]) => [k, more[k] ? longer(m, more[k]) : { ...m, ACTS: m.ACTS.map(a => ({ ...a })) }]));
// 其他寫法跟第一款共用過場句子以外的資料；最後一幕的每一款都接得住前面各幕留下的記號
const withAlt = D => { for (const [k, t] of Object.entries(ALT)) { const m = D[k], last = m.ACTS[m.ACTS.length - 1], more = (MORE[k] || {}).SINCE; m.ALT = Object.fromEntries(Object.entries(t).map(([id, a]) => [id, a.map(x => ({ ...x, ...(id === last.id ? { since: { ...x.since, ...more } } : {}) }))])); } return D; };
export const actsIn = m => [...m.ACTS, ...Object.values(m.ALT || {}).flat()]; // 一個故事的所有幕，連其他寫法
const lastOf = m => { const l = m.ACTS[m.ACTS.length - 1]; return [l, ...((m.ALT || {})[l.id] || [])]; };
// MID：v0.50 或以前走到一半的一稿照舊走完
export const DATA = withAlt(make(MORE)), MID = make(MORE1);
export const ALL_ACTS = Object.values(DATA).flatMap(actsIn);
for (const k of [...Object.values(MORE), raksha5]) if (k.EDITS2) for (const [id, e] of Object.entries(k.EDITS2)) EDITS2[id] = e;

// 三招新技能的專屬做法
for (const { act, ...w } of WAY58) for (const D of [DATA, MID]) for (const m of Object.values(D)) for (const a of actsIn(m)) if (a.id === act && !a.ways.includes(w)) a.ways = [...a.ways, w];
// 改字的正文（src/edits2.js）補回的記號、換過的可改詞和緩和過的效果，套用到各幕的資料上
for (const D of [DATA, MID]) for (const [id, w, mark, x] of MARKS) { const m = Object.values(D).find(m => actsIn(m).some(a => a.id === id)), a = actsIn(m).find(a => a.id === id); a.editMark = { ...a.editMark, [w]: mark }; for (const last of lastOf(m)) last.since = { ...last.since, [mark]: x }; }
for (const a of ALL_ACTS) if (EDITS2[a.id].at) a.edit.at = EDITS2[a.id].at;
for (const [id, t, k, fx] of SOFTEN) ALL_ACTS.find(a => a.id === id).o.find(o => o.t.startsWith(t))[k] = fx;
// 新的字多出來的路。edit 是各份資料共用的；記號要逐份補上，因為最後一幕的 since 各有一份
for (const g of GOOD_NEW) {
  EDITS2[g.act].good[g.w] = { x: g.x, t: g.t }; for (const D of [DATA, MID, THREE]) for (const m of Object.values(D)) { const a = actsIn(m).find(a => a.id === g.act); if (!a) continue; a.edit.to[g.w] = { a: g.a, ok: g.ok, fx: g.fx }; if (g.mark) a.editMark = { ...a.editMark, [g.w]: g.mark }; if (g.since) for (const last of lastOf(m)) last.since = { ...last.since, [g.mark]: g.since }; }
}
// 新字逐幕的寫法
for (const [id, a] of Object.entries(PLAIN_NEW)) Object.assign(EDITS2[id].plain, a);
