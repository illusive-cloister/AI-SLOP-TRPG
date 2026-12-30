import { MORE_CLUES, MORE_REASONS, MORE_EDITS } from './reasons.js';
import { EDITS } from './words.js';
import { WAYS } from './ways.js';
import { MORE_WORLDS } from './worlds.js';
import { QUEST, LEAN, RECALL, OWN, OWN_MAX } from './quest.js'; import { ECHOES } from './echo.js'; import { WORDS } from './accents.js';
// 角色的世界、入頁的原因與個人任務的文字。只在這裡改字。
// 代入詞：{名字}、{那個人}、{那件東西}、{小事}、{錯的小事}。玩家填的字一律經 fill() 一次過代入，不會再被當成代入詞。
export const WORLDS = {
  city: { n: '現代都市', x: '便利店最後一排貨架後面，今晚多了一排。汽水、電池、雨傘，每樣都有，每樣的名稱都差了一個字。貨架盡頭沒有牆。', s: '家裡的微波爐停在最後七秒，你一直沒有回去按掉。', w: '家裡的微波爐停在最後八秒。' },
  school: { n: '校園', x: '圖書館角落有一本沒有編號的書。你抽出借閱卡，上面由第一行到最後一行，全部是你的筆跡。最後一行的日期是今天。', s: '你的椅子還斜斜地放着，像是只離開一會。', w: '你的椅子放得很端正。' },
  magic: { n: '劍與魔法', x: '地圖上有一座村莊被塗白了。去過的人都說那裡很好，再問下去，便沒有人說得出好在哪裡。你沿着塗白的邊緣走，草地在那裡筆直地結束。', s: '旅店的人說，會替你把燈留到天亮。', w: '旅店的燈亮着，燈油一點也沒有少。' },
  wuxia: { n: '武俠與古風', x: '走慣了的山路旁多出一間客棧，招牌上的墨還未乾。掌櫃頭也不抬，便把一枚鑰匙推過來：「你的房，早就留好了。」', s: '你的茶只喝了一半，杯口有一個缺角。', w: '你的茶只喝了一半，杯口完好無缺。' },
  space: { n: '科幻與太空', x: '星圖上有一個不該存在的座標，三天來一直回覆你的訊號。你把內容譯出來，是一則睡前故事，講到一半，停在逗號上。', s: '艙門旁貼着一張手寫的字條：記得吃飯。', w: '艙門旁的字條寫着：記得吃飯。字是印刷的。' },
  waste: { n: '末日廢土', x: '倒塌的大樓中間，立着一扇完好的門。門縫裡有燈光，還有剛煮好的飯的香氣。方圓百里，已經很久沒有人煮飯了。', s: '你留了半罐罐頭，蓋子朝下扣着。', w: '你留下的罐頭是滿的。' },
  court: { n: '宮廷與歷史', x: '史書多了一頁，記着明天的事，寫得非常通順。你翻到背面，背面是一條走廊。', s: '案上的信停在最後一句，還欠一個字。', w: '案上的信已經寫完了。' },
  ghost: { n: '神怪與幽冥', x: '黃泉路上多了一個岔口。引路的提着燈照了照，搖搖頭，說自己走了八百年，從來沒有見過這一條。', s: '門前的香燒了一半，煙往屋裡飄。', w: '門前的香燒了一半，煙往屋外飄。' },
  ...MORE_WORLDS,
  own: { n: '自己寫', x: '你面前有一片空白，不大，剛好容得下一個人。', s: '門沒有上鎖，鑰匙還在你的口袋裡。', w: '鑰匙插在門上。' }
};
export const ENTER = [
  '你往前走了一步。腳下的聲音變了，像踩在很厚的一疊信上。', '有一句話說到一半。你聽着聽着，覺得下一句輪到自己。', '你側身擠過去，衣角被甚麼夾了一下，又放開了。', '顏色先淡下去，然後是氣味，最後是你身後的聲音。', '你回頭看了一眼。來路還在，只是變得很薄。',
  '墨味忽然濃了起來。附近沒有人在寫字。', '你閉上眼，數到三。睜開時，三還沒有數完。', '風從前面吹來，翻動了你的頭髮，也翻動了別的東西。', '邊緣很整齊，整齊得有點冷。你小心地跨過去。', '你以為會跌下去，結果只是翻了過去。'
];
// me：對當事人的效果；其餘效果與一般事件相同
export const REASONS = {
  seek: { n: '尋人', q: '有人比我先走進來，沒有回去。', open: '{那個人}比你先走了進去，沒有回來。你記得那天的天氣，記得自己說過「等一會」。',
    clue: ['路邊的石頭疊成三塊，最小的一塊放在最下面。只有{那個人}會這樣疊。', '牆上有人用指甲刻了一個箭嘴，刻得很淺，像是不想麻煩別人。你認得這種客氣。', '有人在前面哼歌，總是在同一個地方走調。你走快了幾步，歌聲也走快了幾步。'],
    t: { n: '遲到的人', x: '有人坐在路口等着，看見{名字}便站起來，拍掉身上的灰。是{那個人}，連站起來時先扶一扶膝蓋的習慣也一樣。\n\n「怎麼現在才來？」對方笑着說，「家裡一切都好，我剛剛才想起。{錯的小事}」', off: '有人坐在路口等着，看見{名字}便站起來，拍掉身上的灰。是{那個人}，連站起來時先扶一扶膝蓋的習慣也一樣。\n\n「怎麼現在才來？」對方笑着說，「家裡一切都好。」{錯的小事}',
      o: [{ t: '問一件只有你們兩個才知道的事', st: 'int', mod: 10, ok: '對方答對了，答得太快，像是早已把答案背好。你點點頭，把答案裡多出來的那個字收進口袋。', okf: { relic: 1 }, no: '對方想了很久，輕聲說：「你希望我怎樣答？」', nof: { self: -3 } },
        { t: '甚麼都不問，並肩走一段路', ok: '你們走了很久，說了很多話。分手時你才發現，路上只有一個人的腳印。', okf: { hpAll: 2, me: -2 } },
        { t: '請隊友替你看清楚', solo: '閉上眼，只聽聲音', ok: '哼歌的時候，那個人沒有走調。{名字}笑了一下，很快便不笑了。', okf: { me: 1, prog: 1 } }] },
    end: { n: '出口之前', x: '那個人跟在你後面，一直跟到最後。前面就是出口。「一起回去吧，」對方說，「我們不是說好了嗎？」',
      o: [{ t: '伸出手，帶對方走', x: '你們一起跨了過去。外面的光很亮，你的手裡握着一張摺得很整齊的紙，還是暖的。{小事}你把紙放在旁邊，多擺了一個位子。', k: '多擺的位子', d: '有時候你覺得它坐着一個人。有時候你覺得，這樣也可以。' },
        { t: '告訴對方，你要找的不是這個人', x: '對方沒有生氣，只是把衣領替你拉好。「那你要快一點，」那個人說，「真的那一個，走路很快。」回去的路上，你看見三塊石頭，最小的一塊在最上面，指着來時的方向。{小事}', k: '放正了的石頭', d: '有人在你之前，已經從這裡回去過了。' }] } },
  prove: { n: '求證', q: '我想知道這到底是甚麼。', open: '你帶了筆記簿，第一頁寫着一個問題。你答應過自己，找到答案便回去。上一次，你也是這樣答應的。',
    clue: ['你在這裡撿到一枝鉛筆，長度和你口袋裡那枝一樣，連咬痕的位置也一樣。', '你量了量兩棵樹的距離，再量一次，結果分毫不差。樹卻明明長得歪歪斜斜。', '你在筆記簿寫下「第一天」。翻到下一頁，已經有人替你寫好了「第二天」。'],
    t: { n: '不是寫給你看的一頁', x: '地上有一頁紙，字很小，排得很密。{名字}拾起來，發現上面記着今天來過這裡的每一個人。\n\n寫到{名字}時，只有兩行：「來處：查無資料。暫時填寫如下。」下面是一句：「{錯的小事}」\n\n後面留着一格，寫着：「如有錯漏，請更正。」',
      o: [{ t: '把錯的地方改正過來', ok: '字一改好，紙便暖了起來。遠處有甚麼停了一停，像是很久沒有人回答過它。', okf: { ink: 6, me: -2 } },
        { t: '找出這一頁是從哪裡掉下來的', st: 'int', mod: 0, ok: '沿着缺口找上去，高處有一整面牆的抽屜，全部標着「暫時」。你打開了其中一個。', okf: { relic: 1 }, no: '抽屜裡有一個更小的你，正在拾起一頁紙。你輕輕把它關上。', nof: { self: -3 } },
        { t: '把紙摺好，放回原處', ok: '你讓它錯着。走遠之後，你有一點高興，覺得有些事只有自己知道。', okf: { me: 2 } }] },
    end: { n: '最後一行', x: '筆記簿寫滿了，只剩最後一行。你知道這裡是怎樣運作的了，至少知道了一半。那個問題的答案，剛好一行寫得下。',
      o: [{ t: '寫下來，帶出去', x: '你寫好了，合上筆記簿。{小事}過了幾天，你把那一行讀給別人聽，對方說：「寫得不錯，後來呢？」你想了想，又買了一本新的。', k: '寫滿的筆記簿', d: '最後一行寫着答案。答案後面有一個很小的問號，不是你加的。' },
        { t: '把最後一行留空', x: '你把筆放下。這裡有很多東西，一輩子都在等別人停下來，不去填滿它。{小事}那本筆記簿一直放在你的案頭，誰問起，你都說還沒有寫完。', k: '空着的一行', d: '長度剛好放得下一個答案，或者一個人的名字。' }] } },
  stray: { n: '誤入', q: '我只是路過。', open: '你只是路過。你以為這是捷徑。',
    clue: ['你看見一塊「出口」的牌子，箭嘴指着你。', '你沿路放下了記號。走了一會，記號整齊地排在你前面。', '有人在遠處喊你回去吃飯。這裡不應該有人知道你還未吃飯。'],
    t: { n: '你家的門', x: '路邊立着一扇門，四周沒有牆。{名字}一眼便認得，那是自己每天推開的門，連卡住的地方也一樣。\n\n門後的一切都在原來的位置。{錯的小事}',
      o: [{ t: '站在門口，喊一聲「我回來了」', st: 'wil', mod: 10, ok: '裡面靜了一會，然後傳來一句練習了很多次的「你回來了」。你道了謝，沒有進去。門邊放着一份給你帶走的東西。', okf: { equip: 1 }, no: '裡面傳來的，是你自己的聲音。', nof: { self: -3 } },
        { t: '進去坐一會，只坐一會', ok: '椅子很舒服，燈光剛剛好。你站起來時花了一點力氣，回頭看，椅面仍然是陷下去的。', okf: { hpAll: 3, me: -2 } },
        { t: '替它把門關好，繼續走', ok: '卡住的地方，要往上提一提才關得上。只有你知道。你走出很遠，還記得手上的重量。', okf: { me: 2 } }] },
    end: { n: '兩扇門', x: '面前有兩扇門。一扇就是你家的門，暖和、安靜，這次甚麼都對了。另一扇只有輪廓，門後聽得見風聲。',
      o: [{ t: '推開自己家的門', x: '你坐下來，吃了飯，睡了很好的一覺。第二天早上，你發現窗外的雲有一邊是直的。你想，原來真的那一扇還在別處，便起身再走了一次。{小事}', k: '直邊的雲', d: '住過一晚的地方，也算住過。' },
        { t: '走進風聲裡', x: '外面很冷，路也不平，你走了很久。最後你伸手一推，門卡住了，要往上提一提。{小事}你從來沒有這樣喜歡過這扇難開的門。', k: '門上的凹痕', d: '剛好是一隻手的大小，剛好是你的手。' }] } }
};
for (const [y, a] of Object.entries(MORE_CLUES)) REASONS[y].clue.push(...a); // 只可接在後面，編號會存進冒險
for (const [y, e] of Object.entries(MORE_EDITS)) REASONS[y].t.edit = e;
Object.assign(REASONS, MORE_REASONS);
for (const [y, q] of Object.entries(QUEST)) REASONS[y].end.o.push(...Object.values(q.ends)); // 新結局接在原有兩個後面，編號 2 至 4
// 誘惑的改字和專屬做法，與事件共用同一套規則。設為不可列舉，所以不會當作事件計算，也不會存進收藏留到下一局
export const temptId = y => 't:' + y;
const hide = (o, k, value) => Object.defineProperty(o, k, { value, enumerable: false });
for (const [y, { t }] of Object.entries(REASONS)) { if (t.edit) hide(EDITS, temptId(y), t.edit); if (t.way) hide(WAYS, temptId(y), [t.way]); }
export const HAS_O = ['seek', 'want']; // 這兩種原因可以填「要找誰」或「要找甚麼東西」
// 由哪一種原因的結局得來
export const keepGroup = id => (REASONS[id.replace(/\d+$/, '')] || { n: '其他' }).n;
export const KEEPS = Object.entries(REASONS).flatMap(([y, r]) => r.end.o.map((o, i) => ({ id: y + i, n: o.k, d: o.d, how: `走進去的原因是「${r.n}」的角色，走完第五稿${i < 2 ? '' : i < 4 ? '，而且做到了答應自己的一件事，' : '，看一路上怎樣選，'}便有機會得到。` })));
// 重要的人或東西。who 人（或動物）、thing 東西、any 未說明類別的舊角色；a 開場、b 誘惑、c 抉擇之後。只給本人看
const DEAR = {
  who: {
    a: ['你想了想{重要}，沒有說出口，然後轉過身去。', '你走了幾步才想起{重要}，腳步慢了一點。', '你在心裡跟{重要}說了一句話，沒有唸出聲。', '你想到{重要}，忽然覺得口袋裡好像少帶了甚麼。', '如果{重要}在這裡，大概會先拉住你，或者先走一步。你分不清是哪一樣。', '你記了一遍{重要}的樣子，又多記一遍，以防萬一。', '有一刻，你覺得{重要}就在身後。你沒有回頭，怕一回頭便走不成。', '你在心裡喚了{重要}一聲，才往前走。', '有些話只適合跟{重要}說。你把它們留着，沒有帶進去。', '你想，這件事要怎樣跟{重要}說起才好。想到一半，路便到了盡頭。'],
    b: ['{重要}也在。你看了一眼，便知道哪裡不對，但說不出來。', '遠一點的地方是{重要}，一直對着你，一次也沒有動。', '你看見{重要}向你走來，走了很久，距離沒有變。', '{重要}也在，臉上的神情是你最想看見的那一種。來得太快了一點。', '你聽見{重要}的聲音。聲音從左邊來，{重要}在右邊。', '{重要}就在不遠處，影子比別的影子淡一點。', '{重要}也在，望着你，像是在等你先想起接下來該做甚麼。', '你認出了{重要}的背影。你繞過去，看見的還是背影。', '{重要}也在，比你記得的還要好看。你退後了半步。', '{重要}叫了你一聲，又叫了一聲。兩聲一模一樣。'],
    c: ['你想起了{重要}。這一次，沒有誰替你寫，是你自己想起的。', '你想起{重要}，有些地方已經記不清了。記不清的地方，你沒有補上去。', '你又想起{重要}。不是最好看的那一刻，是很普通的一刻。', '你有一件事想跟{重要}說。想了想，還是從頭說起比較好。', '你想起{重要}生氣的樣子，忽然覺得很放心。', '{重要}的聲音在你心裡響了一下，跟上一次想起時有一點不同。', '你把{重要}想了一遍。想錯了一處，你笑了笑，改了過來。', '你想起{重要}的時候，沒有甚麼發光，也沒有誰鼓掌。你覺得這樣才對。', '你記得{重要}，包括不太好的部分。', '你想起了{重要}，然後發現自己已經走快了。']
  },
  thing: {
    a: ['你想了想{重要}，確定自己沒有記錯它的樣子，才轉過身去。', '你沒有帶上{重要}。有些東西，留在原處才算是它。', '你閉上眼，還說得出{重要}在哪個位置。', '你走了幾步，手指動了一下，像是還碰得到{重要}。', '你想起{重要}，連光照在上面的樣子也想起來了。', '要是有人問起{重要}，你大概會說：沒甚麼，只是捨不得。', '你在心裡把{重要}擺好，擺正，才往前走。', '你想到{重要}。世上也許有更好的，你沒有去找過。', '你算了算，{重要}在你身後已經有多遠。算到一半，你決定不算了。', '你記得{重要}摸上去的感覺。這種事，寫下來便不準了。'],
    b: ['{重要}也在這裡，新得像從來沒有人碰過。', '你看見了{重要}。你走近一步，它便清楚一點；你停下，它便不再清楚。', '{重要}就在眼前，只是左右調轉了。', '{重要}也在，旁邊還有一件一模一樣的，再旁邊還有。', '你伸手碰了碰{重要}。它輕得像一張紙。', '{重要}也在，擺得很端正，端正得像在等人來看。', '你繞到旁邊看了看{重要}。從側面看，它幾乎沒有厚度。', '{重要}在那裡，沒有影子。別的東西都有。', '你認得{重要}，它卻像是第一次看見你。', '{重要}也在，上面貼着一張小小的標籤，寫着它的名稱，比你叫它的時候多了一個字。'],
    c: ['你想起了{重要}，連舊了的地方也一起想起。', '你記得{重要}在甚麼位置，閉着眼也不會弄錯。', '你想起{重要}。它不特別，只是沒有第二件。', '{重要}摸上去是甚麼感覺，你的手還記得。', '你想了想{重要}，有一處怎樣也想不起來。你任由它空着。', '要是把{重要}換成更好的一件，你一定會知道。', '你想起{重要}，想起它麻煩的地方，忍不住笑了。', '沒有人會為{重要}寫一個故事。你想，那也很好。', '你想起了{重要}。它不會自己變得好看，這一點讓你很安心。', '有一刻你甚麼都沒有想，然後想起了{重要}。']
  },
  any: { a: ['你想了想{重要}，然後才轉過身去。'], b: ['「{重要}也在。」你看了一眼，便知道哪裡不對，但說不出來。'], c: ['你想起了{重要}。這一次，沒有誰替你寫，是你自己想起的。'] }
};
// 玩家自己寫的小事，在尋人與誤入的誘惑中的寫法。全隊看得見
const ECHO = ['地上寫着一行字：「{小事}」字很端正，墨還未乾。', '有人在近處低聲唸：「{小事}」唸完，又從頭唸了一遍，停頓的地方完全一樣。', '風裡飄來一張紙條，寫着：「{小事}」一字不差，連該在哪裡嘆氣也標好了。', '「{小事}」這一句掛在半空，下面留着空位，像是等人把真的東西放上去。', '{名字}還未想起，已經有一個聲音說：「{小事}」說得比{名字}自己記得的還要清楚。', '近處的影子排成一行字：「{小事}」除此之外，這裡沒有別的影子。', '有人把「{小事}」抄了許多遍，鋪在地上當作路。每一遍都沒有抄錯。', '「{小事}」這句話寫得很大，剛好擋住了後面。後面是空的。', '一張標籤繫在半空，寫着：「{小事}」標籤繫着的地方，甚麼也沒有。', '「{小事}」每個字都對。最後多了一個很小的「完」字。'];
const SAME = '一切都和你記得的一樣。太一樣了。';

