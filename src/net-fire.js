// 多人連線與帳號（Firebase）。沒有伺服器程式：每個人都用同一套規則計算，由資料庫的交易功能避免互相覆蓋。
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInAnonymously, signInWithPopup, signInWithCredential, linkWithPopup, linkWithCredential, GoogleAuthProvider, signOut, connectAuthEmulator } from 'firebase/auth';
import { getDatabase, ref, get, set, push, update, remove, onValue, onChildAdded, onDisconnect, runTransaction, connectDatabaseEmulator, query, limitToLast } from 'firebase/database';
import { reduce, newRoom, upgrade, VER } from './engine.js';
import { scrub } from './scrub.js';
import { pack as wrap, unpack } from './pack.js';

let auth, db, offset = 0, testId = null; // testId 只在本機模擬器測試時使用
export function startFire(cfg, onUser) {
  const app = initializeApp(cfg); auth = getAuth(app); db = getDatabase(app);
  if (cfg.emulator) { testId = cfg.testId; connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectDatabaseEmulator(db, '127.0.0.1', 9000); }
  onValue(ref(db, '.info/serverTimeOffset'), x => { offset = x.val() || 0; });
  onAuthStateChanged(auth, u => onUser(u ? { uid: u.uid, guest: u.isAnonymous, name: u.displayName || '' } : null));
}
export const now = () => Date.now() + offset;
async function user() { await auth.authStateReady(); return auth.currentUser || (await signInAnonymously(auth)).user; }

/* 帳號 */
export async function googleIn() {
  const g = new GoogleAuthProvider(), u = auth.currentUser;
  if (testId) { const c = GoogleAuthProvider.credential(JSON.stringify({ sub: testId, email: testId + '@example.com', email_verified: true })); let r; try { r = u && u.isAnonymous ? await linkWithCredential(u, c) : await signInWithCredential(auth, c); } catch (e) { if (e.code !== 'auth/credential-already-in-use') throw e; r = await signInWithCredential(auth, c); } return { uid: r.user.uid, guest: false, name: testId }; }
  if (u && u.isAnonymous) {
    try { const r = await linkWithPopup(u, g); await r.user.getIdToken(true); return { uid: r.user.uid, guest: false, name: r.user.providerData[0]?.displayName || '' }; }
    catch (e) { if (e.code !== 'auth/credential-already-in-use') throw e; const c = GoogleAuthProvider.credentialFromError(e); const r = await signInWithCredential(auth, c); return { uid: r.user.uid, guest: false, name: r.user.displayName || '' }; }
  }
  const r = await signInWithPopup(auth, g); return { uid: r.user.uid, guest: false, name: r.user.displayName || '' };
}
export const googleOut = () => signOut(auth);
export async function cloudLoad(uid) { const x = await get(ref(db, `users/${uid}`)); return x.exists() ? JSON.parse(x.val().j) : null; }
// 先與雲端現有的一份合併才寫入，兩部裝置同時遊玩也不會互相覆蓋。回傳合併後的資料
export async function cloudSave(uid, data, join) { let out = data; await runTransaction(ref(db, `users/${uid}`), cur => { out = cur ? join(data, JSON.parse(cur.j)) : data; return { t: now(), j: JSON.stringify(out) }; }, { applyLocally: false }); return out; }

