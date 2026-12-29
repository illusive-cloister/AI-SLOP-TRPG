// 收藏的結局：按開重看正文，連同是誰、和誰、在哪一天寫下。只記由 v0.49 起的事，以前的不會猜
// meta.en = { 結局名稱: { c 有紀錄以來寫過幾次、t 第一次的時間、p 角色、m 隊友、b 首領、x 自己寫的結局正文、o 在有紀錄之前已經寫過 } }
import { BOSSES } from './content.js';
const obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), txt = (x, n) => [...String(typeof x === 'string' ? x : '')].slice(0, n).join('');
const FROM = new Map(Object.entries(BOSSES).flatMap(([b, B]) => B.o.map(o => [o.okf.end, { b, x: o.ok }]))), NAMES = 5;
export function fitEn(x) {
  const o = {}; for (const [k, v0] of Object.entries(obj(x)).slice(0, 20)) { const v = obj(v0), n = txt(k, 20); if (!n || n === '__proto__' || !(v.c > 0)) continue; o[n] = { c: Math.floor(Math.min(v.c, 1e6)), t: Number.isFinite(v.t) && v.t > 0 ? v.t : 0, p: txt(v.p, 12), m: (Array.isArray(v.m) ? v.m : []).map(q => txt(q, 12)).filter(Boolean).slice(0, NAMES), b: Object.hasOwn(BOSSES, v.b) || v.b === 'duel' ? v.b : '', x: txt(v.x, 400), ...(v.o ? { o: 1 } : {}) }; }
  return o;
}
// 兩部裝置合在一起：第一次以較早的一份為準，次數取較大者
export function joinEn(a, b) { const x = fitEn(a), y = fitEn(b), o = { ...y }; for (const [k, v] of Object.entries(x)) { const w = o[k]; o[k] = !w ? v : { ...((v.t || Infinity) <= (w.t || Infinity) ? v : w), c: Math.max(v.c, w.c), ...(v.o || w.o ? { o: 1 } : {}) }; } return o; }
// 一局結束時記一次。had 是這個結局以前已經得到過
export function noteEnd(en, s, me, had, now) {
  const n = s.ending, was = Object.hasOwn(obj(en), n) && en[n]; if (!n) return en;
  return { ...en, [n]: was ? { ...was, c: was.c + 1 } : fitEn({ [n]: { c: 1, t: now, p: me ? me.name : '', m: s.players.filter(p => p !== me).map(p => p.name), b: s.endB || '', x: s.endX || '', ...(had ? { o: 1 } : {}) } })[n] };
}
const day = t => { const d = new Date(t); return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`; };
const paras = (x, esc) => x.split('\n\n').map(y => `<p>${esc(y)}</p>`).join('');
// 一格。duel 是單人主線的結局：{ n, x }，只在得到之後才傳進來正文
export function endItem(n, m, how, { esc, duel }) {
  if (!m.ends.includes(n)) return `<li><span class="dim">▢▢▢▢　${how}</span></li>`;
  const e = Object.hasOwn(m.en, n) ? m.en[n] : null, f = FROM.get(n), b = f ? f.b : e && Object.hasOwn(BOSSES, e.b) ? e.b : '', x = f ? f.x : n === duel.n ? duel.x : e ? e.x : '';
  const row = (k, v) => `<dt>${k}</dt><dd>${v}</dd>`, first = e && !e.o;
  const facts = [b && row('在誰之後', `首領「${BOSSES[b].n}」`), e && row(first ? '第一次寫下' : '最早的紀錄', `${esc(e.p || '沒有留下名字')}${e.m.length ? `，同行的有${e.m.map(esc).join('、')}` : '，獨自一人'}`), e && e.t && row('日期', day(e.t)), row('次數', e ? `${e.c} 次${e.o ? '（只計由 v0.49 起）' : ''}` : '沒有紀錄')].filter(Boolean).join('');
  return `<li class="endx"><details><summary><b>${esc(n)}</b></summary>${x ? paras(x, esc) : '<p class="dim">當時寫下的句子沒有留下紀錄。下一次再寫下這個結局，便會保存在這裡。</p>'}<dl class="sm">${facts}</dl>${e ? '' : '<p class="sm dim">這是有紀錄之前寫下的，誰在場、哪一天，都沒有人記得。</p>'}</details></li>`;
}
