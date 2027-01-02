import * as C from './content.js';
import * as E from './engine.js';
import { art, homeArt, foe } from './art.js'; import { HABITS } from './habits.js'; import { copied } from './hooks.js'; import { GUIDE } from './fight-text.js';
import { portrait, face, onMissing } from './portrait.js';
import * as S from './stand.js';
import { CAST, castOf } from './cast.js';
import { rolesView, MAX } from './roles.js';
import * as Up from './update.js';
import * as Q from './tales.js'; import { tasksOf, progress, leanOf, endAt } from './task.js'; import { HOW as DOIT } from './quest.js';
import * as W from './words.js';
import * as H from './shards.js';
import * as F from './feel.js';
import { M, MT_KEEPS, joinMt, fitMt, sheetText } from './multi.js';
import { P, CH, CH_N, MATE, fitPlot, maxPlot, PLOT_KEYS, REP_KEEP } from './plot.js';
import { T as RT, joinRe } from './replay.js';
import * as B from './book.js';
import * as D from './diary.js';
import * as A from './annals.js'; import { endItem, noteEnd } from './ends.js';
import { FEATS, award, flagsOf, featItem } from './feats.js';
import * as X2 from './crop.js';
import * as X from './fx.js';
import { readyView, swapView } from './ready.js';
import { BLANK, BLANK_UI, BLANK_NO, fitBlank, leftBlank } from './blank.js';
import { watchText } from './wrap.js';
import { soloText } from './alone.js';
import * as G from './gift.js'; import * as T from './shelf.js'; import { TEACH } from './wait.js';
import { RULE } from './acts.js'; import { UI as TU } from './tree.js';
import * as N2 from './confirm.js';
import { icon } from './icons.js'; import { setBox, setMove, setList, setItem, SETKEYS, SET_D } from './set-view.js'; import { setDone, setOf, setName } from './sets.js'; import { fillSlip, inSpeech } from './slip.js';
import { UI as GU } from './growth.js';
import * as Ta from './tally.js'; import { END_NOTES, END_KEYS, fitNt, joinNt, noteText } from './more.js'; import { BOLD, WORD_LORE, WORD_NONE } from './word-text.js';
import { LOOKS, lookText, fitLook } from './looks.js';
import { lookAct, pick, filterLooks } from './lookbox.js';
import { U, begin, snap, fillRest, editorView, left as left_, same, presetText, stName, SPINE, setReason } from './editor.js';
import * as Co from './codes.js'; import { clearAll, fillAll, undoAll, hasSafe } from './store.js'; import { meta, saveMeta, merge, join, follow, keepEdits, fixChar, useCloud, resetPlot, wipe, imgs, setImg } from './store.js';
import { soloNet, soloSave as savedSolo, soloDrop } from './net-solo.js';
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
function av(p, small) { const img = imgOf(p), cls = `av${small ? ' s' : ''}`, f = p.ai && face(p.id, cls); return f ? f : okImg(img) ? `<img class="av${small ? ' s' : ''}" src="${img}" alt="">` : `<span class="av c${p.color | 0}${small ? ' s' : ''}" aria-hidden="true">${esc([...(p.name || '?')][0])}</span>`; }
const bar = (n, v, m, c) => `<div class="bar ${c}">${n}<span><i style="width:${Math.max(0, Math.min(100, v / m * 100))}%"></i></span>${v}/${m}</div>`;
const statRow = f => `<div class="stats">${K.map(k => `<span>${C.STATS[k]}<b>${f(k)}</b></span>`).join('')}</div>`;
const small = x => (okImg(x) ? x : '');
const newChar = () => ({ id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: '', bio: '', facts: [], color: 1, stats: Object.fromEntries(K.map(k => [k, E.STAT_MIN])), trait: 'scribe', persona: 'calm', skill: 'read', lines: {}, tale: { ...Q.fitTale(), w: 'city' }, t: 0 });
const edit = c => { const id = c.id; ds = null; dsNew = false; dsMood = 'calm'; ds = S.standOf(id, () => { if (view === 'edit' && draft.id === id && !dsNew) { ds = S.standOf(id); keep(); } }); draft = structuredClone(c); draft.look = fitLook(draft.look); draft.lines = E.fitLines(draft.lines); draft.facts = [...(draft.facts || [])]; draft.tale = Q.fitTale(draft.tale); draft.stats = { ...T.statsOf(meta, draft) }; ptWas = JSON.stringify(draft.stats); begin(draft, meta.chars.some(x => x.id === id)); go('edit'); cutStart(); };
const curChar = () => meta.chars.find(c => c.id === meta.cur) || castOf(meta.cur) || meta.chars[0];
const me_ = () => st && net && st.players.find(p => p.id === net.uid);
const charFor = c => ({ cid: c.id, name: c.name, bio: c.bio, facts: c.facts, look: c.look, color: c.color, stats: T.statsOf(meta, c), trait: c.trait, persona: c.persona, skill: c.skill, lines: c.lines, known: meta.notes, ed: meta.edits, sk: meta.sk, tale: c.tale, op: meta.ops, co: meta.coda, va: meta.va, dr: meta.items.includes('~drip'), nx: meta.nx, lb: meta.lb, nt: fitNt(meta.nt), mt: fitMt(meta.mt), kn: fitPlot(meta.plot).d, ...B.carryOf(meta, c.id, !!(net && net.solo)), gw: T.gwFor(meta, c, !!(net && net.solo)) });
const TX = () => ({ esc, going: !!soloSave() }), dot = '<i class="dot" role="img" aria-label="有新的一節可以長"></i>';
let ptWas = ''; // 打開捏人頁時的配點。沒有改過便不寫回，因為重新分配樹時可能暫時少了點數
const DX = { esc, av: c => av(c), cast: castOf };
// 同一位角色、同一套來歷看過開場之後，預設略過
const openKey = c => `${c.id}:${c.tale.w}:${c.tale.y}`, unseen = () => !meta.opened.includes(openKey(curChar()));
async function guard(f) { if (busy) return; busy = true; try { await f(); } catch (e) { console.error(e); toast(e.code === 'auth/popup-closed-by-user' ? '登入視窗已關閉。' : e.code === 'auth/popup-blocked' ? '瀏覽器擋住了登入視窗，請允許彈出視窗後再試。' : e.code ? `連線出了問題（${e.code}）。` : e.message || '出了一點問題，請再試一次。'); } busy = false; }
// 正在進房時（登記座位、上傳頭像和立繪），畫面已經可以按：座位未登記好的先記住最後一下，登記好便送出；上傳圖片不擋着操作
let entering = false, early = null;
const send = a => { if (entering && busy) { if (joined && net) net.dispatch(a).catch(e => console.error(e)); else early = a; return; } return guard(async () => { if (net) await net.dispatch(a); }); };

/* ---------- 立繪 ---------- */
/* 頭像的取景：o 圖片來源、v 取景、k 正在用哪一種（stand 立繪、own 另外上傳）、own 另外上傳的一張 { c, x, y, s, off } */
let cu = { o: null, v: null, k: '', own: null, dirty: false }, cuT = 0;
const cutKinds = () => [...(ds ? ['stand'] : []), ...(cu.own ? ['own'] : [])];
// 換一個來源。only：只準備畫面，不改變現有的頭像
async function cutTo(k, only) {
  const d = draft, c = cu; c.k = k; c.o = null; if (!k) return keep(); try { const o = k === 'stand' ? await X2.ofStand(ds.pics.calm) : await X2.ofUrl(c.own.c); if (draft !== d || cu !== c || c.k !== k) return; c.o = o; c.v = X2.fit(o, k === 'stand' ? { x: ds.hx, y: ds.at, s: ds.hs } : c.own); } catch { return; } if (!only) cutSet(c.v); keep();
}
function cutSet(v) {
  cu.v = v; if (cu.k === 'stand') { ds = { ...ds, at: v.y, hx: v.x, hs: v.s }; dsNew = true; } else { cu.own = { c: cu.own.c, x: v.x, y: v.y, s: v.s }; cu.dirty = true; }
  X2.paint(cu.o, v); clearTimeout(cuT); cuT = setTimeout(cutOut, 120);
}
// 把取景變成頭像。畫面上的和隊友看到的是同一張
function cutOut() { clearTimeout(cuT); if (!cuT) return; cuT = 0; if (!cu.o || !draft) return; draft.img = X2.output(cu.o, cu.v); const e = $('#headav'); if (e) e.innerHTML = av({ ...draft, name: draft.name || '？' }); }
// 打開捏人頁：找出上次用的圖。沒有原圖的舊頭像，便用那張小圖本身
async function cutStart() {
  const d = draft, c = cu = { o: null, v: null, k: '', own: null, dirty: false }; cuT = 0; const [r] = await Promise.all([S.getAv(d.id), S.ready(d.id)]); if (draft !== d || cu !== c || c.k) return;
  if (r) c.own = r; else if (d.img && !ds) c.own = { c: d.img, x: 0, y: 0, s: X2.OUT }; const k = c.own && !c.own.off ? 'own' : ds ? 'stand' : ''; if (k) cutTo(k, true);
}
let ds = null, dsNew = false, dsMood = 'calm', flipping = false; // 正在編輯的一份立繪、有沒有改過、正在預覽哪一張
const GROUND = '<svg class="ground" viewBox="0 0 100 13" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4L24 0L47 4H53L80 .5L100 4V13H0z"/></svg>';
// 一位角色站在插圖裡。x 是左右位置，talk 是正在說話
const figure = (src, x, cls, alt, talk) => src ? `<img class="fig ${cls}${talk ? ' talk' : ''}" style="left:${x}%" src="${src}" alt="${esc(alt)}">` : '';
const card = (x, name, talk, cls = 'hg', many) => `<div class="fig blank ${cls}${many ? ' many' : ''}${talk ? ' talk' : ''}" style="left:${x}%"><span>${esc(name)}</span></div>`;
const standFig = (set, mood, x, name, talk) => { const [k, fx, cls] = S.pick(set.pics, mood); return figure(S.urlOf(set.pics[k], set.edge, () => { if (view === 'edit') keep(); else if (view === 'room' || view === 'chars') render(); }, fx), x, cls, `${name}，${S.moodName(mood)}`, talk); };
const moodOf = p => { const nd = st.node; if (p.down) return { down: 1 }; const m = { low: p.self < E.maxSelf(st, p) / 2, hurt: p.hp < E.maxHp(st, p) / 2 }; return m.low || m.hurt ? m : { happy: (nd.roll && nd.roll.k === 'crit' && nd.actor === p.id) || (nd.type === 'result' && nd.from === 'combat' && nd.say) || (nd.type === 'end' && nd.win) }; };
// 每人的位置，按同場人數分佈
const FIGHT = { 1: [79], 2: [79, 55], 3: [91, 72, 53], 4: [92, 76, 60, 44], 5: [93, 80.5, 68, 55.5, 43] }; // 戰鬥時全隊在右邊，敵人在左邊
const SPOTS = { 1: [50], 2: [27, 74], 3: [20, 50, 80], 4: [15, 38, 62, 85], 5: [14, 32, 50, 68, 86] };
// 有人放了立繪，全隊才會站出來；沒有立繪的人用寫着名字的素色卡。單人時玩家在左，迴觀在右
function cast(hgMood, now, lob) {
  const redraw = () => { if (view === 'room') render(); }, own = me_(), mine = own && S.standOf(own.cid, redraw), say = !lob && st.node.say && st.node.say.id;
  const list = [...st.players, ...(lob ? E.companions(st) : [])].filter(p => p.id !== C.HG.id || !p.down), sets = new Map(list.filter(p => !p.ai).map(p => [p.id, p === own ? mine : S.listOf(net.stands && net.stands[p.id])]));
  if (!lob && ![...sets.values()].some(Boolean)) return '';
  if (!lob && net.solo && !st.layer && st.node.type !== 'open' && !list.some(p => p.id === C.HG.id)) list.push({ ...C.HG });
  const at = now ? FIGHT[Math.min(5, list.length)] : SPOTS[Math.min(5, list.length)] || SPOTS[5], many = list.length > 2;
  return list.slice(0, 5).map((p, i) => {
    const talk = now ? now === p.id : say === p.id, x = at[i]; if (p.ai) { const f = portrait(p.id, hgMood || 'calm'); return f ? `<div class="fig${talk ? ' talk' : ''}" style="left:${x}%">${f}</div>` : card(x, p.name, talk, 'hg', many); }
    const set = sets.get(p.id), mood = lob ? {} : moodOf(p); if (!set) return card(x, p.name, talk, 'c' + (p.color | 0) + (p.down ? ' as-down' : ''), many);
    if (p === own) return standFig(set, mood, x, p.name, talk);
    const k = S.pick(set.pics, mood)[0], got = S.farPic(set.pics[k], () => net.getStand(p.id, k), redraw);
    return got ? standFig({ edge: set.edge, pics: { [k]: got, ...(k === 'calm' ? {} : { calm: got }) } }, mood, x, p.name, talk) : card(x, p.name, talk, 'c' + (p.color | 0), many);
  }).join('') + (now ? '' : GROUND);
}
function standBox() {
  const slot = k => { const p = ds && ds.pics[k], [n, d] = S.MOODS[k], off = k !== 'calm' && !ds; return `<div class="slot"><label class="${off ? 'off' : ''}">${p && S.urlOf(p, ds.edge, keep) ? `<img src="${S.urlOf(p, ds.edge)}" alt="">` : p ? '' : '<i aria-hidden="true"></i>'}<input type="file" id="g-${k}" data-g="${k}" accept="image/*" ${off ? 'disabled' : ''} aria-label="${n}立繪，${p ? '更換' : '選擇'}圖片"></label><b class="sm">${n}</b><small class="dim">${d}</small>${p ? `<button class="q sm" data-a="nog" data-v="${k}">${k === 'calm' ? '全部移除' : '移除'}</button>` : ''}</div>`; }, rest = Object.keys(S.MOODS).slice(1);
  return `<div class="standbox">${ds ? `<div class="chips" style="margin:10px 0" role="group" aria-label="預覽">${Object.entries(S.MOODS).map(([k, [n]]) => `<button data-a="gmood" data-v="${k}" class="${dsMood === k ? 'on' : ''}">${n}</button>`).join('')}</div>${ds.pics[dsMood] ? '' : '<p class="sm dim">這一張還沒有放，遊戲會用平常那張代替，並加上簡單的效果。</p>'}` : ''}
  <p class="sm">其餘四張想畫才畫，冒險時會按角色的狀態更換。</p>
  <div class="slots"><div class="first">${slot('calm')}<ul class="sm"><li>去底 PNG，直向 3:4，建議 1200×1600</li><li>臉畫在上半部，最底一成會被地面遮住</li><li>每張的站位要一樣</li><li>大圖會自動縮小</li></ul></div><div class="four">${rest.map(slot).join('')}</div></div>
  ${ds && ds.pics.calm.solid ? '<p class="sm red">平常這張圖沒有透明的部分，會顯示成一張長方形的卡。想只留下人物，請先去底，再存成 PNG。</p>' : ''}${ds ? `<label class="ck"><input type="checkbox" id="g-edge" ${ds.edge ? 'checked' : ''}>加上白色紙邊，像剪下來的紙人</label><p class="sm">戰鬥時角色站在右邊，面向左邊的敵人。</p><button data-a="gflip">左右反轉</button>` : ''}<small class="dim">立繪存在這部裝置，請自己保留原圖。多人時會傳給同房的隊友看，你離開或斷線便會刪除。</small></div>`;
}

