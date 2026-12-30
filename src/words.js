// 改字：把事件原文裡墨色未乾的詞換掉，故事便走向另一邊。想改文字，只需要改這個檔案。
import { ALL_ACTS } from './acts/index.js';
import { BLANK } from './blank.js';
import { EDITS2, SAME } from './edits2.js';
import { NEW_WORDS } from './words-new.js';
export { NEW_WORDS };
export { EDITS2 };
export const OLD_WORDS = ['睡', '忘', '笑', '空', '歸', '光'], WORDS = [...OLD_WORDS, ...NEW_WORDS]; // 每一局抽三個舊的、三個新的
export const BAG_MAX = 5, EDIT_INK = 2, WORD_COST = 3; // 字囊最多放幾個字、每次改字用多少墨、攤檔的價錢

// at：原文裡可以改的詞，在原文中只可出現一次。to：接受哪些字；a 是改後的詞，ok 是結果，fx 是效果
// 正文在 src/acts/
export const EDITS = Object.fromEntries(ALL_ACTS.map(a => [a.id, a.edit]));

// 一次改字：{ a 改後的詞, ok, fx }。親手寫的字只有 a
export const toOf = (id, e) => { if (e.w === BLANK) return { a: e.x }; const o = EDITS[id] && EDITS[id].to[e.w], g = goodOf(id, e.w); return o && g && g.a ? { ...o, a: g.a } : o; };
// 每一幕有一至兩個字會多出一條路（good），其餘的只換掉那個詞（plain）。只有前者寫進行記。沒有列在 EDITS2 的是單人劇情：接受的三個字全部算數
export const goodOf = (id, w) => (Object.hasOwn(EDITS2, id) && Object.hasOwn(EDITS2[id].good, w) ? EDITS2[id].good[w] : null);
const strip = x => x.replace(/[\p{P}\p{S}\s]/gu, '');
// 親手寫的字，意思是不是和某個字一樣
export const sameAs = (id, x) => { const t = strip(x); return (t && Object.keys((EDITS2[id] || {}).good || {}).find(w => SAME[w].includes(t) || strip(toOf(id, { w }).a) === t)) || ''; };

// 得到一個字
export const GOT = [
  '衣袖上沾了一個字，擦不掉，但可以摘下來：「{字}」。',
  '有個字從句子裡走失了，跟了你們一段路：「{字}」。',
  '地上有一粒黑色的東西，拾起來才看得出是「{字}」。',
  '有人在這裡把話說到一半，留下了一個「{字}」。',
  '一個「{字}」掛在樹枝上，似乎掛了很久。',
  '你打開掌心，裡面不知何時多了一個「{字}」。',
  '雨水沖出一個「{字}」，筆畫還很完整。',
  '字囊動了一下。裡面多了一個「{字}」，正在找位置坐下。',
  '牆上的一行字少了一個。它在你腳邊：「{字}」。',
  '有個「{字}」輕輕敲了敲你的鞋尖。'
];

/* ---------- 改寫會留下來 ---------- */
// 改後的那一句：由上一個句號之後，到下一個標點為止
export function version(x, was, a) { const i = x.indexOf(was), p = x.slice(0, i), q = x.slice(i + was.length), from = Math.max(p.lastIndexOf('。'), p.lastIndexOf('：'), p.lastIndexOf('」'), p.lastIndexOf('「')) + 1; return `${p.slice(from).replace(/^「/, '')}${a}${q.slice(0, q.search(/[，。」]/))}。`; }
// 走進以前改過的版本：效果減半，向下取整，最少 1；異物和裝備改為墨滴 +3
export function halve(fx) { const o = {}; for (const [k, v] of Object.entries(fx)) if (k === 'relic' || k === 'equip') o.ink = (o.ink || 0) + 3; else o[k] = (o[k] || 0) + Math.sign(v) * Math.max(1, Math.floor(Math.abs(v) / 2)); return o; }
// 遇到另一個版本
export const PAST = [
  '這一頁有人改過。較新的墨寫着：「{版本}」字跡像是{名字}的。',
  '頁底夾着另一種寫法：「{版本}」角落有{名字}的名字，已經乾了很久。',
  '有人低聲反駁：「我聽到的不是這樣。我聽到的是『{版本}』，是{名字}說的。」',
  '牆上刻着一行小字：「{版本}」下面補了一句：{名字}來過。',
  '你總覺得還有另一種說法。想了想，果然有：「{版本}」說的人好像叫{名字}。',
  '路人說起這件事，說法卻不同：「{版本}」問是誰教的，路人說，{名字}。',
  '兩行字疊在一起，下面那行是：「{版本}」你認得{名字}的筆畫。',
  '風翻過一頁，又翻回來。這一次寫的是：「{版本}」頁邊有{名字}留下的指印。',
  '有個孩子在唱歌，歌詞是：「{版本}」孩子說，是{名字}教的，很久以前。',
  '你拾到半張紙，上面寫着：「{版本}」另外半張只剩一個名字：{名字}。'
];
