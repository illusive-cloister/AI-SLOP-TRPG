import * as C from './content.js';
import * as E from './engine.js';
import { art } from './art.js';
import { portrait, onMissing } from './portrait.js';
import * as S from './stand.js';
import * as Up from './update.js';
import * as Q from './tales.js';
import * as W from './words.js';
import * as H from './shards.js';
import { watchText } from './wrap.js';
import { lookText, fitLook } from './looks.js';
import { lookBox, lookAct, keepOpen } from './lookbox.js';
import { meta, saveMeta, merge, join, follow, keepEdits, fixChar, useCloud, wipe, imgs, setImg } from './store.js';
import { soloNet, soloSave } from './net-solo.js';
import { firebaseConfig } from './config.js';
import * as Fire from './net-fire.js';
import { VERSION, CHANGES } from './changes.js';

const $ = s => document.querySelector(s), app = $('#app');
const esc = x => String(x ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const K = Object.keys(C.STATS), cfg = globalThis.__FIRE__ || firebaseConfig;
let view = 'home', net = null, st = null, me = null, draft = null, lastPid = -1, chat = [], online = true, present = {}, busy = false, openPl = null, recorded = 0, openedAt = 0, shownRoll = -1, joined = false;

/* ---------- 小工具 ---------- */
let tt; function toast(t) { $('#toast').textContent = t; clearTimeout(tt); tt = setTimeout(() => { $('#toast').textContent = ''; }, 4500); }
const okImg = x => typeof x === 'string' && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(x);
const imgOf = p => p.img || (p.stats && !p.cid ? imgs[p.id] : net ? (p.id === net.uid && imgs[p.cid]) || (net.avatars && net.avatars[p.id]) : '');
function av(p, small) { const img = imgOf(p); return okImg(img) ? `<img class="av${small ? ' s' : ''}" src="${img}" alt="">` : `<span class="av c${p.color | 0}${small ? ' s' : ''}" aria-hidden="true">${esc([...(p.name || '?')][0])}</span>`; }
const bar = (n, v, m, c) => `<div class="bar ${c}">${n}<span><i style="width:${Math.max(0, Math.min(100, v / m * 100))}%"></i></span>${v}/${m}</div>`;
const statRow = f => `<div class="stats">${K.map(k => `<span>${C.STATS[k]}<b>${f(k)}</b></span>`).join('')}</div>`;
const small = x => (okImg(x) ? x : '');
const newChar = () => ({ id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: '', bio: '', facts: [], color: 1, stats: Object.fromEntries(K.map(k => [k, E.STAT_MIN])), trait: 'scribe', persona: 'calm', skill: 'read', lines: {}, tale: { ...Q.fitTale(), w: 'city' }, t: 0 });
const edit = c => { const id = c.id; ds = null; dsNew = false; dsMood = 'calm'; ds = S.standOf(id, () => { if (view === 'edit' && draft.id === id && !dsNew) { ds = S.standOf(id); keep(); } }); draft = structuredClone(c); draft.look = fitLook(draft.look); draft.lines = E.fitLines(draft.lines); draft.facts = [...(draft.facts || [])]; draft.tale = Q.fitTale(draft.tale); dearOpen = !!draft.tale.i; smallOwn = !!draft.tale.m; linesOpen = Object.keys(draft.lines).length > 0; go('edit'); };
const curChar = () => meta.chars.find(c => c.id === meta.cur) || meta.chars[0];
const me_ = () => st && net && st.players.find(p => p.id === net.uid);
const charFor = c => ({ cid: c.id, name: c.name, bio: c.bio, facts: c.facts, look: c.look, color: c.color, stats: c.stats, trait: c.trait, persona: c.persona, skill: c.skill, lines: c.lines, known: meta.notes, ed: meta.edits, tale: c.tale, op: meta.ops });
// 同一位角色、同一套來歷看過開場之後，預設略過
const openKey = c => `${c.id}:${c.tale.w}:${c.tale.y}`, unseen = () => !meta.opened.includes(openKey(curChar()));
async function guard(f) { if (busy) return; busy = true; try { await f(); } catch (e) { console.error(e); toast(e.code === 'auth/popup-closed-by-user' ? '登入視窗已關閉。' : e.code === 'auth/popup-blocked' ? '瀏覽器擋住了登入視窗，請允許彈出視窗後再試。' : e.code ? `連線出了問題（${e.code}）。` : e.message || '出了一點問題，請再試一次。'); } busy = false; }
const send = a => guard(async () => { if (net) await net.dispatch(a); });

/* ---------- 立繪 ---------- */
let ds = null, dsNew = false, dsMood = 'calm'; // 正在編輯的一份立繪、有沒有改過、正在預覽哪一張
const GROUND = '<svg class="ground" viewBox="0 0 100 13" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4L24 0L47 4H53L80 .5L100 4V13H0z"/></svg>';
// 一位角色站在插圖裡。x 是左右位置，talk 是正在說話
const figure = (src, x, cls, alt, talk) => src ? `<img class="fig ${cls}${talk ? ' talk' : ''}" style="left:${x}%" src="${src}" alt="${esc(alt)}">` : '';
const card = (x, name, talk, cls = 'hg', many) => `<div class="fig blank ${cls}${many ? ' many' : ''}${talk ? ' talk' : ''}" style="left:${x}%"><span>${esc(name)}</span></div>`;
const standFig = (set, mood, x, name, talk) => { const [p, cls] = S.pick(set, mood); return figure(S.urlOf(p, set.edge, () => { if (view === 'edit') keep(); else if (view === 'room') render(); }), x, cls, `${name}，${S.MOODS[mood][0]}`, talk); };
const moodOf = p => { const nd = st.node; return p.down ? 'down' : p.self < E.maxSelf(st, p) / 2 ? 'low' : p.hp < E.maxHp(st, p) / 2 ? 'hurt' : (nd.roll && nd.roll.k === 'crit' && nd.actor === p.id) || (nd.type === 'result' && nd.from === 'combat' && nd.say) || (nd.type === 'end' && nd.win) ? 'happy' : 'calm'; };
// 每人的位置，按同場人數分佈
const SPOTS = { 1: [50], 2: [27, 74], 3: [20, 50, 80], 4: [15, 38, 62, 85], 5: [14, 32, 50, 68, 86] };
// 有人放了立繪，全隊才會站出來；沒有立繪的人用寫着名字的素色卡。單人時玩家在左，迴觀在右
function cast(hgMood, now) {
  const redraw = () => { if (view === 'room') render(); }, own = me_(), mine = own && S.standOf(own.cid, redraw), say = st.node.say && st.node.say.id;
  const list = st.players.filter(p => p.id !== C.HG.id || !p.down), sets = new Map(list.filter(p => !p.ai).map(p => [p.id, p === own ? mine : S.listOf(net.stands && net.stands[p.id])]));
  if (![...sets.values()].some(Boolean)) return '';
  if (net.solo && !st.layer && st.node.type !== 'open' && !list.some(p => p.id === C.HG.id)) list.push({ ...C.HG });
  const at = SPOTS[Math.min(5, list.length)] || SPOTS[5], many = list.length > 2;
  return list.slice(0, 5).map((p, i) => {
    const talk = now ? now === p.id : say === p.id, x = at[i]; if (p.id === C.HG.id) { const f = portrait(p.id, hgMood || 'calm'); return f ? `<div class="fig${talk ? ' talk' : ''}" style="left:${x}%">${f}</div>` : card(x, p.name, talk, 'hg', many); }
    const set = sets.get(p.id), mood = moodOf(p); if (!set) return card(x, p.name, talk, 'c' + (p.color | 0) + (p.down ? ' as-down' : ''), many);
    if (p === own) return standFig(set, mood, x, p.name, talk);
    const k = set.pics[mood] ? mood : 'calm', got = S.farPic(set.pics[k], () => net.getStand(p.id, k), redraw);
    return got ? standFig({ edge: set.edge, pics: { [k]: got, ...(k === 'calm' ? {} : { calm: got }) } }, mood, x, p.name, talk) : card(x, p.name, talk, 'c' + (p.color | 0), many);
  }).join('') + (now ? '' : GROUND);
}
function standBox() {
  const slot = k => { const p = ds && ds.pics[k], [n, d] = S.MOODS[k], off = k !== 'calm' && !ds; return `<div class="slot"><label class="${off ? 'off' : ''}">${p && S.urlOf(p, ds.edge, keep) ? `<img src="${S.urlOf(p, ds.edge)}" alt="">` : p ? '' : '<i aria-hidden="true"></i>'}<input type="file" id="g-${k}" data-g="${k}" accept="image/*" ${off ? 'disabled' : ''} aria-label="${n}立繪，${p ? '更換' : '選擇'}圖片"></label><b class="sm">${n}</b><small class="dim">${d}</small>${p ? `<button class="q sm" data-a="nog" data-v="${k}">${k === 'calm' ? '全部移除' : '移除'}</button>` : ''}</div>`; }, rest = Object.keys(S.MOODS).slice(1);
  return `<section class="standbox"><h3>立繪（可不放）</h3>${ds ? `<div class="pic cast">${art('candy')}${standFig(ds, dsMood, 27, draft.name || '角色')}${card(74, C.HG.name)}${GROUND}</div><div class="chips" style="margin:10px 0" role="group" aria-label="預覽">${Object.entries(S.MOODS).map(([k, [n]]) => `<button data-a="gmood" data-v="${k}" class="${dsMood === k ? 'on' : ''}">${n}</button>`).join('')}</div>${ds.pics[dsMood] ? '' : '<p class="sm dim">這一張還沒有放，遊戲會用平常那張代替，並加上簡單的效果。</p>'}` : ''}
  <p class="sm" style="margin-top:8px">放一張，角色便會站進冒險的插圖裡。其餘四張想畫才畫，冒險時會按角色的狀態更換。</p>
  <div class="slots"><div class="first">${slot('calm')}<ul class="sm"><li>去底 PNG，直向 3:4，建議 1200×1600</li><li>臉畫在上半部，最底一成會被地面遮住</li><li>每張的站位要一樣</li><li>大圖會自動縮小</li></ul></div><div class="four">${rest.map(slot).join('')}</div></div>
  ${ds && ds.pics.calm.solid ? '<p class="sm red">平常這張圖沒有透明的部分，會顯示成一張長方形的卡。想只留下人物，請先去底，再存成 PNG。</p>' : ''}${ds ? `<label class="ck"><input type="checkbox" id="g-edge" ${ds.edge ? 'checked' : ''}>加上白色紙邊，像剪下來的紙人</label>` : ''}<small class="dim">立繪存在這部裝置，請自己保留原圖。多人時會傳給同房的隊友看，你離開或斷線便會刪除。</small></section>`;
}

/* ---------- 首頁 ---------- */
const TITLE = `<b class="brand">AI-slop-trpg<small>${VERSION}</small></b>`;
// 首頁的 AI 聲明以「角色資料只存在瀏覽器和 Firebase，從不送往 AI 服務」為前提。日後若有改動，必須一併修正那一句
function home() {
  const c = curChar(), save = soloSave();
  return `<div class="wrap home"><header class="top">${TITLE}${cfg ? (me && !me.guest ? `<span class="sm">${esc(me.name || '已登入')}</span><button class="q" data-a="out">登出</button>` : `<button class="q" data-a="in">以 Google 登入</button>`) : ''}</header>
  ${art('home')}<h1>有一行空白，剛好放得下你。</h1><p style="margin-top:12px">1 至 4 人的文字冒險。帶着你的角色走進被寫壞了的童話與神話，投票、擲骰，走到第五稿的最後一頁。</p><p class="made">這裡大部分的文字和系統，都由 AI 生成。只有你親手創造的角色不是，也不會被送進 AI。</p>
  <div class="cols"><section><h3>角色</h3>${c ? `<div class="row" style="margin:12px 0">${av(c)}<div><b>${esc(c.name)}</b><br><small class="dim">${C.TRAITS[c.trait].n}，${C.PERSONAS[c.persona].n}</small></div></div>` : '<p class="dim">還沒有角色。先捏一個，才可以出發。</p>'}<div class="row"><button data-a="chars">${c ? '更換或編輯' : '捏一個角色'}</button><button class="q" data-a="book">收藏</button></div></section>
  <section><h3>單人冒險</h3><p>你和迴觀兩個人上路。她是一位白髮的少女，每次都會同行。</p><ul class="fx sm"><li>沒有時限，進度會自動保存在這部裝置，隨時可以離開。</li><li>關於這個地方來歷的內容，只會在單人出現。目前是部分頁邊註和營火對話；完整的主線故事仍在編寫，尚未推出。</li></ul><div class="row">${save ? '<button class="go" data-a="resume">繼續上次冒險</button>' : ''}<button class="${save ? '' : 'go'}" data-a="solo">開始新冒險</button></div></section>
  <section><h3>多人冒險</h3><p>最多 4 位玩家一起走，迴觀可以作為第五位同行，不佔名額。</p><ul class="fx sm"><li>由一人開房，把房號告訴朋友。大家投票決定去向，每次選擇可以設定時限。</li><li>每人都有自己的個人故事，但不會出現單人獨有的內容。</li></ul>${cfg ? `<div class="row"><button class="go" data-a="host">開房</button></div><form class="row" data-f="join" style="margin-top:12px"><input class="grow" type="text" id="roomcode" aria-label="五位房號" placeholder="輸入五位房號" maxlength="5" autocapitalize="characters" autocomplete="off" value="${esc(new URLSearchParams(location.search).get('room') || '')}"><button>加入</button></form>${!me || me.guest ? '<p class="sm dim" style="margin-top:12px">未登入便是訪客，系統會給你一個臨時帳號，並在建立 30 日後自動刪除。訪客的角色和收藏只存在這部裝置；想長期保存或換裝置遊玩，請以 Google 登入。</p>' : '<p class="sm dim" style="margin-top:12px">角色設定和收藏會跟着帳號走。頭像圖片不會，換裝置時要重新選一次。</p>'}` : '<p class="dim">這是試玩版，未接上連線服務，暫時只能單人遊玩。</p>'}</section></div>
  <section style="margin-top:32px"><h3>更新紀錄　${VERSION}</h3><ul class="fx sm">${CHANGES[0].l.map(x => `<li>${x}</li>`).join('')}</ul>${CHANGES.length > 1 ? `<details><summary>以前的更新</summary>${CHANGES.slice(1).map(v => `<b class="sm">${v.v}</b><ul class="fx sm">${v.l.map(x => `<li>${x}</li>`).join('')}</ul>`).join('')}</details>` : ''}</section></div>`;
}
/* ---------- 角色 ---------- */
function chars() {
  return `<div class="wrap"><header class="top"><b>我的角色</b><button class="q" data-a="home">返回</button></header><div class="cards">${meta.chars.map(c => `<div class="card ${curChar() === c ? 'sel' : ''}"><div class="row">${av(c)}<div><b>${esc(c.name)}</b><br><small class="dim">${C.TRAITS[c.trait].n}，${C.PERSONAS[c.persona].n}</small></div></div>${statRow(k => c.stats[k])}<div class="row" style="margin-top:8px">${curChar() === c ? '<span class="red">使用中</span>' : `<button data-a="use" data-v="${esc(c.id)}">選用</button>`}<button class="q" data-a="edit" data-v="${esc(c.id)}">編輯</button><button class="q" data-a="del" data-v="${esc(c.id)}">刪除</button></div></div>`).join('') || '<p>還沒有角色。</p>'}</div>
  <div class="row">${meta.chars.length < 12 ? '<button class="go" data-a="new">捏新角色</button>' : '<span class="dim">最多保存 12 個角色。</span>'}<button class="q" data-a="io">備份與還原</button></div></div>`;
}
const stName = k => (k === 'best' ? '體魄或靈巧' : C.STATS[k]);
const skLine = k => { const x = C.SKILLS[k]; return `<b>${x.n}</b>（${stName(x.st)}）${x.d}<br><em>${x.x}</em>`; };
const left = () => E.STAT_SUM - K.reduce((n, k) => n + draft.stats[k], 0);
const same = p => K.every(k => p.st[k] === draft.stats[k]), presetText = () => (E.PRESETS.find(same) || { d: '自己分配的配點。' }).d;
let linesOpen = false, dearOpen = false, smallOwn = false;
function taleBox(t) {
  const w = Q.WORLDS[t.w], r = Q.REASONS[t.y];
  return `<section><h3>角色的世界</h3><div class="chips">${Object.entries(Q.WORLDS).map(([k, x]) => `<button class="${t.w === k ? 'on' : ''}" data-a="world" data-v="${k}">${x.n}</button>`).join('')}</div>
  ${t.w === 'own' ? `<label class="sm" style="display:block;margin-top:10px">在角色的世界裡，通往故事的缺口是甚麼樣子？<input type="text" id="t-x" data-t="x" maxlength="60" value="${esc(t.x)}" placeholder="${esc(w.x)}"></label>` : `<p style="margin-top:10px">${w.x}</p>`}
  <h3>來時的小事</h3><small class="dim">離開原本的地方之前，留下了一件很小的事。</small><div class="chips">${[['world', '跟隨世界'], ['own', '自己寫'], ['off', '不要']].map(([k, n]) => `<button data-a="small" data-v="${k}" class="${k === (!t.s ? 'off' : smallOwn ? 'own' : 'world') ? 'on' : ''}">${n}</button>`).join('')}</div>${!t.s ? '<p class="sm dim">故事不會提到這件事。</p>' : smallOwn ? `<label class="sm">用一句話寫下來，最多 ${Q.SMALL_MAX} 個字<input type="text" id="t-m" data-t="m" maxlength="${Q.SMALL_MAX}" value="${esc(t.m)}" placeholder="${esc(w.s)}"></label><small class="dim">留空便跟隨世界的預設。多人時，隊友可能會看到。</small>` : `<p class="sm">${w.s}</p>`}</section>
  <section><h3>走進去的原因</h3><div class="chips">${Object.entries(Q.REASONS).map(([k, x]) => `<button class="${t.y === k ? 'on' : ''}" data-a="reason" data-v="${k}">${x.n}</button>`).join('')}</div><p style="margin-top:10px">「${r.q}」</p>
  ${t.y === 'seek' ? `<label class="sm">要找誰？可以留空<input type="text" id="t-o" data-t="o" maxlength="8" value="${esc(t.o)}" placeholder="那個人（最多 8 個字）"></label>` : ''}
  ${dearOpen ? `<label class="sm" style="display:block;margin-top:12px">在原本的地方，有沒有重要的人或東西？可以留空<input type="text" id="t-i" data-t="i" maxlength="20" value="${esc(t.i)}" placeholder="最多 20 個字"></label><div class="chips" style="margin:10px 0 6px">${[['who', '人（或動物）'], ['thing', '東西']].map(([k, n]) => `<button data-a="kind" data-v="${k}" class="${t.k === k ? 'on' : ''}">${n}</button>`).join('')}</div><small class="dim">選好之後，故事會用合適的字句來寫。再按一次可以取消。</small>` : '<button class="q sm" data-a="dear">在原本的地方，有沒有重要的人或東西？</button>'}
  <small class="dim" style="display:block;margin-top:10px">原因決定角色在冒險中遇上的個人故事，不影響強弱。多人時，隊友可能會看到你在這裡填的字。</small></section>`;
}
function editor() {
  const d = draft;
  return `<div class="wrap"><header class="top"><b>捏角色</b><button class="q" data-a="back">返回</button></header>${want ? `<p class="note" style="margin-top:14px">出發之前，先捏一個角色。儲存之後便會${want.t}。</p>` : ''}<div class="cols">
  <section><h3>身分</h3><label>名字<input type="text" id="c-name" data-d="name" maxlength="12" value="${esc(d.name)}" placeholder="最多 12 個字"></label>
  <label style="display:block;margin-top:14px">簡介（可不填）<textarea id="c-bio" data-d="bio" rows="3" maxlength="${E.BIO_MAX}" placeholder="例如外表、口頭禪、來自哪裡。最多 ${E.BIO_MAX} 個字">${esc(d.bio)}</textarea></label><small class="dim">多人時，同房的隊友看得到。只供閱讀，不影響強弱。</small>
  <fieldset><legend>無論由誰來說，都不會說錯的三件事（可不填）</legend>${['穿着大一號的雨衣', '總是報時間', '怕天亮'].map((x, i) => `<input type="text" id="f-${i}" data-fact="${i}" maxlength="${E.FACT_MAX}" aria-label="第 ${i + 1} 件事" value="${esc(d.facts[i] || '')}" placeholder="例：${x}">`).join('')}<small class="dim">每件最多 ${E.FACT_MAX} 個字。角色的自我太低時，故事會開始記錯這個人，到時便要靠這三件事認出來。多人時，隊友會看到。</small></fieldset>
  <div class="row" style="margin:14px 0"><span id="headav">${av({ ...d, name: d.name || '？' })}</span><label class="grow">頭像圖片（可不選）<input type="file" id="c-img" accept="image/*" style="width:100%"></label>${d.img ? '<button class="q" data-a="noimg">移除圖片</button>' : ''}</div>${ds ? `<label class="sm" style="display:block;margin-bottom:10px">或者由立繪裁出頭像，拖動可以上下調整<input type="range" id="g-at" min="0" max="${S.HEAD_MAX}" step="5" value="${ds.at}"></label>` : ''}
  <small class="dim">圖片存在這部裝置。多人時會傳一張小圖給同房的隊友看，你離開或斷線便會刪除。</small><div class="chips" style="margin-top:10px" role="group" aria-label="代表顏色">${['白', '紅', '藍', '黃', '黑', '綠'].map((n, i) => `<button class="${d.color === i ? 'on' : ''}" data-a="color" data-v="${i}">${n}</button>`).join('')}</div></section>
  ${standBox()}
  ${lookBox(d.look, esc)}
  <section><h3>能力 <span id="left" class="red">還有 ${left()} 點</span></h3><p class="sm" style="margin:8px 0 6px">不想自己配點，可以直接選一種，之後仍然可以微調。</p><div class="chips">${E.PRESETS.map((p, i) => `<button class="${same(p) ? 'on' : ''}" data-a="preset" data-v="${i}">${p.n}</button>`).join('')}</div><p class="sm" id="pd" style="margin:8px 0 14px">${presetText()}</p>${K.map(k => `<div class="alloc"><span>${C.STATS[k]}</span><button id="m-${k}" data-a="less" data-v="${k}" aria-label="${C.STATS[k]}減 5" ${d.stats[k] <= E.STAT_MIN ? 'disabled' : ''}>−</button><input type="range" id="s-${k}" data-s="${k}" aria-label="${C.STATS[k]}" min="${E.STAT_MIN}" max="${E.STAT_MAX}" step="5" value="${d.stats[k]}"><button id="p-${k}" data-a="more" data-v="${k}" aria-label="${C.STATS[k]}加 5" ${d.stats[k] >= E.STAT_MAX || left() < 5 ? 'disabled' : ''}>+</button><b id="v-${k}">${d.stats[k]}</b></div>`).join('')}<div class="row" style="margin:8px 0"><button data-a="zero">全部重設</button></div><small class="dim">每項由 ${E.STAT_MIN} 開始，每次加減 5，最多加到 ${E.STAT_MAX}。數字就是判定的基本成功率，冒險途中會成長，最高 ${E.STAT_CAP}。體魄愈高，生命愈多；意志愈高，自我愈多；靈巧愈高，速度愈快。低的能力成長得比較快。</small></section>
  <section><h3>出身</h3><div class="chips">${Object.entries(C.TRAITS).map(([k, t]) => `<button class="${d.trait === k ? 'on' : ''}" data-a="trait" data-v="${k}">${t.n}</button>`).join('')}</div><p style="margin-top:10px">${C.TRAITS[d.trait].d}</p><p class="sm">出身也會影響角色在故事裡留意到的事，有時還會想到別人想不到的做法。</p><p class="sm">專屬技能：${skLine(C.TRAIT_SKILL[d.trait])}</p></section>
  <section><h3>起始技能</h3><div class="chips">${C.STARTERS.map(k => `<button class="${d.skill === k ? 'on' : ''}" data-a="skill" data-v="${k}">${C.SKILLS[k].n}</button>`).join('')}</div><p class="sm" style="margin-top:10px">${skLine(d.skill)}</p><small class="dim">每人都懂得攻擊和防守，其餘技能來自出身、武器和冒險途中的學習。</small></section>
  ${taleBox(d.tale)}
  <section><h3>性格</h3><div class="chips">${Object.entries(C.PERSONAS).map(([k, t]) => `<button class="${d.persona === k ? 'on' : ''}" data-a="persona" data-v="${k}">${t.n}</button>`).join('')}</div><p style="margin-top:10px">「${C.PERSONAS[d.persona].l.crit[0]}」</p>
  <details id="lines" ${linesOpen ? 'open' : ''}><summary>自訂台詞</summary><p class="sm dim">每個場合最多寫 ${E.LINE_MAX} 句，遊戲會隨機抽一句，並避免連續重複。整個場合留空，便使用性格的預設台詞。</p>${Object.entries(C.OCCASIONS).map(([k, n]) => { const a = d.lines[k] && d.lines[k].length ? d.lines[k] : ['']; return `<div class="ln" role="group" aria-label="${n}"><b class="sm">${n}</b>${a.map((t, i) => `<input type="text" id="l-${k}-${i}" data-l="${k}" data-i="${i}" maxlength="40" aria-label="${n}，第 ${i + 1} 句" value="${esc(t)}" placeholder="${esc(C.PERSONAS[d.persona].l[k][i])}">`).join('')}${a.length < E.LINE_MAX ? `<button class="q sm" data-a="addline" data-v="${k}">多寫一句（${a.length}/${E.LINE_MAX}）</button>` : ''}</div>`; }).join('')}</details></section></div>
  <div class="row" style="margin-top:22px"><button class="go" data-a="savechar">儲存角色${want ? `，然後${want.t}` : ''}</button><button class="q" data-a="back">返回，不儲存</button></div></div>`;
}
let tab = 'ends';
function book() {
  const E1 = { 無結局: '一路把故事修好的人，會走到同一扇門前。', 圓滿: '一路把故事修好的人，會走到同一扇門前。', 此處無誤: '一路改寫故事的人，遲早會被發現。', 紅筆易主: '一路改寫故事的人，遲早會被發現。' }, has = id => meta.items.includes(id);
  const item = (id, x, how) => `<li>${has(id) ? `<b>${x.n}</b>　<span class="dim">${x.d}</span><br><em>${x.x}</em>` : `<span class="dim">▢▢▢▢　${how}</span>`}</li>`;
  const T = { ends: ['結局', Object.keys(E1), e => meta.ends.includes(e), e => `<li>${meta.ends.includes(e) ? `<b>${e}</b>` : `<span class="dim">▢▢▢▢　${E1[e]}</span>`}</li>`], keeps: ['紀念品', [...Q.KEEPS, ...H.ERRAND_KEEPS], k => meta.keeps.includes(k.id), k => `<li>${meta.keeps.includes(k.id) ? `<b>${k.n}</b><br><em>${k.d}</em>` : `<span class="dim">▢▢▢▢　${k.how}</span>`}</li>`], notes: ['頁邊註', C.NOTES.map((_, i) => i), i => meta.notes.includes(i), i => `<li>${meta.notes.includes(i) ? C.NOTES[i] : '<span class="dim">▢▢▢▢　翻到新的一稿時，依次出現。'+(C.NOTES_SOLO.includes(i)?'只在單人冒險中出現。':'')+'</span>'}</li>`],
    relics: ['異物', Object.keys(C.RELICS), has, id => item(id, C.RELICS[id], '事件、攤檔或裂縫中取得。')], ...Object.fromEntries(Object.entries(C.SLOTS).map(([k, n]) => [k, [n, Object.keys(C.EQUIP).filter(id => C.EQUIP[id].k === k), has, id => item(id, C.EQUIP[id].sk ? { ...C.EQUIP[id], d: `${C.EQUIP[id].d}。技能「${C.SKILLS[C.EQUIP[id].sk].n}」：${C.SKILLS[C.EQUIP[id].sk].d}` } : C.EQUIP[id], '戰勝敵人、事件或攤檔中取得，使用過便會記下。')]])) };
  const c = T[tab];
  return `<div class="wrap"><header class="top"><b>收藏</b><button class="q" data-a="home">返回</button></header><p style="margin-top:16px">冒險 ${meta.runs} 次，寫下結局 ${meta.wins} 次。${meta.best > 5 ? `無限冒險最遠到${E.draftName(meta.best)}。` : ''}</p><div class="chips">${Object.entries(T).map(([k, x]) => `<button class="${tab === k ? 'on' : ''}" data-a="tab" data-v="${k}">${x[0]} ${x[1].filter(x[2]).length}/${x[1].length}</button>`).join('')}</div><ul class="fx">${c[1].map(c[3]).join('')}</ul></div>`;
}
/* ---------- 房間 ---------- */
function lobby() {
  const s = st, isHost = s.host === net.uid, S = s.settings, dis = isHost ? '' : 'disabled';
  return `<div class="wrap"><header class="top"><b>${net.solo ? '單人冒險' : '房間'}</b><button class="q" data-a="leave">離開</button></header><div class="cols">
  <section>${net.solo ? '<h3>出發的人</h3>' : `<h3>房號</h3><div class="row"><span class="code">${esc(s.code)}</span><button data-a="copy">複製邀請連結</button></div>`}
  ${s.players.map(p => `<div class="row pl">${av(p)}<div><b>${esc(p.name)}</b>${p.id === s.host && !net.solo ? '（房主）' : ''}<br><small class="dim">${C.TRAITS[p.trait].n}：${C.TRAITS[p.trait].d}</small>${lookText(p) ? `<div class="sm">${esc(lookText(p))}</div>` : ''}${p.bio ? `<div class="sm bio">${esc(p.bio)}</div>` : ''}</div></div>`).join('')}
  ${E.companions(s).map(c => `<div class="row pl">${av(c)}<div><b>${c.name}</b>${net.solo ? '' : '（同行，不佔名額）'}<br><small class="dim">${c.intro}</small></div></div>`).join('')}
  ${net.solo ? '' : `<small class="dim">${s.players.length}/${E.PARTY_MAX} 人。人齊後由房主開始。</small>${isHost ? `<br><small class="${net.oldRules ? 'red' : 'dim'}">${net.oldRules ? '資料庫規則仍是舊版：隊友看不到立繪，房間也沒有保護。' : '資料庫規則已生效：隊友看得到立繪，外人不能改寫這個房間。'}</small>` : ''}`}</section>
  <section><h3>難度</h3><div class="chips">${Object.entries(E.DIFFS).map(([k, d]) => `<button ${dis} class="${S.diff == k ? 'on' : ''}" data-a="set" data-k="diff" data-v="${k}">${d.n}</button>`).join('')}</div><p style="margin-top:10px">${E.DIFFS[S.diff].d}</p>
  ${net.solo ? '' : `<label class="ck"><input type="checkbox" id="o-g" ${dis} data-set="guide" ${S.guide ? 'checked' : ''}>迴觀同行（不佔 4 人名額）</label>`}<label class="ck"><input type="checkbox" id="o-t" ${dis} data-set="tutorial" ${S.tutorial ? 'checked' : ''}>先走一遍教學</label><label class="ck"><input type="checkbox" id="o-i" ${dis} data-set="intro" ${S.intro !== false ? 'checked' : ''}>播放各人走進故事前的開場</label>
  ${net.solo ? '' : `<h3 style="margin-top:12px">每次選擇的時限</h3><div class="chips">${[30, 60, 90, 0].map(t => `<button ${dis} class="${S.timer === t ? 'on' : ''}" data-a="set" data-k="timer" data-v="${t}">${t ? t + ' 秒' : '不限時'}</button>`).join('')}</div>`}</section></div>
  <div class="row" style="margin-top:24px">${isHost ? '<button class="go" data-a="start">翻開第一頁</button>' : '<p>等待房主開始。</p>'}</div>${net.solo ? '' : `<div style="max-width:560px;margin-top:20px">${chatBox()}</div>`}</div>`;
}
const chatBox = () => net.solo ? '' : `<h3>聊天</h3><div class="chat" id="chat">${chatLines()}</div><form class="row" data-f="chat"><input class="grow" type="text" id="say" maxlength="200" autocomplete="off" aria-label="聊天訊息" placeholder="說點甚麼"><button>送出</button></form>`;
const chatLines = () => chat.map(c => `<div><b>${esc(c.n)}</b> ${esc(c.x)}</div>`).join('');

function scale(r, target, k, crit = 5) { return `<div class="scale" role="img" aria-label="擲出 ${r}，需要 ${target} 或以下"><i class="z1" style="width:${crit}%"></i><i class="z2" style="width:${Math.max(0, target - crit)}%"></i><i class="z3" style="width:${Math.max(0, 100 - Math.max(target, crit) - crit)}%"></i><i class="z4" style="width:${Math.min(crit, 100 - target)}%"></i><b style="left:${r}%"></b></div><div class="scalet sm"><span>1</span><span style="left:${target}%">${target}</span><span>100</span></div>`; }
const HOW = `<h2>怎樣判定？</h2><p style="margin-top:12px">骰子會擲出 1 至 100 其中一個數字。<b>數字愈小愈好。</b>擲出的數字等於或低於成功率，便算成功。</p>${scale(28, 60, 'ok')}<p class="sm">例：成功率 60%，擲出 28，成功。若擲出 61 或以上，便是失敗。</p><ul class="fx sm"><li><b>1 至 5</b>：大成功，效果更好。出身是賭徒的話，1 至 10 都算。</li><li><b>96 至 100</b>：大失敗，額外失去 1 點自我。賭徒是 91 至 100。</li><li>成功率由能力、裝備、異物、異變和支持者加起來，最低 5%，最高 95%。</li><li>走完一稿，擲過骰的能力會再擲一次成長檢定。這次相反，擲得比能力高才成長，所以低的能力升得比較快。</li></ul><button data-a="close">明白</button>`;

/* ---------- 遊戲畫面 ---------- */
function mask(t, seed) { if (!E.hasCor(st, 'blank')) return t; let h = st.pid * 31 + seed * 977; return [...t].map(c => { h = (Math.imul(h, 1103515245) + 12345) & 0x7fffffff; return /[，。「」、：]/.test(c) || (h >> 9) % 100 > 36 ? c : '▢'; }).join(''); }
const dots = ids => ids.map(id => st.players.find(p => p.id === id)).filter(Boolean).map(p => av(p, true)).join('');
const corBox = () => st.cors.length ? `<div class="cor sm"><b class="red">侵蝕異變</b>　${st.cors.map(c => `<b>${C.CORS[c].n}</b>：${C.CORS[c].d}`).join('<br>')}</div>` : '';
const mutLine = () => st.mut && st.layer ? `<span>異變「${C.MUTS[st.mut].n}」：${C.MUTS[st.mut].d}</span>` : '';
const progBar = () => st.layer && !['door', 'cross', 'boss'].includes(st.node.type) ? `<span class="prog" role="img" aria-label="這一稿走了 ${st.prog} 步，共 ${E.GOAL} 步">探索 ${Array.from({ length: E.GOAL }, (_, i) => `<i class="${i < st.prog ? 'on' : ''}"></i>`).join('')} ${st.prog}/${E.GOAL}</span>` : '';
const head = (nd, extra = '') => `<div class="meta sm dim">${st.layer ? `<span><b>${E.draftName(st.layer)}</b>${st.endless ? '（無限冒險）' : '，共五稿'}　${E.layerName(st)}：${C.STORIES[st.story].n}</span>${progBar()}${shardBar()}` : ''}${mutLine()}<span class="clock" id="clock"></span></div><h2>${esc(nd.n)}</h2>${extra}`;
const para = (x, seed) => `<p style="margin-top:14px">${esc(x)}</p>`;
function waiting(map, list) { const w = list.filter(p => map[p.id] === undefined); return net.solo || !w.length ? '' : `<small class="dim">等待：${w.map(p => esc(p.name)).join('、')}</small>`; }

/* ---------- 碎片 ---------- */
// 圖示、名稱和聲音全部來自 shards.js 的資料表，新增種類不用改這裡
const shIcon = m => `<svg class="shi" viewBox="0 0 24 24" aria-hidden="true"><path d="${H.MOTIFS[m].i}"/></svg>`;
const shardBar = () => { const a = E.shardsOf(st), e = st.errand && H.errandOf(st.errand); return `<span class="shards">碎片 ${a.map(m => `<b>${shIcon(m)}${H.MOTIFS[m].n}</b>`).join('')}${'<i></i>'.repeat(Math.max(0, H.SHARD_MAX - a.length))} ${a.length}/${H.SHARD_MAX}</span>${e ? `<span>帶着${e.it}，要去有${H.MOTIFS[e.to].n}的地方</span>` : ''}`; };
const fullNote = () => `<div class="note full"><b>${E.shardsOf(st).map(shIcon).join('')}兩塊碎片都在手上了</b><p>${st.layer % E.LAYERS ? '下一個分岔口會多出一條路，可以走進另一個故事。走不走由你們決定，不會自動跳過去。' : ''}</p></div>`;
const shHelp = '<button class="q sm" data-a="shards">碎片有甚麼用？</button>';
const SHARDS = `<h2>碎片有甚麼用？</h2><ul class="fx"><li>有些做法不屬於眼前的故事，旁邊有一個小圖示。選了它，必定得到一塊碎片，不用擲骰。</li><li>碎片由全隊共用，最多拿 ${H.SHARD_MAX} 塊。集齊之後，下一個分岔口會多一條路：把碎片拼在一起，走進另一個故事。<b>不會自動跳過去</b>，不想走便照常選其他路。</li><li>兩塊碎片來自同一種地方，便必定去到那種地方。來自不同地方，便各有一半機會。替人帶着東西時，必定去到要去的地方。</li><li>走過去之後算是下一稿。這一稿餘下的路和走完時的學習都沒有了，不過縫裡會掉出異物。</li><li>多人時，要過半數在線的人同意才會走過去。</li><li>最後一稿不能走。用剩的碎片，每塊會在首領之前令全隊恢復 1 點生命和自我。</li></ul><button data-a="close">明白</button>`;

/* ---------- 旁白說錯了 ---------- */
function slipView(nd) {
  const p = st.players.find(p => p.id === nd.who), can = E.voters(st).some(p => p.id === net.uid), mine = st.votes[net.uid], hid = E.hasCor(st, 'hidden'), me = p.id === net.uid;
  return head(nd) + `<div class="row" style="margin-top:14px">${av(p)}<b>${esc(p.name)}</b></div>` + para(nd.x) + `<div class="tells">${nd.o.map((o, i) => `<button data-a="vote" data-v="${i}" ${can ? '' : 'disabled'} class="${mine === i ? 'on' : ''}"><span>${esc(o.t)}</span>${net.solo || hid ? '' : `<span class="vs">${dots(Object.keys(st.votes).filter(id => st.votes[id] === i))}</span>`}</button>`).join('')}</div>` +
    `<p>${can ? '其中一件事是錯的。點一下，把它劃去。' : '其中一件事是錯的。你不能自己劃去，要靠隊友認出來。可以在聊天提示他們。'}</p>` + (hid ? '' : waiting(st.votes, E.voters(st)));
}
const slipDone = d => `<div class="tells">${d.o.map((t, i) => `<div>${i === d.cut ? `<s>${esc(t)}</s>` : esc(t)}</div>`).join('')}</div>${d.right ? '' : `<p class="dim">真正說錯的是「${esc(d.wrong)}」。下一次走到營火之前，故事會一直這樣記着。</p>`}`;

/* ---------- 改字 ---------- */
// 文中墨色未乾的詞可以點。先看改後的句子，確定了才提出（單人時立即改）
let ed = { pid: -1, open: false, w: null };
const edNow = () => (ed.pid === st.pid ? ed : (ed = { pid: st.pid, open: false, w: null }));
const tile = w => `<b class="tile">${esc(w)}</b>`, bag = () => (st.words || []).map(tile).join('');
function storyView(nd) {
  const e = W.EDITS[nd.id], v = edNow(), to = v.w && e.to[v.w], [a, b] = nd.x.split(nd.edit), dot = (b.match(/^[，。」]+/) || [''])[0]; // 標點跟着詞走，不會獨自掉到下一行
  const past = nd.past ? `<p class="past">${esc(nd.past)}</p>` : '';
  return `<p class="story">${esc(a)}<span class="keep"><button class="wet${to ? ' new' : ''}" data-a="wet" aria-expanded="${v.open}">${esc(to ? to.a : nd.edit)}</button>${esc(dot)}</span>${esc(b.slice(dot.length))}</p>${v.open ? editBox(nd, e, v) : `<small class="wetnote">「${esc(nd.edit)}」的墨色還沒有乾。點一下，看看可以換成甚麼。</small>`}${past}`;
}
function editBox(nd, e, v) {
  const ws = st.words || [], poor = st.ink < W.EDIT_INK, need = E.editNeed(st), done = v.w && nd.o.some(o => o.word === v.w);
  return `<div class="edit"><b>用字囊裡的字，換掉「${esc(nd.edit)}」</b><div class="tiles">${ws.map(w => `<button class="tile ${v.w === w ? 'on' : ''}" data-a="try" data-v="${w}" ${e.to[w] ? '' : 'disabled'} aria-label="${w}${e.to[w] ? '' : '，放不進這一句'}">${w}</button>`).join('') || '<span>字囊是空的。每翻到新的一稿，便會得到一個字。</span>'}</div>
  <small class="dim">${!ws.length ? '' : ws.some(w => e.to[w]) ? v.w ? '上面的句子已經換成新的寫法。再選別的字，可以比較。' : '選一個字，先看看句子會變成怎樣。灰色的字放不進這一句。' : '字囊裡的字，都放不進這一句。'}</small>
  ${v.w ? `<button class="go" data-a="${done ? 'agree' : 'rewrite'}" ${poor ? 'disabled' : ''}>${poor ? `墨滴不足，需要 ${W.EDIT_INK} 滴` : `${net.solo ? '就這樣改' : done ? '同意這樣改' : '提議這樣改'}　用去「${v.w}」和 ${W.EDIT_INK} 滴墨`}</button>` : ''}
  ${v.w && !net.solo && E.voters(st).length > 1 ? `<small class="dim">最少 ${need} 人同意才會改字。不夠人同意，或者時間到了，字和墨都不會用去。</small>` : ''}<button class="q" data-a="unwet">${v.w ? '還原句子' : '收起'}</button></div>`;
}

// 某個角色因為出身而留意到的事，全隊都看見
const seepView = nd => { const p = nd.seep && st.players.find(p => p.id === nd.seep.id); return p ? `<div class="see">${av(p, true)}<p><small class="dim">來自${esc(p.name)}的世界</small><br>${esc(nd.seep.x)}</p></div>` : ''; };
const seeView = nd => { const p = nd.see && st.players.find(p => p.id === nd.see.id); return p ? `<div class="see">${av(p, true)}<p><small class="dim">${nd.see.k === 'look' ? `旁人眼中的${esc(p.name)}` : `${esc(p.name)}${nd.see.k === 'skill' ? '' : `（${C.TRAITS[p.trait].n}）`}留意到`}</small><br>${esc(nd.see.x)}</p></div>` : ''; };
function voteView() {
  if (st.node.type === 'slip') return slipView(st.node);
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
      pc = who ? '成功率 ' + E.chance(st, who, o, 0) + '%' : ''; sub = `<b>要擲骰</b>　${C.STATS[o.st]}判定`;
      if (ids.length && !hid) { const a = E.bestActor(st, o, ids), n = ids.filter(x => x !== a.id && st.players.some(p => p.id === x)).length; sub += `，由${esc(a.name)}執行，成功率 ${E.chance(st, a, o, n)}%`; }
    }
    if (o.word) { const n = E.voters(st).filter(p => st.votes[p.id] === i).length; sub = `<b>改字</b>　用去「${o.word}」和 ${W.EDIT_INK} 滴墨。${hid ? '' : `已有 ${n} 人同意，`}需要 ${E.editNeed(st)} 人。`; }
    const own = o.who && st.players.find(p => p.id === o.who); if (own) sub = `<b>${o.by === 'look' ? `因為${esc(o.bn)}` : o.by === 'skill' ? `技能「${esc(o.bn)}」` : `${C.TRAITS[own.trait].n}的做法`}</b>　由${esc(own.name)}執行`;
    if (o.past) sub = '用不着字，也用不着墨。';
    if (o.mutx) sub += '（異變帶來的選項）';
    if (o.fl === 'shard' && H.isMotif(o.m)) sub = `<b class="shl">${shIcon(o.m)}別處的做法</b>　必定得到一塊「${H.MOTIFS[o.m].n}」的碎片`;
    if (o.fl === 'carry') sub = '<b>從上一個故事帶來的做法</b>'; if (o.fl === 'take') sub = '<b>有人想託你帶一件東西</b>';
    if (o.leap) { const n = E.voters(st).filter(p => st.votes[p.id] === i).length; sub = `<b class="shl">${E.shardsOf(st).map(shIcon).join('')}用去兩塊碎片</b>　${esc(o.d)}${net.solo ? '' : `${hid ? '' : `已有 ${n} 人同意，`}需要 ${E.editNeed(st)} 人。`}`; }
    return `<button class="${mine === i ? 'on' : ''}" data-a="vote" data-v="${i}"><span>${nd.view && !o.word && !o.past && !o.who && !o.fl ? 'ABCDE'[i] + '　' : ''}${esc(o.word || o.past || o.who || o.leap ? o.t : mask(o.t, i))}</span><span class="pc">${pc}</span><small class="dim">${sub}</small>${hid ? '' : net.solo ? '' : `<span class="vs">${dots(ids)}</span>`}</button>`;
  }).join('');
  return head(nd) + (nd.edit && my && Object.hasOwn(W.EDITS, nd.id) ? storyView(nd) : para(nd.x)) + seeView(nd) + seepView(nd) + (nd.type === 'tempt' && nd.t.includes(net.uid) && Q.temptLine(my) ? para(Q.temptLine(my)) : '') + (nd.at ? `<p><em style="font-style:normal" class="red">${esc(nd.at)}</em></p>` : '') + (nd.tip ? `<div class="note sm">${nd.tip}</div>` : '') + corBox() + w + (nd.type === 'path' && st.moved !== undefined && st.prog ? `<small class="dim">${st.moved > 0 ? `剛才前進了 ${st.moved} 步。` : st.moved < 0 ? `剛才後退了 ${-st.moved} 步。` : '剛才繞了一圈，沒有前進。'}走滿 ${E.GOAL} 步便到達這一稿的盡頭。</small>` : '') + `<div class="opts">${opts}</div>` + (nd.o.some(o => o.st) ? '<button class="q sm" data-a="how">怎樣判定？</button>' : '') + (nd.o.some(o => o.leap || o.fl === 'shard') ? shHelp : '') + (hid ? '<small class="dim">匿名投票：結束前看不見各人的選擇。</small>' : waiting(st.votes, E.voters(st)));
}
// 戰鬥過程逐項播放：記下每一項何時開始，重畫畫面也不會由頭播過
let play = {}, playKey = '', playEnd = 0, roller = null, nextRow = null;
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
function feedView(list, fight) {
  const key = `${st.born}.${st.stats.fights}`, t = performance.now(); if (key !== playKey) { playKey = key; play = {}; playEnd = 0; if (list.length > 6) list.slice(0, -4).forEach(x => { play[x.q] = -9e9; }); }
  for (const x of list) if (play[x.q] === undefined) { const s = calm() ? -9e9 : Math.max(t, playEnd); play[x.q] = s; if (!calm()) playEnd = s + (x.id || x.foe ? 720 : 300); }
  // 未輪到播放的項目先不畫，時間到再補上，畫面不會留下空洞
  const later = list.filter(x => play[x.q] > t + 15); list = list.filter(x => play[x.q] <= t + 15);
  clearTimeout(nextRow); if (later.length) nextRow = setTimeout(() => { if (view === 'room' && st && st.phase !== 'lobby') render(); }, Math.max(20, play[later[0].q] - t)); else if (fight && playEnd > t) nextRow = setTimeout(() => { if (view === 'room' && st && st.phase === 'combat') render(); }, playEnd - t + 30);
  if (playEnd > t && !roller) roller = setInterval(() => { const n = performance.now(); document.querySelectorAll('.roll').forEach(e => { e.textContent = n > +e.dataset.e ? e.dataset.r : 1 + Math.floor(Math.random() * 100); }); if (n > playEnd + 200) { clearInterval(roller); roller = null; } }, 60);
  let rd = 0;
  const row = x => {
    const s = play[x.q], d = `animation-delay:${Math.round(s - t)}ms`, d2 = `animation-delay:${Math.round(s - t + 520)}ms`, h = x.rd !== rd && !x.turn ? `<li class="rd sm">第 ${rd = x.rd} 回合</li>` : '';
    if (x.turn) return `<li class="note" style="${d}">${esc(x.turn)}</li>`; if (x.note) return h + `<li style="${d}" class="sm">${esc(x.note)}</li>`;
    if (x.foe) return h + `<li class="foeact" style="${d}"><b>敵人行動：${esc(x.foe)}</b>　攻擊${x.t.map(esc).join('、')}${x.cut ? `，擋下 ${x.cut} 點` : ''}<div class="res" style="${d2}">${x.hit.map(esc).join('，')}${x.fx.map(f => `<br>${esc(f)}`).join('')}${x.say ? sayBox(x.say) : ''}</div></li>`;
    const p = st.players.find(q => q.id === x.id) || { name: x.name, color: 0 }, sk = x.sk === 'flee' ? '尋找退路' : C.SKILLS[x.sk].n;
    return h + `<li style="${d}"><span class="boing" style="${d}">${av(p)}</span><div><b>${esc(x.name)}</b> 使出<b>${sk}</b><small class="dim">　${C.STATS[x.st]}判定，需要 ${x.target} 或以下</small><div class="res" style="${d2}"><b class="${x.k}">${E.ROLL_NAMES[x.k]}</b>${x.dmg ? `，傷害 ${x.dmg}${x.weak ? '（擊中弱點）' : ''}` : ''}${x.fx.length ? '。' + x.fx.map(esc).join('，') : ''}</div></div><span class="d ${x.k}"><span class="roll" data-r="${x.r}" data-e="${s + 520}">${s + 520 < t ? x.r : '…'}</span></span></li>`;
  };
  const ol = a => (rd = 0, a.length ? `<ol class="feed">${a.map(row).join('')}</ol>` : ''), top = Math.max(0, ...list.map(x => x.rd || 0));
  // 只展開當前和上一回合，更早的收進「更早的回合」。戰鬥中再把最新的結果（由最後一位行動的人開始，最少兩項）放在招式上面，其餘放在下面
  const near = list.filter(x => (x.rd || 0) >= top - 1), old = list.filter(x => (x.rd || 0) < top - 1); let k = fight ? near.length - 1 : 0; while (k > 0 && !near[k].id) k--; k = Math.max(0, Math.min(k, near.length - 2));
  const rest = (k ? `<h3>這一回合和上一回合</h3>${ol(near.slice(0, k))}` : '') + (old.length ? `<details class="pl past-feed" data-p="feed" ${openPl === 'feed' ? 'open' : ''}><summary style="display:block"><b>更早的回合</b></summary>${ol(old)}</details>` : '');
  return fight ? [ol(near.slice(k)), rest] : ol(near) + rest;
}
// 手機戰鬥只站一人：播放結果時站行動或被攻擊的人，其餘時間站輪到的人。只由播放進度和狀態推算
function onStage() {
  const nd = st.node, t = performance.now(), my = me_(), by = x => st.players.find(p => p.id === x), feed = nd.feed.filter(x => x.id || x.foe), wait = E.awaited(st), last = [...feed].reverse().find(x => x.id && by(x.id));
  if (playEnd > t) { const x = [...feed].reverse().find(x => play[x.q] <= t + 15); if (x && x.id && by(x.id)) return [by(x.id), '正在行動']; if (x && x.foe) { const hit = x.t.includes('全隊') ? E.standing(st) : st.players.filter(p => x.t.includes(p.name)); return [hit.includes(my) && !my.down ? my : hit[0] || my, '受到攻擊']; } }
  if (my && !my.down && !st.acts[my.id] && wait.includes(my)) return [my, '輪到你了'];
  if (last && last.rd === nd.round) return [by(last.id), '已經行動'];
  const w = wait.find(p => !st.acts[p.id]) || my; return [w, w ? '正在選擇' : ''];
}
const sayBox = y => { const p = st.players.find(q => q.id === y.id); return p ? `<div class="say">${av(p)}<div>「${esc(y.t)}」</div></div>` : ''; };
function orderBar() {
  const nd = st.node, up = E.standing(st), f = up.filter(p => E.isFast(st, p)), s = up.filter(p => !E.isFast(st, p)), chip = p => `<span class="${st.acts[p.id] ? 'done' : ''}">${av(p, true)}${esc(p.name)} ${E.speedOf(st, p)}</span>`;
  return `<div class="order sm" aria-label="行動次序"><b>行動次序（數字是速度）</b><div>${f.length ? `<span class="grp ${nd.turn === 'fast' ? 'now' : ''}">${f.map(chip).join('')}</span><i></i>` : ''}<span class="grp foe1">${esc(nd.n)} ${nd.spd}</span>${s.length ? `<i></i><span class="grp ${nd.turn === 'slow' ? 'now' : ''}">${s.map(chip).join('')}</span>` : ''}</div></div>`;
}
function combatView() {
  const nd = st.node, my = me_(), e = nd.boss ? C.BOSSES[nd.id] : C.ENEMIES[nd.id], A = nd.atk, wait = E.awaited(st), mine = wait.some(p => p.id === net.uid) && !st.acts[net.uid];
  const { cut, base: real } = E.foeHit(st), arm = my && E.weaponSkill(my);
  const ks = my ? E.skillsOf(my) : [], cool = k => (my.cd[k] || 0) > nd.round, flee = !nd.boss && nd.id !== 'typo', key = `${st.pid}.${nd.round}`; if (aim.key !== key) aim = { key, k: null };
  const sel = aim.k && (aim.k === 'flee' ? flee : ks.includes(aim.k) && !cool(aim.k)) ? aim.k : ks.find(k => !cool(k)), stat = k => (k === 'flee' ? 'dex' : C.SKILLS[k].st === 'best' ? E.bestStat(st, my) : C.SKILLS[k].st);
  const cell = k => `<button data-a="aim" data-v="${k}" aria-pressed="${k === sel}" class="${k === sel ? 'on' : ''}" ${k !== 'flee' && cool(k) ? 'disabled' : ''}><span><b>${k === 'flee' ? '尋找退路' : C.SKILLS[k].n}</b> <small>${C.STATS[stat(k)]}</small></span><span class="pc">${k === 'flee' ? E.chance(st, my, E.fleeOpt(st, my), 0) + '%' : cool(k) ? '下回合' : E.chance(st, my, C.SKILLS[k], nd.whisper || 0) + '%'}</span></button>`;
  const info = k => k === 'flee' ? `<b>成功${E.exitsNeeded(st) > 1 ? `滿 ${E.exitsNeeded(st)} 次（現在 ${nd.exits} 次）` : ''}便全隊撤退，沒有戰利品，探索後退 2 步。</b><small class="dim">速度愈快愈容易。</small>` : `<b>${C.SKILLS[k].d}</b>${nd.known && e.weak === stat(k) && C.SKILLS[k].dmg ? '<b class="red">擊中弱點，傷害 +2。</b>' : ''}<small class="dim">${k === arm ? (my.hand ? `武器「${C.EQUIP[my.hand].n}」的技能。` : '沒有武器，赤手空拳。') : ''}${C.SKILLS[k].x}</small>`;
  let act = '';
  if (my && !my.down) act = `<h3>${mine ? '輪到你了，選一招' : st.acts[net.uid] ? '你已經行動，等待其他人' : '你的速度較慢，敵人行動之後才輪到你'}</h3><div class="opts acts">${ks.map(cell).join('')}${flee ? cell('flee') : ''}</div><div class="aim"><div>${info(sel)}</div><button class="go" data-a="act" data-v="${sel}" ${mine ? '' : 'disabled'}>${mine ? '擲骰' : '等一等'}</button></div><button class="q sm" data-a="how">怎樣判定？</button>`;
  else if (my) act = `<div class="opts"><button data-a="act" data-v="whisper" ${st.acts[net.uid] ? 'disabled' : ''}><b>低語</b><small class="dim" style="grid-column:1/-1">你是殘頁，不能行動，但可以令隊友這回合的成功率 +5。</small></button></div>`;
  const log = nd.feed.length ? feedView(nd.feed, true) : ['', ''];
  return `<div class="intent"><b>下一招：${esc(A.n)}</b><span>${A.all ? '全隊' : A.t.map(id => esc(st.players.find(p => p.id === id).name)).join('、')}　${A.kind === 'hp' ? '生命' : '自我'} −${real}${cut ? `（原本 −${A.d}）` : ''}</span></div>` + head(nd, e.sub ? `<span class="dim">${e.sub}</span>` : '') + (nd.round === 1 ? para(nd.x) + seeView(nd) : '') + (nd.tip && nd.round === 1 ? `<div class="note sm">${nd.tip}</div>` : '') + corBox() + log[0] + act + `<div>${waiting(st.acts, wait)}</div>` + orderBar() + log[1];
}
let aim = { key: '', k: null }; // 戰鬥中選了但未擲骰的招式，只在本機
// 插圖上的敵人名牌，以及地面上寫着的角色名字
function plate() {
  const nd = st.node, e = nd.boss ? C.BOSSES[nd.id] : C.ENEMIES[nd.id], [p, how] = onStage();
  return `<div class="plate"><div><b>${esc(nd.n)}</b><span>生命 ${nd.hp}/${nd.mhp}</span></div><div class="foe"><i style="width:${nd.hp / nd.mhp * 100}%"></i></div>${nd.expose || nd.known ? `<small>${nd.expose ? `破綻：全隊傷害 +${nd.expose}` : ''}${nd.expose && nd.known ? '　' : ''}${nd.known ? `弱點：${C.STATS[e.weak]}` : ''}</small>` : ''}</div>${GROUND}${p ? `<div class="cap"><b>${esc(p.name)}</b>　${how}</div>` : ''}`;
}
function resultView() {
  if (st.node.type === 'open') { const p = me_(); return head({ n: st.node.n }) + (p ? para(Q.openText(p, p.q.o)) : '') + readyBtn('走進去'); }
  if (st.node.type === 'choice') return choiceView();
  const nd = st.node, r = nd.roll, isLayer = nd.type === 'layer', act = r && st.players.find(p => p.id === nd.actor);
  return head(isLayer ? { ...nd, n: `${E.layerName(st)}：${nd.n}` } : nd, nd.src ? `<small class="dim">${nd.src}</small>` : '') + (nd.chose ? `<p class="dim" style="margin:10px 0 0">${nd.how ? esc(nd.how) : ''}你們選了：${esc(nd.chose)}</p>` : '') +
    (r ? `<div class="die ${r.k}"><i id="die">${r.r}</i><div class="grow"><b>${E.ROLL_NAMES[r.k]}</b><br><small class="dim">${esc(act ? act.name : '')}的${C.STATS[nd.st]}判定：擲出 ${r.r}，需要 ${r.target} 或以下${r.k === 'crit' ? `。擲出 ${act && act.trait === 'gambler' ? '10 或以下便是大成功（賭徒）' : '5 或以下便是大成功'}` : r.k === 'fumble' ? (r.r > 90 ? `。${act && act.trait === 'gambler' ? '91 或以上' : '96 或以上'}便是大失敗` : '。骰子餓了，重複數字當作大失敗') : ''}${r.re ? `。第一次擲出 ${r.re}，${r.by === 'clock' ? '鐘錶匠把時間撥回去，' : '已由明日的貝殼'}重擲` : ''}</small>${scale(r.r, r.target, r.k, act && act.trait === 'gambler' ? 10 : 5)}</div></div>` : '') + (nd.feed ? feedView(nd.feed) : '') + (nd.edited ? editedView(nd.edited) : '') + (nd.slip ? slipDone(nd.slip) : '') + (nd.pass ? para(nd.pass) : '') + para(nd.x) + (nd.carry ? para(nd.carry) : '') + (nd.toting ? para(nd.toting) : '') + seepView(nd) + (nd.x2 ? `<p class="${isLayer ? 'red' : ''}">${esc(nd.x2)}</p>` : '') + (isLayer ? corBox() + gotView(nd) : '') + (nd.clue && nd.clue[net.uid] !== undefined ? `<div class="note"><b class="sm">只有你看見</b><br>${esc(Q.clueText(me_(), nd.clue[net.uid]))}</div>` : '') + (nd.end ? `<div class="note"><b>${esc(nd.end.n)}</b><br>${esc(nd.end.x)}</div>` : '') + (nd.keep ? `<div class="note"><b>紀念品：${esc(nd.keep.n)}</b><br>${esc(nd.keep.d)}</div>` : '') + (nd.say ? sayBox(nd.say) : '') +
    (nd.fx && nd.fx.length ? `<ul class="fx">${nd.fx.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : '') + (nd.shard && E.shardsOf(st).length >= H.SHARD_MAX ? fullNote() : '') + (nd.note != null ? `<div class="note sm"><b>頁邊註</b><br>${C.NOTES[nd.note]}</div>` : '') + readyBtn('繼續');
}
// 改字的結果：原句在前，舊的詞劃去，新的詞站在旁邊
function editedView(d) {
  const [a, b] = W.version(d.src, d.was, '\n').split('\n');
  return `<p class="story">${esc(a)}<s>${esc(d.was)}</s><ins class="wet">${esc(d.a)}</ins>${esc(b)}</p><p class="dim">${esc(d.x)}</p>`;
}
// 翻到新的一稿時得到的字
const gotView = nd => !nd.words ? '' : `<div class="note got">${nd.words.map(g => `<div>${tile(g.w)}<span>${esc(g.x)}</span></div>`).join('')}${st.layer === 1 ? `<p class="sm"><b>字囊</b>　隊伍共用，最多放五個字。故事裡有些詞的墨色還沒有乾，點下去，便可以用字囊裡的字把它換掉。每次用去一個字和 ${W.EDIT_INK} 滴墨，不用擲骰。</p>` : ''}</div>`;
function choiceView() {
  const nd = st.node, p = me_(), i = p && p.q.e, o = q => Q.REASONS[Q.taleOf(q).y].end.o[q.q.e], rest = st.players.filter(q => !q.ai && q !== p && q.q && q.q.e !== undefined);
  return head({ n: p ? Q.REASONS[Q.taleOf(p).y].end.n : nd.n }) + (p && i !== undefined ? `<p class="dim" style="margin:10px 0 0">${nd.auto.includes(p.id) ? '你沒有及時決定，系統替你選了：' : '你選了：'}${o(p).t}</p>${para(Q.endText(p, i))}<div class="note"><b>紀念品：${o(p).k}</b><br>${o(p).d}</div>` : '') + (rest.length ? `<h3>隊友的決定</h3><ul class="fx">${rest.map(q => `<li><b>${esc(q.name)}</b>　${o(q).t}<br><small class="dim">紀念品：${o(q).k}</small></li>`).join('')}</ul>` : '') + readyBtn('繼續');
}
function readyBtn(t) { const n = E.humans(st); return `<div class="row" style="margin-top:18px"><button class="go" data-a="ready" ${st.ready[net.uid] ? 'disabled' : ''}>${t}</button>${waiting(st.ready, n)}</div>`; }
function pickView() {
  const nd = st.node, of = nd.offers[net.uid] || [], done = st.ready[net.uid] !== undefined, my = me_(), dis = done ? 'disabled' : '', on = i => (st.ready[net.uid] === i ? 'on' : '');
  if (nd.kind === 'choice') { const e = my ? Q.REASONS[Q.taleOf(my).y].end : null; return head({ n: e ? e.n : nd.n }) + (e ? para(e.x) + `<div class="opts">${e.o.map((o, i) => `<button data-a="pick" data-v="${i}" ${dis} class="${on(i)}"><b>${o.t}</b></button>`).join('')}</div>` : '') + (net.solo ? '' : '<small class="dim">這是你自己的決定，不用投票。全部人選好之後，會一起揭曉。</small><br>') + waiting(st.ready, E.humans(st)); }
  const rows = nd.rows && nd.rows.length ? `<div class="note sm"><b>成長檢定</b>　擲得比能力高便成長<br>${st.players.filter(p => nd.rows.some(r => r.id === p.id)).map(p => `<b>${esc(p.name)}</b>　${nd.rows.filter(r => r.id === p.id).map(r => `${C.STATS[r.k]} ${r.v}，擲出 ${r.r}${r.g ? `，<b class="red">+${r.g}</b>` : '，沒有變化'}`).join('；')}`).join('<br>')}</div>` : '';
  return head(nd) + rows + para(nd.x) + `<div class="opts">${of.map((id, i) => {
    if (nd.kind === 'grow') return `<button data-a="pick" data-v="${i}" ${dis} class="${on(i)}"><b>${C.STATS[id]} +5</b><span class="pc">現時 ${my.stats[id]}</span></button>`;
    if (nd.kind === 'skill') { const x = C.SKILLS[id]; return `<button data-a="pick" data-v="${i}" ${dis} class="${on(i)}"><b>${x.n}</b><span class="pc">${stName(x.st)}</span><small style="grid-column:1/-1">${x.d}</small><small class="dim" style="grid-column:1/-1"><em>${x.x}</em></small></button>`; }
    const e = C.EQUIP[id], old = my[e.k]; return `<button data-a="pick" data-v="${i}" ${dis} class="${on(i)}"><b>${e.n}</b><span class="pc">${C.SLOTS[e.k]}</span><small style="grid-column:1/-1">${e.d}${e.sk ? `。武器技能「${C.SKILLS[e.sk].n}」（${stName(C.SKILLS[e.sk].st)}）：${C.SKILLS[e.sk].d}` : ''}</small><small class="dim" style="grid-column:1/-1"><em>${e.x}</em>${old ? `<br>會換走「${C.EQUIP[old].n}」（${C.EQUIP[old].d}）` : ''}</small></button>`; }).join('')}</div>${nd.kind === 'equip' ? `<button class="q" data-a="pick" data-v="9" ${dis}>都不要</button> ` : ''}${waiting(st.ready, E.humans(st))}`;
}
function shopView() {
  const nd = st.node;
  return head(nd) + para(nd.x) + seeView(nd) + `<p><b>墨滴 ${st.ink}</b></p><div class="opts">${nd.goods.map((g, i) => { const x = g.k === 'heal' ? { n: '熱湯', d: '全隊生命與自我 +3', x: '湯裡浮着幾個字，拼起來是「慢用」。' } : g.k === 'word' ? { n: `一個「${g.id}」字`, d: (st.words || []).length >= W.BAG_MAX && !g.sold ? '字囊已經滿了。' : '放進全隊共用的字囊，可以用來改字。', x: '攤主用紙把它包好，叮囑你們不要倒轉來拿。' } : g.k === 'shard' ? { n: `${shIcon(g.id)}一塊「${H.MOTIFS[g.id].n}」的碎片`, d: E.shardsOf(st).length >= H.SHARD_MAX && !g.sold ? '已經有兩塊了。' : '集齊兩塊，可以在分岔口走進另一個故事。', x: `拿近一點，便感覺到${H.MOTIFS[g.id].hint}。` } : (g.k === 'equip' ? C.EQUIP : C.RELICS)[g.id]; return `<button data-a="buy" data-v="${i}" ${g.sold || st.ink < g.cost || (g.k === 'shard' && E.shardsOf(st).length >= H.SHARD_MAX) || (g.k === 'word' && ((st.words || []).length >= W.BAG_MAX || st.words.includes(g.id))) ? 'disabled' : ''}><b>${x.n}</b><span class="pc">${g.sold ? `${esc(g.sold)}已買` : `${g.cost} 滴`}</span><small class="dim" style="grid-column:1/-1">${g.k === 'equip' ? `${x.sk ? `武器，自己使用。技能「${C.SKILLS[x.sk].n}」：${C.SKILLS[x.sk].d}` : `裝備在自己身上（${C.SLOTS[x.k]}）。`}` : g.k === 'relic' ? '全隊共用。' : ''}${x.d}</small><small class="dim" style="grid-column:1/-1"><em>${x.x}</em></small></button>`; }).join('')}</div>` + (nd.goods.some(g => g.k === 'shard') ? shHelp : '') + (nd.goods.some(g => g.k === 'shard' && g.sold) && E.shardsOf(st).length >= H.SHARD_MAX ? fullNote() : '') + readyBtn('離開攤檔');
}
function endView() {
  const nd = st.node, z = st.stats;
  return `<h2>${nd.win ? `結局：${esc(nd.n)}` : '未完'}</h2>` + para(nd.win ? (nd.fell ? `你們倒在${E.draftName(nd.deep)}，倒在沒有頁碼的地方。不過，結局早已寫下，沒有人可以把它擦掉。` : '書合上了。有人在書脊旁邊，輕輕放下一枚書籤。') : '墨水在這裡斷了。系統沒有替這次冒險寫下結局，只在頁邊留了一行小字：「待續？」') + (nd.win && !nd.fell && st.players.some(p => p.id === C.HG.id) ? `<div class="say">${av(C.HG)}<div>「結束了呢，」迴觀沒有跟着你們走，「我再留一會。說不定，最後一頁會有我的名字。」</div></div>` : '') +
    `<ul class="fx"><li>走到${st.layer ? E.draftName(st.layer) : '序章'}，經過 ${st.seen.length} 個故事${z.leaps ? `，走進縫裡 ${z.leaps} 次` : ''}</li><li>修補 ${st.tend.m} 次，改寫 ${st.tend.r} 次</li><li>擲骰 ${z.rolls} 次，成功 ${z.ok} 次，大成功 ${z.crit} 次，大失敗 ${z.fumble} 次</li><li>戰鬥 ${z.fights} 場</li></ul><div class="row">${st.host === net.uid ? '<button class="go" data-a="again">再來一局</button>' : '<span>等待房主再開一局，或</span>'}<button data-a="leave">回到首頁</button></div>`;
}
function logView() {
  let L = -1; return st.log.slice().reverse().map(e => `${e.L !== L ? `<h4>${(L = e.L) ? E.draftName(L) : '序章'}</h4>` : ''}<div class="lg"><b>${esc(e.h)}</b>${e.c ? `<br>${esc(e.c)}` : ''}${e.r ? `<br><span class="red">${esc(e.r)}</span>` : ''}${e.f ? `<br><span class="dim">${e.f.map(esc).join('，')}</span>` : ''}</div>`).join('');
}
function side() {
  const now = st.phase === 'combat' && (onStage()[0] || {}).id;
  return `<div class="party"><h3>隊伍</h3>${st.players.map(p => { const g = Object.keys(C.SLOTS).filter(k => p[k]).map(k => [C.SLOTS[k], C.EQUIP[p[k]]]); return `<details class="pl ${p.down ? 'down' : ''}${st.phase === 'combat' && now === p.id ? ' now' : ''}" data-p="${esc(p.id)}" ${openPl === p.id ? 'open' : ''}><summary>${av(p)}<div><b>${esc(p.name)}</b> <small class="dim">${p.down ? '殘頁' : p.away ? '離線，系統代行' : ''}</small></div><div style="grid-column:1/-1">${bar('生命', p.hp, E.maxHp(st, p), '')}${bar('自我', p.self, E.maxSelf(st, p), 'self')}</div></summary>${okImg(imgOf(p)) ? `<img class="big" src="${imgOf(p)}" alt="${esc(p.name)}的樣子">` : ''}${p.bio || p.id === C.HG.id ? `<div class="sm bio">${esc(p.bio || C.HG.intro)}</div>` : ''}${p.mis ? `<div class="sm"><b class="red">故事記錯了</b>　${esc(p.mis)}</div>` : ''}${statRow(k => E.statOf(st, p, k))}<small class="dim">${C.TRAITS[p.trait].n}：${C.TRAITS[p.trait].d}<br>速度 ${E.speedOf(st, p)}<br>技能：${E.skillsOf(p).map(k => C.SKILLS[k].n).join('、')}</small>${p.hand ? '' : `<div class="sm it">武器　<b>${E.weaponSkill(p) ? '赤手空拳' : '沒有'}</b></div>`}${g.map(([n, e]) => `<div class="sm it">${n}　<b>${e.n}</b>　${e.d}<br><em class="dim">${e.x}</em></div>`).join('')}</details>`; }).join('')}</div>
  <details class="pl" data-p="bag" ${openPl === 'bag' ? 'open' : ''}><summary style="display:block"><b>墨滴 ${st.ink}　異物 ${st.relics.length}</b>${st.layer ? `<div class="bagrow"><b>字囊</b>${bag() || '<small class="dim">空的</small>'}</div>` : ''}</summary>${st.relics.map(id => `<div class="sm it"><b>${C.RELICS[id].n}</b>　${C.RELICS[id].d}<br><em class="dim">${C.RELICS[id].x}</em></div>`).join('') || '<small class="dim">還沒有異物。</small>'}</details>
  <details class="pl" data-p="log" ${openPl === 'log' ? 'open' : ''}><summary style="display:block"><b>紀錄</b></summary><div class="sm">${logView()}</div></details>`;
}
function game() {
  const nd = st.node, pic = nd.boss && C.BOSSES[nd.boss] ? nd.boss : nd.boss === true ? nd.id : nd.type === 'boss' ? st.boss : st.layer ? st.story : nd.type === 'open' ? 'sky' : 'blank', bossy = !!C.BOSSES[pic], out = ['cross', 'end'].includes(nd.type) || (nd.type === 'door' && st.endless);
  const f = { vote: voteView, combat: combatView, result: resultView, pick: pickView, shop: shopView, end: endView }[st.phase];
  // 迴觀在場的場面放立繪：序章、營火、口供不一、離別。沒有圖檔時不受影響
  const with_ = st.players.some(p => p.id === C.HG.id && !p.down), intro = !st.layer && !out && nd.type !== 'open', mood = intro ? (nd.type === 'prologue' && nd.k === 0 ? 'calm' : 'smile') : !with_ ? '' : nd.type === 'rest' ? 'smile' : (nd.view && nd.shown[C.HG.id]) || (nd.type === 'end' && nd.win && !nd.fell) ? 'odd' : '';
  const fight = st.phase === 'combat', stage = f(), cs = cast(mood, fight && (onStage()[0] || {}).id), oc = cs || (mood ? portrait(C.HG.id, mood) : '');
  return { cast: !!cs, fight, pic: art(out ? 'void' : oc && intro ? 'sky' : pic, bossy || out ? null : st.mut, st.cors), over: oc + (fight ? plate() : ''), stage, side: side() };
}

/* ---------- 畫面更新 ---------- */
// 同一帳號在另一處接手了這個座位：這一處停下，隨時可以改回來
const takenView = () => `<div class="wrap"><header class="top">${TITLE}</header><h1 style="margin-top:32px">已在另一處開啟</h1><p style="margin-top:14px">${net.solo ? '你在另一個分頁打開了單人冒險，所以這一頁停下來了。進度沒有遺失。' : '同一個帳號在另一個分頁或另一部裝置進入了這個房間，所以這一頁停下來了。你仍然在隊伍裡，進度沒有遺失。'}</p><div class="row"><button class="go" data-a="here">改回在這裡玩</button><button class="q" data-a="aside">回到首頁</button></div></div>`;
function render() {
  if (view === 'room' && net && net.taken) { app.innerHTML = takenView(); return; }
  if (view === 'room' && st && st.phase !== 'lobby') {
    if (!$('.game')) app.innerHTML = `<div class="wrap"><header class="top">${TITLE}<span class="sm" id="net"></span>${net.solo ? '' : `<span class="sm">房號 ${esc(st.code)}</span>`}<button class="q" data-a="ask">離開</button></header><div class="game"><div class="pic"><div class="bg"></div><div class="over"></div></div><main class="stage"></main><aside class="side"><div id="side"></div>${chatBox()}</aside></div></div>`;
    const g = game(), sg = $('.stage'), pic = $('.pic'); for (const [e, x] of [[pic.children[0], g.pic], [pic.children[1], g.over]]) if (e.was !== x) { e.innerHTML = x; e.was = x; } pic.classList.toggle('cast', g.cast); $('.game').classList.toggle('fight', g.fight); $('.game').style.setProperty('--n', st.players.length); $('.game').classList.toggle('crowd', st.players.length > 2);
    const fid = document.activeElement && sg.contains(document.activeElement) ? document.activeElement.dataset : null, fk = fid && fid.a && `[data-a="${fid.a}"]${fid.v ? `[data-v="${fid.v}"]` : ''}`;
    sg.innerHTML = g.stage; $('#side').innerHTML = g.side;
    if (st.pid !== lastPid) { sg.classList.remove('new'); void sg.offsetWidth; sg.classList.add('new'); if (scrollY > 120) scrollTo(0, 0); lastPid = st.pid; dice(); ink(); } else if (fk) $(`.stage ${fk}`)?.focus();
    clock(); netLine(); return;
  }
  const act = document.activeElement?.id, say = $('#say')?.value;
  app.innerHTML = view === 'room' ? (st ? lobby() : '<div class="wrap"><p style="padding-top:40px">正在連接房間……</p></div>') : { home, chars, edit: editor, book }[view]();
  if (say) $('#say') && ($('#say').value = say); if (act) document.getElementById(act)?.focus(); scrollChat();
}
// 墨跡由濃變淡：只在翻到這一頁或換字時播一次，別人投票時不重播
function ink() { $('.stage .wet')?.classList.add('fresh'); }
function dice() { const d = $('#die'); if (!d || shownRoll === st.pid || matchMedia('(prefers-reduced-motion:reduce)').matches) return; shownRoll = st.pid; const r = st.node.roll.r; let n = 0; const t = setInterval(() => { const e = $('#die'); if (!e || ++n > 9) { clearInterval(t); if (e) e.textContent = r; } else e.textContent = 1 + Math.floor(Math.random() * 100); }, 55); }
function clock() { const e = $('#clock'); if (!e || !st) return; e.textContent = st.deadline ? `剩餘 ${Math.max(0, Math.ceil((st.deadline - net.now()) / 1000))} 秒` : ''; }
function netLine() { const e = $('#net'); if (e) { e.textContent = online ? '' : '連線中斷，正在重新連接'; e.className = 'sm red'; } }
function scrollChat() { const e = $('#chat'); if (e) e.scrollTop = e.scrollHeight; }
setInterval(clock, 500);
onMissing(() => render());
function go(v) { view = v; render(); notice(); scrollTo(0, 0); }

/* ---------- 更新提示 ---------- */
// 有新版本時蓋滿整個畫面；選「稍後」或正在捏角色（未儲存的內容會消失）時，改為頂部的紅色大橫條
function notice() {
  const e = $('#update'), u = Up.latest; if (!u) return; const bar = Up.later || view === 'edit';
  const keepTxt = view === 'edit' ? '請先儲存角色，再重新載入。' : view === 'room' && net ? (net.solo ? '進度已經保存，回來後按「繼續上次冒險」。' : `回來後按「加入」便可返回房間${st ? ' ' + esc(st.code) : ''}。請全隊一起更新。`) : '角色和收藏都會保留。';
  e.hidden = false; e.className = bar ? 'bar-up' : 'full-up';
  e.innerHTML = bar ? `<b>遊戲更新了！</b><span>${keepTxt}</span>${view === 'edit' ? '' : '<button data-a="update">立即更新</button>'}`
    : `<div role="alertdialog" aria-modal="true" aria-labelledby="up-t"><h2 id="up-t">遊戲<br>更新了！</h2><p>你正在玩舊版 ${VERSION}${u.v && u.v !== VERSION ? `，最新是 ${esc(u.v)}` : ''}。<br>電腦請按 <b>F5</b>，手機請按下面的大按鈕。</p><button class="big-up" data-a="update">立即更新</button><p class="sm">${keepTxt}<br>更新後仍看到這個畫面，請等一分鐘再試。</p><button class="q" data-a="later">稍後再更新</button></div>`;
  if (!bar) e.querySelector('.big-up').focus();
}

/* ---------- 進出房間 ---------- */
function onState(s) {
  if (st && s.v < st.v) return; const was = st; st = s;
  if (was && was.phase === 'end' && s.phase === 'lobby') app.innerHTML = '';
  if (s.phase !== 'lobby') { const n = s.notes.filter(i => !meta.notes.includes(i)); if (n.length) { meta.notes.push(...n); saveMeta(); } }
  const mp = s.players.find(p => net && p.id === net.uid), got = [...s.relics, ...(mp ? Object.keys(C.SLOTS).map(k => mp[k]).filter(Boolean) : [])].filter(i => !meta.items.includes(i)); if (got.length) { meta.items.push(...got); saveMeta(); }
  const kp = (s.keeps || []).filter(k => !meta.keeps.includes(k) && H.ERRAND_KEEPS.some(x => x.id === k)); if (mp && kp.length) { meta.keeps.push(...new Set(kp)); saveMeta(); }
  if (mp && mp.q && s.phase !== 'lobby') {
    const k = mp.q.e !== undefined ? Q.taleOf(mp).y + mp.q.e : null, c = curChar(); if (k && !meta.keeps.includes(k)) { meta.keeps.push(k); saveMeta(); }
    if (s.node && s.node.type === 'open' && c && c.id === mp.cid && openedAt !== s.born) { openedAt = s.born; if (unseen()) meta.opened.push(openKey(c)); meta.ops = [...meta.ops, mp.q.o].slice(-5); saveMeta(); }
  }
  if (s.phase === 'end' && recorded !== s.born && !(meta.last === s.born)) { recorded = s.born; meta.last = s.born; meta.runs++; meta.best = Math.max(meta.best, s.layer); if (s.players.some(p => p.id === C.HG.id)) meta.hg++; if (s.node.win) { meta.wins++; if (!meta.ends.includes(s.node.n)) meta.ends.push(s.node.n); } saveMeta(); }
  // 在大廳短暫離線太久而被移除的人，重新連上時自動回到房間
  if (net && s.phase !== 'lobby' && s.done && mp) keepEdits(s.done);
  if (joined && net && !net.taken && s.phase === 'lobby' && !me_()) { const n = net, c = curChar(); n.dispatch({ type: 'join', char: charFor(c) }).then(ok => ok && n.joined(small(imgs[c.id]), S.outgoing(S.standOf(c.id)))).catch(() => {}); }
  if (view === 'room') render();
}
// 還沒有角色便想出發：先去捏角色，記住原本想做的事，儲存之後接着做
let want = null;
function needChar(t, f) { if (curChar()) return true; want = { t, f }; edit(newChar()); return false; }
function reset() { joined = false; st = null; lastPid = -1; chat = []; openPl = null; app.innerHTML = ''; }
function solo(resume) { if (resume) for (const p of resume.players) if (p.id === 'me') p.known = E.fitNotes(meta.notes); reset(); view = 'room'; net = soloNet(onState, resume, !meta.runs, resume ? true : unseen()); const c = curChar(); if (!resume) net.dispatch({ type: 'join', char: charFor(c) }); render(); }
async function enter(code) {
  reset(); view = 'room'; render(); const c = curChar();
  try {
    net = await Fire.openRoom(code, { state: onState, present: p => { present = p; }, online: x => { online = x; netLine(); }, avatars: () => view === 'room' && st && render(), clearChat: () => { chat = []; }, gone: () => { toast('房間已經關閉。'); quit(true); }, chat: m => { chat.push(m); if (chat.length > 80) chat.shift(); const e = $('#chat'); if (e) { e.innerHTML = chatLines(); scrollChat(); } } });
    const ok = await net.dispatch({ type: 'join', char: charFor(c) });
    if (!ok && !me_()) { const why = st && st.phase !== 'lobby' ? '這個房間的冒險已經開始。' : '這個房間已經滿了。'; const n = net; net = null; go('home'); await n.leave(); throw new Error(why); }
    joined = true; await S.ready(c.id); await net.joined(small(imgs[c.id]), S.outgoing(S.standOf(c.id)));
    try { localStorage.setItem('slop.room', code); history.replaceState(null, '', `?room=${code}`); } catch { /* 不影響遊玩 */ }
  } catch (e) { if (!net) { reset(); go('home'); } throw e; }
}
async function quit(gone) { const n = net; net = null; reset(); try { localStorage.removeItem('slop.room'); if (!globalThis.claude) history.replaceState(null, '', location.pathname); } catch { /* 不影響遊玩 */ } go('home'); if (n && !gone) await n.leave(); }

/* ---------- 對話框 ---------- */
const modal = h => { const m = $('#modal'); m.innerHTML = h ? `<div role="dialog" aria-modal="true">${h}</div>` : ''; m.hidden = !h; m.querySelector('button,textarea')?.focus(); };
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') modal(''); });
addEventListener('keydown', e => { if (e.key === 'Escape') modal(''); });

/* ---------- 操作 ---------- */
// 玩家親手選過的項目，不再用其他版本留下的原值蓋過
const chose = k => { if (draft.later) delete draft.later[k]; };
const act = {
  here: () => guard(async () => { const c = curChar(); if (!await net.claim() && !(await net.dispatch({ type: 'join', char: charFor(c) }) && await net.claim())) toast('暫時未能接手，請再試一次。'); else lastPid = -1; render(); }), aside: () => { quit().catch(() => {}); },
  reload: () => location.reload(), home: () => go('home'), back: () => { want = null; go(meta.chars.length ? 'chars' : 'home'); }, chars: () => { want = null; if (!meta.chars.length) edit(newChar()); else go('chars'); }, book: () => go('book'),
  new: () => edit(newChar()), edit: v => edit({ ...meta.chars.find(c => c.id === v), img: imgs[v] || '' }), use: v => { meta.cur = v; saveMeta(); render(); },
  del: v => { const c = meta.chars.find(x => x.id === v); modal(`<h2>刪除${esc(c.name)}？</h2><p style="margin-top:12px">刪除後無法復原。</p><div class="row"><button class="go" data-a="delyes" data-v="${esc(v)}">刪除</button><button data-a="close">取消</button></div>`); },
  delyes: v => { meta.chars = meta.chars.filter(c => c.id !== v); meta.gone.push(v); setImg(v, ''); S.setStand(v, null); if (meta.cur === v) meta.cur = null; saveMeta(); modal(''); render(); }, close: () => modal(''),
  skill: v => { draft.skill = v; chose('skill'); keep(); }, how: () => modal(HOW), shards: () => modal(SHARDS), tab: v => { tab = v; keep(); },
  color: v => { draft.color = +v; keep(); }, trait: v => { draft.trait = v; chose('trait'); keep(); }, persona: v => { draft.persona = v; chose('persona'); keep(); }, noimg: () => { draft.img = ''; keep(); },
  gmood: v => { dsMood = v; keep(); }, nog: v => { dsNew = true; if (v === 'calm') ds = null; else { ds = { ...ds, pics: { ...ds.pics } }; delete ds.pics[v]; } keep(); },
  more: v => { if (left() >= 5 && draft.stats[v] < E.STAT_MAX) draft.stats[v] += 5; keep(); }, less: v => { if (draft.stats[v] > E.STAT_MIN) draft.stats[v] = Math.max(E.STAT_MIN, draft.stats[v] - 5); keep(); },
  ...Object.fromEntries([['look', v => lookAct.toggle(draft.look, v)], ['lookoff', v => lookAct.off(draft.look, v)], ['lookown', v => lookAct.own(draft.look, v, $('#k-' + v).value)], ['lookdice', () => lookAct.dice()], ['looknone', () => ({ look: {} })]].map(([k, f]) => [k, v => { const r = f(v); draft.look = r.look; keep(); if (r.full) toast('特徵最多選三項，請先取消其中一項。'); }])),
  world: v => { draft.tale.w = v; chose('w'); keep(); }, reason: v => { draft.tale.y = v; chose('y'); keep(); }, small: v => { draft.tale.s = v !== 'off'; if (v !== 'off') smallOwn = v === 'own'; keep(); if (v === 'own') $('#t-m')?.focus(); }, kind: v => { draft.tale.k = draft.tale.k === v ? '' : v; keep(); }, dear: () => { dearOpen = true; keep(); $('#t-i')?.focus(); },
  preset: v => { draft.stats = { ...E.PRESETS[+v].st }; keep(); }, zero: () => { for (const k of K) draft.stats[k] = E.STAT_MIN; keep(); },
  addline: v => { const a = draft.lines[v] && draft.lines[v].length ? draft.lines[v] : ['']; if (a.length < E.LINE_MAX) a.push(''); draft.lines[v] = a; keep(); $(`#l-${v}-${a.length - 1}`)?.focus(); },
  update: () => { const u = new URL(location.href); u.searchParams.set('u', Date.now().toString(36)); location.replace(u); }, later: () => { Up.snooze(); notice(); },
  savechar: () => { draft.name = draft.name.trim(); if (!draft.name) return toast('請先替角色取一個名字。'); if (left() >= 5) return modal(`<h2>還有 ${left()} 點未分配</h2><p style="margin-top:12px">沒有分配的點數不會保留到冒險裡，角色會比較吃虧。</p><div class="row"><button class="go" data-a="close">返回分配</button><button data-a="saveyes">照樣儲存</button></div>`); act.saveyes(); },
  saveyes: () => { modal(''); draft.t = Date.now(); if (!setImg(draft.id, draft.img)) toast('圖片太大，這部裝置未能保存。'); delete draft.img; if (dsNew) S.setStand(draft.id, ds).then(ok => { if (!ok) toast('這部裝置未能保存立繪，關閉這一頁後便會消失。'); }); if (!smallOwn) draft.tale.m = ''; draft.look = fitLook(draft.look); draft.lines = E.fitLines(draft.lines); draft.facts = E.fitFacts(draft.facts); draft.tale = Q.fitTale(draft.tale); const i = meta.chars.findIndex(c => c.id === draft.id); if (i >= 0) meta.chars[i] = draft; else meta.chars.push(draft); meta.cur = draft.id; saveMeta(); const w = want; want = null; go(!w && meta.chars.length > 1 ? 'chars' : 'home'); if (w) w.f(); },
  io: () => modal(`<h2>備份與還原</h2><p style="margin-top:12px">複製這段文字並收好。日後貼回來，便可還原角色與收藏。立繪太大，不包括在內，請自己保留原圖。</p><textarea id="io" rows="7">${esc(JSON.stringify({ ...meta, imgs }))}</textarea><div class="row" style="margin-top:12px"><button data-a="iocopy">複製</button><button class="go" data-a="ioload">用框內文字還原</button><button class="q" data-a="close">關閉</button></div>`),
  iocopy: async () => { try { await navigator.clipboard.writeText($('#io').value); toast('已複製。'); } catch { $('#io').select(); toast('請按 Ctrl+C 或長按複製。'); } },
  ioload: () => { try { const d = JSON.parse($('#io').value); if (!Array.isArray(d.chars)) throw 0; d.chars = d.chars.map(fixChar).filter(Boolean); d.gone = []; for (const c of d.chars) if (d.imgs && okImg(d.imgs[c.id])) setImg(c.id, d.imgs[c.id]); delete d.imgs; meta.gone = meta.gone.filter(g => !d.chars.some(c => c.id === g)); merge(d); saveMeta(); modal(''); render(); toast('已還原。'); } catch { toast('這段文字不完整，無法還原。'); } },
  solo: () => { if (needChar('開始單人冒險', () => act.solo())) { if (soloSave()) modal('<h2>放棄上次的冒險？</h2><p style="margin-top:12px">開始新冒險，會覆蓋未完成的進度。</p><div class="row"><button class="go" data-a="soloyes">開始新冒險</button><button data-a="close">取消</button></div>'); else solo(); } }, soloyes: () => { modal(''); solo(); }, resume: () => solo(soloSave()),
  host: () => needChar('開房', () => act.host()) && guard(async () => enter(await Fire.createRoom(!meta.runs, unseen()))),
  in: () => guard(async () => { const u = await Fire.googleIn(); await signedIn(u); toast('已登入。角色與收藏會跟着帳號走。'); }),
  out: () => guard(async () => { await Fire.cloudSave(me.uid, meta, join); await Fire.googleOut(); wipe(); render(); toast('已登出。'); }),
  set: (v, d) => send({ type: 'settings', set: { [d.k]: +v } }), start: () => send({ type: 'start' }),
  copy: async () => { const u = `${location.origin}${location.pathname}?room=${st.code}`; try { await navigator.clipboard.writeText(u); toast('邀請連結已複製。'); } catch { toast(`房號：${st.code}`); } },
  ask: () => modal(`<h2>離開冒險？</h2><p style="margin-top:12px">${net.solo ? '進度已經保存，可以在首頁繼續。' : '你離開後，角色會由系統代行。用同一部裝置再輸入房號，便可以回來。'}</p><div class="row"><button class="go" data-a="leave">離開</button><button data-a="close">留下</button></div>`), leave: () => { modal(''); quit().catch(() => {}); },
  wet: () => { const v = edNow(); if (v.open && !v.w) v.open = false; else v.open = true; keep(); }, try: v => { edNow().w = v; keep(); ink(); $('.edit')?.scrollIntoView({ block: 'nearest' }); }, unwet: () => { ed = { pid: st.pid, open: false, w: null }; keep(); $('.wet')?.focus(); },
  rewrite: () => { const w = edNow().w; if (w) send({ type: 'word', w, pid: st.pid }); }, agree: () => act.rewrite(),
  vote: v => send({ type: 'vote', i: +v, pid: st.pid }), aim: v => { aim = { ...aim, k: v }; keep(); }, act: v => send({ type: 'act', act: v, pid: st.pid }), pick: v => send({ type: 'pick', i: +v, pid: st.pid }), buy: v => send({ type: 'buy', i: +v, pid: st.pid }), ready: () => send({ type: 'ready', pid: st.pid }), show: () => send({ type: 'show', pid: st.pid }), showhg: () => send({ type: 'show', who: C.HG.id, pid: st.pid }), again: () => send({ type: 'again' })
};
function keep() { const y = scrollY; render(); scrollTo(0, y); }
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) act[b.dataset.a]?.(b.dataset.v, b.dataset); });
document.addEventListener('toggle', e => { const d = e.target; keepOpen(e); if (d.id === 'lines') linesOpen = d.open; if (d.dataset?.p) { if (d.open) openPl = d.dataset.p; else if (openPl === d.dataset.p) openPl = null; } }, true);
document.addEventListener('input', e => { const d = e.target.dataset, v = e.target.value;
  if (e.target.id === 'g-at' && ds) { const c = draft, at = +v; ds = { ...ds, at }; dsNew = true; S.head(ds.pics.calm, at).then(x => { if (draft === c && ds && ds.at === at) { c.img = x; $('#headav').innerHTML = av({ ...c, name: c.name || '？' }); } }).catch(() => {}); }
  if (d.fact) draft.facts[+d.fact] = v;
  if (d.d) draft[d.d] = v; if (d.t) draft.tale[d.t] = v; if (d.l) { const a = draft.lines[d.l] || (draft.lines[d.l] = ['']); a[+d.i] = v; }
  if (d.s) { const room = left() + draft.stats[d.s], x = Math.min(+v, Math.floor(room / 5) * 5); draft.stats[d.s] = x; e.target.value = x; $(`#v-${d.s}`).textContent = x; $('#left').textContent = `還有 ${left()} 點`; $('#pd').textContent = presetText(); document.querySelectorAll('[data-a=preset]').forEach((b, i) => b.classList.toggle('on', same(E.PRESETS[i]))); for (const k of K) { $(`#m-${k}`).disabled = draft.stats[k] <= E.STAT_MIN; $(`#p-${k}`).disabled = draft.stats[k] >= E.STAT_MAX || left() < 5; } } });
