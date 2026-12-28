// 中文換行：盡量在標點之後才換行；引號和括號內的短句、名字、詞語不拆開。
// 畫面上每一段新文字出現時自動處理，所以寫故事和寫畫面時都不用理會。
const END = /[，。！？；：、…～!?;　]/, CLOSE = /[」』）〉》】”’)]/, PAIR = { '「': '」', '『': '』', '（': '）', '〈': '〉', '《': '》', '【': '】' };
const wide = s => { let n = 0; for (const c of s) n += c.charCodeAt(0) < 0x2000 ? 0.62 : 1; return n; };
let seg = null; try { seg = new Intl.Segmenter('zh-Hant', { granularity: 'word' }); } catch { /* 舊瀏覽器：不分詞，其餘照常 */ }

// 切成不可拆開的小段。lim 是一行放得下多少個字；names 是不可拆開的名字
export function pieces(text, lim, names = []) {
  const out = [], put = (t, keep) => t && out.push({ t, keep: keep && [...t].length > 1 && wide(t) <= lim }), nm = names.filter(n => n && n.length > 1).sort((a, b) => b.length - a.length);
  // 先找出整段：到標點為止，連同後面的下引號。短的引號和括號當作一個整體
  let cur = [], i = 0; const flush = () => {
    const all = cur.map(x => x.t).join(''); if (wide(all) <= lim) put(all, true);
    else for (const x of cur) { if (x.atom && wide(x.t) <= lim) put(x.t, true); else words(x.t); } cur = []; };
  const words = t => { if (!seg) return put(t); let p = ''; for (const { segment: w } of seg.segment(t)) { if (END.test(w[0]) || CLOSE.test(w[0])) { p += w; continue; } put(p, true); p = w; } put(p, true); }; // 標點跟着前面的詞
  const add = (t, atom) => { const l = cur[cur.length - 1]; if (!atom && l && !l.atom) l.t += t; else cur.push({ t, atom }); };
  while (i < text.length) {
    const c = text[i];
    if (c === '\n') { flush(); put('\n'); i++; continue; }
    const n = nm.find(n => text.startsWith(n, i)); if (n) { add(n, true); i += n.length; continue; }
    if (PAIR[c]) { const j = text.indexOf(PAIR[c], i); if (j > 0) { let k = j + 1; while (k < text.length && (CLOSE.test(text[k]) || END.test(text[k]))) k++; const q = text.slice(i, k); if (!q.includes('\n') && wide(q) <= Math.min(lim, 16)) { add(q, true); i = k; if (END.test(q.at(-1)) || END.test(q.at(-2))) flush(); continue; } } }
    if (END.test(c)) { let k = i + 1; while (k < text.length && (END.test(text[k]) || CLOSE.test(text[k]))) k++; add(text.slice(i, k)); i = k; flush(); continue; }
    add(c); i++;
  }
  flush(); return out;
}

/* ---------- 套用到畫面 ---------- */
const SKIP = 'input,textarea,select,script,style,svg,title,#clock,#die,#net,.tile,t-x', CJK = /[\u3400-\u9fff]/;
let names = () => [];
function room(el, base) { // 這段文字所在的方格，一行放得下多少個字
  let b = el, d; while (b && b !== document.body && ((d = getComputedStyle(b).display) === 'inline' || d === 'contents')) b = b.parentElement;
  const c = getComputedStyle(b), w = b.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight), f = parseFloat(getComputedStyle(el).fontSize);
  return Math.floor((w > 40 ? w : base - 40) / f * 10) / 10 - 0.3;
}
function apply(roots) {
  const list = [], app = document.getElementById('app'), base = app ? app.clientWidth - 32 : 300, nm = names();
  for (const r of roots) { if (!r.isConnected) continue; const at = r.nodeType === 3 ? r.parentElement : r; if (!at || at.closest(SKIP)) continue;
    if (r.nodeType === 3) list.push(r); else { const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT); while (w.nextNode()) list.push(w.currentNode); } }
  // 先量度全部，再一次過寫入，避免反覆重排
  const jobs = [...new Set(list)].filter(n => CJK.test(n.data) && n.data.trim().length > 1 && !n.parentElement.closest(SKIP)).map(n => [n, pieces(n.data, Math.max(4, room(n.parentElement, base)), nm)]);
  for (const [n, ps] of jobs) { const x = document.createElement('t-x'); for (const p of ps) if (p.keep) { const k = document.createElement('t-k'); k.textContent = p.t; x.append(k); } else x.append(p.t); n.replaceWith(x); }
}
export function watchText(getNames) {
  names = getNames; if (typeof MutationObserver === 'undefined') return;
  const ob = new MutationObserver(ms => { apply(ms.flatMap(m => [...m.addedNodes]).filter(n => n.nodeType === 1 || n.nodeType === 3)); ob.takeRecords(); });
  ob.observe(document.body, { childList: true, subtree: true }); apply([document.body]); ob.takeRecords();
  let w = innerWidth, t; const redo = root => { for (const x of root.querySelectorAll('t-x')) x.replaceWith(x.textContent); apply([root]); ob.takeRecords(); };
  addEventListener('resize', () => { if (innerWidth === w) return; w = innerWidth; clearTimeout(t); t = setTimeout(() => redo(document.body), 120); });
  document.addEventListener('toggle', e => { if (e.target.open) redo(e.target); }, true); // 摺疊的內容打開後才量得到寬度
}
