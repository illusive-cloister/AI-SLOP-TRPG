# AI-slop-trpg

1 至 4 人的肉鴿文字冒險。帶着自訂角色走進被寫壞了的童話與神話，投票、擲骰，走到第五稿的最後一頁。

> 劇透提醒：故事文字全部在 `src/content.js`，想自己玩到結局的話請勿翻看。

## 給開發者（包括日後的 Claude）

- `src/content.js`：所有文字、事件、異變、敵人、裝備。加內容只需改這裡。
- `src/tales.js`：角色的世界、走進故事的原因與個人任務的文字。`node test/tales.mjs` 會驗證任務必定出現、斷線不會卡住。
- `src/quest.js`：走進去的原因在五稿之內的個人任務，整理 `quest-seek.js`、`quest-a.js`、`quest-b.js` 的文字；規則在 `src/task.js`，狀態存在 `p.q`。新增一種原因：在其中一個文字檔加一段，再在 `quest.js` 的 `LEAN`、`OWN`、`RECALL` 各加一行。新結局的編號接在原有兩個後面，不可改次序，因為會存進收藏。`node test/v47.mjs` 檢查文字、流程、斷線、舊存檔和畫面（先建置單人版）。
- `test/party.mjs`：驗證單人必定有迴觀、多人時她不佔名額。
- `src/scrub.js`：清理從網絡收到的房間資料。
- `test/store.mjs`、`test/rooms.mjs`（要先啟動模擬器）：壞資料、兩個分頁、新舊版本同房與惡意內容。
- `test/weapon.mjs`：武器與赤手空拳。
- `src/words.js`：改字。可以改的詞、接受的字、結果和效果。`src/edits2.js` 是每一幕六個字各自的句子；改完之後留在同一幕，由 `engine.js` 的 `doEdit` 處理。日後加新字：在 `WORDS` 加字，並在 `edits2.js` 的 `ANY` 寫通用句，不用逐幕補寫。新的一幕要寫齊六個字。`node test/words.mjs` 和 `node test/words-net.mjs`（要先啟動模擬器）驗證平手、逾時、斷線都不會自動用去字和墨。
- `src/purse.js`：墨滴的分配、付款和湊墨（多人各人一份，單人一份）。`src/gift.js`、`src/share.js`：轉贈的畫面和文字。`src/nodes.js`：三個故事專屬地點的文字。`src/alone.js`：把多人說法換成單人說法，`node test/alone.mjs` 會檢查有沒有漏網。
- `node test/v44.mjs`、`node test/v44-net.mjs`（要先啟動模擬器）驗證每次動作前後墨滴總數一致，以及斷線、離房和同時付款。
- `test/tabs.mjs`（要先啟動模擬器，並建置單人版）：同一帳號雙開、兩部裝置同時存檔。
- `src/wrap.js`：中文換行，自動套用到所有畫面，寫文字時不用理會。`node test/wrap.mjs` 檢查全部文字；`node test/lines.mjs`（先建置單人版）用三種闊度走遍各畫面，並在每個輸入欄試惡意內容。
- `src/looks.js`：外貌的欄位、選項，以及旁人提到外貌的句子。存檔存的是選項文字，欄位編號不可改（日後紙娃娃也用它）。
- `src/huiguan.js`：迴觀專屬能力的文字，規則在 `engine.js` 的 `outfit`、`drip`、`phase`。`node test/huiguan.mjs` 檢查她離隊、歸隊和舊存檔。
- `src/editor.js`：捏角色頁的七個頁籤和「替我捏好其餘的」。`src/lookbox.js`：其中「外貌」一頁。`node test/editor.mjs` 檢查填寫、換頁、儲存和鍵盤操作。
- `src/blank.js`：空白的字，每局一個，由玩家親手寫。整理文字的規則和結果的句子都在這裡。`node test/v42.mjs` 和 `node test/blank-net.mjs`（要先啟動模擬器並建置）檢查清理、收藏、斷線重連和舊存檔。
- `src/acts/`：各故事的正文，每幕一節；加長了的故事在 `src/acts/more/`，每個故事的幕數可以不同。
- `src/ways.js`：因外貌、技能或特質而多出的做法，每個事件每次最多出現一個。`node test/looks.mjs` 檢查外貌、舊存檔和新特質的規則。
- `src/worlds.js`：較後加入的角色世界（開場、小事、途中重提）。`src/accents.js`：角色台詞按世界和特質變化的句子與代入詞。加一個世界，要同時補 `accents.js` 的 WORDS 和單人劇情正文的 WORN。`node test/accents.mjs` 檢查有沒有漏。
- `src/origins.js`：不同特質留意到的事，以及特質獨有的選項。`node test/origins.mjs` 檢查執行者並量度出現次數。
- `src/stand.js`：玩家上傳的立繪。負責縮小、保留透明、存在裝置（IndexedDB）和顯示。測試是 `node test/stand.mjs`。
- `src/pack.js`、`src/dict.js`：房間資料的壓縮格式。`dict.js` 一個字也不可改。多人立繪與資料庫規則的測試是 `node test/net-stand.mjs`，需要模擬器。
- `src/stories/`：新故事，一個檔案一個故事，所有資料都可以放在裡面，自動併入各張表。步驟和欄位見 [tools/new-story.md](tools/new-story.md)；`node tools/story-check.mjs <編號>` 會列出還欠甚麼。`src/blank-way.js` 是玩家自己寫的字多出來的做法。
- `src/tale-rules.js`：兩個新故事自己的規則，數值集中在開頭的 `N`。`node test/v62.mjs`、`node test/v62-tales.mjs`（規則）、`test/v62-ui.mjs`、`test/v62-tales-ui.mjs`（先建置單人版）、`test/v62-net.mjs`、`test/v62-tales-net.mjs`（要模擬器）。
- `src/seep.js`：角色原本的世界在途中重提的句子，每種世界十句。
- `src/shards.js`：碎片、跨頁和跨層任務的文字、標籤與圖示。新增一種碎片只需要改這個檔案：`MOTIFS` 加一項、最少兩個故事貼標籤、`BORROW` 和 `PASS` 各十句。新增故事時，`TAGS`、`TRACE`、`CARRY` 都要有。`node test/shards.mjs` 會檢查有沒有漏。
- `src/slip.js`：旁白開口一小幕的文字。測試是 `node test/slip.mjs`。
- `src/practice.js`：新手教學的改字練習。測試是 `node test/v54.mjs`、`node test/v54-ui.mjs`；多人是 `node test/v54-net.mjs`（要模擬器）。
- `test/coverage.mjs`：覆蓋檢查。列出每個可捏的選項有多少句文字、多少個事件用到、一局平均被提到幾次。**每次增加內容或可捏的選項都要跑一次**；新增角色欄位而沒有登記會報錯。未達標準便不通過，不可上線；標準寫在該檔的 `min` 和 `LOOK_MIN`，放寬要寫明原因。
- `src/voices.js`：六種性格的預設台詞。改完文字執行 `node test/text.mjs`，檢查每組夠 10 句、沒有重複。
- `src/engine.js`：規則。`reduce(狀態, 動作)`，沒有副作用，亂數種子在狀態裡。
- `src/net-solo.js`、`src/net-fire.js`：單人存檔、多人連線與帳號。沒有伺服器程式，靠資料庫交易避免衝突。
- `src/store.js`：角色與收藏的儲存與合併。
- `src/tree.js`：局外成長的資料：書架、角色樹、配點範圍（`POINTS`）、敵人強弱（`FOES`）、難度收益。`src/shelf.js`：存檔整理、分配和畫面。加一個故事時，書架要同時加一節。角色的配點存在 `pts`，`stats` 是舊頁面讀的一份，不可改。`node test/v50-rules.mjs`、`node test/v50-ui.mjs`（先建置單人版）、`node test/v50-net.mjs`（要先啟動模擬器並建置）。
- `src/ready.js`：出發之前的一頁（隊伍、行裝、怎樣開始）。上次的選擇存在 `meta.pre`。
- `src/confirm.js`：付出東西的操作要按兩次。按鈕加上 `data-cost`（寫明會付出甚麼）便會自動生效。
- `src/icons.js`：裝備、異物和紀念品的圖示。沒有圖示的新物件會用該類別的底加一個小菱形。
- `test/v45.mjs`：碎片提問、岔路、按兩次確認、缺字、標題和翻頁的檢查（先建置單人版）。
- `src/annals.js`：走過的故事、看過的結尾和改寫（`meta.tl`，只會變多）。`src/feats.js`：成就，新增一項只要在 `FEATS` 加一行；與單人故事有關的要加 `solo`，未達成時不顯示名稱。
- `src/fx.js`：翻頁、標題變化和文字逐段浮現。每頁只播一次，不影響遊戲狀態。`node test/v43.mjs`（先建置單人版）和 `node test/v43-net.mjs`（要先啟動模擬器並建置）檢查以上各項。
- `src/book.js`：局外成長（行記、經歷、舊頁、帶出門和帶回來的東西）的規則與存檔合併；`src/book-text.js` 和 `src/growth.js` 是文字，`src/diary.js` 是畫面。成長的是經歷和選擇，不加能力值。新增一種常備的東西：在 `KITS` 加一行，再在 `engine.js` 的 `useKits` 寫效果；新的紀念品在 `KEEP` 會自動分到一種用處。`node test/v46.mjs` 和 `node test/v46-net.mjs`（要模擬器）檢查改字、用上經歷、帶出門的東西和舊存檔。迴觀和單人連續故事的事件不可成為經歷。`node test/book.mjs` 檢查規則、舊存檔、兩部裝置合併與斷線；`node test/book-net.mjs`（要先啟動模擬器並建置）檢查多人。
- `src/replay.js`：重看單人故事的規則與存檔合併（另一份進度，原有進度不變）；`src/replay-data.js` 是介面用字，已打亂，用 `tools/plot-pack.mjs` 產生。測試：`test/replay.mjs`。
- `src/trace-text.js`：故事認得你。帶着某個故事的經歷再走進去時的句子，每個故事十句以上，寫留下來的東西，不可和正文矛盾；規則在 `engine.js` 的 `knownDoor`、`traceOf`。加故事時在這裡加一組。`node test/knows.mjs` 檢查。
- `src/main.js`、`src/art.js`、`src/style.css`：畫面與插圖。
- `src/config.js`：Firebase 設定。頭像小圖只在房間內、主人連線期間存在，斷線由資料庫自動刪除。
- `src/sets.js`、`src/set-text.js`、`src/set-view.js`：套裝的規則和數字、文字、畫面。每個故事一套，加新故事時補一項。
- `src/moves.js`：戰鬥紀錄裡三種基本動作的描寫，每組十二句。其他招式用 `src/content.js` 裡自己的一句。
- `src/crop.js`：頭像取景（拖動、兩指縮放、滑桿、重設），立繪和另外上傳的圖片共用。原圖只存在玩家的裝置。
- `test/v48.mjs`（先建置單人版）、`test/v48-net.mjs`（要先啟動模擬器並建置）：出手次序、判定者、倒數、墨量、按兩次確認、換裝備的比較、頭像取景。
- `src/changes.js`：版本號與更新紀錄。每版加一條，不寫劇透，最後一句是廢話。
- `test/notes.mjs`：頁邊註累積與單人限定內容。次序就是收藏編號，只可改字。
- `src/update.js`：檢查新版本。建置時會在 `docs/version.json` 寫入由內容計算的編號，與玩家手上的不同便顯示更新提示。
- `oc/`：角色立繪，檔名「角色-表情.png」，例如 `huiguan-calm.png`、`huiguan-smile.png`、`huiguan-odd.png`。放進去再建置便會出現，沒有便用灰色圖片。
- 改動狀態格式時，提高 `engine.js` 的 `VER` 並在 `upgrade()` 補上轉換，不可令舊存檔失效。
- `docs/` 是產生出來的檔案（GitHub Pages 讀取這裡），不要直接改。

`npm install`，改完執行 `npm run build` 再提交。`npm test` 會讓電腦自動試玩並檢查有沒有卡住。
`test/solo.mjs`（先 `node build.mjs solo /tmp/solo.html`）是單人瀏覽器測試；`test/multi.mjs` 和 `test/account.mjs` 需要先啟動 Firebase 模擬器，專案名 `demo-slop`。
資料庫規則在 `database.rules.json`，修改後要貼到 Firebase 主控台才會生效。
