// 外貌：沒有選便從不提及、迴觀不參與、光頭不提髮色髮型、自訂文字清理、舊角色舊存檔、重連不變、新特質的規則
import * as E from '../src/engine.js'; import * as L from '../src/looks.js'; import { fixChar } from '../src/store.js'; import { EVENTS, HG } from '../src/content.js';
const ok = (n, x, d = '') => { console.log(x ? '✓' : '✗', n, x ? '' : d); if (!x) process.exitCode = 1; }, copy = x => JSON.parse(JSON.stringify(x)), st = { str: 30, dex: 30, int: 30, wil: 30, cha: 30 };
const start = (cs, seed, set = {}) => { let s = E.newRoom({ code: cs.length === 1 ? E.SOLO : 'ABCDE', seed, host: 'p0', settings: { intro: false, tutorial: false, timer: 0, ...set } }); cs.forEach((c, i) => { s = E.reduce(s, { type: 'join', id: 'p' + i, char: { name: '名' + i, stats: st, trait: 'watch', persona: 'hot', skill: 'heavy', ...c }, now: 1 }); }); return E.reduce(s, { type: 'start', id: 'p0', now: 2 }); };
let r = 3; const R = m => { r = (Math.imul(r, 1103515245) + 12345) & 0x7fffffff; return (r >> 8) % m; };
function run(s, see) { let c = 0, now = 9, last = -1; while (s.phase !== 'end') { if (++c > 4000) throw Error('卡住'); if (s.pid !== last) { last = s.pid; see(s); } for (const p of s.players) if (!p.down) p.hp = Math.max(p.hp, 9); const pid = s.pid; for (const p of s.players.filter(p => !p.ai && !p.away)) { if (s.pid !== pid) break; const nd = s.node, a = s.phase === 'vote' ? { type: 'vote', i: nd.type === 'cross' ? 0 : R(nd.o.length) } : s.phase === 'combat' ? { type: 'act', act: p.down ? 'whisper' : 'hit' } : s.phase === 'pick' ? { type: 'pick', i: R(2), drop: s.players.find(p => !p.ai)?.learn?.[0] } : { type: 'ready' }; s = E.reduce(s, { ...a, id: p.id, now: ++now }) || s; } s = copy(s); } return s; }

let n = 0, bad = []; for (let g = 0; g < 80; g++) run(start([{ look: undefined }], g * 71 + 3), s => { if (s.node.see) { n++; if (s.node.see.k === 'look') bad.push(s.node.see.x); } if (JSON.stringify(s.node).match(/\{(身高|身形|膚色|髮色|髮長|髮型|前髮|側髮|後髮|特殊髮|頭飾|瞳色|眼神|特徵|衣着|隨身物|聲音|氣味)\}/)) bad.push('漏代入'); });
ok(`沒有選外貌的角色，80 局從不提及外貌（其他句子 ${n} 句）`, n > 100 && !bad.length, bad[0]);
bad = []; n = 0; for (let g = 0; g < 80; g++) run(start([{ look: { len: '光頭', hair: '火紅色', style: '雙馬尾' } }], g * 91 + 5), s => { const v = s.node.see; if (v && v.k === 'look') { n++; if (v.f !== 'back' || /火紅|雙馬尾/.test(v.x)) bad.push(v.x); } if ((s.node.o || []).some(o => /火紅|雙馬尾/.test(o.t + o.ok))) bad.push('選項'); });
ok(`光頭的人從不提髮色和髮型（提到 ${n} 次）`, n > 40 && !bad.length, bad[0]);
bad = []; const who = {}; for (let g = 0; g < 60; g++) run(start([{ look: { hair: '銀白色' } }, {}, { look: { eyes: '金色', feat: ['貓尾巴', '圓框眼鏡'] } }], g * 37 + 1), s => { const v = s.node.see; if (v) { if (v.id === HG.id || s.players.find(p => p.id === v.id).ai) bad.push('迴觀'); if (v.k === 'look') { who[v.id] = (who[v.id] || 0) + 1; if (v.id === 'p1') bad.push('p1'); } } });
ok('多人時只提有選外貌的人，兩人都會提到，迴觀從不參與', !bad.length && who.p0 > 60 && who.p2 > 60, bad[0]);

