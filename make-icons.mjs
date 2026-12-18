import zlib from "node:zlib";
import fs from "node:fs";
function crc32(buf){let c,crc=~0;for(let n=0;n<buf.length;n++){c=(crc^buf[n])&0xff;for(let k=0;k<8;k++)c=c&1?(c>>>1)^0xedb88320:c>>>1;crc=(crc>>>8)^c;}return ~crc>>>0;}
function chunk(t,d){const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(t),d]);const c=Buffer.alloc(4);c.writeUInt32BE(crc32(td));return Buffer.concat([l,td,c]);}
function png(size){
  const raw=Buffer.alloc((size*4+1)*size);
  for(let y=0;y<size;y++){raw[y*(size*4+1)]=0;for(let x=0;x<size;x++){
    const u=(x+.5)/size-.5,v=(y+.5)/size-.5; const o=y*(size*4+1)+1+x*4;
    let r=8+10*(1-(v+.5)),g=14+18*(1-(v+.5)),b=40+30*(1-(v+.5));
    const d=Math.abs(u)+Math.abs(v); // diamond
    const rad=Math.hypot(u,v);
    if(d<.36){ if(d>.325){r=240;g=200;b=100;} else {r=10;g=18;b=48;} }
    if(d<.3&&d>.27){r=200;g=150;b=40;}
    if(rad<.11){const t=(u+v+.2)/.4;r=232+20*t;g=193+20*t;b=90+30*t;}
    if(rad<.2&&rad>.185){r=232;g=193;b=90;}
    raw[o]=Math.min(255,r);raw[o+1]=Math.min(255,g);raw[o+2]=Math.min(255,b);raw[o+3]=255;}}
  const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(size,0);ihdr.writeUInt32BE(size,4);ihdr[8]=8;ihdr[9]=6;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",ihdr),chunk("IDAT",zlib.deflateSync(raw)),chunk("IEND",Buffer.alloc(0))]);
}
fs.writeFileSync("public/icon-192.png",png(192));
fs.writeFileSync("public/icon-512.png",png(512));
