// 行記、行囊、舊頁和帶東西回來的畫面。只回傳文字，不改資料。x 是 main.js 交來的工具：esc、av
import * as B from './book.js';
import { STORIES, EQUIP, SLOTS } from './content.js'; import { setBox } from './set-view.js';
import { UI, GEAR, BLANK_DIARY } from './growth.js';
import { MOTIFS } from './shards.js';
import { icon as art } from './icons.js';
import { WORDS } from './words.js';
const story = r => `〈${STORIES[B.recStory(r)].n}〉`;
const nameIn = (m, id, cast) => ((m.chars.find(c => c.id === id) || cast(id) || {}).name || '這個角色');
const levelUp = (a, b) => B.LEVELS.filter(([n]) => n > a && n <= b).map(([, t]) => t);

// 一局完結後：三件真的做過的事，選一件寫下來
export function writeBox(m, k, x) {
  const t = m.todo.find(t => t.b === k); if (!t) return '';
  const n = nameIn(m, t.c, x.cast), b = B.bookOf(m, t.c), got = b.p[k] || 0, all = B.pages(b), full = Object.keys(b.x).length >= B.X_MAX, up = levelUp(all - got, all);
  return `<div class="write"><h3>寫進${x.esc(n)}的行記</h3><p>${got ? `這一局，行記多了 ${got} 篇，現在一共 ${all} 篇。` : ''}${UI.pick}。下一局便可以帶着它出門。</p>${up.length ? `<p><b>新得到的：</b>${up.join('；')}。</p>` : ''}
  <div class="opts">${t.o.map((r, i) => `<button data-a="${full ? 'swap' : 'write'}" data-v="${x.esc(k)}:${i}"${full ? '' : ` data-cost="把「${x.esc(B.recTitle(r))}」寫進行記，其餘的便錯過了"`}><b>${x.esc(B.recTitle(r))}</b><span class="pc">${story(r)}</span><small class="dim">${x.esc(B.recText(r, n))}</small><small>${B.recTip(r)}</small></button>`).join('')}</div>${full ? `<small class="dim">${UI.full}。</small>` : '<small class="dim">寫了便不能改，其餘的便錯過了。</small>'}<button class="q" data-a="nowrite" data-v="${x.esc(k)}" data-cost="這一局不寫，不能補寫">這一局不寫</button></div>`;
}
export function wroteBox(m, k, id, x) {
  const b = B.bookOf(m, id), r = b.x[k], got = b.p[k]; if (!got) return ''; const all = B.pages(b), up = levelUp(all - got, all);
  return `<div class="write"><h3>${x.esc(nameIn(m, id, x.cast))}的行記</h3>${r ? `<p>${x.esc(B.recText(r, nameIn(m, id, x.cast)))}</p>` : b.del.includes(k) ? '' : `<p>${BLANK_DIARY[(parseInt(k, 36) || 0) % BLANK_DIARY.length].replaceAll('{名字}', () => x.esc(nameIn(m, id, x.cast)))}</p>`}<p>這一局多了 ${got} 篇，現在一共 ${all} 篇。${up.length ? `<b>新得到的：</b>${up.join('；')}。` : ''}</p><button class="q" data-a="diary" data-v="${x.esc(id)}">翻開行記</button></div>`;
}
export function swapBox(m, v, x) {
  const [k] = v.split(':'), t = m.todo.find(t => t.b === k); if (!t) return ''; const b = B.bookOf(m, t.c);
  return `<h2>換走哪一段？</h2><p style="margin-top:12px">${UI.askD}</p><div class="scroll"><div class="opts">${Object.entries(b.x).map(([o, r]) => `<button data-a="swapask" data-v="${x.esc(v)}:${x.esc(o)}"><b>${x.esc(B.recTitle(r))}</b><span class="pc">${story(r)}</span></button>`).join('')}</div></div><button class="q" data-a="close">先不換</button>`;
}
// 換走之前再確認一次：新舊兩段並排
export function askBox(m, v, x) {
  const [k, i, ...o] = v.split(':'), t = m.todo.find(t => t.b === k), old = t && B.bookOf(m, t.c).x[o.join(':')], r = t && t.o[+i]; if (!r || !old) return ''; const n = nameIn(m, t.c, x.cast), one = (h, r) => `<div><small class="dim">${h}</small><b>${x.esc(B.recTitle(r))}</b><small>${story(r)}</small><p class="sm">${x.esc(B.recText(r, n))}</p></div>`;
  return `<h2>${UI.askT}</h2><div class="two">${one(UI.askNew, r)}${one(UI.askOld, old)}</div><p class="sm">${UI.askD}</p><div class="row"><button class="go" data-a="close">${UI.askNo}</button><button data-a="write" data-v="${x.esc(v)}">${UI.askGo}</button></div>`;
}

