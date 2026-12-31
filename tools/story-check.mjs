// 檢查一個故事的資料齊不齊。只讀取，不會改動任何檔案
// 用法：node tools/story-check.mjs            檢查全部故事
//       node tools/story-check.mjs seven      只檢查一個，連已齊備的項目也列出來
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const at = f => import(new URL('../src/' + f + '.js', import.meta.url).href);
globalThis.LK = (await at('looks')).LOOKS;
const [C, A, D, W, H, S, ST, HB, FT, I, SC, OD, TT, WT, BW, T, M, FO] = await Promise.all(['content', 'acts', 'acts/index', 'words', 'shards', 'sets', 'set-text', 'habits', 'fight-text', 'icons', 'scenes', 'odd', 'trace-text', 'wait', 'blank-way', 'tree', 'more', 'foes'].map(at));
const has = (o, k) => !!o && Object.hasOwn(o, k), only = process.argv[2], keys = [...new Set([...Object.keys(C.STORIES), ...Object.keys(D.DATA)])];
if (only && !keys.includes(only)) { console.log(`沒有「${only}」這個故事。現有的編號：${keys.join('、')}`); process.exit(1); }
const blanks = (x, allow) => (JSON.stringify(x).match(/\{[^{}"]*\}/g) || []).filter(m => !allow.includes(m));
let lack = 0;
for (const k of only ? [only] : keys) {
  const R = [], need = (n, ok, where, tip = '') => R.push([n, !!ok, where, tip]), s = C.STORIES[k] || {}, d = D.DATA[k], first = d ? d.ACTS : [], acts = d ? D.actsIn(d) : [], more = D.MORE[k] || {}, foe = s.enemy;
  need('名稱、出處、門前預兆、兩個人物、開場', s.n && s.src && s.door && (s.cast || []).length === 2 && s.intro, 'STORY');
  need('三至五幕', first.length >= 3 && first.length <= 5, 'ACTS、MORE', `現有 ${first.length} 幕`);
  if (d && d.ALT) { // 每幕抽一款
    const T = Object.entries(d.ALT), M = more.SINCE || {}, end = (d.END || {}).since || {}, last = first[first.length - 1], ids = T.flatMap(([, l]) => l.map(a => a.id)), all = acts.map(a => a.id);
    need('其他寫法：都對得上第一款，編號不重複', T.every(([id, l]) => first.some(a => a.id === id) && l.length) && new Set(all).size === all.length, 'ALT', `${T.map(([id, l]) => `${id}：${l.length + 1} 款`).join('，')}`);
    const lost = acts.flatMap(a => { const z = a.id === last.id || (d.ALT[last.id] || []).some(x => x.id === a.id); return [...a.o.map(o => o.mark), ...(z ? [] : Object.values(a.editMark || {}))].filter(m => m && !has(z ? end : M, m) && !(!z && last.since && has(last.since, m))).map(m => a.id + ' ' + m); });
    need('其他寫法：每一款留下的記號，最後一幕或結尾都有句子接住', !lost.length, 'MORE.SINCE、ACTS.END.since', lost.join('、'));
    need('其他寫法：岔路、節點和託付按第一款的編號寫', ![...Object.keys(more.PATHS || {}), (more.NODE || {}).at, (H.ERRANDS[k] || {}).from].some(x => ids.includes(x)), 'MORE.PATHS、MORE.NODE.at、ERRANDS.from');
  }
  { const lastIds = [first[first.length - 1], ...Object.values((d || {}).ALT || {}).flat()].filter(a => a && (a.id === first[first.length - 1].id || (((d || {}).ALT || {})[first[first.length - 1].id] || []).includes(a))), w = lastIds.filter(a => [...a.o, ...(a.ways || []), ...Object.values(a.origin || {})].some(o => (o.okf || {}).prog || (o.nof || {}).prog)); need('最後一幕沒有「抄近路」或「耽擱」（之後已經沒有路）', !w.length, '拿走 okf 的 prog', w.map(a => a.id).join('、')); }
  const sb = C.STORY_BOSS[k]; if (sb) {
    need('故事首領：出場、開打、過半、打贏的正文，四招，兩種對象都有', sb.lead && sb.x && sb.p2 && sb.fall && sb.at.length === 4 && ['one', 'all'].every(t => sb.at.some(a => a.to === t)), 'STORY_BOSS'); need('故事首領：習慣和插圖', sb.habit && sb.habit.n && sb.habit.d && has(FO.FOES, sb.id), 'STORY_BOSS.habit、FOES');
    if (sb.act) need('故事首領：專用動作和各十句', sb.act.n && sb.act.d && (sb.half || []).length >= 10 && (sb.tell || []).length >= 10, 'STORY_BOSS 的 act、half、tell');
  }
  if (acts.some(a => a.o.some(o => (o.okf || {}).suit))) need('一次換上整套：換上時的一句，交還時十句', has(ST.SUIT_FX, k) && ((more.RULE || {}).kept || []).length >= 10, 'SUIT_FX、MORE.RULE.kept');
  for (const a of acts) if (a.o.some(o => o.worn)) { const w = ST.WEAR[a.id] || {}; need(`「${a.n}」：看穿着的兩段（一兩件、整套）`, [1, 3].every(n => w[n] && w[n].see && w[n].ok && w[n].no && w[n].okf && w[n].nof), 'WEAR'); }
  for (const a of acts) {
    const E = W.EDITS2[a.id], e = a.edit, lost = W.WORDS.filter(w => !E || !(has(E.good, w) || has(E.plain, w)));
    need(`「${a.n}」：正文有可以改的詞，只出現一次`, e && a.x.split(e.at).length === 2, 'ACTS 或 MORE', e ? `「${e.at}」` : '');
    need(`「${a.n}」：十二個字都有寫法`, !lost.length, 'MORE.EDITS2（舊六字）、PLAIN_NEW（新六字）', lost.length ? `欠 ${lost.join('')}` : '');
    need(`「${a.n}」：最少一個字能改變故事`, E && Object.keys(E.good).length, 'MORE.EDITS2 的 good');
    need(`「${a.n}」：最少三個做法，其中有要擲骰的`, a.o.length >= 3 && a.o.some(o => o.st), 'ACTS 或 MORE');
    need(`「${a.n}」：只有某些角色才想得到的做法`, (a.ways || []).length, 'ways');
    { const LK = globalThis.LK, slot = { len: '髮長', style: '髮型' }, bad = (a.ways || []).filter(w => [...[w.see, w.ok, w.no, w.t].join('').matchAll(/\{(.*?)\}/g)].some(m => m[1] !== '名字' && w.c.split('|').some(c => { const f = c.split(':')[1]; return (slot[f] || (LK[f] || {}).slot) !== m[1]; }))); need(`「${a.n}」：代入詞一定有值（條件要限定同一項外貌）`, !bad.length, 'ways 的 c', bad.map(w => w.c).join('、')); }
  }
  if (d) { need('十二種異變各一句', Object.keys(C.MUTS).every(m => has(d.MUT_HERE, m)), 'ACTS.MUT_HERE', Object.keys(C.MUTS).filter(m => !has(d.MUT_HERE, m)).join('、')); need('結尾：接續句和爛尾的片段', d.END && d.END.since.none && d.END.mess.length >= 3, 'ACTS.END'); }
  for (const [n, f] of [['營火', 'REST'], ['攤檔', 'SHOP'], ['遇敵', 'FIGHT']]) need(`${n}的本地句子`, more[f] && Object.keys(more[f]).length, 'MORE.' + f);
  need('角色的世界、重要之物', more.WORLD && more.DEAR, 'MORE.WORLD、MORE.DEAR'); need('自己的現象', more.RULE, 'MORE.RULE'); need('特殊節點', more.NODE || ['candy', 'rapunzel', 'raksha'].includes(k), 'MORE.NODE');
  need('敵人', foe && has(C.ENEMIES, foe), 'ENEMY', foe || ''); if (foe) { need('敵人的習慣和一句說明', has(HB.HABITS, foe) && (has(FT.HABIT_RULE, foe) || !has(C.ENEMIES, foe)), 'HABITS、HABIT_RULE'); need('敵人習慣的句子十句', (FT.HABIT[foe] || []).length >= 10, 'HABIT', `現有 ${(FT.HABIT[foe] || []).length} 句`); if (has(HB.CHARGERS, foe)) need('蓄力的句子十句', (FT.CHARGE[foe] || []).length >= 10, 'CHARGE'); need('敵人的插圖', has(FO.FOES, foe), 'FOES'); }
  need('故事的插圖', has(SC.SCENES, k), 'SCENES');
  const set = S.SETS[k], items = set ? set.items : []; need('套裝的武器有自己的招式', items.every(id => !C.EQUIP[id] || C.EQUIP[id].k !== 'hand' || C.SKILLS[C.EQUIP[id].sk]), 'EQUIP 的 sk、SKILLS'); need('套裝：三件，分屬不同的格', items.length >= 3 && items.every(id => has(C.EQUIP, id)) && new Set(items.map(id => C.EQUIP[id].k)).size === items.length, 'SETS、EQUIP', items.filter(id => !has(C.EQUIP, id)).join('、')); need('套裝：兩件和三件的說明', set && set.at[2] && set.at[3], 'SETS'); need('套裝：名稱和一段話', has(ST.SET, k), 'SET'); need('三件裝備的圖示', items.length && items.every(id => has(I.ICON, id)), 'ICON', items.filter(id => !has(I.ICON, id)).join('、'));
  need('碎片的意象', (H.TAGS[k] || []).length && H.TAGS[k].every(H.isMotif), 'TAGS'); need('離開後的痕跡三樣、帶去別處的做法兩種', (H.TRACE[k] || []).length >= 3 && (H.CARRY[k] || []).length >= 2, 'TRACE、CARRY');
  const er = H.ERRANDS[k]; need('託付：由這裡的一幕開始，去一個不屬於這裡的意象', er && acts.some(a => a.id === er.from) && H.isMotif(er.to) && !(H.TAGS[k] || []).includes(er.to), 'ERRANDS'); need('託付：獨有做法和紀念品', er && (H.ERRAND_WAY['errand-' + k] || []).length && er.own, 'ERRANDS 的 ways、ERRAND_OWN'); need('託付的圖示', !!er && !I.icon('errand-' + k + '0', 'errand').includes('12 8.4l3.6'), 'ERRAND_ICON'); need('頁腳等人的角色', has(WT.WHO, k), 'WHO');
  { const kn = TT.KNOWS[k] || [], hair = kn.filter(x => x.includes('{髮色}')); need('重來時有人認得你：十句以上，另加一句提到{髮色}，每句都有{名字}或{髮色}', kn.length - hair.length >= 10 && hair.length && kn.every(x => /\{(名字|髮色)\}/.test(x)), 'KNOWS', `現有 ${kn.length} 句，提到髮色的 ${hair.length} 句`); }
  { const q = acts.flatMap(a => Object.entries((a.edit || {}).to || {}).filter(([, x]) => /[「」。]/.test(x.a)).map(([w]) => a.id + ' ' + w)); need('能改變故事的字：改後的詞沒有引號和句號（日後會放進引號內）', !q.length, 'ACTS 的 edit.to', q.join('、')); } need('途中有人說這裡哪裡怪：約五句，綁定存在的一幕', (OD.HG_TALE[k] || []).length >= 4 && OD.HG_TALE[k].every(([id]) => acts.some(a => a.id === id)), 'HG_TALE');
  const ow = BW.WAY[k] || []; need('自己寫的字：十組做法', ow.length === 10 && ow.every(x => x.length === 2 && x.join('').includes('{字}')) && !blanks(ow, ['{字}', '{名字}']).length, 'OWN_WAY', `現有 ${ow.length} 組`);
  need('結尾的字條', has(M.END_NOTES, k), 'pack-source.mjs（打亂存放，不在故事檔案內）');
  const bad = R.filter(x => !x[1]); lack += bad.length; console.log(`\n${bad.length ? '✗' : '✓'} 〈${s.n || k}〉（${k}）${bad.length ? `還欠 ${bad.length} 項` : `${R.length} 項齊備`}`);
  for (const [n, ok, where, tip] of only ? R : bad) console.log(`  ${ok ? '✓' : '✗'} ${n}${ok ? '' : `　→ 寫在 ${where}`}${tip ? `（${tip}）` : ''}`);
}
{ const n = T.nodesIn(T.SHELF).length; console.log(`\n書架有 ${n} 節，故事有 ${keys.length} 個${n === keys.length ? '，相符' : '：每加一個故事要加一節，寫在 SHELF'}`); if (n !== keys.length) lack++; }
process.exit(lack ? 1 : 0);
