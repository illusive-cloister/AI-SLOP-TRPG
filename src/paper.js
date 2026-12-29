// 剪紙的基本形狀。每張紙片都帶一層向右下的影子，只用三角形和方形砌成
export const K = '#15171c', R = '#c3271b', C = '#ff5148', Y = '#ffd34d', W = '#ffffff', G = '#f3f4f0', SH = '#15171c3d';
const pt = s => s.trim().split(/\s+/).map(a => a.split(',').map(Number));
const d = a => 'M' + a.map(p => p.map(n => +n.toFixed(1)).join(' ')).join('L') + 'z';
// 平面：沒有影子
export const f = (s, c) => `<path d="${d(pt(s))}" fill="${c}"/>`;
// 紙片：有影子
export const cut = (s, c, x = 6, y = 6) => `<path d="${d(pt(s).map(([a, b]) => [a + x, b + y]))}" fill="${SH}"/>` + f(s, c);
export const box = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
export const card = (x, y, w, h, c) => box(x + 6, y + 6, w, h, SH) + box(x, y, w, h, c);
// 三角：x 左邊，y 底，w 闊，h 高，s 是右半邊的暗面
export const tri = (x, y, w, h, c, s) => cut(`${x},${y} ${x + w / 2},${y - h} ${x + w},${y}`, c) + (s ? f(`${x + w / 2},${y - h} ${x + w},${y} ${x + w * .62},${y}`, s) : '');
export const flat = (x, y, w, h, c) => f(`${x},${y} ${x + w / 2},${y - h} ${x + w},${y}`, c);
export const dia = (x, y, r, c, s) => cut(`${x},${y - r} ${x + r},${y} ${x},${y + r} ${x - r},${y}`, c, 4, 5) + (s ? f(`${x},${y - r} ${x + r},${y} ${x},${y + r}`, s) : '');
export const rep = (n, g) => Array.from({ length: n }, (_, i) => g(i)).join('');
// 由一點散開的光
export const rays = (x, y, c) => rep(6, i => f(`${x},${y} ${-300 + i * 260},-260 ${-180 + i * 260},-260`, c)) + f(`${x},${y} -260,80 -260,210`, c) + f(`${x},${y} 1060,80 1060,210`, c);
// 一層一層的山或浪：ys 是由左至右的高低
export const ridge = (ys, c, to = 400) => cut([[-20, to], ...ys.map((v, i) => [-20 + i * 840 / (ys.length - 1), v]), [820, to]].map(p => p.join()).join(' '), c, 0, -7);
export const waves = (y, c, w = 80, h = 20) => cut(`-40,400 ${rep(Math.ceil(900 / w), i => `${-40 + i * w},${y} ${-40 + (i + .5) * w},${y - h} `)} 860,${y} 860,400`, c, 0, -6);
export const ground = (c = K) => ridge([322, 306, 326, 304, 324, 310, 326], c);
