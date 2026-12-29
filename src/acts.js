// 照新寫法改好的故事：三幕依次出現，最後有一段結尾。加故事：在 src/acts/ 加一個檔案，再在 ALL 加一行。
// 未加進來的故事，照舊由三個互不相關的事件組成，兩種寫法可以在同一局並存。
import { STORIES, EVENTS } from './content.js';
import { EDITS } from './words.js';
import { WAYS } from './ways.js';
import { WAY } from './origins.js';
import * as hood from './acts/hood.js';
const ALL = { hood };

export const ACT_N = 3;
export const ACTS = {}; // 故事: { acts 三幕, end 結尾, mut 八種異變各一句, paths 分岔路的句子 }
// 專屬做法不給異物，改為 5 滴墨；最後一幕之後沒有路，所以不寫抄近路或繞路
const fair = (fx, last) => { const { relic, prog, ...o } = fx || {}; if (relic) o.ink = (o.ink || 0) + 5; if (prog && !last) o.prog = Math.sign(prog); return o; };
for (const [k, m] of Object.entries(ALL)) {
  Object.assign(STORIES[k], m.STORY);
  const acts = m.ACTS.map((a, n) => {
    const last = n === ACT_N - 1, e = EVENTS.find(x => x.id === a.id);
    Object.assign(e, { n: a.n, x: a.x, o: a.o.map(({ mark, ...o }) => o) });
    EDITS[a.id] = a.edit;
    const old = a.ways === 'same' ? WAYS[a.id] || [] : a.ways || [], now = a.waysNew || [];
    WAYS[a.id] = [...old.map(w => now.find(x => x.c === w.c) || w), ...now.filter(x => !old.some(w => w.c === x.c))].map(w => ({ ...w, okf: fair(w.okf, last) }));
    if (a.origin) WAY[a.id] = { ...WAY[a.id], ...a.origin };
    if (WAY[a.id]) WAY[a.id] = Object.fromEntries(Object.entries(WAY[a.id]).map(([t, w]) => [t, { ...w, okf: fair(w.okf, last) }]));
    return { id: a.id, marks: a.o.map(o => o.mark || ''), editMark: a.editMark || {}, go: a.go || '', since: a.since || null, indoor: !!a.indoor };
  });
  ACTS[k] = { acts, end: m.END, mut: m.MUT_HERE, paths: m.PATHS_HERE };
}
// 玩家看過哪些結尾：{ 故事: [編號] }。不認識的一律不要
export function fitCoda(x) { const o = {}; for (const k of Object.keys(ACTS)) { const a = x && typeof x === 'object' && Object.hasOwn(x, k) && x[k]; if (Array.isArray(a)) { const b = [...new Set(a)].filter(i => Number.isInteger(i) && ACTS[k].end.mess[i]); if (b.length) o[k] = b; } } return o; }
