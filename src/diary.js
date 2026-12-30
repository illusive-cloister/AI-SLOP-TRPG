// 行記、行囊、舊頁和帶東西回來的畫面。只回傳文字，不改資料。x 是 main.js 交來的工具：esc、av
import * as B from './book.js';
import { STORIES, EQUIP, SLOTS } from './content.js';
import { UI, GEAR } from './growth.js';
import { MOTIFS } from './shards.js'; import * as Q from './tales.js';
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
  <div class="opts">${t.o.map((r, i) => `<button data-a="${full ? 'swap' : 'write'}" data-v="${x.esc(k)}:${i}"><b>${x.esc(B.recTitle(r))}</b><span class="pc">${story(r)}</span><small class="dim">${x.esc(B.recText(r, n))}</small><small>${B.recTip(r)}</small></button>`).join('')}</div>${full ? `<small class="dim">${UI.full}。</small>` : ''}<button class="q" data-a="nowrite" data-v="${x.esc(k)}">這一局不寫</button></div>`;
}
export function wroteBox(m, k, id, x) {
  const b = B.bookOf(m, id), r = b.x[k], got = b.p[k]; if (!got) return ''; const all = B.pages(b), up = levelUp(all - got, all);
  return `<div class="write"><h3>${x.esc(nameIn(m, id, x.cast))}的行記</h3>${r ? `<p>${x.esc(B.recText(r, nameIn(m, id, x.cast)))}</p>` : b.del.includes(k) ? '' : `<p>${UI.pickNone}</p>`}<p>這一局多了 ${got} 篇，現在一共 ${all} 篇。${up.length ? `<b>新得到的：</b>${up.join('；')}。` : ''}</p><button class="q" data-a="diary" data-v="${x.esc(id)}">翻開行記</button></div>`;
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
  return `<div class="write"><h3>${UI.take}</h3><p>${UI.takeD}${UI.backD}</p>${t.g.length ? `<h4>${UI.takeGear}</h4><div class="opts">${t.g.map(id => row('g:' + id, art(id, slotOf(id)), EQUIP[id].n, `${SLOTS[slotOf(id)]}。${EQUIP[id].d}`)).join('')}</div>` : ''}${t.k.length ? `<h4>${UI.takeKeep}</h4><div class="opts">${t.k.map(id => { const q = B.keepOf(id); return row('k:' + id, art(id, 'keep'), q.n, B.keepText(q) + UI.keepNote); }).join('')}</div>` : ''}<button class="q" data-a="takeit" data-v="${x.esc(k)}:" data-cost="${UI.takeNo}，全部留在書裡">${UI.takeNo}</button></div>`;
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

// 一本行記
export function diaryView(m, c, x, news, tree = '', who = '', at = 'rec', tag = '') {
  const b = B.bookOf(m, c.id), n = B.pages(b), next = B.LEVELS.find(([k]) => k > n), xs = Object.entries(b.x).reverse(), old = B.oldEdits(m, c), full = xs.length >= B.X_MAX, past = Object.values(B.oldPast(m, c.id)).reverse();
  const field = (id, label, v, max, ph) => `<label class="gap" for="${id}"><b>${label}</b>　<small class="dim">最多 ${max} 字</small></label><input type="text" id="${id}" maxlength="${max}" value="${x.esc(v)}" placeholder="${ph}" autocomplete="off">`;
  return `<div class="wrap dy"><header class="top"><b>行記</b><button class="q" data-a="home">返回</button></header>
  <div class="row pl">${x.av(c)}<div><h2>${n >= 7 && b.ti ? `《${x.esc(b.ti)}》` : `${x.esc(c.name)}的行記`}</h2><p>${n ? `${n} 篇` : '還是空白的。'}${next ? `　<small class="dim">到 ${next[0]} 篇時，${next[1]}。</small>` : ''}</p></div></div>
  ${n ? '' : '<p>每走完一稿，行記便多一篇；寫下結局再多幾篇，難度愈高愈多。中途倒下，已經寫好的也不會消失。</p>'}
  ${who}
  <div class="chips tabs1" role="group" aria-label="行記的分頁">${[['rec', '經歷', `${xs.length}/${B.X_MAX}`], ...(tree ? [['tree', '成長樹', tag]] : []), ['old', UI.old, past.length], ['ti', '題名與篇數', '']].map(([k, t, m]) => `<button data-a="dtab" data-v="${k}" class="${at === k ? 'on' : ''}" aria-pressed="${at === k}"><b>${t}</b>${m === '' ? '' : ` <small>${m}</small>`}</button>`).join('')}</div>
  ${at === 'tree' ? tree || `<p>${x.esc(c.name)}沒有行記可以長。</p>` : at === 'old' ? `<p class="sm">${past.length ? UI.oldD : UI.oldNone}</p>${past.length ? `<ul class="fx">${past.map(r => `<li><b>${x.esc(B.recTitle(r))}</b>　<span class="dim">${story(r)}</span><br>${x.esc(B.recText(r, c.name))}</li>`).join('')}</ul>` : ''}` : at === 'ti' ? `${n >= 7 ? field('dy-ti', '題名', b.ti, B.TITLE_MAX, '替這本行記取一個名字') : ''}${n >= 42 ? field('dy-ps', '後記', b.ps, B.NOTE_MAX, '寫下結局時會出現的一句話') : ''}${n >= 7 ? `<div class="row"><button data-a="sign" data-v="${x.esc(c.id)}">儲存</button></div>` : ''}
  <h3>篇數</h3><ul class="fx sm">${B.LEVELS.map(([k, t]) => `<li>${n >= k ? `<b>${k} 篇</b>　${t}` : `<span class="dim">${k} 篇　${t}</span>`}</li>`).join('')}</ul>` : `${news ? `<div class="note">${UI.oldNews}</div>` : ''}<p class="sm">${UI.carry}。${UI.carryD}</p>
  ${xs.length ? `<ul class="fx">${xs.map(([, r]) => `<li><b>${x.esc(B.recTitle(r))}</b>　<span class="dim">${story(r)}</span><br>${x.esc(B.recText(r, c.name))}<br><small class="dim">${B.recTip(r)}</small></li>`).join('')}</ul>` : '<p class="dim">還沒有。每局結束時，可以選一件做過的事寫下來。</p>'}
  ${old.length && !full ? `<h3>以前改過的字</h3><p class="sm">這些字是用「${x.esc(c.name)}」這個名字改的，可以補寫進來。</p><div class="opts">${old.map(([ev, r]) => `<button data-a="writeold" data-v="${x.esc(c.id)}:${ev}"><b>${x.esc(B.recTitle(r))}</b><span class="pc">${story(r)}</span><small class="dim">寫進行記</small></button>`).join('')}</div>` : ''}`}</div>`;
}

// 甚麼也不帶的圖示（24×24，只用三角形和方形）
const ICON = { empty: 'M4 7h16v14H4zM6 9v10h12V9zM9 3h6v4H9z' };
const icon = k => `<svg class="ki" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${ICON[k] || ICON.empty}"/></svg>`;
const K0 = B.KITS.empty, split = a => { const o = new Map(); for (const y of a) { const n = y.to ? `往${MOTIFS[y.to].n}的地方` : Q.keepGroup(y.id); o.set(n, [...(o.get(n) || []), y]); } return [...o]; };
const KIND = [['shard', '帶着碎片出發'], ['self', '穩住自我'], ['hp', '擋一擋傷'], ['word', '自己選一個字']];
// 出發之前：帶哪些經歷、哪一件東西。mates 是其他玩家帶的
export function packView(m, c, mates, open, x, solo) {
  const b = B.bookOf(m, c.id), n = B.slots(B.pages(b)), q = B.packOf(m, c.id, solo), xs = Object.entries(b.x).reverse(), on = xs.filter(([k]) => q.x.includes(k)), K = q.k === 'keep' ? B.keepOf(q.v) : B.KITS[q.k], back = m.back.v;
  const one = B.oneOf(q), same = one && mates.find(p => B.oneOf(p.kit) === one), arm = B.armList(m).length ? `<div class="note"><b>${UI.arm}</b><p class="sm">${UI.armD}</p><button data-a="arm">挑一件</button></div>` : '';
  const pick = (v, ic, t, d, ok = true) => { const hit = q.k + (q.k === 'back' || q.k === 'keep' ? ':' + q.v : '') === v; return `<button data-a="kit" data-v="${x.esc(v)}" aria-pressed="${hit}" class="${hit ? 'on' : ''}" ${ok ? '' : 'disabled'}><b>${ic}${x.esc(t)}</b><small>${d}</small></button>`; };
  // 紀念品按用處分四類；一類多過八件，再按去處或原因分開，不用一頁拉到底
  const keeps = m.keeps.map(B.keepOf).filter(k => k && (solo || !k.solo)), kinds = KIND.map(([k, t]) => [k, t, keeps.filter(y => y.kind === k)]).filter(([, , a]) => a.length), own = q.k === 'keep' ? K : null, g = x.kg || {}, at = kinds.find(([k]) => k === (g.k || (own || {}).kind)) || kinds[0];
  const subs = at && at[2].length > 8 ? split(at[2]) : null, cur1 = subs && (subs.find(([n]) => n === g.s) || (!g.s && own && subs.find(([, a]) => a.includes(own))) || subs[0]), show = at ? subs ? cur1[1] : at[2] : [];
  const chip = (v, on, t) => `<button data-a="kg" data-v="${v}" class="${on ? 'on' : ''}" aria-pressed="${on}">${t}</button>`, group = !at ? '' : `<div class="chips" role="group" aria-label="紀念品的用處">${kinds.map(([k, t, a]) => chip(k, k === at[0], `${t} ${a.length}`)).join('')}</div>${subs ? `<div class="chips sub" role="group" aria-label="再分小類">${subs.map(([n, a]) => chip(`${at[0]}:${n}`, n === cur1[0], `${n} ${a.length}`)).join('')}</div>` : ''}<div class="opts">${show.map(y => pick('keep:' + y.id, art(y.id, 'keep'), y.n, B.keepText(y) + (solo && y.multi ? UI.keepMulti : ''), B.keepOk(y.id, solo))).join('')}</div>`;
  const text = q.k === 'back' ? [EQUIP[q.v].d + '。', UI.backD] : q.k === 'keep' ? [B.keepText(K), `${K.d}`] : [K.d, K.x], list = q.k === 'word' || (q.k === 'keep' && K.kind === 'word') ? WORDS : null, cur = q.k === 'word' ? q.v : q.w;
  return `<section class="rs pack"><h2>帶甚麼出門</h2>${arm}<h3>${UI.things}　<small class="dim">${UI.thingsD}</small></h3>
  <p class="nowkit" aria-live="polite"><span>現在選了</span><b>${x.esc(q.k === 'back' ? EQUIP[q.v].n : q.k === 'keep' ? K.n + (q.w ? `「${q.w}」` : '') : K.n)}</b></p>
  <div class="note kitd"><p>${text[0]}</p><p class="sm dim">${text[1]}</p>${list ? `<div class="chips" role="group" aria-label="選一個字">${list.map(v => `<button data-a="kitv" data-v="${v}" class="${cur === v ? 'on' : ''}" aria-pressed="${cur === v}">「${v}」</button>`).join('')}</div>` : ''}${same ? `<p class="sm red">${x.esc(same.name)}也帶了這一種。它加在全隊身上，兩份只算一份。</p>` : ''}</div>
  <div class="opts">${pick('empty', icon('empty'), K0.n, K0.d)}</div>
  ${back ? `<h4>${UI.gBack}</h4><div class="opts">${pick('back:' + back, art(back, slotOf(back)), EQUIP[back].n, `${SLOTS[slotOf(back)]}。${EQUIP[back].d}`)}</div>` : ''}
  ${group ? `<h4>${UI.gKeep}　<small class="dim">${UI.keepNote}</small></h4>${group}` : ''}
  <h3>經歷　<small class="dim">${n ? `${on.length}／${n} 段` : ''}</small></h3>${!n ? '<p class="sm dim">走完第一稿，寫下第一篇行記之後，便可以帶一段經歷出門。</p>' : !xs.length ? '<p class="sm dim">行記裡還沒有可以帶出門的經歷。每局結束時，可以選一件做過的事寫下來。</p>' : `<details class="mems" data-p="mems" ${open === 'mems' ? 'open' : ''}><summary>${on.length ? on.map(([, r]) => `<span class="got1"><b>${x.esc(B.recTitle(r))}</b><small class="dim">${story(r)}</small></span>`).join('') : '<span class="dim">這一局不帶</span>'}<small class="dim">按此更換</small></summary><p class="sm">最多帶 ${n} 段。${UI.carryD}</p><div class="opts">${xs.map(([k, r]) => `<button data-a="bring" data-v="${x.esc(k)}" aria-pressed="${q.x.includes(k)}" class="${q.x.includes(k) ? 'on' : ''}"><b>${x.esc(B.recTitle(r))}</b><span class="pc">${story(r)}</span><small class="dim">${B.recTip(r)}</small></button>`).join('')}</div></details>`}</section>`;
}
