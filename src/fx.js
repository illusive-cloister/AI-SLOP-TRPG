// 翻開封面、文字逐段浮現。全部只播一次，不會影響遊戲狀態：選項由第一刻起便可以按，投票時限因此不會變短
const KEY = 'slop.fx', $ = s => document.querySelector(s);
const saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const fxOn = () => { const v = saved(); return v ? v === '1' : !matchMedia('(prefers-reduced-motion:reduce)').matches; }; // 沒有選過，便跟隨系統的「減少動態效果」
export const setFx = on => { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* 只在這一次有效 */ } if (!on) { skip(); stop(); } };
let end = null, t0 = 0, live = false; const STEP = 150, MAX = 6, LEN = 380;
// 封面：先看見原本的故事，翻開之後，異變才走進標題，侵蝕最後才滲出來。o = { draft, name, mut, story, cors, art, src }，文字已經轉義
export function cover(o, done) {
  skip(); if (!fxOn()) return done(); const e = document.createElement('div'); e.id = 'cover';
  e.innerHTML = `<div class="bk" aria-hidden="true"><div class="leaf2"><small>${o.draft}</small><h2><span class="mu"><i>${o.mut}的</i></span><span>${o.story}</span>${o.cors ? `<span class="co"><i>．${o.cors}</i></span>` : ''}</h2></div><div class="lid"><div class="front">${o.art}<div class="ti"><b>${o.name}</b><small>${o.src}</small></div></div><div class="inner"></div></div></div><div class="skip"><button data-fx="skip">跳過</button><button class="q" data-fx="off">以後不再播放</button></div>`;
  document.body.append(e); const wait = setTimeout(() => skip(), o.cors ? 3900 : 3300);
  const key = k => { if (['Escape', 'Enter', ' '].includes(k.key) && !(k.target.closest && k.target.closest('#cover button'))) { k.preventDefault(); skip(); } };
  e.addEventListener('click', k => { if (k.target.dataset.fx === 'off') setFx(false); else skip(); }); addEventListener('keydown', key);
  end = () => { end = null; clearTimeout(wait); removeEventListener('keydown', key); e.remove(); done(); };
}
export function skip() { if (end) end(); }
export const covering = () => !!end;
// 文字：每段依次浮現。畫面中途重畫（例如隊友投了票）時，由同一刻接着播，不會由頭再來
export function start() { live = fxOn(); t0 = performance.now(); }
export function stop() { live = false; const s = $('.stage'); if (s) s.classList.remove('flow'); }
export function flow(sg) {
  sg.classList.remove('flow'); if (!live || end) return; const past = performance.now() - t0, a = [...sg.children].filter(e => !e.matches('.opts,.row,.meta,.edit,button,.tells')); if (past > Math.min(MAX, a.length) * STEP + LEN) { live = false; return; }
  a.forEach((e, i) => e.style.setProperty('--at', `${Math.round(Math.min(i, MAX) * STEP - past)}ms`)); sg.classList.add('flow');
}
