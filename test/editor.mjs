// 捏角色的七個頁籤：用法 node test/editor.mjs（先建置 /tmp/solo.html）
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const ok = (n, x) => { console.log(x ? '✓' : '✗', n); if (!x) process.exitCode = 1; }, b = await chromium.launch(), errs = [], URL_ = 'file:///tmp/solo.html';
for (const width of [390, 1440]) {
  const c = await b.newContext({ viewport: { width, height: 844 } }), p = await c.newPage(); p.setDefaultTimeout(5000); p.on('pageerror', e => errs.push(String(e))); await p.goto(URL_);
  const tab = v => p.click(`.tabs [data-a=etab][data-v=${v}]`), cell = k => p.locator(`[data-a=lookopen][data-v=${k}] b`).innerText(), saved = n => p.evaluate(n => JSON.parse(localStorage['slop.meta']).chars.find(c => c.name === n), n), T = `${width}：`;
  await p.click('[data-a=chars]'); await p.click('[data-a=savechar]'); ok(T + '沒有名字便不能儲存', /取一個名字/.test(await p.innerText('#toast')));
  await p.fill('#c-name', '<b>九火'); await p.fill('#c-bio', '簡介內容'); await p.fill('#f-0', '怕天亮'); ok(T + '名字即時顯示，不會當成程式碼', await p.innerText('#who-n') === '<b>九火');
  await tab('look'); await p.click('[data-a=lookopen][data-v=hair]'); await p.fill('#look-q', '紅'); ok(T + '搜尋只留下有這個字的選項', (await p.locator('#look-o button:visible').allInnerTexts()).every(x => x.includes('紅')));
  await p.fill('#look-q', '外黑內紅'); await p.click('[data-a=lookdone]'); ok(T + '自己寫的字，不按「用」也會收下', await cell('hair') === '外黑內紅');
  await p.click('[data-a=lookopen][data-v=eyes]'); await p.fill('#look-q', '藍'); await p.keyboard.press('Escape'); ok(T + '搜尋到一半不會當成答案', await cell('eyes') === '不選' && await p.evaluate(() => document.activeElement.dataset.v) === 'eyes');
  await p.click('[data-a=lookopen][data-v=eyes]'); ok(T + '再打開時，打過的字還在', await p.inputValue('#look-q') === '藍'); await p.fill('#look-q', '左金右藍'); await p.keyboard.press('Enter'); ok(T + '按 Enter 便使用', await cell('eyes') === '左金右藍'); await p.click('[data-a=lookdone]');
  await p.click('[data-a=lookopen][data-v=feat]'); for (const i of [0, 1, 2, 3]) await p.locator('#look-o button').nth(i).click(); ok(T + '特徵最多三項', (await cell('feat')).split('、').length === 3 && /最多選三項/.test(await p.innerText('#toast'))); await p.click('[data-a=lookdone]');
  await p.click('[data-a=lookopen][data-v=scent]'); await p.click('[data-a=lookno]'); await p.click('[data-a=lookdone]');
  await tab('trait'); await p.click('[data-a=trait][data-v=gambler]'); await tab('persona'); await p.click('[data-a=occ][data-v=hurt]'); await p.fill('#l-hurt-0', '好痛'); await p.click('[data-a=addline]'); await p.fill('#l-hurt-1', '真的好痛');
  await tab('id'); ok(T + '換頁後內容還在', await p.inputValue('#c-bio') === '簡介內容' && await p.inputValue('#f-0') === '怕天亮');
  const seen = new Set(); let kept = true; for (let i = 0; i < 12; i++) { await p.click('[data-a=fillrest]'); const w = await p.innerText('.who'); seen.add(w); kept &&= w.includes('愛賭一把') && w.includes('外黑內紅') && w.includes('左金右藍'); } ok(T + '替我捏好：每次不同，選過的不變', kept && seen.size > 6);
  await tab('look'); ok(T + '替我捏好：明確選「不選」的一格不會填', await cell('scent') === '不選'); await p.click('[data-a=lookfill]'); ok(T + '隨機填滿空格', !(await p.locator('.cells button b').allInnerTexts()).includes('不選') && await cell('hair') === '外黑內紅');
  await tab('persona'); await p.click('[data-a=savechar]'); await p.waitForSelector('[data-a=resume],[data-a=solo]'); const x = await saved('<b>九火'); ok(T + '全部存好', x.bio === '簡介內容' && x.trait === 'gambler' && x.lines.hurt.join() === '好痛,真的好痛' && x.look.hair === '外黑內紅' && Object.values(x.pts).reduce((a, b) => a + b) === 150 && Object.values(x.stats).every(v => v <= 60) && !x.tale.i);
  await p.click('[data-a=chars]'); await p.click('[data-a=edit]'); await p.click('[data-a=fillrest]'); ok(T + '舊角色：已有的內容不會改', /沒有改動/.test(await p.innerText('#toast'))); await p.click('header [data-a=back]'); ok(T + '沒有改動時直接返回', await p.locator('[data-a=new]').count() === 1);
  await p.click('[data-a=edit]'); await p.fill('#c-bio', '改了'); await p.click('header [data-a=back]'); await p.click('#modal [data-a=close]'); ok(T + '有改動時先問，可以繼續捏', await p.inputValue('#c-bio') === '改了'); await p.click('header [data-a=back]'); await p.click('[data-a=backyes]'); ok(T + '不儲存便離開', (await saved('<b>九火')).bio === '簡介內容');
  await p.click('[data-a=edit]'); await p.focus('.tabs [data-v=skill]'); await p.keyboard.press('Enter'); await p.focus('[data-a=skill] >> nth=2'); await p.keyboard.press('Enter'); ok(T + '鍵盤操作後焦點不會跑掉', await p.evaluate(() => document.activeElement.dataset.a === 'skill' && document.activeElement.classList.contains('on')));
  await c.close();
}
ok('沒有程式錯誤 ' + errs.join('；'), !errs.length); await b.close();