export const SMALL_MAX = 40;
export const clean = (x, n) => [...String(x == null ? '' : x).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, ' ').trim()].slice(0, n).join('');
// 角色的來歷。w 世界、x 自訂裂口、s 要不要小事、m 自己寫的小事（空白即跟隨世界）、y 原因、o 尋找的人或東西、i 重要的人或東西、k 它是人（who）、東西（thing）還是沒有說明（空白）、n 自己寫的世界名稱、h 那邊常見的東西（只在 w 是 own 時使用）、a 原因的選填題選了甚麼（own 是自己寫，空白是不說明）、at 自己寫的答案。舊角色沒有這些，當作自訂世界、誤入
export function fitTale(t) { t = t && typeof t === 'object' ? t : {}; return { w: Object.hasOwn(WORLDS, t.w) ? t.w : 'own', x: clean(t.x, 60), s: t.s !== false, y: Object.hasOwn(REASONS, t.y) ? t.y : 'stray', o: clean(t.o, 8), i: clean(t.i, 20), m: clean(t.m, SMALL_MAX), k: t.k === 'who' || t.k === 'thing' ? t.k : '', n: clean(t.n, 10), h: clean(t.h, 10), ...answer(t) }; }
const answer = t => { const y = Object.hasOwn(REASONS, t.y) ? t.y : 'stray', a = t.a === 'own' || (t.a !== 'none' && Object.hasOwn(QUEST[y].q.o, t.a)) ? t.a : ''; return { a, at: a === 'own' ? clean(String(t.at ?? '').replace(/[{}「」『』]/g, ''), OWN_MAX) : '' }; };
// 角色本人的描述不夠兩件時，用來歷補上
export const factsOf = p => { const t = taleOf(p), a = []; if (t.w !== 'own') a.push(`來自${WORLDS[t.w].n}的世界`); else if (t.n) a.push(`來自${t.n}`); if (t.s && (t.m || t.w !== 'own')) a.push(`記得出門前的事：${(t.m ? own(t) : WORLDS[t.w].s).replace(/。$/, '').replace(/你/g, '自己')}`); return a; };
export const taleOf = p => p.tale || fitTale();
const fill = (t, m) => t.replace(/\{([^{}]+)\}/g, (a, k) => (k in m ? m[k] : a));
const uniq = a => [...new Set(a)];
// 自己寫的小事：裡面的引號改成『』，結尾沒有標點便補上句號
const own = t => { const m = t.m.replace(/「/g, '『').replace(/」/g, '』'); return m && !/[。！？!?…～~』）)]$/.test(m) ? m + '。' : m; };
// 選填題的空位。沒有選、自己寫卻留空，都用「不說明」
export const slotsOf = t => { const Q = QUEST[t.y].q.o, z = t.a === 'own' ? t.at.replace(/[。，、；！？!?.,\s]+$/, '') : ''; const { n, ...a } = Q[t.a] || Q.none; return { ...a, ...(z ? OWN[t.y].f(z) : {}) }; };
const nest = x => { let d = 0; return x.replace(/[「」]/g, c => (c === '「' ? (d++ ? '『' : c) : --d > 0 ? '』' : c)); }; // 引號之內的引號
const mapOf = p => { const t = taleOf(p); return { 名字: p.name, 那個人: t.o || '那個人', 那件東西: t.o || '那件東西', 重要: t.i, 人: t.y === 'duty' && t.a && (t.a !== 'own' || t.at) ? slotsOf(t).人 : '上司', 字: (p.q && p.q.gw) || '', 小事: !t.s ? '' : t.m ? `你又想起出門前的那件事：${own(t)}` : WORLDS[t.w].s }; };
// 這個人從哪裡來：自己寫的小事；沒有寫便用世界的一句；選了不要，便用走進來的那一段
export const homeOf = p => { const t = taleOf(p), w = WORLDS[t.w]; return !t.s ? (t.w === 'own' && t.x) || w.x : t.m ? own(t) : w.s; };
// 各組句子都有十句，由入頁一句的編號推算，所以同樣會避開最近幾次冒險用過的
const nth = (p, a, d) => a[((p.q && p.q.o || 0) + d) % a.length];
const dear = (p, k, d) => { const t = taleOf(p); return t.i ? fill(nth(p, DEAR[t.k || 'any'][k], d), mapOf(p)) : ''; };

