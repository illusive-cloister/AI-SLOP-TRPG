// 捏角色頁：七個頁籤。這裡只負責畫面和「替我捏好其餘的」；按鈕的動作在 main.js。
import * as C from './content.js';
import * as E from './engine.js';
import * as Q from './tales.js';
import * as S from './stand.js';
import { LOOK_KEYS } from './looks.js';
import { QUEST, OWN, OWN_MAX } from './quest.js';
import { GROUPS, OLD_GROUP } from './worlds.js';
import { UI as TU } from './tree.js';
import { lookBox, lookAct, lookCount, lookWords, pick } from './lookbox.js';

export const TABS = { id: '身分', look: '外貌', stat: '能力', trait: '特質', skill: '技能', tale: '來歷', persona: '性格' };
const MORE = TU.more, K = Object.keys(C.STATS), rnd = a => a[Math.floor(Math.random() * a.length)];
// 只影響畫面的狀態。touched 是玩家親手碰過的項目，「替我捏好其餘的」不會改動它們
export const U = { tab: 'id', back: 'id', occ: 'ok', dear: false, own: false, worlds: false, touched: new Set(), was: '' };
export const snap = d => JSON.stringify(d);
export function begin(d, old) {
  Object.assign(U, { tab: 'id', back: 'id', occ: 'ok', dear: !!d.tale.i, own: !!d.tale.m, worlds: false, o: {}, a: {}, was: snap(d) }); pick.open = ''; pick.q = {};
  U.touched = new Set(old ? ['color', 'stats', 'trait', 'skill', 'persona', 'w', 's', 'y', 'a', ...LOOK_KEYS.filter(k => d.look[k] && d.look[k].length)] : []);
}
// 名字、簡介、三件事、重要的人和台詞一律留給玩家自己寫。回傳有沒有改動
export function fillRest(d, pool = E.POOL) {
  const free = k => !U.touched.has(k), was = snap(d), keys = LOOK_KEYS.filter(free);
  if (free('color')) d.color = rnd([0, 1, 2, 3, 4, 5]);
  if (free('stats')) { d.stats = { ...rnd(E.PRESETS).st }; for (let n = left(d, pool), k; n >= 5 && (k = K.filter(k => d.stats[k] < E.STAT_MAX).sort((a, b) => d.stats[b] - d.stats[a])[0]); n -= 5) d.stats[k] += 5; }
  if (free('trait')) d.trait = rnd(C.PLAYABLE); if (free('skill')) d.skill = rnd(C.STARTERS); if (free('persona')) d.persona = rnd(Object.keys(C.PERSONAS));
  if (free('w')) d.tale.w = rnd(Object.keys(Q.WORLDS).filter(k => k !== 'own')); if (free('y')) setReason(d, rnd(Object.keys(Q.REASONS))); if (free('a')) Object.assign(d.tale, { a: rnd(['', ...Object.keys(QUEST[d.tale.y].q.o).slice(1)]), at: '' });
  const l = { ...d.look }; for (const k of keys) delete l[k]; d.look = lookAct.fill(l, keys).look;
  return snap(d) !== was;
}
export const left = (d, pool = E.POOL) => pool - K.reduce((n, k) => n + d.stats[k], 0);
export const same = (d, p) => K.every(k => p.st[k] === d.stats[k]);
export const presetText = d => (E.PRESETS.find(p => same(d, p)) || { d: '自己分配的配點。' }).d;
export const stName = k => (k === 'best' ? '體魄或靈巧' : C.STATS[k]);
const skLine = k => { const x = C.SKILLS[k]; return `<b>${x.n}</b>（${stName(x.st)}）${x.d}<br><em>${x.x}</em>`; };
const chips = (o, a, now, label) => `<div class="chips" role="group" aria-label="${label}">${o.map(([k, n]) => `<button class="${String(now) === String(k) ? 'on' : ''}" aria-pressed="${String(now) === String(k)}" data-a="${a}" data-v="${k}">${n}</button>`).join('')}</div>`;
const names = o => Object.entries(o).map(([k, x]) => [k, x.n]);

