// 行記、行囊和「想起」的畫面。只回傳文字，不改資料。x 是 main.js 交來的工具：esc、av
import * as B from './book.js';
import { STORIES } from './content.js';
const story = r => `〈${STORIES[B.recStory(r)].n}〉`;
const nameIn = (m, id, cast) => ((m.chars.find(c => c.id === id) || cast(id) || {}).name || '這個角色');
const levelUp = (a, b) => B.LEVELS.filter(([n]) => n > a && n <= b).map(([, t]) => t);

// 一局完結後：三件真的做過的事，選一件寫下來
export function writeBox(m, k, x) {
  const t = m.todo.find(t => t.b === k); if (!t) return '';
  const n = nameIn(m, t.c, x.cast), b = B.bookOf(m, t.c), got = b.p[k] || 0, all = B.pages(b), full = Object.keys(b.x).length >= B.X_MAX, up = levelUp(all - got, all);
  return `<div class="write"><h3>寫進${x.esc(n)}的行記</h3><p>${got ? `這一局，行記多了 ${got} 篇，現在一共 ${all} 篇。` : ''}以下都是真的做過的事。選一件寫下來，下一局便可以帶着它出門。</p>${up.length ? `<p><b>新得到的：</b>${up.join('；')}。</p>` : ''}
  <div class="opts">${t.o.map((r, i) => `<button data-a="${full ? 'swap' : 'write'}" data-v="${x.esc(k)}:${i}"><b>${x.esc(B.recTitle(r))}</b><span class="pc">${story(r)}</span><small class="dim">${x.esc(B.recText(r, n))}</small></button>`).join('')}</div>${full ? `<small class="dim">行記已經有 ${B.X_MAX} 段經歷。選了之後，要挑一段舊的換走。</small>` : ''}<button class="q" data-a="nowrite" data-v="${x.esc(k)}">這一局不寫</button></div>`;
}
export function wroteBox(m, k, id, x) {
  const b = B.bookOf(m, id), r = b.x[k], got = b.p[k]; if (!got) return ''; const all = B.pages(b), up = levelUp(all - got, all);
  return `<div class="write"><h3>${x.esc(nameIn(m, id, x.cast))}的行記</h3>${r ? `<p>${x.esc(B.recText(r, nameIn(m, id, x.cast)))}</p>` : ''}<p>這一局多了 ${got} 篇，現在一共 ${all} 篇。${up.length ? `<b>新得到的：</b>${up.join('；')}。` : ''}</p><button class="q" data-a="diary" data-v="${x.esc(id)}">翻開行記</button></div>`;
}
export function swapBox(m, v, x) {
  const [k] = v.split(':'), t = m.todo.find(t => t.b === k); if (!t) return ''; const b = B.bookOf(m, t.c);
  return `<h2>換走哪一段？</h2><p style="margin-top:12px">換走之後便找不回來。篇數不會減少。</p><div class="opts">${Object.entries(b.x).map(([o, r]) => `<button data-a="write" data-v="${x.esc(v)}:${x.esc(o)}"><b>${x.esc(B.recTitle(r))}</b><span class="pc">${story(r)}</span></button>`).join('')}</div><button class="q" data-a="close">先不換</button>`;
}
// 首頁：還未寫完的一篇、舊存檔折成的篇數。now 是正在進行的單人冒險
export function homeNotes(m, now, x) {
  const t = m.todo.filter(t => t.b !== now && (t.e || Date.now() - parseInt(t.b, 36) > 216e5)), c = [...m.chars];
  return (t.length ? `<div class="note"><b>有一篇還未寫完</b><p>${x.esc(nameIn(m, t[0].c, x.cast))}的行記停在最後一行，等你選一件事寫下來。</p><button data-a="todo" data-v="${x.esc(t[0].b)}">寫完它</button></div>` : '') +
    (m.old && !m.oldTo && c.length ? `<div class="note"><b>以前的冒險，可以寫成行記</b><p>你在行記出現之前玩過的冒險，折成 ${m.old} 篇。選一位角色收下。</p><button data-a="old">選角色</button></div>` : '');
}
export const oldBox = (m, x) => `<h2>由誰收下這 ${m.old} 篇？</h2><p style="margin-top:12px">舊的紀錄沒有寫明是哪位角色的冒險，所以由你決定。只可以選一次。</p><div class="opts">${m.chars.map(c => `<button data-a="giveold" data-v="${x.esc(c.id)}"><b>${x.esc(c.name)}</b><small class="dim">現在有 ${B.pages(B.bookOf(m, c.id))} 篇</small></button>`).join('')}</div><button class="q" data-a="close">遲些再選</button>`;

