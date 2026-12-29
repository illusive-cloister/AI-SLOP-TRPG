// 走進去的原因：由第一稿延續到第五稿的個人任務。這裡只整理文字和對照表，規則在 src/task.js，代入在 src/tales.js
// sides 兩種態度（只供製作，不可在畫面顯示）；q 捏人頁的選填題，o 是各個選項，n 名稱，其餘是代入的空位
// ask、tasks 第一稿開場；first 第二稿開場三款；second[0]、second[1] 第四稿開場，按態度各兩款；lead[0]、lead[1] 結算，各有完成和未完成；ends 新結局，次序不可改，編號由 2 起，會存進收藏
import { A } from './quest-a.js'; import { B } from './quest-b.js'; import { SEEK, NATURES, CLUE_FOR } from './quest-seek.js';
const held = l => l.map(z => ({ ...z, o: z.o.map(({ say, ...o }) => (say ? { ...o, hold: 1 } : o)) })), L = SEEK.lead;
export const QUEST = {
  seek: { sides: ['相信', '懷疑'], ask: SEEK.ask, q: { n: '那個人是怎樣的人', o: NATURES }, tasks: SEEK.tasks, first: SEEK.first, second: [SEEK.second.trust, SEEK.second.doubt].map(held), lead: [[L.trustDone, L.trustLeft], [L.doubtDone, L.doubtLeft]], ends: { mark: SEEK.ends.mark, line: SEEK.ends.line, way: SEEK.ends.name } },
  ...A, ...B
};
// 中途那一段個人故事，原有三個選項各算哪一種態度。改字和專屬做法不算
export const LEAN = { seek: [-1, 1, -1], prove: [-1, -1, 1], stray: [-1, 1, -1], want: [-1, 1, -1], regret: [1, -1, -1], flee: [-1, 1, -1], duty: [-1, 1, -1] };
export const clueOk = (y, i, a) => y !== 'seek' || !CLUE_FOR[i] || CLUE_FOR[i].includes(Object.hasOwn(NATURES, a) ? a : 'none');
// 怎樣才算做到。畫面用最直接的說法
export const HOW = {
  mark: '在三個不同的故事裡，各繞一次路或歇一次腳。', finish: '把三個故事走到最後，中途不跳到別的故事。', roll: '在三個不同的故事裡，各有一次選了要擲骰的做法，而且成功。',
  edit: '在三個不同的故事裡，各改一次字。改成甚麼都可以。', line: '有些字換上去之後，會多出一條路。找到一個，並且走那條路。', spend: '買東西、改字、加工，合共付出 12 滴墨。'
};
export const OWN_MAX = 12;
// 自己寫：只換掉用得着的空位，其餘照「不說明」。q 題目、eg 例子、f 填法
export const OWN = {
  seek: { q: '那個人有甚麼習慣？', eg: '走路很快', f: x => ({ 便條乙: `${x}。`, 走路: `就是「${x}」這一點`, 見面: `那個人回過頭來，跟你記得的一樣：${x}。` }) },
  prove: { q: '想查清楚甚麼？', eg: '月亮為甚麼是方的', f: x => ({ 題: `「${x}」這件事` }) },
  stray: { q: '本來要去哪裡？', eg: '外婆家', f: x => ({ 去處: x }) },
  want: { q: '拿到之後做甚麼？', eg: '放回原來的架子上', f: x => ({ 為了: `「${x}」這個理由`, 答: `「${x}。」` }) },
  regret: { q: '那是一件怎樣的事？', eg: '沒有去送行', f: x => ({ 那一刻: `「${x}」的那一刻` }) },
  flee: { q: '追你的是甚麼？', eg: '一筆舊債', f: x => ({ 影: `一個身影，正是「${x}」的模樣`, 話: `「你叫我『${x}』，我便是這個名字，」它說，「你跑，我便跟着。」` }) },
  duty: { q: '誰派你來？', eg: '鎮上的郵局', f: x => ({ 人: x }) }
};
// 有填選填題的人，揀任務之前必定讀到一次自己的答案
export const RECALL = { seek: '你想起{那個人}：{便條乙}', prove: '筆記簿的第一頁，寫的就是{題}。', stray: '你本來要去的，是{去處}。', want: '你沒有忘記，{為了}。', regret: '有一刻你一直記得：{那一刻}。', flee: '你回頭看了一眼。遠處是{影}。', duty: '{人}說過的話，你還記得：{臨行}' };
