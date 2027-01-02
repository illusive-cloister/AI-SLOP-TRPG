// 改變玩法的效果。異物（日後還有套裝）只在 fx 寫上效果的代號，在固定的時機由引擎叫一聲；數字集中在這裡
// 時機：start 開打、act 出手前後、foe 敵人出手、miss 敵人落空、spill 恢復溢出、round 回合完結、down 將要倒下
import { RELICS } from './content.js';
export const N = { ink: 10, inkMax: 4, relay: 3, glass: 1.5, glassHurt: 1, late: 15, lateDmg: 2, upside: 0.15, upMax: 3, spillMax: 4 };
// 複寫紙：前一件是甚麼便當作甚麼。前面沒有可以複製的，便甚麼也不是
export function copied(s, i) { for (let j = i - 1; j >= 0; j--) { const r = RELICS[s.relics[j]]; if (r && !r.own && r.fx !== 'carbon') return s.relics[j]; } return s.relics.slice(i + 1).find(id => RELICS[id] && !RELICS[id].own && RELICS[id].fx !== 'carbon') || null; } // 前面沒有，便複製之後得到的第一件
export const active = s => s.relics.map((id, i) => ((RELICS[id] || {}).fx === 'carbon' ? copied(s, i) : id)).filter(id => RELICS[id]);
// 有幾份這種效果。日後套裝在這裡加上自己的來源
export const fxOf = (s, k) => active(s).filter(id => RELICS[id].fx === k).length;
export const inkUp = (s, ink) => Math.min(N.inkMax, Math.floor(ink / N.ink));
