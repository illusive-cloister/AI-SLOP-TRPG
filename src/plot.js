// 單人劇情。正文放在 plot-data.js（已打亂），載入時還原。規則在 engine.js 的「單人劇情」一節
import data from './plot-data.js';
import { turn } from './scramble.js';
import { EDITS } from './words.js';
import { WAYS } from './ways.js';
import { TRAITS, SKILLS, EQUIP, RELICS, LIMIT } from './content.js';
export const P = JSON.parse(turn(data, -1));
export const CH = [...P.CHAPTERS, ...P.CH2], CH_N = P.CHAPTERS.length; // 前 CH_N 件在最後一幕之前，其餘在之後。判斷前面的事是否做完，要用 CH_N
// 個人事件與一般事件共用改字和專屬做法的規則。設為不可列舉，所以不算進事件總數，也不會存進收藏留到下一局
export const chId = i => 'p:' + CH[i].id;
const hide = (o, k, value) => Object.defineProperty(o, k, { value, enumerable: false });
CH.forEach((c, i) => { hide(EDITS, chId(i), c.edit); hide(WAYS, chId(i), [c.way]); });
// 最後的一件，讀完全部散頁之後才會遇到
export const SEE_ID = 'p:' + P.SEE.id; hide(EDITS, SEE_ID, P.SEE.edit); hide(WAYS, SEE_ID, [P.SEE.way]);
// 其後的最後一件
export const REP_ID = 'p:' + P.REPORT.id, REP_KEEP = 'p:zt'; hide(EDITS, REP_ID, P.REPORT.edit); hide(WAYS, REP_ID, [P.REPORT.way]);
// 單人故事走完一段之後才會同行的人。全部標記 own，不會出現在玩家的選項和掉落裡
const Z = P.ZT, W = Z.weapon;
TRAITS[Z.trait.id] = { n: Z.trait.n, own: true, d: Z.trait.d };
SKILLS[Z.skill.id] = { n: Z.skill.n, st: Z.skill.st, own: true, mark: 3, cool: 3, d: Z.skill.d, x: Z.skill.x };
SKILLS[W.move.id] = { n: W.move.n, st: W.move.st, own: true, soften: 3, d: W.move.d + LIMIT({}), x: W.move.x };
EQUIP[W.id] = { n: W.n, k: 'hand', own: true, sk: W.move.id, st: { wil: 5 }, d: W.d, x: W.x };
EQUIP.zcoat = { n: Z.body.n, k: 'body', own: true, mself: 2, d: Z.body.d, x: Z.body.x };
EQUIP.zpin = { n: Z.charm.n, k: 'charm', own: true, st: { wil: 5 }, d: Z.charm.d, x: Z.charm.x };
RELICS[Z.relic.id] = { n: Z.relic.n, own: true, turn: 1, d: Z.relic.d, x: Z.relic.x };
export const MATE = { id: Z.id, name: Z.n, intro: Z.pick, look: Z.look, ai: true, color: 0, trait: Z.trait.id, persona: 'mate', stats: Z.stats, skill: Z.skill.id, gear: { hand: W.id, body: 'zcoat', charm: 'zpin' }, learn: [], relic: Z.relic.id };
// 跨局的進度，全部只會變大，所以兩部裝置的進度取較大者便可。g 玩過幾局、o 看過幾件事、c 做完幾件、e 看過幾段收尾、nt 其後的頁邊字、pg 散頁、cb 與 ca 結局的首次反應、d 走過最後一幕、f 其後第一次開場、sv 看過最後的一件、rp 看過其後的最後一件（之後可以自由選擇誰同行）、cz 說過可以自由選擇
const CAP = { g: 9999, o: CH.length, c: CH.length, e: CH.length, nt: CH.length, pg: P.PAGES.length, cb: 1, ca: 1, d: 1, f: 1, sv: 1, rp: 1, cz: 1 };
export const PLOT_KEYS = Object.keys(CAP);
export const fitPlot = x => Object.fromEntries(PLOT_KEYS.map(k => [k, x && Number.isInteger(x[k]) ? Math.max(0, Math.min(CAP[k], x[k])) : 0]));
export const maxPlot = (a, b) => { const x = fitPlot(a), y = fitPlot(b); return Object.fromEntries(PLOT_KEYS.map(k => [k, Math.max(x[k], y[k])])); };
