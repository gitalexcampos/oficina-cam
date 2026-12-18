// Deterministic periodic depth pattern and a closed, asymmetric fluted handle.
// Usage: node tests/helpers/rotary-surface-samples.mjs path-to-output
import {deflateSync,crc32} from 'node:zlib';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const folder=process.argv[2];
mkdirSync(folder,{recursive:true});
const tau=2*Math.PI;
const u32=x=>{const b=Buffer.alloc(4);b.writeUInt32BE(x);return b;};
function chunk(name,value){
 const data=Buffer.concat([Buffer.from(name),value]);
 return Buffer.concat([u32(value.length),data,u32(crc32(data))]);
}
const w=241,h=505,raw=Buffer.alloc((w+1)*h);
for(let j=0;j<h;j++)for(let i=0;i<w;i++){
 const x=i/(w-1),a=tau*j/(h-1);
 // Wavy raised cords, framed by a pair of annular borders.
 const left=Math.min(x,1-x),frame=Math.exp(-(((left-.061)/.026)**2));
 const window=Math.min(1,Math.max(0,(left-.112)/.067));
 const bands=.5+.5*Math.cos((x-.5)*tau*4+.95*Math.cos(a*5));
 const pattern=window*(.13+.87*bands**1.75)*(.87+.13*Math.cos(5*a));
 raw[(w+1)*j+1+i]=Math.round(255*Math.max(frame,pattern));
}
writeFileSync(join(folder,'Faixa-ondulada.png'),Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
 chunk('IHDR',Buffer.concat([u32(w),u32(h),Buffer.from([8,0,0,0,0])])),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]));
const n=88,m=96,L=64,triangles=[];
function point(i,j){
 const u=i/n,a=tau*((j+m)%m)/m,end=Math.min(u,1-u);
 const r=15.4+2.1*Math.cos(2*tau*u)+.95*Math.exp(-(((end-.09)/.04)**2))
  -1.3*Math.exp(-(((end-.165)/.023)**2))+.95*Math.cos(8*a+3*Math.sin(tau*u))*Math.sin(Math.PI*u)**2;
 return [L*u,r*Math.sin(a),r*Math.cos(a)];
}
for(let j=0;j<m;j++){
 for(let i=0;i<n;i++){
  const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);
  triangles.push([...a,...b,...c],[...a,...c,...d]);
 }
 triangles.push([0,0,0,...point(0,j),...point(0,j+1)],[L,0,0,...point(n,j+1),...point(n,j)]);
}
const stl=Buffer.alloc(84+50*triangles.length);
stl.writeUInt32LE(triangles.length,80);
for(const [i,t] of triangles.entries()){
 const [x,y,z,b,c,d,e,f,g]=t;
 const normal=[(c-y)*(g-z)-(d-z)*(f-y),(d-z)*(e-x)-(b-x)*(g-z),(b-x)*(f-y)-(c-y)*(e-x)];
 const norm=Math.hypot(...normal);
 [...normal.map(v=>v/norm),...t].forEach((v,j)=>stl.writeFloatLE(v,84+i*50+j*4));
}
writeFileSync(join(folder,'Cabo-canelado.stl'),stl);
