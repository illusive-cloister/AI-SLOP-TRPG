import * as C from './content.js';
import * as E from './engine.js';
import { art } from './art.js';
import { meta, saveMeta, merge, useCloud, wipe, imgs, setImg } from './store.js';
import { soloNet, soloSave } from './net-solo.js';
import { firebaseConfig } from './config.js';
import * as Fire from './net-fire.js';

const $ = s => document.querySelector(s), app = $('#app');
const esc = x => String(x ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const K = Object.keys(C.STATS), cfg = globalThis.__FIRE__ || firebaseConfig;
let view = 'home', net = null, st = null, me = null, draft = null, lastPid = -1, chat = [], online = true, present = {}, busy = false, openPl = null, recorded = 0, shownRoll = -1, joined = false;

/* ---------- 小工具 ---------- */
let tt; function toast(t) { $('#toast').textContent = t; clearTimeout(tt); tt = setTimeout(() => { $('#toast').textContent = ''; }, 4500); }
const okImg = x => typeof x === 'string' && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(x);
const imgOf = p => p.img || (p.stats && !p.cid ? imgs[p.id] : net ? (p.id === net.uid && imgs[p.cid]) || (net.avatars && net.avatars[p.id]) : '');
function av(p, small) { const img = imgOf(p); return okImg(img) ? `<img class="av${small ? ' s' : ''}" src="${img}" alt="">` : `<span class="av c${p.color | 0}${small ? ' s' : ''}" aria-hidden="true">${esc([...(p.name || '?')][0])}</span>`; }
const bar = (n, v, m, c) => `<div class="bar ${c}">${n}<span><i style="width:${Math.max(0, Math.min(100, v / m * 100))}%"></i></span>${v}/${m}</div>`;
const statRow = f => `<div class="stats">${K.map(k => `<span>${C.STATS[k]}<b>${f(k)}</b></span>`).join('')}</div>`;
const small = x => (okImg(x) ? x : '');
const newChar = () => ({ id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: '', color: 1, stats: Object.fromEntries(K.map(k => [k, 50])), trait: 'scribe', persona: 'calm', lines: {}, t: 0 });
const curChar = () => meta.chars.find(c => c.id === meta.cur) || meta.chars[0];
const me_ = () => st && net && st.players.find(p => p.id === net.uid);
const charFor = c => ({ cid: c.id, name: c.name, color: c.color, stats: c.stats, trait: c.trait, persona: c.persona, lines: c.lines });
async function guard(f) { if (busy) return; busy = true; try { await f(); } catch (e) { console.error(e); toast(e.code === 'auth/popup-closed-by-user' ? '登入視窗已關閉。' : e.code === 'auth/popup-blocked' ? '瀏覽器擋住了登入視窗，請允許彈出視窗後再試。' : e.code ? `連線出了問題（${e.code}）。` : e.message || '出了一點問題，請再試一次。'); } busy = false; }
const send = a => guard(async () => { if (net) await net.dispatch(a); });

/* ---------- 首頁 ---------- */
function home() {
  const c = curChar(), save = soloSave();
  return `<div class="wrap home"><header class="top"><b>AI-slop-trpg</b>${cfg ? (me && !me.guest ? `<span class="sm">${esc(me.name || '已登入')}</span><button class="q" data-a="out">登出</button>` : `<button class="q" data-a="in">以 Google 登入</button>`) : ''}</header>
  ${art('home')}<h1>有一行空白，剛好放得下你。</h1><p style="margin-top:12px">1 至 4 人的文字冒險。帶着你的角色走進被寫壞了的童話與神話，投票、擲骰，走到第五層的最後一頁。</p>
  <div class="cols"><section><h3>角色</h3>${c ? `<div class="row" style="margin:12px 0">${av(c)}<div><b>${esc(c.name)}</b><br><small class="dim">${C.TRAITS[c.trait].n}，${C.PERSONAS[c.persona].n}</small></div></div>` : '<p class="dim">還沒有角色。先捏一個，才可以出發。</p>'}<div class="row"><button data-a="chars">${c ? '更換或編輯' : '捏一個角色'}</button><button class="q" data-a="book">收藏</button></div></section>
  <section><h3>單人</h3><p class="dim">可以帶迴觀同行。進度會自動保存在這部裝置。</p><div class="row">${save ? '<button class="go" data-a="resume">繼續上次冒險</button>' : ''}<button class="${save ? '' : 'go'}" data-a="solo">開始新冒險</button></div></section>
  <section><h3>和朋友一起</h3>${cfg ? `<div class="row"><button class="go" data-a="host">開房</button></div><form class="row" data-f="join" style="margin-top:12px"><input class="grow" type="text" id="roomcode" aria-label="五位房號" placeholder="輸入五位房號" maxlength="5" autocapitalize="characters" autocomplete="off" value="${esc(new URLSearchParams(location.search).get('room') || '')}"><button>加入</button></form>${!me || me.guest ? '<p class="sm dim" style="margin-top:12px">未登入便是訪客，系統會給你一個臨時帳號，並在建立 30 日後自動刪除。訪客的角色和收藏只存在這部裝置；想長期保存或換裝置遊玩，請以 Google 登入。</p>' : '<p class="sm dim" style="margin-top:12px">角色設定和收藏會跟着帳號走。頭像圖片不會，換裝置時要重新選一次。</p>'}` : '<p class="dim">這是試玩版，未接上連線服務，暫時只能單人遊玩。</p>'}</section></div></div>`;
}
/* ---------- 角色 ---------- */
function chars() {
  return `<div class="wrap"><header class="top"><b>我的角色</b><button class="q" data-a="home">返回</button></header><div class="cards">${meta.chars.map(c => `<div class="card ${curChar() === c ? 'sel' : ''}"><div class="row">${av(c)}<div><b>${esc(c.name)}</b><br><small class="dim">${C.TRAITS[c.trait].n}，${C.PERSONAS[c.persona].n}</small></div></div>${statRow(k => c.stats[k])}<div class="row" style="margin-top:8px">${curChar() === c ? '<span class="red">使用中</span>' : `<button data-a="use" data-v="${esc(c.id)}">選用</button>`}<button class="q" data-a="edit" data-v="${esc(c.id)}">編輯</button><button class="q" data-a="del" data-v="${esc(c.id)}">刪除</button></div></div>`).join('') || '<p>還沒有角色。</p>'}</div>
  <div class="row">${meta.chars.length < 12 ? '<button class="go" data-a="new">捏新角色</button>' : '<span class="dim">最多保存 12 個角色。</span>'}<button class="q" data-a="io">備份與還原</button></div></div>`;
}
const left = () => E.STAT_SUM - K.reduce((n, k) => n + draft.stats[k], 0);
function editor() {
  const d = draft;
  return `<div class="wrap"><header class="top"><b>捏角色</b><button class="q" data-a="chars">返回</button></header><div class="cols">
  <section><h3>身分</h3><label>名字<input type="text" id="c-name" data-d="name" maxlength="12" value="${esc(d.name)}" placeholder="最多 12 個字"></label>
  <div class="row" style="margin:14px 0">${av({ ...d, name: d.name || '？' })}<label class="grow">頭像圖片（可不選）<input type="file" id="c-img" accept="image/*" style="width:100%"></label>${d.img ? '<button class="q" data-a="noimg">移除圖片</button>' : ''}</div>
  <small class="dim">圖片存在這部裝置。多人時會傳一張小圖給同房的隊友看，你離開或斷線便會刪除。</small><div class="chips" style="margin-top:10px" role="group" aria-label="代表顏色">${['白', '紅', '藍', '黃', '黑', '綠'].map((n, i) => `<button class="${d.color === i ? 'on' : ''}" data-a="color" data-v="${i}">${n}</button>`).join('')}</div></section>
  <section><h3>能力 <span id="left" class="red">還有 ${left()} 點</span></h3>${K.map(k => `<label class="alloc">${C.STATS[k]}<input type="range" id="s-${k}" data-s="${k}" min="20" max="75" step="5" value="${d.stats[k]}"><b id="v-${k}">${d.stats[k]}</b></label>`).join('')}<small class="dim">數字就是判定的基本成功率。體魄愈高，生命愈多；意志愈高，自我愈多。</small></section>
  <section><h3>出身</h3><div class="chips">${Object.entries(C.TRAITS).map(([k, t]) => `<button class="${d.trait === k ? 'on' : ''}" data-a="trait" data-v="${k}">${t.n}</button>`).join('')}</div><p style="margin-top:10px">${C.TRAITS[d.trait].d}</p></section>
  <section><h3>性格</h3><div class="chips">${Object.entries(C.PERSONAS).map(([k, t]) => `<button class="${d.persona === k ? 'on' : ''}" data-a="persona" data-v="${k}">${t.n}</button>`).join('')}</div><p style="margin-top:10px">「${C.PERSONAS[d.persona].l.crit[0]}」</p>
  <details ${Object.values(d.lines).some(Boolean) ? 'open' : ''}><summary>自訂台詞</summary><small class="dim">留空的場合會使用性格的預設台詞。</small>${Object.entries(C.OCCASIONS).map(([k, n]) => `<label class="sm">${n}<input type="text" id="l-${k}" data-l="${k}" maxlength="40" value="${esc(d.lines[k])}" placeholder="${esc(C.PERSONAS[d.persona].l[k][0])}"></label>`).join('')}</details></section></div>
  <div class="row" style="margin-top:22px"><button class="go" data-a="savechar">儲存角色</button></div></div>`;
}
function book() {
  const all = ['無結局', '圓滿', '此處無誤', '紅筆易主'];
  return `<div class="wrap"><header class="top"><b>收藏</b><button class="q" data-a="home">返回</button></header><p style="margin-top:16px">冒險 ${meta.runs} 次，走到最後 ${meta.wins} 次。</p><div class="cols"><section><h3>結局 ${meta.ends.length}/4</h3><ul class="fx">${all.map(e => `<li>${meta.ends.includes(e) ? e : '<span class="dim">尚未寫出</span>'}</li>`).join('')}</ul></section><section><h3>頁邊註 ${meta.notes.length}/${C.NOTES.length}</h3><ul class="fx">${C.NOTES.map((n, i) => `<li>${meta.notes.includes(i) ? n : '<span class="dim">▢▢▢▢▢▢</span>'}</li>`).join('')}</ul></section></div></div>`;
}
/* ---------- 房間 ---------- */
function lobby() {
  const s = st, isHost = s.host === net.uid, S = s.settings, dis = isHost ? '' : 'disabled';
  return `<div class="wrap"><header class="top"><b>${net.solo ? '單人冒險' : '房間'}</b><button class="q" data-a="leave">離開</button></header><div class="cols">
  <section>${net.solo ? '<h3>出發的人</h3>' : `<h3>房號</h3><div class="row"><span class="code">${esc(s.code)}</span><button data-a="copy">複製邀請連結</button></div>`}
  ${s.players.map(p => `<div class="row pl">${av(p)}<div><b>${esc(p.name)}</b>${p.id === s.host && !net.solo ? '（房主）' : ''}<br><small class="dim">${C.TRAITS[p.trait].n}：${C.TRAITS[p.trait].d}</small></div></div>`).join('')}
  ${S.guide && s.players.length < 4 ? `<div class="row pl">${av(C.HG)}<div><b>迴觀</b><br><small class="dim">白髮的少女。她說她只是順路。</small></div></div>` : ''}
  ${net.solo ? '' : `<small class="dim">${s.players.length}/4 人。人齊後由房主開始。</small>`}</section>
  <section><h3>難度</h3><div class="chips">${Object.entries(E.DIFFS).map(([k, d]) => `<button ${dis} class="${S.diff == k ? 'on' : ''}" data-a="set" data-k="diff" data-v="${k}">${d.n}</button>`).join('')}</div><p style="margin-top:10px">${E.DIFFS[S.diff].d}</p>
  <label class="ck"><input type="checkbox" id="o-g" ${dis} data-set="guide" ${S.guide ? 'checked' : ''}>迴觀同行（隊伍未滿 4 人時）</label><label class="ck"><input type="checkbox" id="o-t" ${dis} data-set="tutorial" ${S.tutorial ? 'checked' : ''}>先走一遍教學</label>
  ${net.solo ? '' : `<h3 style="margin-top:12px">每次選擇的時限</h3><div class="chips">${[30, 60, 90, 0].map(t => `<button ${dis} class="${S.timer === t ? 'on' : ''}" data-a="set" data-k="timer" data-v="${t}">${t ? t + ' 秒' : '不限時'}</button>`).join('')}</div>`}</section></div>
  <div class="row" style="margin-top:24px">${isHost ? '<button class="go" data-a="start">翻開第一頁</button>' : '<p>等待房主開始。</p>'}</div>${net.solo ? '' : `<div style="max-width:560px;margin-top:20px">${chatBox()}</div>`}</div>`;
}
const chatBox = () => net.solo ? '' : `<h3>聊天</h3><div class="chat" id="chat">${chatLines()}</div><form class="row" data-f="chat"><input class="grow" type="text" id="say" maxlength="200" autocomplete="off" aria-label="聊天訊息" placeholder="說點甚麼"><button>送出</button></form>`;
const chatLines = () => chat.map(c => `<div><b>${esc(c.n)}</b> ${esc(c.x)}</div>`).join('');

/* ---------- 遊戲畫面 ---------- */
function mask(t, seed) { if (!E.hasCor(st, 'blank')) return t; let h = st.pid * 31 + seed * 977; return [...t].map(c => { h = (Math.imul(h, 1103515245) + 12345) & 0x7fffffff; return /[，。「」、：]/.test(c) || (h >> 9) % 100 > 36 ? c : '▢'; }).join(''); }
const dots = ids => ids.map(id => st.players.find(p => p.id === id)).filter(Boolean).map(p => av(p, true)).join('');
const corBox = () => st.cors.length ? `<div class="cor sm"><b class="red">侵蝕異變</b>　${st.cors.map(c => `<b>${C.CORS[c].n}</b>：${C.CORS[c].d}`).join('<br>')}</div>` : '';
const mutLine = () => st.mut && st.layer ? `<span>${C.MUTS[st.mut].n}：${C.MUTS[st.mut].d}</span>` : '';
const head = (nd, extra = '') => `<div class="meta sm dim">${st.layer ? `<span>第 ${st.layer}/5 層　${C.STORIES[st.story].n}</span>` : ''}${mutLine()}<span class="clock" id="clock"></span></div><h2>${esc(nd.n)}</h2>${extra}`;
const para = (x, seed) => `<p style="margin-top:14px">${esc(x)}</p>`;
function waiting(map, list) { const w = list.filter(p => map[p.id] === undefined); return net.solo || !w.length ? '' : `<small class="dim">等待：${w.map(p => esc(p.name)).join('、')}</small>`; }

function voteView() {
  const nd = st.node, my = me_(), hid = E.hasCor(st, 'hidden'), mine = st.votes[net.uid];
  let w = '';
  if (nd.view) {
    const L = 'ABCDE', names = a => a.map(i => `「${L[i]}」`).join('、'), hg = nd.view[C.HG.id];
    w = `<div class="note"><b>口供不一</b><p>有一個選項被動過手腳，選了會吃虧。${nd.view[net.uid] ? `你認得出，${names(nd.view[net.uid])}的筆跡沒有問題。` : ''}</p>${Object.keys(nd.shown).filter(id => id !== net.uid).map(id => `<p>${esc(st.players.find(p => p.id === id).name)}：「${names(nd.view[id])}沒有問題。」${id === C.HG.id ? '她說得很快，像是早就知道。' : ''}</p>`).join('')}<div class="row">${nd.view[net.uid] && !net.solo ? (nd.shown[net.uid] ? '<small>已向全隊亮出</small>' : '<button data-a="show">亮出我看到的</button>') : ''}${hg && !nd.shown[C.HG.id] ? '<button data-a="showhg">問迴觀看到甚麼</button>' : ''}</div></div>`;
  }
  const opts = nd.o.map((o, i) => {
    const ids = Object.keys(st.votes).filter(id => st.votes[id] === i); let pc = '', sub = o.d ? esc(o.d) : '';
    if (o.st) {
      const who = my && !my.down ? my : E.bestActor(st, o, []);
      pc = who ? E.chance(st, who, o, 0) + '%' : ''; sub = `${C.STATS[o.st]}判定${o.mod > 0 ? '，較易' : o.mod < 0 ? '，較難' : ''}`;
      if (ids.length && !hid) { const a = E.bestActor(st, o, ids), n = ids.filter(x => x !== a.id && st.players.some(p => p.id === x)).length; sub += `，由${esc(a.name)}執行，成功率 ${E.chance(st, a, o, n)}%`; }
    }
    if (o.mutx) sub += '（異變帶來的選項）';
    return `<button class="${mine === i ? 'on' : ''}" data-a="vote" data-v="${i}"><span>${nd.view ? 'ABCDE'[i] + '　' : ''}${esc(mask(o.t, i))}</span><span class="pc">${pc}</span><small class="dim">${sub}</small>${hid ? '' : net.solo ? '' : `<span class="vs">${dots(ids)}</span>`}</button>`;
  }).join('');
  return head(nd) + para(nd.x) + (nd.at ? `<p><em style="font-style:normal" class="red">${esc(nd.at)}</em></p>` : '') + (nd.tip ? `<div class="note sm">${nd.tip}</div>` : '') + corBox() + w + `<div class="opts">${opts}</div>` + (hid ? '<small class="dim">匿名投票：結束前看不見各人的選擇。</small>' : waiting(st.votes, E.voters(st)));
}
function lastRound(l) {
  if (!l) return '';
  return `<div class="note sm"><b>第 ${l.round} 回合</b>${l.lines.map(x => `<br>${esc(x.name)}　${E.ACTS[x.act].n}　${x.r}/${x.target} ${E.ROLL_NAMES[x.k]}${x.dmg ? `，傷害 ${x.dmg}${x.weak ? '（擊中弱點）' : ''}` : ''}`).join('')}${l.foe ? `<br><b>${esc(l.foe.n)}</b>　${l.foe.hit.map(esc).join('，')}` : ''}${l.fx.map(f => `<br>${esc(f)}`).join('')}</div>${l.say ? sayBox(l.say) : ''}`;
}
const sayBox = y => { const p = st.players.find(q => q.id === y.id); return p ? `<div class="say">${av(p)}<div>「${esc(y.t)}」</div></div>` : ''; };
function combatView() {
  const nd = st.node, my = me_(), e = nd.boss ? C.BOSSES[nd.id] : C.ENEMIES[nd.id], A = nd.atk, mine = st.acts[net.uid];
  const act = my && !my.down ? `<div class="opts acts">${K.map(k => `<button class="${mine === k ? 'on' : ''}" data-a="act" data-v="${k}"><b>${E.ACTS[k].n}　<small>${C.STATS[k]}</small></b><span class="pc">${E.chance(st, my, { st: k }, 0)}%</span><small class="dim">${E.ACTS[k].d}${nd.known && e.weak === k ? '<b class="red">　弱點，傷害 +2</b>' : ''}</small></button>`).join('')}</div>` : my ? `<div class="opts"><button class="${mine ? 'on' : ''}" data-a="act" data-v="wil"><b>低語</b><small class="dim" style="grid-column:1/-1">你是殘頁，不能行動，但可以令隊友這回合的成功率 +5。</small></button></div>` : '';
  return head(nd, e.sub ? `<span class="dim">${e.sub}</span>` : '') + (nd.round === 1 ? para(nd.x) : nd.turn ? para(e.p2) : '') + (nd.tip && nd.round === 1 ? `<div class="note sm">${nd.tip}</div>` : '') + `<div class="foe" style="margin-top:14px"><i style="width:${nd.hp / nd.mhp * 100}%"></i></div><small>生命 ${nd.hp}/${nd.mhp}${nd.expose ? `　破綻 +${nd.expose}` : ''}</small>` + corBox() + lastRound(nd.last) +
    `<p style="margin-top:14px"><b>下一步：${esc(A.n)}</b>　${A.all ? '全隊' : A.t.map(id => esc(st.players.find(p => p.id === id).name)).join('、')} ${A.kind === 'hp' ? '生命' : '自我'} −${A.d}</p>` + act + waiting(st.acts, E.humans(st).filter(p => !p.down));
}
function resultView() {
  const nd = st.node, r = nd.roll, isLayer = nd.type === 'layer', act = r && st.players.find(p => p.id === nd.actor);
  return head(nd, nd.src ? `<small class="dim">${nd.src}</small>` : '') + (nd.chose ? `<p class="dim" style="margin:10px 0 0">${nd.how ? esc(nd.how) : ''}你們選了：${esc(nd.chose)}</p>` : '') +
    (r ? `<div class="die ${r.k}"><i id="die">${r.r}</i><div><b>${E.ROLL_NAMES[r.k]}</b><br><small class="dim">${esc(act ? act.name : '')}的${C.STATS[nd.st]}判定，需要 ${r.target} 或以下${r.re ? `。第一次擲出 ${r.re}，已由明日的貝殼重擲` : ''}</small></div></div>` : '') + (nd.last ? lastRound({ ...nd.last, say: null }) : '') + para(nd.x) + (nd.x2 ? `<p class="${isLayer ? 'red' : ''}">${esc(nd.x2)}</p>` : '') + (isLayer ? corBox() : '') + (nd.say ? sayBox(nd.say) : '') +
    (nd.fx && nd.fx.length ? `<ul class="fx">${nd.fx.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : '') + (nd.note != null ? `<div class="note sm"><b>頁邊註</b><br>${C.NOTES[nd.note]}</div>` : '') + readyBtn('繼續');
}
function readyBtn(t) { const n = E.humans(st); return `<div class="row" style="margin-top:18px"><button class="go" data-a="ready" ${st.ready[net.uid] ? 'disabled' : ''}>${t}</button>${waiting(st.ready, n)}</div>`; }
function pickView() {
  const nd = st.node, of = nd.offers[net.uid] || [], done = st.ready[net.uid] !== undefined, my = me_();
  return head(nd) + para(nd.x) + `<div class="opts">${of.map((id, i) => { if (nd.kind === 'grow') return `<button data-a="pick" data-v="${i}" ${done ? 'disabled' : ''} class="${st.ready[net.uid] === i ? 'on' : ''}"><b>${C.STATS[id]} +5</b><span class="pc">現時 ${my.stats[id]}</span></button>`; const e = C.EQUIP[id], old = my[e.k]; return `<button data-a="pick" data-v="${i}" ${done ? 'disabled' : ''} class="${st.ready[net.uid] === i ? 'on' : ''}"><b>${e.n}</b><span class="pc">${e.k === 'hand' ? '手持' : '穿戴'}</span><small class="dim" style="grid-column:1/-1">${e.d}${old ? `。會換走「${C.EQUIP[old].n}」（${C.EQUIP[old].d}）` : ''}</small></button>`; }).join('')}</div>${nd.kind === 'equip' ? `<button class="q" data-a="pick" data-v="9" ${done ? 'disabled' : ''}>都不要</button> ` : ''}${waiting(st.ready, E.humans(st))}`;
}
function shopView() {
  const nd = st.node;
  return head(nd) + para(nd.x) + `<p><b>墨滴 ${st.ink}</b></p><div class="opts">${nd.goods.map((g, i) => { const x = g.k === 'heal' ? { n: '熱湯', d: '全隊生命與自我 +3' } : (g.k === 'equip' ? C.EQUIP : C.RELICS)[g.id]; return `<button data-a="buy" data-v="${i}" ${g.sold || st.ink < g.cost ? 'disabled' : ''}><b>${x.n}</b><span class="pc">${g.sold ? `${esc(g.sold)}已買` : `${g.cost} 滴`}</span><small class="dim" style="grid-column:1/-1">${g.k === 'equip' ? `裝備在自己身上（${x.k === 'hand' ? '手持' : '穿戴'}）。` : g.k === 'relic' ? '全隊共用。' : ''}${x.d}</small></button>`; }).join('')}</div>` + readyBtn('離開攤檔');
}
function endView() {
  const nd = st.node, z = st.stats;
  return `<h2>${nd.win ? `結局：${esc(nd.n)}` : '未完'}</h2>` + para(nd.win ? '書合上了。有人在書脊旁邊，輕輕放下一枚書籤。' : '墨水在這裡斷了。系統沒有替這次冒險寫下結局，只在頁邊留了一行小字：「待續？」') + (nd.win && st.players.some(p => p.id === C.HG.id) ? `<div class="say">${av(C.HG)}<div>「結束了呢，」迴觀沒有跟着你們走，「我再留一會。說不定，最後一頁會有我的名字。」</div></div>` : '') +
    `<ul class="fx"><li>走到第 ${st.layer} 層，經過 ${st.seen.length} 個故事</li><li>修補 ${st.tend.m} 次，改寫 ${st.tend.r} 次</li><li>擲骰 ${z.rolls} 次，成功 ${z.ok} 次，大成功 ${z.crit} 次，大失敗 ${z.fumble} 次</li><li>戰鬥 ${z.fights} 場</li></ul><div class="row">${st.host === net.uid ? '<button class="go" data-a="again">再來一局</button>' : '<span>等待房主再開一局，或</span>'}<button data-a="leave">回到首頁</button></div>`;
}
function side() {
  return `<div class="party"><h3>隊伍</h3>${st.players.map(p => { const g = ['hand', 'wear'].map(k => p[k] && C.EQUIP[p[k]]).filter(Boolean); return `<details class="pl ${p.down ? 'down' : ''}" data-p="${esc(p.id)}" ${openPl === p.id ? 'open' : ''}><summary>${av(p)}<div><b>${esc(p.name)}</b> <small class="dim">${p.down ? '殘頁' : p.away ? '離線，系統代行' : ''}</small></div><div style="grid-column:1/-1">${bar('生命', p.hp, E.maxHp(st, p), '')}${bar('自我', p.self, E.maxSelf(st, p), 'self')}</div></summary>${okImg(imgOf(p)) ? `<img class="big" src="${imgOf(p)}" alt="${esc(p.name)}的樣子">` : ''}${statRow(k => E.statOf(st, p, k))}<small class="dim">${C.TRAITS[p.trait].n}：${C.TRAITS[p.trait].d}${g.map(e => `<br>${e.n}：${e.d}`).join('')}</small></details>`; }).join('')}</div>
  <details class="pl" data-p="bag" ${openPl === 'bag' ? 'open' : ''}><summary style="display:block"><b>墨滴 ${st.ink}　異物 ${st.relics.length}</b></summary>${st.relics.map(id => `<div class="sm"><b>${C.RELICS[id].n}</b>　${C.RELICS[id].d}</div>`).join('') || '<small class="dim">還沒有異物。</small>'}</details>
  <details class="pl" data-p="log" ${openPl === 'log' ? 'open' : ''}><summary style="display:block"><b>紀錄</b></summary><div class="sm">${st.log.slice().reverse().map(esc).join('<br>')}</div></details>`;
}
function game() {
  const nd = st.node, pic = nd.boss && C.BOSSES[nd.boss] ? nd.boss : nd.boss === true ? nd.id : nd.type === 'boss' ? st.boss : st.layer ? st.story : 'blank', bossy = !!C.BOSSES[pic];
  const f = { vote: voteView, combat: combatView, result: resultView, pick: pickView, shop: shopView, end: endView }[st.phase];
  return { pic: art(pic, bossy ? null : st.mut, st.cors), stage: f(), side: side() };
}

/* ---------- 畫面更新 ---------- */
function render() {
  if (view === 'room' && st && st.phase !== 'lobby') {
    if (!$('.game')) app.innerHTML = `<div class="wrap"><header class="top"><b>AI-slop-trpg</b><span class="sm" id="net"></span>${net.solo ? '' : `<span class="sm">房號 ${esc(st.code)}</span>`}<button class="q" data-a="ask">離開</button></header><div class="game"><div class="pic"></div><main class="stage"></main><aside class="side"><div id="side"></div>${chatBox()}</aside></div></div>`;
    const g = game(), sg = $('.stage'), pic = $('.pic'); if (pic.dataset.k !== g.pic.length + g.pic.slice(-160)) { pic.innerHTML = g.pic; pic.dataset.k = g.pic.length + g.pic.slice(-160); }
    const fid = document.activeElement && sg.contains(document.activeElement) ? document.activeElement.dataset : null, fk = fid && fid.a && `[data-a="${fid.a}"]${fid.v ? `[data-v="${fid.v}"]` : ''}`;
    sg.innerHTML = g.stage; $('#side').innerHTML = g.side;
    if (st.pid !== lastPid) { sg.classList.remove('new'); void sg.offsetWidth; sg.classList.add('new'); if (lastPid >= 0 && scrollY > 120) scrollTo(0, 0); lastPid = st.pid; dice(); } else if (fk) $(`.stage ${fk}`)?.focus();
    clock(); netLine(); return;
  }
  const act = document.activeElement?.id, say = $('#say')?.value;
  app.innerHTML = view === 'room' ? (st ? lobby() : '<div class="wrap"><p style="padding-top:40px">正在連接房間……</p></div>') : { home, chars, edit: editor, book }[view]();
  if (say) $('#say') && ($('#say').value = say); if (act) document.getElementById(act)?.focus(); scrollChat();
}
function dice() { const d = $('#die'); if (!d || shownRoll === st.pid || matchMedia('(prefers-reduced-motion:reduce)').matches) return; shownRoll = st.pid; const r = st.node.roll.r; let n = 0; const t = setInterval(() => { const e = $('#die'); if (!e || ++n > 9) { clearInterval(t); if (e) e.textContent = r; } else e.textContent = 1 + Math.floor(Math.random() * 100); }, 55); }
function clock() { const e = $('#clock'); if (!e || !st) return; e.textContent = st.deadline ? `剩餘 ${Math.max(0, Math.ceil((st.deadline - net.now()) / 1000))} 秒` : ''; }
function netLine() { const e = $('#net'); if (e) { e.textContent = online ? '' : '連線中斷，正在重新連接'; e.className = 'sm red'; } }
function scrollChat() { const e = $('#chat'); if (e) e.scrollTop = e.scrollHeight; }
setInterval(clock, 500);
function go(v) { view = v; render(); scrollTo(0, 0); }

/* ---------- 進出房間 ---------- */
function onState(s) {
  if (st && s.v < st.v) return; const was = st; st = s;
  if (was && was.phase === 'end' && s.phase === 'lobby') app.innerHTML = '';
  if (s.phase !== 'lobby') { const n = s.notes.filter(i => !meta.notes.includes(i)); if (n.length) { meta.notes.push(...n); saveMeta(); } }
  if (s.phase === 'end' && recorded !== s.born && !(meta.last === s.born)) { recorded = s.born; meta.last = s.born; meta.runs++; if (s.players.some(p => p.id === C.HG.id)) meta.hg++; if (s.node.win) { meta.wins++; if (!meta.ends.includes(s.node.n)) meta.ends.push(s.node.n); } saveMeta(); }
  // 在大廳短暫離線太久而被移除的人，重新連上時自動回到房間
  if (joined && net && s.phase === 'lobby' && !me_()) { const n = net, c = curChar(); n.dispatch({ type: 'join', char: charFor(c) }).then(ok => ok && n.joined(small(imgs[c.id]))).catch(() => {}); }
  if (view === 'room') render();
}
function needChar() { if (curChar()) return true; draft = newChar(); go('edit'); toast('先捏一個角色，再出發。'); return false; }
function reset() { joined = false; st = null; lastPid = -1; chat = []; openPl = null; app.innerHTML = ''; }
function solo(resume) { reset(); view = 'room'; net = soloNet(onState, resume, !meta.runs); const c = curChar(); if (!resume) net.dispatch({ type: 'join', char: charFor(c) }); render(); }
async function enter(code) {
  reset(); view = 'room'; render(); const c = curChar();
  try {
    net = await Fire.openRoom(code, { state: onState, present: p => { present = p; }, online: x => { online = x; netLine(); }, avatars: () => view === 'room' && st && render(), clearChat: () => { chat = []; }, gone: () => { toast('房間已經關閉。'); quit(true); }, chat: m => { chat.push(m); if (chat.length > 80) chat.shift(); const e = $('#chat'); if (e) { e.innerHTML = chatLines(); scrollChat(); } } });
    const ok = await net.dispatch({ type: 'join', char: charFor(c) });
    if (!ok && !me_()) { const why = st && st.phase !== 'lobby' ? '這個房間的冒險已經開始。' : '這個房間已經滿了。'; const n = net; net = null; go('home'); await n.leave(); throw new Error(why); }
    joined = true; await net.joined(small(imgs[c.id]));
    try { localStorage.setItem('slop.room', code); history.replaceState(null, '', `?room=${code}`); } catch { /* 不影響遊玩 */ }
  } catch (e) { if (!net) { reset(); go('home'); } throw e; }
}
async function quit(gone) { const n = net; net = null; reset(); try { localStorage.removeItem('slop.room'); if (!globalThis.claude) history.replaceState(null, '', location.pathname); } catch { /* 不影響遊玩 */ } go('home'); if (n && !gone) await n.leave(); }

/* ---------- 對話框 ---------- */
const modal = h => { const m = $('#modal'); m.innerHTML = h ? `<div role="dialog" aria-modal="true">${h}</div>` : ''; m.hidden = !h; m.querySelector('button,textarea')?.focus(); };
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') modal(''); });
addEventListener('keydown', e => { if (e.key === 'Escape') modal(''); });

/* ---------- 操作 ---------- */
const act = {
  home: () => go('home'), chars: () => { if (!meta.chars.length) { draft = newChar(); go('edit'); } else go('chars'); }, book: () => go('book'),
  new: () => { draft = newChar(); go('edit'); }, edit: v => { draft = structuredClone(meta.chars.find(c => c.id === v)); draft.img = imgs[v] || ''; go('edit'); }, use: v => { meta.cur = v; saveMeta(); render(); },
  del: v => { const c = meta.chars.find(x => x.id === v); modal(`<h2>刪除${esc(c.name)}？</h2><p style="margin-top:12px">刪除後無法復原。</p><div class="row"><button class="go" data-a="delyes" data-v="${esc(v)}">刪除</button><button data-a="close">取消</button></div>`); },
  delyes: v => { meta.chars = meta.chars.filter(c => c.id !== v); meta.gone.push(v); setImg(v, ''); if (meta.cur === v) meta.cur = null; saveMeta(); modal(''); render(); }, close: () => modal(''),
  color: v => { draft.color = +v; keep(); }, trait: v => { draft.trait = v; keep(); }, persona: v => { draft.persona = v; keep(); }, noimg: () => { draft.img = ''; keep(); },
  savechar: () => { draft.name = draft.name.trim(); if (!draft.name) return toast('請先替角色取一個名字。'); draft.t = Date.now(); if (!setImg(draft.id, draft.img)) toast('圖片太大，這部裝置未能保存。'); delete draft.img; const i = meta.chars.findIndex(c => c.id === draft.id); if (i >= 0) meta.chars[i] = draft; else meta.chars.push(draft); meta.cur = draft.id; saveMeta(); const l = left(); go(meta.chars.length > 1 ? 'chars' : 'home'); if (l > 0) toast(`已儲存。還有 ${l} 點能力未分配。`); },
  io: () => modal(`<h2>備份與還原</h2><p style="margin-top:12px">複製這段文字並收好。日後貼回來，便可還原角色與收藏。</p><textarea id="io" rows="7">${esc(JSON.stringify({ ...meta, imgs }))}</textarea><div class="row" style="margin-top:12px"><button data-a="iocopy">複製</button><button class="go" data-a="ioload">用框內文字還原</button><button class="q" data-a="close">關閉</button></div>`),
  iocopy: async () => { try { await navigator.clipboard.writeText($('#io').value); toast('已複製。'); } catch { $('#io').select(); toast('請按 Ctrl+C 或長按複製。'); } },
  ioload: () => { try { const d = JSON.parse($('#io').value); if (!Array.isArray(d.chars)) throw 0; d.chars = d.chars.filter(validChar); d.gone = []; for (const c of d.chars) if (d.imgs && okImg(d.imgs[c.id])) setImg(c.id, d.imgs[c.id]); delete d.imgs; meta.gone = meta.gone.filter(g => !d.chars.some(c => c.id === g)); merge(d); saveMeta(); modal(''); render(); toast('已還原。'); } catch { toast('這段文字不完整，無法還原。'); } },
  solo: () => { if (needChar()) { if (soloSave()) modal('<h2>放棄上次的冒險？</h2><p style="margin-top:12px">開始新冒險，會覆蓋未完成的進度。</p><div class="row"><button class="go" data-a="soloyes">開始新冒險</button><button data-a="close">取消</button></div>'); else solo(); } }, soloyes: () => { modal(''); solo(); }, resume: () => solo(soloSave()),
  host: () => needChar() && guard(async () => enter(await Fire.createRoom(!meta.runs))),
  in: () => guard(async () => { const u = await Fire.googleIn(); await signedIn(u); toast('已登入。角色與收藏會跟着帳號走。'); }),
  out: () => guard(async () => { await Fire.cloudSave(me.uid, meta); await Fire.googleOut(); wipe(); render(); toast('已登出。'); }),
  set: (v, d) => send({ type: 'settings', set: { [d.k]: +v } }), start: () => send({ type: 'start' }),
  copy: async () => { const u = `${location.origin}${location.pathname}?room=${st.code}`; try { await navigator.clipboard.writeText(u); toast('邀請連結已複製。'); } catch { toast(`房號：${st.code}`); } },
  ask: () => modal(`<h2>離開冒險？</h2><p style="margin-top:12px">${net.solo ? '進度已經保存，可以在首頁繼續。' : '你離開後，角色會由系統代行。用同一部裝置再輸入房號，便可以回來。'}</p><div class="row"><button class="go" data-a="leave">離開</button><button data-a="close">留下</button></div>`), leave: () => { modal(''); quit().catch(() => {}); },
  vote: v => send({ type: 'vote', i: +v, pid: st.pid }), act: v => send({ type: 'act', act: v, pid: st.pid }), pick: v => send({ type: 'pick', i: +v, pid: st.pid }), buy: v => send({ type: 'buy', i: +v, pid: st.pid }), ready: () => send({ type: 'ready', pid: st.pid }), show: () => send({ type: 'show', pid: st.pid }), showhg: () => send({ type: 'show', who: C.HG.id, pid: st.pid }), again: () => send({ type: 'again' })
};
const validChar = c => c && typeof c.id === 'string' && typeof c.name === 'string' && E.validStats(c.stats) && C.TRAITS[c.trait] && C.PERSONAS[c.persona] && (c.lines = c.lines || {});
function keep() { const y = scrollY; render(); scrollTo(0, y); }
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) act[b.dataset.a]?.(b.dataset.v, b.dataset); });
document.addEventListener('toggle', e => { const d = e.target; if (d.dataset?.p) { if (d.open) openPl = d.dataset.p; else if (openPl === d.dataset.p) openPl = null; } }, true);
document.addEventListener('input', e => { const d = e.target.dataset, v = e.target.value;
  if (d.d) draft[d.d] = v; if (d.l) draft.lines[d.l] = v;
  if (d.s) { const room = left() + draft.stats[d.s], x = Math.min(+v, Math.floor(room / 5) * 5); draft.stats[d.s] = x; e.target.value = x; $(`#v-${d.s}`).textContent = x; $('#left').textContent = `還有 ${left()} 點`; } });
document.addEventListener('change', e => { const t = e.target; if (t.dataset.set) send({ type: 'settings', set: { [t.dataset.set]: t.checked } });
  if (t.id === 'c-img' && t.files[0]) { const u = URL.createObjectURL(t.files[0]), im = new Image(); im.onload = () => { const c = document.createElement('canvas'), n = 256, k = Math.min(im.width, im.height); c.width = c.height = n; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.drawImage(im, (im.width - k) / 2, 0, k, k, 0, 0, n, n); let q = 0.86; do { draft.img = c.toDataURL('image/jpeg', q); q -= 0.1; } while (draft.img.length > 30000 && q > 0.1); URL.revokeObjectURL(u); keep(); }; im.onerror = () => toast('這個檔案打不開，請換一張圖片。'); im.src = u; } });
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target.dataset.f;
  if (f === 'chat') { const i = $('#say'), x = i.value.trim(); if (x) { i.value = ''; net.chat(me_()?.name || '？', x).catch(() => toast('訊息未能送出。')); } }
  if (f === 'join') { const c = $('#roomcode').value.trim().toUpperCase(); if (!/^[A-HJ-NP-Z2-9]{5}$/.test(c)) return toast('房號是五個英文字母或數字，沒有 I、O、0 和 1。'); if (needChar()) guard(() => enter(c)); } });

/* ---------- 啟動 ---------- */
async function signedIn(u) { me = u; if (u && !u.guest) { merge(await Fire.cloudLoad(u.uid)); useCloud(m => Fire.cloudSave(u.uid, m).catch(() => toast('雲端存檔未成功，稍後會再試。'))); await Fire.cloudSave(u.uid, meta); } if (view !== 'room' && view !== 'edit') render(); }
if (cfg) Fire.startFire(cfg, u => { if (!u || u.guest) { me = u; if (view === 'home') render(); } else if (!me || me.uid !== u.uid || me.guest) signedIn(u).catch(e => console.error(e)); });
render();