const PAGE = {
  id: (d, { esc, av, cut }) => ['有名字就可以出發。其餘的填得愈多，故事愈認得這個角色；不想填的留空就好，日後可以再補。', `<label>名字<input type="text" id="c-name" data-d="name" maxlength="12" value="${esc(d.name)}" placeholder="最多 12 個字"></label>
    <div class="fillbox"><button data-a="fillrest">替我捏好其餘的</button><small class="dim">外貌、能力、特質、技能、來歷和性格會隨機填好。你親手選過的不會改，再按一次會換一套。</small></div>
    <label class="gap">簡介（可不填）<textarea id="c-bio" data-d="bio" rows="3" maxlength="${E.BIO_MAX}" placeholder="例如外表、口頭禪、來自哪裡。最多 ${E.BIO_MAX} 個字">${esc(d.bio)}</textarea></label><small class="dim">多人時，同房的隊友看得到。只供閱讀，故事不會引用。</small>
    <fieldset><legend>無論由誰來說，都不會說錯的三件事（可不填）</legend>${['穿着大一號的雨衣', '總是報時間', '怕天亮'].map((x, i) => `<input type="text" id="f-${i}" data-fact="${i}" maxlength="${E.FACT_MAX}" aria-label="第 ${i + 1} 件事" value="${esc(d.facts[i] || '')}" placeholder="例：${x}">`).join('')}<small class="dim">每件最多 ${E.FACT_MAX} 個字。角色的自我太低時，故事會開始記錯這個人，到時便要靠這三件事認出來。多人時，隊友會看到。</small></fieldset>
    <h3>代表顏色</h3>${chips(['白', '紅', '藍', '黃', '黑', '綠'].map((n, i) => [i, n]), 'color', d.color, '代表顏色')}
    <h3>頭像（可不選）</h3><div class="row"><span id="headav">${av({ ...d, name: d.name || '？' })}</span><label class="grow"><input type="file" id="c-img" accept="image/*" aria-label="頭像圖片" style="width:100%"></label>${d.img ? '<button class="q" data-a="noimg">移除圖片</button>' : ''}</div>${cut || ''}
    <small class="dim">圖片存在這部裝置。多人時會傳一張小圖給同房的隊友看，你離開或斷線便會刪除。</small>`],
  look: (d, { esc }) => [`喜歡的才選，現在選了 ${lookCount(d.look)} 項。`, lookBox(d.look, esc)],
  stat: (d, { pool }) => [`<span id="left" class="red">還有 ${left(d, pool)} 點</span>`, `<p class="sm dim">${MORE}</p><p class="sm">不想自己配點，可以直接選一種，之後仍然可以微調。</p><div class="chips">${E.PRESETS.map((p, i) => `<button class="${same(d, p) ? 'on' : ''}" data-a="preset" data-v="${i}">${p.n}</button>`).join('')}</div><p class="sm" id="pd" style="margin:8px 0 14px">${presetText(d)}</p>${K.map(k => `<div class="alloc"><span>${C.STATS[k]}</span><button id="m-${k}" data-a="less" data-v="${k}" aria-label="${C.STATS[k]}減 5" ${d.stats[k] <= E.STAT_MIN ? 'disabled' : ''}>−</button><input type="range" id="s-${k}" data-s="${k}" aria-label="${C.STATS[k]}" min="${E.STAT_MIN}" max="${E.STAT_MAX}" step="5" value="${d.stats[k]}"><button id="p-${k}" data-a="more" data-v="${k}" aria-label="${C.STATS[k]}加 5" ${d.stats[k] >= E.STAT_MAX || left(d, pool) < 5 ? 'disabled' : ''}>+</button><b id="v-${k}">${d.stats[k]}</b></div>`).join('')}<div class="row" style="margin:8px 0"><button data-a="zero">全部重設</button></div><small class="dim">每項由 ${E.STAT_MIN} 開始，每次加減 5，最多加到 ${E.STAT_MAX}。數字就是判定的基本成功率，冒險途中會成長，最高 ${E.STAT_CAP}。體魄愈高，生命愈多；意志愈高，自我愈多；靈巧愈高，速度愈快。低的能力成長得比較快。</small>`],
  trait: d => ['會影響角色留意到的事和說的話，有時還會想到別人想不到的做法。', `${chips(C.PLAYABLE.map(k => [k, C.TRAITS[k].n]), 'trait', d.trait, '特質')}<div class="note"><b>${C.TRAITS[d.trait].n}</b><p>${C.TRAITS[d.trait].x}</p><p class="sm">效果：${C.TRAITS[d.trait].d}</p><p class="sm">專屬技能：${skLine(C.TRAIT_SKILL[d.trait])}</p></div>`],
  skill: d => ['選一項，冒險一開始便會。', `${chips(C.STARTERS.map(k => [k, C.SKILLS[k].n]), 'skill', d.skill, '起始技能')}<p class="note">${skLine(d.skill)}</p><small class="dim">每人都懂得攻擊和防守，其餘技能來自特質、武器和冒險途中的學習。</small>`],
  tale: (d, { esc }) => { const t = d.tale, w = Q.WORLDS[t.w], r = Q.REASONS[t.y]; return ['決定角色在冒險中遇上的個人故事。想到多少寫多少，留空也有完整的故事。多人時，隊友可能會看到你在這裡填的字。', `<h3>走進去的原因</h3>${chips(names(Q.REASONS), 'reason', t.y, '走進去的原因')}<p class="gap">「${r.q}」</p>${Q.HAS_O.includes(t.y) ? `<label class="sm">${t.y === 'seek' ? '要找誰？' : '要找甚麼東西？'}可以留空<input type="text" id="t-o" data-t="o" maxlength="8" value="${esc(t.o)}" placeholder="${t.y === 'seek' ? '那個人' : '那件東西'}（最多 8 個字）"></label>` : ''}${askBox(t, esc)}
    <h3>角色的世界</h3><p class="sm dim">角色會在說話時提起自己的世界，它也會在途中出現。找不到合適的，可以自己寫。</p><div class="cells one"><button id="worlds" data-a="worlds" class="${U.worlds ? 'on' : ''}" aria-expanded="${!!U.worlds}"><small>${U.worlds ? '先不換，收起來' : `按下去看全部 ${Object.keys(Q.WORLDS).length - 1} 個，或者自己寫`}</small><b>${esc(t.w === 'own' && t.n ? t.n : w.n)}</b></button></div>${U.worlds ? `<div class="wl">${chips([['own', '自己寫']], 'world', t.w, '自己寫角色的世界')}${GROUPS.map(g => `<p class="sm dim gap">${g}</p>${chips(names(Q.WORLDS).filter(([k]) => (Q.WORLDS[k].g || OLD_GROUP[k]) === g), 'world', t.w, g)}`).join('')}</div>` : ''}
    ${t.w === 'own' ? `<label class="sm gap">這個世界叫甚麼？可以留空<input type="text" id="t-n" data-t="n" maxlength="10" value="${esc(t.n)}" placeholder="例如 永夜城（最多 10 個字）"></label><label class="sm gap">那邊隨處可見的一樣東西？可以留空<input type="text" id="t-h" data-t="h" maxlength="10" value="${esc(t.h)}" placeholder="例如 會發光的苔蘚（最多 10 個字）"></label><label class="sm gap">在角色的世界裡，通往故事的缺口是甚麼樣子？<input type="text" id="t-x" data-t="x" maxlength="60" value="${esc(t.x)}" placeholder="${esc(w.x)}"></label>` : `<p class="gap">${w.x}</p>`}
    <h3>來時的小事</h3><p class="sm dim">離開原本的地方之前，留下了一件很小的事。</p>${chips([['world', '跟隨世界'], ['own', '自己寫'], ['off', '不要']], 'small', !t.s ? 'off' : U.own ? 'own' : 'world', '來時的小事')}${!t.s ? '<p class="sm dim gap">故事不會提到這件事。</p>' : U.own ? `<label class="sm gap">用一句話寫下來，最多 ${Q.SMALL_MAX} 個字<input type="text" id="t-m" data-t="m" maxlength="${Q.SMALL_MAX}" value="${esc(t.m)}" placeholder="${esc(w.s)}"></label><small class="dim">留空便跟隨世界的預設。</small>` : `<p class="sm gap">${w.s}</p>`}
    <h3>重要的人或東西</h3>${U.dear ? `<label class="sm">在原本的地方，有沒有重要的人或東西？可以留空<input type="text" id="t-i" data-t="i" maxlength="20" value="${esc(t.i)}" placeholder="最多 20 個字"></label><div class="gap">${chips([['who', '人（或動物）'], ['thing', '東西']], 'kind', t.k, '是人還是東西')}</div><small class="dim">選好之後，故事會用合適的字句來寫。再按一次可以取消。</small>` : '<button data-a="dear">寫下來（可不填）</button>'}`]; },
  persona: (d, { esc }) => { const P = C.PERSONAS[d.persona], k = U.occ, n = C.OCCASIONS[k], a = d.lines[k] && d.lines[k].length ? d.lines[k] : ['']; return ['決定角色說話的語氣。特質和來歷也會影響說話的內容。', `${chips(names(C.PERSONAS), 'persona', d.persona, '性格')}<p class="note">「${P.l.crit[0]}」</p>
    <h3>自訂台詞（可不填）</h3><p class="sm dim">先選場合，再寫角色會說的話。每個場合最多 ${E.LINE_MAX} 句，遊戲會隨機抽一句，並避免連續重複。留空的場合，會按性格、特質和角色的世界來說；寫了的場合，只會說你寫的。</p>${chips(Object.entries(C.OCCASIONS).map(([k, n]) => { const c = (d.lines[k] || []).filter(x => x.trim()).length; return [k, c ? `${n}（${c}）` : n]; }), 'occ', k, '場合')}
    <div class="ln" role="group" aria-label="${n}">${a.map((t, i) => `<input type="text" id="l-${k}-${i}" data-l="${k}" data-i="${i}" maxlength="40" aria-label="${n}，第 ${i + 1} 句" value="${esc(t)}" placeholder="${esc(P.l[k][i])}">`).join('')}${a.length < E.LINE_MAX ? `<button class="q sm" data-a="addline" data-v="${k}">多寫一句（${a.length}/${E.LINE_MAX}）</button>` : ''}</div>`]; }
};
// 每種原因各有一題，選填，只影響文字
function askBox(t, esc) { const q = QUEST[t.y].q, o = OWN[t.y]; return `<div class="gap"><p class="sm"><b>${q.n}？</b>可以不說明，故事一樣讀得通。</p>${chips([...names(q.o), ['own', '自己寫']], 'answer', t.a || 'none', q.n)}${t.a === 'own' ? `<label class="sm gap">${o.q}最多 ${OWN_MAX} 個字<input type="text" id="t-at" data-t="at" maxlength="${OWN_MAX}" value="${esc(t.at)}" placeholder="例如 ${o.eg}"></label><small class="dim">留空便當作不說明。</small>` : ''}</div>`; }
// 換原因。人名、東西和選填題的答案分開記住，換來換去也不會把人名當作東西
export function setReason(d, v) { const t = d.tale, o = U.o || (U.o = {}); if (Q.HAS_O.includes(t.y)) o[t.y] = t.o; const m = U.a || (U.a = {}); m[t.y] = [t.a, t.at]; t.y = v; t.o = o[v] || ''; [t.a, t.at] = m[v] || ['', '']; }
export const SPINE = '<i class="spine" aria-hidden="true"><svg viewBox="0 0 34 82"><path d="M0 0H34V53L17 82L0 53z"/><path class="w" d="M0 0H34L17 29z"/></svg><u></u><svg viewBox="0 0 34 82" transform="scale(1 -1)"><path d="M0 0H34V53L17 82L0 53z"/><path class="w" d="M0 0H34L17 29z"/></svg></i>';
// h：{ esc, av, ds, want, pic 左頁插圖, stand 立繪一頁的內容 }
export function editorView(d, h) {
  const st = U.tab === 'stand', ks = Object.keys(TABS), next = ks[ks.indexOf(U.tab) + 1], [sub, body] = st ? ['可以不放。放一張，角色便會站進冒險的插圖裡。', h.stand] : PAGE[U.tab](d, h), w = lookWords(d.look);
  return `<div class="wrap ed"><header class="top"><b>捏角色</b><button class="q" data-a="back">返回</button></header>${h.want ? `<p class="note">出發之前，先捏一個角色。儲存之後便會${h.want}。</p>` : ''}
  <div class="folio"><div class="leaf${st ? ' st' : ''}"><div class="hold"><div class="pic cast">${h.pic}</div><div class="who"><div class="row"><b id="who-n">${h.esc(d.name.trim() || '未取名')}</b>${st ? '' : `<button class="q" data-a="etab" data-v="stand">${h.ds ? '更換立繪' : '放立繪'}</button>`}</div><p>${[C.TRAITS[d.trait].n, C.SKILLS[d.skill].n, C.PERSONAS[d.persona].n].map(x => `<span>${x}</span>`).join('')}</p><p class="dim looks">${w.map(x => `<span>${h.esc(x)}</span>`).join('')}</p></div></div></div>${SPINE}
  <main class="page"><nav class="tabs" aria-label="捏角色的頁籤">${ks.map(k => `<button data-a="etab" data-v="${k}" class="${U.tab === k ? 'on' : ''}" ${U.tab === k ? 'aria-current="page"' : ''}>${TABS[k]}</button>`).join('')}</nav>
  <h2 id="ed-t" tabindex="-1">${st ? '立繪' : TABS[U.tab]}</h2><p class="dim sub">${sub}</p>${body}
  <div class="foot">${st ? `<button data-a="savechar">儲存角色</button><button class="nx" data-a="etab" data-v="${U.back}">放好了</button>` : next ? `<button data-a="savechar">儲存角色</button><button class="nx" data-a="etab" data-v="${next}">下一步：${TABS[next]}</button>` : '<button class="go" data-a="savechar">儲存角色</button>'}</div></main></div></div>`;
}
