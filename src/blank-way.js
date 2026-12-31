// 自己寫的字多出來的做法。文字由 tools 之外的人寫，{字} 甚麼都可能是。種類次序見 WAY_K，收益在 WAY_FX
export const WAY_K = ['heal', 'heal', 'heal', 'self', 'self', 'self', 'ink', 'ink', 'gift', 'gift'];
export const WAY_FX = { heal: { hpAll: 8 }, self: { selfAll: 6 }, ink: { ink: 12 }, gift: { relic: 1, equip: 1 } };
const TMP = Array.from({ length: 10 }, (_, i) => [`跟着「{字}」走過去看看${i}`, `「{字}」一到，所有人都改變了主意${i}。`]);
export const WAY = Object.fromEntries(['hood', 'candy', 'mermaid', 'snow', 'maze', 'skin', 'bird', 'raksha', 'perseus', 'rapunzel', 'seven', 'sirens'].map(k => [k, TMP.map(x => [...x])]));
export const GUARD = Array.from({ length: 10 }, (_, i) => `{敵}打在「{字}」上${i}。`);
export const ECHO = Array.from({ length: 10 }, (_, i) => `有人提起「{字}」${i}。`);
export const LAST = Array.from({ length: 10 }, (_, i) => `「{字}」留了下來${i}。`);
