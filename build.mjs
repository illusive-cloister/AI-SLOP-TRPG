// 用法：node build.mjs → docs/（GitHub Pages 用）；node build.mjs solo 路徑 → 單一檔案的單人試玩版
import { build } from 'esbuild'; import { createHash } from 'node:crypto'; import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, copyFileSync } from 'node:fs';
const solo = process.argv[2] === 'solo', html = readFileSync('src/index.html', 'utf8'), css = readFileSync('src/style.css', 'utf8');
const oc = solo ? [] : readdirSync('oc').filter(f => /\.(png|webp|jpg)$/.test(f)); // 角色立繪
const stub = { name: 'stub', setup(b) { b.onLoad({ filter: /net-fire\.js$/ }, () => ({ contents: 'export {}', loader: 'js' })); b.onLoad({ filter: /config\.js$/ }, () => ({ contents: 'export const firebaseConfig = null', loader: 'js' })); } };
const r = await build({ entryPoints: ['src/main.js'], bundle: true, define: { OC_FILES: JSON.stringify(oc), BUILD_ID: solo ? '""' : '"@@BUILD@@"' }, write: false, format: 'iife', charset: 'utf8', minify: !solo, target: 'es2022', plugins: solo ? [stub] : [], logLevel: 'error', logOverride: { 'import-is-undefined': 'silent' } });
let js = r.outputFiles[0].text;
if (solo) writeFileSync(process.argv[3], html.replace('<!--STYLE-->', () => `<style>${css}</style>`).replace('<!--SCRIPT-->', () => `<script>${js.replaceAll('</script', '<\\/script')}</script>`));
else { const h = createHash('sha1').update(js + css + html).digest('hex').slice(0, 10); js = js.replaceAll('@@BUILD@@', h); // 內容不變，編號便不變，不會誤報更新
  mkdirSync('docs', { recursive: true }); rmSync('docs/oc', { recursive: true, force: true }); if (oc.length) { mkdirSync('docs/oc'); for (const f of oc) copyFileSync('oc/' + f, 'docs/oc/' + f); } writeFileSync('docs/app.js', js); writeFileSync('docs/style.css', css); writeFileSync('docs/version.json', JSON.stringify({ v: /VERSION = '([^']+)'/.exec(readFileSync('src/changes.js', 'utf8'))[1], id: h })); writeFileSync('docs/.nojekyll', ''); // 根目錄也放一份入口，GitHub Pages 選 /(root) 或 /docs 都能運作
  for (const [f, d] of [['docs/index.html', ''], ['index.html', 'docs/']]) writeFileSync(f, html.replace('<!--STYLE-->', `<link rel="stylesheet" href="${d}style.css?${h}">`).replace('<!--SCRIPT-->', `<script src="${d}app.js?${h}"></script>`)); writeFileSync('.nojekyll', ''); }
