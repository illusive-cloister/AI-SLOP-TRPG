// 需要先啟動 Firebase 模擬器。三位玩家真連線試改字：預覽只有自己看見、提議、斷線不自動改字、重連後補票成立
import { unpack } from '../src/pack.js'; import { chromium } from 'playwright-core'; import http from 'node:http'; import { readFileSync } from 'node:fs';
// 要按兩次才生效的按鈕
const twice = async l => { await l.click(); await new Promise(r => setTimeout(r, 420)); await l.click(); };
const srv = http.createServer((q, r) => { const f = q.url.split('?')[0]; try { const b = readFileSync('docs' + (f === '/' ? '/index.html' : f)); r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html'); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(5056);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--no-proxy-server'] }), errs = [], ok = (n, x) => { console.log(x ? '✓' : '✗', n); if (!x) process.exitCode = 1; };
const mk = async i => { const c = await b.newContext({ viewport: i ? { width: 390, height: 780 } : { width: 1100, height: 900 } }), p = await c.newPage(); p.on('pageerror', e => errs.push(i + ' ' + e));
  await p.addInitScript(() => { globalThis.__FIRE__ = { apiKey: 'demo', projectId: 'demo-slop', databaseURL: 'http://127.0.0.1:9000/?ns=demo-slop-default-rtdb', emulator: true }; }); await p.goto('http://127.0.0.1:5056/'); await p.click('[data-a=chars]'); await p.fill('#c-name', '玩家' + i); await p.click('[data-a=etab][data-v=stat]'); await p.click('[data-a=preset][data-v="0"]'); await p.click('[data-a=savechar]'); return p; };
const P = []; for (let i = 0; i < 3; i++) P.push(await mk(i));
await P[0].click('[data-a=host]'); const code = await P[0].locator('.code').textContent({ timeout: 8000 });
const db = async () => unpack(await (await fetch(`http://127.0.0.1:9000/rooms/${code}/s.json?ns=demo-slop-default-rtdb`, { headers: { authorization: 'Bearer owner' } })).json());
for (const p of P.slice(1)) { await p.fill('#roomcode', code); await p.click('form[data-f=join] button'); await p.locator('.code').waitFor(); }
await P[0].waitForFunction(() => document.body.textContent.includes('3/4'));
for (const k of ['tutorial', 'intro']) { const e = P[0].locator(`[data-set=${k}]`); if (await e.count() && await e.isChecked()) await e.click(); }
const until = async f => { for (let i = 0; i < 150; i++) { const s = await db(); if (f(s)) return s; await new Promise(r => setTimeout(r, 200)); } throw Error('等不到'); };
await until(s => !s.settings.tutorial && !s.settings.intro); await P[0].click('[data-a=start]');
for (const p of P) await p.click('.stage [data-a=vote][data-v="0"]'); for (const p of P) await twice(p.locator('.stage [data-a=own]').first()); for (const p of P) await p.click('.stage [data-a=ready]'); await until(s => s.node.type === 'layer'); for (const p of P) await p.click('.stage [data-a=ready]:enabled');
{ const q = await until(s => s.node.edit || s.node.type === 'song'); if (q.node.type === 'song') { for (const p of P) await p.click('.stage [data-a=vote][data-v="0"]'); await until(s => s.phase === 'result'); for (const p of P) await p.click('.stage [data-a=ready]'); } } let s = await until(s => s.node.edit); for (const p of P) await p.locator('.wet').waitFor();
await P[1].click('.wet'); await P[1].locator('.edit button.tile:not(:disabled)').first().click(); const pre = await P[1].locator('.wet').innerText();
await P[1].screenshot({ path: '/tmp/w-net-preview.png' }); await new Promise(r => setTimeout(r, 300));
ok('預覽只改自己的畫面', pre !== s.node.edit && await P[2].locator('.wet').innerText() === s.node.edit && (await db()).node.o.length === s.node.o.length);
await P[1].click('[data-a=rewrite]'); s = await until(s => s.node.ask); await P[0].locator('.askbar', { hasText: '附議 1／2' }).waitFor(); ok('提議獨立一條，全隊看得見', s.phase === 'vote' && !Object.keys(s.votes).length);
await P[0].screenshot({ path: '/tmp/w-net-option.png', fullPage: true });
const url = P[1].url(); await P[1].goto('about:blank'); await P[0].click('.stage [data-a=vote][data-v="0"]');
s = await until(s => s.players[1].away); ok('提議的人斷線：字和墨都沒有用去', s.words.length === 2 && s.players.filter(p => !p.ai).every(p => p.ink >= 2) && s.phase === 'vote' && !s.node.ask);
await P[1].goto(url); if (!await P[1].locator('.stage h2').count()) { await P[1].fill('#roomcode', code); await P[1].click('form[data-f=join] button'); }
await until(s => !s.players[1].away); await P[1].locator('.stage .wet').waitFor(); ok('重連後仍在同一個事件，可以再提議', await P[1].locator('.stage .wet').count() === 1);
if (!(await db()).node.ask) { await P[1].locator('.wet').click(); await P[1].locator('.edit .tile:not(.void):not([disabled])').first().click(); await P[1].click('[data-a=rewrite]'); } await P[2].locator('[data-a=askyes]').click(); s = await until(s => s.node.ed); ok('過半數同意後改字成立，留在同一幕，只用去一個字', s.phase === 'vote' && !!s.node.ed.x && s.words.length === 1 && !Object.keys(s.votes).length);
for (const p of P) await p.locator('.edx').waitFor(); ok('三個人都看見新的句子，選項仍在', (await Promise.all(P.map(p => p.locator('.stage [data-a=vote]').count()))).every(n => n >= 2)); await P[1].goto('about:blank'); await until(s => s.players[1].away); await P[1].goto(url); if (!await P[1].locator('.stage h2').count()) { await P[1].fill('#roomcode', code); await P[1].click('form[data-f=join] button'); } await P[1].locator('.edx').waitFor(); ok('改字之後斷線，回來仍看見新的句子', (await P[1].locator('.wet').innerText()).includes(s.node.ed.a.replace(/^[，。]+|[，。]+$/g, '')));
await P[2].screenshot({ path: '/tmp/w-net-result.png', fullPage: true });
ok('沒有頁面錯誤', !errs.length); console.log(errs); await b.close(); srv.close();
