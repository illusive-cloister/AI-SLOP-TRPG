// 捏角色頁的「外貌」一節。選項和文字在 looks.js，這裡只負責畫面。
import { LOOKS, LOOK_KEYS, LOOK_MAX, FEAT_MAX, fitWord, fitLook, lookText } from './looks.js';
const open = new Set(), GROUPS = [...new Set(LOOK_KEYS.map(k => LOOKS[k].g))];
const has = (l, k, x) => (LOOKS[k].many ? (l[k] || []).includes(x) : l[k] === x), vals = (l, k) => (LOOKS[k].many ? l[k] || [] : l[k] ? [l[k]] : []);
export function lookBox(l, esc) {
  const field = k => { const F = LOOKS[k], v = vals(l, k), own = v.filter(x => !F.o.includes(x));
    return `<details class="look" data-look="${k}" ${open.has(k) ? 'open' : ''}><summary><b>${F.n}</b>　<span class="${v.length ? 'red' : 'dim'}">${v.length ? esc(v.join('、')) : '沒有選'}</span></summary>
    <div class="chips">${F.o.map((x, i) => `<button class="${has(l, k, x) ? 'on' : ''}" aria-pressed="${has(l, k, x)}" data-a="look" data-v="${k}:${i}">${x}</button>`).join('')}${own.map(x => `<button class="on" aria-pressed="true" data-a="lookoff" data-v="${k}:${v.indexOf(x)}">${esc(x)}</button>`).join('')}</div>
    <div class="row" style="margin:8px 0"><input type="text" id="k-${k}" maxlength="${LOOK_MAX}" aria-label="自己填寫${F.n}" placeholder="${F.ex}"><button data-a="lookown" data-v="${k}">用這個</button></div>${F.many ? `<small class="dim">最多選 ${FEAT_MAX} 項。</small>` : ''}</details>`; };
  const t = lookText({ look: l });
  return `<section><h3>外貌（全部可以不選）</h3><p class="sm">選了的項目，旁人會在故事裡提起，有時還會多出只有你做得到的選擇。沒有選的，故事永遠不會提。不影響強弱。再按一次可以取消。</p>
  ${GROUPS.map(g => `<h4 class="sm dim" style="margin:12px 0 4px">${g}</h4>${LOOK_KEYS.filter(k => LOOKS[k].g === g).map(field).join('')}`).join('')}
  ${t ? `<p class="note sm" style="margin-top:12px">${esc(t)}。</p>` : ''}<div class="row" style="margin-top:10px"><button data-a="lookdice">隨機三項</button>${t ? '<button class="q" data-a="looknone">全部清除</button>' : ''}</div><small class="dim">多人時，隊友看得到。</small></section>`;
}
const set = (l, k, x) => { if (!LOOKS[k].many) l[k] = l[k] === x ? '' : x; else { const a = l[k] || []; l[k] = a.includes(x) ? a.filter(y => y !== x) : a.length < FEAT_MAX ? [...a, x] : a; } return fitLook(l); };
// 每個動作回傳新的外貌；full 表示特徵已滿
export const lookAct = {
  toggle(l, v) { const [k, i] = v.split(':'), x = LOOKS[k].o[+i]; open.add(k); return { look: set({ ...l }, k, x), full: LOOKS[k].many && !has(l, k, x) && vals(l, k).length >= FEAT_MAX }; },
  off(l, v) { const [k, i] = v.split(':'); return { look: set({ ...l }, k, vals(l, k)[+i]) }; },
  own(l, k, text) { const x = fitWord(k, text); open.add(k); return !x || has(l, k, x) ? { look: l } : { look: set({ ...l }, k, x), full: LOOKS[k].many && vals(l, k).length >= FEAT_MAX }; },
  dice() { const o = {}, ks = LOOK_KEYS.slice(); for (let i = 0; i < 3; i++) { const k = ks.splice(Math.floor(Math.random() * ks.length), 1)[0], a = LOOKS[k].o, x = a[Math.floor(Math.random() * a.length)]; o[k] = LOOKS[k].many ? [x] : x; } return { look: fitLook(o) }; }
};
export const keepOpen = e => { const k = e.target.dataset && e.target.dataset.look; if (k) open[e.target.open ? 'add' : 'delete'](k); };
