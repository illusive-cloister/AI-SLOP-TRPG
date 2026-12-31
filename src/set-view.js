// 套裝的畫面：裝備描述下面的一段、換裝備時的得失、狀態欄的件數、收藏的一格
import { EQUIP, SLOTS, STORIES } from './content.js';
import { SETS, setOf, setName, setCount, setOn, setsOn, setDiff, setDone } from './sets.js';
import { SET } from './set-text.js';
import { icon } from './icons.js';
const NUM = ['', '一', '兩', '三', '四', '五'], TALE = k => STORIES[k].n;
// p 是要看這件的人；沒有人（收藏、出發前）便只寫規則。on：已經穿在身上
export function setBox(id, p, on) {
  const k = setOf(id); if (!k) return ''; const at = Object.keys(SETS[k].at), all = SETS[k].items.length, now = setCount(p, k), n = p && !on && p[EQUIP[id].k] !== id ? now + 1 : now;
  return `<span class="setb"><b>套裝「${setName(k)}」</b>${p ? `<em>${on ? `身上有 ${now} 件，共 ${all} 件` : `身上有 ${now} 件，加上這件是 ${n} 件，共 ${all} 件`}</em>` : `<em>共 ${all} 件</em>`}${at.map(a => `<span class="${n >= a ? 'on' : ''}"><i>${NUM[a]}件${n >= a ? '　有效' : ''}</i>${SETS[k].at[a]}</span>`).join('')}</span>`;
}
// 換上之後會多了或沒有了哪些效果
export const setMove = (p, id) => { const a = p ? setDiff(p, id) : [], f = b => a.filter(x => x[2] === b).map(([k, n]) => `「${setName(k)}」${NUM[n]}件的效果`).join('、'), lose = f(false), get = f(true); return `${lose ? `<b class="red">會失去${lose}</b>` : ''}${get ? `<b>會得到${get}</b>` : ''}`; };
// 狀態欄：身上每一套的件數，以及每一級的效果。未生效的用灰色並寫明還差幾件
export const setList = p => { const a = setsOn(p).sort((x, y) => y[1] - x[1]); return a.length ? `<div class="setl"><b>套裝</b>${a.map(([k, n]) => `<p><b>${setName(k)}</b> ${n}/${SETS[k].items.length}${Object.keys(SETS[k].at).map(i => { const on = setOn(p, k, +i); return `<small class="${on ? 'on' : 'off'}"><i>${NUM[i]}件　${on ? '有效' : `還差${NUM[i - n]}件`}</i>${SETS[k].at[i]}</small>`; }).join('')}</p>`).join('')}<small class="dim">湊齊三件時，兩件的效果仍然有效。</small></div>` : ''; };
// 收藏：未得到的只有剪影，齊了才看得到那段話
export function setItem(k, m) {
  const X = SETS[k], has = id => m.items.includes(id), n = X.items.filter(has).length, done = setDone(m, k);
  return `<li class="seti"><h4>${n ? setName(k) : '▢▢▢▢'}<small>〈${TALE(k)}〉　${n}/${X.items.length}</small></h4><div class="seq">${X.items.map(id => `<span class="${has(id) ? '' : 'sil'}">${icon(id, EQUIP[id].k)}<b>${has(id) ? EQUIP[id].n : '未得到'}</b><small>${SLOTS[EQUIP[id].k]}</small></span>`).join('')}</div>${Object.keys(X.at).map(a => `<p><b>${NUM[a]}件</b>${X.at[a]}</p>`).join('')}<p class="say2">${done ? `<em>${SET[k].x}</em>` : `<span class="dim">三件都得到過，便會有一段話。不必在同一局。</span>`}</p></li>`;
}
export const SETKEYS = Object.keys(SETS), SET_D = '同一個人身上穿着同一套的兩件或三件，便有額外的效果。在某個故事裡，較易遇到那個故事的裝備。';
