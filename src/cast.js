// 內置角色：別的創作者交來、由玩家操控的普通人。未有人選時留空，選角色頁會顯示「仍在準備」。
// 加一位時照這個格式（其餘欄位與玩家自己捏的角色相同，欠缺的會自動補上預設值）：
// { id: 'cast-英文名', name: '名字', by: '創作者署名', bio: '80 字內的簡介', pic: '去底立繪的網址或 oc/檔名（可不填）', color: 0 至 5,
//   trait: '出身', persona: '性格', skill: '起始技能', stats: { str, dex, int, wil, cha }, look: {}, facts: [], lines: {}, tale: { w, y } }
// id 必須以 cast- 開頭，定了便不可更改；by 必須填寫。領航員是同行者，不放在這裡。
import { fixChar } from './store.js';
const RAW = [];
export const CAST = [...RAW, ...(globalThis.__CAST__ || [])].filter(c => c && c.by && /^cast-/.test(c.id)).map(c => ({ ...fixChar(c), cast: true })); // __CAST__ 只供測試
export const castOf = id => CAST.find(c => c.id === id);
