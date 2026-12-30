// 需要先啟動 Firebase 模擬器。三位玩家真連線試空白的字：打字不會被別人的動作打斷、提議、斷線重連、補票成立，網頁指令無效
import { unpack } from '../src/pack.js'; import { chromium } from 'playwright-core'; import http from 'node:http'; import { readFileSync } from 'node:fs';
// 要按兩次才生效的按鈕
const twice = async l => { await l.click(); await new Promise(r => setTimeout(r, 420)); await l.click(); };
const srv = http.createServer((q, r) => { const f = q.url.split('?')[0]; try { const b = readFileSync('docs' + (f === '/' ? '/index.html' : f)); r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html'); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(5077);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--no-proxy-server'] }), errs = [], ok = (n, x, m) => { console.log(x ? '✓' : '✗', n); if (!x) { process.exitCode = 1; if (m) console.log(m); } };
const mk = async i => { const c = await b.newContext({ viewport: i ? { width: 390, height: 780 } : { width: 1100, height: 900 } }), p = await c.newPage(); p.on('pageerror', e => errs.push(i + ' ' + e));
  await p.addInitScript(() => { globalThis.__FIRE__ = { apiKey: 'demo', projectId: 'demo-slop', databaseURL: 'http://127.0.0.1:9000/?ns=demo-slop-default-rtdb', emulator: true }; }); await p.goto('http://127.0.0.1:5077/'); await p.click('[data-a=chars]'); await p.fill('#c-name', '玩家' + i); await p.click('[data-a=etab][data-v=stat]'); await p.click('[data-a=preset][data-v="0"]'); await p.click('[data-a=savechar]'); return p; };
const P = []; for (let i = 0; i < 3; i++) P.push(await mk(i));
await P[0].click('[data-a=host]'); const code = await P[0].locator('.code').textContent({ timeout: 8000 });
const db = async () => unpack(await (await fetch(`http://127.0.0.1:9000/rooms/${code}/s.json?ns=demo-slop-default-rtdb`, { headers: { authorization: 'Bearer owner' } })).json());
for (const p of P.slice(1)) { await p.fill('#roomcode', code); await p.click('form[data-f=join] button'); await p.locator('.code').waitFor(); }
await P[0].waitForFunction(() => document.body.textContent.includes('3/4'));
for (const k of ['tutorial', 'intro']) { const e = P[0].locator(`[data-set=${k}]`); if (await e.count() && await e.isChecked()) await e.click(); }
const until = async f => { for (let i = 0; i < 150; i++) { const s = await db(); if (f(s)) return s; await new Promise(r => setTimeout(r, 200)); } throw Error('等不到'); };
await until(s => !s.settings.tutorial && !s.settings.intro); await P[0].click('[data-a=start]');
for (const p of P) await p.click('.stage [data-a=vote][data-v="0"]'); for (const p of P) await twice(p.locator('.stage [data-a=own]').first()); for (const p of P) await p.click('.stage [data-a=ready]');
let s = await until(s => s.node.edit); for (const p of P) await p.locator('.wet').waitFor();
const A = P[1], bad = '<b>x</b>'; await A.click('.wet'); await A.locator('.edit .tile.void').click(); await A.locator('#bk').waitFor();
await A.click('[data-a=rewrite]'); ok('空的寫不出來，有一句說明', (await A.locator('#bkn').innerText()).length > 6 && (await db()).players[1].blank === 1);
await A.locator('#bk').pressSequentially('南無'); await P[2].locator('.stage [data-a=vote]').first().click(); await until(s => Object.keys(s.votes).length === 1); await new Promise(r => setTimeout(r, 400));
ok('別人投票時，打到一半的字和游標都在', await A.locator('#bk').inputValue() === '南無' && await A.evaluate(() => document.activeElement.id === 'bk' && document.activeElement.selectionStart === 2)); await A.locator('#bk').pressSequentially('喝囉怛那'); ok('超過四個字便打不進去，句子跟着變', await A.locator('#bk').inputValue() === '南無喝囉' && (await A.locator('.wet').innerText()).includes('南無喝囉') && (await A.locator('#bkn').innerText()).includes('0'));
// 輸入法拼到一半時，畫面不重畫
await A.evaluate(() => { const e = document.querySelector('#bk'); window.__bk = e; e.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true })); }); await P[2].locator('.stage [data-a=vote]').nth(1).click(); await until(s => Object.values(s.votes)[0] === 1); await new Promise(r => setTimeout(r, 400)); const same = await A.evaluate(() => document.querySelector('#bk') === window.__bk); await A.evaluate(() => window.__bk.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }))); ok('輸入法未完成時不重畫，完成後照常更新', same && await A.evaluate(() => document.querySelector('#bk') !== window.__bk));
await A.screenshot({ path: '/tmp/b-net-type.png' }); await A.locator('#bk').fill(bad); await A.click('[data-a=rewrite]'); s = await until(s => s.node.o.some(o => o.word)); const n = s.node.o.length - 1; await P[0].getByText('需要 2 人').waitFor();
ok('提議成為選項，全隊看得見，不會變成網頁指令', s.node.o[n].tx === '<b>x' && await P[0].locator('.opts b', { hasText: /^x/ }).count() === 0 && (await P[0].locator('.opts').innerText()).includes('＜b＞x'));
const url = A.url(); await A.goto('about:blank'); s = await until(s => s.players[1].away); ok('提議的人斷線：空白的字和墨都沒有用去', s.players[1].blank === 1 && s.players[1].ink === 2 && s.phase === 'vote' && s.node.o[n].tx === '<b>x');
await A.goto(url); if (!await A.locator('.stage h2').count()) { await A.fill('#roomcode', code); await A.click('form[data-f=join] button'); } await until(s => !s.players[1].away); await A.locator('.stage .wet').waitFor(); ok('重連後看得見自己的提議', (await A.locator('.opts').innerText()).includes('＜b＞x'));
await P[0].locator('.stage [data-a=vote]').last().click(); s = await until(s => s.node.ed); ok('過半數同意後成立，只用去提出的人那一個，由他付墨', s.phase === 'vote' && s.players[1].blank === 0 && s.players[0].blank === 1 && s.node.ed.fx.some(x => x.startsWith(s.players[1].name + '用去空白的字和 2 滴墨')) && s.players[1].ink === (Number((s.node.ed.fx.join().match(/墨滴 \+(\d+)/) || [0, 0])[1]) ? s.players[0].ink : 0) && s.words.length === 2 && s.bw === '<b>x', JSON.stringify({ph:s.phase,pl:s.players.map(p=>[p.name,p.ink,p.blank,p.trait]),fx:s.node.ed.fx,w:s.words,bw:s.bw}));
await P[2].locator('.edx').waitFor(); await P[2].screenshot({ path: '/tmp/b-net-result.png', fullPage: true });
ok('沒有頁面錯誤', !errs.length); console.log(errs); await b.close(); srv.close();
