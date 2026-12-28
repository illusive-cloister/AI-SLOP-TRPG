// 每個新故事一個檔案，文字、改字、專屬做法、碎片、託付和插圖都在裡面。加故事：加一個檔案，再在這裡加一行
import * as raksha from './raksha.js'; import * as perseus from './perseus.js'; import * as rapunzel from './rapunzel.js'; import * as snowwhite from './snowwhite.js'; import * as sirens from './sirens.js';
export const NEW = [raksha, perseus, rapunzel, snowwhite, sirens];
export const mergeInto = (o, k) => Object.assign(o, ...NEW.map(m => m[k] || {}));
