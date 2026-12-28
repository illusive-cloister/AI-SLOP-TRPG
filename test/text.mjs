// 文字檢查：每組至少 10 句、沒有重複、沒有漏填的代入詞
import * as C from '../src/content.js'; import { SEEP } from '../src/seep.js';
const all = new Map(), bad = [], len = [];
const chk = (n, a) => { if (a.length < 10) bad.push(`${n} 只有 ${a.length} 句`); for (const x of a) { const k = x.replace(/[，。！？…「」\s]/g, ''); if (all.has(k)) bad.push(`重複：${x}（${all.get(k)}、${n}）`); all.set(k, n); len.push(x.length); if (/[啊]{5,}|undefined|什麼|着着/.test(x)) bad.push('用字：' + x); } };
for (const [k, p] of Object.entries(C.PERSONAS)) { for (const o of Object.keys(C.OCCASIONS)) chk(p.n + C.OCCASIONS[o], p.l[o]); }
for (const o of Object.keys(C.OCCASIONS)) chk('迴觀' + C.OCCASIONS[o], C.HG_LINES[o]); { const H = await import('../src/huiguan.js'); if (C.HG_REST.length + H.HG_NAME.length < 20) bad.push('迴觀營火太少'); for (const k of ['HG_DRIP', 'HG_GONE', 'HG_BACK', 'HG_DRIP_TEAM', 'HG_NAME', 'HG_FOE']) chk(k, H[k]); if (Object.keys(H.HG_DOOR).sort().join() !== Object.keys(C.MUTS).sort().join()) bad.push('門前提示與異變不符'); } if (C.HG_REST_SOLO.length !== 2 || C.NOTES.length !== 11) bad.push('頁邊註或單人營火數目不對');
for (const m of Object.values(C.MUTS)) { chk(m.n, m.at); if (m !== C.MUTS.swap && m.at.some(x => /\{[ab]\}/.test(x))) console.log('用到人物名：' + m.n); for (const s of Object.values(C.STORIES)) for (const x of m.at) if (/[{}]/.test(x.replaceAll('{a}', s.cast[0]).replaceAll('{b}', s.cast[1]))) bad.push('代入詞：' + x); }
import('../src/tales.js').then(Q => { if (Q.ENTER.length < 10 || new Set(Q.ENTER).size < 10) { console.log('入頁一句不足 10 句'); process.exitCode = 1; } });
import('../src/origins.js').then(O => { const K = C.PLAYABLE, no = []; for (const k of K) { const a = O.GLANCE[k] || []; if (a.length < 10 || new Set(a).size < a.length) no.push('通用句 ' + k); } for (const id of Object.keys(O.SEE)) { if (!C.EVENTS.some(e => e.id === id) || K.some(k => !O.SEE[id][k]) || Object.keys(O.WAY[id]).some(k => !K.includes(k))) no.push('出身事件 ' + id); } if (no.length) { console.log('✗', no.join()); process.exitCode = 1; } });
for (const [k, a] of Object.entries(SEEP)) { chk('世界 ' + k, a); if (a.some(x => !x.includes('{名字}'))) bad.push('世界 ' + k + ' 有句子沒有名字'); }
for (const G of [C.PATHS, C.PACE, C.NARR]) for (const [k, a] of Object.entries(G)) chk(k, a);
console.log(all.size, '句，最長', Math.max(...len)); console.log(bad.length ? bad.join('\n') : '沒有問題'); process.exitCode = bad.length ? 1 : 0;
