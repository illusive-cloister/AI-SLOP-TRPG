// 敵人的習慣：開打時寫在名字下面。規則在 engine.js 的戰鬥一節，數字在這裡
import { mergeInto } from './stories/index.js';
export const CAP = 5, EAT = 1, THORN = 1, HASTE = 8, HASTE_MAX = 40, ODD_HIT = 50, ODD_UP = 2, EYE = 2, BIG = { 1: 1.3, 2: 1.6, 3: 1.75 }, ODD_MIN = 20, STRAY_P = 0.2;
export const HABITS = {
  wolf: { n: '記得你的台詞', d: '同一個人連續兩次對牠用同一招，第二次的傷害減半。輪流用不同的招式。' },
  oven: { n: '甚麼都吃', d: `有人出手失敗，它便恢復 ${EAT} 點生命。它會蓄力。` },
  foam: { n: '一碰就散', d: `每一擊最多只能傷它 ${CAP} 點。多打幾下，比打一下重的好。` },
  shard: { n: '看着傷它的人', d: '只打一個人的招式，必定打剛才傷它最重的那一位。' },
  bull: { n: '收不住腳', d: '牠會蓄力衝撞。衝撞被打斷，或者甚麼也撞不到，牠便要停一個回合。' },
  painted: { n: '換臉', d: '每兩個回合換一張臉，弱點跟着改變。' },
  dragon: { n: '眨眼', d: `睜眼的回合，每一擊多傷牠 ${EYE} 點；閉眼的回合，每一擊少傷 ${EYE} 點。兩種輪流。` },
  ruler: { n: '量度標準', d: '每個回合有一種能力不及格。用那種能力的招式，傷害減半。' },
  statue: { n: '慢工', d: '它每次出手之前，都要先蓄力一個回合，但每一下都很重。' },
  thorn: { n: '碰着便刺', d: `用體魄或靈巧打中它的人，自己失去 ${THORN} 點生命。其他能力的招式碰不到刺。` },
  slipper: { n: '愈跳愈快', d: `每個回合速度 +${HASTE}。用任何減弱它攻擊、減慢它或打斷它的招式，都會令它回到原來的速度。` },
  bones: { n: '記不清歌詞', d: `它每一招都要擲骰，${ODD_HIT} 或以下才打中，但打中會特別痛。` }
};
mergeInto(HABITS, 'HABITS'); // 新故事的在 stories/ 之下，在這裡併入
for (const b of Object.values(mergeInto({}, 'STORY_BOSS')).flatMap(b => (b.alt ? [b, b.alt] : [b]))) Object.defineProperty(HABITS, b.id, { value: b.habit, enumerable: false });
export const CHARGERS = { oven: [1, 0], bull: [0, 1], statue: [1] }; // 每一輪之中：1 是先蓄力、再出大招，0 是普通出手
mergeInto(CHARGERS, 'CHARGERS'); // 新故事的在 stories/ 之下，在這裡併入
