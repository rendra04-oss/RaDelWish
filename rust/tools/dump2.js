const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});const p=await b.newPage();
await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r=>r.abort());
await p.goto('http://127.0.0.1:8123/index.html');await p.waitForTimeout(3000);
const d=await p.evaluate(()=>{
 const W=PA.World;W.load('pemula');
 const sid=new Map(), sprites=[], objs=[], SW={tree:1,pine:1,palm:1,snowpine:1,swamptree:1,cloudtree:1,startree:1,reed:1,flower:1,tuft:1,bush:1};
 const rast=(c,w,h)=>{const k=document.createElement('canvas');k.width=w;k.height=h;const g=k.getContext('2d');g.imageSmoothingEnabled=true;g.drawImage(c,0,0,w,h);return Array.from(g.getImageData(0,0,w,h).data);};
 let skipped=0;
 for(const o of W.objs){ if(o.kind==='moored'){skipped++;continue;}
  const key=o.kind+'|'+(o.v||0); let i=sid.get(key);
  if(i===undefined){ const a=PA.WorldArt.get(o.kind,o.v||0); if(!a){sid.set(key,-1);skipped++;continue;}
    const fr=(a.frames&&a.frames.length>1)?a.frames:[a.c];
    i=sprites.length;sid.set(key,i);const SWd=Math.ceil(a.w),SHd=Math.ceil(a.h);sprites.push({key,w:SWd,h:SHd,ox:Math.round(a.ox),oy:Math.round(a.oy),frames:fr.map(c=>rast(c,SWd,SHd))});}
  if(i<0){skipped++;continue;}
  objs.push({s:i,x:Math.round(o.x),y:Math.round(o.y),f:(o.water?1:0)|(SW[o.kind]?2:0)|(sprites[i].frames.length>1?4:0),dx:o.dx||0});
 }
 return {sprites,objs,skipped};});
console.log('sprites',d.sprites.length,'objs',d.objs.length,'skipped',d.skipped);
console.log(d.sprites.slice(0,6).map(s=>s.key+' '+s.w+'x'+s.h+' f'+s.frames.length).join(' | '));
let px=0;d.sprites.forEach(s=>px+=s.w*s.h*s.frames.length);console.log('pixels',px,'bytes',px*4);
const hdr=[];const u32=(n)=>{const b=Buffer.alloc(4);b.writeUInt32LE(n);return b;};
let off=0;const parts=[u32(d.sprites.length)];
d.sprites.forEach(s=>{const b=Buffer.alloc(16);b.writeUInt16LE(s.w,0);b.writeUInt16LE(s.h,2);b.writeInt16LE(s.ox,4);b.writeInt16LE(s.oy,6);b.writeUInt16LE(s.frames.length,8);b.writeUInt32LE(off,12);parts.push(b);off+=s.w*s.h*s.frames.length;});
parts.push(u32(d.objs.length));
d.objs.forEach(o=>{const b=Buffer.alloc(10);b.writeUInt16LE(o.s,0);b.writeUInt16LE(o.x,2);b.writeUInt16LE(o.y,4);b.writeUInt8(o.f,6);b.writeInt16LE(o.dx,8);parts.push(b);});
d.sprites.forEach(s=>s.frames.forEach(f=>parts.push(Buffer.from(f))));
fs.writeFileSync('objs.bin',Buffer.concat(parts));console.log('objs.bin',Buffer.concat(parts).length);
await b.close();})();
