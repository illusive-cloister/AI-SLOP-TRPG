// 用法：node build.mjs → docs/（GitHub Pages 用）；node build.mjs solo 路徑 → 單一檔案的單人試玩版
import { build } from 'esbuild'; import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const solo = process.argv[2] === 'solo', html = readFileSync('src/index.html', 'utf8'), css = readFileSync('src/style.css', 'utf8');
const stub = { name: 'stub', setup(b) { b.onLoad({ filter: /net-fire\.js$/ }, () => ({ contents: 'export {}', loader: 'js' })); b.onLoad({ filter: /config\.js$/ }, () => ({ contents: 'export const firebaseConfig = null', loader: 'js' })); } };
const r = await build({ entryPoints: ['src/main.js'], bundle: true, write: false, format: 'iife', charset: 'utf8', minify: !solo, target: 'es2022', plugins: solo ? [stub] : [], logLevel: 'error', logOverride: { 'import-is-undefined': 'silent' } });
const js = r.outputFiles[0].text;
if (solo) writeFileSync(process.argv[3], html.replace('<!--STYLE-->', () => `<style>${css}</style>`).replace('<!--SCRIPT-->', () => `<script>${js.replaceAll('</script', '<\\/script')}</script>`));
else { const h = Date.now().toString(36); mkdirSync('docs', { recursive: true }); writeFileSync('docs/app.js', js); writeFileSync('docs/style.css', css); writeFileSync('docs/.nojekyll', ''); writeFileSync('docs/index.html', html.replace('<!--STYLE-->', `<link rel="stylesheet" href="style.css?${h}">`).replace('<!--SCRIPT-->', `<script src="app.js?${h}"></script>`)); }
