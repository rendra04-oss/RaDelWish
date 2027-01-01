const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});const p=await b.newPage();
await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r=>r.abort());
await p.goto('http://127.0.0.1:8123/index.html');await p.waitForTimeout(3000);
const d=await p.evaluate(()=>{const W=PA.World;W.load('pemula');const f=a=>Array.from(a);
 return {n:W.ter.length,MW:W.MW,MH:W.MH,TS:W.TS,ter:f(W.ter),zon:f(W.zon),sol:f(W.sol),spawn:W.spawn,nobjs:(W.objs||[]).length,sample:(W.objs||[])[0]}});
console.log(d.n,d.MW,d.MH,d.TS,JSON.stringify(d.spawn),d.nobjs,JSON.stringify(d.sample));
const N=d.n;const buf=Buffer.alloc(N*3);for(let i=0;i<N;i++){buf[i]=d.ter[i];buf[N+i]=d.zon[i];buf[2*N+i]=d.sol[i]?1:0;}
fs.writeFileSync('pemula.bin',buf);
const hist={};d.ter.forEach(t=>hist[t]=(hist[t]||0)+1);console.log(JSON.stringify(hist));
await b.close();})();
