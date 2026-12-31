// 插圖：只用三角形和方形砌成。異變會真的改動畫面，侵蝕愈重，畫面碎得愈厲害。
import { SCENES as S, BOOK } from './scenes.js';
export { foe } from './foes.js';
const Y = '#ffd34d', R = '#ff5148', K = '#15171c', W = '#ffffff';
const g = (pts, f) => `<path d="M${pts}z" fill="${f}"/>`;
const box = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
const waves = (y, f, o) => `<path d="M0 ${y}${'l50 -26l50 26'.repeat(8)}V400H0z" fill="${f}" opacity="${o}"/>`;
const wrap = (x, m) => ({
  swap: `<g transform="translate(800 0) scale(-1 1)" style="filter:invert(1)">${x}</g>`, mute: `<g style="filter:grayscale(1)">${x}</g>`, back: `<g transform="rotate(180 400 180)">${x}</g>`, giant: `<g transform="translate(-440 -270) scale(2.1)">${x}</g>`,
  flood: x + waves(190, '#1f6fe0', .7) + waves(260, '#0039a6', .6), lie: x,
  // 認錯人：兩邊多了讓路的影子，都朝着中間低頭
  mistake: x + [0, 1, 2, 3].map(i => g(`${20 + i * 46} 380l20 -${150 - i * 22}l20 ${150 - i * 22}`, K) + g(`${780 - i * 46} 380l-20 -${150 - i * 22}l-20 ${150 - i * 22}`, K) + box(33 + i * 46, 214 + i * 22, 14, 14, R) + box(753 - i * 46, 214 + i * 22, 14, 14, R)).join(''),
  // 趕着收場：右邊的畫面已經給人捲起，只剩白紙
  rush: x + g('800 0H610L520 380H800', W) + g('610 0L520 380 566 380 656 0', '#0003') + [0, 1, 2, 3].map(i => box(640 + i * 34, 250 + i * 30, 26, 26, K)).join(''),
  // 主角缺席：一束光照着空着的位置
  absent: `<g style="filter:brightness(.5)">${x}</g>` + `<path d="M400 -10L290 380H510z" fill="${Y}" opacity=".45"/>` + g('350 340h36v26h-36', K) + g('414 340h36v26h-36', K),
  // 借來的天氣：兩個故事的顏色斜斜地滲在一起，雪由下往上
  weather: x + `<path d="M800 0V380L430 0z" fill="#3f8fd0" opacity=".55"/>` + [[80, 300], [180, 220], [260, 330], [370, 180], [480, 280], [560, 120], [650, 230], [720, 90], [610, 330], [120, 130]].map(([a, b], i) => g(`${a} ${b}l9 -12 9 12 -9 12`, i % 3 ? W : Y)).join(''),
  paper: x + g('400 0L600 180 400 380', '#0002') + g('0 0l200 180L0 380', '#fff3') + g('800 0L600 180l200 200', '#fff3') + [200, 400, 600].map(a => box(a - 1, 0, 2, 380, '#fff')).join(''),
  bloom: x + [[70, 290, 1], [190, 325, .7], [300, 300, 1.1], [485, 322, .8], [612, 292, 1.2], [732, 322, .8], [120, 120, .6], [692, 130, .7]].map(([a, b, k], i) => `<g transform="translate(${a} ${b}) scale(${k})">${[0, 60, 120, 180, 240, 300].map(r => `<path d="M0 0l-15 -40h30z" transform="rotate(${r})" fill="${[W, R, W, Y][i % 4]}"/>`).join('')}${box(-8, -8, 16, 16, K)}</g>`).join('')
}[m] || x);
// 把畫面斜切成幾片再錯開
function slice(x, n, off, id) {
  const h = 460 / n;
  return `<defs>${Array.from({ length: n }, (_, i) => `<clipPath id="k-${id}-${i}"><path d="M-200 ${i * h - 70}L1000 ${i * h - 10}v${h + .6}L-200 ${i * h - 70 + h + .6}z"/></clipPath>`).join('')}</defs>` + Array.from({ length: n }, (_, i) => `<g transform="translate(${(i % 2 ? 1 : -1) * off * (.6 + (i * 37 % 5) / 6)} 0)"><g clip-path="url(#k-${id}-${i})">${x}</g></g>`).join('');
}
export const homeArt = id => art(id, null, null, BOOK());
export function art(id, mut, cors, over = '') {
  // 未有立繪的場面只放一張灰色圖片，不受異變影響
  if (!S[id]) return '<svg class="art" viewBox="0 0 800 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="800" height="360" fill="#b8b8b8"/></svg>';
  const [bg, f] = S[id], c = (cors || []).length;
  let body = wrap(`<rect x="-200" width="1200" height="380" fill="${bg}"/>${f()}${over}`, mut);
  if (mut === 'lie') body = slice(body, 6 + c * 2, 46 + c * 10, id); else if (c) body = slice(body, 4 + c * 2, 14 + c * 12, id);
  return `<svg class="art" viewBox="0 0 800 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`;
}
