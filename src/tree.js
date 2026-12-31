// 成長樹第一版。編號日後不可改；加新節點只可在枝的末端加。名稱是草擬，可以改
// 帳號樹：走完一個未走完過的故事得一點，一點長一節。加一個故事時，同時在這裡加一節，兩邊數目要相等（測試檢查）
// 每枝三個小節之後才有一個大節（big）。小節的種類可以重複，每種的上限見 README 第二節
// 小節只對自己有效；全隊有份的效果（team）只可放在大節，幾個人長了可以疊加，份數見 share
import { mergeInto } from './stories/index.js';
export const SHELF = {
  write: { n: '多寫幾筆', o: [
    { id: 'w1', n: '多了一行留白', x: '簡介寫完，紙上還有位置。', d: '你的所有角色，配點 +5', pt: 5 },
    { id: 'w2', n: '先看一眼題目', x: '每一頁的開頭，你都會多看一次。', d: '每一稿第一次由你判定時，成功率 +2', edge: 2 },
    { id: 'w3', n: '邊欄也可以寫', x: '沒有人說過邊欄不可以用。', d: '你的所有角色，配點再 +5', pt: 5 },
    { id: 'w4', n: '夾層', x: '封底有一個薄薄的袋，以前一直沒有留意。', d: '挑裝備時多一件可選', gear: 1, big: 1 }] },
  road: { n: '翻慣的書', o: [
    { id: 'r1', n: '坐暖了的位置', x: '空行裡有一處比較平，你記得在哪裡。', d: '歇腳時，你恢復的生命或自我 +1', mend: 1 },
    { id: 'r2', n: '剪角的藥方', x: '這張紙剪了一角，攤主看見便沒有再講價。', d: '你在攤檔買治療，少付 1 滴墨', salve: 1 },
    { id: 'r3', n: '翻頁時縮一縮手', x: '紙邊割過你一次，你就記住了。', d: '每一稿第一場戰鬥的第一回合，你受到的傷害 −1', brace: 1 },
    { id: 'r4', n: '摺起的岔路', x: '你把這一頁摺起來，再打開時，路換了位置。', d: '全隊每局一次，可以重抽眼前的岔路。隊友也有這一節，次數會增加', path: 1, team: 1, big: 1 }] },
  ink: { n: '瓶與墨', o: [
    { id: 'i1', n: '瓶底還有一點', x: '你把瓶子倒過來，等了一會。', d: '出發時，你多 1 滴墨', ink: 1 },
    { id: 'i2', n: '熟客價', x: '攤主伸出三隻手指，看了看你，收回一隻。', d: '你每局第一次買東西，少付 1 滴墨', cheap: 1 },
    { id: 'i3', n: '瓶口沾着的一滴', x: '本來要擦掉的，你把它刮回瓶裡。', d: '出發時，你再多 1 滴墨', ink: 1 },
    { id: 'i4', n: '換一個字頭', x: '抽屜裡的鉛字排得很擠，換一個出來也不會有人發現。', d: '全隊每局一次，第一稿開始時可以換掉手上一個字。隊友也有這一節，次數會增加', word: 1, team: 1, big: 1 }] }
};
mergeInto(SHELF, 'SHELF'); // 新故事的在 stories/ 之下，在這裡併入
// 全隊大節的份數：n 是隊內有這一節的真人數目。第一人 1 份，之後每人 +0.5，向上取整：1、2、2、3
export const share = n => (n > 0 ? Math.ceil((n + 1) / 2) : 0);
// 配點。base 起點，min、max 單項下限和上限，step 每格，top 總上限（平均 50），shelf 和 char 是兩棵樹各自最多能加多少
export const POINTS = { base: 150, min: 15, max: 70, step: 5, top: 250, shelf: 60, char: 40 };
// 一按即用的配點，次序是 體魄、靈巧、知識、意志、魅力，總和 150。名稱和說明照舊
export const PRESET_150 = { 平均: [30, 30, 30, 30, 30], 強壯: [65, 25, 15, 30, 15], 敏捷: [20, 65, 30, 15, 20], 博學: [15, 20, 65, 35, 15], 堅定: [30, 15, 20, 65, 20], 能言善道: [15, 20, 30, 20, 65] };
// 敵人強弱（代替 DIFFS 的 e）；crew 按真人數目再乘一次敵人生命：一至四人
// boss 首領再乘一次；v50 是十二個故事加長之前的數字，走到一半的舊冒險照舊
export const FOES = { e: { 1: 1.03, 2: 1.31, 3: 1.68 }, boss: { 1: 1.1, 2: 1.12, 3: 1.12 }, v50: { 1: 0.95, 2: 1.21, 3: 1.47 }, crew: [1, 1.12, 1.07, 1.07] };
// 角色樹：行記的篇數到了便多長一節，不扣篇數
export const PAGES = [3, 9, 18, 30, 45, 63];
export const CHAR_TREE = {
  body: { n: '走過的路', o: [
    { id: 'b1', n: '鞋底厚了一層', x: '同樣的石子路，這次沒有上次那麼硌腳。', d: '生命上限 +1', hp: 1 },
    { id: 'b2', n: '歇腳多一刻', x: '別人已經站起來了，你還想再坐一會。', d: '全隊每局一次，歇腳時可以做兩件事。隊友也有這一節，次數會增加', rest: 1, team: 1 }] },
  name: { n: '寫下的名字', o: [
    { id: 'n1', n: '筆畫深了一點', x: '名字壓在紙上，背面也摸得到。', d: '自我上限 +1', self: 1 },
    { id: 'n2', n: '有人替你記住', x: '你一時想不起自己是誰。行記翻開，替你答了。', d: '每局一次，自我跌到一半或以下時，恢復 2 點', keep: 2 }] },
  hand: { n: '學會的手勢', o: [
    { id: 'h1', n: '慣用的那隻手', x: '不用想，手已經伸出去了。', d: '這個角色的配點 +5', pt: 5 },
    { id: 'h2', n: '一直記得的一句', x: '很久沒有說過，開口卻沒有忘記。', d: '多帶一項起始技能，不佔學習名額', sk: 1 }] }
};
// 難度收益。end：寫下結局多得的篇數；ink：每走完一個被侵蝕的稿，全隊得幾滴墨；relicAt：走完第幾稿可在三件異物中選一件
export const REWARD = { 1: { end: 2, ink: 0, relicAt: [] }, 2: { end: 4, ink: 3, relicAt: [] }, 3: { end: 7, ink: 3, relicAt: [2, 4] } };
export const MULTI = { foe: 0.08, grownAt: 3, near: 10 }; // 第二位起，每位角色樹長了三節或以上的真人，令敵人生命 +8%；成功率相差 10 以內，由這一局擲得較少的一位擲
export const AID = { diff: 1, each: 1, max: 3 }; // 單人初讀連續失敗，每次生命和自我上限各 +1，最多 +3，寫下結局後歸零
// 畫面用字。{數}{名字}{節} 由程式代入
export const UI = {
  shelf: '書架', tree: '記得的本領', half: '有 {數} 個故事只算了一半，因為是用初讀走完的。同一個故事再走完一次，便補足一節。', shelfX: '每走完一個未走完過的故事，書架便多一節可以長，所有角色都受惠。用初讀走完的，先算半節。', left: '還有 {數} 節可以長', none: '走完下一個新的故事，便可以再長一節。', full: '現有的故事都走完了。書架在等下一本。',
  book: '{名字}的行記', bookX: '行記寫得愈厚，這個角色記得的東西愈多。', next: '再寫 {數} 篇，可以多長一節。', bookFull: '這一本已經長滿了。',
  grow: '長這一節', undo: '重新分配', undoX: '全部收回，重新選過。不用付出任何東西。', lock: '先長上面的一節。', going: '這一局已經出發，改動在下一局才有效。',
  points: '還有 {數} 點未分配', more: '走完新的故事、把行記寫厚，都會有更多點。',
  recount: '能力的點數重新計過了。{名字}擅長的仍然是同一樣，只是每一項都收細了一點。', recountX: '之後走完新的故事、把行記寫厚，點數會慢慢長回來，還可以超過以前。想重新分配，隨時都可以。',
  pickSk: '選一項起始技能',
  first: '你以前走過的故事，已經替你留了位置。書架和行記都有新的東西可以長。',
  path: '重抽岔路', word: '換掉「{字}」', rest: '還可以再做一件事。',
  aid: '上次倒下的地方，你還記得。生命和自我上限各 +{數}。', from: '（{名字}的{節}）'
};

