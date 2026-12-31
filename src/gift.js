// 分墨、送裝備、換下來的舊裝備、攤檔湊墨、特殊節點的畫面。x 是 main.js 給的工具：{ E, C, esc, av, st, me, solo, shIcon, H, W }
import { SHARE_UI as U } from './share.js';
import { NODES } from './nodes.js';
import { UI as GU } from './growth.js';
import { icon } from './icons.js'; import { setBox, setMove } from './set-view.js';
const put = (t, m) => t.replace(/\{(甲|乙|物二|物|數|貨)\}/g, (_, k) => m[k] ?? '');
const mates = x => x.st.players.filter(p => !p.ai && p !== x.me);
const btn = (a, v, t, c = '', off = false, pay = '') => `<button data-a="${a}" data-v="${v}"${pay ? ` data-cost="${pay}"` : ''} class="${c}" ${off ? 'disabled' : ''}>${t}</button>`;
export const newKey = () => Math.random().toString(36).slice(2, 12);

/* ---------- 畫面上方：等人收下、等自己收下、換下來的舊裝備 ---------- */
export function offerBar(x) {
  const { st, me, esc, C } = x, o = st.offer, out = [], name = id => esc((st.players.find(p => p.id === id) || {}).name || ''); if (!me) return '';
  if (o && o.to === me.id) { const e = x.E.isForged(st.players.find(p => p.id === o.from) || {}, o.g) ? x.E.forgedOf(o.g) : C.EQUIP[o.g], m = { 甲: name(o.from), 物: e.n, 物二: o.h ? C.EQUIP[o.h].n : '' }; out.push(`<div class="note ask"><b>${put(o.h ? U.gear.swap : U.gear.offer, m)}</b><small>${C.SLOTS[o.k]}　${e.n}：${e.d}${o.h ? `<br>你現在的「${m.物二}」：${x.E.gearIn(me, o.k).d}` : ''}<br>轉手不會回復生命或自我。</small><div class="row">${btn('take', o.g, o.h ? U.gear.yes2 : U.gear.yes, 'go', false, o.h ? `交出「${m.物二}」` : '')}${btn('refuse', o.g, U.gear.no)}</div></div>`); }
  if (o && o.from === me.id) out.push(`<div class="note ask"><b>「${C.EQUIP[o.g].n}」：${put(U.gear.wait, { 乙: name(o.to) })}</b><div class="row">${btn('unoffer', '', o.old ? put(U.old.ink, {}) : '收回')}</div></div>`);
  if (me.old && !(o && o.old && o.from === me.id)) { const ms = o ? [] : x.E.matesFor(st, me).filter(p => x.E.canOffer(st, me, p, me.old.k, true)); out.push(`<div class="note ask"><b>${put(U.old.ask, { 物: C.EQUIP[me.old.id].n })}</b><small>${me.old.b ? GU.backInk : '不選的話，走多一頁便會化成墨。'}</small><div class="row">${btn('melt', '', me.old.b ? '留在這裡' : U.old.ink, 'go', false, `「${C.EQUIP[me.old.id].n}」會消失`)}${ms.map(p => btn('giveold2', esc(p.id), put(U.old.give, { 乙: esc(p.name) }), '', false, `送出「${C.EQUIP[me.old.id].n}」`)).join('')}</div></div>`); }
  return out.join('');
}