// 一本行記
export function diaryView(m, c, x) {
  const b = B.bookOf(m, c.id), n = B.pages(b), next = B.LEVELS.find(([k]) => k > n), xs = Object.entries(b.x).reverse(), old = B.oldEdits(m, c), full = xs.length >= B.X_MAX;
  const field = (id, label, v, max, ph) => `<label class="gap" for="${id}"><b>${label}</b>　<small class="dim">最多 ${max} 字</small></label><input type="text" id="${id}" maxlength="${max}" value="${x.esc(v)}" placeholder="${ph}" autocomplete="off">`;
  return `<div class="wrap dy"><header class="top"><b>行記</b><button class="q" data-a="home">返回</button></header>
  <div class="row pl">${x.av(c)}<div><h2>${n >= 7 && b.ti ? `《${x.esc(b.ti)}》` : `${x.esc(c.name)}的行記`}</h2><p>${n ? `${n} 篇` : '還是空白的。'}${next ? `　<small class="dim">到 ${next[0]} 篇時，${next[1]}。</small>` : ''}</p></div></div>
  ${n ? '' : '<p>每走完一稿，行記便多一篇；寫下結局，再多兩篇。中途倒下，已經寫好的也不會消失。</p>'}
  ${n >= 7 ? field('dy-ti', '題名', b.ti, B.TITLE_MAX, '替這本行記取一個名字') : ''}${n >= 42 ? field('dy-ps', '後記', b.ps, B.NOTE_MAX, '寫下結局時會出現的一句話') : ''}${n >= 7 ? `<div class="row"><button data-a="sign" data-v="${x.esc(c.id)}">儲存</button></div>` : ''}
  <h3>經歷　<small class="dim">${xs.length}/${B.X_MAX}</small></h3><p class="sm">出發之前，可以選一部分帶着。遇到要擲骰的事件時，按「想起」，便由這位角色親自去做，成功率 +${B.RECALL}。</p>
  ${xs.length ? `<ul class="fx">${xs.map(([, r]) => `<li><b>${x.esc(B.recTitle(r))}</b>　<span class="dim">${story(r)}</span><br>${x.esc(B.recText(r, c.name))}</li>`).join('')}</ul>` : '<p class="dim">還沒有。每局結束時，可以選一件做過的事寫下來。</p>'}
  ${old.length && !full ? `<h3>以前改過的字</h3><p class="sm">這些字是用「${x.esc(c.name)}」這個名字改的，可以補寫進來。</p><div class="opts">${old.map(([ev, r]) => `<button data-a="writeold" data-v="${x.esc(c.id)}:${ev}"><b>${x.esc(B.recTitle(r))}</b><span class="pc">${story(r)}</span><small class="dim">寫進行記</small></button>`).join('')}</div>` : ''}
  <h3>篇數</h3><ul class="fx sm">${B.LEVELS.map(([k, t]) => `<li>${n >= k ? `<b>${k} 篇</b>　${t}` : `<span class="dim">${k} 篇　${t}</span>`}</li>`).join('')}</ul></div>`;
}

