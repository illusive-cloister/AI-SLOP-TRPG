// 檢查有沒有新版本：每次開啟、切回這個分頁，以及每 3 分鐘，讀一次 docs/version.json，與自己的版本編號比較。
// 單機試玩版沒有編號，不會檢查。
const MINE = typeof BUILD_ID === 'undefined' ? '' : BUILD_ID;
const url = document.currentScript && document.currentScript.src ? new URL('version.json', document.currentScript.src).href : '';
export let latest = null, later = false;
export const snooze = () => { later = true; };
export function watch(found) {
  if (!MINE || !url) return; let last = 0, first = true; // first：這一頁打開後的第一次檢查
  const check = async () => {
    if (document.hidden || latest || Date.now() - last < 20000) return; last = Date.now();
    try { const r = await fetch(`${url}?t=${last}`, { cache: 'no-store' }); if (!r.ok) return; const x = await r.json(); if (typeof x.id === 'string' && x.id !== MINE) { latest = { v: String(x.v || ''), id: x.id }; found(first); } first = false; } catch { /* 沒有網絡時稍後再試 */ }
  };
  check(); setInterval(check, 180000); addEventListener('focus', check); addEventListener('online', check); document.addEventListener('visibilitychange', check);
}
