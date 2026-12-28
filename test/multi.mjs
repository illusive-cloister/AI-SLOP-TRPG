// 需要先啟動 Firebase 模擬器。用四個獨立瀏覽器試開房、加入、斷線、重連、通關。
import { chromium } from 'playwright-core'; import http from 'node:http'; import { readFileSync } from 'node:fs';
const srv = http.createServer((q, r) => { const f = q.url.split('?')[0]; try { const b = readFileSync('docs' + (f === '/' ? '/index.html' : f)); r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html'); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(5055);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--no-proxy-server'] }), errs = [], N = 4, P = [];
const mk = async i => { const c = await b.newContext({ viewport: i % 2 ? { width: 390, height: 780 } : { width: 1100, height: 800 } }), p = await c.newPage(); p.on('pageerror', e => errs.push(i + ' ' + e)); p.on('console', m => m.type() === 'error' && !/favicon|404/.test(m.text()) && errs.push(i + ' ' + m.text()));
  await p.addInitScript(() => { globalThis.__FIRE__ = { apiKey: 'demo', projectId: 'demo-slop', testId: 'tester', databaseURL: 'http://127.0.0.1:9000/?ns=demo-slop-default-rtdb', emulator: true }; }); await p.goto('http://127.0.0.1:5055/'); await p.click('[data-a=chars]'); await p.fill('#c-name', '玩家' + i); if (i < 3) { await p.setInputFiles('#c-img', process.env.IMG || 'test/oc.png'); await p.waitForSelector('[data-a=noimg]'); } await p.click('[data-a=savechar]'); return p; };
for (let i = 0; i < 5; i++) P.push(await mk(i));
await P[0].click('[data-a=host]'); const code = await P[0].locator('.code').textContent({ timeout: 6000 }).catch(async e => { console.log(errs, await P[0].locator('body').innerText()); process.exit(1); }); console.log('房號', code);
const join = async p => { await p.fill('#roomcode', code); await p.click('form[data-f=join] button'); };
await Promise.all([1, 2, 3].map(i => join(P[i]))); await P[0].waitForFunction(() => document.body.textContent.includes('4/4'));
for (const i of [0, 3]) await P[i].waitForFunction(() => document.querySelectorAll('img.av').length === 3); console.log('隊友看得見圖片');
const db = async p => (await fetch(`http://127.0.0.1:9000/rooms/${code}${p}.json?ns=demo-slop-default-rtdb`, { headers: { authorization: 'Bearer owner' } })).json(); const pics = async () => Object.values(await db('/a') || {}).map(x => x.length);
console.log('圖片字數', await pics());
await join(P[4]); await P[4].waitForFunction(() => document.querySelector('#toast').textContent.includes('滿')); console.log('第五人被拒絕');
await P[1].fill('#say', '大家好 <i>x</i>'); await P[1].click('form[data-f=chat] button'); await P[3].waitForFunction(() => document.querySelector('#chat')?.textContent.includes('大家好 <i>')); console.log('聊天正常');
await P[0].click('[data-k=diff][data-v="3"]'); await P[0].click('[data-k=timer][data-v="30"]'); await P[0].waitForTimeout(300); await P[0].click('[data-a=start]'); await Promise.all(P.slice(0, N).map(p => p.waitForSelector('.stage h2')));
let t0 = Date.now(), turns = 0, off = false, done = false, seen = {};
const step = async p => { const k = await p.evaluate(() => { if (document.documentElement.scrollWidth > innerWidth) console.error('overflow'); const a = ['vote', 'act', 'pick', 'buy', 'ready'].find(a => document.querySelector(`.stage [data-a=${a}]`)); if (document.querySelector('.stage [data-a=leave]')) return 'end'; const bs = [...document.querySelectorAll(a === 'buy' ? '.stage [data-a=ready]' : `.stage [data-a=${a}]`)]; if (bs.some(b => b.classList.contains('on')) || !bs.length || bs.every(b => b.disabled)) return ''; const x = bs[Math.floor(Math.random() * bs.length)]; x.click(); return a; }); if (k) turns++; return k; };
while (Date.now() - t0 < 85000) {
  const act = off === 1 ? [0, 1, 3] : [0, 1, 2, 3], ks = await Promise.all(act.map(i => step(P[i])));
  if (await P[0].locator('.note:has-text("口供不一")').count() && !seen.w) { seen.w = 1; await P[1].click('[data-a=show]', { timeout: 800 }).catch(() => {}); await P[0].waitForTimeout(200); await P[0].screenshot({ path: '/tmp/w.png' }); }
  if (turns > 60 && !off) { off = 1; await P[2].goto('about:blank'); await P[0].waitForFunction(() => document.body.textContent.includes('離線'), null, { timeout: 20000 }).then(() => console.log('斷線後由系統代行')); console.log('斷線後圖片剩', (await pics()).length); }
  if (turns > 120 && off === 1) { off = 2; await P[2].goto('http://127.0.0.1:5055/'); await join(P[2]); await P[2].waitForSelector('.stage h2'); await P[0].waitForFunction(() => !document.body.textContent.includes('離線')); await P[2].waitForTimeout(500); console.log('重新加入成功，圖片', (await pics()).length); }
  if (ks.every(k => k === 'end')) { done = true; break; } await P[0].waitForTimeout(60);
}
const hs = await Promise.all(P.slice(0, 4).map(p => p.locator('.stage h2').textContent())); console.log(done ? '通關' : '未完成', turns, hs.join('|'), ((Date.now() - t0) / 1000 | 0) + '秒');
await P[0].screenshot({ path: '/tmp/m0.png' }); await P[1].screenshot({ path: '/tmp/m1.png' }); console.log(errs.slice(0, 8)); if (done) { for (const p of P.slice(0, 4)) { await p.click('.stage [data-a=leave]'); await p.waitForTimeout(700); } console.log('全員離開後房間：', await db('')); } else { await Promise.all(P.map(p => p.close())); await new Promise(r => setTimeout(r, 1500)); console.log('全員斷線後圖片：', await db('/a')); } await b.close(); srv.close();