const evil = L.fitLook({ hair: '{名字}<img src=x onerror=alert(1)>', eyes: '藍眼睛', feat: ['甲'.repeat(50), '乙', '乙', '丙', '丁', '戊'], height: 5, item: ['x'], voice: '', cloth: '\u202e校服。', nope: 'x', __proto__: { a: 1 }, len: null });
ok('自己填的字：去掉代入符號與網頁指令、限字數、去重、不認識的欄位不要', !/[{}<>]/.test(JSON.stringify(Object.values(evil))) && evil.eyes === '藍色' && evil.feat.length === 3 && [...evil.feat[0]].length === L.LOOK_MAX && !evil.height && !evil.item && evil.cloth === '校服' && !('nope' in evil), JSON.stringify(evil));
for (const x of [null, 5, 'a', [], { hair: {} }, { feat: { a: 1 } }]) if (Object.keys(L.fitLook(x)).length) ok('壞資料', false, JSON.stringify(x));
ok('把整理過的外貌再整理一次，結果不變', [...L.LOOK_KEYS].every(k => { const a = L.fitLook({ [k]: L.LOOKS[k].many ? L.LOOKS[k].o.slice(0, 3) : L.LOOKS[k].o[1] }); return JSON.stringify(a) === JSON.stringify(L.fitLook(a)); }));
const oldC = fixChar({ id: 'c1', name: '舊', stats: st, trait: 'watch', persona: 'calm', skill: 'read' }), newC = fixChar({ id: 'c2', name: '新', stats: st, trait: 'bard', skill: 'hum', persona: 'calm', look: { hair: '白', future: '以後才有' } });
ok('舊角色沒有外貌也能讀取；日後新增的欄位保留', Object.keys(oldC.look).length === 0 && newC.look.hair === '白色' && newC.look.future === '以後才有' && newC.trait === 'bard' && newC.skill === 'hum');

// 舊存檔：上一版（第 8 版規則）的狀態沒有外貌，也沒有種類標記
let done = 0; for (let g = 0; g < 40; g++) { let s = start([{}, {}].slice(0, 1 + g % 2), g * 13 + 2); const stop = 4 + g; let i = 0; try { run(s, x => { if (++i === stop) { s = copy(x); throw 0; } }); } catch (e) { if (e) throw e; } for (const p of s.players) delete p.look; for (const k of ['lk', 'pk', 'sn', 'runL']) delete s[k]; if (s.node.see) delete s.node.see.k; for (const o of s.node.o || []) { delete o.by; delete o.bn; } s.ver = 8; const u = E.upgrade(s, 9); if (u && u.ver === E.VER) { run(u, () => {}); done++; } }
ok(`上一版的存檔可以繼續玩到結束（${done} 個）`, done === 40);
bad = []; n = 0; run(start([{ look: { hair: '銀白色' } }, { look: { eyes: '金色' } }], 77), s => { if (s.phase === 'lobby' || s.phase === 'end') return; let a = E.reduce(s, { type: 'away', id: 'p0', who: 'p1', val: true, now: 9 }); if (!a || a.pid !== s.pid) return; a = E.reduce(a, { type: 'away', id: 'p0', who: 'p1', val: false, now: 9 }); n++; if (JSON.stringify(a.node) !== JSON.stringify(s.node)) bad.push(1); });
ok(`斷線再回來，畫面上的句子和選項不變（${n} 次）`, n > 10 && !bad.length);

// 新特質的規則
const count = (tr, f, N = 40) => { let c = 0; for (let g = 0; g < N; g++) run(start([{ trait: tr }], g * 19 + 4), s => { c += f(s) ? 1 : 0; }); return c; };
ok('占卜師：一開始便知道弱點', count('seer', s => s.phase === 'combat' && s.node.round === 1 && !s.node.known) === 0);
ok('樂師：第一回合有保護', count('bard', s => s.phase === 'combat' && s.node.round === 1 && s.node.turn === 'fast' && !s.node.feed.length && s.node.guard < 2 && !s.players[0].down) === 0);
ok('製圖師：每次分岔剛好認得一條路', count('mapper', s => s.node.type === 'path' && !s.node.to && !s.players[0].down && s.node.o.filter(o => /認得這條路/.test(o.d)).length !== 1) === 0);
ok('落難貴族：攤檔便宜 2 滴墨', count('noble', s => s.phase === 'shop' && !s.players[0].down && s.node.goods.some(g => g.k === 'equip' && g.cost !== (s.next.go === 'growth' ? 4 : 5))) === 0);
ok('鐘錶匠：會撥回時間重擲，每稿最多一次', (() => { let c = 0, b = 0; for (let g = 0; g < 60; g++) { const L0 = {}; run(start([{ trait: 'clock' }], g * 19 + 4), s => { if (s.node.roll && s.node.roll.by === 'clock') { c++; if (L0[s.layer]) b++; L0[s.layer] = 1; } }); } return c > 20 && !b; })());
const gv = start([{ trait: 'grave' }], 5), P = gv.players[0], c0 = E.chance(gv, P, { st: 'int' }, 0); P.hp = 3; ok('守墓人：受傷時成功率 +10', E.chance(gv, P, { st: 'int' }, 0) === c0 + 10);
const win = t => { let r = []; for (let g = 0; g < 25; g++) { let prev = null; run(start([{ trait: t }], g * 41 + 2), s => { if (prev && prev.phase === 'combat' && !prev.node.boss && prev.node.id !== 'typo' && s.phase !== 'combat') { const m = JSON.stringify(s.node.fx || []).match(/墨滴 \+(\d+)/); if (m && s.relics.length === 1 && !s.players[0].down) r.push(+m[1] - 5 - Math.min(prev.layer, 10)); } prev = s; }); } return r; };
{ const a = win('forager'), b = win('watch'); ok(`拾荒者：戰勝多得 3 滴墨（${a.length}、${b.length} 場）`, a.length > 3 && b.length > 3 && a.every(x => x === 3) && b.every(x => x === 0)); }

