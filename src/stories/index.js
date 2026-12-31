// 每個新故事一個檔案，所有資料都在裡面：幕、改字、敵人、插圖、套裝、碎片、託付等。加故事：加一個檔案，再在這裡加一行。欄位見 tools/new-story.md，用 node tools/story-check.mjs <編號> 檢查還欠甚麼
// 較早的十二個故事，部分資料仍在各自的表內，不用搬
import * as raksha from './raksha.js'; import * as perseus from './perseus.js'; import * as rapunzel from './rapunzel.js'; import * as snowwhite from './snowwhite.js'; import * as sirens from './sirens.js';
import * as clothes from './clothes.js'; import * as piper from './piper.js'; import * as lanke from './lanke.js';
export const NEW = [raksha, perseus, rapunzel, snowwhite, sirens, clothes, piper, lanke];
export const mergeInto = (o, k) => Object.assign(o, ...NEW.map(m => m[k] || {}));
