// 換行規則：標點不在段首，短引號與名字不拆開，切開再接回去一字不差
import { pieces } from '../src/wrap.js'; import * as C from '../src/content.js'; import * as T from '../src/tales.js'; import * as W from '../src/words.js'; import * as E from '../src/engine.js';
const ok = (n, x) => { console.log(x ? '✓' : '✗', n); if (!x) process.exitCode = 1; }, cut = (t, l, n) => pieces(t, l, n).map(p => p.t);
const all = []; const dig = x => { if (typeof x === 'string') { if (/[\u4e00-\u9fff]/.test(x)) all.push(x); } else if (x && typeof x === 'object') Object.values(x).forEach(dig); }; [C, T, W, E.PRESETS].forEach(m => dig({ ...m }));
let bad = [], over = 0; for (const t of new Set(all)) for (const l of [9, 14.5, 18, 30]) { const p = pieces(t, l, ['迴觀']); if (p.map(x => x.t).join('') !== t) bad.push(['缺字', t]); if (p.some((x, i) => i && /^[，。！？；：、…」』）〉]/.test(x.t) && p[i - 1].t !== '\n')) bad.push(['行首標點', l, t, p.map(x => x.t).join('|')]); if (p.some(x => x.keep && [...x.t].filter(c => c > '\u2000').length > l)) over++; }
ok(`全部 ${new Set(all).size} 段文字，四種寬度：一字不差，標點不在段首`, !bad.length); if (bad.length) console.log(bad.slice(0, 5)); ok('沒有一段超出一行', !over);
ok('短引號不拆開', cut('左邊那位說：「孩子，她是狼。」右邊那位說：「孩子，她是狼。」', 18).join('|') === '左邊那位說：|「孩子，她是狼。」|右邊那位說：|「孩子，她是狼。」');
ok('名字不拆開', cut('在很遠很遠的地方有一位叫做阿爾法貝塔的旅人正在慢慢地走路回家', 12, ['阿爾法貝塔']).includes('阿爾法貝塔'));
ok('壞輸入不會出錯', ['', '「', '」」」', '，，，', '「「「', 'a'.repeat(300), '\n\n', '😀😀，😀'].every(t => cut(t, 10).join('') === t));
