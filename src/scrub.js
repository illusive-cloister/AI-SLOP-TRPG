// 從網絡收到的房間資料一律當作不可信：把能夠組成網頁指令的符號換成全形字，任何欄位都不能夾帶程式。
// 只用於顯示。計算和寫回資料庫時用原文，所以不影響遊戲。
const SAFE = { '<': '＜', '>': '＞', '&': '＆', '"': '＂', "'": '’', '`': '‵' };
const text = x => x.replace(/[<>&"'`]/g, m => SAFE[m]);
export function scrub(x, depth = 0) {
  if (typeof x === 'string') return text(x);
  if (Array.isArray(x)) return depth > 12 ? [] : x.map(v => scrub(v, depth + 1));
  if (x && typeof x === 'object') return depth > 12 ? {} : Object.fromEntries(Object.entries(x).filter(([k]) => k !== '__proto__').map(([k, v]) => [text(k), scrub(v, depth + 1)]));
  return x;
}