/* ---------- 首頁 ---------- */
const TITLE = `<b class="brand">AI-slop-trpg<small>${VERSION}</small></b>`;
// 首頁的 AI 聲明以「角色資料只存在瀏覽器和 Firebase，從不送往 AI 服務」為前提。日後若有改動，必須一併修正那一句
let typed = new URLSearchParams(location.search).get('room') || ''; // 首頁重畫時保留已輸入的房號
let news = false; // 更新紀錄有沒有打開
const newsBox = () => (news ? `<div class="note" id="news"><h3>${VERSION}</h3><ul class="fx sm">${CHANGES[0].l.map(x => `<li>${x}</li>`).join('')}</ul>${CHANGES.length > 1 ? `<details><summary>以前的更新</summary>${CHANGES.slice(1).map(v => `<b class="sm">${v.v}</b><ul class="fx sm">${v.l.map(x => `<li>${x}</li>`).join('')}</ul>`).join('')}</details>` : ''}</div>` : '');
// 行記是攤開的書，收藏是裝着東西的箱
const ICO = {
  diary: '<svg viewBox="0 0 48 40" aria-hidden="true"><path fill="currentColor" d="M2 6 22 10V38L2 33zM46 6 26 10V38L46 33z"/><path fill="var(--red)" d="M32 2h8v18l-4-4-4 4z"/><path fill="var(--bg)" d="M6 14 18 16.500V19L6 16.500zM6 21 18 23.500V26L6 23.500z"/></svg>',
  book: '<svg viewBox="0 0 48 40" aria-hidden="true"><path fill="var(--red)" d="M24 1 34 12 24 23 14 12z"/><path fill="currentColor" d="M3 17H17L24 25 31 17H45V38H3zM5 7l7 7H5zM43 7v7H36z"/><path fill="var(--bg)" d="M20 29h8v4h-8z"/></svg>'
};
// 舊角色的配點換算一次，首頁說明一次。說明只存在這部裝置
const RC = 'slop.rc', rcGet = () => { try { const a = JSON.parse(localStorage.getItem(RC) || '[]'); return meta.chars.filter(c => Array.isArray(a) && a.includes(c.id)); } catch { return []; } }, rcSet = a => { try { localStorage.setItem(RC, JSON.stringify(a)); } catch { /* 不影響遊玩 */ } };
function recount() { if (!meta.chars.some(c => !c.pts)) return; const a = T.recount(meta); if (a.length) rcSet([...rcGet().map(c => c.id), ...a]); saveMeta(); }
const recountBox = () => { const a = rcGet(); return a.length ? `<section class="note"><p>${esc(TU.recount.replace('{名字}', () => a.map(c => c.name).join('、')))}</p><p class="sm dim">${TU.recountX}</p><div class="row"><button data-a="rcgo">看看${a.length > 1 ? `${esc(a[0].name)}的` : ''}能力</button><button class="q" data-a="rcok">知道了</button></div></section>` : ''; };
// 首頁的背景：每次打開，隨機用其中一個故事的場景
const newBg = () => A.TALES[Math.floor(Math.random() * A.TALES.length)]; let homeBg = newBg();
// 單人劇情走到哪裡：只列已經走到的，不提總數，也不提未到的
function soloAt() {
  const m = fitPlot(meta.plot), n = i => CH[i].n, a = [...CH.slice(0, Math.min(m.o, CH_N)).map(c => c.n), ...(m.d ? [P.DUEL.end.n] : []), ...CH.slice(CH_N, m.o).map(c => c.n), ...(m.sv ? [P.SEE.n] : []), ...(m.rp ? [P.REPORT.n] : [])]; if (!a.length) return '';
  const k = m.o > m.c ? CH[m.c].task : null; return `<div class="at1"><p><b>走到〈${esc(a[a.length - 1])}〉</b></p>${a.length > 1 ? `<details><summary>走過的</summary><p>${a.slice(0, -1).map(esc).join('、')}</p></details>` : ''}${k ? `<p class="sm"><b>${m.c < CH_N ? '和迴觀約好的事' : '約好的事'}：${esc(k.n)}</b><br>${esc(k.d)}</p>` : ''}</div>`;
}
function home() {
  const c = curChar(), save = soloSave();
  return `<div class="wrap home"><header class="top">${TITLE}<nav class="sys" aria-label="系統與帳號"><button class="q" data-a="news" aria-expanded="${news}">更新紀錄</button><button class="q" data-a="opt">設定</button>${cfg ? (me && !me.guest ? `<span class="who1">${esc(me.name || '已登入')}</span><button class="q" data-a="out">登出</button>` : `<button class="q" data-a="in"><span class="long">以 Google </span>登入</button>`) : ''}</nav></header>${newsBox()}
  <div class="folio hm"><div class="leaf"><div class="hold"><div class="pic">${homeArt(homeBg)}</div><div class="who"><h1>有一行空白，剛好放得下你。</h1><p>帶着你的角色，走進被寫壞了的童話與神話。</p><p>改掉一個字，故事便走向別處。只是別忘了，你為甚麼走進來。</p></div></div></div>${SPINE}<main class="page">
  <div class="mine2"><button data-a="diary" data-v="${c ? esc(c.id) : ''}" ${c ? '' : 'disabled'}>${ICO.diary}${c && T.bookDot(meta, c) ? dot : ''}<span><b>行記</b><small>${c ? '走過的路' : '捏了角色才有'}</small></span></button><button data-a="book">${ICO.book}${T.shelfDot(meta) ? dot : ''}<span><b>收藏</b><small>故事與紀念品</small></span></button></div>
  <div class="row me">${c ? `${av(c)}<div><b>${esc(c.name)}</b><small>${C.TRAITS[c.trait].n}　${C.PERSONAS[c.persona].n}</small></div>` : '<p>還沒有角色。先捏一個，才可以出發。</p>'}<button data-a="chars">${c ? '更換或編輯' : '捏一個角色'}</button></div>
  ${recountBox()}${D.homeNotes(meta, save ? B.runKey(save.born) : '', DX)}
  <p class="sm dim wideup">建議用平板或電腦，橫向遊玩，插圖和文字可以並排看。手機直向也可以玩到全部內容。</p>
  <div class="boxes"><section><h2>單人冒險</h2><p>你和迴觀一起上路，沒有時限，進度會自動保存。</p>${soloAt()}${save ? '<button class="go" data-a="resume">繼續上次冒險</button>' : ''}<button class="${save ? '' : 'go'}" data-a="solo">開始新冒險</button><small class="dim">關於這個地方來歷的內容，只會在單人出現。故事由第一局開始，分幾局慢慢展開。</small></section>
  <section><h2>多人冒險</h2><p>最多 4 位玩家，由一人開房，把房號告訴朋友。迴觀可以作為第五位同行，不佔名額。</p>${cfg ? `<button class="nx" data-a="host">開房</button><form class="row" data-f="join"><input class="grow" type="text" id="roomcode" aria-label="五位房號" placeholder="五位房號" maxlength="5" autocapitalize="characters" autocomplete="off" value="${esc(typed)}"><button>加入</button></form><small class="dim">${!me || me.guest ? '未登入便是訪客，系統會給你一個臨時帳號，並在建立 30 日後自動刪除。訪客的角色和收藏只存在這部裝置；想長期保存或換裝置遊玩，請以 Google 登入。' : '角色設定和收藏會跟着帳號走。頭像圖片不會，換裝置時要重新選一次。'}</small>` : '<p class="dim">這是試玩版，未接上連線服務，暫時只能單人遊玩。</p>'}</section></div>
  <p class="made sm">這裡大部分的文字和系統，都由 AI 生成。只有你親手創造的角色不是，也不會被送進 AI。</p></main></div></div>`;
}
/* ---------- 角色 ---------- */
function chars() {
  const redraw = () => { if (view === 'chars') render(); };
  return rolesView(meta.chars, CAST, { esc, cur: curChar(), img: c => (okImg(imgs[c.id]) ? imgs[c.id] : ''), trait: c => C.TRAITS[c.trait].n, persona: c => C.PERSONAS[c.persona].n, stats: c => statRow(k => T.statsOf(meta, c)[k]), stand: c => { const set = c.cast ? null : S.standOf(c.id, redraw); return set ? standFig(set, {}, 50, c.name) : ''; } });
}
const left = () => left_(draft, T.poolOf(meta, draft));
function editor() {
  const st = U.tab === 'stand', pic = art('candy') + (ds ? standFig(ds, st ? { [dsMood]: 1 } : {}, 50, draft.name || '角色') : card(50, '', false, 'c' + (draft.color | 0))) + GROUND;
  return editorView(draft, { esc, av, cut: cu.o ? X2.box(cutKinds(), cu.k) : '', want: want && want.t, pic, stand: st ? standBox() : '', pool: T.poolOf(meta, draft) });
}
const seeing = () => meta.chars.find(c => c.id === did) || castOf(did) || curChar(), whoBtn = () => { const n = meta.chars.filter(c => c.id !== seeing().id); return n.length ? `<button class="whob" data-a="who">看別的角色${n.some(c => T.bookDot(meta, c)) ? `<small class="red">有人還有一節可以長</small>` : ''}</button>` : ''; };
// 打開樹的分頁時，捲到現在可以長的一節；沒有的話，停在最後長好的一節
function toNode() { const e = $('.tree .can button') || [...document.querySelectorAll('.tree li.on')].pop(); if (e) { const li = e.closest('li'), y = li.getBoundingClientRect(); if (y.bottom > innerHeight - 20) scrollTo(0, Math.max(0, scrollY + y.top - innerHeight / 3)); } }
let tab = 'tales', sub = {}, dt = 'rec', did = null, news2 = false; // did：正在看誰的行記
const pageHas = i => typeof i === 'string' ? sheetHas(i) : Array.isArray(i) ? billHas(i) : meta.notes.includes(i), FOLD = { pages: [i => pageHow(i), '張'], gear: [() => GEAR_HOW, '件'], relics: [() => RELIC_HOW, '件'] };
// 收藏裡的散頁和與迴觀經過的事。重看不會改變進度
const LAST_KEEP = { id: 'p:end', n: P.DUEL.end.k, d: P.DUEL.end.d, how: '單人冒險中的某一個結局。' }, REP_LAST = { id: REP_KEEP, n: P.REPORT.k, d: P.REPORT.d };
const readPlot = () => maxPlot(meta.plot, meta.po); // 收藏顯示曾經讀過的，重置劇情也不會少
const sheetHas = id => id[1] === ':' ? (n => n.g.includes(id.slice(2)) || n.k.includes(id.slice(2)))(fitNt(meta.nt)) : id === 'r' ? !!readPlot().rp : (id === 's' || id === 'f' ? readPlot().sv > 0 : id[0] === 'c' ? readPlot().o : readPlot().pg) > +id.slice(1);
function sheet(id) {
  const i = +id.slice(1), c = curChar(), n = x => esc(x.replaceAll('{名字}', c ? c.name : '你').replaceAll('{來處}', () => (c ? Q.homeOf(c) : '')));
  if (id === 'r') return `<details><summary><b>${P.REPORT.n}</b></summary><p>${n(P.REPORT.x)}</p><p>${n(P.REPORT.end)}</p><p>${n(P.REPORT.gift)}</p><p class="marg">${n(P.REPORT.note)}</p></details>`;
  if (id === 'f') return `<details><summary><b>${P.FULL.n}</b></summary><p>${n(P.FULL.x)}</p></details>`; if (id === 's') return `<details><summary><b>${P.SEE.n}</b></summary><p>${n(P.SEE.x)}</p><p>${n(P.SEE.end)}</p><p class="marg">${n(P.SEE.note)}</p></details>`;
  if (id[0] === 'p') { const p = P.PAGES[i]; return `<details><summary><b>${p.n}</b></summary><p>${n(p.t)}</p><p>${n(p.h)}</p>${p.a ? `<p class="marg">${n(p.a)}</p>` : ''}</details>`; }
  const x = CH[i], m = readPlot(); return `<details><summary><b>${x.n}</b></summary><p>${n(x.x)}</p>${n(P.PACT[x.id].ask).split('\n\n').map(y => `<p>${y}</p>`).join('')}${m.e > i ? `<p>${n(x.end)}</p>` : `<p class="dim">約好的事「${x.task.n}」還未做完。${x.task.d}</p>`}${m.nt > i ? `<p class="marg">${n(x.note)}</p>` : ''}</details>`;
}
// 多人房的頁邊單據
const billHas = ([k, i]) => !!((fitMt(meta.mt)[k] >> i) & 1), bills = () => [['s', M.SHEETS], ...(fitMt(meta.mt).a ? [['a', M.AFTER]] : [])].flatMap(([k, a]) => a.map((_, i) => [k, i])); // 先顯示第一階段的總數，第二階段開始了才加入
const slips = () => { const n = fitNt(meta.nt); return [...Object.keys(END_NOTES).sort((a, b) => n.g.includes(b) - n.g.includes(a)), ...END_KEYS.map(q => q.k).filter(k => n.k.includes(k))].map(k => 'n:' + k); }, slipBox = k => esc(noteText(k).x).replaceAll('\n', '<br>');
const sheetRow = id => id[1] === ':' ? `<li><b>${esc(noteText(id.slice(2)).n)}</b><br>${slipBox(id.slice(2))}</li>` : `<li>${sheet(id)}</li>`;
// 收藏的小分類
const MYTH = ['perseus', 'maze', 'bird', 'sirens', 'skin', 'raksha'], FT = { 故事: ['end', 'ends', 'half', 'all', 'coda', 's1', 's2', 's3'], 改寫: ['edit', 'edits', 'twice', 'blank', 'leap', 'errand'], 角色: ['own', 'who', 'look', 'book'] };
const RSUB = r => (r.fx ? 'c' : r.dmg || r.soft || r.first || r.boss || r.lens ? 'f' : r.st || r.assist || r.reroll ? 'j' : 'l');
const SUBS = () => ({
  tales: [['f', '童話', k => !MYTH.includes(k)], ['m', '神話與志怪', k => MYTH.includes(k)]],
  feats: [...Object.entries(FT).map(([n, a]) => [n, n, f => a.includes(f.id)]), ['o', '冒險', f => !Object.values(FT).flat().includes(f.id)]],
  keeps: [...[...new Set(Q.KEEPS.map(k => Q.keepGroup(k.id)))].map(n => [n, n, k => Q.KEEPS.includes(k) && Q.keepGroup(k.id) === n]), ...Object.entries(H.MOTIFS).map(([m, x]) => ['e' + m, `${x.n}的託付`, k => H.ERRAND_KEEPS.includes(k) && (B.keepOf(k.id) || {}).to === m]), ['o', '其他', k => !Q.KEEPS.includes(k) && !H.ERRAND_KEEPS.includes(k)]],
  pages: [['n', '頁邊註', i => typeof i === 'number'], ['b', '單據', i => Array.isArray(i)], ['x', '字條', i => typeof i === 'string' && i[1] === ':'], ['c', '同行的紀錄', i => typeof i === 'string' && i[0] === 'c' && i[1] !== ':'], ['p', '散頁', i => typeof i === 'string' && i[0] !== 'c' && i[1] !== ':']],
  gear: Object.entries(C.SLOTS).map(([k, n]) => [k, n, id => C.EQUIP[id].k === k]),
  relics: [['c', '改變玩法', id => RSUB(C.RELICS[id]) === 'c'], ['j', '判定', id => RSUB(C.RELICS[id]) === 'j'], ['f', '戰鬥', id => RSUB(C.RELICS[id]) === 'f'], ['l', '恢復和其他', id => RSUB(C.RELICS[id]) === 'l']]
});
// 同款紀念品的代表：指定了的可以改回最新的一件
const repRow = id => { if (B.sameSort(meta, id).length < 2) return ''; const on = B.repOf(meta, id) === id, set = B.chosen(meta, id); return `<div class="repr"><small class="dim">${B.keepText(B.keepOf(id))}</small>${on && !set ? `<small class="red">${GU.rep}</small>` : `<button class="q sm" data-a="rep" data-v="${esc(id)}" aria-pressed="${on}">${on ? GU.repOn : GU.rep}</button>`}</div>`; };
// 改字圖鑑的一格：來歷，和自己找到過的有用改法。不提示還有沒有別的
const bareW = x => x.replace(/^[，。]+|[，。]+$/g, '');
const wordItem = w => { const a = Object.entries(meta.tl).flatMap(([k, t]) => t.w.filter(x => x.slice(x.lastIndexOf(':') + 1) === w).map(x => [k, x.slice(0, x.lastIndexOf(':'))])).filter(([, e]) => W.goodOf(e, w)); return `<li class="wd"><b class="tile">${w}</b><div><p>${WORD_LORE[w]}</p>${a.length ? `<ul class="fx sm">${a.map(([k, e]) => `<li>〈${C.STORIES[k].n}〉「${esc(bareW(W.EDITS[e].at))}」改成「<b>${esc(bareW(W.toOf(e, { w }).a))}</b>」</li>`).join('')}</ul>` : `<p class="sm dim">${WORD_NONE}</p>`}</div></li>`; };
// 結局和取得的提示
const endHow = Object.entries({ 無結局: '一路把故事修好的人，較常走到這扇門前。', 圓滿: '一路把故事修好的人，較常走到這扇門前。', 此處無誤: '一路改寫故事的人，較容易被發現。', 紅筆易主: '一路改寫故事的人，較容易被發現。', [E.OWN_END]: '在同一局裡，改過三次字的人。', [P.DUEL.end.n]: '單人冒險中，做完約好的事，再走到第五稿的盡頭。' });
// 取得方法相同的未解鎖項目合成一行，寫出還有多少；各有獨立提示的才逐格列出。how 回傳那一格的取得方法，已解鎖的不會問到
const GEAR_HOW = '戰勝敵人、事件或攤檔中取得，使用過便會記下。', RELIC_HOW = '事件、攤檔或裂縫中取得。';
const pageHow = i => Array.isArray(i) ? '多人冒險中，翻到新的一稿時，有時會夾在書頁之間。' : typeof i === 'number' ? `翻到新的一稿時，依次出現。${C.NOTES_SOLO.includes(i) ? '只在單人冒險中出現。' : ''}` : i[1] === ':' ? '走到故事的盡頭時，有時會在地上拾到。' : i === 's' || i === 'f' ? '讀完全部散頁之後。' : i[0] === 'c' ? '單人冒險中，與迴觀同行便會遇到。' : '單人冒險中，在路上拾到。';
function folded(list, has, draw, how, unit) {
  const no = new Map(); for (const x of list) if (!has(x)) { const h = how(x); no.set(h, (no.get(h) || 0) + 1); }
  return list.filter(has).map(draw).join('') + [...no].map(([h, n]) => `<li class="more"><span class="dim">▢▢▢▢　還有 ${n} ${unit}。${h}</span></li>`).join('');
}
function book() {
  const E1 = Object.fromEntries(endHow), has = id => meta.items.includes(id);
  const row = (id, kind, on, h) => `<li class="ft">${icon(id, kind, on)}<div>${h}</div></li>`, item = (id, x, how) => row(id, x.k || 'relic', has(id), `${has(id) ? `<b>${x.n}</b>　<span class="dim">${x.d}</span><br><em>${x.x}</em>${x.k ? setBox(id) : ''}` : `<span class="dim">▢▢▢▢　${how}</span>`}`);
  const TB = { tales: ['故事', A.TALES, k => !!(meta.tl[k] && meta.tl[k].d), k => A.taleItem(k, meta, { esc, art })], shelf: [TU.shelf, [], () => false, () => ''], feats: ['成就', FEATS, f => !!meta.ft[f.id], f => featItem(f, meta)], ends: ['結局', Object.keys(E1), e => meta.ends.includes(e), e => endItem(e, meta, E1[e], { esc, duel: { n: P.DUEL.end.n, x: P.DUEL.end.x.replaceAll('{名字}', () => ((meta.en[P.DUEL.end.n] || {}).p || (curChar() || {}).name || '你')).replaceAll('{來處}', () => (curChar() ? Q.homeOf(curChar()) : '')) } })], keeps: ['紀念品', [...Q.KEEPS, ...H.ERRAND_KEEPS, LAST_KEEP, ...(meta.keeps.includes(REP_KEEP) ? [REP_LAST] : []), ...MT_KEEPS.filter(k => meta.keeps.includes(k.id))], k => meta.keeps.includes(k.id), k => row(k.id, 'keep', meta.keeps.includes(k.id), meta.keeps.includes(k.id) ? `<b>${k.n}</b><br><em>${k.d}</em>${repRow(k.id)}` : `<span class="dim">▢▢▢▢　${k.how}</span>`)], pages: ['頁邊散頁', [...C.NOTES.map((_, i) => i), ...bills(), ...slips(), ...CH.map((_, i) => 'c' + i).filter((k, i) => i < CH_N || readPlot().d || sheetHas(k)), ...P.PAGES.map((_, i) => 'p' + i), 's', 'f', ...(sheetHas('r') ? ['r'] : [])], pageHas, i => typeof i === 'string' ? sheetRow(i) : Array.isArray(i) ? `<li>${sheetText(i)}</li>` : `<li>${C.NOTES[i]}</li>`],
    gear: ['裝備', Object.keys(C.EQUIP).filter(id => !C.EQUIP[id].own && C.EQUIP[id].k in C.SLOTS), has, id => item(id, C.EQUIP[id].sk ? { ...C.EQUIP[id], d: `${C.EQUIP[id].d}。技能「${C.SKILLS[C.EQUIP[id].sk].n}」：${C.SKILLS[C.EQUIP[id].sk].d}` } : C.EQUIP[id], GEAR_HOW)],
    sets: ['套裝', SETKEYS, k => setDone(meta, k), k => setItem(k, meta)],
    relics: ['異物', Object.keys(C.RELICS).filter(id => !C.RELICS[id].own), has, id => item(id, C.RELICS[id], RELIC_HOW)],
    words: ['改字圖鑑', W.WORDS.filter(w => meta.wd.includes(w)), () => true, wordItem] };
  const c = TB[tab];
  // 小分類：[編號, 名稱, 是不是屬於這一類]
  const SUB = SUBS(), list = SUB[tab] && SUB[tab].map(([k, n, f]) => [k, n, c[1].filter(f)]).filter(x => x[2].length), at = list && (list.find(x => x[0] === sub[tab]) || list[0]), all = at ? at[2] : c[1], got = (a, k) => `${a.filter(c[2]).length}/${a.length}`;
  return `<div class="wrap"><header class="top"><b>收藏</b><button class="q" data-a="home">返回</button></header><details class="stat" data-p="stat" ${openPl === 'stat' ? 'open' : ''}><summary>走完冒險 ${meta.runs} 次，寫下結局 ${meta.wins} 次。${meta.best > 5 ? `無限冒險最遠到${E.draftName(meta.best)}。` : ''}<b>看統計</b></summary>${Ta.accountView(meta)}</details><div class="chips tabs1 t3" role="group" aria-label="收藏的分頁">${Object.entries(TB).map(([k, x]) => `<button class="${tab === k ? 'on' : ''}" aria-pressed="${tab === k}" data-a="tab" data-v="${k}"><b>${x[0]}</b> <small>${k === 'shelf' ? T.treeTag(meta) : k === 'words' ? `${x[1].length} 個` : `${x[1].filter(x[2]).length}/${x[1].length}`}</small></button>`).join('')}</div>${tab === 'shelf' ? T.shelfView(meta, TX()) : `${list && list.length > 1 ? `<div class="chips sub" role="group" aria-label="${c[0]}的小分類">${list.map(([k, n, a]) => `<button class="${at[0] === k ? 'on' : ''}" aria-pressed="${at[0] === k}" data-a="sub" data-v="${k}">${n} ${got(a, k)}</button>`).join('')}</div>` : ''}${tab === 'sets' ? `<p class="sm">${SET_D}</p>` : tab === 'keeps' ? `<p class="sm">${GU.repD}</p>` : tab === 'words' ? `<p class="sm">${c[1].length ? '拾到過的字，和它們替你打開過的路。只是筆記，沒有加成。' : '還沒有。路上拾到的字，會記在這裡。'}</p>` : ''}<ul class="${tab === 'tales' ? 'tls' : ['ends', 'pages'].includes(tab) ? 'fx' : 'fts'}">${FOLD[tab] ? folded(all, c[2], c[3], ...FOLD[tab]) : (tab === 'tales' || tab === 'feats' ? [...all.filter(c[2]), ...all.filter(x => !c[2](x))] : all).map(c[3]).join('')}</ul>`}</div>`;
}
/* ---------- 房間 ---------- */
// 這個座位正在用的角色，資料在這部裝置裡
const myChar = () => { const p = me_(), c = curChar(); return p && c && p.cid === c.id ? c : null; };
// 重看單人故事：手上有那張紙、或者看到一半，才會出現
function replayBox(s) {
  const r = E.reState(s), U = RT.UI, pj = `<label class="ck"><input type="checkbox" id="o-pj" data-set="pj" ${s.settings.pj !== false ? 'checked' : ''}>${U.pj}</label><p class="sm dim">${U.pjD}</p>`; if (!r.can) return '';
  if (r.active) return `<div class="note" id="re"><b>${U.on}</b><div class="chips" style="margin:10px 0">${[[1, U.cont], [0, U.now]].map(([v, n]) => `<button class="${+r.on === v ? 'on' : ''}" aria-pressed="${+r.on === v}" data-a="replay" data-v="${v}">${n}</button>`).join('')}</div>${r.on ? pj : `<p class="sm">${U.nowD}</p>`}</div>`;
  return `<div class="note" id="re"><b>${U.n}</b>${r.on ? `<p>${U.ready}</p>${pj}<button data-a="replay" data-v="0">${U.undo}</button>` : `<p>${U.d}</p><button data-a="askreplay">${U.use}</button>`}</div>`;
}
const replayAsk = () => { const U = RT.UI, ul = (t, a) => `<h3 style="margin-top:14px">${t}</h3><ul class="fx sm">${a.map(x => `<li>${x}</li>`).join('')}</ul>`; return `<div class="scroll"><h2>${U.ask}</h2><p style="margin-top:12px">${U.lead}</p>${ul(U.loseT, U.lose)}${ul(U.keepT, U.keep)}<p class="sm">${U.safe}</p></div><div class="row"><button class="go" data-a="close">${U.no}</button><button data-a="replay" data-v="1">${U.go}</button></div>`; };
function lobby() {
  const s = st, host = s.host === net.uid, one = p => C.TRAITS[p.trait];
  return readyView({ esc, av, cast: castOf, s, uid: net.uid, solo: net.solo, host, dis: host ? '' : 'disabled', meta, mine: myChar(), open: openPl, diffs: E.DIFFS, fx: X.fxOn(), pic: art('home') + cast('calm', null, true), trait: p => one(p).n, traitD: p => one(p).d, look: lookText, mates: E.companions(s), replay: net.solo ? replayBox(s) : '', chat: chatBox(),
    pick: E.canPick(s) ? (fitPlot(meta.plot).cz ? '' : P.CHOOSE.split('\n\n').map(x => para(x)).join('')) + `<label class="ck"><input type="checkbox" id="o-h" data-set="hg" ${E.guideOn(s) ? 'checked' : ''}>${C.HG.name}同行</label><label class="ck"><input type="checkbox" id="o-m" data-set="mate" ${E.mateOn(s) ? 'checked' : ''}>${MATE.name}同行</label>` : '',
    rules: !net.solo && host ? `<p class="sm ${net.oldRules ? 'red' : 'dim'}">${net.oldRules ? '資料庫規則仍是舊版：隊友看不到立繪，房間也沒有保護。' : '資料庫規則已生效：隊友看得到立繪，外人不能改寫這個房間。'}</p>` : '' });
}
const chatBox = () => net.solo ? '' : `<h3>聊天　<small class="dim">房號 ${esc(st.code)}</small></h3><div class="chat" id="chat">${chatLines()}</div><form class="row" data-f="chat"><input class="grow" type="text" id="say" maxlength="200" autocomplete="off" aria-label="聊天訊息" placeholder="說點甚麼"><button>送出</button></form>`;
const chatLines = () => chat.map(c => `<div><b>${esc(c.n)}</b> ${esc(c.x)}</div>`).join('');

function scale(r, target, k, crit = 5) { return `<div class="scale" role="img" aria-label="擲出 ${r}，需要 ${target} 或以下"><i class="z1" style="width:${crit}%"></i><i class="z2" style="width:${Math.max(0, target - crit)}%"></i><i class="z3" style="width:${Math.max(0, 100 - Math.max(target, crit) - crit)}%"></i><i class="z4" style="width:${Math.min(crit, 100 - target)}%"></i><b style="left:${r}%"></b></div><div class="scalet sm"><span>1</span><span style="left:${target}%">${target}</span><span>100</span></div>`; }
const HOW = `<h2>怎樣判定？</h2><p style="margin-top:12px">骰子會擲出 1 至 100 其中一個數字。<b>數字愈小愈好。</b>擲出的數字等於或低於成功率，便算成功。</p>${scale(28, 60, 'ok')}<p class="sm">例：成功率 60%，擲出 28，成功。若擲出 61 或以上，便是失敗。</p><ul class="fx sm"><li><b>1 至 5</b>：大成功。在故事裡，用來判定的那項能力 +${E.CRIT.stat}，自我 +${E.CRIT.self}，墨滴 +${E.CRIT.ink}；在戰鬥裡，傷害加倍，用的那一招下一回合可以再用。特質是「${C.TRAITS.gambler.n}」的話，1 至 10 都算。</li><li>${GUIDE.habit}</li><li>${GUIDE.set}</li><li>${GUIDE.charge}</li><li>${GUIDE.roll}</li><li><b>96 至 100</b>：大失敗。在故事裡，額外失去 ${E.FUM.self} 點自我和 ${E.FUM.hp} 點生命（不會因為這點生命而倒下）；在戰鬥裡，額外失去 ${E.FUM.fight} 點自我，用的那一招要多等一個回合。賭徒是 91 至 100。</li><li><b>描粗</b>：輪到你擲骰之前，可以付 ${E.BOLD_INK} 滴墨，令這一次的成功率 +${E.BOLD_UP}%。每幕一次，擲骰時才付。</li><li>成功率由能力、裝備、異物、異變和支持者加起來，最低 5%，最高 95%。</li><li>走完一稿，擲過骰的能力會再擲一次成長檢定。這次相反，擲得比能力高才成長，所以低的能力升得比較快。</li></ul><button data-a="close">明白</button>`;

