// 更新提示、捏角色與自訂台詞的瀏覽器測試（先 node build.mjs）
import { chromium } from 'playwright-core'; import http from 'node:http'; import { readFileSync, existsSync } from 'node:fs'; import { reduce, newRoom, chance, fitLines } from '../src/engine.js';
const T = { js: 'text/javascript', css: 'text/css', html: 'text/html', json: 'application/json' };
const srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/') f = '/index.html'; f = '.' + f; if (!existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', T[f.split('.').pop()] || 'text/plain'); r.end(readFileSync(f)); }).listen(5057);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--no-proxy-server'] }), errs = [], ok = (n, x) => { console.log(x ? '✓' : '✗', n); if (!x) process.exitCode = 1; };
const run = async (tag, vp) => {
  let ver = null; const p = await (await b.newContext({ viewport: vp })).newPage(); await p.route('**/version.json*', r => (ver ? r.fulfill({ contentType: 'application/json', body: ver }) : r.continue())); p.on('pageerror', e => errs.push(tag + e)); await p.goto('http://127.0.0.1:5057/');
  await p.waitForTimeout(400); ok('版本相同時沒有提示', !await p.locator('#update').isVisible());
  // 舊角色的台詞是一句文字
  await p.evaluate(() => { localStorage['slop.meta'] = JSON.stringify({ chars: [{ id: 'c1', name: '舊人', color: 1, stats: { str: 40, dex: 40, int: 40, wil: 40, cha: 40 }, trait: 'liar', persona: 'hot', lines: { ok: '舊台詞' }, t: 1 }], cur: 'c1', runs: 1 }); }); await p.reload();
  await p.click('[data-a=chars]'); await p.click('[data-a=edit]'); await p.click('[data-a=etab][data-v=persona]'); ok('舊台詞保留', await p.inputValue('#l-ok-0') === '舊台詞');
  for (let i = 1; i < 5; i++) { await p.click('[data-a=addline][data-v=ok]'); await p.fill(`#l-ok-${i}`, '第' + (i + 1) + '句'); } ok('最多 5 句', !await p.locator('[data-a=addline][data-v=ok]').count());
  await p.click('[data-a=savechar]'); ok('儲存 5 句', await p.evaluate(() => JSON.parse(localStorage['slop.meta']).chars[0].lines.ok.length) === 5);
  await p.click('[data-a=chars]'); await p.click('[data-a=new]'); await p.click('[data-a=etab][data-v=stat]'); ok('由 15 開始，剩 125 點', (await p.innerText('#left')).includes('125') && await p.innerText('#v-str') === '15');
  await p.click('#p-str'); await p.click('#p-str'); await p.click('#m-str'); ok('加兩次減一次是 20', await p.innerText('#v-str') === '20'); await p.locator('#s-dex').fill('60'); ok('到頂後不能再加', await p.locator('#p-dex').isDisabled());
  await p.click('[data-a=etab][data-v=id]'); await p.fill('#c-name', '新人'); await p.click('[data-a=savechar]'); ok('未分配完會提醒', (await p.innerText('#modal')).includes('未分配')); await p.click('#modal [data-a=etab]'); ok('返回分配會打開能力頁', await p.locator('#s-str').count() === 1); await p.screenshot({ path: `/tmp/u-${tag}-edit.png`, fullPage: true });
  ver = JSON.stringify({ v: 'v9.99', id: 'zzz' }); await p.evaluate(() => { const n = Date.now; Date.now = () => n() + 60000; dispatchEvent(new Event('focus')); }); await p.waitForSelector('#update'); ok('捏角色時只顯示橫條', await p.locator('.bar-up').isVisible() && !await p.locator('#update [data-a=update]').count()); await p.screenshot({ path: `/tmp/u-${tag}-bar.png` });
  await p.click('[data-a=etab][data-v=stat]'); await p.click('[data-a=preset][data-v="0"]'); await p.click('[data-a=savechar]'); ok('離開後全畫面提示', await p.locator('.full-up').isVisible()); await p.screenshot({ path: `/tmp/u-${tag}-full.png` }); await p.click('[data-a=later]'); ok('稍後改為橫條', await p.locator('.bar-up [data-a=update]').isVisible());
  ver = null; await p.click('[data-a=update]'); await p.waitForTimeout(700); ok('更新後提示消失，角色保留', !await p.locator('#update').isVisible() && !p.url().includes('u=') && await p.evaluate(() => JSON.parse(localStorage['slop.meta']).chars.length) === 2);
};
await Promise.all([run('d', { width: 1200, height: 860 }), run('m', { width: 375, height: 760 })]);
// 騙子與隨機台詞
const st = { str: 40, dex: 40, int: 40, wil: 40, cha: 40 }, mk = n => { let s = newRoom({ code: 'T', seed: 3, host: 'p0', settings: { tutorial: true } }); for (let i = 0; i < n; i++) s = reduce(s, { type: 'join', id: 'p' + i, now: 1, char: { name: 'P' + i, stats: st, trait: i ? 'scribe' : 'liar', persona: 'hot', lines: { ok: ['甲', '乙', '丙', '丁', '戊', '己'] } } }); return reduce(s, { type: 'start', id: 'p0', now: 2 }); };
const s1 = mk(1), s3 = mk(3), c = (s, sup, ph) => chance({ ...s, phase: ph || 'vote', mut: null }, s.players[0], { st: 'str' }, sup);
ok('騙子：單人 55，三人無支持 55、一人支持 60、全隊支持 50、戰鬥 45', [c(s1, 0), c(s3, 0), c(s3, 1), c(s3, 2), c(s3, 0, 'combat')].join() === '55,55,60,50,45'); ok('第六句會被略去', s1.players[0].lines.ok.length === 5); ok('空白台詞略去', JSON.stringify(fitLines({ ok: ['', ' '], no: 'x' })) === '{"no":["x"]}');
console.log(errs); if (errs.length) process.exitCode = 1; await b.close(); srv.close();
