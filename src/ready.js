// 出發之前的一頁：左頁是整隊人，右頁由上至下是隊伍、行裝、怎樣開始。只回傳文字，不改資料。x 是 main.js 交來的工具和資料
import { SPINE } from './editor.js';
import * as D from './diary.js';
import * as B from './book.js';
const tick = (id, set, on, dis, t, d) => `<label class="ck" for="${id}"><input type="checkbox" id="${id}" data-set="${set}" ${on ? 'checked' : ''} ${dis}><span><b>${t}</b><small class="dim">${d}</small></span></label>`;
const carries = p => { const a = p.bk && p.bk.x.length; const l = [p.kit && p.kit.k !== 'empty' ? B.kitName(p.kit) : '', p.kp ? B.keepName(p.kp) : '', a ? `${a} 段經歷` : ''].filter(Boolean); return l.length ? `帶着${l.join('，')}` : '甚麼也沒有帶'; };
export function readyView(x) {
  const { esc, s, solo, host, dis } = x, me = s.players.find(p => p.id === x.uid), S = s.settings, free = 4 - s.players.length;
  const person = p => `<li class="mem1${p === me ? ' self' : ''}">${x.av(p)}<div class="grow"><b>${esc(p.name)}</b>${p === me && !solo ? '<small class="tag">你</small>' : ''}${p.id === s.host && !solo ? '<small class="tag">房主</small>' : ''}${p.bk && p.bk.ti ? `<small>《${esc(p.bk.ti)}》</small>` : ''}<small class="dim">${x.trait(p)}　${esc(carries(p))}</small></div>${p === me ? '<button data-a="swapme">更換</button>' : ''}${p.bio ? `<p class="sm bio">${esc(p.bio)}</p>` : ''}<details><summary>特質${x.look(p) ? '和外貌' : ''}</summary><p class="sm">${x.traitD(p)}</p>${x.look(p) ? `<p class="sm">${esc(x.look(p))}</p>` : ''}</details></li>`;
  const mate = c => `<li class="mem1">${x.av(c)}<div class="grow"><b>${c.name}</b><small class="tag">同行</small><small class="dim">${c.intro}</small></div></li>`;
  return `<div class="wrap rdy"><header class="top"><b>${solo ? '單人冒險' : '多人房間'}</b><button class="q" data-a="leave">離開</button></header>
  <div class="folio hm"><div class="leaf"><div class="hold"><div class="pic cast">${x.pic}</div><div class="who">${solo ? '<h1>出發之前</h1><p>再看一眼，還有甚麼要帶。</p>' : `<h1><small>房號</small><span class="code">${esc(s.code)}</span></h1><div class="row"><button data-a="copy">複製邀請連結</button><span class="sm">${s.players.length}/4 人</span></div>`}</div></div></div>${SPINE}<main class="page">
  <section class="rs"><h2>隊伍</h2><ul class="crew">${s.players.map(person).join('')}${x.mates.map(mate).join('')}${!solo && free > 0 ? `<li class="mem1 gapy"><span class="dim">還有 ${free} 個空位。把房號告訴朋友便可以。</span></li>` : ''}</ul>
  ${x.pick}${solo ? '' : tick('o-g', 'guide', S.guide, dis, '迴觀同行', '第五位同伴，不佔名額。')}${x.rules}</section>
  ${x.mine ? D.packView(x.meta, x.mine, s.players.filter(p => p.id !== x.uid), x.open, x, solo) : ''}${x.replay}
  <section class="rs"><h2>怎樣開始</h2><h3>難度</h3><div class="seg" role="group" aria-label="難度">${Object.entries(x.diffs).map(([k, d]) => `<button ${dis || (k == 3 && !x.meta.hd ? 'disabled' : '')} class="${S.diff == k ? 'on' : ''}" aria-pressed="${S.diff == k}" data-a="set" data-k="diff" data-v="${k}">${d.n}<small>${k == 3 && !dis && !x.meta.hd ? '未開放' : d.tag}</small></button>`).join('')}</div>${!dis && !x.meta.hd ? `<p class="sm dim">用重讀寫下一次結局之後，便可以選異讀。${solo ? '' : '多人時，看房主有沒有走過。'}</p>` : ''}<p class="sm">${x.diffs[S.diff].d}</p>
  ${solo ? '' : `<h3>每次選擇的時限</h3><div class="seg" role="group" aria-label="每次選擇的時限">${[30, 60, 90, 0].map(t => `<button ${dis} class="${S.timer === t ? 'on' : ''}" aria-pressed="${S.timer === t}" data-a="set" data-k="timer" data-v="${t}">${t ? t + ' 秒' : '不限時'}</button>`).join('')}</div>`}
  <h3>開場</h3>${tick('o-t', 'tutorial', S.tutorial, dis, '先走一遍教學', '用幾頁說明怎樣選擇、擲骰和戰鬥。')}${tick('o-i', 'intro', S.intro !== false, dis, '播放走進故事前的開場', '看看各人從哪裡來，為甚麼走進去。')}
  ${tick('o-fx', 'fx', x.fx, '', '播放翻頁、標題變化和文字浮現', '只影響這部裝置。播放時按一下便會跳過。')}<p class="sm dim">${host ? '以上的選擇會記住，下次不用再選。' : '難度、時限和開場由房主決定。'}</p></section>
  ${solo ? '' : `<section class="rs">${x.chat}</section>`}
  <div class="set-off">${host ? '<button class="go" data-a="start">翻開第一頁</button>' : '<p>等待房主開始。</p>'}</div></main></div></div>`;
}
// 更換角色
export const swapView = (own, cast, cur, solo, x) => { const row = c => `<button data-a="swapto" data-v="${x.esc(c.id)}" class="${c.id === cur ? 'on' : ''}" aria-pressed="${c.id === cur}">${x.av(c)}<span><b>${x.esc(c.name)}</b><small>${x.trait(c)}</small></span></button>`; return `<h2>由誰出發？</h2><div class="scroll"><div class="opts swp">${own.map(row).join('')}</div>${cast.length ? `<h3>內置角色</h3><div class="opts swp">${cast.map(row).join('')}</div>` : ''}</div><div class="row">${solo && own.length < x.max ? '<button data-a="swapnew">捏新角色</button>' : ''}<button class="q" data-a="close">不更換</button></div>`; };