/* ---------- 帶一件東西回來 ---------- */
const slotOf = id => EQUIP[id].k;
export function takeBox(m, k, x) {
  const t = (m.take || []).find(t => t.b === k); if (!t) return ''; const row = (v, ic, n, d) => `<button data-a="takeit" data-v="${x.esc(`${k}:${v}`)}"${v[0] === 'g' && m.back.v && m.back.v !== v.slice(2) ? '' : ` data-cost="帶走「${x.esc(n)}」，其餘的留在書裡"`}><b>${ic}${x.esc(n)}</b><small>${d}</small></button>`;
  return `<div class="write"><h3>${UI.take}</h3><p>${UI.takeD}${UI.backD}</p><div class="opts">${t.g.map(id => row('g:' + id, art(id, slotOf(id)), EQUIP[id].n, `${SLOTS[slotOf(id)]}。${EQUIP[id].d}${setBox(id)}`)).join('')}</div><button class="q" data-a="takeit" data-v="${x.esc(k)}:" data-cost="${UI.takeNo}，全部留在書裡">${UI.takeNo}</button></div>`;
}
export const takeAsk = (m, v, x) => { const id = v.slice(v.indexOf(':') + 3), a = EQUIP[id].n, b = EQUIP[m.back.v].n; return `<h2>${UI.take}</h2><p style="margin-top:12px">${UI.takeAsk.replace('{換}', () => a).replace('{裝備}', () => b)}</p><div class="row"><button class="go" data-a="close">${UI.askNo}</button><button data-a="takeyes" data-v="${x.esc(v)}">選「${a}」</button></div>`; };
export const homeLine = (m, t, id) => GEAR.home[(parseInt(t.b, 36) || 0) % GEAR.home.length].replaceAll('{名字}', () => nameIn(m, t.c, () => null)).replaceAll('{裝備}', EQUIP[id].n);
export const armBox = (m, x) => `<h2>${UI.arm}</h2><p style="margin-top:12px">${UI.armD}${m.back.v ? `現在留着的「${EQUIP[m.back.v].n}」便不再保留。` : ''}</p><div class="scroll"><div class="opts">${B.armList(m).map(id => `<button data-a="armyes" data-v="${id}" data-cost="只有這一次，選「${EQUIP[id].n}」"><b>${art(id, 'hand')}${EQUIP[id].n}</b><small>${EQUIP[id].d}</small></button>`).join('')}</div></div><button class="q" data-a="close">遲些再選</button>`;
const takeNote = (m, now) => { const t = (m.take || []).find(t => t.b !== now && (t.e || Date.now() - parseInt(t.b, 36) > 216e5)); return t ? `<div class="note"><b>${UI.takeLater}</b><button data-a="takelate" data-v="${t.b}">${UI.take}</button></div>` : ''; };
// 首頁：還未寫完的一篇、舊存檔折成的篇數。now 是正在進行的單人冒險
export function homeNotes(m, now, x) {
  const t = m.todo.filter(t => t.b !== now && (t.e || Date.now() - parseInt(t.b, 36) > 216e5)), c = [...m.chars];
  return (t.length ? `<div class="note"><b>有一篇還未寫完</b><p>${x.esc(nameIn(m, t[0].c, x.cast))}的行記停在最後一行，等你選一件事寫下來。</p><button data-a="todo" data-v="${x.esc(t[0].b)}">寫完它</button></div>` : '') + takeNote(m, now) +
    (m.old && !m.oldTo && c.length ? `<div class="note"><b>以前的冒險，可以寫成行記</b><p>你在行記出現之前玩過的冒險，折成 ${m.old} 篇。選一位角色收下。</p><button data-a="old">選角色</button></div>` : '');
}
export const oldBox = (m, x) => `<h2>由誰收下這 ${m.old} 篇？</h2><p style="margin-top:12px">舊的紀錄沒有寫明是哪位角色的冒險，所以由你決定。只可以選一次。</p><div class="opts">${m.chars.map(c => `<button data-a="giveold" data-v="${x.esc(c.id)}"><b>${x.esc(c.name)}</b><small class="dim">現在有 ${B.pages(B.bookOf(m, c.id))} 篇</small></button>`).join('')}</div><button class="q" data-a="close">遲些再選</button>`;

