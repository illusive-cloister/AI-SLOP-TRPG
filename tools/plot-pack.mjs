// 把單人劇情的正文打亂，存成 src/plot-data.js。儲存庫公開，這樣可以避免無意中看到劇情；載入時由 src/plot.js 還原。
// 用法：node tools/plot-pack.mjs 正文檔案.mjs [輸出檔案]。多人房的正文輸出到 src/multi-data.js
import { pathToFileURL } from 'node:url'; import { resolve } from 'node:path'; import { writeFileSync } from 'node:fs'; import { turn } from '../src/scramble.js';
const m = await import(pathToFileURL(resolve(process.argv[2])).href), text = JSON.stringify(m);
if (turn(turn(text, 1), -1) !== text) throw new Error('還原後不相符');
writeFileSync(process.argv[3] || 'src/plot-data.js', `// 由 tools/plot-pack.mjs 產生，含劇透，文字已打亂。不要直接修改\nexport default ${JSON.stringify(turn(text, 1))};\n`);
