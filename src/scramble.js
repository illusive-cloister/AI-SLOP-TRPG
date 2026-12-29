// 把漢字逐個換成另一個漢字，又可以換回來。其他符號不變，所以長度和壓縮後的大小都差不多
const A = 0x4E00, N = 20902, K = 5011, B = 7331;
let inv = 1; while ((inv * K) % N !== 1) inv++;
export const turn = (t, way) => t.replace(/[\u4e00-\u9fa5]/g, c => { const i = c.charCodeAt(0) - A; return String.fromCharCode(A + (way > 0 ? (i * K + B) % N : (((i - B + N) % N) * inv) % N)); });