document.addEventListener('change', e => { const t = e.target; if (t.dataset.set) send({ type: 'settings', set: { [t.dataset.set]: t.checked } });
  if (t.id === 'g-edge') { ds = { ...ds, edge: t.checked }; dsNew = true; keep(); }
  if (t.dataset.g && t.files[0]) { const k = t.dataset.g, d = draft; toast('正在處理圖片……'); S.pack(t.files[0]).then(async p => { if (view !== 'edit' || draft !== d || (k !== 'calm' && !ds)) return; ds = ds ? { ...ds, pics: { ...ds.pics, [k]: p } } : { pics: { [k]: p }, edge: true, at: 0 }; dsNew = true; dsMood = k; if (k === 'calm') { ds.at = S.headAt(p); d.img = await S.head(p, ds.at); } toast(''); keep(); }).catch(() => toast('這個檔案打不開，或者整張都是透明的，請換一張圖片。')); }
  if (t.id === 'c-img' && t.files[0]) { const u = URL.createObjectURL(t.files[0]), im = new Image(); im.onload = () => { const c = document.createElement('canvas'), n = 256, k = Math.min(im.width, im.height); c.width = c.height = n; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.drawImage(im, (im.width - k) / 2, 0, k, k, 0, 0, n, n); let q = 0.86; do { draft.img = c.toDataURL('image/jpeg', q); q -= 0.1; } while (draft.img.length > 30000 && q > 0.1); URL.revokeObjectURL(u); keep(); }; im.onerror = () => toast('這個檔案打不開，請換一張圖片。'); im.src = u; } });
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target.dataset.f;
  if (f === 'chat') { const i = $('#say'), x = i.value.trim(); if (x) { i.value = ''; net.chat(me_()?.name || '？', x).catch(() => toast('訊息未能送出。')); } }
  if (f === 'join') { const c = $('#roomcode').value.trim().toUpperCase(); if (!/^[A-HJ-NP-Z2-9]{5}$/.test(c)) return toast('房號是五個英文字母或數字，沒有 I、O、0 和 1。'); if (needChar(`加入房間 ${c}`, () => guard(() => enter(c)))) guard(() => enter(c)); } });

