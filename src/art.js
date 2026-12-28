// 插圖：只用三角形和方形砌成。異變會真的改動畫面，侵蝕愈重，畫面碎得愈厲害。
import { NEW } from './stories/index.js';
const Y = '#ffcc00', R = '#f04e23', B = '#0039a6', N = '#002868', K = '#0a0a0a', W = '#ffffff', P = '#f4f1ea';
const g = (pts, f) => `<path d="M${pts}z" fill="${f}"/>`;
const tri = (x, y, w, h, f, s) => g(`${x} ${y}l${w / 2} ${-h}l${w / 2} ${h}`, f) + (s ? g(`${x + w / 2} ${y - h}l${w / 2} ${h}h${-w * .38}`, s) : '');
const box = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
const dia = (x, y, r, f, s) => g(`${x} ${y - r}l${r} ${r}l${-r} ${r}l${-r} ${-r}`, f) + (s ? g(`${x} ${y - r}l${r} ${r}l${-r} ${r}`, s) : '');
const S = {
  hood: [Y, () => tri(-60, 340, 220, 190, '#e0a800') + tri(560, 340, 260, 210, '#e0a800') + tri(-30, 340, 180, 280, K, '#2b2b2b') + tri(110, 340, 170, 215, K, '#2b2b2b') + tri(500, 340, 190, 300, K, '#2b2b2b') + tri(640, 340, 190, 240, K, '#2b2b2b') + box(0, 325, 800, 60, K) + tri(560, 238, 22, 15, Y) + tri(604, 238, 22, 15, Y) + tri(345, 332, 110, 165, R, '#b8330f') + g('386 232l14 -25l14 25l-14 16', P) + box(452, 300, 24, 18, W)],
  candy: [R, () => box(300, 175, 210, 160, W) + box(440, 175, 70, 160, '#e8e2d6') + tri(262, 180, 286, 135, Y, '#e0a800') + box(372, 245, 60, 90, B) + tri(372, 245, 60, 34, B) + box(0, 325, 800, 60, K) + [[120, 150], [668, 130]].map(([x, y], i) => box(x - 5, y, 10, 190, W) + dia(x, y, 62, i ? B : Y, i ? N : '#e0a800') + dia(x, y, 38, W) + dia(x, y, 17, R)).join('') + [190, 222, 250, 274].map((x, i) => tri(x, 350 - i * 4, 12, 10, W)).join('')],
  mermaid: [B, () => dia(560, 185, 125, W, '#dfe6f5') + box(0, 190, 800, 200, N) + [0, 1, 2, 3, 4, 5].map(i => tri(i * 150 - 40, 215, 160, 25, B)).join('') + [0, 1, 2, 3].map(i => box(478 + i * 20, 212 + i * 28, 164 - i * 40, 9, W)).join('') + g('110 190h210l-46 50H156', K) + box(207, 50, 7, 140, K) + g('222 62l92 112h-92', W) + g('200 84l-66 90h66', '#dfe6f5') + g('384 312l14 -96l14 96', W) + g('398 216l14 96h-14', '#c9d3ea') + box(376, 312, 44, 8, Y) + box(393, 320, 10, 30, R)],
  snow: ['#cfe4f7', () => tri(400, 345, 330, 300, B, N) + tri(330, 345, 190, 170, '#3f6cc4', B) + tri(600, 345, 240, 210, '#3f6cc4', B) + g('565 45l46 84l-46 -26l-46 26', W) + box(0, 330, 800, 60, W) + [[90, 80, 28], [205, 165, 18], [322, 66, 22], [140, 245, 12], [700, 62, 17], [748, 150, 11]].map(([x, y, r]) => dia(x, y, r, W, '#a9c9ea')).join('') + tri(250, 338, 44, 78, R, '#b8330f') + dia(272, 256, 12, P)],
  maze: [P, () => [0, 1, 2, 3].map(i => { const x = 210 + i * 46, y = 18 + i * 40, w = 380 - i * 92, h = 320 - i * 80; return box(x, y, w, 15, K) + box(x + w - 15, y, 15, h, K) + box(x, y + h - 15, w, 15, K) + box(x, y + 55 - i * 6, 15, h - 55 + i * 6, K); }).join('') + g('352 150l22 34h52l22 -34l-10 60l-38 34l-38 -34', B) + g('400 184h26l22 -34l-10 60l-38 34', N) + tri(380, 206, 12, 9, Y) + tri(408, 206, 12, 9, Y) + box(0, 45, 215, 6, R) + box(209, 45, 6, 44, R) + box(209, 85, 36, 6, R) + box(239, 85, 6, 60, R) + box(239, 140, 60, 6, R)],
  skin: [K, () => box(235, 30, 330, 300, Y) + g('235 330l330 -300v300', '#e0a800') + box(396, 30, 8, 300, K) + box(235, 125, 330, 8, K) + box(235, 225, 330, 8, K) + tri(300, 345, 200, 190, K) + dia(400, 150, 52, K) + g('640 110l54 40l-10 90l-44 46l-44 -46l-10 -90', W) + g('640 110l54 40l-10 90l-44 46', '#dcd6ca') + g('606 176l28 -9v7l-28 12', R) + box(606, 192, 24, 5, K) + box(652, 192, 24, 5, K) + tri(629, 250, 22, 10, R) + g('742 60l10 6l-66 122l-8 10l2 -14', W)],
  bird: [P, () => tri(-60, 340, 380, 300, K, '#2b2b2b') + tri(170, 340, 230, 170, '#4a4a4a', '#333') + tri(330, 400, 560, 280, B, N) + tri(300, 400, 300, 130, '#2f62c9', B) + tri(560, 400, 340, 150, '#2f62c9', B) + dia(680, 62, 38, Y, '#e0a800') + g('418 100l82 22l-22 40', R) + g('500 122l74 -52l-50 76l-46 16', '#b8330f') + g('418 100l-26 2l22 14', K) + box(492, 200, 14, 14, K)],
  ever: [Y, () => [0, 1, 2, 3, 4, 5, 6, 7].map(i => `<path d="M400 190L${i * 130 - 60} -40h64z" fill="#ffe27a"/>`).join('') + dia(400, 185, 165, W, '#f1ead8') + dia(400, 185, 105, Y, '#e0a800') + dia(400, 185, 52, R, '#b8330f') + [40, 118, 196, 564, 642, 720].map(x => dia(x + 20, 268, 19, K) + tri(x - 14, 385, 68, 96, K)).join('')],
  proof: [W, () => [40, 90, 140, 190, 240, 290].map((y, i) => box(50, y, [640, 700, 520, 690, 600, 300][i], 17, K)).join('') + g('830 -30l80 60L382 268l-60 -60', R) + g('870 0l40 30L382 268l-30 -30', '#b8330f') + g('322 208l60 60l-104 34', P) + g('292 266l26 26l-40 10', R) + box(50, 195, 250, 8, R)],
  home: [W, () => [[60, 150, 0], [230, 300, 0], [60, 270, 1], [350, 180, 1], [60, 106, 2], [440, 90, 2], [60, 214, 3], [294, 236, 3], [60, 345, 4]].map(([x, w, r]) => box(x, 46 + r * 60, w, 24, 'var(--ink)')).join('') + `<path d="M190 158h226v44H190z" fill="none" stroke="${R}" stroke-width="5" stroke-dasharray="12 8"/>` + g('303 202l34 50h-68', R) + tri(560, 330, 190, 280, 'var(--ink)') + g('655 50l95 280h-60', 'var(--dim)') + tri(618, 330, 74, 110, R) + dia(655, 200, 20, 'var(--bg)')],
  // 只有背景，留給立繪站在前面
  sky: [B, () => g('0 0h330L0 250', '#0a47b8') + g('800 0v360H560', N) + [[180, 90, 20], [232, 190, 12], [120, 230, 27], [330, 70, 15], [400, 250, 24]].map(([x, y, r], i) => i % 2 ? dia(x, y, r, W, '#c5d2ee') : tri(x - r, y + r, r * 2, r * 1.8, W, '#c5d2ee')).join('')],
  void: [K, () => Array.from({ length: 26 }, (_, i) => { const x = (i * 197) % 800, y = (i * 131) % 340, r = 8 + (i * 7) % 34; return i % 3 ? tri(x - r, y + r, r * 2, r * 1.8, [W, R, '#2b2b2b', B][i % 4]) : box(x, y, r * 1.6, r * 1.6, ['#2b2b2b', Y, W][i % 5 % 3]); }).join('') + tri(300, 360, 200, 270, W, '#dcd6ca') + tri(364, 360, 72, 120, K)]
};
for (const m of NEW) S[Object.keys(m.STORY)[0]] = m.ART(K, Y, R, B, N, W, P, tri, box, dia); // 新故事的插圖在 src/stories/
const waves = (y, f, o) => `<path d="M0 ${y}${'l50 -26l50 26'.repeat(8)}V400H0z" fill="${f}" opacity="${o}"/>`;
const wrap = (x, m) => ({
  swap: `<g transform="translate(800 0) scale(-1 1)" style="filter:invert(1)">${x}</g>`, mute: `<g style="filter:grayscale(1)">${x}</g>`, back: `<g transform="rotate(180 400 180)">${x}</g>`, giant: `<g transform="translate(-440 -270) scale(2.1)">${x}</g>`,
  flood: x + waves(190, '#1f6fe0', .7) + waves(260, '#0039a6', .6), lie: x,
  paper: x + g('400 0L600 180 400 380', '#0002') + g('0 0l200 180L0 380', '#fff3') + g('800 0L600 180l200 200', '#fff3') + [200, 400, 600].map(a => box(a - 1, 0, 2, 380, '#fff')).join(''),
  bloom: x + [[70, 290, 1], [190, 325, .7], [300, 300, 1.1], [485, 322, .8], [612, 292, 1.2], [732, 322, .8], [120, 120, .6], [692, 130, .7]].map(([a, b, k], i) => `<g transform="translate(${a} ${b}) scale(${k})">${[0, 60, 120, 180, 240, 300].map(r => `<path d="M0 0l-15 -40h30z" transform="rotate(${r})" fill="${[W, R, W, Y][i % 4]}"/>`).join('')}${box(-8, -8, 16, 16, K)}</g>`).join('')
}[m] || x);
// 把畫面斜切成幾片再錯開
function slice(x, n, off) {
  const h = 460 / n;
  return `<defs>${Array.from({ length: n }, (_, i) => `<clipPath id="k${i}"><path d="M-200 ${i * h - 70}L1000 ${i * h - 10}v${h + .6}L-200 ${i * h - 70 + h + .6}z"/></clipPath>`).join('')}</defs>` + Array.from({ length: n }, (_, i) => `<g transform="translate(${(i % 2 ? 1 : -1) * off * (.6 + (i * 37 % 5) / 6)} 0)"><g clip-path="url(#k${i})">${x}</g></g>`).join('');
}
export function art(id, mut, cors) {
  // 未有立繪的場面只放一張灰色圖片，不受異變影響
  if (!S[id]) return '<svg class="art" viewBox="0 0 800 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="800" height="360" fill="#b8b8b8"/></svg>';
  const [bg, f] = S[id], home = id === 'home', c = (cors || []).length;
  let body = wrap(`<rect x="-200" width="1200" height="380" fill="${home ? 'var(--bg)' : bg}"/>${f()}`, mut);
  if (mut === 'lie') body = slice(body, 6 + c * 2, 46 + c * 10); else if (c) body = slice(body, 4 + c * 2, 14 + c * 12); else if (!home) body = slice(body, 3, 7);
  return `<svg class="art" viewBox="0 0 800 360" preserveAspectRatio="xMidYMid ${home ? 'meet' : 'slice'}" aria-hidden="true">${body}</svg>`;
}
