// 插圖：只用三角形和方形砌成。異變會真的改動畫面，侵蝕愈重，畫面碎得愈厲害。
import { NEW } from './stories/index.js';
import { SCENES as S } from './scenes.js';
export { foe } from './foes.js';
const Y = '#ffd34d', R = '#ff5148', B = '#0039a6', N = '#002868', K = '#15171c', W = '#ffffff', P = '#f4f1ea';
const g = (pts, f) => `<path d="M${pts}z" fill="${f}"/>`;
const tri = (x, y, w, h, f, s) => g(`${x} ${y}l${w / 2} ${-h}l${w / 2} ${h}`, f) + (s ? g(`${x + w / 2} ${y - h}l${w / 2} ${h}h${-w * .38}`, s) : '');
const box = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
const dia = (x, y, r, f, s) => g(`${x} ${y - r}l${r} ${r}l${-r} ${r}l${-r} ${-r}`, f) + (s ? g(`${x} ${y - r}l${r} ${r}l${-r} ${r}`, s) : '');
// 沒有剪紙新圖的故事，才用故事檔案自己的 ART
for (const m of NEW) { const k = Object.keys(m.STORY)[0]; if (!S[k] && m.ART) S[k] = m.ART(K, Y, R, B, N, W, P, tri, box, dia); }
const waves = (y, f, o) => `<path d="M0 ${y}${'l50 -26l50 26'.repeat(8)}V400H0z" fill="${f}" opacity="${o}"/>`;
const wrap = (x, m) => ({
  swap: `<g transform="translate(800 0) scale(-1 1)" style="filter:invert(1)">${x}</g>`, mute: `<g style="filter:grayscale(1)">${x}</g>`, back: `<g transform="rotate(180 400 180)">${x}</g>`, giant: `<g transform="translate(-440 -270) scale(2.1)">${x}</g>`,
  flood: x + waves(190, '#1f6fe0', .7) + waves(260, '#0039a6', .6), lie: x,
  paper: x + g('400 0L600 180 400 380', '#0002') + g('0 0l200 180L0 380', '#fff3') + g('800 0L600 180l200 200', '#fff3') + [200, 400, 600].map(a => box(a - 1, 0, 2, 380, '#fff')).join(''),
  bloom: x + [[70, 290, 1], [190, 325, .7], [300, 300, 1.1], [485, 322, .8], [612, 292, 1.2], [732, 322, .8], [120, 120, .6], [692, 130, .7]].map(([a, b, k], i) => `<g transform="translate(${a} ${b}) scale(${k})">${[0, 60, 120, 180, 240, 300].map(r => `<path d="M0 0l-15 -40h30z" transform="rotate(${r})" fill="${[W, R, W, Y][i % 4]}"/>`).join('')}${box(-8, -8, 16, 16, K)}</g>`).join('')
}[m] || x);
// 把畫面斜切成幾片再錯開
function slice(x, n, off, id) {
  const h = 460 / n;
  return `<defs>${Array.from({ length: n }, (_, i) => `<clipPath id="k-${id}-${i}"><path d="M-200 ${i * h - 70}L1000 ${i * h - 10}v${h + .6}L-200 ${i * h - 70 + h + .6}z"/></clipPath>`).join('')}</defs>` + Array.from({ length: n }, (_, i) => `<g transform="translate(${(i % 2 ? 1 : -1) * off * (.6 + (i * 37 % 5) / 6)} 0)"><g clip-path="url(#k-${id}-${i})">${x}</g></g>`).join('');
}
export function art(id, mut, cors) {
  // 未有立繪的場面只放一張灰色圖片，不受異變影響
  if (!S[id]) return '<svg class="art" viewBox="0 0 800 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="800" height="360" fill="#b8b8b8"/></svg>';
  const [bg, f] = S[id], c = (cors || []).length;
  let body = wrap(`<rect x="-200" width="1200" height="380" fill="${bg}"/>${f()}`, mut);
  if (mut === 'lie') body = slice(body, 6 + c * 2, 46 + c * 10, id); else if (c) body = slice(body, 4 + c * 2, 14 + c * 12, id);
  return `<svg class="art" viewBox="0 0 800 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`;
}
