// 四個寫法小工具，各故事檔共用
export const c = (t, st, mod, tend, ok, okf, no, nof) => ({ t, st, mod, tend, ok, okf, no, nof });
export const p = (t, tend, ok, okf) => ({ t, tend, ok, okf });
export const w = (c, see, t, tend, ok, okf) => ({ c, see, t, tend, ok, okf });
export const a = (n, to, kind, d) => ({ n, to, kind, d });
export const e = (t, tend, ok, okf, k, d) => ({ t, tend, ok, okf, k, d });
export const f = (t, st, ok, okf, no, nof, k, d) => ({ t, st, mod: 10, tend: '', ok, okf, no, nof, k, d });
export const ed = (at, o) => ({ at, to: Object.fromEntries(Object.entries(o).map(([k, [a, ok, fx]]) => [k, { a, ok, fx }])) });
