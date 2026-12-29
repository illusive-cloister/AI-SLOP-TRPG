// 翻頁、文字逐段浮現。全部只播一次，不會影響遊戲狀態：選項由第一刻起便可以按，投票時限因此不會變短
const KEY = 'slop.fx', $ = s => document.querySelector(s);
const saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const fxOn = () => { const v = saved(); return v ? v === '1' : !matchMedia('(prefers-reduced-motion:reduce)').matches; }; // 沒有選過，便跟隨系統的「減少動態效果」
export const setFx = on => { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* 只在這一次有效 */ } if (!on) stop(); };
let t0 = 0, live = false; const LEN = 380, TITLE = 2600; // TITLE：新的一稿，異變走進標題、侵蝕滲出來，要多少毫秒
// 走進新的事件：一張紙由右翻到左，0.4 秒。下面的內容已經排好，按鈕由第一刻起便可以按
export function leaf() {
  const g = $('.game'), s = $('.stage'); if (!fxOn() || !g || !s) return; g.querySelector('#leaf')?.remove(); const e = document.createElement('div'); e.id = 'leaf'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<i></i>';
  Object.assign(e.style, { left: s.offsetLeft + 'px', top: s.offsetTop + 'px', width: s.offsetWidth + 'px', height: Math.min(s.offsetHeight, innerHeight) + 'px' }); if (innerWidth > 820) Object.assign(e.style, { height: s.offsetHeight + 'px' });
  g.append(e); setTimeout(() => e.remove(), 420);
}
// 文字：每段依次浮現。畫面中途重畫（例如隊友投了票）時，由同一刻接着播，不會由頭再來
export function start() { live = fxOn(); t0 = performance.now(); }
export function stop() { live = false; $('#leaf')?.remove(); const s = $('.stage'); if (s) s.classList.remove('flow'); }
export function flow(sg) {
  sg.classList.remove('flow'); if (!live) return; const tale = !!sg.querySelector('.en'), STEP = tale ? 560 : 150, MAX = tale ? 9 : 6, past = performance.now() - t0, a = [...sg.children].filter(e => !e.matches('.opts,.row,.meta,.edit,button,.tells')); if (past > Math.max(Math.min(MAX, a.length) * STEP + LEN, sg.querySelector('.ttl') ? TITLE : 0)) { live = false; return; }
  a.forEach((e, i) => e.style.setProperty('--at', `${Math.round(Math.min(i, MAX) * STEP - past)}ms`)); sg.classList.add('flow');
}
// 首領登場的一頁還在逐句出現
export const telling = () => live && !!$('.stage.flow .en');
// 改字之後的一下反應：印進去的字蓋下來，插圖的邊框亮一亮；貼上去的只歪一歪。只播一次，中途重畫時接着播
let hitT = -9e9, hitK = ''; const HIT = 650;
export function struck(fit) { if (!fxOn()) return; hitT = performance.now(); hitK = fit ? 'hit' : 'slap'; setTimeout(() => document.querySelectorAll('.hit,.slap').forEach(e => e.classList.remove('hit', 'slap')), HIT + 60); }
export function stamp(sg, pic) { const past = performance.now() - hitT; for (const e of [sg, pic]) { e.classList.remove('hit', 'slap'); if (past < HIT) { e.style.setProperty('--hit', `${-Math.round(past)}ms`); e.classList.add(hitK); } } }
