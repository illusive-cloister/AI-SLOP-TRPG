// 單人劇情。正文放在 plot-data.js（已打亂），載入時還原。規則在 engine.js 的「單人劇情」一節
import data from './plot-data.js';
import { turn } from './scramble.js';
import { EDITS } from './words.js';
import { WAYS } from './ways.js';
export const P = JSON.parse(turn(data, -1));
export const CH = P.CHAPTERS;
// 個人事件與一般事件共用改字和專屬做法的規則。設為不可列舉，所以不算進事件總數，也不會存進收藏留到下一局
export const chId = i => 'p:' + CH[i].id;
const hide = (o, k, value) => Object.defineProperty(o, k, { value, enumerable: false });
CH.forEach((c, i) => { hide(EDITS, chId(i), c.edit); hide(WAYS, chId(i), [c.way]); });
// 跨局的進度，全部只會變大，所以兩部裝置的進度取較大者便可。g 玩過幾局、o 看過幾件事、c 做完幾件、e 看過幾段收尾、nt 其後的頁邊字、pg 散頁、cb 與 ca 結局的首次反應
const CAP = { g: 9999, o: CH.length, c: CH.length, e: CH.length, nt: CH.length, pg: P.PAGES.length, cb: 1, ca: 1, d: 1, f: 1, sv: 1 };
export const PLOT_KEYS = Object.keys(CAP);
export const fitPlot = x => Object.fromEntries(PLOT_KEYS.map(k => [k, x && Number.isInteger(x[k]) ? Math.max(0, Math.min(CAP[k], x[k])) : 0]));
export const maxPlot = (a, b) => { const x = fitPlot(a), y = fitPlot(b); return Object.fromEntries(PLOT_KEYS.map(k => [k, Math.max(x[k], y[k])])); };