/* ---------- 遊戲畫面 ---------- */
// 單人模式：顯示前換掉多人的說法。玩家自己寫的字原樣保留
const words_ = (x, a = []) => { if (typeof x === 'string') a.push(esc(x), x); else if (x && typeof x === 'object') for (const v of Object.values(x)) words_(v, a); return a; };
const plain = h => { if (view !== 'room' || !net || !net.solo || !st) return h; const my = st.players.filter(p => !p.ai); return soloText(h, words_([my.map(p => [p.name, p.bio, p.facts, p.lines, p.look, p.tale, p.bk, p.ed]), ed.tx, st.bw, st.done, meta.books]), st.players.length < 2); };
// 缺字的侵蝕：正文不缺，只有選項缺字。每個選項輪流缺「文字」或「提示」其中一邊較多，另一邊大致完整，所以必定留有線索
const gap = (t, seed, pct) => { if (!E.hasCor(st, 'blank')) return t; let h = st.pid * 31 + seed * 977; return [...String(t)].map(c => { h = (Math.imul(h, 1103515245) + 12345) & 0x7fffffff; return /[，。「」『』、：；！？（）　\s]/.test(c) || (h >> 9) % 100 > pct ? c : '▢'; }).join(''); };
const mask = (t, i) => gap(t, i, (st.pid + i) % 2 ? 30 : 8), hint = (t, i) => gap(t, i + 50, (st.pid + i) % 2 ? 8 : 45);
const odds = (n, i) => (E.hasCor(st, 'blank') ? ((st.pid + i) % 2 ? `${String(n).slice(0, -1)}▢` : '▢▢') : n) + '%'; // 文字缺得多時，成功率只缺個位
const dots = ids => ids.map(id => st.players.find(p => p.id === id)).filter(Boolean).map(p => av(p, true)).join('');
const corBox = () => st.cors.length ? `<div class="cor sm"><b class="red cort">侵蝕異變</b>${st.cors.map(c => `<b>${C.CORS[c].n}</b>：${C.CORS[c].d}`).join('<br>')}</div>` : '';
// 兩稿之間：這一稿走完了，下一稿未翻開。個人劇情、選門和選門之後自己的事都在這裡，畫面一律標明
const between = () => !!st.layer && !!st.node && st.phase !== 'end' && (!!st.then || st.node.type === 'door' || (st.node.type === 'own' && !!st.next && st.next.go === 'enter'));
const betwBox = () => (!between() ? '' : `<div class="betw"><b>兩稿之間</b><p>${E.draftName(st.layer)}走完了，下一稿還未翻開。</p>${st.node.rs ? `<ul>${st.node.rs.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>`);
const mutLine = () => st.mut && st.layer && !between() && st.node.type !== 'own' ? `<span>異變「${C.MUTS[st.mut].n}」：${C.MUTS[st.mut].d}</span>` : '';
const steps = (n, all, x, w) => `<span class="prog" role="img" aria-label="${x}"><small class="wide">${w}</small> ${Array.from({ length: all }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')} ${n}/${all}</span>`;
const progBar = () => st.layer && !['door', 'cross', 'boss'].includes(st.node.type) ? E.acting(st) ? steps(E.actNow(st), E.actCount(st), `這一稿共 ${E.actCount(st)} 幕，現在是第 ${Math.max(1, E.actNow(st))} 幕`, '幕') : steps(st.prog, E.GOAL, `這一稿走了 ${st.prog} 步，共 ${E.GOAL} 步`, '探索') : '';
// 頂欄：第幾稿、哪個故事、走了幾步
const where = () => st.node && st.node.type === 'duel' ? TITLE : between() ? `<span class="at"><b>兩稿之間</b><small class="wide">${st.endless ? '無限冒險' : '共五稿'}</small></span>${carryLine()}` : st.layer ? `<span class="at"><b>${E.draftName(st.layer)}</b><small class="wide">${st.endless ? '無限冒險' : '共五稿'}</small><span>${E.titleOf(st)}</span></span>${E.replaying(st) ? `<small class="dim">${RT.UI.tag}</small>` : ''}${progBar()}${carryLine()}` : TITLE;
// 新的一稿的標題：（異變）的（故事）．侵蝕
const layerHead = () => { const [mut, story] = E.titleParts(st), co = st.cors.map(c => C.CORS[c].n).join('、'); return head({ n: '' }).replace('<h2></h2>', `<h2 class="ttl"><span class="mu"><i>${mut}的</i></span><span>${story}</span>${co ? `<span class="co"><i>．${co}</i></span>` : ''}</h2>`); };
const head = (nd, extra = '') => `<div class="meta sm dim">${mutLine()}<span class="clock" id="clock"></span></div><h2>${esc(nd.n)}</h2>${extra}`;
const para = (x, seed) => `<p style="margin-top:14px">${esc(x)}</p>`;
function waiting(map, list) { const w = list.filter(p => map[p.id] === undefined); return net.solo || !w.length ? '' : `<small class="dim">等待：${w.map(p => esc(p.name)).join('、')}</small>`; }

/* ---------- 碎片 ---------- */
// 圖示、名稱和聲音全部來自 shards.js 的資料表，新增種類不用改這裡
const shIcon = m => `<svg class="shi" viewBox="0 0 24 24" aria-hidden="true"><path d="${H.MOTIFS[m].i}"/></svg>`;
// 帶在身上：碎片、委託、約好的事。常駐在狀態欄；手機的狀態欄在下面，所以有東西在手時，頂欄也有一行短的
const shardRow = a => `${a.map(m => `<span class="sh1">${shIcon(m)}${H.MOTIFS[m].n}</span>`).join('')}${'<i class="hole"></i>'.repeat(Math.max(0, H.SHARD_MAX - a.length))}`;
const placeOf = e => `有${H.MOTIFS[e.to].n}的故事`;
// 答應自己的事：只有本人看見自己的
const ownRow = () => { const p = me_(), n = p && progress(p); return n ? `<div class="has"><b>自己的事</b><p>${Q.taskText(p, p.q.g).n}<br><small>${p.q.gd ? '已經做到了。' : DOIT[p.q.g]}</small></p><small>${n[0]}/${n[1]}</small></div>` : ''; };
function carryBox() {
  if (!st.layer || st.phase === 'end') return ''; const a = E.shardsOf(st), e = st.errand && H.errandOf(st.errand), i = net.solo && !st.endless ? E.doing(st) : -1, k = i >= 0 && CH[i].task, n = k ? k.step.length : 0;
  return `<section class="carry" aria-label="帶在身上"><div><b>碎片</b><p>${shardRow(a)}</p><small>${a.length}/${H.SHARD_MAX}</small></div>${e ? `<div class="has"><b>委託</b><p>${e.it}<br><small>送到${shIcon(e.to)}${placeOf(e)}</small></p></div>` : ''}${k ? `<div class="has"><b>約好的事</b><p>${esc(k.n)}<br><small>${esc(k.d)}</small></p>${n ? `<small>${Math.min(st.plot.r.t || 0, n - 1)}/${n}</small>` : ''}</div>` : ''}${ownRow()}</section>`;
}
const carryLine = () => { if (!st.layer || st.phase === 'end') return ''; const a = E.shardsOf(st), e = st.errand && H.errandOf(st.errand); return a.length || e ? `<span class="carry1">${a.length ? `<span>碎片 ${shardRow(a)}</span>` : ''}${e ? `<span>委託　${e.it}，送到${placeOf(e)}</span>` : ''}</span>` : ''; };
const fullNote = () => `<div class="note full"><b>${E.shardsOf(st).map(shIcon).join('')}兩塊碎片都在手上了</b><p>${st.layer % E.LAYERS ? '紙上很快會裂開一道縫，可以走進另一個故事。走不走由你們決定，不會自動跳過去。' : ''}</p></div>`;
const shHelp = '<button class="q sm" data-a="shards">碎片有甚麼用？</button>';
const SHARDS = `<h2>碎片有甚麼用？</h2><ul class="fx"><li>有些做法不屬於眼前的故事，旁邊有一個小圖示。選了它，必定得到一塊碎片，不用擲骰。</li><li>碎片由全隊共用，最多拿 ${H.SHARD_MAX} 塊。集齊之後，很快便會問你們要不要走進另一個故事。<b>不會自動跳過去</b>，這次不走，之後每個分岔口仍然可以走。</li><li>兩塊碎片來自同一種地方，便必定去到那種地方。來自不同地方，便各有一半機會。替人帶着東西時，必定去到要去的地方。</li><li>走過去之後算是下一稿。這一稿餘下的路和走完時的學習都沒有了，不過縫裡會掉出異物。</li><li>多人時，要過半數在線的人同意才會走過去。</li><li>最後一稿不能走。用剩的碎片，每塊會在首領之前令全隊恢復 1 點生命和自我。</li></ul><button data-a="close">明白</button>`;

/* ---------- 旁白說錯了 ---------- */
function slipView(nd) {
  const p = st.players.find(p => p.id === nd.who), can = E.voters(st).some(p => p.id === net.uid), mine = st.votes[net.uid], hid = E.hasCor(st, 'hidden'), me = p.id === net.uid;
  const go = i => (hid ? '' : net.solo ? '' : `<span class="vs">${dots(Object.keys(st.votes).filter(id => st.votes[id] === i))}</span>`);
  // 旁白當面說話：三件事就在說話框裡，按一下那一句便是打斷它。舊房間停在這一頁時沒有 gr，照舊畫面
  if (nd.gr) { const one = (o, i) => { const [a, b] = nd.f[i].split('{事}'); return `<button data-a="vote" data-v="${i}" ${can ? '' : 'disabled'} class="${mine === i ? 'on' : ''}" aria-pressed="${mine === i}"><span>${esc(a)}<u>${esc(inSpeech(o.t))}</u>${esc(b)}</span>${go(i)}</button>`; };
    return head(nd) + para(nd.x) + `<div class="narr"><b class="nm">旁白</b><p>${esc(nd.gr)}</p>${nd.o.map(one).join('')}</div>` + para(can ? me ? nd.aft.solo : nd.aft.team || '' : nd.aft.self || '') + `<p class="note sm">${can ? '其中一件事是錯的。點一下那一句，打斷旁白。' : '其中一件事是錯的。你不能自己劃去，要靠隊友認出來。可以在聊天提示他們。'}</p>` + (hid ? '' : waiting(st.votes, E.voters(st))); }
  return head(nd) + `<div class="row" style="margin-top:14px">${av(p)}<b>${esc(p.name)}</b></div>` + para(nd.x) + `<div class="tells">${nd.o.map((o, i) => `<button data-a="vote" data-v="${i}" ${can ? '' : 'disabled'} class="${mine === i ? 'on' : ''}"><span>${esc(o.t)}</span>${net.solo || hid ? '' : `<span class="vs">${dots(Object.keys(st.votes).filter(id => st.votes[id] === i))}</span>`}</button>`).join('')}</div>` +
    `<p>${can ? '其中一件事是錯的。點一下，把它劃去。' : '其中一件事是錯的。你不能自己劃去，要靠隊友認出來。可以在聊天提示他們。'}</p>` + (hid ? '' : waiting(st.votes, E.voters(st)));
}
const slipDone = d => `<div class="tells">${d.o.map((t, i) => `<div>${i === d.cut ? `<s>${esc(t)}</s>` : esc(t)}</div>`).join('')}</div>${d.right ? '' : `<p class="dim">真正說錯的是「${esc(d.wrong)}」。下一次走到營火之前，故事會一直這樣記着。</p>`}`;

/* ---------- 改字 ---------- */
// 文中墨色未乾的詞可以點。先看改後的句子，確定了才提出（單人時立即改）
let ed = { key: '', open: false, w: null };
const edKey = () => st.pid + '.' + (st.node && st.node.ed ? st.node.ed.a : '');
const myInk = () => E.inkOf(st, me_()), GX = () => ({ E, C, esc, av, st, me: me_() });
const inkLine = () => `<span class="inkline">${st.purse ? '你的墨滴' : '墨滴'} ${myInk()}　字囊 ${bag() || '空的'}</span>`;
const edNow = () => { const key = edKey(); return ed.key === key ? ed : (ed = { key, open: false, w: null }); };
const tile = w => (w === BLANK ? '<b class="tile void" role="img" aria-label="空白的字"></b>' : `<b class="tile">${esc(w)}</b>`), bag = () => [...(st.words || []), ...(st.blank || (st.purse && me_()?.blank) ? [BLANK] : [])].map(tile).join('');
const gaps = t => esc(t).replace(/\n\n/g, '<span class="lull"></span>'); // 段落之間留半行
const edTrim = x => x.replace(/^[，。]+|[，。]+$/g, '');
const nowWord = nd => (nd.ed ? nd.ed.a : nd.edit); // 改過之後，句子顯示最新的一個詞
function storyView(nd) {
  const v = edNow(), done = E.shut(nd), to = done || !v.w ? '' : v.w === BLANK ? v.tx : E.wordTo(nd.id, v.w), at = nd.x.indexOf(nd.edit), pre = (nd.x.slice(0, at).match(/[「『（〈《]+$/) || [''])[0], a = nd.x.slice(0, at - pre.length), b = nd.x.slice(at + nd.edit.length), dot = (b.match(/^[，。！？；：、」』）〉》…]+/) || [''])[0]; // 標點跟着詞走，不會獨自掉到下一行
  const past = nd.past ? `<p class="past">${esc(nd.past)}</p>` : '', w = to || nowWord(nd), open = v.open && !done;
  return `<p class="story">${gaps(a)}<span class="keep">${esc(pre)}${done ? `<ins class="wet fit">${esc(w)}</ins>` : `<button class="wet${to || nd.ed ? ' new' : ''}${nd.ed && !to ? ' off' : ''}" data-a="wet" aria-expanded="${open}">${esc(w)}</button>`}${esc(dot)}</span>${gaps(b.slice(dot.length))}</p>${editedNow(nd)}${open ? '' : teachView(nd, v)}${open ? editBox(nd, v) + atView(nd) : atView(nd) + (done ? '' : `<small class="wetnote">紅線上的字${nd.ed ? '還可以再改' : '可以改，點一下看看'}。${inkLine()}</small>`)}${past}`;
}
// 改完之後的一句，以及這一次用去和得到的。只留最近一次
// 改完之後，故事有沒有因此改變，一眼便看得出：fit 印了進去，off 只是貼在上面。不只靠顏色，形狀和文字都不同
const EDI = { fit: '<svg class="edi" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M2 2h20v20H2zM6 6v12h12V6z"/><path d="M8 8h8L8 16z"/></svg>', off: '<svg class="edi" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6l14-3 2 14-14 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2"/><path d="M9 2l6-1 1 4-6 1z"/></svg>', way: '<svg class="edi" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 22V13L2 5l3-3 7 7 7-7 3 3-8 8v9z"/></svg>' };
const editedNow = nd => { const e = nd.ed; return !e ? '' : `<div class="edx ${e.g ? 'fit' : 'off'}" aria-live="polite">${e.rx ? `<b class="edh">${EDI[e.g ? 'fit' : 'off']}<span>${e.g ? `「${esc(edTrim(e.a))}」印進了故事，多出${e.g === BLANK ? '一個從來沒有人用過的做法' : '一條路'}` : `「${esc(edTrim(e.a))}」只貼在上面，故事沒有變`}</span></b><p>${esc(e.rx)}</p>` : ''}${e.how ? `<small class="dim">${esc(e.how)}</small>` : ''}<p>${esc(e.x)}</p>${e.gain ? `<p>${esc(e.gain)}</p>` : ''}${e.fx.length ? `<small>${e.fx.map(esc).join('　')}</small>` : ''}</div>`; };
// 異變的描寫緊貼故事正文，角色的反應全部在它下面
const atView = nd => (nd.at ? `<p class="red at-x">${esc(nd.at)}</p>` : '');
// 改字的提議：獨立一條，釘在畫面最頂，與下面的選項分開
const ASKED = { no: '附議的人不過半，沒有改。字和墨都沒有用去。', void: '提出的人離了線，或者付不起墨，沒有改。', alone: '其他人離線了，沒有改。想改的話，可以再提一次。' };
function askBar(nd) {
  const q = nd.ask, z = nd.asked; if (net.solo) return ''; if (!q) return z ? `<div class="askbar gone" role="status"><p>${z.by ? `${esc(z.by)}想把` : ''}「${esc(z.was)}」改成「${esc(z.a)}」：${ASKED[z.k] || ''}</p></div>` : '';
  const by = st.players.find(p => p.id === q.by), t = E.askText(nd, q.w, q.tx), vs = E.voters(st), me = net.uid, mine = q.by === me, n = k => vs.filter(p => q[k][p.id]), names = a => a.map(p => esc(p.name)).join('、'), left = vs.filter(p => !q.yes[p.id] && !q.no[p.id]);
  return `<div class="askbar" role="status"><p><b>${mine ? '你' : esc(by ? by.name : '有人')}想把「<s>${esc(t.was)}</s>」改成「<ins>${esc(t.a)}</ins>」</b></p><small>附議 ${n('yes').length}／${E.editNeed(st)}：${names(n('yes'))}${n('no').length ? `　不附議：${names(n('no'))}` : ''}${left.length ? `　未回應：${names(left)}` : ''}</small><small class="dim">${E.freeEdit(st) ? '這一次不用墨。' : `用去${q.w === BLANK ? '空白的字' : `「${q.w}」`}和 ${W.EDIT_INK} 滴墨，由${mine ? '你' : '提出的人'}付。`}不影響你在下面選了甚麼。</small>${!vs.some(p => p.id === me) ? '' : mine ? `<div class="row"><button data-a="askno" data-v="${q.n}">收回提議</button></div>` : `<div class="row"><button class="${q.yes[me] ? 'on' : ''}" data-a="askyes" data-v="${q.n}" aria-pressed="${!!q.yes[me]}">附議</button><button class="${q.no[me] ? 'on' : ''}" data-a="askno" data-v="${q.n}" aria-pressed="${!!q.no[me]}">不附議</button></div>`}</div>`;
}
// 第一次改字：跟着自己畫面上的進度說話
function teachView(nd, v) {
  const T = TEACH[nd.teach]; if (!T) return ''; const x = nd.ed ? (nd.ed.g ? T.way : T.odd) : nd.ask ? T.ask : v.open ? (v.w ? T.try : T.open) : T.at;
  return nd.teach === 'hg' ? `<div class="say teach" aria-live="polite">${av(C.HG)}<div>${esc(x)}</div></div>` : `<div class="note teach" aria-live="polite">${esc(x)}</div>`;
}
function editBox(nd, v) {
  const ws = st.words || [], poor0 = myInk() < W.EDIT_INK && !E.freeEdit(st), need = E.editNeed(st), own = v.w === BLANK, free = E.hasBlank(st, me_()) && E.blankAt(nd), poor = poor0, busy = !!nd.ask, nay = v.w && E.naySaid(nd, net.uid, v.w, v.tx);
  const can = w => E.canWord(st, nd.id, w) && !E.tried(nd, w), why = w => (E.tried(nd, w) ? '，這一句試過了' : can(w) ? '' : '，放不進這一句');
  const hint = !ws.length && !free ? '字囊是空的。每翻到新的一稿，便會得到一個字。' : v.w ? '' : free ? `選一個字，先看看句子會變成怎樣。空白的一格可以${BLANK_UI.t}。` : !ws.some(can) ? '字囊裡的字，都放不進這一句。' : `選一個字，先看看句子會變成怎樣。${ws.every(can) ? '' : nd.ed ? '灰色的字在這一句試過了。' : '灰色的字放不進這一句。'}`;
  const put = net.solo ? '就這樣改' : '提議這樣改';
  return `<div class="edit">${teachView(nd, v)}<b>換掉「${esc(nowWord(nd))}」　<small>${st.purse ? '你的墨滴' : '墨滴'} ${myInk()}，${E.freeEdit(st) ? '這一次不用墨' : `改一次用 ${W.EDIT_INK} 滴${st.purse ? '，由提出的人付' : ''}`}</small></b>${ws.length || free ? `<div class="tiles">${ws.map(w => `<button class="tile ${v.w === w ? 'on' : ''}" data-a="try" data-v="${w}" ${can(w) ? '' : 'disabled'} aria-label="${w}${why(w)}">${w}</button>`).join('')}${free ? `<button class="tile void ${own ? 'on' : ''}" data-a="try" data-v="${BLANK}" aria-label="空白的字，${BLANK_UI.t}"></button>` : ''}</div>` : ''}${hint ? `<small class="dim">${hint}</small>` : ''}
  ${own ? `<label class="own"><span class="sm">${BLANK_UI.d}</span><input id="bk" type="text" autocomplete="off" enterkeyhint="done" value="${esc(v.tx || '')}" aria-describedby="bkn"><small id="bkn" class="dim">${v.no ? esc(v.no) : leftText(v.tx)}</small></label>` : ''}
  ${v.w ? `<button class="go" data-a="rewrite" ${poor || busy || nay ? 'disabled' : ''}>${busy ? (nd.ask.by === net.uid ? '等大家回應你的提議' : '先回應最上面的提議') : nay ? '這個提議剛才沒有通過' : poor ? `墨滴不足，需要 ${W.EDIT_INK} 滴` : own ? `${BLANK_UI.go}${net.solo ? '' : '　提議這樣改'}` : `${put}　用去「${v.w}」`}</button>` : ''}
  ${v.w && !net.solo && E.voters(st).length > 1 ? `<small class="dim">最少 ${need} 人同意才會改字，不夠便不會用去字和墨。</small>` : ''}<button class="q" data-a="unwet">${own ? BLANK_UI.back : v.w ? '還原句子' : '收起'}</button></div>`;
}
const leftText = t => BLANK_UI.left.replace('{數}', leftBlank(t));

// 旁邊擺着一碟吃的：吃不吃各人自己決定，不算投票
const eatView = (nd, my) => (!nd.eat ? '' : st.players.filter(p => nd.ate[p.id]).map(p => `<div class="see">${av(p, true)}<p><small class="dim">${esc(p.name)}${nd.ate[p.id].d ? `　生命 +${nd.ate[p.id].d}` : nd.ate[p.id].up ? '　生命上限 +1' : '　甚麼也沒有發生'}</small><br>${esc(nd.ate[p.id].x)}<br><small>這一口記在帳上，走到這個故事的最後一幕便要還。</small></p></div>`).join('') + (my && !my.down && !nd.ate[my.id] ? `<div class="row"><button data-a="eat"${cost('吃了不能反悔')}>${esc(nd.eat)}</button></div>` : ''));
// 故事裡各人自己的小動作：投墨、寄存聲音、抬頭、借臉。不算投票
// 按之前只留預兆，不寫效果；一律按兩次。按了之後由 facts 白話寫明
const loreBtn = (op, t, once = true) => `<button data-a="lore" data-op="${op}"${cost(once ? '只此一次' : '')}>${esc(t)}</button>`, whoP = id => st.players.find(p => p.id === id), saw = (id, x) => { const p = whoP(id); return `<div class="see">${p ? av(p, true) : ''}<div>${x.map(y => para(y)).join('')}</div></div>`; };
const lookView = (nd, my) => (!nd.hid ? '' : nd.lk ? saw(nd.lk.id, [nd.lk.x, nd.lk.y]) + facts(nd.lk.f) : my && !my.down && ((st.rl.lk || {})[my.id] || 0) < 2 ? `<div class="row">${loreBtn('look', RULE.perseus.o)}</div>` : '');
const faceView = (nd, my) => { if (!nd.fc || !nd.o.some(o => o.st)) return ''; const by = nd.fc.by, btn = my && !my.down ? `<div class="row">${loreBtn('face', by ? '把臉掛回牆上' : RULE.skin.o, !by)}</div>` : ''; return by ? saw(by, [`${net.solo ? '你' : whoP(by)?.name || ''}取下了一張臉。`]) + facts(['這一幕要擲骰的選項，成功率 +25', '選了要擲骰的選項，擲骰的人 自我 −2', '未選之前可以掛回去，掛回去便沒有得失']) + btn : `<p class="dim">${esc(nd.fc.x)}</p>${btn}`; };
const sinkView = (nd, my) => { if (!nd.sk) return ''; const d = nd.sk.d, m = my && d[my.id], left = my ? E.inkOf(st, my) : 0; return para(nd.sk.x) + (m ? para(m.x) + facts(m.n ? [`用去 ${m.n} 滴墨`, `走到這個故事的盡頭，意志 +${st.rl.si[my.id] > 5 ? 4 : 2}`] : ['沒有得到甚麼，也沒有失去甚麼']) : my && !my.down ? `<div class="opts">${RULE.bird.o.put.map((t, i) => `<button data-a="lore" data-op="sink" data-v="${i + 1}"${cost(`用去${st.purse ? '你的' : ''} ${i + 1} 滴墨`)} ${left <= i || st.ready[my.id] ? 'disabled' : ''}><b>${t}</b><small>用去${st.purse ? '你的' : ''} ${i + 1} 滴墨</small></button>`).join('')}<button data-a="lore" data-op="sink" data-v="0" ${st.ready[my.id] ? 'disabled' : ''}><b>${RULE.bird.o.no}</b></button></div>${net.solo ? '' : '<small class="dim">各人自己決定，用自己的墨。</small>'}` : '') + Object.entries(d).filter(([id, x]) => x.n && (!my || id !== my.id)).map(([id, x]) => `<p class="sm dim">${esc(whoP(id)?.name || '')}投了 ${x.n} 滴。</p>`).join(''); };
const voiceView = (nd, my) => (!nd.vo ? '' : nd.vo.by ? saw(nd.vo.by, [nd.vo.y]) + facts(nd.vo.f) : para(nd.vo.x) + (my && !my.down ? `<div class="row">${loreBtn('voice', RULE.mermaid.o.give)}</div><small class="dim">${net.solo ? '不理會它也可以。' : '只有一個人可以這樣做。不理會它也可以。'}</small>` : ''));
const dearView = nd => (nd.dear && nd.dear[net.uid] ? `<div class="note">${net.solo ? '' : '<b class="sm">只有你看見</b><br>'}${esc(nd.dear[net.uid])}</div>` : '');
// 看不清楚的選項：只讀得到前半句。會付出東西的仍然寫明，免得誤按
const half = t => { const i = t.search(/[，。、]/), n = i > 1 ? i : Math.ceil([...t].length / 2); return [...t].slice(0, n).join('') + '▮▮▮'; };
const pays = o => ['hp', 'self', 'hpAll', 'selfAll', 'ink'].some(k => ((o.okf || {})[k] || 0) < 0);
// 某個角色因為特質而留意到的事，全隊都看見。劇情部分不加解釋用的標籤，只有頭像；多人時加名字
const byName = p => (net.solo ? '' : `<small class="dim">${esc(p.name)}</small><br>`);
// 走進這一頁便自動生效的得失：一律排在角色的反應之下、選項之上
const autoBox = nd => { const a = [...(nd.fx || []), ...(nd.pf || [])]; return fxView(a, 'auto', ' aria-label="已經生效"'); };
// 得到異物或裝備：由得失之中抽出來，每件一格白框，寫圖示、名稱和效果。其餘的得失照舊逐行列
const GOT_R = new Map(Object.entries(C.RELICS).map(([id, x]) => [x.n, id])), GOT_E = new Map(Object.entries(C.EQUIP).map(([id, x]) => [x.n, id]));
const gotOf = f => { const m = /(?:獲得|要回|得到|換成)(?:異物)?「([^」]+)」/.exec(f); if (!m || f.includes('但位置已經有')) return null; const back = m[0].startsWith('要回'), r = GOT_R.get(m[1]), e = r ? null : GOT_E.get(m[1]); return r || e ? { id: r || e, k: r ? 'relic' : C.EQUIP[e].k, x: r ? C.RELICS[r] : C.EQUIP[e], t: `${back ? '要回' : '得到'}${r ? '異物' : '裝備'}`, more: /^(?:獲得|要回)異物/.test(f) ? '' : f.split('：')[0] } : null; };
const gotBox = g => `<div class="gain">${icon(g.id, g.k)}<div><small>${g.t}${g.k === 'relic' ? '' : `　${C.SLOTS[g.k]}`}</small><b>${g.x.n}</b><p>${g.k === 'relic' ? g.x.d : gearD(g.x)}</p>${g.more ? `<small>${esc(g.more)}</small>` : ''}</div></div>`;
const fxView = (a, cls = 'fx', at = '') => { if (!a || !a.length) return ''; const g = a.map(gotOf), rest = a.filter((_, i) => !g[i]); return g.filter(Boolean).map(gotBox).join('') + (rest.length ? `<ul class="${cls}"${at}>${rest.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''); };
const seepView = nd => { const p = nd.seep && st.players.find(p => p.id === nd.seep.id); return p ? `<div class="see">${av(p, true)}<p>${byName(p)}${esc(nd.seep.x)}</p></div>` : ''; };
const oddView = nd => { const o = nd.odd, p = o && st.players.find(p => p.id === o.id); return !p ? '' : o.t ? `<div class="say">${av(p)}<div>${byName(p)}「${esc(o.t)}」</div></div>` : `<div class="see">${av(p, true)}<p>${esc(o.x)}</p></div>`; };
const seeView = nd => { const p = nd.see && st.players.find(p => p.id === nd.see.id); return p ? `<div class="see">${av(p, true)}<p>${byName(p)}${esc(nd.see.x)}</p></div>` : ''; };
// 帶着的經歷：角色先察覺，由主人決定用不用
const recBox = nd => { if (!nd.rc) return ''; const ids = [...new Set(nd.rc.map(c => c.id))]; return ids.map(id => { const p = st.players.find(p => p.id === id); if (!p) return ''; const mine = id === net.uid && !p.down, cs = nd.rc.map((c, j) => [c, j]).filter(([c]) => c.id === id), wait = cs.some(([c]) => !c.st);
  return `<div class="see rcn">${av(p, true)}<div>${cs.filter(([c]) => c.x).map(([c]) => `<p>${esc(c.x)}</p>`).join('')}${cs.map(([c, j]) => { const r = p.bk.x[c.i]; return c.st === 1 ? `<p>${esc(c.u)}</p>` : c.st || !mine ? '' : `<div class="rc1"><b>${bookmark}${esc(B.recTitle(r))}</b><small class="dim">${B.recTip(r).replace(/^再[^，]*，/, '')}</small><div class="row"><button data-a="userec" data-v="${j}">${GU.use}</button><button class="q" data-a="offrec" data-v="${j}">${GU.off}</button></div></div>`; }).join('')}${wait && !mine ? `<small class="dim">${esc(GU.noticeOther.replace('{名字}', () => p.name))}</small>` : ''}</div></div>`; }).join(''); };
const bookmark = '<svg class="bkm" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2h12v20l-6-5-6 5z"/></svg>';
// 單人劇情附在各個場面上的段落：收尾、散頁、頁邊字、路上的話、交託的事
const bitsView = nd => (nd.bits || []).map(b => {
  if (b.k === 'page') { const p = P.PAGES[b.i], n = x => x.replaceAll('{名字}', me_().name); return `<div class="sheet"><small>路上拾到一張散頁</small><b>${esc(p.n)}</b><p>${esc(n(p.t))}</p></div>${para(n(p.h))}${p.a ? `<p class="marg">${esc(n(p.a))}</p>` : ''}`; }
  if (b.k === 'task') { const k = CH[b.i].task; return `<div class="note"><b>${b.i < CH_N ? '和迴觀約好的事' : '約好的事'}：${esc(k.n)}</b><br>${esc(k.d)}</div>`; }
  return b.k === 'admin' ? `<p class="marg">${esc(b.x)}</p>` : para(b.x);
}).join('') + (net.solo && E.canTell(st) ? '<div class="row"><button data-a="tell">' + esc(CH[E.doing(st)].task.label || '說說出門之前的事') + '</button></div>' : '');
const facts = a => fxView(a, 'fx told'); // 白話寫明得失
const goView = nd => (nd.go ? nd.go.split('\n\n').map(x => para(x)).join('') : '');
const preView = nd => (nd.pre ? `<p style="margin-top:14px" class="dim">${esc(nd.pre)}</p>` : '');
// 最後一幕：上面是她剩下的格子，下面是自己的格子，中間只有對話
const cells = (n, all, name, cls) => `<div class="lives ${cls}" role="img" aria-label="${esc(name)}：剩下 ${n} 格，共 ${all} 格"><b>${esc(name)}</b><span>${Array.from({ length: all }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span></div>`;
function duelView(nd) {
  const done = !!nd.keep;
  return `<h2>${esc(nd.n)}</h2>${done ? '' : cells(nd.her, P.DUEL.r.length, P.UI.her, 'hers')}${nd.chose ? `<p class="dim" style="margin:10px 0 0">你選了：${esc(nd.chose)}</p>` : ''}${para(nd.x)}${done ? `<div class="note keepn">${keepIcon(nd)}<div><b>紀念品：${esc(nd.keep.n)}</b><br>${esc(nd.keep.d)}</div></div>` : cells(nd.me, 3, P.UI.me, 'yours')}` +
    (nd.o ? `${nd.slip ? '<p class="sm">其中一句是錯的。把它劃去。</p>' : ''}<div class="${nd.slip ? 'tells' : 'opts'}">${nd.o.map((o, i) => `<button data-a="vote" data-v="${i}"><span>${esc(o.t)}</span></button>`).join('')}</div>` : readyBtn('繼續'));
}
// 多人房營火旁的一句悄悄話：只在自己的畫面出現，看過單人故事結尾的人和未看過的人，內容不同
const whisper = nd => { if (net.solo || nd.type !== 'rest' || !st.players.some(p => p.id === C.HG.id && !p.down)) return ''; const mine = fitPlot(meta.plot).d, a = mine ? P.KNOWN : st.players.some(p => p.kn) ? P.UNREAD : null; return a ? `<div class="note"><b class="sm">只有你看見</b><br>${esc(a[(st.pid + st.born) % a.length])}</div>` : ''; };
const lastBar = nd => (nd.last ? `<p class="laststep"><b>收尾　${nd.last}／3</b><span>${['先了結你自己走進來的原因。首領停下來了，這件事才輪得到你決定。', '再寫這本書的結尾。這是全隊一起寫的一行。', '最後決定去留。'][nd.last - 1]}</span></p>` : '');
// 付出東西而且不能還原的選項：按兩次才生效（見 confirm.js）。data-cost 是第二次按之前看到的說明
const cost = x => (x ? ` data-cost="${esc(x)}"` : '');
const costV = (nd, o) => cost(o.quit || (nd.type === 'cross' && !o.on) ? '冒險到這裡結束，不能再走下去' : o.leap ? `用去${(o.n || 2) === 1 ? '一' : '兩'}塊碎片，離開這個故事，不能回頭` : o.pay ? o.pay : nd.type !== 'node' || !o.id || !(nd.step === 1 || nd.old) ? '' : nd.step === 1 ? `交出「${C.RELICS[o.id].n}」，不能取回` : `「${C.RELICS[nd.old].n}」換成「${C.RELICS[o.id].n}」，不能換回`);
const pathBtn = () => { if (!E.canRepath(st) || st.host !== net.uid) return ''; const g = E.teamGw(st, 'path'); return `<div class="row"><button data-a="repath"${cost(`按了便不能還原${g.left > 1 ? '' : '，這是最後一次'}`)}>${TU.path}</button><small class="dim">${esc(E.fromGw(g, 'path'))}還可以用 ${g.left} 次。不用戰鬥的一條路會換成另一種，按了便不能還原。</small></div>`; };
function voteView() {
  if (st.node.type === 'slip') return slipView(st.node); if (st.node.type === 'duel') return duelView(st.node);
  const nd = st.node, my = me_(), hid = E.hasCor(st, 'hidden'), mine = st.votes[net.uid];
  let w = '';
  if (nd.view) {
    const L = 'ABCDE', names = a => a.map(i => `「${L[i]}」`).join('、'), hg = nd.view[C.HG.id];
    w = `<div class="note"><b>${C.CORS.witness.n}</b><p>有一個選項被動過手腳，選了會吃虧。${nd.view[net.uid] ? `你認得出，${names(nd.view[net.uid])}的筆跡沒有問題。` : ''}</p>${Object.keys(nd.shown).filter(id => id !== net.uid).map(id => `<p>${esc(st.players.find(p => p.id === id).name)}：「${names(nd.view[id])}沒有問題。」${id === C.HG.id ? '她說得很快，像是早就知道。' : ''}</p>`).join('')}<div class="row">${nd.view[net.uid] && !net.solo ? (nd.shown[net.uid] ? '<small>已向全隊亮出</small>' : '<button data-a="show">亮出我看到的</button>') : ''}${hg && !nd.shown[C.HG.id] ? '<button data-a="showhg">問迴觀看到甚麼</button>' : ''}</div></div>`;
  }
  // 由誰擲、為甚麼：身上仍有效果時，連原因也寫出來。單人有同伴時一樣要寫
  const crew = st.players.filter(p => !p.down).length > 1, byWho = p => (p === my ? '你' : esc(p.name)), whyOf = (p, x) => { const a = p ? E.whyRoll(st, p, x) : []; return a.length ? `<span class="why">${esc(a.join('，'))}</span>` : ''; };
  let rolls = 0; const opts = nd.o.map((o, i) => [o, i]).sort((a, b) => !!b[0].gw - !!a[0].gw).map(([o, i]) => { // 改字多出來的一條路排在最上；編號不變
    if (E.warpOf.hidden(nd, i)) { const can = E.warpOf.canMend(st, my); return `<div class="torn"><p>${esc(nd.tn.h)}</p><button data-a="mend" ${can ? '' : 'disabled'}${cost('自己的自我 −1，全隊都看得見這一行')}>把這一行想起來</button><small class="dim">${can ? '你的自我 −1' : my && my.down ? '倒下時不能這樣做' : '你的自我不夠'}</small></div>`; }
    const ids = Object.keys(st.votes).filter(id => st.votes[id] === i); let pc = '', sub = o.d ? esc(o.leap || o.stay ? o.d : hint(o.d, i)) : '';
    if (o.st) {
      const who = E.bestActor(st, o); rolls = 1; // 由誰擲骰是固定的，未有人投票便已經寫明；成功率隨同意的人數更新，與擲骰時所用的一樣
      pc = who ? '成功率 ' + odds(E.oddsOf(st, who, o, hid ? 0 : E.backers(st, i, who)), i) : ''; sub = `<b>要擲骰</b>　${!who || !crew ? '' : `由${byWho(who)}擲，`}${hint(C.STATS[o.st], i)}判定${whyOf(who, o)}`;
    }
    if (o.st2) { const a = E.bestActor(st, o), b = a && E.secondActor(st, o, a); if (b) { const p1 = E.oddsOf(st, a, o, hid ? 0 : E.backers(st, i, a)), p2 = E.chance(st, b, { st: o.st2, mod: o.mod }, hid ? 0 : E.backers(st, i, b)), who = p => (crew ? `由${byWho(p)}擲` : ''); pc = `成功率 ${odds(p1, i)}<br>然後 ${odds(p2, i)}`; sub = `<b>要連過兩關</b>　先${who(a)}${C.STATS[o.st]}判定，再${who(b)}${C.STATS[o.st2]}判定。${whyOf(a, o)}${whyOf(b, { st: o.st2, mod: o.mod })}`; } }
    const own = o.who && st.players.find(p => p.id === o.who); if (own) sub = `<b>${o.by === 'look' ? `因為${esc(o.bn)}` : o.by === 'skill' ? `技能「${esc(o.bn)}」` : `特質「${C.TRAITS[own.trait].n}」`}</b>　${o.st ? `<b>要擲骰</b>　由${own === my ? '你' : esc(own.name)}擲，${hint(C.STATS[o.st], i)}判定${whyOf(own, o)}` : `由${esc(own.name)}執行`}`;
    if (nd.type === 'path' && E.acting(st) && o.to) sub = `<b>${hint({ event: '往下一幕', coda: '往結尾' }[o.to] || '先繞一段路', i)}</b>${o.d ? '　' + esc(hint(o.d, i)) : ''}`;
    if (nd.type === 'rest' && ['hp', 'self'].includes(o.r) && E.gwOf(my, 'mend')) sub += `，你再 +${E.gwOf(my, 'mend')}`; if (o.st && !hid) { const who = E.bestActor(st, o), n = who && E.edgeOf(st, who); if (n) sub += `　<span class="dim">已包括這一稿第一次判定 +${n}</span>`; }
    if (o.stay) sub = '<b>留在這個故事</b>　' + esc(o.d);
    if (o.gw === BLANK) sub = `<b>${EDI.way}因為「${esc(nd.edit)}」改成了「${esc(o.tx)}」。從來沒有人這樣做過</b>`; else if (o.gw) sub = `<b>${EDI.way}因為「${esc(nd.edit)}」改成了「${esc(edTrim(nowWord(nd)))}」，才多出這一條路</b>`;
    if (o.rc) { const p = st.players.find(p => p.id === o.rc.id); if (o.sure) pc = GU.sure; sub = `<b>${bookmark}行記裡的經歷</b>　由${esc(p ? p.name : '')}去做`; }
    if (o.past) sub = '用不着字，也用不着墨。';
    if (o.rec) sub += `<br><b class="shl">${bookmark}${GU.door}：${esc(o.rec)}</b>`;
    if (o.mutx) sub += '（異變帶來的選項）'; if (o.tw) sub += `<br><i class="tw">${esc(o.tw)}</i>`;
    if (o.fl === 'shard' && H.isMotif(o.m)) sub = `<b class="shl">${shIcon(o.m)}別處的做法</b>　必定得到一塊「${H.MOTIFS[o.m].n}」的碎片`;
    if (o.fl === 'carry') sub = '<b>從上一個故事帶來的做法</b>'; if (o.fl === 'take' && nd.type !== 'wait') sub = '<b>有人想託你帶一件東西</b>';
    if (o.st && !hid) { const who = E.bestActor(st, o), pc = who && E.chance(st, who, o, E.backers(st, i, who)); if (who && E.boldAt(st, who, pc)) sub += `　<b class="thick">${BOLD.mark.replace('{率}', Math.min(95, pc + E.BOLD_UP) - pc)}</b>`; }
    const dim = nd.hid && !nd.lk && !o.gw && !o.past && !o.stay && !o.rc; if (dim) { pc = ''; sub = `${o.st ? '<b>要擲骰</b>　' : ''}${pays(o) ? '<b>要付出東西</b>　' : ''}看不清楚`; }
    if (nd.type === 'node' && o.id) sub = (nd.step === 1 ? '<b>交出這一件，不能取回</b>　' : nd.old ? `<b>換走「${C.RELICS[nd.old].n}」，不能換回</b>　` : '') + sub;
    if (nd.type === 'wait') sub = i ? '<b>接下</b>' : '<b>不接</b>';
    if (o.maj && !net.solo) sub += `　${hid ? '' : `已有 ${ids.length} 人同意，`}需要 ${E.editNeed(st)} 人。`;
    if (o.leap) { const n = E.voters(st).filter(p => st.votes[p.id] === i).length; sub = `<b class="shl">${E.shardsOf(st).slice(0, o.n || 2).map(shIcon).join('')}用去${o.n === 1 ? '一' : '兩'}塊碎片</b>　${esc(o.d)}${net.solo ? '' : `${hid ? '' : `已有 ${n} 人同意，`}需要 ${E.editNeed(st)} 人。`}`; }
    return `<button class="${mine === i ? 'on' : ''}${o.gw ? ' way' : ''}${nd.type === 'node' && nd.step === 1 && !i ? ' last' : ''}" data-a="vote" data-v="${i}"${costV(nd, o)}><span>${nd.view && !o.past && !o.who && !o.fl && !o.gw && !o.back ? 'ABCDE'[i] + '　' : ''}${o.id && C.RELICS[o.id] ? icon(o.id, 'relic') : ''}${esc(dim ? half(o.t) : o.gw || o.rc || o.past || o.who || o.leap || o.stay || o.id ? o.t : mask(o.t, i))}</span><span class="pc">${pc}</span><small class="dim">${sub}</small>${hid ? '' : net.solo ? '' : `<span class="vs">${dots(ids)}</span>`}</button>`;
  }).join('');
  return askBar(nd) + (nd.mine ? choiceBody(nd.mine) : '') + (nd.mine ? '' : head(nd)) + (nd.mine ? `<hr class="turn">${head(nd)}` : '') + lastBar(nd) + preView(nd) + goView(nd) + (nd.edit && my && Object.hasOwn(W.EDITS, nd.id) ? storyView(nd) : (nd.chose ? `<p class="dim" style="margin:10px 0 0">${nd.how ? esc(nd.how) : ''}你們選了：${esc(nd.chose)}</p>` : '') + para(nd.x) + atView(nd)) + (nd.type === 'wait' ? `<dl class="terms">${nd.rule.split('\n').map(l => l.split('｜')).map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>` : nd.type === 'node' ? G.ruleBox(GX(), nd) + G.wayBox(GX(), nd) : '') + eatView(nd, my) + dearView(nd) + bitsView(nd) + taskNote(nd) + whisper(nd) + seeView(nd) + oddView(nd) + recBox(nd) + seepView(nd) + autoBox(nd) + (nd.type === 'tempt' && nd.t.includes(net.uid) && Q.temptLine(my) ? para(Q.temptLine(my)) : '') + (nd.tip ? `<div class="note sm">${nd.tip}</div>` : '') + corBox() + w + (nd.type === 'path' && st.moved !== undefined && st.prog ? `<small class="dim">${st.moved > 0 ? `剛才前進了 ${st.moved} 步。` : st.moved < 0 ? `剛才後退了 ${-st.moved} 步。` : '剛才繞了一圈，沒有前進。'}走滿 ${E.GOAL} 步便到達這一稿的盡頭。</small>` : '') + (nd.lead && nd.o[nd.lead.i] ? `<div class="say">${av(C.HG)}<div>迴觀望向${['第一', '第二'][nd.lead.i]}扇門：「${esc(nd.lead.x)}」</div></div>` : '') + (rolls && !net.solo ? `<p class="sm dim helpr">${E.humans(st).length > 1 ? '要擲骰的，由成功率最高的人去做；相差 10 以內的，由這一局擲得較少的一位去做。與誰投票無關。' : ''}${E.humans(st).length > 1 ? `其他人每有一位同意，成功率 +${5 + E.relicSum(st, 'assist')}${hid ? '，擲骰時才計算' : ''}。` : ''}</p>` : '') + lookView(nd, my) + faceView(nd, my) + boldBar(nd, my) + (nd.tn && nd.tn.by ? `<p class="dim">${esc(nd.tn.x)}</p>` : '') + `<div class="opts">${opts}</div>` + pathBtn() + (nd.o.some(o => o.st) ? '<button class="q sm" data-a="how">怎樣判定？</button>' : '') + (nd.o.some(o => o.leap || o.fl === 'shard') ? shHelp : '') + (hid ? '<small class="dim">佚名：投票結束之前，看不見各人的選擇。</small>' : waiting(st.votes, E.voters(st)));
}
// 描粗：在選擇之前先說好，輪到自己擲骰時才付墨。只有自己會擲的選項才用得着
function boldBar(nd, my) {
  if (!my || my.down || !E.canBold(st)) return ''; const mine = nd.o.map((o, i) => [o, i]).filter(([o]) => o.st && E.bestActor(st, o) === my), on = !!(nd.bo || {})[my.id], can = mine.some(([o, i]) => { const pc = E.chance(st, my, o, E.backers(st, i, my)); return pc > 0 && pc < 95; }); if (!mine.length || !can) return '';
  const poor = E.inkOf(st, my) < E.BOLD_INK, txt = t => t.replace('{墨}', E.BOLD_INK).replace('{率}', E.BOLD_UP), whose = net.solo ? '擲骰時才付。' : '由你擲骰時才付。';
  if (on) return `<div class="boldbar on" role="status"><div><b>${poor ? BOLD.poor.replace('{墨}', E.BOLD_INK) : `這一幕輪到你擲骰時，用 ${E.BOLD_INK} 滴墨描粗`}</b><small>${poor ? '墨用到別處去了。補足之後才會描粗。' : whose}</small></div><button data-a="bold" data-v="0">收回</button></div>`;
  return `<div class="boldbar"><button data-a="bold" data-v="1" ${poor ? 'disabled' : cost(txt('付 {墨} 滴墨，成功率 +{率}%'))}><b>${BOLD.btn}</b><small>${poor ? BOLD.poor.replace('{墨}', E.BOLD_INK) : txt(BOLD.sub) + whose}</small></button></div>`;
}
// 戰鬥過程逐項播放：記下每一項何時開始，重畫畫面也不會由頭播過
const NEAR = 5; let openEv = new Set(), play = {}, playKey = '', playEnd = 0, roller = null, nextRow = null;
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
function feedView(list, fight) {
  const key = `${st.born}.${st.stats.fights}`, t = performance.now(); if (key !== playKey) { playKey = key; play = {}; playEnd = 0; openEv = new Set(); if (list.length > 6) list.slice(0, -4).forEach(x => { play[x.q] = -9e9; }); }
  for (const x of list) if (play[x.q] === undefined) { const s = calm() ? -9e9 : Math.max(t, playEnd); play[x.q] = s; if (!calm()) playEnd = s + (x.id || x.foe ? 720 : 300); }
  // 未輪到播放的項目先不畫，時間到再補上，畫面不會留下空洞
  const later = list.filter(x => play[x.q] > t + 15); list = list.filter(x => play[x.q] <= t + 15);
  clearTimeout(nextRow); if (later.length) nextRow = setTimeout(() => { if (view === 'room' && st && st.phase !== 'lobby') render(); }, Math.max(20, play[later[0].q] - t)); else if (fight && playEnd > t) nextRow = setTimeout(() => { if (view === 'room' && st && st.phase === 'combat') render(); }, playEnd - t + 30);
  if (playEnd > t && !roller) roller = setInterval(() => { const n = performance.now(); document.querySelectorAll('.roll').forEach(e => { e.textContent = n > +e.dataset.e ? e.dataset.r : 1 + Math.floor(Math.random() * 100); }); if (n > playEnd + 200) { clearInterval(roller); roller = null; } }, 60);
  // 第一行：誰、哪一招、結果、骰子；第二行是描寫，一直看得見。收起的只有判定和計算，按第一行便打開，重畫之後仍然打開
  let rd = 0; const row = x => {
    const s = play[x.q], d = `animation-delay:${Math.round(s - t)}ms`, d2 = `animation-delay:${Math.round(s - t + 520)}ms`, h = x.rd !== rd ? `<li class="rd sm">第 ${rd = x.rd} 回合</li>` : '';
    const line = (cls, sum, body = '', mv = '', after = '') => h + `<li class="ev ${cls}" style="${d}"><details data-ev="${x.q}" ${openEv.has(x.q) ? 'open' : ''}><summary>${sum}</summary>${body ? `<div class="evb sm">${body}</div>` : ''}</details>${mv ? `<p class="mv">${esc(mv)}</p>` : ''}${after}</li>`, tail = a => (a.length ? `<span class="efx">　${a.map(esc).join('，')}</span>` : '');
    if (x.turn) return h + `<li class="ev note" style="${d}"><p class="mv">${esc(x.turn)}</p></li>`; if (x.note) return h + `<li style="${d}" class="sm">${esc(x.note)}</li>`;
    if (x.foe) return line('foeact', `<span class="t"><b>敵人「${esc(x.foe)}」</b><span class="res" style="${d2}">　${x.hit.length > 1 && x.hit.every(h => h.endsWith('毫髮無損')) ? '全部人毫髮無損' : x.hit.map(esc).join('，')}${tail(x.fx)}</span></span>`, `<p>${x.r ? `擲出 ${x.r}，需要 ${x.odds} 或以下。` : ''}${x.miss ? '沒有打中' : `攻擊${x.t.map(esc).join('、')}`}${x.cut ? `，擋下 ${x.cut} 點` : ''}。</p>`, x.b, x.say ? sayBox(x.say) : '');
    const mv = x.a || (C.SKILLS[x.sk] || {}).x || '', p = st.players.find(q => q.id === x.id) || { name: x.name, color: 0 }, sk = x.sk === 'flee' ? '尋找退路' : C.SKILLS[x.sk].n;
    return line('', `<span class="boing" style="${d}">${av(p, true)}</span><span class="t"><b>${esc(x.name)}</b>「${sk}」<span class="res" style="${d2}">　<b class="${x.k}">${E.ROLL_NAMES[x.k]}</b>${x.bk ? `，傷害 ${x.bk}，未扣` : x.dmg ? `，傷害 ${x.dmg}${x.weak ? '（弱點）' : ''}` : ''}${tail(x.fx)}</span></span><span class="d ${x.k}"><span class="roll" data-r="${x.r}" data-e="${s + 520}">${s + 520 < t ? x.r : '…'}</span></span>`, `<p>${C.STATS[x.st]}判定：擲出 ${x.r}，需要 ${x.target} 或以下。</p>`, mv + (x.b || ''));
  };
  const ol = a => (rd = 0, a.length ? `<ol class="feed">${a.map(row).join('')}</ol>` : ''), top = Math.max(0, ...list.map(x => x.rd || 0));
  // 戰鬥後只展開最後兩回合。戰鬥中展開整個回合：由自己上一次行動的那一回合開頭算起。自己最慢時，下一回合可能已經開始，不可只看最新的回合，一直到最新一項，全部列出；之前的收起。多過 NEAR 項便放不下，改為由自己上一次出手開始；再早的，上次選招時已經看過
  const mineAt = list.map(x => x.id).lastIndexOf(net && net.uid), rdAt = list.findIndex(x => (x.rd || 0) >= top), mineRd = mineAt < 0 ? -1 : list.findIndex(x => (x.rd || 0) >= (list[mineAt].rd || 0)), from = fight ? Math.max(0, mineRd < 0 ? rdAt : list.length - Math.min(rdAt, mineRd) > NEAR ? Math.min(mineAt, list.length - 1) : Math.min(rdAt, mineRd)) : list.findIndex(x => (x.rd || 0) >= top - 1);
  const near = list.slice(Math.max(0, from)), old = list.slice(0, Math.max(0, from));
  const rest = (old.length ? `<details class="pl past-feed" data-p="feed" ${openPl === 'feed' ? 'open' : ''}><summary style="display:block"><b>更早的回合</b></summary>${ol(old)}</details>` : '');
  return fight ? [ol(near), rest] : ol(near) + rest;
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
  const nd = st.node, up = E.bySpeed(st, E.standing(st)), f = up.filter(p => E.isFast(st, p)), s = up.filter(p => !E.isFast(st, p)), chip = p => `<span class="${nd.turn === 'slow' && f.includes(p) ? 'done' : ''}">${av(p, true)}${esc(p.name)} ${E.speedOf(st, p)}${st.acts[p.id] && st.acts[p.id] !== 'whisper' ? '<b class="pickd">已選</b>' : ''}</span>`;
  return `<div class="order sm" aria-label="行動次序"><b>行動次序（數字是速度）</b><div>${f.length ? `<span class="grp ${nd.turn === 'fast' ? 'now' : ''}">${f.map(chip).join('')}</span><i></i>` : ''}<span class="grp foe1">${esc(nd.n)} ${nd.spd}</span>${s.length ? `<i></i><span class="grp ${nd.turn === 'slow' ? 'now' : ''}">${s.map(chip).join('')}</span>` : ''}</div></div>`;
}
// 戰鬥中所有生效的效果合成一格：先敵人，再全隊，再各人。名字獨立一行；這一場的在前，由故事帶來的長期效果在後
function effList() {
  const all = E.effectsOf(st).map(x => ({ ...x })), names = [...st.players].sort((a, b) => b.name.length - a.name.length);
  for (const [n, d] of E.statusOf(st)) { const p = names.find(p => d.startsWith(p.name)), w = p ? p.id : 'all'; if (!all.some(x => x.w === w && x.n === n)) all.push({ w, n, d: (p ? d.slice(p.name.length).replace(/^的/, '') : d).replace(/。$/, ''), t: '', long: 1 }); }
  return all;
}
// 貼在血量下面的標籤：只寫名字，點一下才在下面展開全文
let effOpen = '';
function effTags(w, more = '') {
  const a = effList().filter(x => [].concat(w).includes(x.w)); if (!a.length) return ''; const key = x => `${[].concat(w).join('+')}${more}:${x.n}`, on = a.find(x => key(x) === effOpen);
  return `<div class="etags ${more}">${a.map(x => `<button type="button" data-a="eff" data-v="${esc(key(x))}" aria-expanded="${x === on}">${esc(x.n)}</button>`).join('')}${on ? `<p role="status">${esc(on.d)}${on.t ? `（${esc(on.t)}）` : ''}</p>` : ''}</div>`;
}
function effView() {
  const all = effList(); if (!all.length) return ''; const me = net.uid, box = (w, name, cls = '') => { const a = all.filter(x => x.w === w); return a.length ? `<div class="${cls}"><h5>${name}</h5>${a.map(x => `<p><b>${esc(x.n)}</b>　${esc(x.d)}${x.t ? `<small>（${esc(x.t)}）</small>` : ''}</p>`).join('')}</div>` : ''; };
  return `<section class="effs sm" aria-label="身上的效果"><h4>身上的效果</h4>${box('foe', `敵人　${esc(st.node.n)}`, 'ef0')}${box('all', net.solo && st.players.length < 2 ? '你' : '全隊')}${[...st.players].sort((a, b) => (b.id === me) - (a.id === me)).map(p => box(p.id, esc(p.name) + (p.id === me ? '（你）' : ''))).join('')}</section>`;
}
function combatView() {
  const nd = st.node, my = me_(), e = nd.boss ? C.BOSSES[nd.id] : C.ENEMIES[nd.id], A = nd.atk, wait = E.awaited(st), mine = wait.some(p => p.id === net.uid), took = mine && st.acts[net.uid];
  const { cut, base: real } = E.foeHit(st), arm = my && E.weaponSkill(my);
  const ks = my ? E.skillsOf(my) : [], cool = k => (my.cd[k] || 0) > nd.round, flee = !nd.boss && nd.id !== 'typo', key = `${st.pid}.${nd.round}`; if (aim.key !== key) aim = { key, k: null };
  const TR = E.talesOf, fz = my ? TR.forced(st, my) : '', rest = !!my && !my.down && TR.canRest(st, my) && !fz; const sel = fz && !(aim.k === 'flee' && flee) ? fz : aim.k && (aim.k === 'still' ? rest : aim.k === 'call' ? E.canCall(st) : aim.k === 'flee' ? flee : ks.includes(aim.k) && !cool(aim.k)) ? aim.k : ks.find(k => !cool(k)), stat = k => (k === 'flee' || k === 'still' ? 'dex' : C.SKILLS[k].st === 'best' ? E.bestStat(st, my) : C.SKILLS[k].st);
  const say1 = E.canCall(st) ? e.act : null, tellCell = say1 ? `<button data-a="aim" data-v="call" aria-pressed="${aim.k === 'call'}" class="${aim.k === 'call' ? 'on' : ''}"><span><b>${say1.n}</b> <small>用去這一次出手</small></span><span class="pc">必定成功</span></button>` : '';
  const restCell = rest ? `<button data-a="aim" data-v="still" aria-pressed="${sel === 'still'}" class="${sel === 'still' ? 'on' : ''}"><span><b>停一個回合</b> <small>套裝</small></span><span class="pc">不用擲骰</span></button>` : '';
  const cell = k => `<button data-a="aim" data-v="${k}" aria-pressed="${k === sel}" class="${k === sel ? 'on' : ''}" ${k !== 'flee' && (cool(k) || (fz && k !== fz)) ? 'disabled' : ''}><span><b>${k === 'flee' ? '尋找退路' : C.SKILLS[k].n}</b> <small>${TR.special(k) ? '每場一次' : C.STATS[stat(k)]}${A.big && k !== 'flee' && E.breaks(st, my, C.SKILLS[k]) ? ' <b class="red brk">可打斷</b>' : ''}</small></span><span class="pc">${k === 'flee' ? E.chance(st, my, E.fleeOpt(st, my), 0) + '%' : cool(k) ? my.cd[k] > 90 ? '用過了' : (my.cd[k] - nd.round > 1 ? `隔 ${my.cd[k] - nd.round - 1} 回合` : '下回合') : TR.special(k) ? '必定成功' : E.chance(st, my, C.SKILLS[k], nd.whisper || 0) + '%'}</span></button>`;
  const who2 = st.players.some(p => p.id === aim.to && !p.down) ? aim.to : 'foe', pickTo = `<span class="row tune" role="group" aria-label="下一招打誰">${[['foe', '它自己'], ...st.players.filter(p => !p.down).map(p => [p.id, p.id === net.uid ? '自己' : p.name])].map(([v, n]) => `<button data-a="tune" data-v="${esc(v)}" aria-pressed="${v === who2}" class="${v === who2 ? 'on' : ''}">${esc(n)}</button>`).join('')}</span>`;
  const info = k => k === 'still' ? '<b>這個回合不出手，下一個回合同一招連續出手兩次。</b><small class="dim">第二次如果用不到那一招，便改為普通攻擊。不可以連續停。</small>' : k === 'guidetune' ? `<b>敵人下一招打誰？</b>${pickTo}<small class="dim">${C.SKILLS[k].d}</small>` : k === 'call' ? `<b>${e.act.d}</b>` : k === 'flee' ? `<b>成功${E.exitsNeeded(st) > 1 ? `滿 ${E.exitsNeeded(st)} 次（現在 ${nd.exits} 次）` : ''}便全隊撤退，沒有戰利品，照常往下走。</b><small class="dim">速度愈快愈容易。</small>` : `<b>${C.SKILLS[k].d}</b>${nd.known && E.aims(st, my, stat(k)) && C.SKILLS[k].dmg ? '<b class="red">擊中弱點，傷害 +2。</b>' : ''}<small class="dim">${k === arm ? (my.hand ? `武器「${C.EQUIP[my.hand].n}」的技能。` : '這是自己獨有的一招。') : ''}${C.SKILLS[k].x}</small>`;
  let act = ''; const nameOf = k => (k === 'still' ? '停一個回合' : k === 'call' ? e.act.n : k === 'flee' ? '尋找退路' : C.SKILLS[k].n);
  if (my && !my.down) act = `<h3>${took ? `你選了「${nameOf(took)}」，選齊便一起出手` : mine ? '輪到你了，選一招' : E.isFast(st, my) ? '你這回合已經出手，等較慢的隊友' : '你的速度較慢，敵人行動之後才輪到你'}<small class="mine">你的生命 ${my.hp}/${E.maxHp(st, my)}　自我 ${my.self}/${E.maxSelf(st, my)}</small></h3>${effTags([my.id, 'all'], 'mytags')}<div class="opts acts">${tellCell}${ks.map(cell).join('')}${restCell}${flee ? cell('flee') : ''}</div><div class="aim"><div>${info(sel)}</div><button class="go" data-a="act" data-v="${sel}" ${mine && (sel !== took || (sel === 'guidetune' && ((nd.tt || {})[my.id] || 'foe') !== who2)) ? '' : 'disabled'}>${!mine ? '等一等' : !took ? wait.length > 1 ? '選定' : sel === 'call' ? nd.id === 'mayor' ? '追討' : '說出來' : sel === 'still' ? '停下來' : TR.special(sel) ? '出手' : '擲骰' : sel === took ? '已選好' : '改用這招'}</button></div><button class="q sm" data-a="how">怎樣判定？</button>`;
  else if (my) act = `<div class="opts"><button data-a="act" data-v="whisper" ${st.acts[net.uid] ? 'disabled' : ''}><b>低語</b><small class="dim" style="grid-column:1/-1">你是殘頁，不能行動，但可以令隊友這回合的成功率 +5。</small></button></div>`;
  const log = nd.feed.length ? feedView(nd.feed, true) : ['', ''];
  const odds = E.foeOdds(st), habit = HABITS[nd.tr];
  const strikes = my && E.canStrike(st, my) ? `<details class="pl" data-p="strike" ${openPl === 'strike' ? 'open' : ''}><summary style="display:block"><b>用「${C.RELICS.strike.n}」改掉這一招</b></summary><p class="sm">揀一個字，連同 ${W.EDIT_INK} 滴墨用掉。它的下一招會甚麼也做不到。每場戰鬥一次。</p><div class="row">${[...new Set(st.words)].map(w => `<button data-a="strike" data-v="${esc(w)}"${cost(`用去「${w}」和 ${W.EDIT_INK} 滴墨`)}>${w}</button>`).join('')}</div></details>` : '';
  const copyist = nd.tr === 'nodder' && nd.turn === 'slow' && !nd.off && nd.cp, best = copyist && st.players.find(p => p.id === copyist.id); // 較慢的一組未出手，它學哪一招仍未定
  const next = copyist && best ? `<div class="intent calm"><b>敵人在記住這一回合最重的一招</b><span>暫時是${best.id === net.uid ? '你' : esc(best.name)}的「${copyist.n}」。這一回合有人打得更重，便會改學那一招</span></div>` : nd.tr === 'nodder' && nd.turn === 'slow' && !nd.off ? '<div class="intent calm"><b>敵人在記住這一回合最重的一招</b><span>暫時沒有人傷到它。這一回合一直沒有的話，它下回合只會點頭</span></div>' : E.isIdle(A) ? `<div class="intent ${A.wind ? 'wind' : 'calm'}"><b>${A.wind ? A.mild ? '敵人想蓄力，但不會成形：下一招只是普通攻擊' : `敵人準備蓄力，下一招是「${esc(A.next)}」` : A.by ? `敵人的下一招已經改成「${esc(A.by)}」` : A.nod ? '上一回合沒有人傷到它，它只會點頭' : '敵人站不穩，下一次不會出手'}</b><span>${A.wind ? '這一次不會攻擊，大招在下一次' : '不會受到攻擊'}</span></div>` : `<div class="intent${A.big ? ' big' : ''}"><b>敵人的${A.big ? '大招' : '下一招'}：${esc(A.n)}</b><span>${odds < 100 ? `有 ${odds}% 機會打中　` : ''}${A.me ? '它自己' : A.all ? '全隊' : A.t.map(id => esc(st.players.find(p => p.id === id).name)).join('、')}　${A.kind === 'hp' ? '生命' : '自我'} −${real}${cut ? `（原本 −${A.d}）` : ''}${my && A.t.includes(my.id) && E.hitOn(st, my, real) < real ? `，你 −${E.hitOn(st, my, real)}` : ''}</span></div>` + (A.big ? '<p class="sm bigtip">用寫着「可打斷」的招式並擲骰成功，或者任何一招擲出大成功，這一招便會作廢。也可以防守，或者搶先打倒它。</p>' : '') + strikes;
  // 由上至下讀：剛才發生甚麼（每次出手一行）、敵人接下來做甚麼、輪到你選；次序、效果和說明排在招式之後，令招式不用捲很遠
  const hb = habit ? `<p class="habit sm"><b>習慣：${habit.n}</b>　${habit.d}</p>` : '', one = nd.round === 1;
  return (one ? para(nd.x) + seeView(nd) + hb : '') + (nd.tip && one ? `<div class="note sm">${nd.tip}</div>` : '') + log[0] + next + act + `<div>${waiting(st.acts, wait)}</div>` + orderBar() + effView() + (one ? '' : hb) + head(nd, e.sub ? `<span class="dim">${e.sub}</span>` : '') + corBox() + log[1];
}
const soloSave = () => { const s = savedSolo(); return s && s.born < meta.pz ? null : s; }; // 重置劇情之前的冒險不再接續
let swap = { pid: 0, i: -1 }; // 技能滿了，選了新的一招但未決定放下哪一個
let aim = { key: '', k: null }; // 戰鬥中選了但未擲骰的招式，只在本機
// 插圖上的敵人名牌，以及地面上寫着的角色名字
function plate() {
  const nd = st.node, [p, how] = onStage();
  return `<div class="plate"><div><b>${esc(nd.n)}</b><span>生命 ${nd.hp}/${nd.mhp}</span></div><div class="foe"><i style="width:${nd.hp / nd.mhp * 100}%"></i></div>${effTags('foe')}</div>${GROUND}${p ? `<div class="cap"><b>${esc(p.name)}</b>　${how}</div>` : ''}`;
}
// 個人任務：只有本人看見的一段。選了之後留在原處顯示結果
function ownBox(nd, page) {
  const p = me_(), m = p && nd.my && nd.my[p.id]; if (!m) return ''; const done = m.r !== undefined, btn = (i, x) => `<button data-a="own" data-v="${i}"${cost(m.k === 'g' ? '選了之後，這一局不能換' : '選了之後不能反悔')}>${x}</button>`;
  const head = `${page ? '' : '<h3>你自己的事</h3>'}${net.solo ? '' : '<p class="sm dim">只有你看見，由你自己選。</p>'}${m.a ? para(m.a) : ''}`;
  if (m.k === 'g') { const T = tasksOf(p).map(g => ({ g, ...Q.taskText(p, g) })), one = g => `<p>${esc(g.x)}</p><p class="sm"><b>怎樣才算做到</b>　${DOIT[g.g]}</p>`;
    return `<section class="ownq">${head}${done ? `<p class="dim">你答應了自己：${T[m.r].n}</p>${one(T[m.r])}<p class="sm dim">不用另外走路，冒險途中順便便會做到。進度寫在狀態欄。做不完也不要緊。</p>` : `${para(Q.askText(p))}<div class="opts">${T.map((g, i) => btn(i, `<b>${g.n}</b><small>${esc(g.x)}</small><small class="dim">${DOIT[g.g]}</small>`)).join('')}</div><p class="sm dim">選了之後，這一局不能換。</p>`}</section>`; }
  const z = Q.partText(p, m); return `<section class="ownq">${head}${para(z.x)}${done ? `<p class="dim">你選了：${esc(z.o[m.r].t)}</p>${para(z.o[m.r].ok)}${m.fx ? `<ul class="fx"><li>${m.fx}</li></ul>` : ''}` : `<div class="opts">${z.o.map((o, i) => btn(i, `<b>${esc(o.t)}</b>`)).join('')}</div><p class="sm dim">選了之後不能反悔。</p>`}</section>`;
}
// 任務有了進展，或者上一頁沒有及時選
function taskNote(nd) {
  const p = me_(), a = p && nd.qn && nd.qn[p.id]; if (!a || !p.q.g) return ''; const late = a.filter(c => c[0] === 'a'), step = a.filter(c => c[0] !== 'a'), [x, n] = progress(p);
  const lt = c => { if (c === 'ag') return `<b>${Q.taskText(p, p.q.g).n}</b><br>${DOIT[p.q.g]}`; const k = +c[1], v = p.q['a' + k], z = Q.partText(p, k === 1 ? { k, v: v[0] } : { k, d: v[0], v: v[1] }), o = z.o[v[v.length - 1]]; return `<b>${esc(o.t)}</b><br>${esc(o.ok)}`; };
  return late.map(c => `<div class="note"><small>你沒有及時選，故事替你選了：</small><br>${lt(c)}</div>`).join('') + (step.length ? `<div class="note"><b class="sm">${Q.taskText(p, p.q.g).n}　${p.q.gd ? '做到了' : `${x}/${n}`}</b>${step.map(c => `<br>${esc(Q.stepText(p, c))}`).join('')}</div>` : '');
}
const keepIcon = nd => { const k = [...Q.KEEPS, ...H.ERRAND_KEEPS, LAST_KEEP, ...MT_KEEPS].find(k => k.n === nd.keep.n); return icon(k ? k.id : '', 'keep'); };
function resultView() {
  if (st.node.type === 'open') { const p = me_(); return head({ n: st.node.n }) + preView(st.node) + (p ? para(Q.openText(p, p.q.o)) : '') + readyBtn('走進去'); }
  if (st.node.type === 'own') { const nd = st.node, m = nd.my[net.uid]; return head({ n: nd.n }) + (m ? ownBox(nd, true) : para('同伴停了下來，各自想起一件自己的事。你這一刻沒有要選的，先歇一歇。')) + readyBtn('繼續', !!m && m.r === undefined); }
  if (st.node.type === 'choice') return choiceView(); if (st.node.type === 'duel') return duelView(st.node);
  const nd = st.node, r = nd.roll, isLayer = nd.type === 'layer', act = r && st.players.find(p => p.id === nd.actor);
  return (isLayer && C.STORIES[st.story] ? layerHead() : head(nd)) + (nd.src ? `<small class="dim">${nd.src}</small>` : '') + (nd.chose ? `<p class="dim" style="margin:10px 0 0">${nd.how ? esc(nd.how) : ''}你們選了：${esc(nd.chose)}</p>` : '') +
    (r ? `<div class="die ${r.k}"><i id="die">${r.r}</i><div class="grow"><b>${E.ROLL_NAMES[r.k]}</b><br><small class="dim">${esc(act ? act.name : '')}的${C.STATS[nd.st]}判定：擲出 ${r.r}，需要 ${r.target} 或以下${r.k === 'crit' ? `。擲出 ${act && act.trait === 'gambler' ? `10 或以下便是大成功（${C.TRAITS.gambler.n}）` : '5 或以下便是大成功'}` : r.k === 'fumble' ? (r.r > 90 ? `。${act && act.trait === 'gambler' ? '91 或以上' : '96 或以上'}便是大失敗` : '。重影：兩個數字相同，當作大失敗') : ''}${r.re ? `。第一次擲出 ${r.re}，${r.by === 'clock' ? '「分秒不差」把時間撥了回去，' : '已由明日的貝殼'}重擲` : ''}</small>${scale(r.r, r.target, r.k, act && act.trait === 'gambler' ? 10 : 5)}</div></div>` : '') + (r && r.bx ? `<p class="thick">${esc(r.bx)}</p>` : '') + (r && r.two ? secondDie(r.two) : '') + (nd.feed ? feedView(nd.feed) : '') + (nd.edited ? editedView(nd.edited) : '') + (nd.pass ? para(nd.pass) : '') + (nd.en ? [nd.back, nd.end && nd.end.x].filter(Boolean).map(x => para(x)).join('') + nd.en.map(x => `<p class="en">${esc(x)}</p>`).join('') : para(nd.x)) + (nd.slip ? slipDone(nd.slip) : '') + (isLayer && nd.x2 ? `<p class="red at-x">${esc(nd.x2)}</p>` : '') + (nd.back && !nd.en ? para(nd.back) : '') + (nd.carry ? para(nd.carry) : '') + (nd.toting ? para(nd.toting) : '') + (nd.type === 'result' ? seeView(nd) : '') + bitsView(nd) + seepView(nd) + (nd.x2 && !isLayer ? `<p>${esc(nd.x2)}</p>` : '') + (nd.nt && noteText(nd.nt.k) ? `${para(nd.nt.f)}<div class="note slipn">${slipBox(nd.nt.k)}</div>` : '') + (nd.mem ? memView(nd.mem) : '') + (isLayer ? corBox() + gotView(nd) : '') + (nd.clue && nd.clue[net.uid] !== undefined ? `<div class="note"><b class="sm">只有你看見</b><br>${esc(Q.clueText(me_(), nd.clue[net.uid]))}</div>` : '') + taskNote(nd) + (nd.end && !nd.en ? `<div class="note"><b>${esc(nd.end.n)}</b><br>${esc(nd.end.x)}</div>` : '') + (nd.keep ? `<div class="note keepn">${keepIcon(nd)}<div><b>紀念品：${esc(nd.keep.n)}</b><br>${esc(nd.keep.d)}</div></div>` : '') + (nd.say ? sayBox(nd.say) : '') +
    fxView(nd.fx) + (nd.shard && E.shardsOf(st).length >= H.SHARD_MAX ? fullNote() : '') + (nd.note != null ? `<div class="note sm"><b>頁邊註</b><br>${C.NOTES[nd.note]}</div>` : '') + (nd.sheet ? `<div class="note sm"><b>頁邊註</b><br>${sheetText(nd.sheet)}</div>` : '') + dearView(nd) + voiceView(nd, me_()) + sinkView(nd, me_()) + ownBox(nd) + readyBtn('繼續', nd.my && me_() && nd.my[net.uid] && nd.my[net.uid].r === undefined);
}
// 連過兩關的第二次擲骰
const secondDie = r => { const p = whoP(r.actor), g = p && p.trait === 'gambler' ? 10 : 5; return `<div class="die ${r.k}"><i>${r.r}</i><div class="grow"><b>第二關：${E.ROLL_NAMES[r.k]}</b><br><small class="dim">${esc(p ? p.name : '')}的${C.STATS[r.st]}判定：擲出 ${r.r}，需要 ${r.target} 或以下</small>${scale(r.r, r.target, r.k, g)}</div></div>`; };
// 故事認得帶着經歷的角色
const memView = m => { const p = st.players.find(p => p.id === m.id); return `<div class="see">${p ? av(p, true) : ''}<div>${para(m.x)}</div></div>`; };
// 改字的結果：原句在前，舊的詞劃去，新的詞站在旁邊
function editedView(d) {
  const [a, b] = W.version(d.src, d.was, '\n').split('\n');
  return `<p class="story">${esc(a)}<s>${esc(d.was)}</s><ins class="wet">${esc(d.a)}</ins>${esc(b)}</p>${d.x ? `<p class="dim">${esc(d.x)}</p>` : ''}`;
}
// 翻到新的一稿時得到的字
const wordBtn = () => { if (!E.canReword(st)) return ''; const g = E.teamGw(st, 'word'); return `<div class="row">${E.swapWords(st).map(w => `<button data-a="reword" data-v="${esc(w)}"${cost(`換成隨機的另一個字${g.left > 1 ? '' : '，這是最後一次'}`)}>${TU.word.replace('{字}', w)}</button>`).join('')}</div><small class="dim">${esc(E.fromGw(g, 'word'))}還可以換 ${g.left} 次。換來的是隨機的另一個字，不能換回。</small>`; };
const gotView = nd => !nd.words ? '' : `<div class="note got">${nd.words.map(g => `<div>${tile(g.w)}<span>${esc(g.x)}</span></div>`).join('')}${wordBtn()}${st.layer === 1 ? `<p class="sm"><b>字囊</b>　隊伍共用，最多放五個字。故事裡有些詞的墨色還沒有乾，點下去，便可以用字囊裡的字把它換掉。每次用去一個字和 ${W.EDIT_INK} 滴墨，不用擲骰。改完之後仍然留在這裡，可以再改，也可以照舊選一項做法。有時候，故事會因此多出一條路。${st.purse ? '字是大家的，墨是各人的：由提出改字的人付墨，過半數同意才會改。' : ''}${st.blank || st.purse ? `空白的一格可以${BLANK_UI.t}：${BLANK_UI.d}${st.purse ? '每人各有一格，只有自己看得見，也只有自己可以寫。同一稿全隊只可以用一格，由第二格起效果減半。' : ''}` : ''}</p>` : ''}</div>`;
const choiceView = () => lastBar(st.node) + choiceBody(st.node, true) + readyBtn('繼續');
function choiceBody(nd, full) {
  const p = me_(), i = p && p.q.e, o = q => Q.REASONS[Q.taleOf(q).y].end.o[q.q.e], rest = st.players.filter(q => !q.ai && q !== p && q.q && q.q.e !== undefined);
  const n = p ? Q.REASONS[Q.taleOf(p).y].end.n : '你自己的事'; return (full ? head({ n }) : `<h3>${esc(n)}</h3>`) + (p && i !== undefined ? `<p class="dim" style="margin:10px 0 0">${nd.auto.includes(p.id) ? '你沒有及時決定，系統替你選了：' : '你選了：'}${o(p).t}</p>${para(Q.endText(p, i))}<div class="note"><b>紀念品：${o(p).k}</b><br>${o(p).d}</div>` : '') + (rest.length ? `<h3>隊友的決定</h3><ul class="fx">${rest.map(q => `<li><b>${esc(q.name)}</b>　${o(q).t}<br><small class="dim">紀念品：${o(q).k}</small></li>`).join('')}</ul>` : '');
}
function readyBtn(t, wait) { const n = E.humans(st); return `<div class="row" style="margin-top:18px"><button class="go" data-a="ready" ${st.ready[net.uid] || wait ? 'disabled' : ''}>${wait ? '先選好自己的事，再繼續' : t}</button>${waiting(st.ready, n)}</div>`; }
// 逐格問換不換回原本的裝備。勾選只在本機，按了確定才算數
let back = { pid: 0, m: 0 };
function keptView() {
  const nd = st.node, my = me_(), of = nd.offers[net.uid], done = st.ready[net.uid] !== undefined, top = head(nd) + para(nd.x); if (back.pid !== st.pid) back = { pid: st.pid, m: 0 };
  const old = my && (nd.bk ? my.ag : my.kept); if (!of || !my || !old) return top + `<p class="dim">${nd.offers[net.uid] ? '已經選好。' : '這是隊友自己的裝備，由對方決定。'}</p>` + (of || done ? '' : `<div class="row"><button class="go" data-a="pick" data-v="0">繼續</button></div>`) + waiting(st.ready, E.humans(st));
  const row = (k, i) => { const o = old[k], a = C.EQUIP[o.id], b = my[k] ? C.EQUIP[my[k]] : null, keep = !!(back.m >> i & 1), loan = !nd.bk && E.onLoan(my, k), fate = (x, l, home) => l ? '會交還給侍從' : x.own ? '是專屬物品，不留下便沒有了' : home ? '由門外帶來，不留下便沒有了，也不會有墨' : `會化成 ${E.OLD_WORTH} 滴墨`;
    const opt = (v, e, id, t, lost) => `<button data-a="keepgear" data-v="${i}${v}" aria-pressed="${keep === !!v}" class="feel ${keep === !!v ? 'on' : ''}" ${done ? 'disabled' : ''}><span>${icon(id, k)}${t}「${e.n}」</span><small>${gearD(e)}</small>${v ? '' : setMove(my, id)}<small class="dim">${lost}</small></button>`;
    return `<h3>${C.SLOTS[k]}</h3><div class="opts">${opt(0, a, o.id, '換回', b ? `現在的「${b.n}」${fate(b, loan, E.fromHome(my, my[k]))}` : '')}${b ? opt(1, b, my[k], '留下', `原本的「${a.n}」${fate(a, false, o.b)}`) : ''}</div>`; };
  return top + `<p class="sm dim">每一格只可以留一件。沒有改動的，便全部換回${nd.bk ? '剛回來的' : '原本的'}裝備。</p>${of.map(row).join('')}<div class="row" style="margin-top:18px"><button class="go" data-a="pick" data-v="${back.m}" ${done ? 'disabled' : ''}>${back.m ? '就這樣' : '全部換回'}</button>${waiting(st.ready, E.humans(st))}</div>`;
}
// 隊友和同行的角色得到了甚麼、學了甚麼：頁尾的灰色小字
function gotMates() {
  const nd = st.node, name = id => (st.players.find(p => p.id === id) || {}).name, a = [...(st.phase === 'pick' ? nd.ai || [] : []), ...(nd.gl || []).filter(([id]) => id !== net.uid).map(([id, x]) => ({ id, x }))].filter(o => o.x && name(o.id));
  return a.length ? `<div class="mates">${a.map(o => `<p><b>${esc(name(o.id))}</b>　${esc(o.x)}</p>${o.t ? `<p>${esc(o.t)}</p>` : ''}`).join('')}</div>` : '';
}
function pickView() {
  if (st.node.kind === 'kept') return keptView();
  if (st.node.kind === 'node') return head(st.node) + G.nodeView(GX()) + waiting(st.ready, E.humans(st));
  const nd = st.node, of = nd.offers[net.uid] || [], done = st.ready[net.uid] !== undefined, my = me_(), dis = done ? 'disabled' : '', on = i => (st.ready[net.uid] === i ? 'on' : '');
  if (nd.kind === 'choice') { const e = my ? Q.REASONS[Q.taleOf(my).y].end : null; return head({ n: e ? e.n : nd.n }) + lastBar(nd) + (e ? (my.q && my.q.g && my.q.a1 ? para(Q.leadText(my, leanOf(my))) : '') + para(e.x) + `<div class="opts">${of.map((c, i) => [e.o[endAt(c)], i]).map(([o, i]) => `<button data-a="pick" data-v="${i}"${cost('這是最後的決定，選了便不能改')} ${dis} class="${on(i)}"><b>${o.t}</b></button>`).join('')}</div><p class="sm dim">這是最後的決定，選了便不能改。</p>` : '') + (net.solo ? '' : '<small class="dim">這是你自己的決定，不用投票。全部人選好之後，會一起揭曉。</small><br>') + waiting(st.ready, E.humans(st)); }
  const at = (st.born % 10) + st.layer + st.players.indexOf(my) * 3, full = nd.kind === 'skill' && my && E.learnFull(my);
  const opt = (i, x, main, sub, extra = '', pay = '') => `<button data-a="pick" data-v="${i}"${cost(pay)} ${dis} class="feel ${on(i)}${full && swap.pid === st.pid && swap.i === i ? ' on' : ''}"><span>${main}</span><small>${sub}</small>${extra}</button>`;
  const list = of.map((id, i) => {
    if (nd.kind === 'grow') return opt(i, id, F.line(F.GROW[id], at), `<b>${C.STATS[id]} +5</b>　${my.stats[id]} 變成 ${Math.min(E.STAT_CAP, my.stats[id] + 5)}`, '', `提高${C.STATS[id]}，選了便不能換`);
    if (nd.kind === 'skill') { const x = C.SKILLS[id]; return opt(i, id, F.LEARN[id] || x.x, `學會<b>「${x.n}」</b>（${stName(x.st)}）　${x.d}`, '', full ? '' : `學會「${x.n}」，其餘的便錯過了`); }
    const e = C.EQUIP[id], old = my[e.k]; return opt(i, id, F.line(F.GEAR[e.k], at), `${icon(id, e.k)}${C.SLOTS[e.k]}<b>「${e.n}」</b>${old ? '' : `　${gearD(e)}`}`, `${cmp(my, id)}${setBox(id, my)}${old && E.fromHome(my, old) ? `<small>${GU.backInk}</small>` : ''}<small class="dim"><em>${e.x}</em></small>`, old ? `換走身上的「${C.EQUIP[old].n}」${E.fromHome(my, old) ? '，不會有墨' : ''}` : `拿走「${e.n}」，其餘的便錯過了`); }).join('');
  const why = { grow: '選一項感受，那項能力會永遠提高。選了便不能換。', skill: full ? `選一招學起來，以後戰鬥可以使用。你已經學了 ${E.learned(my).length} 招，最多 ${E.LEARN_MAX} 招，再學便要放下一招。` : `選一招學起來，以後戰鬥可以使用。學來的技能最多 ${E.LEARN_MAX} 招。其餘的便錯過了。`, equip: '每人可以拿一件，其餘的便錯過了。同一類的舊物會被換走。' }[nd.kind];
  const drop = full && !done && swap.pid === st.pid && of[swap.i] ? `<div class="note" id="swap"><b>要放下哪一招，換成「${C.SKILLS[of[swap.i]].n}」？</b><small>放下的一招，以後不能再用。</small><div class="opts">${E.learned(my).map(k => `<button data-a="dropsk" data-v="${k}"${cost(`放下「${C.SKILLS[k].n}」，以後不能再用`)} class="feel"><span>放下「${C.SKILLS[k].n}」</span><small>${C.SKILLS[k].d}</small></button>`).join('')}</div><button class="q" data-a="noswap">再想一想</button></div>` : '';
  const no = { skill: '讓它過去，甚麼也不學', equip: '看一看便好，甚麼也不拿' }[nd.kind];
  return growView(nd, my) + fxView(nd.fx) + head(nd) + para(nd.x) + `<p class="sm dim">${why}</p><div class="opts">${list}</div>${drop}${no ? `<button class="q" data-a="pick" data-v="9"${cost('甚麼也不要，這一次便錯過了')} ${dis}>${no}</button> ` : ''}${waiting(st.ready, E.humans(st))}`;
}
// 成長檢定的結果：自己的逐項大字列出，隊友的一行交代
function growView(nd, my) {
  const rows = nd.rows || []; if (!rows.length) return ''; const mine = rows.filter(r => my && r.id === my.id), rest = st.players.filter(p => p !== my && rows.some(r => r.id === p.id)), ups = mine.filter(r => r.g);
  return `<section class="grown"><h2>${!mine.length ? '隊友的成長' : ups.length ? `你成長了 ${ups.length} 項` : '這一次沒有成長'}</h2><p class="sm">這一稿擲過骰的能力，現在各擲一次。擲出的數字比能力高，便會成長。</p>${mine.map(r => `<div class="gr${r.g ? ' up' : ''}"><i>${r.r}</i><div><b>${C.STATS[r.k]}　${r.g ? `${r.v} → ${r.v + r.g}` : r.v}</b><span>${r.g ? `擲出 ${r.r}，高過 ${r.v}` : r.r > r.v ? '已經到頂' : `擲出 ${r.r}，沒有高過 ${r.v}`}</span></div>${r.g ? `<strong>+${r.g}</strong>` : ''}</div>`).join('')}${rest.map(p => { const g = rows.filter(r => r.id === p.id && r.g); return `<p class="sm"><b>${esc(p.name)}</b>　${g.length ? g.map(r => `${C.STATS[r.k]} +${r.g}`).join('，') : '沒有成長'}</p>`; }).join('')}</section>`;
}
const gearD = e => `${e.d}${e.sk ? `。武器技能「${C.SKILLS[e.sk].n}」（${stName(C.SKILLS[e.sk].st)}）：${C.SKILLS[e.sk].d}` : ''}`;
// 換裝備之前的比較：現在的一件、新的一件、舊的會怎樣
function cmp(my, id) {
  const e = C.EQUIP[id], old = my && my[e.k]; if (!my) return ''; if (!old) return `<span class="cmp"><b>「${C.SLOTS[e.k]}」這一格是空的，不會換走任何東西。</b>${setMove(my, id)}</span>`;
  const o = E.gearIn(my, e.k), n = C.EQUIP[old].own ? '專屬物品，換下便沒有了。' : E.fromHome(my, old) ? `「${o.n}」${GU.backInk.replace(/^這一件/, '')}` : `「${o.n}」會化成 ${E.OLD_WORTH} 滴墨${st.purse ? '；有隊友這一格是空的，也可以送給對方' : ''}。`;
  return `<span class="cmp"><b>會換走身上的「${o.n}」</b><i>現在</i><span>${o.n}　${gearD(o)}</span><i>換成</i><span>${e.n}　${gearD(e)}</span><i>舊的</i><span>${n}</span>${setMove(my, id)}</span>`;
}
const goodOf = g => (g.k === 'heal' ? { n: '熱湯', d: '全隊生命與自我 +3', x: '湯裡浮着幾個字，拼起來是「慢用」。' } : g.k === 'word' ? { n: `一個「${g.id}」字`, d: (st.words || []).length >= W.BAG_MAX && !g.sold ? '字囊已經滿了。' : '放進全隊共用的字囊，可以用來改字。', x: '攤主用紙把它包好，叮囑你們不要倒轉來拿。' } : g.k === 'shard' ? { n: `${shIcon(g.id)}一塊「${H.MOTIFS[g.id].n}」的碎片`, d: E.shardsOf(st).length >= H.SHARD_MAX && !g.sold ? '已經有兩塊了。' : '集齊兩塊，可以在分岔口走進另一個故事。', x: `拿近一點，便感覺到${H.MOTIFS[g.id].hint}。` } : (g.k === 'equip' ? C.EQUIP : C.RELICS)[g.id]);
function shopView() {
  const nd = st.node;
  return head(nd) + para(nd.x) + bitsView(nd) + seeView(nd) + `<p><b>${st.purse ? '你的墨滴' : '墨滴'} ${myInk()}</b></p>${st.purse ? inkBtn() : ''}<div class="opts">${nd.goods.map((g, i) => { const x = goodOf(g); return `<button data-a="buy" data-v="${i}" ${g.sold || (!st.purse || g.k === 'equip' ? myInk() + E.tabOf(st, me_(), g) < E.priceOf(st, me_(), g) : false) || (g.k === 'shard' && E.shardsOf(st).length >= H.SHARD_MAX) || (g.k === 'word' && ((st.words || []).length >= W.BAG_MAX || st.words.includes(g.id))) ? 'disabled' : ''}${st.purse && g.k !== 'equip' ? '' : cost(`付 ${me_() ? E.priceOf(st, me_(), g) : g.cost} 滴墨${me_() && !g.sold && myInk() < E.priceOf(st, me_(), g) && myInk() + E.tabOf(st, me_(), g) >= E.priceOf(st, me_(), g) ? `，其中 ${E.priceOf(st, me_(), g) - myInk()} 滴賒帳` : ''}${g.k === 'equip' && me_()?.[C.EQUIP[g.id].k] ? `，換走身上的「${E.gearIn(me_(), C.EQUIP[g.id].k).n}」${E.fromHome(me_(), me_()[C.EQUIP[g.id].k]) ? '。' + GU.backInk : ''}` : ''}`)}><b>${['equip', 'relic'].includes(g.k) ? icon(g.id, g.k === 'equip' ? C.EQUIP[g.id].k : 'relic') : ''}${x.n}</b><span class="pc">${g.sold ? `${esc(g.sold)}已買` : g.pool || !me_() || E.priceOf(st, me_(), g) === g.cost ? `${g.cost} 滴` : `<s class="dim">${g.cost}</s> ${E.priceOf(st, me_(), g)} 滴`}</span><small class="dim" style="grid-column:1/-1">${g.k === 'equip' ? `${x.sk ? '武器' : C.SLOTS[x.k]}，自己使用。${!g.sold && me_()?.[x.k] ? '' : gearD(x)}` : `${g.k === 'relic' ? '全隊共用。' : ''}${x.d}`}</small>${g.k === 'equip' && !g.sold ? cmp(me_(), g.id) + setBox(g.id, me_()) : ''}${g.k === 'equip' && !g.sold && me_()?.[x.k] && E.fromHome(me_(), me_()[x.k]) ? `<small style="grid-column:1/-1">${GU.backInk}</small>` : ''}<small class="dim" style="grid-column:1/-1"><em>${x.x}</em></small>${G.poolLine(GX(), g)}</button>`; }).join('')}</div>` + (nd.goods.some(g => g.k === 'shard') ? shHelp : '') + (nd.goods.some(g => g.k === 'shard' && g.sold) && E.shardsOf(st).length >= H.SHARD_MAX ? fullNote() : '') + readyBtn('離開攤檔');
}
const endWrite = () => { const p = me_(), k = B.runKey(st.born); return !p ? '' : meta.todo.some(t => t.b === k) ? D.writeBox(meta, k, DX) : D.wroteBox(meta, k, p.cid, DX); };
// 這一局收進收藏的紀念品，只列名稱
const gotKeeps = () => { const a = me_() ? B.keepsNow(st, me_()).map(B.keepOf) : []; return a.length ? `<h3>收進收藏的紀念品</h3><ul class="fx">${a.map(k => `<li>${icon(k.id, 'keep')}${esc(k.n)}</li>`).join('')}</ul>` : ''; };
function endView() {
  const nd = st.node, z = st.stats;
  return `<h2>${nd.win ? `結局：${esc(nd.n)}` : '未完'}</h2>` + para(nd.win ? (nd.fell ? `你們倒在${E.draftName(nd.deep)}，倒在沒有頁碼的地方。不過，結局早已寫下，沒有人可以把它擦掉。` : '書合上了。有人在書脊旁邊，輕輕放下一枚書籤。') : '墨水在這裡斷了。系統沒有替這次冒險寫下結局，只在頁邊留了一行小字：「待續？」') + (nd.clean ? para(nd.clean) : st.plot && st.plot.d ? '' : nd.win && !nd.fell && st.players.some(p => p.id === C.HG.id) ? `<div class="say">${av(C.HG)}<div>「結束了呢，」迴觀沒有跟着你們走，「我再留一會。說不定，最後一頁會有我的名字。」</div></div>` : '') +
    `<ul class="fx"><li>走到${st.layer ? E.draftName(st.layer) : '序章'}，經過 ${st.seen.length} 個故事${z.leaps ? `，走進縫裡 ${z.leaps} 次` : ''}</li><li>修補 ${st.tend.m} 次，改寫 ${st.tend.r} 次${st.edT ? `，改過 ${st.edT} 處的字` : ''}</li><li>擲骰 ${z.rolls} 次，成功 ${z.ok} 次，大成功 ${z.crit} 次，大失敗 ${z.fumble} 次</li><li>戰鬥 ${z.fights} 場</li></ul>${nd.win ? st.players.filter(p => p.bk && p.bk.ps).map(p => `<div class="see">${av(p, true)}<p><small class="dim">${esc(p.name)}的後記</small><br>${esc(p.bk.ps)}</p></div>`).join('') : ''}${nd.lost && nd.lost[net.uid] ? para(nd.lost[net.uid]) : ''}${gotKeeps()}${D.takeBox(meta, B.runKey(st.born), DX)}${endWrite()}<div class="row">${st.host === net.uid ? '<button class="go" data-a="again">再來一局</button>' : '<span>等待房主再開一局，或</span>'}<button data-a="leave">回到首頁</button></div>`;
}
function logView() {
  let L = -1; return st.log.slice().reverse().map(e => `${e.L !== L ? `<h4>${(L = e.L) ? E.draftName(L) : '序章'}</h4>` : ''}<div class="lg"><b>${esc(e.h)}</b>${e.c ? `<br>${esc(e.c)}` : ''}${e.r ? `<br><span class="red">${esc(e.r)}</span>` : ''}${e.f ? `<br><span class="dim">${e.f.map(esc).join('，')}</span>` : ''}</div>`).join('');
}
// 走過最後一幕之後，迴觀的東西換一句描寫。只限單人
const LATER = new Map(Object.entries(P.HG_AFTER_X).flatMap(([k, x]) => [C.EQUIP, C.RELICS].filter(T => T[k] && T[k].own).map(T => [T[k], x])));
const later = e => (st.plot && st.plot.d && LATER.get(e)) || e.x;
// 一位角色的全部技能，連來源和限制
const skFrom = (p, k) => (k === 'hit' || k === 'ward' ? '基本' : k === p.skill ? '初始' : k === C.TRAIT_SKILL[p.trait] ? '特質' : k === E.weaponSkill(p) ? (p.hand ? '武器' : '獨有') : p.ai && !C.STARTERS.includes(k) ? '獨有' : '學來');
const skillList = p => { const a = E.skillsOf(p); return `<section class="kit"><h4>技能<small>${a.length} 招${p.ai ? '' : `，其中學來的 ${E.learned(p).length}/${E.LEARN_MAX}`}</small></h4><ul>${a.map(k => { const x = C.SKILLS[k]; return `<li><i class="tag">${skFrom(p, k)}</i><div><b>${x.n}</b><small>${C.STATS[x.st === 'best' ? E.bestStat(st, p) : x.st]}</small><p>${x.d}</p></div></li>`; }).join('')}</ul></section>`; };
// 裝備：五格全部列出，沒有的寫明是空的
const gearList = p => { const ks = Object.keys(C.SLOTS); return `<section class="kit"><h4>裝備<small>${ks.filter(k => p[k]).length}/${ks.length}</small></h4><ul>${ks.map(k => { const e = p[k] && E.gearIn(p, k), arm = k === 'hand' && !e && E.weaponSkill(p); return e ? `<li>${icon(p[k], k)}<div><b>${e.n}</b><small>${C.SLOTS[k]}${e.fg ? '，加工過' : ''}${setOf(p[k]) ? `，套裝「${setName(setOf(p[k]))}」` : ''}</small><p>${e.d}</p><em>${later(e)}</em>${E.fromHome(p, p[k]) ? `<small class="dim">由門外帶來。${GU.backInk}</small>` : ''}${p.kept && p.kept[k] ? `<small class="dim">原本的「${C.EQUIP[p.kept[k].id].n}」由侍從保管，離開這個故事之前可以換回</small>` : ''}${p === me_() && G.giftable(GX(), k) && !e.own ? `<button class="q sm" data-a="gift" data-v="${k}">送給隊友</button>` : ''}</div></li>` : p.ag && p.ag[k] ? `<li class="none aged">${icon(p.ag[k].id, k)}<div><b>${C.EQUIP[p.ag[k].id].n}</b><small>${C.SLOTS[k]}</small><p>變舊了，離開這個故事便復原</p></div></li>` : `<li class="none">${icon('', k, false)}<div><b>空位</b><small>${C.SLOTS[k]}</small>${k === 'hand' ? `<p>${arm ? `以獨有招式「${C.SKILLS[arm].n}」作戰` : '只用基本的「攻擊」'}</p>` : ''}</div></li>`; }).join('')}</ul>${setList(p)}</section>`; };
const inkBtn = () => (G.canInk(GX()) ? '<button class="q sm" data-a="ink">分一點墨給隊友</button>' : '');
// 仍然生效的效果。只列已經發生的
const statusBox = () => { const a = E.statusOf(st); return a.length ? `<section class="stat" aria-label="仍然生效的效果"><h4>仍然生效的效果</h4><dl>${a.map(([n, d]) => `<dt>${esc(n)}</dt><dd>${esc(d)}</dd>`).join('')}</dl></section>` : ''; };
function side() {
  const now = st.phase === 'combat' && (onStage()[0] || {}).id;
  return `<div class="party"><h3>隊伍</h3>${st.phase === 'combat' && st.players.length > 1 ? effTags('all', 'team') : ''}${st.players.map(p => { return `<details class="pl ${p.down ? 'down' : ''}${st.phase === 'combat' && now === p.id ? ' now' : ''}" data-p="${esc(p.id)}" ${openPl === p.id ? 'open' : ''}><summary>${av(p)}<div><b>${esc(p.name)}</b> <small class="dim">${p.down ? '殘頁' : p.away ? '離線，系統代行' : p.out ? '退出了這一場' : ''}${st.purse && !p.ai ? `　墨滴 ${p.ink || 0}` : ''}</small></div><div style="grid-column:1/-1">${bar('生命', p.hp, E.maxHp(st, p), '')}${bar('自我', p.self, E.maxSelf(st, p), 'self')}${st.phase === 'combat' ? effTags(p.id) : ''}</div></summary>${p.bk ? `<div class="sm">行記${p.bk.ti ? `《${esc(p.bk.ti)}》` : ''} ${p.bk.n} 篇${p.bk.x.length ? `，帶着 ${p.bk.x.length} 段經歷` : ''}</div>` : ''}${p.bio || p.ai ? `<div class="sm bio">${esc(p.bio || (p.id === MATE.id ? MATE.look : C.HG.intro))}</div>` : ''}${p.mis ? `<div class="sm"><b class="red">故事記錯了</b>　${esc(p.mis)}</div>` : ''}${statRow(k => E.statOf(st, p, k))}<small class="dim">${C.TRAITS[p.trait].n}：${C.TRAITS[p.trait].d}<br>速度 ${E.speedOf(st, p)}${p.id === C.HG.id ? `<br>知覺滴漏：每局一次，有人快要變成殘頁時，她會出手。首領戰除外。${st.drip ? '這一局已經用過。' : ''}${p.ph ? `<br>同調已用 ${p.ph} 次，下次減 ${p.ph + 1} 點。` : ''}` : ''}</small>${skillList(p)}${gearList(p)}</details>`; }).join('')}</div>${carryBox()}${st.phase === 'combat' ? '' : statusBox()}
  <details class="pl" data-p="bag" ${openPl === 'bag' ? 'open' : ''}><summary style="display:block"><b>${st.purse ? '你的墨滴' : '墨滴'} ${myInk()}　異物 ${st.relics.length}</b>${st.layer ? `<div class="bagrow"><b>字囊</b>${bag() || '<small class="dim">空的</small>'}</div>` : ''}</summary>${inkBtn()}${(st.relics.length ? `<section class="kit"><ul>${st.relics.map((id, i) => `<li>${icon(id, 'relic')}<div><b>${C.RELICS[id].n}</b><p>${C.RELICS[id].d}${C.RELICS[id].fx === 'carbon' ? (copied(st, i) ? `<br>正在複製：<b>${C.RELICS[copied(st, i)].n}</b>` : '<br>還沒有可以複製的異物。下一件得到甚麼，它便學甚麼。') : ''}</p><em>${later(C.RELICS[id])}</em></div></li>`).join('')}</ul></section>` : '<small class="dim">還沒有異物。</small>')}</details>
  <details class="pl" data-p="log" ${openPl === 'log' ? 'open' : ''}><summary style="display:block"><b>紀錄</b></summary><div class="sm">${logView()}</div></details>`;
}
// 敵人倒下：變成黑白，倒在原處。剛打完的一刻才有動作，只播一次；重新載入時直接顯示倒下的樣子
let fought = false, fellPid = -1;
// 迴觀這一刻的表情。受傷的三張本身已經畫好效果，不再疊加
function hgMood() {
  const nd = st.node, p = st.players.find(p => p.id === C.HG.id); if (!p || p.down || nd.type === 'duel') return 'calm';
  const h = p.hp < E.maxHp(st, p) / 2, m = p.self < E.maxSelf(st, p) / 2; if (h || m) return h && m ? 'both' : h ? 'hurt' : 'low';
  if (nd.type === 'rest') return ['calm-unarmed', 'smile', 'calm', 'smile-unarmed', 'interest', 'calm'][(st.pid + (st.born || 0)) % 6]; // 休息時偶爾放下武器
  if (st.phase !== 'result' && st.phase !== 'vote') return 'calm'; const r = nd.roll;
  if (r && r.k === 'crit') return nd.actor === p.id ? 'happy' : 'smile'; if (nd.from === 'combat' && nd.foe) return 'happy';
  if (r && r.good && r.target <= 40) return 'smile'; if (nd.edited || nd.ed || nd.edit || nd.type === 'layer' || (nd.fx || []).some(x => /異物「/.test(x))) return 'interest';
  return 'calm';
}
function game() {
  const nd = st.node, pic = nd.type === 'duel' ? 'blank' : nd.boss && C.BOSSES[nd.boss] ? nd.boss : nd.boss === true ? nd.id : nd.type === 'boss' || (st.bs && st.boss) ? st.boss : st.layer ? st.story : 'blank', bossy = !!C.BOSSES[pic], out = (['cross', 'end'].includes(nd.type) && !(st.bs && st.boss && (nd.type === 'cross' || nd.win))) || between();
  const f = { vote: voteView, combat: combatView, result: resultView, pick: pickView, shop: shopView, end: endView }[st.phase];
  // 迴觀在場的場面放立繪：序章、營火、異文、離別。沒有圖檔時不受影響
  const with_ = st.players.some(p => p.id === C.HG.id && !p.down), intro = !st.layer && !out && nd.type !== 'open' && nd.type !== 'own', mood = intro ? ((nd.type === 'prologue' && nd.k === 0) || nd.type === 'first' ? 'calm' : 'smile') : !with_ ? '' : nd.type === 'duel' || (nd.view && nd.shown[C.HG.id]) || (nd.type === 'end' && nd.win && !nd.fell) ? 'odd' : hgMood();
  const fight = st.phase === 'combat', dead = st.phase === 'result' && nd.from === 'combat' && !!nd.foe; if (dead && fought) fellPid = st.pid; if (fight || st.phase !== 'result') fought = fight; if (dead) fought = false; const stage = f(), solo_ = mood && with_ && (fight || dead) && portrait(C.HG.id, mood), cs = cast(mood, fight && (onStage()[0] || {}).id) || (solo_ ? `<div class="fig talk" style="left:79%${dead ? ';bottom:0' : ''}">${solo_}</div>` : ''), oc = cs || (mood && (mood !== 'calm' || intro || nd.type === 'rest' || nd.type === 'duel' || (nd.say && nd.say.id === C.HG.id)) ? portrait(C.HG.id, mood) : '');
  return { cast: !!cs, fight: fight || dead, pic: intro || ['own', 'open'].includes(nd.type) ? art('sky', 'mute') : art(out ? 'void' : pic, bossy || out ? null : st.mut, st.cors), over: (fight || dead ? `<div class="foe-fig${st.players.length < 3 ? ' few' : ''}${dead ? ' dead' : ''}${dead && fellPid === st.pid && X.fxOn() ? ' drop' : ''}">${foe(fight ? nd.id : nd.foe)}</div>` : '') + oc + (fight ? plate() : ''), stage, side: side() };
}

/* ---------- 畫面更新 ---------- */
// 同一帳號在另一處接手了這個座位：這一處停下，隨時可以改回來
const takenView = () => `<div class="wrap"><header class="top">${TITLE}</header><h1 style="margin-top:32px">已在另一處開啟</h1><p style="margin-top:14px">${net.solo ? '你在另一個分頁打開了單人冒險，所以這一頁停下來了。進度沒有遺失。' : '同一個帳號在另一個分頁或另一部裝置進入了這個房間，所以這一頁停下來了。你仍然在隊伍裡，進度沒有遺失。'}</p><div class="row"><button class="go" data-a="here">改回在這裡玩</button><button class="q" data-a="aside">回到首頁</button></div></div>`;
// 翻到新的一頁：文字逐段浮現；新的一稿，異變會走進標題（見 style.css 的 .ttl）。剛重新載入或接手的第一頁不播。戰鬥有自己的播放次序
let turned = false, wasBetw = false;
// 走進新的事件才翻頁；看結果、分岔口的投票和戰鬥回合都不翻
const newScene = nd => nd.type === 'own' || (st.phase === 'vote' && ['event', 'errand', 'wait', 'tempt', 'rest', 'first', 'song'].includes(nd.type)) || (nd.type === 'node' && nd.step === 1) || nd.kind === 'node' || st.phase === 'shop' || (st.phase === 'combat' && nd.round === 1 && !Object.keys(st.acts || {}).length && !nd.feed.length);
function turnPage() {
  if (newScene(st.node) || st.node.type === 'layer' || (between() && !wasBetw)) X.leaf(); if (st.phase !== 'combat') X.start(); X.flow($('.stage'));
}
let lastHome = '', shownActs = '', lastEp = 0;
// 手機：第二回合起輪到自己時，若招式在畫面以外，捲到剛好看得見「擲骰」。每回合只捲一次，播放完結果才捲
function showActs() {
  if (view !== 'room' || !st || st.phase !== 'combat') return;
  const nd = st.node, b = $('.aim .go:not([disabled])'), key = `${st.born}.${st.stats.fights}.${nd.round}`; if (!b || nd.round < 2 || innerWidth > 820 || shownActs === key || playEnd > performance.now()) return;
  shownActs = key; const y = b.closest('.aim').getBoundingClientRect().bottom + 10 - innerHeight; if (y > 0) scrollBy({ top: y, behavior: calm() ? 'auto' : 'smooth' });
}
function render() {
  if (view === 'room' && net && net.taken) { app.innerHTML = takenView(); return; }
  if (view === 'room' && st && st.phase !== 'lobby') {
    if (!$('.game')) app.innerHTML = `<div class="wrap"><header class="top"><div id="where"></div><span class="sm" id="net"></span><button class="q" data-a="ask">離開</button></header><div class="game"><div class="pic"><div class="bg"></div><div class="over"></div></div>${SPINE}<main class="stage"></main><aside class="side"><div id="side"></div>${chatBox()}</aside></div></div>`;
    if (ime && st.pid === lastPid && $('#bk')) { late = true; return; } ime = false;
    const bk = document.activeElement?.id === 'bk' ? document.activeElement.selectionStart : -1;
    const g = game(), sg = $('.stage'), pic = $('.pic'); for (const [e, x] of [[pic.children[0], g.pic], [pic.children[1], g.over]]) if (e.was !== x) { e.innerHTML = x; e.was = x; } pic.classList.toggle('cast', g.cast); $('.game').classList.toggle('fight', g.fight); $('.game').style.setProperty('--n', st.players.length); $('.game').classList.toggle('crowd', st.players.length > 2);
    const fid = document.activeElement && sg.contains(document.activeElement) ? document.activeElement.dataset : null, fk = fid && fid.a && `[data-a="${fid.a}"]${fid.v ? `[data-v="${fid.v}"]` : ''}`;
    sg.innerHTML = plain(G.offerBar(GX()) + betwBox() + g.stage + gotMates()); $('#where').innerHTML = plain(where()); $('#side').innerHTML = plain(g.side);
    if (st.pid !== lastPid) { const seen = !turned; turned = false; X.stop(); sg.classList.remove('new'); void sg.offsetWidth; if (!X.fxOn() || seen) sg.classList.add('new'); if (scrollY > 120) scrollTo(0, 0); lastPid = st.pid; dice(); ink(); if (!seen) turnPage(); lastEp = st.node.ep || 0; wasBetw = between(); } else if ((st.node.ep || 0) !== lastEp) { lastEp = st.node.ep || 0; if (st.node.ed) X.struck(!!st.node.ed.g); if (bk >= 0 && $('#bk')) $('#bk').focus({ preventScroll: true }); } else if (bk >= 0 && $('#bk')) { $('#bk').focus({ preventScroll: true }); $('#bk').setSelectionRange(bk, bk); } else if (fk) $(`.stage ${fk}`)?.focus();
    N2.redo(); X.flow(sg); X.stamp(sg, pic); if (st.phase === 'combat') setTimeout(showActs, 80); clock(); netLine(); return;
  }
  const was = document.activeElement, act = was?.id, say = $('#say')?.value, key = !act && app.contains(was) && was.dataset.a ? `[data-a="${CSS.escape(was.dataset.a)}"]${was.dataset.v ? `[data-v="${CSS.escape(was.dataset.v)}"]` : ''}` : '', list = $('#look-o')?.scrollTop, box = $('#pick')?.scrollTop;
  const at = document.activeElement?.id === 'roomcode' ? document.activeElement.selectionStart : -1;
  const html = view === 'room' ? (st ? plain(lobby()) : '<div class="wrap"><p style="padding-top:40px">正在連接房間……</p></div>') : { home, chars, edit: editor, book, diary: () => D.diaryView(meta, seeing(), DX, news2, T.bookTree(meta, seeing(), TX()), whoBtn(), dt, T.treeTag(meta, seeing()), dt === 'stat' ? Ta.charView(meta, seeing()) : '') }[view]();
  if (view === 'home' && html === lastHome && $('.home')) return; // 內容一樣便不重畫，以免打斷輸入
  app.innerHTML = html; lastHome = view === 'home' ? html : '';
  if (at >= 0 && $('#roomcode')) { $('#roomcode').focus(); $('#roomcode').setSelectionRange(at, at); }
  if (say) $('#say') && ($('#say').value = say); if (act) document.getElementById(act)?.focus({ preventScroll: true }); else if (key) $(key)?.focus({ preventScroll: true }); if ($('#cut') && cu.o) X2.paint(cu.o, cu.v); filterLooks(); if ($('#pick')) { $('#look-o').scrollTop = list || 0; $('#pick').scrollTop = box || 0; } scrollChat();
}
// 墨跡由濃變淡：只在翻到這一頁或換字時播一次，別人投票時不重播
// 手機改字：把要改的一句移到畫面中間，下面是固定在底部的字
function seeWet() { if (innerWidth <= 820) $('.stage .wet')?.scrollIntoView({ block: $('#bk') ? 'start' : 'center' }); }
function ink() { $('.stage .wet')?.classList.add('fresh'); }
function dice() { const d = $('#die'); if (!d || shownRoll === st.pid || matchMedia('(prefers-reduced-motion:reduce)').matches) return; shownRoll = st.pid; const r = st.node.roll.r; let n = 0; const t = setInterval(() => { const e = $('#die'); if (!e || ++n > 9) { clearInterval(t); if (e) e.textContent = r; } else e.textContent = 1 + Math.floor(Math.random() * 100); }, 55); }
function clock() { const e = $('#clock'); if (!e || !st) return; e.textContent = st.deadline ? `剩餘 ${Math.max(0, Math.ceil((st.deadline - net.now()) / 1000))} 秒` : st.settings.timer && !net.solo && E.humans(st).length > 1 && ['vote', 'combat', 'pick'].includes(st.phase) ? '有人選了才開始倒數' : ''; }
function netLine() { const e = $('#net'); if (e) { e.textContent = online ? '' : '連線中斷，正在重新連接'; e.className = 'sm red'; } }
function scrollChat() { const e = $('#chat'); if (e) e.scrollTop = e.scrollHeight; }
setInterval(clock, 500);
onMissing(() => render());
function go(v) { if (v === 'home' && view !== 'home') homeBg = newBg(); view = v; render(); notice(); scrollTo(0, 0); }

/* ---------- 更新提示 ---------- */
// 換上新版本。先重新下載原本的網址，暫存才會換成新的一份；否則分頁給手機收走之後再開，讀到的仍是舊版
async function renewPage() {
  const u = new URL(location.href); u.searchParams.delete('u'); u.hash = ''; const get = x => fetch(x, { cache: 'reload' }).then(r => r.text()).catch(() => {}), list = [...new Set([u.href, u.origin + u.pathname])];
  await Promise.race([Promise.all(list.map(get)), new Promise(f => setTimeout(f, 5000))]); u.searchParams.set('u', Date.now().toString(36)); location.replace(u);
}
// 一打開便發現是舊版：自動更新一次，每個編號只試一次，仍舊才提示。已經開始遊戲、捏角色或輸入時不會自動跳走
let touched = false; for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => { touched = true; }, { once: true, capture: true });
function found(first) {
  const id = Up.latest.id; let tried = true; try { tried = localStorage.getItem('slop.up') === id; if (!tried) localStorage.setItem('slop.up', id); } catch { /* 記不下便不自動更新，免得不停重載 */ }
  if (first && !tried && view === 'home' && !net && !touched) return renewPage(); notice();
}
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
  if (st && s.v < st.v) return; const was = st; st = s; if (was && was.pid !== s.pid && s.phase !== 'lobby') turned = true;
  if (was && was.phase === 'end' && s.phase === 'lobby') app.innerHTML = '';
  if (s.phase !== 'lobby') { const n = s.notes.filter(i => !meta.notes.includes(i)); if (n.length) { meta.notes.push(...n); saveMeta(); } }
  const mp = s.players.find(p => net && p.id === net.uid), got = [...s.relics, ...(mp ? Object.keys(C.SLOTS).map(k => mp[k]).filter(Boolean) : [])].filter(i => !meta.items.includes(i)); if (got.length) { meta.items.push(...got); saveMeta(); }
  if (s.phase !== 'lobby' && meta.nx && meta.last !== s.born) { meta.nx = 0; saveMeta(); } // 只交代一次
  if (net && net.solo && s.plot && !(s.born < meta.pz)) { // 重看時，原有進度在 mainPlot，重看的進度在 reOf，兩邊分開存
    const q = E.mainPlot(s), r = E.reOf(s), re = r && joinRe(meta.plot.re, r); let up = false;
    if (PLOT_KEYS.some(k => q[k] > (meta.plot[k] || 0))) { for (const k of PLOT_KEYS) meta.plot[k] = Math.max(meta.plot[k] || 0, q[k]); up = true; }
    if (re && re.n && JSON.stringify(re) !== JSON.stringify(joinRe(meta.plot.re))) { meta.plot.re = re; up = true; } if (up) saveMeta();
  }
  if (net && !net.solo && mp && mp.mt) { const m = joinMt(meta.mt, mp.mt); if (JSON.stringify(m) !== JSON.stringify(fitMt(meta.mt))) { meta.mt = { ...meta.mt, ...m }; saveMeta(); } }
  if (mp && mp.dr && !meta.items.includes('~drip')) { meta.items.push('~drip'); saveMeta(); } // 看過一次知覺滴漏，下次便用別的句子
  if (mp && s.phase !== 'lobby' && B.gainKeeps(meta, s, mp)) saveMeta(); // 每一種紀念品得到便收進收藏，不用等到結局
  if (mp && mp.q && s.phase !== 'lobby') {
    const c = curChar();
    if (s.node && s.node.type === 'open' && c && c.id === mp.cid && openedAt !== s.born) { openedAt = s.born; if (unseen()) meta.opened.push(openKey(c)); meta.ops = [...meta.ops, mp.q.o].slice(-5); saveMeta(); }
    if (mp.va) { const v = [...meta.va.filter(id => !mp.va.includes(id)), ...mp.va]; if (v.join() !== meta.va.join()) { meta.va = v; saveMeta(); } } // 見過哪些寫法
    if (s.node && s.node.type === 'coda' && mp && mp.co && JSON.stringify(mp.co[s.story]) !== JSON.stringify(meta.coda[s.story])) { meta.coda = { ...meta.coda, [s.story]: mp.co[s.story] }; saveMeta(); }
    if (mp.nt) { const n = joinNt(meta.nt, mp.nt); if (JSON.stringify(n) !== JSON.stringify(fitNt(meta.nt))) { meta.nt = n; saveMeta(); } }
    if (s.layer) { const w = (s.words || []).filter(w => W.WORDS.includes(w) && !meta.wd.includes(w)); if (w.length) { meta.wd = [...meta.wd, ...w]; saveMeta(); } }
    if ((!was || was.layer !== s.layer || s.phase === 'end') && Ta.note(meta, s, mp)) saveMeta();
  }
  if (mp && s.phase !== 'lobby' && !meta.hd && s.settings.diff > 1 && (s.ending || (s.phase === 'end' && s.node.win))) { meta.hd = 1; saveMeta(); toast('以後可以選「異讀」了。'); } // 用重讀寫下過結局
  if (mp && s.phase !== 'lobby' && mp.sk > meta.sk) { meta.sk = mp.sk; saveMeta(); }
  if (s.phase !== 'lobby' && mp && s.boss && meta.lb !== s.boss) { meta.lb = s.boss; saveMeta(); } // 上一次遇過哪一位首領，下一局那一位的機會略低
  if (s.phase === 'end' && recorded !== s.born && !(meta.last === s.born)) { recorded = s.born; meta.last = s.born; T.fallen(meta, s); meta.runs++; meta.best = Math.max(meta.best, s.layer); if (s.players.some(p => p.id === C.HG.id)) meta.hg++; meta.nx = E.cleanEnd(s.node) ? 1 : 0; if (s.node.win) { meta.wins++; meta.en = noteEnd(meta.en, s, mp, meta.ends.includes(s.node.n), Date.now()); if (!meta.ends.includes(s.node.n)) meta.ends.push(s.node.n); } saveMeta(); }
  // 在大廳短暫離線太久而被移除的人，重新連上時自動回到房間
  if (net && s.phase !== 'lobby' && s.done && mp) keepEdits(s.done);
  if (joined && net && !net.taken && s.phase === 'lobby' && !me_()) { const n = net, c = curChar(); n.dispatch({ type: 'join', char: charFor(c) }).then(ok => ok && n.joined(small(imgs[c.id]), S.outgoing(S.standOf(c.id)))).catch(() => {}); }
  if (mp && s.phase !== 'lobby' && B.record(meta, s, mp, s.phase === 'end')) saveMeta(); // 每走完一稿便記下，中途斷線也不會失去
  if (mp && s.phase !== 'lobby') { const a = B.leftHome(meta, s, mp), b = B.offerTake(meta, s, mp, s.phase === 'end'); if (a || b) saveMeta(); } // 帶着的裝備已經出門；寫下結局之後，記下可以帶走哪些
  cheer(tally(s, s.phase === 'lobby' ? null : mp));
  if (s.phase === 'lobby') { sync(); setPrefs(); }
  if (s.phase !== 'lobby') hear(s);
  if (view === 'room') render();
}
// 行記或行囊改了（例如再來一局），把新的一份帶進房間。每次進大廳只自動更新一次
let synced = '';
function sync(force) {
  const p = me_(), c = myChar(); if (!p || !c || net.taken) return; const q = B.carryOf(meta, c.id, net.solo), key = `${st.born}.${st.pid}`;
  if (!force && (synced === key || (JSON.stringify(q.bk) === JSON.stringify(p.bk || null) && JSON.stringify(q.kit) === JSON.stringify(p.kit || null) && JSON.stringify(q.kp) === JSON.stringify(p.kp || null) && JSON.stringify(T.gwFor(meta, c, net.solo)) === JSON.stringify(p.gw || null) && same({ stats: p.stats }, { st: T.statsOf(meta, c) })))) return;
  synced = key; const n = net; Promise.resolve(n.dispatch({ type: 'join', char: { ...charFor(c), ...(n.solo ? { pl: meta.plot } : {}) } })).catch(() => {});
}
// 出發的選擇：第一次玩，教學和開場都會播；之後記住上次選的。沒有親手選過教學的話，玩過一局便不再播
const prefs = () => ({ diff: 1, timer: 60, guide: true, intro: true, tutorial: !meta.runs, ...Object.fromEntries(Object.entries(meta.pre).filter(([k]) => k !== 't')) });
const prefer = (k, v) => { meta.pre = { ...meta.pre, [k]: v, t: Date.now() }; saveMeta(); };
// 房主每次進入大廳，把記住的選擇套用一次
let preferred = '';
function setPrefs() {
  if (net.taken || st.host !== net.uid || !me_()) return; const key = `${st.born}.${st.pid}`; if (preferred === key) return; preferred = key;
  const q = prefs(); if (q.diff === 3 && !meta.hd) q.diff = 2; if (net.solo) { delete q.timer; delete q.guide; if (E.replaying(st)) delete q.tutorial; } const set = Object.fromEntries(Object.entries(q).filter(([k, v]) => st.settings[k] !== v));
  if (Object.keys(set).length) { const n = net; Promise.resolve(n.dispatch({ type: 'settings', set })).catch(() => {}); }
}
// 記下走過的故事和成就。quiet：不用逐項通知
function tally(s, mp) {
  let up = false; if (s && mp) { const tl = A.noteTl(meta.tl, s, mp, s.done || {}); if (tl) { meta.tl = tl; up = true; } const fl = flagsOf(s, mp).filter(k => !meta.fl.includes(k)); if (fl.length) { meta.fl = [...meta.fl, ...fl]; up = true; } }
  const a = award(meta, Date.now()); if (a.length || up) saveMeta(); return a;
}
const cheer = (a, old) => { const b = net && !net.solo ? a.filter(f => !f.solo) : a; if (b.length) toast(old ? `按以前的紀錄，補回了 ${b.length} 項成就，可以在「收藏」查看。` : b.length > 2 ? `得到 ${b.length} 項成就，可以在「收藏」查看。` : `得到成就${b.map(f => `「${f.n}」`).join('、')}`); };
// 還沒有角色便想出發：先去捏角色，記住原本想做的事，儲存之後接着做
let want = null;
function needChar(t, f) { if (curChar()) return true; want = { t, f }; edit(newChar()); return false; }
function reset() { X.stop(); turned = false; joined = false; st = null; lastPid = -1; chat = []; openPl = null; app.innerHTML = ''; }
function solo(resume) { if (resume && resume.born < meta.pz) resume = null; resume = E.withPlot(resume, meta.plot); if (resume) for (const p of resume.players) if (p.id === 'me') p.known = E.fitNotes(meta.notes); reset(); view = 'room'; net = soloNet(onState, resume, prefs().tutorial, prefs().intro); const c = curChar(); if (!resume) { net.dispatch({ type: 'join', char: { ...charFor(c), pl: meta.plot } }); if (fitPlot(meta.plot).rp && meta.team !== 3) net.dispatch({ type: 'settings', set: { hg: !!(meta.team & 1), mate: !!(meta.team & 2) } }); } render(); scrollTo(0, 0); }
async function enter(code) {
  reset(); view = 'room'; render(); scrollTo(0, 0); const c = curChar(); entering = true; early = null;
  try {
    net = await Fire.openRoom(code, { state: onState, present: p => { present = p; }, online: x => { online = x; netLine(); }, avatars: () => view === 'room' && st && render(), clearChat: () => { chat = []; }, gone: () => { toast('房間已經關閉。'); quit(true); }, chat: m => { chat.push(m); if (chat.length > 80) chat.shift(); const e = $('#chat'); if (e) { e.innerHTML = chatLines(); scrollChat(); } } });
    const ok = await net.dispatch({ type: 'join', char: charFor(c) });
    if (!ok && !me_()) { const why = st && st.phase !== 'lobby' ? '這個房間的冒險已經開始。' : '這個房間已經滿了。'; const n = net; net = null; go('home'); await n.leave(); throw new Error(why); }
    joined = true; if (early) { send(early); early = null; } await S.ready(c.id); await net.joined(small(imgs[c.id]), S.outgoing(S.standOf(c.id)));
    try { localStorage.setItem('slop.room', code); history.replaceState(null, '', `?room=${code}`); } catch { /* 不影響遊玩 */ }
  } catch (e) { if (!net) { reset(); go('home'); } throw e; } finally { entering = false; early = null; }
}
async function quit(gone) { if (st && net && Ta.note(meta, st, me_())) saveMeta(); const n = net; net = null; reset(); try { localStorage.removeItem('slop.room'); if (!globalThis.claude) history.replaceState(null, '', location.pathname); } catch { /* 不影響遊玩 */ } go('home'); if (n && !gone) await n.leave(); }

/* ---------- 對話框 ---------- */
const modal = h => { const m = $('#modal'); m.innerHTML = h ? `<div role="dialog" aria-modal="true">${plain(h)}</div>` : ''; m.hidden = !h; m.querySelector('button,textarea')?.focus({ preventScroll: true }); };
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') modal(''); });
addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('#modal').hidden && $('#pick')) shut(); else modal(''); } if (e.key === 'Enter' && e.target.id === 'look-q' && !e.isComposing) { e.preventDefault(); act.lookown(e.target.dataset.q); } });

/* ---------- 操作 ---------- */
// 玩家親手選過的項目，不再用其他版本留下的原值蓋過
const chose = k => { U.touched.add(k); if (draft.later) delete draft.later[k]; };
// 套用外貌的改動。k 是碰過的格子
const looks = (r, k) => { if (k) U.touched.add(k); draft.look = r.look; if (r.full) toast('特徵最多選三項，請先取消其中一項。'); };
const settle = () => { const r = lookAct.settle(draft.look); looks(r, r.k); };
const shut = () => { settle(); const k = pick.open; pick.open = ''; keep(); $(`[data-a=lookopen][data-v="${k}"]`)?.focus({ preventScroll: true }); };
const lookOf = v => { const [k, i] = v.split(':'); return [k, +i]; };
const act = {
  here: () => guard(async () => { const c = curChar(); if (!await net.claim() && !(await net.dispatch({ type: 'join', char: charFor(c) }) && await net.claim())) toast('暫時未能接手，請再試一次。'); else lastPid = -1; render(); }), aside: () => { quit().catch(() => {}); },
  dtab: v => { dt = v; news2 = false; keep(); if (v === 'tree') toNode(); }, sub: v => { sub[tab] = v; keep(); },
  who: () => modal(`<h2>看誰的行記？</h2><p class="sm dim" style="margin-top:12px">只是翻看，不會更換下一局出發的角色。</p><div class="scroll"><div class="opts whos">${meta.chars.map(c => `<button data-a="whogo" data-v="${esc(c.id)}" class="${c.id === seeing().id ? 'on' : ''}">${av(c)}<span><b>${esc(c.name)}</b><small class="dim">${B.pages(B.bookOf(meta, c.id))} 篇${T.bookDot(meta, c) ? '　<span class="red">有一節可以長</span>' : ''}</small></span></button>`).join('')}</div></div><button class="q" data-a="close">返回</button>`), whogo: v => { did = v; modal(''); if (view === 'tree') from = { v: 'diary', y: 0 }; go(view); if (view === 'tree') toNode(); },
  reload: () => location.reload(), home: () => go('home'), back: () => { settle(); if (view === 'edit' && (dsNew || snap(draft) !== U.was)) modal('<h2>還未儲存</h2><p style="margin-top:12px">現在離開，剛才的改動便會消失。</p><div class="row"><button class="go" data-a="savechar">儲存角色</button><button data-a="backyes">不儲存，離開</button><button class="q" data-a="close">繼續捏</button></div>'); else act.backyes(); }, backyes: () => { modal(''); want = null; go(meta.chars.length ? 'chars' : 'home'); }, chars: () => { want = null; if (!meta.chars.length && !CAST.length) edit(newChar()); else go('chars'); }, book: () => go('book'),
  new: () => (meta.chars.length >= MAX ? toast(`最多保存 ${MAX} 位角色。想再捏，請先刪除一位。`) : edit(newChar())), edit: v => edit({ ...meta.chars.find(c => c.id === v), img: imgs[v] || '' }), hop: v => { const e = $(`#r-${v}`); e.scrollIntoView(); e.querySelector('h2').focus({ preventScroll: true }); }, use: v => { meta.cur = v; saveMeta(); render(); },
  del: v => { const c = meta.chars.find(x => x.id === v); modal(`<h2>刪除${esc(c.name)}？</h2><p style="margin-top:12px">刪除後無法復原。${B.pages(B.bookOf(meta, v)) ? `${esc(c.name)}的行記也會一併刪除，裡面有 ${B.pages(B.bookOf(meta, v))} 篇${Object.keys(B.oldPast(meta, v)).length ? `，另有 ${Object.keys(B.oldPast(meta, v)).length} 段舊頁` : ''}。` : ''}</p><div class="row"><button class="go" data-a="delyes" data-v="${esc(v)}">刪除</button><button data-a="close">取消</button></div>`); },
  delyes: v => { meta.chars = meta.chars.filter(c => c.id !== v); meta.gone.push(v); B.drop(meta, v); setImg(v, ''); S.setStand(v, null); S.setAv(v, null).catch(() => {}); if (meta.cur === v) meta.cur = null; saveMeta(); modal(''); render(); }, close: () => modal(''),
  skill: v => { draft.skill = v; chose('skill'); keep(); }, how: () => modal(HOW), shards: () => modal(SHARDS), tab: v => { tab = v; keep(); if (v === 'shelf') toNode(); }, news: () => { news = !news; keep(); if (news) $('#news').scrollIntoView({ block: 'nearest' }); },
  grow: v => { const i = v.lastIndexOf(':'); if (T.grow(meta, v.slice(0, i), v.slice(i + 1))) { saveMeta(); keep(); } }, growpick: v => { const a = v.split(':'), sk = a.pop(), k = a.pop(), c = meta.chars.find(c => c.id === a.join(':')); if (c && T.choose(meta, c, k, sk)) { saveMeta(); keep(); } }, regrow: v => { T.regrow(meta, v); saveMeta(); keep(); },
  repath: () => send({ type: 'repath', pid: st.pid }), reword: v => send({ type: 'reword', w: v, pid: st.pid }),
  color: v => { draft.color = +v; chose('color'); keep(); }, trait: v => { draft.trait = v; chose('trait'); keep(); }, persona: v => { draft.persona = v; chose('persona'); keep(); }, noimg: () => { clearTimeout(cuT); cuT = 0; draft.img = ''; cu = { o: null, v: null, k: '', own: null, dirty: true }; if (ds) cutTo('stand', true); else keep(); },
  cut: v => { const [k, n] = v.split(':'); if (cu.o) cutSet(X2.fromBar(cu.o, cu.v, k, Math.max(0, Math.min(100, X2.toBars(cu.o, cu.v)[k] + n * 5)))); }, cutof: v => { if (cu.own) { cu.own = { ...cu.own, off: v === 'stand' ? 1 : 0 }; cu.dirty = true; } cutTo(v); }, cutre: () => { if (cu.o) cutSet(cu.k === 'stand' ? X2.fit(cu.o, { x: (S.W - S.HEAD) / 2, y: S.headAt(ds.pics.calm), s: S.HEAD }) : X2.start(cu.o)); },
  gflip: async () => { const x = ds; if (!x || flipping) return; flipping = true; try { const y = await S.flip(x); if (ds === x) { ds = y; dsNew = true; keep(); } } catch { /* 圖片打不開便照舊 */ } flipping = false; },
  gmood: v => { dsMood = v; keep(); }, nog: v => { dsNew = true; if (v === 'calm') { ds = null; if (cu.k === 'stand') { clearTimeout(cuT); cuT = 0; cutTo(cu.own ? 'own' : ''); } } else { ds = { ...ds, pics: { ...ds.pics } }; delete ds.pics[v]; } keep(); },
  more: v => { chose('stats'); if (left() >= 5 && draft.stats[v] < E.STAT_MAX) draft.stats[v] += 5; keep(); }, less: v => { chose('stats'); if (draft.stats[v] > E.STAT_MIN) draft.stats[v] = Math.max(E.STAT_MIN, draft.stats[v] - 5); keep(); },
  lookopen: v => { settle(); pick.open = pick.open === v ? '' : v; keep(); if (pick.open) $('#pick').focus({ preventScroll: true }); if (pick.open && innerWidth > 820) $('#pick').scrollIntoView({ block: 'nearest' }); }, lookdone: () => shut(),
  look: v => { const [k, i] = lookOf(v); looks(lookAct.toggle(draft.look, k, LOOKS[k].o[i]), k); keep(); }, lookoff: v => { const [k, i] = lookOf(v), x = draft.look[k]; looks(lookAct.toggle(draft.look, k, Array.isArray(x) ? x[i] : x), k); keep(); }, lookno: v => { looks(lookAct.none(draft.look, v), v); keep(); }, lookown: v => { looks(lookAct.own(draft.look, v, $('#look-q').value), v); keep(); },
  lookfill: () => { settle(); looks(lookAct.fill(draft.look)); keep(); }, looknone: () => { draft.look = {}; pick.q = {}; for (const k in LOOKS) U.touched.delete(k); keep(); },
  etab: v => { modal(''); settle(); pick.open = ''; if (v === 'stand') { U.back = U.tab; dsMood = 'calm'; } U.tab = v; keep(); const n = $('.tabs'), y = n.getBoundingClientRect().top; if (y < 0) scrollTo(0, scrollY + y - 8); if (document.activeElement === document.body) $('#ed-t').focus({ preventScroll: true }); },
  occ: v => { U.occ = v; keep(); }, fillrest: () => { settle(); const ok = fillRest(draft, T.poolOf(meta, draft)); keep(); toast(ok ? '捏好了，可以逐頁看看。名字、簡介和重要的人，留給你自己寫。' : '每一項都已經由你選好，沒有改動。'); },
  world: v => { draft.tale.w = v; U.worlds = false; chose('w'); keep(); $(v === 'own' ? '#t-n' : '#worlds')?.focus(); }, worlds: () => { U.worlds = !U.worlds; keep(); }, answer: v => { draft.tale.a = v === 'none' ? '' : v; chose('a'); keep(); if (v === 'own') $('#t-at')?.focus(); }, reason: v => { setReason(draft, v); chose('y'); keep(); }, small: v => { chose('s'); draft.tale.s = v !== 'off'; if (v !== 'off') U.own = v === 'own'; keep(); if (v === 'own') $('#t-m')?.focus(); }, kind: v => { draft.tale.k = draft.tale.k === v ? '' : v; keep(); }, dear: () => { U.dear = true; keep(); $('#t-i')?.focus(); },
  preset: v => { chose('stats'); draft.stats = { ...E.PRESETS[+v].st }; keep(); }, zero: () => { chose('stats'); for (const k of K) draft.stats[k] = E.STAT_MIN; keep(); },
  addline: v => { const a = draft.lines[v] && draft.lines[v].length ? draft.lines[v] : ['']; if (a.length < E.LINE_MAX) a.push(''); draft.lines[v] = a; keep(); $(`#l-${v}-${a.length - 1}`)?.focus(); },
  eff: v => { effOpen = effOpen === v ? '' : v; render(); }, update: () => { renewPage(); }, later: () => { Up.snooze(); notice(); },
  savechar: () => { settle(); draft.name = draft.name.trim(); if (!draft.name) { act.etab('id'); $('#c-name').focus(); return toast('請先替角色取一個名字。'); } if (left() >= 5) return modal(`<h2>還有 ${left()} 點未分配</h2><p style="margin-top:12px">沒有分配的點數不會保留到冒險裡，角色會比較吃虧。</p><div class="row"><button class="go" data-a="etab" data-v="stat">返回分配</button><button data-a="saveyes">照樣儲存</button></div>`); act.saveyes(); },
  saveyes: () => { const was = meta.chars.find(c => c.id === draft.id); if (!draft.pts || JSON.stringify(draft.stats) !== ptWas) draft.pts = { ...draft.stats }; draft.stats = was ? was.stats : E.fitStats(draft.pts); cutOut(); if (cu.dirty) S.setAv(draft.id, cu.own); modal(''); draft.t = Date.now(); if (!setImg(draft.id, draft.img)) toast('圖片太大，這部裝置未能保存。'); delete draft.img; if (dsNew) S.setStand(draft.id, ds).then(ok => { if (!ok) toast('這部裝置未能保存立繪，關閉這一頁後便會消失。'); }); if (!U.own) draft.tale.m = ''; draft.look = fitLook(draft.look); draft.lines = E.fitLines(draft.lines); draft.facts = E.fitFacts(draft.facts); draft.tale = Q.fitTale(draft.tale); const i = meta.chars.findIndex(c => c.id === draft.id); if (i >= 0) meta.chars[i] = draft; else meta.chars.push(draft); meta.cur = draft.id; saveMeta(); cheer(tally()); const w = want; want = null; go(!w && meta.chars.length > 1 ? 'chars' : 'home'); if (w) w.f(); },
  io: () => modal(`<h2>備份與還原</h2><p style="margin-top:12px">複製這段文字並收好。日後貼回來，便可還原角色與收藏。立繪太大，不包括在內，請自己保留原圖。</p><textarea id="io" rows="7">${esc(JSON.stringify({ ...meta, imgs }))}</textarea><div class="row" style="margin-top:12px"><button data-a="iocopy">複製</button><button class="go" data-a="ioload">用框內文字還原</button><button class="q" data-a="close">關閉</button></div>`),
  rcok: () => { rcSet([]); render(); }, rcgo: () => { const c = rcGet()[0]; rcSet([]); if (c) { edit(c); act.etab('stat'); } else render(); },
  iocopy: async () => { try { await navigator.clipboard.writeText($('#io').value); toast('已複製。'); } catch { $('#io').select(); toast('請按 Ctrl+C 或長按複製。'); } },
  ioload: () => { try { const d = JSON.parse($('#io').value); if (!Array.isArray(d.chars)) throw 0; d.chars = d.chars.map(fixChar).filter(Boolean); d.gone = []; for (const c of d.chars) if (d.imgs && okImg(d.imgs[c.id])) setImg(c.id, d.imgs[c.id]); delete d.imgs; meta.gone = meta.gone.filter(g => !d.chars.some(c => c.id === g)); merge(d); saveMeta(); modal(''); render(); toast('已還原。'); } catch { toast('這段文字不完整，無法還原。'); } },
  solo: () => { if (needChar('開始單人冒險', () => act.solo())) { if (soloSave()) modal('<h2>放棄上次的冒險？</h2><p style="margin-top:12px">開始新冒險，會覆蓋未完成的進度。</p><div class="row"><button class="go" data-a="soloyes">開始新冒險</button><button data-a="close">取消</button></div>'); else solo(); } }, soloyes: () => { modal(''); const o = soloSave(); if (o) { B.close(meta, B.runKey(o.born)); saveMeta(); } solo(); }, resume: () => solo(soloSave()),
  host: () => needChar('開房', () => act.host()) && guard(async () => enter(await Fire.createRoom(prefs().tutorial, prefs().intro))),
  in: () => guard(async () => { const u = await Fire.googleIn(); await signedIn(u); toast('已登入。角色與收藏會跟着帳號走。'); }),
  out: () => guard(async () => { await Fire.cloudSave(me.uid, meta, join); await Fire.googleOut(); wipe(); render(); toast('已登出。'); }),
  askreplay: () => modal(replayAsk()), replay: v => { modal(''); send({ type: 'settings', set: { re: v === '1' } }); },
  set: (v, d) => { prefer(d.k, +v); send({ type: 'settings', set: { [d.k]: +v } }); },
  swapme: () => modal(swapView(meta.chars, CAST, me_()?.cid, net.solo, { esc, av, max: MAX, trait: c => C.TRAITS[c.trait].n })),
  swapto: v => { modal(''); const c = meta.chars.find(c => c.id === v) || castOf(v), n = net; if (!c || c.id === me_()?.cid) return; meta.cur = v; saveMeta(); guard(async () => { if (!await n.dispatch({ type: 'join', char: { ...charFor(c), ...(n.solo ? { pl: meta.plot } : {}) } })) throw new Error('未能更換角色，請再試一次。'); if (!n.solo) { await S.ready(c.id); await n.joined(small(imgs[c.id]), S.outgoing(S.standOf(c.id))); } render(); }); },
  swapnew: () => { modal(''); quit().catch(() => {}); want = { t: '回到出發之前', f: () => solo() }; edit(newChar()); },
  opt: () => modal(`<h2>設定</h2><label class="ck"><input type="checkbox" data-set="fx" ${X.fxOn() ? 'checked' : ''}><span><b>播放翻頁、標題變化和文字浮現</b><small class="dim">只影響這部裝置。播放時按一下便會跳過。</small></span></label><div class="row"><button class="go" data-a="close">完成</button><button data-a="io">備份與還原</button></div>`), start: () => send({ type: 'start' }),
  copy: async () => { const u = `${location.origin}${location.pathname}?room=${st.code}`; try { await navigator.clipboard.writeText(u); toast('邀請連結已複製。'); } catch { toast(`房號：${st.code}`); } },
  ask: () => modal(`<h2>離開冒險？</h2><p style="margin-top:12px">${net.solo ? '進度已經保存，可以在首頁繼續。' : `${st.phase === 'end' ? '冒險已經結束。最後一人離開後，這個房間便會刪除。' : `這個房間還在進行中，大約會保留 24 小時。這段時間之內，用同一部裝置輸入房號 <b>${esc(st.code)}</b>，便可以回來。</p><p>按「離開」之後，角色會由系統代行，墨滴會平均分給其餘的人，回來時由零開始。只是暫時離開，直接關上這一頁便可以，墨滴會替你留着。`}`}</p><div class="row"><button class="go" data-a="leave">離開</button><button data-a="close">留下</button></div>`), leave: () => { modal(''); quit().catch(() => {}); },
  wet: () => { const v = edNow(); if (v.open && !v.w) v.open = false; else v.open = true; keep(); if (v.open) seeWet(); }, try: v => { edNow().w = v; keep(); ink(); if (v === BLANK) $('#bk')?.focus({ preventScroll: true }); seeWet(); }, unwet: () => { ed = { key: edKey(), open: false, w: null }; keep(); $('.wet')?.focus(); },
  swapask: v => modal(D.askBox(meta, v, DX)), takeit: v => { const i = v.indexOf(':'), b = v.slice(0, i), x = v.slice(i + 1); if (x[0] === 'g' && meta.back.v && meta.back.v !== x.slice(2)) return modal(D.takeAsk(meta, v, DX)); act.takeyes(v); }, takeyes: v => { const i = v.indexOf(':'), id = v.slice(i + 3), t = meta.take.find(t => t.b === v.slice(0, i)); if (!B.take(meta, v.slice(0, i), v.slice(i + 1))) return; saveMeta(); modal(''); keep(); if (v[i + 1] === 'g') toast(D.homeLine(meta, t, id)); }, takelate: v => modal(`<div class="scroll">${D.takeBox(meta, v, DX)}</div>`),
  arm: () => modal(D.armBox(meta, DX)), armyes: v => { const c = myChar(); if (B.pickArm(meta, v, c && c.id)) { saveMeta(); modal(''); sync(true); keep(); } },
  userec: v => send({ type: 'use', x: +v, on: true, pid: st.pid }), offrec: v => send({ type: 'use', x: +v, on: false, pid: st.pid }),
  diary: v => { dt = 'rec'; did = v || (curChar() || {}).id; if (view === 'room') act.leave(); if (meta.pn === 1) { news2 = true; meta.pn = 2; saveMeta(); } else news2 = false; go('diary'); }, sign: v => { const t = $('#dy-ti'), p = $('#dy-ps'), b = B.bookOf(meta, v); B.sign(meta, v, { ti: t ? t.value : b.ti, ps: p ? p.value : b.ps }); saveMeta(); keep(); toast('已儲存。'); },
  todo: v => modal(`<div class="scroll">${D.writeBox(meta, v, DX)}</div>`), old: () => modal(D.oldBox(meta, DX)), giveold: v => { B.giveOld(meta, v); saveMeta(); modal(''); did = v; go('diary'); }, writeold: v => { const i = v.lastIndexOf(':'); B.writeOld(meta, meta.chars.find(c => c.id === v.slice(0, i)), v.slice(i + 1)); saveMeta(); keep(); },
  write: v => { const [k, i, ...o] = v.split(':'); B.write(meta, k, +i, o.join(':')); saveMeta(); modal(''); keep(); }, swap: v => modal(D.swapBox(meta, v, DX)), nowrite: v => { B.write(meta, v, -1); saveMeta(); modal(''); keep(); },
  bring: v => { const c = myChar(), q = B.packOf(meta, c.id, net.solo), n = B.slots(B.pages(B.bookOf(meta, c.id))), a = q.x.includes(v) ? q.x.filter(k => k !== v) : [...q.x, v].slice(-n); B.setPack(meta, c.id, { x: a }); saveMeta(); sync(true); keep(); },
  kit: v => { const c = myChar(), i = v.indexOf(':'), id = v.slice(i + 1); B.setPack(meta, c.id, v === 'nokeep' ? { kp: null } : v.startsWith('keep:') ? { kp: { v: id } } : v.startsWith('back:') ? { k: 'back', v: id } : { k: 'empty', v: undefined }); saveMeta(); sync(true); keep(); }, kitv: v => { const c = myChar(), q = B.packOf(meta, c.id, net.solo); if (!q.kp) return; B.setPack(meta, c.id, { kp: { ...q.kp, w: v } }); saveMeta(); sync(true); keep(); }, rep: v => { if (B.setRep(meta, v)) { saveMeta(); keep(); } },
  strike: v => send({ type: 'strike', w: v, n: st.node.atk && st.node.atk.n, rd: st.node.round, pid: st.pid }),
  bold: v => send({ type: 'bold', on: +v, pid: st.pid }),
  mend: () => send({ type: 'mend', pid: st.pid }), // 缺頁：看清楚被撕走的一行
  eat: () => send({ type: 'eat', pid: st.pid }),
  rewrite: () => { const v = edNow(), w = v.w; if (w === BLANK) { const t = E.okBlank(v.tx); if (!t) { v.no = BLANK_NO[Math.floor(Math.random() * BLANK_NO.length)]; keep(); $('#bk')?.focus(); return; } send({ type: 'word', w, tx: t, pid: st.pid }); if (!net.solo) { v.open = false; v.w = null; keep(); } return; } if (w) send({ type: 'word', w, pid: st.pid }); if (!net.solo) { v.open = false; v.w = null; keep(); } }, askyes: v => send({ type: 'ask', yes: true, n: +v, pid: st.pid }), askno: v => send({ type: 'ask', yes: false, n: +v, pid: st.pid }),
  vote: v => send({ type: 'vote', i: +v, ep: st.node.ep || 0, pid: st.pid }), aim: v => { aim = { ...aim, k: v }; keep(); }, dropsk: v => send({ type: 'pick', i: swap.i, drop: v, pid: st.pid }), noswap: () => { swap = { pid: 0, i: -1 }; keep(); }, keepgear: v => { const i = +v[0]; back.m = +v[1] ? back.m | 1 << i : back.m & ~(1 << i); keep(); }, tune: v => { aim = { ...aim, k: 'guidetune', to: v }; keep(); }, act: v => send({ type: 'act', act: v, pid: st.pid, ...(v === 'guidetune' ? { to: aim.to || 'foe' } : {}) }), pick: v => { const p = me_(); if (st.node.kind === 'skill' && +v !== 9 && p && E.learnFull(p)) { swap = { pid: st.pid, i: +v }; keep(); $('#swap')?.scrollIntoView({ block: 'nearest' }); return; } send({ type: 'pick', i: +v, pid: st.pid }); }, buy: v => { const g = st.node.goods[+v]; if (!st.purse || g.k === 'equip') return st.purse ? share({ type: 'buy', i: +v, pid: st.pid }) : send({ type: 'buy', i: +v, pid: st.pid }); const x = goodOf(g); gkey = G.newKey(); modal(G.buyBox(GX(), +v, x.n, x.d)); },
  buyyes: v => { modal(''); share({ type: 'buy', i: +v, pid: st.pid }); }, poolyes: v => { const n = amt(); modal(''); share({ type: 'pool', i: +v, n, key: gkey, pid: st.pid }); }, poolno: v => { modal(''); share({ type: 'pool', i: +v, n: 0, key: gkey, pid: st.pid }); },
  ink: () => { gkey = G.newKey(); inkTo = (st.players.find(p => !p.ai && p.id !== net.uid && !p.away) || {}).id; modal(G.inkBox(GX(), inkTo)); }, inkto: v => { inkTo = v; modal(G.inkBox(GX(), v, amt())); }, inkyes: () => { const n = amt(); modal(''); share({ type: 'give', to: inkTo, n, key: gkey }); },
  amt: v => { const e = $('#amt'); e.value = Math.max(1, Math.min(+e.max, amt() + +v)); inkAsk(); },
  gift: k => modal(G.gearBox(GX(), k)), offerto: v => { const i = v.indexOf(':'); modal(''); share({ type: 'offer', k: v.slice(0, i), to: v.slice(i + 1), pid: st.pid }); }, giveold2: v => share({ type: 'offer', old: true, to: v, pid: st.pid }), melt: () => share({ type: 'melt' }), unoffer: () => share({ type: 'unoffer' }),
  take: v => share({ type: 'take', yes: true, g: v }), refuse: v => share({ type: 'take', yes: false, g: v }), node: (v, d) => send({ type: 'node', op: d.op, i: +v, n: +v, k: d.k, pid: st.pid }), lore: (v, d) => send({ type: 'lore', op: d.op, ...(v !== undefined ? { n: +v } : {}), pid: st.pid }), own: v => send({ type: 'own', i: +v, pid: st.pid }), ready: () => send({ type: 'ready', pid: st.pid }), show: () => send({ type: 'show', pid: st.pid }), showhg: () => send({ type: 'show', who: C.HG.id, pid: st.pid }), tell: () => send({ type: 'tell', pid: st.pid }), again: () => { if (net.solo && st.born < meta.pz) { net.leave(); return solo(); } send({ type: 'again' }); }
};
// 分墨和湊墨：同一個對話框只算一次（gkey）。動作無效，多數是同一刻有人先做了
let gkey = '', inkTo = '';
const amt = () => { const e = $('#amt'); return e ? Math.max(1, Math.min(+e.max, Math.floor(+e.value) || 1)) : 1; };
const inkAsk = () => { const e = $('#ask-t'); if (e) e.textContent = G.inkAsk(GX(), inkTo, amt()); };
const share = a => guard(async () => { if (net && !await net.dispatch(a)) toast('剛才有人先動了手，這一次沒有做成。墨和裝備都沒有少。'); });
document.addEventListener('input', e => { if (e.target.id === 'amt') inkAsk(); });
// 分墨、收下、湊夠了：彈出一句。剛進來時不補播舊的
let heard = { b: 0, k: 0 };
function hear(s) { const a = s.nt || [], k = a.length ? a[a.length - 1].k : 0; if (heard.b !== s.born) { heard = { b: s.born, k }; return; } const n = a.filter(x => x.k > heard.k && (!x.w || x.w === net.uid)); heard.k = k; if (n.length) toast(n.map(x => x.x).join('\n')); }
function keep() { const y = scrollY; render(); scrollTo(0, y); }
// 首領登場逐句出現：第一下先全部顯示，第二下才翻頁
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'), slow = b && b.dataset.a === 'ready' && X.telling(); if (e.target.closest('.stage')) X.stop(); if (slow) return; if (N2.wait(b)) return; if (b && !b.disabled) act[b.dataset.a]?.(b.dataset.v, b.dataset); });
document.addEventListener('toggle', e => { const d = e.target; if (d.dataset?.ev) openEv[d.open ? 'add' : 'delete'](+d.dataset.ev); if (d.dataset?.p) { if (d.open) openPl = d.dataset.p; else if (openPl === d.dataset.p) openPl = null; } }, true);
// 親手寫字：輸入法未完成時不可改動輸入框，也不可重畫畫面，否則拼到一半的字會不見
let ime = false, late = false;
function inkBlank(el) { const v = edNow(), t = fitBlank(el.value); v.tx = t; v.no = ''; if (el.value !== t) el.value = t; const w = $('.stage .wet'); if (w) { w.textContent = t || nowWord(st.node); w.classList.toggle('new', !!t); } $('#bkn').textContent = leftText(t); }
X2.gestures(() => view === 'edit' && cu.o && [cu.o, cu.v], cutSet);
document.addEventListener('compositionstart', e => { if (e.target.id === 'bk') ime = true; });
document.addEventListener('compositionend', e => { if (e.target.id !== 'bk') return; ime = false; inkBlank(e.target); if (late) { late = false; keep(); } });
document.addEventListener('keydown', e => { if (e.target.id === 'bk' && e.key === 'Enter' && !e.isComposing) { e.preventDefault(); act.rewrite(); } });
document.addEventListener('input', e => { if (e.target.id === 'bk') { if (!e.isComposing && !ime) inkBlank(e.target); return; } const d = e.target.dataset, v = e.target.value; if (e.target.id === 'roomcode') { typed = v; return; }
  if (d.cut && cu.o) return cutSet(X2.fromBar(cu.o, cu.v, d.cut, +v));
  if (d.q) { pick.q[d.q] = v; filterLooks(); }
  if (d.d === 'name') $('#who-n').textContent = v.trim() || '未取名';
  if (d.fact) draft.facts[+d.fact] = v;
  if (d.d) draft[d.d] = v; if (d.t) draft.tale[d.t] = v; if (d.l) { const a = draft.lines[d.l] || (draft.lines[d.l] = ['']); a[+d.i] = v; }
  if (d.s) { chose('stats'); const room = left() + draft.stats[d.s], x = Math.min(+v, Math.floor(room / 5) * 5); draft.stats[d.s] = x; e.target.value = x; $(`#v-${d.s}`).textContent = x; $('#left').textContent = `還有 ${left()} 點`; $('#pd').textContent = presetText(draft); document.querySelectorAll('[data-a=preset]').forEach((b, i) => b.classList.toggle('on', same(draft, E.PRESETS[i]))); for (const k of K) { $(`#m-${k}`).disabled = draft.stats[k] <= E.STAT_MIN; $(`#p-${k}`).disabled = draft.stats[k] >= E.STAT_MAX || left() < 5; } } });
document.addEventListener('change', e => { const t = e.target; if (t.dataset.set === 'fx') return X.setFx(t.checked); if (t.dataset.set) { if (['tutorial', 'intro', 'guide'].includes(t.dataset.set)) prefer(t.dataset.set, t.checked); if (['hg', 'mate'].includes(t.dataset.set)) { const b = t.dataset.set === 'hg' ? 1 : 2; meta.team = t.checked ? meta.team | b : meta.team & ~b; saveMeta(); } } if (t.dataset.set) send({ type: 'settings', set: { [t.dataset.set]: t.checked } });
  if (t.id === 'g-edge') { ds = { ...ds, edge: t.checked }; dsNew = true; keep(); }
  if (t.dataset.g && t.files[0]) { const k = t.dataset.g, d = draft; toast('正在處理圖片……'); S.pack(t.files[0]).then(async p => { if (view !== 'edit' || draft !== d || (k !== 'calm' && !ds)) return; ds = ds ? { ...ds, pics: { ...ds.pics, [k]: p } } : { pics: { [k]: p }, edge: true, at: 0 }; dsNew = true; dsMood = k; if (k === 'calm') { Object.assign(ds, { at: S.headAt(p), hx: undefined, hs: S.HEAD }); ds = { ...ds, ...S.headOf(ds) }; if (cu.own) { cu.own = { ...cu.own, off: 1 }; cu.dirty = true; } await cutTo('stand'); cutOut(); } toast(''); keep(); }).catch(() => toast('這個檔案打不開，或者整張都是透明的，請換一張圖片。')); }
  if (t.id === 'c-img' && t.files[0]) { const d = draft, c = cu; X2.ofFile(t.files[0]).then(async o => { if (view !== 'edit' || draft !== d || cu !== c) return; c.own = { c: o.src, ...X2.start(o) }; await cutTo('own'); cutOut(); keep(); }).catch(() => toast('這個檔案打不開，請換一張圖片。')); } });
/* ---------- 測試碼 ---------- */
const whoAmI = () => (me && !me.guest ? me.uid : '');
function codeAsk(c, bad) {
  const x = Co.CODES[c]; if (x.k === 'undo' && !hasSafe(whoAmI())) return modal(`<h2>沒有備份</h2><p style="margin-top:12px">這部裝置上，這個帳號沒有可以還原的備份。</p><button data-a="close">返回</button>`);
  modal(`<h2>${x.n}？</h2>${x.x.map((t, i) => `<p${i ? '' : ' style="margin-top:12px"'}>${t}</p>`).join('')}<form data-f="code" data-v="${c}"><label>密碼　<input type="password" id="codepw" inputmode="numeric" maxlength="8" autocomplete="off"></label>${bad ? '<p class="red" role="alert">密碼不對，甚麼也沒有改變。</p>' : ''}<div class="row" style="margin-top:12px"><button type="button" data-a="close">取消</button><button class="go">${x.go}</button></div></form>`); $('#codepw').focus();
}
function codeDo(c, pw) {
  const x = Co.CODES[c], now = Date.now(); if (!x) return; if (!Co.pass(pw)) return codeAsk(c, true); let t = '';
  try {
    if (x.k === 'zero') { resetPlot(now); soloDrop(); t = '單人故事已重置，下一局由頭開始。'; }
    if (x.k === 'void') { clearAll(whoAmI(), now); soloDrop(); t = '全部清空了。想還原便輸入 0BACK。'; }
    if (x.k === 'full') { fillAll(whoAmI(), now, m => Co.full(m, { ends: endHow.map(a => a[0]), keeps: [...Q.KEEPS, ...H.ERRAND_KEEPS, LAST_KEEP, REP_LAST, ...MT_KEEPS].map(k => k.id), name: (curChar() || {}).name || '', now })); t = '全部內容已解鎖。想還原便輸入 0BACK。'; }
    if (x.k === 'undo') t = undoAll(whoAmI(), now) ? '已經還原。' : '沒有可以還原的備份。';
  } catch (e) { console.error(e); t = '這部裝置存不下備份，所以甚麼也沒有改變。'; }
  typed = ''; modal(''); lastHome = ''; render(); toast(t);
}
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target.dataset.f;
  if (f === 'chat') { const i = $('#say'), x = i.value.trim(); if (x) { i.value = ''; net.chat(me_()?.name || '？', x).catch(() => toast('訊息未能送出。')); } }
  if (f === 'code') return codeDo(e.target.dataset.v, $('#codepw').value);
  if (f === 'join') { const c = $('#roomcode').value.trim().toUpperCase();
    if (Co.codeOf(c)) return codeAsk(Co.codeOf(c)); if (!/^[A-HJ-NP-Z2-9]{5}$/.test(c)) return toast('房號是五個英文字母或數字，沒有 I、O、0 和 1。'); if (needChar(`加入房間 ${c}`, () => guard(() => enter(c)))) guard(() => enter(c)); } });

addEventListener('error', e => { if (!e.message || /ResizeObserver/.test(e.message)) return; modal(`<h2>這一頁印壞了</h2><p style="margin-top:12px">進度已經保存。請把這個畫面截圖，再重新載入。</p><p class="sm">${VERSION}　${esc(e.message)}　${e.lineno}:${e.colno}</p><button class="go" data-a="reload">重新載入</button>`); });

/* ---------- 啟動 ---------- */
try { const u = new URL(location.href); if (u.searchParams.has('u')) { u.searchParams.delete('u'); history.replaceState(null, '', u); } } catch { /* 不影響遊玩 */ }
watchText(() => [C.HG.name, ...(st ? st.players.map(p => p.name) : []), ...meta.chars.map(c => c.name), draft && draft.name]);
Up.watch(found); follow(() => { if (view === 'home' || view === 'chars' || view === 'book') render(); });
async function signedIn(u) { me = u;  if (u && !u.guest) { merge(await Fire.cloudLoad(u.uid)); useCloud(m => Fire.cloudSave(u.uid, m, join).catch(() => toast('雲端存檔未成功，稍後會再試。'))); merge(await Fire.cloudSave(u.uid, meta, join)); recount(); } cheer(tally()); if (view !== 'room' && view !== 'edit') render(); }
recount(); cheer(tally(), true);
if (cfg) Fire.startFire(cfg, u => { if (!u || u.guest) { me = u; if (view === 'home') render(); } else if (!me || me.uid !== u.uid || me.guest) signedIn(u).catch(e => console.error(e)); });
render();
