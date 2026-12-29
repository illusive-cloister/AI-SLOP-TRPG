// 只有某些人才想得到或做得到的事：因外貌、技能或特質而多出的選項。文字在 src/acts/ 各故事的 ways。
import { ALL_ACTS } from './acts/index.js';
// 每個事件最多出現一個，不用擲骰，由那個人執行，代價也由那個人承受。
// c 條件：「look:欄位」、「look:欄位:大類」、「skill:技能」、「trait:特質」
// 後髮用 look:back，也可以沿用 look:len（按長短）和 look:style。前髮 front、側髮 side、特殊髮 extra、頭飾 hat
// see 事前的預兆（全隊看見）、t 選項、tend 傾向、ok 結果、okf 效果。{名字} 和外貌的代入詞在這裡都可以用
export const WAYS = Object.fromEntries(ALL_ACTS.map(a => [a.id, a.ways]));
