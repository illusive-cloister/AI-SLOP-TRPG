// 捏角色頁的「外貌」一頁：十三個格子，按下才打開那一格的選項。選項和文字在 looks.js，這裡只負責畫面和填寫。
import { LOOKS, LOOK_KEYS, LOOK_MAX, FEAT_MAX, fitWord, fitLook, lookText, lookClass } from './looks.js';
// open 是打開了的格子；q 是各格未用上的搜尋字，換格或換頁之後仍然保留
export const pick = { open: '', q: {} };
const many = k => !!LOOKS[k].many, vals = (l, k) => (many(k) ? l[k] || [] : l[k] ? [l[k]] : []), has = (l, k, x) => vals(l, k).includes(x);
export const lookCount = l => LOOK_KEYS.filter(k => vals(l, k).length).length;
export const lookWords = l => LOOK_KEYS.flatMap(k => vals(l, k));

export function lookBox(l, esc) {
  const k = pick.open, t = lookText({ look: l });
  return `<div class="cells">${LOOK_KEYS.map(k => `<button data-a="lookopen" data-v="${k}" class="${pick.open === k ? 'on' : ''}" aria-expanded="${pick.open === k}"><small>${LOOKS[k].n}</small><b>${esc(vals(l, k).join('、')) || '不選'}</b></button>`).join('')}<button class="fill" data-a="lookfill"><b>隨機填滿空格</b></button><button data-a="looknone" ${t ? '' : 'disabled'}><b>全部清除</b></button></div>
  ${k ? picker(l, k, esc) : ''}${t ? `<p class="note sm">${esc(t)}。</p>` : ''}
  <p class="sm">選了的項目，旁人會在故事裡提起，有時還會多出只有你做得到的選擇。沒有選的，故事永遠不會提。不影響強弱。多人時，隊友看得到。</p>`;
}
function picker(l, k, esc) {
  const F = LOOKS[k], v = vals(l, k), own = v.filter(x => !F.o.includes(x)), chip = (x, a, i) => `<button data-a="${a}" data-v="${k}:${i}" data-x="${esc(x)}" class="${v.includes(x) ? 'on' : ''}" aria-pressed="${v.includes(x)}">${esc(x)}</button>`;
  return `<div class="pick" id="pick" role="group" aria-labelledby="pick-t" tabindex="-1"><div class="row"><b id="pick-t">${F.n}</b><small class="grow">${F.o.length} 款${F.many ? `，最多選 ${FEAT_MAX} 項` : ''}</small><button data-a="lookno" data-v="${k}" class="${v.length ? '' : 'on'}">不選</button><button data-a="lookdone">完成</button></div>
  <input type="text" id="look-q" data-q="${k}" maxlength="${LOOK_MAX}" autocomplete="off" enterkeyhint="done" aria-label="搜尋${F.n}，或者自己寫" placeholder="搜尋，或自己寫（${F.ex}）" value="${esc(pick.q[k] || '')}">
  <button id="look-own" class="go" data-a="lookown" data-v="${k}" hidden></button><div class="chips" id="look-o">${own.map(x => chip(x, 'lookoff', v.indexOf(x))).join('')}${F.o.map((x, i) => chip(x, 'look', i)).join('')}</div></div>`;
}
// 邊打字邊篩選。只收起按鈕，不重畫，中文輸入法才不會中斷
export function filterLooks(root = document) {
  const q = root.querySelector('#look-q'), b = root.querySelector('#look-own'); if (!q) return; const x = q.value.trim(); let hit = false;
  for (const e of root.querySelectorAll('#look-o button')) { e.hidden = !!x && !e.dataset.x.includes(x); hit ||= e.dataset.x === x; }
  b.hidden = !x || hit; b.textContent = `用自己寫的「${x}」`;
}
const put = (l, k, x) => { l = { ...l }; if (!many(k)) l[k] = x; else l[k] = [...vals(l, k), x].slice(0, FEAT_MAX); return fitLook(l); };
const drop = (l, k, x) => { l = { ...l }; if (many(k)) l[k] = vals(l, k).filter(y => y !== x); else delete l[k]; return fitLook(l); };
const full = (l, k) => many(k) && vals(l, k).length >= FEAT_MAX;
// 每個動作回傳新的外貌；full 表示特徵已滿
export const lookAct = {
  toggle(l, k, x) { pick.q[k] = ''; return has(l, k, x) ? { look: drop(l, k, x) } : full(l, k) ? { look: l, full: true } : { look: put(l, k, x) }; },
  none(l, k) { l = { ...l }; delete l[k]; pick.q[k] = ''; return { look: fitLook(l) }; },
  own(l, k, text) { const x = fitWord(k, text); if (!x || has(l, k, x)) { pick.q[k] = ''; return { look: l }; } if (full(l, k)) return { look: l, full: true }; pick.q[k] = ''; return { look: put(l, k, x) }; },
  // 離開一格時：打了一個清單上沒有的字，便當作自己寫的收下；只是搜尋到一半的字則留在格內
  settle(l) { const k = pick.open, x = k && (pick.q[k] || '').trim(); if (!x) return { look: l }; const o = LOOKS[k].o; return o.includes(x) || !o.some(y => y.includes(x)) ? { ...this.own(l, k, x), k } : { look: l }; },
  // 只填 keys 之中空着的格子
  fill(l, keys = LOOK_KEYS) { for (const k of keys) if (!vals(l, k).length) { const o = LOOKS[k].o.filter(x => suits(put(l, k, x))); if (o.length) l = put(l, k, o[Math.floor(Math.random() * o.length)]); } return { look: l }; }
};
// 隨機時避免互相矛盾：光頭沒有髮型，短髮紮不起辮子
const TIED = /馬尾|辮|丸子|髮髻|盤髮|半束|公主頭|披髮|雙角髻/;
export const suits = l => { const c = lookClass('len', l.len); return !(c === 'bald' && (l.style || l.hair)) && !(c === 'crop' && TIED.test(l.style || '')); };
