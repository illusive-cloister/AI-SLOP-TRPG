// 先 node build.mjs solo /tmp/solo.html。文字不可疊在一起：捏角色每一頁、行記、收藏，逐段檢查文字有沒有超出自己的方格
import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }), ok = (n, x) => { console.log(x ? '✓' : '✗', n); if (!x) process.exitCode = 1; };
const look = p => p.evaluate(() => { const bad = []; for (const e of document.querySelectorAll('#app p,#app label,#app small,#app h2,#app h3,#app li,#app .gap,#app .chips,#app .note,#app button')) { const s = getComputedStyle(e); if (!e.offsetHeight || s.display === 'inline' || s.overflowY !== 'visible') continue; const r = document.createRange(); r.selectNodeContents(e); const a = e.getBoundingClientRect(), q = r.getBoundingClientRect(); if (q.height && (q.bottom > a.bottom + 6 || q.top < a.top - 6)) bad.push((e.className || e.tagName) + '：' + e.textContent.trim().slice(0, 14)); } return bad; });
await Promise.all([[375, 760], [820, 1180], [1440, 900]].map(async ([w, h]) => {
  const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), T = `${w} 闊：`, chk = async n => { const x = await look(p); ok(T + n + (x.length ? ' ' + x.slice(0, 4).join('；') : ''), !x.length); };
  await p.goto('file:///tmp/solo.html'); await chk('首頁'); await p.click('[data-a=chars]'); await p.fill('#c-name', '阿九'); await p.click('[data-a=fillrest]');
  for (const v of await p.locator('.tabs [data-a=etab]').evaluateAll(a => a.map(e => e.dataset.v))) {
    await p.click(`.tabs [data-v=${v}]`); await chk('捏角色 ' + v);
    if (v === 'tale') { for (const a of ['world', 'reason', 'small']) for (const k of await p.locator(`[data-a=${a}]`).evaluateAll(x => x.map(e => e.dataset.v))) { await p.evaluate(([a, k]) => document.querySelector(`[data-a="${a}"][data-v="${k}"]`).click(), [a, k]); const x = await look(p); if (x.length) { ok(T + `來歷 ${a} ${k} ${x[0]}`, false); break; } } if (await p.locator('[data-a=dear]').count()) await p.click('[data-a=dear]'); await chk('來歷，填重要的人'); }
  }
  await p.click('[data-a=savechar]'); if (await p.locator('[data-a=saveyes]').count()) await p.click('[data-a=saveyes]'); await p.waitForTimeout(200); await chk('儲存之後');
  await p.goto('file:///tmp/solo.html'); await p.click('[data-a=book]'); await chk('收藏');
}));
await b.close();
