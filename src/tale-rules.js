// 〈花衣魔笛手〉和〈爛柯山〉自己的規則。數值集中在 N，由模擬調校；文字在 stories/piper.js 和 stories/lanke.js
// 這一稿的狀態放在 s.rl：de 欠帳（全隊共用）、sn 誰簽的名、dn 賴過帳、cl 還清了、aq 問過第幾幕、tk 結算過、tkn 給拿走的一件；gm 看了幾局、gq 問過第幾幕
// 角色身上：p.tn 學會了引路的一曲、p.ag 變舊的裝備 { 格: { id, f 加工過, b 由門外帶來 }, hp, self }、p.ow 攤檔欠帳。s.dk 未落下的棋子，留到下一場
import { EQUIP, SKILLS, SLOTS, RELICS, ENEMIES, STORY_BOSS, LAND_LINES, LEAD_LINES } from './content.js';
import { RULE } from './acts.js';
import { HABITS } from './habits.js';
export const N = { debt: 5, wait: 2, deny: 3, take: 8, credit: 12, owedDmg: 2, more: 3, auto: 6, autoEach: 3, watch: { hp: 3, self: 3, ink: 4 }, bare: 2, third: 2, stone: 3, undo: 2, per: 2, painMax: 4, rate: 5 };
const KS = Object.keys(SLOTS), OLDN = '變舊了';
export default ({ isNew, fresh, pick, rnd, humans, standing, cast, inkHere, inkOf, gainInk, ownInk, inkNote, heal, hurt, maxHp, maxSelf, clampAll, wear, isForged, fromHome, onLoan, setOn, geared, mem, note, fire, feed, habitLine, calmed1, openVote, showResult, checkWipe, tell, worth, setName }) => {
  const rl = s => s.rl || (s.rl = {}), at = (s, k) => isNew(s) && s.story === k, R = k => RULE[k], put = (t, m) => t.replace(/\{(名字|物件|敵名|招)\}/g, (_, x) => m[x] ?? ''), nameOf = s => cast(s)[0] || s.players[0];
  const say = (s, k, w, m) => put(fresh(s, `${k}-${w}`, R(k)[w]), { 名字: nameOf(s).name, ...m }), owes = s => at(s, 'piper') && (rl(s).de || 0) > 0, crossed = s => at(s, 'piper') && (owes(s) || !!rl(s).dn);
  const back0 = (s, p, k, n) => { p[k] = Math.min(k === 'hp' ? maxHp(s, p) : maxSelf(s, p), p[k] + n); };
  // 還清的一刻：付帳的人學會一曲
  function cleared(s, p, out) { const r = rl(s); r.cl = 1; const who = p && !p.ai ? p : nameOf(s); who.tn = 1; out.push(`帳還清了。${who.name}學會「${SKILLS.guidetune.n}」，只在這個故事裡用得着`); return R('piper').still + '\n\n' + say(s, 'piper', 'teach', { 名字: who.name }); }
  function payOff(s, n, p, out) { const r = rl(s), b = r.de || 0, g = Math.min(b, n); if (g <= 0) return ''; r.de = b - g; if (r.de) { out.push(`欠帳 −${g}，還欠 ${r.de}`); return ''; } return cleared(s, p, out); }
  function denied(s, n, out) { const r = rl(s); r.de = 0; r.dn = 1; out.push('帳賴掉了：欠帳變成 0，不可以再付。花衣人記住了'); if (n) out.push(inkNote(s, gainInk(s, n))); }
  // 裝備變舊：暫時由身上拿走，離開故事才復原
  function age(s, out) {
    const can = standing(s).filter(p => !p.ai).flatMap(p => KS.filter(k => p[k] && !(p.ag && p.ag[k]) && !EQUIP[p[k]].own && !onLoan(p, k)).map(k => [p, k])); // 同一格已經有一件變舊的，不再抽中，免得蓋過第一件
    if (!can.length) { const p = nameOf(s); const d = p.down ? 0 : hurt(s, p, 'self', Math.min(N.bare, p.self - 1), out); if (d) out.push(`沒有裝備可以變舊：${p.name} 自我 −${d}`); return ''; }
    const [p, k] = pick(s, can), id = p[k], h = p.hp, m = p.self, a = { ...p.ag, [k]: { id, ...(isForged(p, id) ? { f: 1 } : {}), ...(fromHome(p, id) ? { b: 1 } : {}) } };
    wear(s, p, k, null); a.hp = (a.hp || 0) + h - p.hp; a.self = (a.self || 0) + m - p.self; p.ag = a; out.push(`${p.name}的「${EQUIP[id].n}」變舊了：加成、技能和套裝暫時不算，離開這個故事便復原`);
    return say(s, 'lanke', 'old', { 名字: p.name, 物件: EQUIP[id].n });
  }
  // pick(p, k)：那一格選了換回舊的一件。沒有問過便留下現在的一件
  function renew(s, out, back) {
    let x = ''; for (const p of s.players) { const a = p.ag; if (!a) continue; delete p.ag;
      for (const k of KS) if (a[k]) { const { id, f, b } = a[k], now = p[k], E1 = EQUIP[id].n; if (now === id) { const home = fromHome(p, now), fg = f || isForged(p, now), lose = !EQUIP[id].own && !(home && b); wear(s, p, k, id, fg, home || b); if (lose) ownInk(s, p, worth); out.push(`${p.name}有兩件「${E1}」，留下${fg ? '加工過的' : ''}一件${lose ? `，另一件化成 ${worth} 滴墨` : ''}`); continue; }
        if (now && back && back(p, k)) { const gone = !EQUIP[now].own && !fromHome(p, now); wear(s, p, k, id, f, b); if (gone) ownInk(s, p, worth); out.push(`${p.name}換回「${E1}」，${gone ? `「${EQUIP[now].n}」化成 ${worth} 滴墨` : `放下「${EQUIP[now].n}」`}`); continue; }
        if (now && back) { const gone = !EQUIP[id].own && !b; if (gone) ownInk(s, p, worth); out.push(`${p.name}留下「${EQUIP[now].n}」，${gone ? `「${E1}」化成 ${worth} 滴墨` : `放下「${E1}」`}`); continue; }
        if (now) { if (!b) ownInk(s, p, worth); out.push(`「${EQUIP[id].n}」變回原樣，但位置已經有別的裝備${b ? '，留在這裡' : `，化成 ${worth} 滴墨`}`); continue; } wear(s, p, k, id, f, b); out.push(`${p.name}的「${EQUIP[id].n}」變回原樣`); if (!x) x = say(s, 'lanke', 'renew', { 名字: p.name, 物件: EQUIP[id].n }); }
      if (!p.down) for (const k of ['hp', 'self']) if (a[k] > 0) back0(s, p, k, a[k]); }
    return x;
  }
  // 生命第一次過半：悔棋
  function halfway(s, p) {
    const nd = s.node, e = ENEMIES[nd.id]; if (!nd.sb || nd.half || nd.hp <= 0 || nd.hp > nd.mhp / 2) return; nd.half = true;
    if (nd.id === 'endgame') { const b = nd.hp, h = nd.hh || [nd.mhp], to = Math.max(b, nd.round > N.undo ? h[nd.round - N.undo - 1] ?? nd.mhp : nd.mhp); nd.hp = to; feed(s, { turn: put(fresh(s, 'half-endgame', e.half), { 名字: (p || nameOf(s)).name }) }); feed(s, { note: `它悔了一次棋：生命由 ${b} 退回 ${to}。這一場不會再有` }); }
    feed(s, { turn: e.p2 });
  }
  // 記在帳上的傷害一次過扣清
  function collect(s, p, why) { const nd = s.node, n = nd.bk || 0; if (!n) return; nd.bk = 0; press(s); nd.hp = Math.max(0, nd.hp - n); if (p) feed(s, { turn: put(fresh(s, 'tell-mayor', ENEMIES.mayor.tell), { 名字: p.name }) }); feed(s, { note: `${why}：帳上的 ${n} 點傷害一次過扣清` }); halfway(s, p); }
  // 帳上欠得愈多，市長打人愈痛
  const press = s => { const nd = s.node; if (nd.id === 'mayor') wealth(s, Math.min(N.painMax, Math.floor((nd.bk || 0) / N.per))); };
  const wealth = (s, x) => { const nd = s.node, a = nd.atk; if (a && a.rx) a.d += x - (nd.ex || 0); nd.ex = x; };
  // 引路的一曲：把這一招指向別處
  function steer(s) { const nd = s.node, a = nd.atk, t = nd.tu; if (!t || !a || a.wind || a.none) return; delete nd.tu; const p = t !== 'foe' && s.players.find(p => p.id === t && !p.down); a.all = false; a.t = p ? [p.id] : []; if (!p) a.me = 1; a.sd = t; }
  function land(s, x) {
    const nd = s.node, d = SKILLS.dropstone.dmg; feed(s, { turn: put(fresh(s, 'land', LAND_LINES.lanke), { 名字: x.n, 敵名: nd.n }) });
    if (nd.id === 'mayor' && !calmed1(s)) { nd.bk = (nd.bk || 0) + d; press(s); feed(s, { note: `${x.n}的「${SKILLS.dropstone.n}」落下：${d} 點傷害，先記在帳上` }); return; }
    nd.hp = Math.max(0, nd.hp - d); feed(s, { note: `${x.n}的「${SKILLS.dropstone.n}」落下：傷害 ${d}` }); halfway(s, s.players.find(p => p.id === x.id));
  }
  return {
    owes, crossed, halfway, steer,
    // 結果裡的幾個欄位
    fx(s, fx, actor, out, paid) {
      if (fx.game && at(s, 'lanke')) { rl(s).gm = (rl(s).gm || 0) + 1; out.push('看了一局棋。山下又過了很多年'); }
      if (!at(s, 'piper')) return; const r = rl(s); let x = '';
      if (fx.debt && r.de === undefined && !r.dn) { r.de = fx.debt; r.sn = (actor || nameOf(s)).id; out.push(`欠帳 ${fx.debt}：之後每一幕可以用墨歸還。拖得愈久欠得愈多，走到最後仍未還清，他會拿走別的東西`); }
      if (fx.deny && !r.cl && !r.dn) denied(s, 0, out);
      if (fx.pay && r.de > 0) x = payOff(s, fx.ink < 0 ? Math.min(fx.pay, Math.max(0, -paid)) : fx.pay, actor, out); if (x) s.held = [s.held, x].filter(Boolean).join('\n\n');
    },
    // 走進一幕之前：花衣人問一次
    before(s, now) {
      const r = rl(s); if (!at(s, 'piper') || s.act < 2 || r.aq === s.act) return false; r.aq = s.act; if (r.de === undefined && !r.dn) { r.de = N.debt; r.sn = nameOf(s).id; } if (!(r.de > 0)) return false;
      const d = r.de, ink = inkHere(s), half = Math.ceil(d / 2), o = [], pay = (t, n) => o.push({ t, d: `墨滴 −${n}，${n >= d ? '帳便還清了' : `欠帳減至 ${d - n}`}`, py: n });
      if (ink >= d) pay('照數目付清', d); if (ink > half && d >= 4) pay('先還一半', half); else if (ink > 0 && ink < d) pay('把瓶子裡的墨全部倒給他', ink);
      o.push({ t: '請他再等一等', d: `現在不用付，欠帳增至 ${d + N.wait}`, wa: 1 }, { t: '說從來沒有這一回事', d: `欠帳變成 0，得到 ${N.deny} 滴墨，但以後不可以再付。他記性很好`, dn: 1 });
      openVote(s, { type: 'toll', n: '牆上的數目', x: say(s, 'piper', 'owe') + `\n\n花衣人站在路口，不催，也不讓開。現在欠他 ${d} 滴墨。`, o }, now); return true;
    },
    // 一幕的結果之後：再看一局，還是起身
    after(s, now) {
      const r = rl(s); if (!at(s, 'lanke') || s.act > 1 || r.gq === s.act) return false; r.gq = s.act; const W = N.watch, c = '，但有一件裝備暫時失效，山下也會過更多年';
      openVote(s, { type: 'watch', n: '下一局', x: '童子把棋子一粒一粒撿回盒裡，又擺開新的一局。其中一個抬起頭，拍拍旁邊的草地。', o: [{ t: '再看一局，含着他們給的果子', d: `全隊 生命 +${W.hp}${c}`, k: 'hp' }, { t: '再看一局，聽他們唱歌', d: `全隊 自我 +${W.self}${c}`, k: 'self' }, { t: '再看一局，把棋步抄下來', d: `墨滴 +${W.ink}${c}`, k: 'ink' }, { t: '站起來，拍掉身上的草', d: '繼續往下走', no: 1 }] }, now); return true;
    },
    // 沒有人投票：不替玩家花東西
    idle: nd => (nd.type === 'toll' ? nd.o.findIndex(o => o.wa) : nd.type === 'watch' ? nd.o.length - 1 : -1),
    resolve(s, i, how, p, now) {
      const nd = s.node, o = nd.o[i], out = [], r = rl(s); let x; p = p || nameOf(s); s.extra = 0;
      if (nd.type === 'toll') {
        if (o.py) { const g = -gainInk(s, -o.py); out.push(inkNote(s, -g)); x = [say(s, 'piper', 'pay', { 名字: p.name }), payOff(s, g, p, out)].filter(Boolean).join('\n\n'); }
        else if (o.dn) { x = say(s, 'piper', 'deny', { 名字: p.name }); denied(s, N.deny, out); } else { r.de += N.wait; x = say(s, 'piper', 'wait', { 名字: p.name }); out.push(`欠帳 +${N.wait}，現在欠 ${r.de}`); }
      } else if (o.no) { x = say(s, 'lanke', 'leave', { 名字: p.name }); out.push('沒有看下去，裝備照舊'); }
      else { x = say(s, 'lanke', 'watch', { 名字: p.name }); r.gm = (r.gm || 0) + 1; const v = N.watch[o.k]; if (o.k === 'ink') out.push(inkNote(s, gainInk(s, v))); else { for (const q of standing(s)) heal(s, q, o.k, v); out.push(`全隊 ${o.k === 'hp' ? '生命' : '自我'} +${v}`); } out.push('山下又過了很多年'); const a = age(s, out); if (a) x += '\n\n' + a; checkWipe(s); }
      if (nd.type === 'toll') { r.tp = [`你${humans(s).length > 1 ? '們' : ''}選了「${o.t}」。`.replace('。」。', '。」'), x].join('\n\n'); r.tf = out; return 'go'; } // 不另外停一頁，寫在下一幕的開頭
      if (o.no) return x;
      s.next = s.next && s.next.go === 'lose' ? s.next : { go: 'after' }; showResult(s, { type: 'result', n: nd.n, chose: o.t, how, x, fx: out, from: nd.type }, now);
    },
    // 一幕開頭的一句
    lead(s, node, tell) {
      const r = rl(s), add = x => { node.pre = node.pre ? node.pre + '\n\n' + x : x; }, was = r.tp;
      if (was) { add(was); for (const f of r.tf || []) tell(node, f); delete r.tp; delete r.tf; } else if (at(s, 'piper') && s.act > 1 && !owes(s)) add(say(s, 'piper', r.dn ? 'denied' : 'clear'));
      if (at(s, 'lanke') && s.act === 2) add(say(s, 'lanke', (r.gm || 0) < 2 ? 'near' : r.gm < 4 ? 'far' : 'gone'));
    },
    // 走完最後一幕、首領之前：還欠着的，他拿走一件
    take(s, now) {
      const r = rl(s); if (!at(s, 'piper') || r.tk) return false; if (r.de === undefined && !r.dn) r.de = N.debt; r.tk = 1; if (!crossed(s)) return false;
      const hs = humans(s), p = hs.find(p => p.id === r.sn) || nameOf(s), ks = KS.filter(k => p[k] && !EQUIP[p[k]].own && !onLoan(p, k)), soft = ks.filter(k => !fromHome(p, p[k])), rs = s.relics.filter(id => !RELICS[id].own), out = []; let name;
      if (ks.length) { const k = pick(s, soft.length ? soft : ks), id = p[k], h = p.hp, m = p.self; r.tkn = { p: p.id, k, id, ...(isForged(p, id) ? { f: 1 } : {}), ...(fromHome(p, id) ? { b: 1 } : {}) }; wear(s, p, k, null); r.tkn.hp = h - p.hp; r.tkn.self = m - p.self; name = EQUIP[id].n; out.push(`${p.name}失去「${name}」`); }
      else if (rs.length) { const id = pick(s, rs); s.relics.splice(s.relics.indexOf(id), 1); clampAll(s); r.tkn = { p: p.id, r: id }; name = RELICS[id].n; out.push(`失去異物「${name}」`); }
      else { const n = -gainInk(s, -N.take); r.tkn = { p: p.id, ink: n }; name = '墨瓶'; out.push(n ? inkNote(s, -n) : '瓶子是空的，他甚麼也沒有拿到'); }
      out.push('打贏他，便可以要回來'); s.next = { go: 'coda' }; showResult(s, { type: 'result', n: '結帳', x: say(s, 'piper', 'take', { 名字: p.name, 物件: name }), fx: out, from: 'toll' }, now); return true;
    },
    giveBack(s, fx) {
      const r = rl(s), t = r.tkn; if (!t) return; delete r.tkn; const p = s.players.find(q => q.id === t.p) || nameOf(s);
      if (t.id) { if (p[t.k]) { const a = p.ag || {}; p.ag = { ...a, [t.k]: { id: t.id, ...(t.f ? { f: 1 } : {}), ...(t.b ? { b: 1 } : {}), w: 1 }, hp: (a.hp || 0) + (t.hp || 0), self: (a.self || 0) + (t.self || 0) }; fx.push(`要回「${EQUIP[t.id].n}」${p[t.k] === t.id ? '' : '。那一格已經有別的裝備，離開之前可以選留哪一件'}`); return; } wear(s, p, t.k, t.id, t.f, t.b); if (!p.down) for (const k of ['hp', 'self']) if (t[k] > 0) back0(s, p, k, t[k]); fx.push(`${p.name}要回「${EQUIP[t.id].n}」`); }
      else if (t.r) { s.relics.push(t.r); fx.push(`要回異物「${RELICS[t.r].n}」`); } else if (t.ink) { gainInk(s, t.ink); fx.push(`要回 ${t.ink} 滴墨`); }
    },
    lostFx(s) { const t = (s.rl || {}).tkn; return !t ? '' : t.id ? `「${EQUIP[t.id].n}」留在他那裡` : t.r ? `「${RELICS[t.r].n}」留在他那裡` : t.ink ? '墨留在他那裡' : ''; },
    boss: s => { const B = STORY_BOSS[s.story]; return B && B.alt && crossed(s) ? B.alt : B; },
    renew(s, back) { const out = [], x = renew(s, out, back); if (x) out.unshift(x); return out; },
    // 離開這個故事，無論由哪一條路
    leave(s) { const out = []; for (const p of s.players) delete p.tn; const x = renew(s, out); if (x) out.unshift(x); return out; },
    status(s) {
      const a = [], r = s.rl || {}; if (at(s, 'piper')) { if (r.de > 0) a.push([`欠帳 ${r.de}`, `欠花衣人 ${r.de} 滴墨。拖得愈久欠得愈多，走到最後仍未還清，他會拿走別的東西。`]); else if (r.dn) a.push(['賴了帳', '不可以再付。花衣人記住了。']); for (const p of s.players) if (p.tn) a.push([SKILLS.guidetune.n, `${p.name}在這個故事裡，每場戰鬥可以用一次。`]); }
      if (at(s, 'lanke') && r.gm) a.push(['看了棋', `看了 ${r.gm} 局。看得愈多，山下過得愈久。`]); for (const p of s.players) for (const k of KS) if (p.ag && p.ag[k] && !p.ag[k].w) a.push([OLDN, `${p.name}的「${EQUIP[p.ag[k].id].n}」暫時不算，離開這個故事便復原。`]);
      for (const p of s.players) if (p.ow) a.push(['攤檔欠帳', `${p.name}欠攤檔 ${p.ow} 滴墨。之後得到的墨先用來還。`]); if (s.dk && s.dk.length && s.phase !== 'combat') a.push([SKILLS.dropstone.n, `有 ${s.dk.length} 子未落下，下一場戰鬥開始時落下。`]); return a;
    },
    /* 攤檔賒帳 */
    credit: (s, p) => (p && setOn(p, 'piper', 2) ? Math.max(0, N.credit - (p.ow || 0)) : 0),
    onTab(s, p, n) { p.ow = (p.ow || 0) + n; },
    sweep(s) { for (const p of s.players) if (p.ow > 0) { const n = Math.min(p.ow, inkOf(s, p)); if (n > 0) { ownInk(s, p, -n); p.ow -= n; if (s.phase === 'result') s.node.fx = [...(s.node.fx || []), `${p.name}先還給攤檔 ${n} 滴墨${p.ow ? `，還欠 ${p.ow} 滴` : '，攤檔的帳還清了'}`]; if (!p.ow) delete p.ow; } } },
    owing: (s, p) => geared(s, p, 'piper', 3) && (owes(s) || p.ow > 0),
    /* 戰鬥 */
    canCall: s => s.node.id === 'mayor' && !!s.node.bk,
    call(s, p) { s.acts[p.id] = 'call'; collect(s, p, `${p.name}「${ENEMIES.mayor.act.n}」`); },
    // 打中市長：先記在帳上。回傳真正扣去的傷害
    bank(s, p, dmg, out) { const nd = s.node; if (nd.id !== 'mayor' || !dmg || calmed1(s)) return dmg; nd.bk = (nd.bk || 0) + dmg; press(s); feed(s, { turn: put(fresh(s, 'half-mayor', ENEMIES.mayor.half), { 名字: p.name }) }); out.push(`${dmg} 點傷害先記在帳上，現在記下了 ${nd.bk} 點`); return 0; },
    shoo(s, out) { const nd = s.node; if (nd.tr === 'ratcrowd' && nd.ex) { wealth(s, nd.ex - 1); out.push(`趕走了一隻，還多 ${nd.ex} 隻`); } },
    // 敵人這一招用哪一式
    plan(s, e) { const nd = s.node; if (nd.tr !== 'blackstone') return null; if (!nd.pl || nd.pi >= 3) { nd.pl = [0, 1, 2].map(() => Math.floor(rnd(s) * e.at.length)); nd.pi = 0; nd.pn = 1; } const i = nd.pi++, a = e.at[nd.pl[i]]; return i === 2 ? { ...a, d: a.d + N.third, last: 1 } : a; },
    planned(s, a) { const nd = s.node; if (a.last) nd.atk.big = 1; if ((nd.tr === 'ratcrowd' || nd.id === 'mayor') && !nd.atk.all && !calmed1(s)) { nd.atk.rx = 1; nd.atk.d += nd.ex || 0; } steer(s); },
    open(s) { const nd = s.node; if (nd.id === 'endgame') nd.hh = [nd.hp]; if (nd.id !== 'typo' && s.dk && s.dk.length) { const l = s.dk; delete s.dk; for (const x of l) if (nd.hp > 0) land(s, x); else (s.dk = s.dk || []).push(x); } this.tip(s); },
    tip(s) { const nd = s.node; if (nd.pn) { delete nd.pn; if (!calmed1(s)) { feed(s, { turn: habitLine(s, 'blackstone') }); } } },
    // 每個回合開始
    turn(s) {
      const nd = s.node, r = nd.round, off = calmed1(s), up = standing(s).filter(p => !p.ai && !p.away); delete nd.mk; if (nd.hh) nd.hh[r - 1] = nd.hp;
      for (const x of (nd.dp || []).filter(x => x.at <= r)) { nd.dp = nd.dp.filter(y => y !== x); if (nd.hp > 0) land(s, x); else (s.dk = s.dk || []).push(x); } if (nd.dp && !nd.dp.length) delete nd.dp; if (nd.hp <= 0) return;
      if (nd.tr === 'ratcrowd' && r > 1 && (nd.ex || 0) < N.more) { wealth(s, (nd.ex || 0) + 1); feed(s, { turn: habitLine(s, 'ratcrowd') }); feed(s, { note: `又多了一隻，現在多 ${nd.ex} 隻：單人攻擊 +${nd.ex}` }); }
      if (nd.id === 'mayor' && nd.bk > 0) { const g = Math.ceil(nd.bk / N.rate); nd.bk += g; press(s); feed(s, { note: `帳上生了利息 +${g}，現在記下了 ${nd.bk} 點${nd.ex ? `。市長的單人攻擊 +${nd.ex}` : ''}` }); }
      this.tip(s); if (nd.id === 'mayor' && r >= N.auto && (r - N.auto) % N.autoEach === 0) collect(s, null, '帳記得太長，紙堆自己塌了下來'); if (nd.hp <= 0) return;
      if (nd.id === 'piperman' && r > 1 && !off && up.length && !(up.length < 2 && nd.mkL === r - 1)) { const p = pick(s, up), l = (nd.lp || {})[p.id] || 'hit', ok = l !== 'hit' && SKILLS[l] && this.usable(s, p, l) ? l : 'hit'; nd.mk = { id: p.id, act: ok }; nd.mkL = r; feed(s, { turn: put(fresh(s, 'half-piperman', ENEMIES.piperman.half), { 名字: p.name }) }); feed(s, { note: `${p.name}這個回合只可以用「${SKILLS[ok].n}」或撤退` }); }
      if (r === 3) nd.sn = Object.fromEntries(standing(s).map(p => [p.id, [p.hp, p.self]])); else if (r === 4 && nd.sn) { for (const p of standing(s)) { const w = nd.sn[p.id]; if (!w || !geared(s, p, 'lanke', 2)) continue; const a = heal(s, p, 'hp', Math.max(0, w[0] - p.hp)), b = heal(s, p, 'self', Math.max(0, w[1] - p.self)); if (a || b) { fire(s, 'lanke2', p); feed(s, { note: `${p.name}取回上一個回合失去的：${[a && `生命 +${a}`, b && `自我 +${b}`].filter(Boolean).join('，')}（${setName('lanke')}）` }); } } delete nd.sn; }
    },
    usable: (s, p, id) => (p.cd[id] || 0) <= s.node.round,
    forced: (s, p) => { const m = s.node.mk; return m && m.id === p.id ? m.act : ''; },
    did(s, p, id) { s.node.lp = { ...s.node.lp, [p.id]: id }; },
    // 不用擲骰的兩招
    special: id => !!SKILLS[id] && !!(SKILLS[id].aim || SKILLS[id].delay),
    use(s, p, id, to) {
      const nd = s.node, k = SKILLS[id]; p.cd[id] = 99; s.acts[p.id] = id; this.did(s, p, id);
      if (k.delay) { nd.dp = [...(nd.dp || []), { id: p.id, n: p.name, at: nd.round + k.delay }]; feed(s, { turn: k.x }); feed(s, { note: `${p.name}使出「${k.n}」：三個回合之後落下，造成 ${k.dmg} 點傷害` }); return; }
      const q = to && to !== 'foe' && s.players.find(x => x.id === to && !x.down); nd.tu = q ? q.id : 'foe'; if (nd.turn === 'fast') steer(s); feed(s, { turn: put(fresh(s, 'lead-tune', LEAD_LINES.piper), { 名字: p.name, 敵名: nd.n }) }); feed(s, { note: `${p.name}使出「${k.n}」：敵人下一招會打${q ? q.name : '它自己'}` });
    },
    canRest: (s, p) => s.phase === 'combat' && geared(s, p, 'lanke', 3) && !mem(s, p, 'hold'),
    rest(s, p) { note(s, p, 'hold', s.node.round); s.acts[p.id] = 'still'; feed(s, { note: `${p.name}停了一個回合，下一個回合可以出手兩次（${setName('lanke')}）` }); },
    // 儲起的一次：上一個回合停過
    twice(s, p) { const h = mem(s, p, 'hold'); if (!h || h >= s.node.round) return false; note(s, p, 'hold', 0); if (!geared(s, p, 'lanke', 3)) return false; fire(s, 'lanke3', p); return true; },
    keep(s) { const l = s.node.dp; if (l && l.length) s.dk = [...(s.dk || []), ...l.map(({ id, n }) => ({ id, n }))].slice(-4); },
    effects(s, add) {
      const nd = s.node, e = ENEMIES[nd.id], m = nd.mk, p = m && s.players.find(p => p.id === m.id);
      if (nd.id === 'mayor') add('foe', HABITS.mayor.n, `已記下 ${nd.bk || 0} 點傷害`, `直至有人${e.act.n}`); if (nd.ex) add('foe', `多了 ${nd.ex} 隻`, `單人攻擊 +${nd.ex}`, '每打中一次少一隻');
      if (nd.id === 'endgame' && !nd.half) add('foe', HABITS.endgame.n, '生命第一次過半，會退回兩個回合之前', '每場一次');
      if (nd.tr === 'blackstone' && nd.pl) { const l = nd.pl.slice(nd.pi).map((x, i) => `${e.at[x].n}（${e.at[x].to === 'all' ? '全隊' : '一人'}${e.at[x].kind === 'hp' ? '生命' : '自我'}${nd.pi + i === 2 ? `，特別重，可打斷` : ''}）`); add('foe', HABITS.blackstone.n, l.length ? `之後是：${l.join('，再')}` : '這三步的最後一步，特別重，可打斷', l.length ? `還有 ${l.length} 步` : '下一次出手'); }
      if (p) add(p.id, HABITS.piperman.n, `只可以用「${SKILLS[m.act].n}」或撤退`, '這個回合'); if (nd.tu) add('foe', SKILLS.guidetune.n, `下一招會打${nd.tu === 'foe' ? '它自己' : (s.players.find(p => p.id === nd.tu) || {}).name}`, '下一次出手');
      for (const x of nd.dp || []) add('foe', SKILLS.dropstone.n, `${x.n}的一子，落下時造成 ${SKILLS.dropstone.dmg} 點傷害`, `還有 ${Math.max(1, x.at - nd.round)} 個回合落下`);
      for (const p of standing(s)) if (mem(s, p, 'hold')) add(p.id, `套裝「${setName('lanke')}」`, '可以出手兩次', mem(s, p, 'hold') < nd.round ? '這個回合' : '下一個回合'); else if (this.owing(s, p)) add(p.id, `套裝「${setName('piper')}」`, `傷害 +${N.owedDmg}`, '直至還清');
    }
  };
};
