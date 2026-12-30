// 成就。新增一項只要在 FEATS 加一行：id 編號（日後不可改）、n 名稱、x 達成後的描寫、how 未達成時的提示、ok 用帳號資料判斷是否達成
// solo：與單人故事有關，未達成時不顯示名稱和提示，多人房也不會提起。得到過的記在 meta.ft，不會因為其他資料改變而失去
import { doneOf } from './annals.js';
import { EQUIP, RELICS, NOTES } from './content.js';
import { maxPlot } from './plot.js';
import { KEEPS } from './tales.js';
import { ERRAND_KEEPS } from './shards.js';
import { BLANK } from './blank.js';
import { fitMt, count } from './multi.js';
import { bookOf, pages } from './book.js';
const keeps = (m, list) => m.keeps.filter(k => list.some(x => x.id === k)).length, thick = m => Math.max(0, ...Object.keys(m.books).map(k => pages(bookOf(m, k)))), plot = m => maxPlot(m.plot, m.po), words = m => Object.values(m.tl).reduce((n, t) => n + t.w.length, 0);
const recs = m => [...Object.values(m.books).map(b => b.x), ...Object.values(m.past || {})].flatMap(x => Object.values(x));
const flag = k => m => m.fl.includes(k);
export const FEATS = [
  { id: 'step', n: '頁角的鞋印', x: '第一頁的角落多了一個鞋印。量過了，是你的尺碼。', how: '走完一局，好壞都可以。', ok: m => m.runs >= 1 },
  { id: 'end', n: '有始有終', x: '最後一行寫好之後，你在句號上多按了一下，怕它走掉。', how: '寫下一個結局。', ok: m => m.wins >= 1 },
  { id: 'ends', n: '四個句號', x: '四個句號排在一起，看上去像有人還有話要說。', how: '寫下四種不同的結局。', ok: m => new Set(m.ends).size >= 4 },
  { id: 'half', n: '書架不再搖', x: '六本書站在一起，重量剛好。你推了推書架，它推了推你。', how: '走完六個不同的故事。', ok: m => doneOf(m.tl).length >= 6 },
  { id: 'all', n: '十二枚書籤', x: '十二枚書籤，長短不一，全部露出一截。風吹過來，像有人在點頭。', how: '走完十二個不同的故事。', ok: m => doneOf(m.tl).length >= 12 },
  { id: 'coda', n: '從此以後，又從此以後', x: '同一個故事，你聽過五種收場。說故事的人每次都很肯定。', how: '在同一個故事，看過五種結尾。', ok: m => Object.values(m.tl).some(t => t.e.length >= 5) },
  { id: 'edit', n: '墨未乾', x: '你換了一個字。沒有人發現，只有那個字自己有點緊張。', how: '改動故事裡的一個詞。', ok: m => words(m) >= 1 || Object.keys(m.edits).length >= 1 },
  { id: 'edits', n: '滿手是墨', x: '洗了三次手，水仍然是黑的。你開始覺得這樣也不錯。', how: '留下十五處不同的改寫。', ok: m => words(m) >= 15 },
  { id: 'twice', n: '反覆推敲', x: '同一處，你改過兩種寫法。原來的那個詞站在旁邊，沒有出聲。', how: '把同一處，在不同的冒險改成兩種樣子。', ok: m => Object.values(m.tl).some(t => { const e = t.w.map(w => w.slice(0, w.lastIndexOf(':'))); return new Set(e).size < e.length; }) },
  { id: 'blank', n: '親筆', x: '全書只有這一處是手寫的。筆畫有點抖，但看得出是誰。', how: '把空白的字寫進故事。', ok: m => Object.values(m.edits).some(e => e.w === BLANK) || recs(m).some(r => r.w === BLANK) || m.fl.includes('blank') },
  { id: 'leap', n: '走進夾縫', x: '兩個故事之間很窄。你側着身走過去，衣角留在上一頁。', how: '由一個故事，直接走進另一個。', ok: m => m.fl.includes('leap') || keeps(m, ERRAND_KEEPS) > 0 },
  { id: 'errand', n: '跨頁郵差', x: '你替四個人送過東西。沒有一個地址寫在同一本書裡。', how: '得到四件受託的紀念品。', ok: m => keeps(m, ERRAND_KEEPS) >= 4 },
  { id: 'own', n: '自己的事', x: '走了這麼遠，你終於有空，想一想當初為甚麼進來。', how: '在故事的盡頭，作過三種不同的個人決定。', ok: m => keeps(m, KEEPS) >= 3 },
  { id: 'who', n: '有血有肉', x: '名字以外，還有來歷、小習慣和幾句口頭禪。紙開始有了體溫。', how: '替一位角色寫好簡介、一件不會說錯的事，以及自己的台詞。', ok: m => m.chars.some(c => c.bio && (c.facts || []).some(Boolean) && Object.values(c.lines || {}).some(a => a.some(Boolean))) },
  { id: 'look', n: '輪廓分明', x: '有人在三條街外便認出你。他不認識你，只是認得出。', how: '替一位角色選好十項外貌。', ok: m => m.chars.some(c => Object.values(c.look || {}).filter(v => (Array.isArray(v) ? v.length : v)).length >= 10) },
  { id: 'book', n: '一本有厚度的書', x: '放在桌上時，它會發出「啪」的一聲。你試了好幾次。', how: '一位角色的行記寫到二十一篇。', ok: m => thick(m) >= 21 },
  { id: 'arms', n: '握過的柄', x: '六種握法，手都記得。放下之後，手指還會自己合起來。', how: '用過六種武器。', ok: m => m.items.filter(i => EQUIP[i] && EQUIP[i].k === 'hand' && !EQUIP[i].own).length >= 6 },
  { id: 'odd', n: '奇怪的抽屜', x: '抽屜關不上。裡面的東西各自佔着一個角落，互相不打招呼。', how: '帶過十種異物。', ok: m => m.items.filter(i => RELICS[i] && !RELICS[i].own).length >= 10 },
  { id: 'rise', n: '再站起來', x: '你倒下的地方留着一個人形的摺痕。你已經不在那裡了。', how: '化為殘頁之後，又回到隊伍裡。', ok: m => m.fl.includes('rise') || recs(m).some(r => r.k === 'd') },
  { id: 'hard', n: '逆着字讀', x: '字全部朝着你走過來。你一個一個讀完，才讓它們過去。', how: '在「異讀」寫下結局。', ok: flag('hard') },
  { id: 'far', n: '書脊之外', x: '照理說，書到這裡便完了。你翻了翻，後面還有。', how: '在無限冒險走過第五稿。', ok: m => m.best > 5 },
  { id: 'note', n: '頁邊的人', x: '你讀過十二張頁邊註。寫的人似乎知道會有人讀。', how: '讀過十二張頁邊註。', ok: m => m.notes.filter(i => NOTES[i]).length + count(fitMt(m.mt).s) >= 12 },
  { id: 'crew', n: '一行好幾個人', x: '書頁上有好幾種腳印，深淺不一，方向倒是一樣。', how: '和其他玩家走完一局。', ok: m => m.fl.includes('crew') || fitMt(m.mt).s > 0 },
  { id: 's1', solo: 1, n: '約好的第一件事', x: '一件說好了的小事，你真的做了。有人把這件事記在心裡，沒有說出來。', did: '在單人冒險，做完一件約好的事。', ok: m => plot(m).c >= 1 },
  { id: 's2', solo: 1, n: '翻過那一頁', x: '那一頁比別的都重。你翻過去之後，回頭看了很久。', did: '在單人冒險，做完約好的事，再走到最後一頁。', ok: m => plot(m).d >= 1 },
  { id: 's3', solo: 1, n: '放回原位', x: '你把那一疊紙對齊，放回原位。手離開之後，又伸回去，按了一按。', did: '讀完單人冒險現有的連續故事。', ok: m => plot(m).rp >= 1 }
];
export const fitFt = x => { const o = {}; if (x && typeof x === 'object' && !Array.isArray(x)) for (const [k, t] of Object.entries(x).slice(0, 300)) if (/^[a-z0-9]{1,12}$/.test(k) && Number.isFinite(t) && t > 0) o[k] = t; return o; }; // 不認識的（較新版本得到的）照樣保留
export const joinFt = (a, b) => { const o = fitFt(b); for (const [k, t] of Object.entries(fitFt(a))) o[k] = o[k] ? Math.min(o[k], t) : t; return o; };
export const fitFl = a => [...new Set((Array.isArray(a) ? a : []).filter(k => typeof k === 'string' && /^[a-z]{1,10}$/.test(k)))].slice(0, 40);
// 新達成的。回傳那幾項，並記進 m.ft
export function award(m, now) { const a = FEATS.filter(f => !m.ft[f.id] && f.ok(m)); if (a.length) m.ft = { ...m.ft, ...Object.fromEntries(a.map(f => [f.id, now])) }; return a; }
// 只憑帳號資料看不出的事，途中記下
export function flagsOf(s, mp) {
  const o = [], z = s.stats || {}; if (!mp || s.phase === 'lobby') return o;
  if (z.leaps) o.push('leap'); if (((s.deeds || {})[mp.id] || []).some(r => r.k === 'd')) o.push('rise'); if (Object.values(s.done || {}).some(e => e.w === BLANK)) o.push('blank');
  if (s.phase === 'end') { if (s.node.win && s.settings.diff === 3) o.push('hard'); if (s.players.filter(p => !p.ai).length > 1) o.push('crew'); } return o;
}
const SEAL = ['M12 2L22 21H2z', 'M3 3h18v18H3z', 'M12 1L23 12 12 23 1 12z', 'M2 3h20L12 22z'], MARK = ['M12 11l4 7H8z', 'M8 8h8v8H8z', 'M12 7l5 5-5 5-5-5z', 'M7 7h10l-5 9z'];
const seal = (i, on) => `<svg class="seal${on ? '' : ' no'}" viewBox="0 0 24 24" aria-hidden="true"><path d="${SEAL[i % 4]}"/>${on ? `<path class="in" d="${MARK[(i * 3 + 1) % 4]}"/>` : ''}</svg>`;
export const featItem = (f, m) => { const on = m.ft[f.id], i = FEATS.indexOf(f); return `<li class="ft">${seal(i, on)}<div>${on ? `<b>${f.n}</b><br><em>${f.x}</em><small class="how">達成條件：${f.how || f.did}</small>` : `<span class="dim">▢▢▢▢　${f.solo ? '在單人冒險中，時候到了便會知道。' : f.how}</span>`}</div></li>`; };