/* 房間 */
const AZ = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MINE = 'slop.rooms', mine = () => { try { return JSON.parse(localStorage.getItem(MINE)) || []; } catch { return []; } };
const keepMine = a => { try { localStorage.setItem(MINE, JSON.stringify(a.slice(-30))); } catch { /* 不影響遊玩 */ } };
const forget = code => keepMine(mine().filter(c => c !== code));
// 沒有伺服器可以定時打掃，所以由開過房的人在下次開房時，清走自己超過一日沒有動靜的舊房間
async function sweep() { for (const code of mine()) { try { const x = await get(ref(db, `rooms/${code}/s`)); if (x.exists() && now() - x.val().t < 864e5) continue; if (x.exists()) await remove(ref(db, `rooms/${code}`)); forget(code); } catch { /* 下次再清 */ } } }
// 資料庫規則未更新時會拒絕新格式，這時改用舊格式再試一次，並記住結果
let plain = false; const denied = e => /permission.denied/i.test(`${e && e.code} ${e && e.message}`), pack = s => wrap(s, now(), plain);
async function write(f) { try { return await f(); } catch (e) { if (!denied(e)) throw e; plain = !plain; try { return await f(); } catch (x) { plain = !plain; throw x; } } }
export async function createRoom(tutorial, intro) {
  const u = await user();
  for (let k = 0; k < 8; k++) {
    const code = Array.from(crypto.getRandomValues(new Uint8Array(5)), b => AZ[b % 32]).join(''), old = await get(ref(db, `rooms/${code}/s`));
    if (old.exists() && now() - old.val().t < 864e5) continue;
    if (old.exists()) await remove(ref(db, `rooms/${code}`));
    const s = newRoom({ code, seed: crypto.getRandomValues(new Int32Array(1))[0], host: u.uid, settings: { tutorial, intro }, now: now() });
    const r = await write(() => runTransaction(ref(db, `rooms/${code}/s`), cur => (cur ? undefined : pack(s))));
    if (r.committed) { keepMine([...mine(), code]); sweep(); return code; }
  }
  throw new Error('暫時找不到可用的房號，請再試一次。');
}
export async function openRoom(code, cb) {
  const u = await user(), base = `rooms/${code}`, uid = u.uid;
  const first = await get(ref(db, `${base}/s`));
  const was = first.exists() && unpack(first.val()); if (first.exists() && !was) throw new Error('讀不懂這個房間的資料。請重新載入頁面再試；仍然不行的話，請重新開房。');
  if (was && was.ver !== VER) {
    // 房間是舊版開的：沒有其他人在線時才轉成新格式，否則仍開着舊頁面的隊友會看不懂。交易只會成功一次
    if (was.ver > VER) throw new Error('你的頁面比這個房間舊。請重新載入頁面，再輸入房號。');
    const there = (await get(ref(db, `${base}/p`))).val() || {}; if (Object.keys(there).some(k => k !== uid)) throw new Error('隊友的頁面版本較舊。請全隊先離開並重新載入頁面，再輸入房號，進度會保留。');
    await write(() => runTransaction(ref(db, `${base}/s`), cur => { if (!cur) return cur; const s = unpack(cur); if (!s || s.ver === VER) return undefined; const n = upgrade(s, now()); return n ? pack(n) : undefined; }, { applyLocally: false }));
    if (unpack((await get(ref(db, `${base}/s`))).val())?.ver !== VER) throw new Error('你的頁面比這個房間舊。請重新載入頁面，再輸入房號。');
  }
  if (!first.exists()) throw new Error('找不到這個房號。請核對一次，或請房主重新開房。');
  const tab = Math.random().toString(36).slice(2, 12); let claimed = false; // 這一處的記號，用來分辨同一帳號的另一處
  const offs = [], inner = []; let state = null, present = {}, gone = {}, tick, closed = false, linked = false, marking = false;
  const me = ref(db, `${base}/p/${uid}`);
  const pic = ref(db, `${base}/a/${uid}`), arts = ref(db, `${base}/g/${uid}`), list = ref(db, `${base}/i/${uid}`);
  // 登記在線。先約定斷線時清走標記，再寫上標記和小圖
  const mark = async () => { if (closed || marking || net.taken) return; marking = true; try { await onDisconnect(me).remove(); if (!closed) { await set(me, true); await net.putImg(); await net.putStand(); } } catch { /* 下一秒再試 */ } marking = false; if (closed) await remove(me).catch(() => {}); };
  const net = { uid, code, now, avatars: {}, img: '', taken: false, stands: {}, stand: null,
    // 改回在這裡玩
    async claim() { const ok = await net.dispatch({ type: 'seat' }); if (ok) { net.taken = false; await mark(); if (state) cb.state(state); } return ok; },
    // 小圖只在主人連線期間存在：斷線時由資料庫自動刪除，重新連上再放一次
    async putImg() { if (closed || !net.img || net.taken) return; await onDisconnect(pic).remove(); if (!closed) await set(pic, net.img); },
    // 立繪：圖片本身放在 g，隊友要用到哪一張才下載；i 只有各張的編號，圖沒有變便不用再下載。舊的資料庫規則不接受，便當作沒有立繪
    async putStand() {
      if (closed || !net.stand || net.taken) return;
      try { await onDisconnect(arts).remove(); await onDisconnect(list).remove(); if (closed) return; for (const [k, p] of Object.entries(net.stand.pics)) await set(ref(db, `${base}/g/${uid}/${k}`), p); if (!closed) await set(list, net.stand.list); }
      catch (e) { if (denied(e)) net.stand = null; }
    },
    get oldRules() { return plain; }, // 資料庫仍用舊規則
    async getStand(id, k) { return (await get(ref(db, `${base}/g/${id}/${k}`))).val(); },
    // 成為房間成員之後，才有權讀取圖片和聊天
    async joined(img, stand) {
      if (!img && net.img) img = 'data:image/jpeg;base64,'; // 換了一位沒有頭像的角色：放一張空的，隊友才不會看到舊的
      if (!stand && net.stand) { net.stand = null; await remove(arts).catch(() => {}); await set(list, '').catch(() => {}); }
      net.stand = stand || null; net.img = img && img.length <= 30000 ? img : ''; inner.splice(0).forEach(x => x()); cb.clearChat();
      inner.push(onValue(ref(db, `${base}/a`), x => { Object.assign(net.avatars, x.val() || {}); cb.avatars(); }, () => {}));
      inner.push(onChildAdded(query(ref(db, `${base}/c`), limitToLast(60)), x => cb.chat(x.val()), () => {}));
      inner.push(onValue(ref(db, `${base}/i`), x => { Object.assign(net.stands, x.val() || {}); cb.avatars(); }, () => {}));
      await net.putImg(); await net.putStand();
    },
    async dispatch(a) {
      if (closed) return false;
      const r = await write(() => runTransaction(ref(db, `${base}/s`), cur => { if (!cur) return cur; const old = unpack(cur); if (!old || old.ver !== VER) return undefined; const n = reduce(old, { id: uid, ...a, tab, now: now() }); return n ? pack(n) : undefined; }, { applyLocally: false }));
      if (r.committed && (a.type === 'join' || a.type === 'seat')) claimed = true;
      return r.committed;
    },
    chat(n, x) { return push(ref(db, `${base}/c`), { u: uid, n: n.slice(0, 12), x: x.slice(0, 200), t: now() }); },
    async leave() {
      // 已由另一處接手：靜靜離開，不影響那一處的座位和在線標記
      if (net.taken) { closed = true; clearInterval(tick); [...offs, ...inner].forEach(f => f()); return; }
      const last = !state || state.players.filter(p => !p.ai && !p.away && p.id !== uid).length === 0;
      const wipeRoom = last && state && (state.phase === 'lobby' || state.phase === 'end') && state.players.some(p => p.id === uid);
      if (net.img) { await onDisconnect(pic).cancel(); await remove(pic); }
      if (net.stand) { await Promise.all([arts, list].map(async x => { await onDisconnect(x).cancel(); await remove(x); })).catch(() => {}); }
      if (!wipeRoom) await net.dispatch({ type: 'leave' });
      closed = true; clearInterval(tick); [...offs, ...inner].forEach(f => f());
      await onDisconnect(me).cancel();
      if (wipeRoom) { await remove(ref(db, base)); forget(code); } else await remove(me);
    } };
  offs.push(onValue(ref(db, '.info/connected'), x => { linked = !!x.val(); cb.online(linked); if (linked) mark(); }));
  offs.push(onValue(ref(db, `${base}/s`), x => { if (!x.exists()) { if (!closed) cb.gone(); return; } const raw = unpack(x.val()); if (!raw) return; state = scrub(raw);
    const p = state.players.find(p => p.id === uid), was = net.taken; if (claimed && p && p.tab) net.taken = p.tab !== tab;
    if (net.taken && !was) { onDisconnect(me).cancel().catch(() => {}); for (const x of [pic, arts, list]) onDisconnect(x).cancel().catch(() => {}); }
    cb.state(state); }));
  offs.push(onValue(ref(db, `${base}/p`), x => { present = x.val() || {}; cb.present(present); }));
  // 每秒檢查：時間到便推進；有人斷線超過 8 秒便由系統代行。由排最前的在線玩家負責，其他人稍後補上。
  let busy = false;
  tick = setInterval(async () => {
    if (net.taken) return;
    // 標記可能被另一個分頁或遲來的斷線清掉：仍然連線便補寫
    if (linked && !closed && !present[uid]) mark();
    if (!state || busy || closed || !present[uid]) return;
    const hs = state.players.filter(p => !p.ai), on = hs.filter(p => present[p.id]), rank = on.findIndex(p => p.id === uid); if (rank < 0) return;
    const t = now(); let a = null;
    const due = state.deadline || state.hush; // hush：一直沒有人選，而有人在等
    if (due && t > due + 300 + rank * 2500) a = { type: 'timeout', pid: state.pid };
    for (const p of hs) {
      if (present[p.id]) { delete gone[p.id]; if (p.away && state.phase !== 'lobby') a = a || (p.id === uid || rank === 0 ? { type: 'away', who: p.id, val: false } : null); }
      else { gone[p.id] = gone[p.id] || t; if (state.phase === 'lobby') { if (t - gone[p.id] > 60000) a = a || { type: 'leave', id: p.id }; } else if (!p.away && t - gone[p.id] > 8000 + rank * 2500) a = a || { type: 'away', who: p.id, val: true }; }
    }
    if (a) { busy = true; try { await net.dispatch(a); } catch { /* 下一秒再試 */ } busy = false; }
  }, 1000);
  return net;
}