/* ---------- 分墨、送裝備的對話框 ---------- */
const amount = (id, n, max) => `<div class="amt"><button data-a="amt" data-v="-1" aria-label="少一滴">−</button><input id="${id}" type="number" inputmode="numeric" min="1" max="${max}" value="${n}" aria-label="墨滴數目"><button data-a="amt" data-v="1" aria-label="多一滴">＋</button></div>`;
export const canInk = x => x.st.purse && x.me && x.E.inkOf(x.st, x.me) > 0 && mates(x).some(p => !p.away) && x.st.phase !== 'end';
export function inkBox(x, to, n = 1) {
  const has = x.E.inkOf(x.st, x.me), ms = mates(x), t = ms.find(p => p.id === to && !p.away) || ms.find(p => !p.away); if (!t || !has) return '';
  n = Math.max(1, Math.min(has, n)); return `<h2 id="ask-t">${put(U.ink.ask, { 數: n, 乙: x.esc(t.name) })}</h2><p class="sm">你有 ${has} 滴墨。送出之後立即到對方手上，不能收回。</p>${ms.length > 1 ? `<div class="chips" role="group" aria-label="送給誰">${ms.map(p => btn('inkto', x.esc(p.id), `${x.esc(p.name)}${p.away ? '（離線）' : `　${p.ink || 0} 滴`}`, p === t ? 'on' : '', !!p.away)).join('')}</div>` : ''}${amount('amt', n, has)}<div class="row"><button class="go" data-a="inkyes" data-cost="送出之後不能收回">${U.ink.yes}</button><button data-a="close">${U.ink.no}</button></div>`;
}
export const inkAsk = (x, to, n) => put(U.ink.ask, { 數: n, 乙: (x.st.players.find(p => p.id === to) || {}).name || '' });
export const giftable = (x, k) => x.st.purse && x.me && mates(x).some(p => !p.away && x.me[k] && !x.C.EQUIP[x.me[k]].own && !x.E.onLoan(x.me, k)) && !['lobby', 'end', 'combat'].includes(x.st.phase);
export function gearBox(x, k) {
  const g = x.E.gearIn(x.me, k); if (!g) return ''; const row = p => { const t = x.E.gearIn(p, k), ok = x.E.canOffer(x.st, x.me, p, k); return btn('offerto', `${k}:${x.esc(p.id)}`, `<b>${x.esc(p.name)}</b><small>${p.away ? '離線，暫時不能收' : !t ? '這一格是空的' : x.C.EQUIP[p[k]].own ? `「${t.n}」不能離開主人` : x.E.onLoan(p, k) ? `「${t.n}」是借來的，不能轉手` : p[k] === x.me[k] ? '已經有一件一樣的' : `用「${t.n}」交換：${t.d}`}</small>`, '', !ok, `對方收下後，「${g.n}」便歸對方`); };
  return `<h2>把「${g.n}」送給誰？</h2><p class="sm">${g.d}。對方收下才算數。對方同一格已有裝備，便會互相交換。轉手不會回復生命或自我。${x.st.offer ? '<br><b>正在等另一件裝備有人收下，請稍後再試。</b>' : ''}</p><div class="opts">${mates(x).map(row).join('')}</div><button data-a="close">${U.ink.no}</button>`;
}

/* ---------- 攤檔 ---------- */
export function poolLine(x, g) {
  if (!g.pool) return ''; const n = Object.values(g.pool).reduce((a, b) => a + b, 0);
  return `<small class="pooled" style="grid-column:1/-1"><b>${put(U.pool.have, { 數: n })}，${put(U.pool.short, { 數: g.cost - n })}</b>　${Object.entries(g.pool).map(([id, k]) => `${x.esc((x.st.players.find(p => p.id === id) || {}).name || '')} ${k} 滴`).join('，')}</small>`;
}
export function buyBox(x, i, name, d) {
  const g = x.st.node.goods[i], has = x.E.inkOf(x.st, x.me), pool = g.pool || {}, full = g.cost - Object.values(pool).reduce((a, b) => a + b, 0), n = x.E.priceOf(x.st, x.me, g), mine = pool[x.me.id], eq = g.k === 'equip', old = eq && x.E.gearIn(x.me, x.C.EQUIP[g.id].k), max = Math.min(has, full - 1);
  return `<h2>${put(U.buy.ask, { 數: n, 貨: name })}</h2><p class="sm">${d}</p><p class="sm">你有 ${has} 滴墨。${eq ? (old ? `會換下「${old.n}」。` : '') : `買下之後全隊受惠，所以可以一起湊。湊夠便自動買下，不夠便在離開攤檔時全數退回。`}${n < full ? `自己一人付，你少付 ${full - n} 滴；一起湊便照原價 ${full} 滴。` : ''}</p>${poolLine(x, g)}<div class="row">${btn('buyyes', i, has < n ? `還欠 ${n - has} 滴` : U.buy.yes, 'go', has < n)}<button data-a="close">${U.buy.no}</button></div>${!eq && max > 0 ? `<h3>${U.pool.t}</h3>${amount('amt', Math.min(max, Math.ceil(full / 2)), max)}<div class="row">${btn('poolyes', i, '放進碟子')}</div>` : ''}${mine ? `<div class="row">${btn('poolno', i, `${U.pool.back}（${mine} 滴）`)}</div>` : ''}`;
}

