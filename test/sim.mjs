import { reduce, newRoom, chance, bestActor, standing, skillsOf, awaited, fleeOpt, talesOf } from '../src/engine.js';
import { SKILLS } from '../src/content.js';
const K = ['str','dex','int','wil','cha'];
function play(n, diff, smart, seed, guide=true, endless=false) {
  let r = seed*7919+1; const R = m => { r = (Math.imul(r,1103515245)+12345)&0x7fffffff; return (r>>8)%m; };
  let s = newRoom({ code:'TEST', seed, host:'p0', settings:{ diff, timer: 60, tutorial: seed%3==0, guide } }), now = 1000;
  const D = a => { now += 100; const t = reduce(s, {...a, now}); if (t) { s = JSON.parse(JSON.stringify(t)); } return !!t; };
  for (let i=0;i<n;i++) { const st = {str: 30, dex: 30, int: 30, wil: 30, cha: 30}; const z=(seed+i*2)%5, hi=K[z], lo=K[(z+2)%5]; st[hi]=55; st[lo]=15; st[K[(z+1)%5]]=35; st[K[(z+3)%5]]=15; D({type:'join',id:'p'+i,char:{name:'P'+i,color:i,stats:st,trait:['scribe','watch','liar','healer','gambler','reader'][(seed+i)%6],persona:'hot',skill:['heavy','dash','read','talk','calm'][z]}}); }
  D({type:'start',id:'p0'});
  let steps=0; const info={sk:{},max:0,phases:{},cors:{}};
  while (s.phase!=='end') {
    if (++steps>3000) throw new Error('stuck '+s.phase+' '+JSON.stringify(s.node).slice(0,300));
    info.phases[s.phase+':'+s.node.type]=(info.phases[s.phase+':'+s.node.type]||0)+1; s.cors.forEach(c=>info.cors[c]=1);
    info.max=Math.max(info.max, JSON.stringify(s).length);
    if (s.players.some(p=>!Number.isFinite(p.hp)||p.hp<0||p.self<0||(!p.down&&(p.hp===0||p.self===0)))) throw new Error('bad hp '+JSON.stringify(s.players));
    if (/undefined|NaN|\{a\}|\{b\}/.test(JSON.stringify(s))) throw new Error('bad text '+JSON.stringify(s).match(/.{60}(undefined|NaN|\{a\}|\{b\}).{40}/)[0]);
    if (s.phase==='pick'&&!s.node.nk&&s.node.kind!=='kept'&&s.players.some(p=>!p.ai&&!s.node.offers[p.id].length)) throw new Error('沒有可選的東西');
    const pid=s.pid;
    if (R(40)===0) { now += 90000; if (D({type:'timeout'})) continue; }
    if (R(60)===0 && n>1) { const w='p'+(1+R(n-1)); const p=s.players.find(q=>q.id===w); D({type:'away',who:w,val:!p.away}); }
    for (const p of s.players.filter(p=>!p.ai&&!p.away)) {
      if (s.pid!==pid) break;
      const nd=s.node;
      if (s.phase==='vote') { let i=R(nd.o.length); if(nd.type==='cross')i=endless?1:0; if(nd.o[i].quit)i=0;
        if (smart) { const sc=nd.o.map((o,k)=>{ if(nd.type==='event'){ if(nd.trap===k) return -50; return o.st?chance(s,bestActor(s,o,s.players.map(q=>q.id)),o,n-1):60;} if(nd.type==='rest'){const h=standing(s);const m=x=>Math.min(...h.map(q=>q[x])); return {mend:99,hp:50-m('hp'),self:50-m('self'),ink:30}[o.r]??0;} if(nd.type==='path'){const m=Math.min(...standing(s).map(q=>Math.min(q.hp,q.self))); return {rest:50,fight:55,event:50,shop:50,node:52}[o.to]??50;} if(nd.type==='cross') return k===(endless?1:0)?9:0; if(o.quit) return -1; return R(50); }); i=sc.indexOf(Math.max(...sc)); }
        if (nd.tn&&!nd.tn.by&&nd.tn.i===i) i=(i+1)%nd.o.length; D({type:'vote',id:p.id,i}); }
      else if (s.phase==='combat') { if (!awaited(s).some(q=>q.id===p.id)) continue; let act; if (p.down) act='whisper'; else { const can=skillsOf(p).filter(k=>(p.cd[k]||0)<=nd.round); act=can[R(can.length)]; if (smart) { const v=k=>{const x=SKILLS[k],c=chance(s,p,x,0)/100; return c*((x.dmg||0)+(x.expose&&nd.expose<3?1.5:0)+(x.guard||0)*.6+(x.soften||0)*.6+(x.heal&&Math.min(...standing(s).map(q=>q.hp))<6?5:0)+(x.calm&&Math.min(...standing(s).map(q=>q.self))<6?4:0))+(1-c)*(x.miss||0);}; act=can.reduce((b,k)=>v(k)>v(b)?k:b); if (!nd.boss&&nd.id!=='typo'&&Math.min(...standing(s).map(q=>Math.min(q.hp,q.self)))<=2&&nd.hp>12) act='flee'; } else if (R(25)===0) act='flee'; } act=!p.down&&act!=='flee'&&talesOf.forced(s,p)||act; info.sk[act]=1; D({type:'act',id:p.id,act}); }
      else if (s.phase==='pick'&&nd.nk) { const k=['hand','head','body','feet','charm'][R(5)]; if (nd.two[p.id]) D({type:'node',id:p.id,op:'take',i:R(2)}); else if (!(R(2)&&D({type:'node',id:p.id,op:nd.nk==='rapunzel'?'forge':'put',k}))) D({type:'node',id:p.id,op:'leave'}); }
      else if (s.phase==='pick') D({type:'pick',id:p.id,i:R(3),drop:(p.learn||[])[0]});
      else if (s.phase==='shop') { if (R(2)) D({type:'buy',id:p.id,i:R(6)}); D({type:'ready',id:p.id}); }
      else D({type:'ready',id:p.id});
    }
  }
  return { deep:s.layer, win:s.node.win, layer:s.layer, boss:s.boss, end:s.node.n, max:info.max, pids:s.pid, info, t:s.tend };
}
let mxx=0; const N=+process.argv[2]||300, all={}, cors={}, ends={};
const only=process.argv[3]; for (const smart of [false,true]) for (const diff of [1,2,3]) { if (only && only!==(smart?'s':'r')+diff) continue; let row=[]; for (const n of process.argv[4]?[+process.argv[4]]:[1,2,3,4]) { let w=0,l=0,mx=0,pd=0,boss=0; for (let i=0;i<N;i++){ const g=play(n,diff,smart,i*13+n*1000+diff); w+=g.win; l+=g.layer; mx=Math.max(mx,g.max); pd+=g.pids; if(g.boss)boss++; ends[(g.boss||'-')+'/'+g.end]=(ends[(g.boss||'-')+'/'+g.end]||0)+1; Object.assign(cors,g.info.cors); Object.assign(all,g.info.phases);} row.push(`${n}人 勝${(w/N*100).toFixed(0)}% 到首領${(boss/N*100).toFixed(0)}% 層${(l/N).toFixed(1)} 幕${(pd/N).toFixed(0)} ${mx}B`); } console.log(smart?'認真':'亂按','難度'+diff,row.join(' | ')); }
{let w=0;for(let i=0;i<N;i++)w+=play(1,1,true,i+5,false).win;console.log('單人無迴觀 認真 難度1',(w/N*100).toFixed(0)+'%');}
{const d=[];const sk={};for(let i=0;i<Math.min(N,40);i++){const g=play(1+i%4,1+i%3,true,i+9,true,true);d.push(g.deep);Object.assign(sk,g.info.sk);mxx=Math.max(mxx,g.max);}d.sort((a,b)=>a-b);console.log('無限冒險到達層',d.join(),mxx+'B',Object.keys(sk).length,'種技能');}
console.log(Object.keys(cors).join(),Object.keys(all).join(),JSON.stringify(ends));
