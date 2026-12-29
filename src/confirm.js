// 按兩次才生效：付出東西而且不能還原的按鈕帶着 data-cost。第一次按下只是選中，在按鈕上寫明會付出甚麼；再按一次才送出，按別處便取消
const FAST = 350; // 太快的第二下當作手震，不算確認
let on = null; // { sel, box, t }
const find = () => on && document.querySelector(on.sel), clear = () => document.querySelectorAll('.armed').forEach(e => { e.classList.remove('armed'); e.querySelector(':scope>.armt')?.remove(); });
const mark = b => { b.classList.add('armed'); const e = document.createElement('small'); e.className = 'armt'; e.setAttribute('role', 'status'); e.innerHTML = '<b>再按一次確認</b><span></span>'; e.lastChild.textContent = b.dataset.cost; b.append(e); };
const selOf = b => `${b.closest('#modal') ? '#modal ' : ''}[data-a="${b.dataset.a}"]` + ['v', 'k', 'op'].filter(k => b.dataset[k] !== undefined).map(k => `[data-${k}="${CSS.escape(b.dataset[k])}"]`).join('');
// 回傳 true：這一下只是選中，先不要送出。b 是按中的按鈕，沒有按中便是 null
export function wait(b) {
  const pay = b && !b.disabled && b.dataset.cost, sel = pay && selOf(b), same = on && sel === on.sel && b.dataset.cost === on.cost;
  if (same && performance.now() - on.t < FAST) return true; clear(); if (!pay || same) { on = null; return false; }
  on = { sel, cost: pay, t: performance.now() }; mark(b); return true;
}
// 畫面重畫之後補回記號；按鈕已經不在，或者代價變了，便當作取消
export function redo() { const b = find(); if (!on) return; if (!b || b.disabled || b.dataset.cost !== on.cost) { on = null; return; } if (!b.classList.contains('armed')) mark(b); }
