// 自動玩家用：「缺頁」撕走的選項看不見、也不能選，改選下一項
export const torn = (nd, i) => !!nd.tn && !nd.tn.by && nd.tn.i === i;
export const T = (nd, i) => (torn(nd, i) ? (i + 1) % nd.o.length : i);
