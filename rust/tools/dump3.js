const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});const p=await b.newPage();
await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r=>r.abort());
await p.goto('http://127.0.0.1:8123/index.html');await p.waitForTimeout(3000);
const d=await p.evaluate(()=>{
 const ids=Object.keys(PA.D.CI); const out=[];
 for(const id of ids){ const sh=PA.charSheet(id,null); const fr=[];
  for(const dn of ['down','up','left','right']) for(let f=0;f<4;f++){const c=sh[dn][f];const k=document.createElement('canvas');k.width=sh.w;k.height=sh.h;const g=k.getContext('2d');g.drawImage(c,0,0);fr.push(Array.from(g.getImageData(0,0,sh.w,sh.h).data));}
  out.push({id,w:sh.w,h:sh.h,feetY:sh.feetY,cw:sh['down'][0].width,ch:sh['down'][0].height,fr});}
 return out;});
console.log(d.map(c=>c.id+' '+c.w+'x'+c.h+' feet'+c.feetY+' canvas'+c.cw+'x'+c.ch).join('\n'));
const parts=[];const u32=n=>{const x=Buffer.alloc(4);x.writeUInt32LE(n);return x;};
parts.push(u32(d.length));
d.forEach(c=>{const h=Buffer.alloc(8);h.writeUInt16LE(c.w,0);h.writeUInt16LE(c.h,2);h.writeUInt16LE(c.feetY,4);parts.push(h);c.fr.forEach(f=>parts.push(Buffer.from(f)));});
const all=Buffer.concat(parts);fs.writeFileSync('chars.bin',all);console.log('chars.bin',all.length);
fs.writeFileSync('charids.txt',d.map(c=>c.id).join('\n'));
await b.close();})();