addEventListener('error', e => { if (!e.message || /ResizeObserver/.test(e.message)) return; modal(`<h2>這一頁印壞了</h2><p style="margin-top:12px">進度已經保存。請把這個畫面截圖，再重新載入。</p><p class="sm">${VERSION}　${esc(e.message)}　${e.lineno}:${e.colno}</p><button class="go" data-a="reload">重新載入</button>`); });

/* ---------- 啟動 ---------- */
try { const u = new URL(location.href); if (u.searchParams.has('u')) { u.searchParams.delete('u'); history.replaceState(null, '', u); } } catch { /* 不影響遊玩 */ }
watchText(() => [C.HG.name, ...(st ? st.players.map(p => p.name) : []), ...meta.chars.map(c => c.name), draft && draft.name]);
Up.watch(notice); follow(() => { if (view === 'home' || view === 'chars' || view === 'book') render(); });
async function signedIn(u) { me = u; if (u && !u.guest) { merge(await Fire.cloudLoad(u.uid)); useCloud(m => Fire.cloudSave(u.uid, m, join).catch(() => toast('雲端存檔未成功，稍後會再試。'))); merge(await Fire.cloudSave(u.uid, meta, join)); } if (view !== 'room' && view !== 'edit') render(); }
if (cfg) Fire.startFire(cfg, u => { if (!u || u.guest) { me = u; if (view === 'home') render(); } else if (!me || me.uid !== u.uid || me.guest) signedIn(u).catch(e => console.error(e)); });
render();