/* 頭髮的新分類 */
const O = (len, style) => L.fitLook({ ...(len ? { len } : {}), ...(style ? { style } : {}) }), eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
ok('舊的髮長和髮型轉為新的分類', eq(O('及腰', '雙馬尾'), { back: '及腰雙馬尾' }) && eq(O('及肩', '齊瀏海'), { front: '齊瀏海', back: '及肩直髮' }) && eq(O('光頭', '呆毛'), { back: '光頭' }) && eq(O('', '呆毛'), { extra: '一根呆毛' }) && eq(O('及腰', ''), { back: '及腰長髮' }), JSON.stringify([O('及腰', '雙馬尾'), O('及肩', '齊瀏海'), O('光頭', '呆毛'), O('', '呆毛'), O('及腰', '')]));
ok('舊的矛盾組合不再矛盾：長髮配蓬鬆短髮，以長度為準', O('及腰', '蓬鬆短髮').back === '及腰長髮');
{ const LENS = '光頭 寸長 極短 短短 貼耳 齊耳 及頸 及肩 過肩 及鎖骨 及胸 及背 及腰 過腰 及膝 及踝 長得拖地 左長右短'.split(' '), ST = '直髮 自然鬈 大波浪 細鬈 爆炸頭 亂髮 翹髮 蓬鬆短髮 狼尾 鮑伯頭 妹妹頭 齊瀏海 斜瀏海 遮眼瀏海 中分 旁分 背頭 飛機頭 公主頭 高馬尾 低馬尾 側馬尾 雙馬尾 麻花辮 雙麻花辮 魚骨辮 髒辮 丸子頭 雙丸子頭 髮髻 盤髮 半束髮 呆毛 雙角髻 披髮 公雞頭'.split(' ');
  const bad = []; for (const a of ['', ...LENS]) for (const b of ['', ...ST]) { const x = O(a, b); if (!eq(x, L.fitLook(x)) || 'len' in x || 'style' in x || (a && !x.back) || (b && a !== '光頭' && !x.back && !x.front && !x.extra) || (/胸|背|腰|膝|踝|拖地/.test(a) && L.lookClass('back', x.back) !== 'long' && !/辮|馬尾|髻|丸子|盤|束|狼尾|頭$/.test(b)) || (/短/.test(x.back || '') && /腰|膝|踝|拖地/.test(x.back))) bad.push(a + '+' + b + '=' + JSON.stringify(x)); } ok('舊有每一種組合都轉換得到，轉換兩次結果一樣', !bad.length, bad.slice(0, 6).join(' ')); }
const F = (back, k, c) => L.lookFits({ look: { back } }, k, c); ok('舊寫法 look:len、look:style 仍然有效', F('及腰直髮', 'len', 'long').words.len === '及腰' && F('短髮', 'len', 'crop').words.len === '短短' && F('光頭', 'len', 'bald') && !F('光頭', 'style') && F('高馬尾', 'style').words.style === '高馬尾' && !F('高馬尾', 'len') && !F('及腰直髮', 'len', 'crop'));
{ const c = fixChar({ id: 'c3', name: '舊', stats: st, trait: 'watch', persona: 'calm', skill: 'read', look: { len: '及腰', style: '麻花辮', hair: '白' } }); ok('已儲存的角色自動轉換', c.look.back === '及腰麻花辮' && c.look.hair === '白色' && !('len' in c.look) && !('style' in c.look), JSON.stringify(c.look)); }
{ let s = start([{ look: { hair: '銀白色' } }], 31); s = copy(s); s.ver = 16; s.players[0].look = { len: '及腰', style: '雙馬尾' }; const u = E.upgrade(s, 9); ok('進行中的舊存檔也會轉換', u.players[0].look.back === '及腰雙馬尾'); let k = 0; run(u, x => { if (/雙馬尾/.test(JSON.stringify(x.node))) k++; if (/\{(髮長|髮型|後髮)\}/.test(JSON.stringify(x.node))) throw Error('漏代入'); }); ok('並且繼續被提到', k > 0); }