/* ---------- 效果 ---------- */
// p.gw：出發時帶進房間的效果，不在途中改變。小節只對本人有效；team 是全隊的大節，任何一位真人有便有，次數看 share。bp 是兩棵樹給的點數，只用來核對配點總和
import { STARTERS, STATS } from './content.js';
const obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), int = (n, max) => (Number.isFinite(n) ? Math.max(0, Math.min(max, Math.floor(n))) : 0);
export const nodesIn = tree => Object.values(tree).flatMap(b => b.o);
const NUM = ['hp', 'self', 'keep', 'gear', 'edge', 'mend', 'salve', 'brace', 'ink', 'cheap'], TEAM = ['path', 'word', 'rest'], ALL = [...nodesIn(SHELF), ...nodesIn(CHAR_TREE)], total = k => ALL.reduce((n, o) => n + (typeof o[k] === 'number' ? o[k] : 0), 0);
const CAP = Object.fromEntries(NUM.map(k => [k, total(k)])), PT = Math.min(total('pt'), POINTS.top - POINTS.base);
export const nodeWith = k => ALL.find(o => o[k]); // 哪一節帶來這個效果，只用來顯示名稱
export function fitGw(x) {
  x = obj(x); const o = {}, bp = int(x.bp, PT); if (bp) o.bp = bp; if (STARTERS.includes(x.sk)) o.sk = x.sk;
  for (const k of NUM) { const n = int(x[k], CAP[k]); if (n) o[k] = n; }
  const team = {}; for (const k of TEAM) if (obj(x.team)[k]) team[k] = 1; if (Object.keys(team).length) o.team = team;
  const n = int(x.n, nodesIn(CHAR_TREE).length), aid = int(x.aid, AID.max); if (n) o.n = n; if (aid) o.aid = aid; return Object.keys(o).length ? o : null;
}
/* ---------- 配點 ---------- */
const KS = Object.keys(STATS), all = p => KS.reduce((n, k) => n + p[k], 0);
export const sumPt = all;
// 角色的配點：單項和總和都要在範圍之內，否則回傳空值
export const okPts = (p, top = POINTS.top) => !!p && typeof p === 'object' && KS.every(k => Number.isInteger(p[k]) && p[k] >= POINTS.min && p[k] <= POINTS.max) && all(p) <= top;
// 超出可用點數的，由最高的一項開始減
export function trimPts(p, pool) { const o = Object.fromEntries(KS.map(k => [k, p[k]])); while (all(o) > pool) { const k = KS.reduce((b, k) => (o[k] > o[b] ? k : b)); if (o[k] <= POINTS.min) break; o[k] = Math.max(POINTS.min, o[k] - POINTS.step); } return o; }
// 舊角色（起點 200 的時候捏的）按比例換算；擅長和不擅長的次序不變，餘下的點補給減得最多的一項
export function convertPts(st, pool) {
  const { min, max, step } = POINTS, sum = all(st), low = KS.length * min, f = sum > pool ? (pool - low) / (sum - low) : 1, o = {};
  for (const k of KS) o[k] = Math.max(min, Math.min(max, Math.floor((min + (st[k] - min) * f) / step + 1e-9) * step));
  if (sum > pool) while (all(o) + step <= pool) { const c = KS.filter(k => o[k] < max && o[k] < st[k]); if (!c.length) break; o[c.reduce((b, k) => (st[k] - o[k] > st[b] - o[b] ? k : b))] += step; }
  return o;
}
