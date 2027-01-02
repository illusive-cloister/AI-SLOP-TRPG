// 需要先 node build.mjs。重置單人故事的確認、內容和不影響其他資料
import { chromium } from 'playwright-core'; import http from 'node:http'; import { readFileSync } from 'node:fs';
const ok = (n, x) => { console.log(x ? '✓' : '✗', n); if (!x) process.exitCode = 1; }, errs = [];
const srv = http.createServer((q, r) => { const f = q.url.split('?')[0]; try { const b = readFileSync('docs' + (f === '/' ? '/index.html' : f)); r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html'); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(5073);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--no-proxy-server'] }), c = await b.newContext({ viewport: { width: 375, height: 667 } });
await c.addInitScript(() => { globalThis.__FIRE__ = { apiKey: 'demo', projectId: 'demo-slop', testId: 'z' + Math.random(), databaseURL: 'http://127.0.0.1:9000/?ns=demo-slop-default-rtdb', emulator: true }; });
const p = await c.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.goto('http://127.0.0.1:5073/');
const st = { str: 30, dex: 30, int: 30, wil: 30, cha: 30 }, meta = () => p.evaluate(() => JSON.parse(localStorage['slop.meta']));
await p.evaluate(st => { localStorage['slop.meta'] = JSON.stringify({ chars: Array.from({ length: 8 }, (_, i) => ({ id: 'c' + i, name: '角' + i, stats: st, trait: 'cook', persona: 'calm', skill: 'heavy', look: {}, color: 1, lines: {}, t: 1 })), cur: 'c1', runs: 9, notes: [0, 1, 2], plot: { g: 9, pg: 4, sv: 1 } }); }, st);
await p.reload(); await p.click('[data-a=solo]'); await p.click('[data-a=start]'); await p.waitForSelector('.stage h2'); ok('有一局單人冒險', await p.evaluate(() => !!localStorage['slop.solo'])); await p.reload();
const type = async () => { await p.fill('#roomcode', '0page'); await p.press('#roomcode', 'Enter'); await p.waitForSelector('#codepw'); }, pass = async q => { await q.fill('#codepw', '87' + '39'); await q.press('#codepw', 'Enter'); };
await type(); await p.screenshot({ path: '/tmp/zero.png' }); await p.press('#modal [data-a=close]', 'Enter'); ok('取消後甚麼也不變', (await meta()).plot.g >= 9 && await p.evaluate(() => !!localStorage['slop.solo']));
await type(); await pass(p); await p.waitForTimeout(200); const m = await meta();
ok('單人進度歸零，未完成的一局結束', !m.plot.g && !m.plot.sv && !await p.evaluate(() => localStorage['slop.solo'])); ok('八位角色、局數和註記全部保留', m.chars.length === 8 && m.runs === 9 && m.notes.length === 3);
await p.click('[data-a=chars]'); ok('超過六位時不能再捏新的', !await p.locator('[data-a=new]').count()); await p.screenshot({ path: '/tmp/zero-chars.png', fullPage: true });
// 同一帳號兩部裝置：一部重置，另一部不會把舊進度帶回來（需要模擬器）
{ const id = 'zz' + Math.random(), dev = async () => { const k = await b.newContext({ viewport: { width: 375, height: 667 } }); await k.addInitScript(id => { globalThis.__FIRE__ = { apiKey: 'demo', projectId: 'demo-slop', testId: id, databaseURL: 'http://127.0.0.1:9000/?ns=demo-slop-default-rtdb', emulator: true }; }, id); const q = await k.newPage(); q.on('pageerror', e => errs.push(String(e))); await q.goto('http://127.0.0.1:5073/'); return q; };
  const A = await dev(), B = await dev(), put = q => q.evaluate(st => { localStorage['slop.meta'] = JSON.stringify({ chars: [{ id: 'c1', name: '角', stats: st, trait: 'cook', persona: 'calm', skill: 'heavy', look: {}, color: 1, lines: {}, t: 1 }], cur: 'c1', runs: 9, plot: { g: 9, pg: 4, sv: 1 } }); }, st), g = q => q.evaluate(() => JSON.parse(localStorage['slop.meta']).plot.g || 0);
  for (const q of [A, B]) { await put(q); await q.reload(); await q.click('[data-a=in]'); await q.locator('[data-a=out]').waitFor(); await q.waitForTimeout(800); }
  await A.fill('#roomcode', '0PAGE'); await A.press('#roomcode', 'Enter'); await pass(A); await A.waitForTimeout(1500); await B.reload(); await B.waitForTimeout(2000); await A.reload(); await A.waitForTimeout(1500);
  ok('雲端和另一部裝置都收到重置', await g(A) === 0 && await g(B) === 0); }
ok('沒有頁面錯誤', !errs.length); if (errs.length) console.log(errs); await b.close(); srv.close();
