// 角色立繪。圖片放在 oc/，檔名是「角色-表情」，建置時自動收錄；用到哪一張才下載哪一張。沒有圖片便用灰色卡。
// 迴觀的表情：calm 平常、interest 感興趣、smile 驚訝得笑得更開、happy 高興、hurt 生命低、low 自我低、both 兩者都低；加 -unarmed 是沒有拿武器的版本；face 是頭像
const FILES = typeof OC_FILES === 'undefined' ? [] : OC_FILES;
const base = document.currentScript && document.currentScript.src ? new URL('oc/', document.currentScript.src).href : 'oc/', bad = new Set();
const find = (who, m) => { const f = FILES.find(f => f.replace(/\.\w+$/, '') === `${who}-${m}`); return f && !bad.has(f) ? f : ''; };
// 沒有的表情（例如 odd）退回平常；沒有「無武器」的便用有武器的
const file = (who, mood) => [mood, String(mood).replace(/-unarmed$/, ''), 'calm'].map(m => find(who, m)).find(Boolean);
export function portrait(who, mood) { const f = file(who, mood); return f ? `<img class="oc" src="${base}${f}" data-oc="${f}" alt="" decoding="async">` : ''; }
export function face(who, cls) { const f = find(who, 'face'); return f ? `<img class="${cls}" src="${base}${f}" data-oc="${f}" alt="">` : ''; }
// 載入失敗時當作沒有這張圖，重畫一次便會換回灰色卡
export function onMissing(redraw) { document.addEventListener('error', e => { const f = e.target.dataset && e.target.dataset.oc; if (f) { bad.add(f); redraw(); } }, true); }
