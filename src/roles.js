// 選角色頁：左頁是自己捏的角色，右頁是內置角色。手機和直放的平板由上至下排列
import { K, R, Y, W, SH, f, cut, box, card, tri, flat, rays, ridge, rep } from './paper.js';
import { SPINE } from './editor.js';
export const MAX = 6; // 只限制新增。已經超過的全部保留，合併兩部裝置的資料時也不會刪去
// 角色背後的佈景，跟隨角色的代表顏色：[底色, 光, 遠山, 近山]
const SETS = [['#e4e6e0', '#f0f1ec', '#c5c8c2', '#a3a7a2'], ['#ffc0b6', '#ffd3cb', '#ff8f80', '#e85a4a'], ['#bfd2f2', '#d2e0f7', '#7ea3e0', '#4a78c8'], ['#ffe9a8', '#fff2c8', '#ffd34d', '#eeb52c'], ['#c9ccd6', '#d8dae2', '#8a90a2', '#5b6175'], ['#bfe3d0', '#d3eddf', '#74bd98', '#3d946b']];
const svg = (box, inner, cls) => `<svg class="${cls}" viewBox="${box}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${inner}</svg>`;
const back = n => { const [a, b, c, d] = SETS[n % 6] || SETS[1]; return svg('200 0 400 400', box(-20, -20, 860, 460, a) + rays(400, 250, b) + ridge([250, 200, 262, 176, 250, 190, 246], c) + ridge([330, 296, 336, 290, 338, 300, 326], d) + ridge([372, 360, 374, 358, 372, 362, 374], K), 'set'); };
// 未有內置角色：三張仍然連在紙上的角色卡、一把裁紙刀。只有紙和刀，沒有人形
const blank = (x, y, w, h, a, c) => `<g transform="rotate(${a} ${x + w / 2} ${y + h})">${card(x, y, w, h, W)}<rect x="${x + 13}" y="${y + 13}" width="${w - 26}" height="${h - 26}" fill="${c}" stroke="${K}" stroke-width="3" stroke-dasharray="11 8"/>${flat(x + 13, y + h - 13, (w - 26) * .62, h * .3, SH)}${flat(x + 13 + (w - 26) * .38, y + h - 13, (w - 26) * .62, h * .42, SH)}</g>`;
const STUDIO = svg('150 0 500 400', box(-20, -20, 860, 460, '#ffc7bd') + rays(400, 190, '#ffd8d0') + ridge([236, 190, 250, 176, 250, 186, 240], '#ff9a8b')
  + blank(206, 128, 120, 176, -7, '#ffe9a8') + blank(474, 128, 120, 176, 7, '#bfd2f2') + blank(328, 92, 144, 216, 0, '#f3f4f0')
  + cut('120,306 680,306 730,420 70,420', K, 0, -6) + rep(6, i => f(`${176 + i * 84},306 ${184 + i * 84},306 ${176 + i * 92 - 20},420 ${166 + i * 92 - 20},420`, '#2a2d35'))
  + `<g transform="rotate(-14 420 356)">${cut('330,346 452,346 452,370 330,370', R, 5, 6)}${box(346, 353, 60, 10, Y)}${f('452,346 520,370 452,370', W)}</g>`
  + tri(560, 380, 34, 26, W, '#cbcdc8') + tri(236, 372, 26, 18, Y, '#e0ac22'), 'set');
// 一張角色卡
function role(c, x) {
  const { esc } = x, on = x.cur === c, own = !c.cast, img = x.img(c), v = esc(c.id);
  const doll = x.stand(c) || (c.pic ? `<img class="fig" style="left:50%" src="${esc(c.pic)}" alt="" loading="lazy">` : `<div class="doll c${c.color | 0}" aria-hidden="true">${img ? `<img src="${img}" alt="">` : `<span>${esc([...(c.name || '？')][0])}</span>`}</div>`);
  return `<li class="role${on ? ' on' : ''}"><div class="pose">${back(c.color | 0)}${doll}</div>
  <div class="tell"><h3>${esc(c.name)}</h3>${own ? '' : `<p class="by">創作者　<b>${esc(c.by)}</b></p>`}<p class="kind"><span>${x.trait(c)}</span><span>${x.persona(c)}</span></p>${c.bio ? `<p class="say2">${esc(c.bio)}</p>` : ''}${x.stats(c)}</div>
  <div class="does">${on ? '<span class="now">使用中</span>' : `<button class="nx" data-a="use" data-v="${v}" aria-label="選用${esc(c.name)}">選用</button>`}<button data-a="diary" data-v="${v}" aria-label="${esc(c.name)}的行記">行記</button>${own ? `<button data-a="edit" data-v="${v}" aria-label="編輯${esc(c.name)}">編輯</button><button data-a="del" data-v="${v}" aria-label="刪除${esc(c.name)}">刪除</button>` : ''}</div></li>`;
}
export function rolesView(own, cast, x) {
  const full = own.length >= MAX;
  return `<div class="wrap rl"><header class="top"><b>選擇角色</b><button class="q" data-a="home">返回</button></header>
  <nav class="hop"><button data-a="hop" data-v="own">自己捏的　${own.length}</button><button data-a="hop" data-v="cast">內置角色　${cast.length}</button></nav>
  <div class="folio duo"><section class="leafy" id="r-own"><div class="cap2"><h2 tabindex="-1">自己捏的角色</h2><span class="sm">${own.length}／${MAX}</span></div>
  <ul class="roles">${own.map(c => role(c, x)).join('')}<li class="role fresh">${full ? `<p>最多保存 ${MAX} 位角色。<br>想再捏，請先刪除一位。</p>` : `<button data-a="new"><i aria-hidden="true"></i><b>捏新角色</b><small>${own.length ? '由一張白紙開始。' : '還沒有角色，由這裡開始。'}</small></button>`}</li></ul>
  <button class="q" data-a="io">備份與還原</button></section>${SPINE}
  <section class="leafy${cast.length ? '' : ' still'}" id="r-cast"><div class="cap2"><h2 tabindex="-1">內置角色</h2>${cast.length ? `<span class="sm">${cast.length} 位</span>` : ''}</div>
  <p class="sm">別人筆下的人物，借給你扮演。</p>
  ${cast.length ? `<ul class="roles">${cast.map(c => role(c, x)).join('')}</ul>` : `<div class="wait"><div class="pose">${STUDIO}</div><div class="tell"><h3>紙已經裁好，人物仍在準備。</h3><p>第一批角色完成後，便會在這裡登場。</p><p>每張卡都會寫上創作者的名字。</p></div></div>`}</section></div></div>`;
}