// 行囊的圖示（24×24，只用三角形和方形）
const ICON = { empty: 'M4 7h16v14H4zM6 9v10h12V9zM9 3h6v4H9z', ink: 'M9 2h6v5H9zM5 8h14v14H5z', arm: 'M20 2L22 4 10 18 6 14zM3 17l4 4-4 1z', word: 'M3 3h18v18H3zM6 6v12h12V6zM12 8l4 8H8z', shard: 'M3 3l8 4-6 7zM21 8v13l-11-3z', home: 'M12 2l10 9H2zM5 12h14v10h-5v-6h-4v6H5z' };
const icon = k => `<svg class="ki" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${ICON[k] || ICON.empty}"/></svg>`;
// 出發之前：帶哪些經歷、行囊放甚麼。mates 是其他玩家帶的行囊
export function packView(m, c, mates, open, x) {
  const b = B.bookOf(m, c.id), n = B.slots(B.pages(b)), q = B.packOf(m, c.id), xs = Object.entries(b.x).reverse(), K = B.KITS[q.k];
  const same = K.one && mates.find(p => p.kit && p.kit.k === q.k), on = xs.filter(([k]) => q.x.includes(k));
  return `<section class="rs pack"><h2>帶甚麼出門</h2><h3>行囊　<small class="dim">每局只帶一件</small></h3>
  <div class="kits" role="group" aria-label="行囊">${Object.entries(B.KITS).map(([k, t]) => { const ok = t.open(m); return `<button data-a="kit" data-v="${k}" aria-pressed="${q.k === k}" class="${q.k === k ? 'on' : ''}" ${ok ? '' : 'disabled'}>${icon(k)}<b>${t.n}</b>${ok ? '' : `<small>${t.how}</small>`}</button>`; }).join('')}</div>
  <div class="note kitd"><p>${K.d}</p><p class="sm dim">${K.x}</p>${K.of ? `<div class="chips" role="group" aria-label="${K.n}">${K.of(m).map(v => `<button data-a="kitv" data-v="${x.esc(v)}" class="${q.v === v ? 'on' : ''}">${K.name(v)}</button>`).join('')}</div>` : ''}${same ? `<p class="sm red">${x.esc(same.name)}也帶了這一種。它加在全隊身上，兩份只算一份。</p>` : ''}</div>
  <h3>經歷　<small class="dim">${n ? `${on.length}／${n} 段` : ''}</small></h3>${!n ? '<p class="sm dim">走完第一稿，寫下第一篇行記之後，便可以帶一段經歷出門。</p>' : !xs.length ? '<p class="sm dim">行記裡還沒有經歷。每局結束時，可以選一件做過的事寫下來。</p>' : `<details class="mems" data-p="mems" ${open ? 'open' : ''}><summary>${on.length ? on.map(([, r]) => `<span class="got1"><b>${x.esc(B.recTitle(r))}</b><small class="dim">${story(r)}</small></span>`).join('') : '<span class="dim">這一局不帶</span>'}<small class="dim">按此更換</small></summary><p class="sm">最多帶 ${n} 段。每段一局可以「想起」一次，成功率 +${B.RECALL}。再走進那個故事，它會認得這位角色。</p><div class="opts">${xs.map(([k, r]) => `<button data-a="bring" data-v="${x.esc(k)}" aria-pressed="${q.x.includes(k)}" class="${q.x.includes(k) ? 'on' : ''}"><b>${x.esc(B.recTitle(r))}</b><span class="pc">${story(r)}</span></button>`).join('')}</div></details>`}</section>`;
}
// 想起：選一段經歷，再選用在哪一個要擲骰的做法。opts 是 [編號, 文字, 成功率]
export function recallBox(list, v, opts, solo, x) {
  const left = list.filter(y => !y.used); if (!left.length) return '';
  if (!v.open) return `<button class="q mem" data-a="mem">想起做過的事<small>　還有 ${left.length} 段</small></button>`;
  const at = left.some(y => y.i === v.x) ? v.x : left[0].i;
  return `<div class="edit mem"><b>想起一段經歷，由你親自去做</b><div class="opts">${left.map(({ r, i }) => `<button data-a="memx" data-v="${i}" aria-pressed="${i === at}" class="${i === at ? 'on' : ''}"><b>${x.esc(B.recTitle(r))}</b><span class="pc">${story(r)}</span></button>`).join('')}</div>
  <small>成功率 +${B.RECALL}。這段經歷，這一局便用過了。${solo ? '' : `每個事件只可以有一人想起，全隊一局最多 ${B.RECALL_TEAM} 次。`}</small>
  ${opts.map(([i, t, pc]) => `<button class="go" data-a="recall" data-v="${i}:${at}">${x.esc(t)}　${pc}%</button>`).join('')}<button class="q" data-a="mem">收起</button></div>`;
}
