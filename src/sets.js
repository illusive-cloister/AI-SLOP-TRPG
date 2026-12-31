// 套裝：每個故事一套。加新故事只需在 SETS 加一項；要擴至四件、五件，加長 items，再加 at[4]、at[5] 和對應的效果
// items 必須分屬不同的格，否則穿不齊。at 是湊齊幾件的說明（畫面直接顯示），效果由引擎用 setOn(人, 故事, 件數) 查
import { mergeInto } from './stories/index.js';
import { EQUIP, SLOTS } from './content.js';
import { SET } from './set-text.js';
// 數字集中在這裡，由模擬調校
export const S = { mixMax: 2, mealWin: 3, mealMiss: 1, thinEach: 4, thinMax: 3, chill: 4, chillMax: 12, cold: 15, weak: 2, missUp: 10, missMax: 3, missDmg: 2, ink: 3, cheap: 0.3, ready: 3, prick: 2, wall: 2, third: 3, hum: 10, lull: 40, lullAt: 3 };
const T = (items, d2, d3) => ({ items, at: { 2: d2, 3: d3 } });
export const SETS = {
  hood: T(['axe', 'nightcap', 'cloak'], '每場戰鬥，敵人第一次打中你的一招無效。', `出手時換一招跟上一次不同的，傷害 +1，連續換招可以累積到 +${S.mixMax}。重複同一招便由頭計起。`),
  candy: T(['bone', 'apron', 'pebble'], `打贏一場戰鬥，自己恢復 ${S.mealWin} 點生命。`, `戰鬥中出手失敗，自己恢復 ${S.mealMiss} 點生命。`),
  mermaid: T(['knife', 'veil', 'ticket'], '每場戰鬥，敵人第一次令你失去自我的一招無效。', `每失去 ${S.thinEach} 點自我，傷害 +1，最多 +${S.thinMax}。自我恢復了，傷害便減回來。`),
  snow: T(['furcoat', 'skates', 'shardpin'], `你打中敵人，它的速度 −${S.chill}，下一回合起生效。每場最多 −${S.chillMax}。`, `你打中敵人之後，它的下一招要擲骰，打中的機會少 ${S.cold}%。每一招只計一次。`),
  maze: T(['horns', 'softshoes', 'wings'], '撤退成功，全隊照樣可以拿戰利品。', '你的每一招，成功了都可以打斷蓄力。'),
  skin: T(['needle', 'mirror', 'robe'], '戰鬥一開始，便知道敵人的弱點。', `你每一招打中，都當作擊中弱點，傷害 +${S.weak}。`),
  bird: T(['candle', 'feather', 'tideboots'], `戰鬥中出手失敗，下一次的成功率 +${S.missUp}%，連續失敗可以累積到 +${S.missUp * S.missMax}%。成功後由頭計起。`, `出手失敗之後，下一次打中的傷害也 +${S.missDmg}，可以累積到 +${S.missDmg * S.missMax}。`),
  raksha: T(['quill', 'coalface', 'straw'], `打贏一場戰鬥，多得 ${S.ink} 滴墨。`, `你在攤檔自己付錢，價錢便宜${'一二三四五'[S.cheap * 10 - 1]}成。`),
  perseus: T(['darkcap', 'airsandals', 'satchel'], `用「防守」一類有防護的招式並成功，你下一次打中的傷害 +${S.ready}。`, '用有防護的招式並成功之後，敵人下一招若打在你身上，它自己也受到同樣的傷害。'),
  rapunzel: T(['braid', 'laddershoes', 'thimble'], `敵人打中你，它也失去 ${S.prick} 點生命。`, `戰鬥一開始，全隊已有 ${S.wall} 點防護。`),
  seven: T(['combcrown', 'laces', 'redshoes'], '用過的技能少等一個回合便可以再用，最快是下一回合。', `你每打中 ${S.third} 次，第 ${S.third} 次的傷害計兩次。`),
  sirens: T(['bell', 'mastcoat', 'whistle'], `你出手成功，下一位出手的隊友成功率 +${S.hum}%。獨自一人時，加給自己的下一次。`, `每到第三、第六、第九個回合，敵人那一招要擲骰，打中的機會少 ${S.lull}%。`)
};
mergeInto(SETS, 'SETS'); // 新故事的在 stories/ 之下，在這裡併入
const HOME = Object.fromEntries(Object.entries(SETS).flatMap(([k, x]) => x.items.map(id => [id, k])));
export const setOf = id => (Object.hasOwn(HOME, id) ? HOME[id] : '');
export const setName = k => SET[k].n;
export const itemsOf = k => (Object.hasOwn(SETS, k) ? SETS[k].items : []);
// 這個人身上有這一套的幾件
export const setCount = (p, k) => (p && SETS[k] ? SETS[k].items.filter(id => p[EQUIP[id].k] === id).length : 0);
export const setOn = (p, k, n) => setCount(p, k) >= n;
// 身上每一套的件數（一件起）
export const setsOn = p => [...new Set(Object.keys(SLOTS).map(k => setOf(p[k])).filter(Boolean))].map(k => [k, setCount(p, k)]);
// 換上 id 之後，哪些套裝的效果會多了或沒有了：[故事, 件數, 有沒有]
export function setDiff(p, id) {
  const q = { ...p, [EQUIP[id].k]: id }, out = [];
  for (const k of new Set([setOf(p[EQUIP[id].k]), setOf(id)])) if (k) for (const n of Object.keys(SETS[k].at)) { const a = setOn(p, k, +n), b = setOn(q, k, +n); if (a !== b) out.push([k, +n, b]); }
  return out;
}
// 收藏：三件都得到過，不必同一局
export const setDone = (m, k) => SETS[k].items.every(id => m.items.includes(id));