/* ---------- 特殊節點 ---------- */
export const wayBox = (x, nd) => { const id = Object.keys(nd.way || {}).find(k => k === x.me?.id) || (nd.nk === 'raksha' ? Object.keys(nd.way || {})[0] : ''), w = id && nd.way[id], p = w && x.st.players.find(p => p.id === id); if (!w || !p) return ''; const did = nd.more[id];
  return `<div class="see">${x.av(p, true)}<p><small class="dim">${x.esc(p.name)}留意到</small><br>${x.esc(w.see)}${did ? `<br><br>${x.esc(w.ok)}` : ''}</p></div>${did ? `<ul class="fx"><li>${wayGot(NODES[nd.nk].way)}</li></ul>` : ''}${!did && p === x.me && !(nd.two && nd.two[id]) ? `<div class="row"><button data-a="node" data-op="way" data-cost="只此一次">${x.esc(w.t)}</button></div>` : ''}`; };
// 付出多少照實寫：有人付得較少，便寫明是誰、為甚麼。專屬做法用過之後，機會和件數也一併改
export function ruleText(x, nd) {
  const { st, E, me } = x, N = NODES[nd.nk], w = N.way, own = nd.type !== 'node', ps = (own ? [me] : st.players.filter(p => !p.ai && !p.away)).filter(p => p && !p.down), solo = own || !st.purse, did = p => !!(nd.more || {})[p.id]; let r = nd.rule; if (!r || !ps.length) return r || '';
  if (w.more && (nd.nk === 'raksha' ? Object.keys(nd.more || {}).length : did(ps[0]))) r = r.replace('看過兩件', '最多看過三件');
  if (nd.nk === 'skin') { const a = ps.filter(did), t = `${50 + w.luck}% 機會得到一件異物，否則甚麼也沒有`; if (a.length) r = solo ? r.replace('一半機會得到一件異物，一半機會甚麼也沒有', t) : r + `由${a.map(p => p.name).join('、')}去，便有 ${t}。`; }
  const hit = r.match(/(\d) (點(生命|自我)|滴墨)/) || [], base = +hit[1], unit = hit[2] === '滴墨' ? '滴' : '點', cost = N.type === 'forge' ? p => E.forgeCost(st, p) : ['bird', 'mermaid', 'perseus', 'skin'].includes(nd.nk) ? p => E.nodeCost(st, p) : null; if (!base || !cost) return r;
  const why = p => (nd.nk === 'mermaid' && st.vo && st.vo.id === p.id ? '交出過聲音' : '用了自己的做法'), a = ps.filter(p => cost(p) < base); if (!a.length) return r;
  return solo ? r.replace(/\d (?=點(生命|自我)|滴墨)/, cost(a[0]) + ' ') + `（原本是 ${base}，你${why(a[0])}，所以少付）` : r + `（${a.map(p => `${p.name}${why(p)}，只付 ${cost(p)} ${unit}`).join('；')}）`;
}
export const ruleBox = (x, nd) => (nd.rule ? `<div class="note rule"><b>${x.esc(ruleText(x, nd))}</b></div>` : '');
const wayGot = w => (w.more ? '可以多看一件' : w.luck ? `機會 +${w.luck}%` : w.soft ? '敵人開場少兩成生命' : '你少付一點');
// 糖屋和塔：各人自己決定
export function nodeView(x) {
  const { st, me, E, C } = x, nd = st.node, N = NODES[nd.nk], done = st.ready[me?.id] !== undefined, ty = N.type, two = me && nd.two[me.id], top = `<p style="margin-top:14px">${x.esc(nd.x)}</p>${ruleBox(x, nd)}`; if (!me) return top;
  if (done) return top + `<p>${nd.did[me.id] ? x.esc(nd.did[me.id]) : '你甚麼也沒有換。'}</p>`;
  const gearBtn = (id, i, pay) => { const e = C.EQUIP[id]; return `<button data-a="node" data-op="take" data-v="${i}" data-cost="${pay(e)}"><b>${icon(id, e.k)}${C.SLOTS[e.k]}「${e.n}」</b><small>${e.d}${e.sk ? `。武器技能「${C.SKILLS[e.sk].n}」：${C.SKILLS[e.sk].d}` : ''}</small>${me[e.k] ? `<small>你現在的「${E.gearIn(me, e.k).n}」：${E.gearIn(me, e.k).d}</small>` : ''}${setMove(me, id)}${setBox(id, me)}<small class="dim"><em>${e.x}</em></small></button>`; };
  if (two && !two.old) return top + `<p>兩件行裝掛在樹上。揀一件帶走，另一件便錯過了。</p><div class="opts">${two.o.map((id, i) => gearBtn(id, i, e => (me[e.k] ? `換走身上的「${C.EQUIP[me[e.k]].n}」` : `拿走「${e.n}」，另一件便錯過了`))).join('')}</div>`;
  const leave = `<button data-a="node" data-op="leave"><b>${N.out}</b></button>`, has0 = E.inkOf(st, me);
  if (me && me.down && !two) return top + wayBox(x, nd) + `<p class="dim">你倒下了，這一次甚麼也做不到。</p><div class="opts">${leave}</div>`;
  if (nd.nk === 'perseus') { const c = E.nodeCost(st, me), ok = !me.down && me.self > c; return top + wayBox(x, nd) + `<div class="opts"><button data-a="node" data-op="dip" data-cost="自我 −${c}" ${ok ? '' : 'disabled'}><b>${N.t}</b><span class="pc">自我 −${c}</span><small>${ok ? '看過兩件裝備之後，揀走一件。' : '你的自我太少，付不起。'}</small></button>${leave}</div>`; }
  if (nd.nk === 'seven') { const max = Math.min(6, has0); return top + wayBox(x, nd) + (max && !me.down ? `<p>${N.t}　<small class="dim">你有 ${has0} 滴墨，猜中的機會是 ${E.betOdds(st, me)}%，猜錯的話，押下的便沒有了</small></p><div class="opts bets">${[1, 2, 3, 4, 5, 6].map(n => `<button data-a="node" data-op="bet" data-v="${n}" data-cost="押上 ${n} 滴墨，猜錯便沒有了" ${n > max ? 'disabled' : ''}><b>押 ${n} 滴</b></button>`).join('')}</div>` : '<p class="dim">你沒有墨可以押。</p>') + `<div class="opts">${leave}</div>`; }
  if (two) return top + wayBox(x, nd) + `<p>「${C.EQUIP[two.old].n}」交出去了。揀一件帶走，不能換回。${nd.more[me.id] && two.o.length < 3 ? '這一類只有兩件。' : ''}</p><div class="opts">${two.o.map((id, i) => { const e = C.EQUIP[id]; return `<button data-a="node" data-op="take" data-v="${i}" data-cost="「${C.EQUIP[two.old].n}」換成「${e.n}」，不能換回"><b>${icon(id, e.k)}「${e.n}」</b><small>${e.d}${e.sk ? `。武器技能「${C.SKILLS[e.sk].n}」：${C.SKILLS[e.sk].d}` : ''}</small>${setMove(me, id)}${setBox(id, me)}<small class="dim"><em>${e.x}</em></small></button>`; }).join('')}</div>`;
  const cost = ty === 'forge' ? E.forgeCost(st, me) : 0, has = E.inkOf(st, me), can = E.nodeSlots(nd.nk, me), fg = ty === 'forge';
  const rows = Object.keys(C.SLOTS).filter(k => me[k]).map(k => { const e = E.gearIn(me, k), why = can.includes(k) ? (has < cost ? `墨滴不足，需要 ${cost} 滴` : '') : e.own ? '這一件認了主人，不能交出來' : '已經加工過'; return `<button data-a="node" data-op="${fg ? 'forge' : 'put'}" data-k="${k}" data-cost="${fg ? `付 ${cost} 滴墨` : `交出「${e.n}」，不能取回`}" ${why ? 'disabled' : ''}><b>${icon(me[k], k)}${C.SLOTS[k]}「${e.n}」</b>${fg && !why ? `<span class="pc">${cost} 滴</span>` : ''}<small>${why || (fg ? `${e.d}　→　${E.forgedOf(me[k]).d}` : e.d)}</small></button>`; }).join('');
  return top + wayBox(x, nd) + `${rows ? `<p>${N.t}${fg ? `　<small class="dim">你有 ${has} 滴墨</small>` : '　<small class="dim">交出去的不能取回</small>'}</p>` : '<p class="dim">你身上沒有裝備，這裡沒有用得着的東西。</p>'}<div class="opts">${rows}<button data-a="node" data-op="leave"><b>${N.out}</b></button></div>`;
}