const NODE = '<svg class="nk" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 22 12 12 22 2 12z"/></svg>';
// 一本行記
export function diaryView(m, c, x, news, tree = '', who = '', at = 'rec', tag = '', stat = '') {
  const b = B.bookOf(m, c.id), n = B.pages(b), next = B.LEVELS.find(([k]) => k > n), xs = Object.entries(b.x).reverse(), old = B.oldEdits(m, c), full = xs.length >= B.X_MAX, past = Object.values(B.oldPast(m, c.id)).reverse();
  const field = (id, label, v, max, ph) => `<label class="gap" for="${id}"><b>${label}</b>　<small class="dim">最多 ${max} 字</small></label><input type="text" id="${id}" maxlength="${max}" value="${x.esc(v)}" placeholder="${ph}" autocomplete="off">`;
  // 書脊：篇數到了便自己長出來的節，不用點數。題名和後記就在那一節填寫
  const save = `<div class="row"><button data-a="sign" data-v="${x.esc(c.id)}">儲存</button></div>`, more = { 7: () => field('dy-ti', '題名', b.ti, B.TITLE_MAX, '替這本行記取一個名字') + save, 42: () => field('dy-ps', '後記', b.ps, B.NOTE_MAX, '寫下結局時會出現的一句話') + save };
  const trunk = () => `<section class="shelf"><div class="tree trunk"><section><h4>脊骨　<small class="dim">隨篇數自己長出來，不用選</small></h4><ol>${B.LEVELS.map(([k, t]) => `<li class="${n >= k ? 'on' : ''}">${NODE}<div><b>${t}</b><small class="${n >= k ? 'red' : 'dim'}">${n >= k ? `${k} 篇時長出` : `到 ${k} 篇便長出，還差 ${k - n} 篇`}</small>${n >= k && more[k] ? more[k]() : ''}</div></li>`).join('')}</ol></section></div></section>`;
  return `<div class="wrap dy"><header class="top"><b>行記</b><button class="q" data-a="home">返回</button></header>
  <div class="row pl">${x.av(c)}<div><h2>${n >= 7 && b.ti ? `《${x.esc(b.ti)}》` : `${x.esc(c.name)}的行記`}</h2><p>${n ? `${n} 篇` : '還是空白的。'}${next ? `　<small class="dim">到 ${next[0]} 篇時，${next[1]}。</small>` : ''}</p></div></div>
  ${n ? '' : '<p>每走完一稿，行記便多一篇；寫下結局再多幾篇，難度愈高愈多。中途倒下，已經寫好的也不會消失。</p>'}
  ${who}
  <div class="chips tabs1" role="group" aria-label="行記的分頁">${[['rec', '經歷', `${xs.length}/${B.X_MAX}`], ['tree', '書脊', tag], ['old', UI.old, past.length], ['stat', '統計', '']].map(([k, t, m]) => `<button data-a="dtab" data-v="${k}" class="${at === k ? 'on' : ''}" aria-pressed="${at === k}"><b>${t}</b>${m === '' ? '' : ` <small>${m}</small>`}</button>`).join('')}</div>
  ${at === 'stat' ? stat : at === 'tree' ? `${tree ? '' : `<p class="sm">${x.esc(c.name)}沒有旁枝可以長。書脊照樣會隨篇數長高。</p>`}${trunk()}${tree}` : at === 'old' ? `<p class="sm">${past.length ? UI.oldD : UI.oldNone}</p>${past.length ? `<ul class="fx">${past.map(r => `<li><b>${x.esc(B.recTitle(r))}</b>　<span class="dim">${story(r)}</span><br>${x.esc(B.recText(r, c.name))}</li>`).join('')}</ul>` : ''}` : `${news ? `<div class="note">${UI.oldNews}</div>` : ''}<p class="sm">${UI.carry}。${UI.carryD}</p>
  ${xs.length ? `<ul class="fx">${xs.map(([, r]) => `<li><b>${x.esc(B.recTitle(r))}</b>　<span class="dim">${story(r)}</span><br>${x.esc(B.recText(r, c.name))}<br><small class="dim">${B.recTip(r)}</small></li>`).join('')}</ul>` : '<p class="dim">還沒有。每局結束時，可以選一件做過的事寫下來。</p>'}
  ${old.length && !full ? `<h3>以前改過的字</h3><p class="sm">這些字是用「${x.esc(c.name)}」這個名字改的，可以補寫進來。</p><div class="opts">${old.map(([ev, r]) => `<button data-a="writeold" data-v="${x.esc(c.id)}:${ev}"><b>${x.esc(B.recTitle(r))}</b><span class="pc">${story(r)}</span><small class="dim">寫進行記</small></button>`).join('')}</div>` : ''}`}</div>`;
}

