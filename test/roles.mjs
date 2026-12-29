// 先 node build.mjs solo /tmp/solo.html。選角色頁：兩區、選用、刪除、內置角色署名、空的樣子、闊度
import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }), errs = [], ok = (n, x) => { console.log(x ? '✓' : '✗', n); if (!x) process.exitCode = 1; };
const one = async (w, h, n, cast) => {
  const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), T = `${w} 闊，${n} 位${cast ? '，有內置' : ''}：`; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(([n, cast]) => { if (cast) window.__CAST__ = [{ id: 'cast-a', name: '示範甲', by: '<b>作者</b>', bio: '簡介。' }, { id: 'cast-b', name: '沒有署名' }, { id: 'x', name: '編號不對', by: '乙' }]; if (!localStorage['slop.meta']) localStorage['slop.meta'] = JSON.stringify({ chars: Array.from({ length: n }, (_, i) => ({ id: 'c' + i, name: '角色' + i, bio: '一句簡介。'.repeat(16), t: 1 })), cur: 'c0' }); }, [n, cast]);
  await p.goto('file:///tmp/solo.html'); await p.click('[data-a=chars]');
  ok(T + '沒有橫向溢出', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); ok(T + '卡片數目', await p.locator('#r-own .role:not(.fresh)').count() === n); ok(T + '滿額便不能再捏', await p.locator('[data-a=new]').count() === (n < 12 ? 1 : 0));
  if (n > 1) { await p.click('[data-a=use][data-v=c1]'); ok(T + '選用後標示使用中', await p.locator('.role.on h3').innerText() === '角色1'); await p.click('[data-a=del][data-v=c1]'); await p.click('[data-a=delyes]'); ok(T + '刪除使用中的角色，改用第一位', await p.locator('.role.on h3').innerText() === '角色0'); }
  if (!cast) ok(T + '未有內置角色時有說明', /仍在準備/.test(await p.locator('#r-cast').innerText()));
  else { ok(T + '沒有署名或編號不對的不顯示', await p.locator('#r-cast .role').count() === 1); ok(T + '署名照原文顯示', (await p.locator('.by').innerText()).includes('<b>作者</b>')); ok(T + '內置角色不能編輯或刪除', !await p.locator('#r-cast [data-a=edit],#r-cast [data-a=del]').count()); await p.click('[data-a=use][data-v=cast-a]'); await p.click('[data-a=home]'); ok(T + '首頁顯示選用的內置角色', (await p.locator('.me').innerText()).includes('示範甲')); await p.click('[data-a=solo]'); ok(T + '可以帶進單人冒險', (await p.locator('#app').innerText()).includes('示範甲')); }
};
await Promise.all([one(360, 740, 12), one(390, 844, 2, true), one(820, 1180, 3), one(1024, 768, 3, true), one(1440, 900, 1)]);
const { join } = await import('../src/store.js'), m = { chars: [], cur: 'cast-a', notes: [], ends: [], runs: 0, wins: 0, hg: 0, best: 0, items: [], keeps: [], opened: [], ops: [], edits: {}, gone: [] };
ok('與雲端合併後，仍然選用內置角色', join(m, { chars: [] }).cur === 'cast-a'); ok('已不存在的自己角色不會留着', join({ ...m, cur: 'gone' }, { chars: [] }).cur === null);
ok('沒有頁面錯誤', !errs.length); console.log(errs.slice(0, 3)); await b.close();
