// 十二個故事的正文，每個故事一個檔案。加故事：加一個檔案，再在這裡加一行；故事的名稱、敵人、碎片和託付放在 content.js、shards.js 或 src/stories/
import * as hood from './hood.js';
import * as candy from './candy.js';
import * as mermaid from './mermaid.js';
import * as snow from './snow.js';
import * as maze from './maze.js';
import * as skin from './skin.js';
import * as bird from './bird.js';
import * as raksha from './raksha.js';
import * as perseus from './perseus.js';
import * as rapunzel from './rapunzel.js';
import * as seven from './seven.js';
import * as sirens from './sirens.js';
export const DATA = { hood, candy, mermaid, snow, maze, skin, bird, raksha, perseus, rapunzel, seven, sirens };
export const ALL_ACTS = Object.values(DATA).flatMap(m => m.ACTS);