// 甚麼也不帶的圖示（24×24，只用三角形和方形）
const ICON = { empty: 'M4 7h16v14H4zM6 9v10h12V9zM9 3h6v4H9z' };
const icon = k => `<svg class="ki" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${ICON[k] || ICON.empty}"/></svg>`;
const K0 = B.KITS.empty;
// 出發之前：帶哪些經歷、哪一件裝備、哪一件紀念品。mates 是其他玩家帶的
export function packView(m, c, mates, open, x, solo) {
  const b = B.bookOf(m, c.id), n = B.slots(B.pages(b)), q = B.packOf(m, c.id, solo), xs = Object.entries(b.x).reverse(), on = xs.filter(([k]) => q.x.includes(k)), back = m.back.v, gear = q.k === 'back' ? EQUIP[q.v] : null, K = q.kp ? B.keepOf(q.kp.v) : null, none = !gear && !K;
  const one = B.oneOf(q.kp), same = one && mates.find(p => B.oneOf(p.kp) === one), arm = B.armList(m).length ? `<div class="note"><b>${UI.arm}</b><p class="sm">${UI.armD}</p><button data-a="arm">挑一件</button></div>` : '';
  const pick = (v, hit, ic, t, d, ok = true) => `<button data-a="kit" data-v="${x.esc(v)}" aria-pressed="${hit}" class="${hit ? 'on' : ''}" ${ok ? '' : 'disabled'}><b>${ic}${x.esc(t)}</b><small>${d}</small></button>`;
  // 同一種用處的紀念品只列一件。碎片的去處較多，排成一行小按鈕
  const all = B.sorts(m).filter(k => solo ? !k.multi : !k.solo), hide = solo && B.sorts(m).some(k => k.multi), big = ['self', 'hp', 'word'].flatMap(k => all.filter(y => y.kind === k)), shards = all.filter(k => k.kind === 'shard'), num = k => { const n = B.sameSort(m, k.id).length; return n > 1 ? `<br><span class="dim">這一款有 ${n} 件，在收藏可以換另一件作代表。</span>` : ''; };
  const words = K && K.kind === 'word' ? `<div class="chips" role="group" aria-label="選一個字">${WORDS.map(v => `<button data-a="kitv" data-v="${v}" class="${q.kp.w === v ? 'on' : ''}" aria-pressed="${q.kp.w === v}">「${v}」</button>`).join('')}</div>` : '';
  const kept = !K ? '' : `<div class="note kitd"><p>${B.keepText(K)}</p><p class="sm dim">${K.d}</p>${words}${same ? `<p class="sm red">${x.esc(same.name)}也帶了這一種。它加在全隊身上，兩份只算一份。</p>` : ''}</div>`;
  return `<section class="rs pack"><h2>帶甚麼出門</h2>${arm}
  <p class="nowkit" aria-live="polite"><i><span>裝備</span><b>${gear ? x.esc(gear.n) : '空着'}</b></i><i><span>紀念品</span><b>${K ? x.esc(B.keepName(q.kp)) : '空着'}</b></i></p>
  <p class="sm">裝備和紀念品各佔一格，可以同時帶。${none ? `<b>現在兩格都空着，這一局的行記會多寫一篇。</b>` : '兩格都空着的話，這一局的行記多寫一篇。'}</p>
  <h3>裝備</h3><div class="opts">${pick('empty', !gear, icon('empty'), '不帶裝備', '這一格空着。')}${back ? pick('back:' + back, !!gear, art(back, slotOf(back)), EQUIP[back].n, `${SLOTS[slotOf(back)]}。${EQUIP[back].d}${setBox(back)}<br><span class="dim">${UI.backD}</span>`) : ''}</div>${back ? '' : '<p class="sm dim">還沒有帶回來的裝備。寫下結局之後，可以選一件帶回來。</p>'}
  <h3>紀念品　<small class="dim">${UI.keepNote}</small></h3>${kept}<div class="opts">${pick('nokeep', !K, icon('empty'), '不帶紀念品', '這一格空着。')}${big.map(y => pick('keep:' + y.id, K === y, art(y.id, 'keep'), y.n, B.keepText(y) + num(y))).join('')}</div>${shards.length ? `<p class="sm shl"><b>帶着一塊碎片出發</b>　可以較早走進另一個故事。</p><div class="chips" role="group" aria-label="帶着哪一種碎片出發">${shards.map(y => `<button data-a="kit" data-v="keep:${x.esc(y.id)}" class="${K === y ? 'on' : ''}" aria-pressed="${K === y}">${art(y.id, 'keep')}${MOTIFS[y.to].n}</button>`).join('')}</div>` : ''}${all.length ? '' : '<p class="sm dim">還沒有紀念品。送到託付的東西，或者走到第五稿之後了結自己的事，便會得到。</p>'}${hide ? '<p class="sm dim">有些紀念品只可在多人冒險帶，所以沒有列出。</p>' : ''}
  <h3>經歷　<small class="dim">${n ? `${on.length}／${n} 段` : ''}</small></h3>${!n ? '<p class="sm dim">走完第一稿，寫下第一篇行記之後，便可以帶一段經歷出門。</p>' : !xs.length ? '<p class="sm dim">行記裡還沒有可以帶出門的經歷。每局結束時，可以選一件做過的事寫下來。</p>' : `<details class="mems" data-p="mems" ${open === 'mems' ? 'open' : ''}><summary>${on.length ? on.map(([, r]) => `<span class="got1"><b>${x.esc(B.recTitle(r))}</b><small class="dim">${story(r)}</small></span>`).join('') : '<span class="dim">這一局不帶</span>'}<small class="dim">按此更換</small></summary><p class="sm">最多帶 ${n} 段。${UI.carryD}</p><div class="opts">${xs.map(([k, r]) => `<button data-a="bring" data-v="${x.esc(k)}" aria-pressed="${q.x.includes(k)}" class="${q.x.includes(k) ? 'on' : ''}"><b>${x.esc(B.recTitle(r))}</b><span class="pc">${story(r)}</span><small class="dim">${B.recTip(r)}</small></button>`).join('')}</div></details>`}</section>`;
}
