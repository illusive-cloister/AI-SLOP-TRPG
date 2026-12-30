// 結尾字條、新的字多出來的路、獨行的句子。正文放在 more-data.js（已打亂），載入時還原
import data from './more-data.js';
import { turn } from './scramble.js';
const D = JSON.parse(turn(data, -1));
export const { GOOD_NEW, HELLO_ALONE_NEW, REST_ALONE_NEW, END_NOTES, END_KEYS, FOUND } = D;
const obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), uniq = a => [...new Set(Array.isArray(a) ? a : [])];
// 每個帳號拾到過的字條：g 每個故事一張、k 另外的、m 落空過幾次、n 另外的落空過幾次、z 收齊那個故事之後另抽時落空過幾次
export const fitNt = x => { x = obj(x); const g = uniq(x.g).filter(k => own(END_NOTES, k)), num = v => (Number.isInteger(v) && v > 0 ? Math.min(9, v) : 0); return { g, k: uniq(x.k).filter(k => END_KEYS.some(q => q.k === k)), m: Object.fromEntries(Object.entries(obj(x.m)).filter(([k, v]) => own(END_NOTES, k) && !g.includes(k) && num(v)).map(([k, v]) => [k, num(v)])), n: num(x.n), z: num(x.z) }; };
export const joinNt = (a, b) => { const x = fitNt(a), y = fitNt(b), m = { ...x.m }; for (const [k, v] of Object.entries(y.m)) m[k] = Math.max(m[k] || 0, v); return fitNt({ g: [...x.g, ...y.g], k: [...x.k, ...y.k], m, n: Math.max(x.n, y.n), z: Math.max(x.z, y.z) }); };
// 機會。first 首次，step 每次落空之後加多少；key 是改為拾到另外那一種的機會
export const NOTE_ODDS = { first: 0.4, step: 0.2, key: 0.5, keyStep: 0.25 };
export const noteText = k => (own(END_NOTES, k) ? END_NOTES[k] : END_KEYS.find(q => q.k === k));
