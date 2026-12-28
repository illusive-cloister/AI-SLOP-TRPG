import { reduce, newRoom, ACTS, chance, bestActor, standing } from '../src/engine.js';
import { RELICS, EQUIP } from '../src/content.js';
const K = ['str','dex','int','wil','cha'];
function play(n, diff, smart, seed, guide=true) {
  let r = seed*7919+1; const R = m => { r = (Math.imul(r,1103515245)+12345)&0x7fffffff; return (r>>8)%m; };
  let s = newRoom({ code:'TEST', seed, host:'p0', settings:{ diff, timer: 60, tutorial: seed%3==0, guide } }), now = 1000;
  const D = a => { now += 100; const t = reduce(s, {...a, now}); if (t) { s = JSON.parse(JSON.stringify(t)); } return !!t; };
  for (let i=0;i<n;i++) { const st = {str:50,dex:50,int:50,wil:50,cha:50}; const hi=K[i%5], lo=K[(i+2)%5]; st[hi]=70; st[lo]=30; st[K[(i+1)%5]]=60; st[K[(i+3)%5]]=40; D({type:'join',id:'p'+i,char:{name:'P'+i,color:i,stats:st,trait:['scribe','watch','liar','healer','gambler','reader'][(seed+i)%6],persona:'hot'}}); }
  D({type:'start',id:'p0'});
  let steps=0; const info={max:0,phases:{},cors:{}};
  while (s.phase!=='end') {
    if (++steps>3000) throw new Error('stuck '+s.phase+' '+JSON.stringify(s.node).slice(0,300));
    info.phases[s.phase+':'+s.node.type]=(info.phases[s.phase+':'+s.node.type]||0)+1; s.cors.forEach(c=>info.cors[c]=1);
    info.max=Math.max(info.max, JSON.stringify(s).length);
    if (s.players.some(p=>!Number.isFinite(p.hp)||p.hp<0||p.self<0||(!p.down&&(p.hp===0||p.self===0)))) throw new Error('bad hp '+JSON.stringify(s.players));
    if (/undefined|NaN|\{a\}|\{b\}/.test(JSON.stringify(s))) throw new Error('bad text '+JSON.stringify(s).match(/.{60}(undefined|NaN|\{a\}|\{b\}).{40}/)[0]);
    const pid=s.pid;
    if (R(40)===0) { now += 90000; if (D({type:'timeout'})) continue; }
    if (R(60)===0 && n>1) { const w='p'+(1+R(n-1)); const p=s.players.find(q=>q.id===w); D({type:'away',who:w,val:!p.away}); }
    for (const p of s.players.filter(p=>!p.ai&&!p.away)) {
      if (s.pid!==pid) break;
      const nd=s.node;
      if (s.phase==='vote') { let i=R(nd.o.length);
        if (smart) { const sc=nd.o.map((o,k)=>{ if(nd.type==='event'){ if(nd.trap===k) return -50; return o.st?chance(s,bestActor(s,o,s.players.map(q=>q.id)),o,n-1):60;} if(nd.type==='rest'){const h=standing(s);const m=x=>Math.min(...h.map(q=>q[x])); return {mend:99,hp:50-m('hp'),self:50-m('self'),ink:30}[o.r];} if(nd.type==='path'){const m=Math.min(...standing(s).map(q=>Math.min(q.hp,q.self))); return {rest:m<8?90:20,fight:m>8?60:10,event:50,shop:s.ink>10?70:15}[o.to];} return R(50); }); i=sc.indexOf(Math.max(...sc)); }
        D({type:'vote',id:p.id,i}); }
      else if (s.phase==='combat') { let act=K[R(5)]; if (smart&&!p.down) { const v={str:4,dex:3.7,int:nd.expose<2?3.4:2,cha:2.4,wil:1.6}; act=K.reduce((b,k)=>chance(s,p,{st:k},0)*v[k]>chance(s,p,{st:b},0)*v[b]?k:b); } D({type:'act',id:p.id,act}); }
      else if (s.phase==='pick') D({type:'pick',id:p.id,i:R(3)});
      else if (s.phase==='shop') { if (R(2)) D({type:'buy',id:p.id,i:R(6)}); D({type:'ready',id:p.id}); }
      else D({type:'ready',id:p.id});
    }
  }
  return { win:s.node.win, layer:s.layer, boss:s.boss, end:s.node.n, max:info.max, pids:s.pid, info, t:s.tend };
}
const N=+process.argv[2]||300, all={}, cors={}, ends={};
for (const smart of [false,true]) for (const diff of [1,2,3]) { let row=[]; for (const n of [1,2,3,4]) { let w=0,l=0,mx=0,pd=0,boss=0; for (let i=0;i<N;i++){ const g=play(n,diff,smart,i*13+n*1000+diff); w+=g.win; l+=g.layer; mx=Math.max(mx,g.max); pd+=g.pids; if(g.boss)boss++; ends[(g.boss||'-')+'/'+g.end]=(ends[(g.boss||'-')+'/'+g.end]||0)+1; Object.assign(cors,g.info.cors); Object.assign(all,g.info.phases);} row.push(`${n}人 勝${(w/N*100).toFixed(0)}% 到首領${(boss/N*100).toFixed(0)}% 層${(l/N).toFixed(1)} 幕${(pd/N).toFixed(0)} ${mx}B`); } console.log(smart?'認真':'亂按','難度'+diff,row.join(' | ')); }
{let w=0;for(let i=0;i<N;i++)w+=play(1,1,true,i+5,false).win;console.log('單人無迴觀 認真 難度1',(w/N*100).toFixed(0)+'%');}
console.log(Object.keys(cors).join(),Object.keys(all).join(),JSON.stringify(ends));
