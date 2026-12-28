// 角色立繪。把圖片放進 oc/ 資料夾，檔名是「角色-表情.png」，建置時會自動收錄；沒有圖片便沿用幾何插圖。
// 迴觀：huiguan-calm.png（平常）、huiguan-smile.png（微笑）、huiguan-odd.png（異樣）
const FILES = typeof OC_FILES === 'undefined' ? [] : OC_FILES;
const base = document.currentScript && document.currentScript.src ? new URL('oc/', document.currentScript.src).href : 'oc/', bad = new Set();
const file = (who, mood) => [mood, 'calm'].map(m => FILES.find(f => f.replace(/\.\w+$/, '') === `${who}-${m}`)).find(f => f && !bad.has(f));
export const hasPortrait = (who, mood) => !!file(who, mood);
export function portrait(who, mood) { const f = file(who, mood); return f ? `<img class="oc" src="${base}${f}" data-oc="${f}" alt="">` : ''; }
// 載入失敗時當作沒有這張圖，重畫一次便會換回幾何插圖
export function onMissing(redraw) { document.addEventListener('error', e => { const f = e.target.dataset && e.target.dataset.oc; if (f) { bad.add(f); redraw(); } }, true); }