// 以下是只給本人看的文字
export function openText(p, i) { const t = taleOf(p), w = WORLDS[t.w], r = REASONS[t.y]; return [(t.w === 'own' && t.x) || w.x, (!t.s ? '' : t.m ? `你記得出門前的最後一件事：${own(t)}` : w.s) + dear(p, 'a', 0), fill(r.open, mapOf(p)), ENTER[i] || ENTER[0]].filter(Boolean).join('\n\n'); }
export const clueText = (p, i) => fill(REASONS[taleOf(p).y].clue[i], mapOf(p));
// 個人任務的句子：先填選填題的空位，再填名字等
const own2 = (p, x, more) => nest(fill(fill(x, slotsOf(taleOf(p))), { ...mapOf(p), ...more })), questOf = p => QUEST[taleOf(p).y];
// 角色的世界：物和地輪流用；自己寫的世界只用填了的一欄，兩欄都空便不提。i 是句子的位置
const worldBit = (p, e, i) => { const t = taleOf(p), m = t.w === 'own' ? { ...(t.h && { 物: [t.h] }), ...(t.n && { 地: [t.n] }) } : WORDS[t.w], k = ['物', '地'].filter(k => m[k]), n = (p.q && p.q.o || 0) + i; if (!k.length) return null; const c = k[n % k.length], a = m[c]; return { x: e.w[c], m: { [c]: a[Math.floor(n / k.length) % a.length] } }; };
// 要找的正是重要的那一個，便不另外再提，免得說成兩個
const twin = t => HAS_O.includes(t.y) && t.i === t.o;
const dearBit = (p, d) => { const t = taleOf(p); return t.i && !twin(t) ? d[t.k || 'any'] : ''; };
export const taskText = (p, g) => { const t = questOf(p).tasks[g]; return { n: t.n, x: own2(p, t.x) }; };
export const askText = p => { const t = taleOf(p); return own2(p, (t.a && (t.a !== 'own' || t.at) ? RECALL[t.y] + '\n\n' : '') + questOf(p).ask); };
export const partText = (p, m) => { const z = m.k === 1 ? questOf(p).first[m.v] : questOf(p).second[m.d][m.v]; const c = ECHOES[taleOf(p).y], e = m.k === 1 ? c.first[m.v] : c.second[m.d][m.v], b = m.k === 1 ? worldBit(p, e, m.v) : { x: dearBit(p, e.d) }; return { x: own2(p, b && b.x ? z.x.replace(e.at, a => a + b.x) : z.x, b && b.m), o: z.o.map(o => ({ t: own2(p, o.t), ok: own2(p, o.ok) })) }; };
// 進度的一句。s 步驟、m 還未找到、d 找到了
export const stepText = (p, c) => { const t = questOf(p).tasks[p.q.g], i = +c[1]; return own2(p, c === 'd' ? t.done : c[0] === 'm' ? t.miss[i] : t.step[i]); };
export const leadText = (p, lean) => { const i = lean > 0 ? 0 : 1, b = worldBit(p, ECHOES[taleOf(p).y].lead[i], 3 + i); return own2(p, questOf(p).lead[i][p.q.gd ? 0 : 1] + (b ? b.x : ''), b && b.m); };
export const temptLine = p => { const t = taleOf(p); return twin(t) ? '' : dear(p, 'b', 3); };
export function endText(p, i) { const t = taleOf(p), e = dearBit(p, ECHOES[t.y].ends[i]), d = e ? own2(p, e) : dear(p, 'c', 7); const x = REASONS[t.y].end.o[i].x; return (i > 1 ? own2(p, x) : fill(x, mapOf(p))) + (d ? '\n\n' + d : ''); }
// 全隊看見的誘惑。原因相同的人共用一段
// 個人故事改字之後的句子，同樣要代入名字和要找的人或東西
export const temptFill = (ps, x) => fill(x, { 名字: ps.map(p => p.name).join('、'), 那個人: uniq(ps.map(p => taleOf(p).o || '那個人')).join('，又是'), 那件東西: uniq(ps.map(p => taleOf(p).o || '那件東西')).join('和') });
export function temptNode(y, ps, solo) {
  const t = REASONS[y].t, small = ps.filter(p => taleOf(p).s), mine = small.filter(p => taleOf(p).m), used = [], page = y === 'prove';
  const wrong = uniq(small.filter(p => page || !taleOf(p).m).map(p => (taleOf(p).m ? `${own(taleOf(p))}（完）` : WORLDS[taleOf(p).w].w)));
  // 自己寫的小事各自成段，每人用不同的一句
  const echo = page ? [] : mine.map(p => { let i = ((p.q && p.q.o || 0) + 5) % ECHO.length; while (used.includes(i)) i = (i + 1) % ECHO.length; used.push(i); return fill(ECHO[i], { 名字: p.name, 小事: own(taleOf(p)) }); });
  const m = { 名字: ps.map(p => p.name).join('、'), 那個人: uniq(ps.map(p => taleOf(p).o || '那個人')).join('，又是'), 那件東西: uniq(ps.map(p => taleOf(p).o || '那件東西')).join('和'), 錯的小事: wrong.join('') || (echo.length ? '' : SAME) }, f = x => fill(x, m);
  return { type: 'tempt', id: temptId(y), ...(t.edit ? { edit: t.edit.at } : {}), y, t: ps.map(p => p.id), n: t.n, x: [f(!wrong.length && t.off ? t.off : t.x), ...echo].join('\n\n'), o: t.o.map(({ solo: alt, ...o }, i) => ({ ...o, l: LEAN[y][i], t: solo && alt ? alt : o.t, ok: f(o.ok), ...(o.no ? { no: f(o.no) } : {}) })) };
}
