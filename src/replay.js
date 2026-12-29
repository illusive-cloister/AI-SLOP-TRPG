// 重看單人的連續故事。正文在 plot-data.js，介面用字在 replay-data.js（同樣已打亂），由 tools/plot-pack.mjs 產生
// 重看用另一組進度，放在 meta.plot.re，原有進度從不歸零：n 第幾次重看、b 第幾次已經看完、k 第幾次看完之後已經回到外面、p 今次的進度（欄位和 meta.plot 相同）
// 有沒有那張紙不另外存，由 copyOf 推算，所以兩部裝置合併時不會多出一張或少了一張
import data from './replay-data.js';
import { turn } from './scramble.js';
import { P, fitPlot, maxPlot } from './plot.js';
export const T = { REPLAY: P.REPLAY, AGAIN: P.AGAIN, ...JSON.parse(turn(data, -1)) };
const int = (x, max) => (Number.isInteger(x) ? Math.max(0, Math.min(max, x)) : 0);
export function fitRe(x) { x = x && typeof x === 'object' ? x : {}; const n = int(x.n, 9999), b = int(x.b, n), k = int(x.k, b); return { n, b, k, ...(n > b ? { p: fitPlot(x.p) } : {}) }; }
// 先比第幾次，同一次才逐項取較大者
export function joinRe(a, b) { a = fitRe(a); b = fitRe(b); const hi = a.n >= b.n ? a : b; return fitRe({ n: hi.n, b: Math.max(a.b, b.b), k: Math.max(a.k, b.k), p: a.n === b.n ? maxPlot(a.p, b.p) : hi.p }); }
export const seenAll = q => fitPlot(q).rp === 1; // 單人故事全部看完
export const activeRe = re => fitRe(re).n > fitRe(re).b;
export const copyOf = (q, re) => { const r = fitRe(re); return seenAll(q) && r.n === r.k; }; // 看完之後要先回到外面一次，才會收到下一張
