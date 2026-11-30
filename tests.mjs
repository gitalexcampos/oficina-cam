import assert from 'node:assert/strict';
import {parseSTL,normalize,heightGrid,generate,gcode,demo} from './dist/engine.js';
const p={operation:'parallel',diameter:4,step:1,resolution:.5,feed:800,plunge:120,rpm:12000,safe:10,depth:1,flute:25,allowance:.2,margin:1,top:1,tool:'ball',direction:'x'};
const ascii='solid a\nfacet normal 0 0 1\nouter loop\nvertex 10 20 30\nvertex 20 20 30\nvertex 10 30 35\nendloop\nendfacet\nendsolid';
assert.deepEqual(parseSTL(new TextEncoder().encode(ascii).buffer).size,[10,10,5]);
const buf=new ArrayBuffer(134),v=new DataView(buf);v.setUint32(80,1,true);[10,20,30,20,20,30,10,30,35].forEach((x,i)=>v.setFloat32(96+i*4,x,true));assert.deepEqual(parseSTL(buf).size,[10,10,5]);
assert.throws(()=>parseSTL(new ArrayBuffer(0)),/inválido/);
const ramp=normalize([[0,0,0,10,0,5,10,10,5],[0,0,0,10,10,5,0,10,0]]),grid=heightGrid(ramp,.5);
assert(Math.abs(grid.cells[0]-(-4.75))<1e-8,'clipped cell captures maximum ramp height');
for(const tool of ['ball','flat'])for(const direction of ['x','y']){const out=generate(ramp,{...p,tool,direction});assert(out.paths.length>0);for(const row of out.paths)for(let i=1;i<row.length;i++){const a=row[i-1],b=row[i];for(let t=0;t<=1;t+=.1){let x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,z=a[2]+(b[2]-a[2])*t;for(let dx=-2;dx<=2;dx+=.2)for(let dy=-2;dy<=2;dy+=.2){let rr=dx*dx+dy*dy;if(rr>4||x+dx<0||x+dx>10||y+dy<0||y+dy>10)continue;let offset=tool==='ball'?2-Math.sqrt(4-rr):0;assert(z+offset>=.5*(x+dx)-5+p.allowance-1e-7,'cutter must clear ramp along whole segment');}}}const code=gcode(out);assert(code.includes('G21 G17 G90 G94 G40 G49 G80'));assert(code.endsWith('M5\nM30'));assert(!/NaN|Infinity/.test(code));const lines=code.split('\n');for(let i=0;i<lines.length;i++)if(lines[i].startsWith('G0 X'))assert.equal(lines[i-1],'G0 Z10.000');}
assert.throws(()=>generate(ramp,{...p,safe:.5}),/seguro/);assert.throws(()=>generate(ramp,{...p,step:10}),/lateral/);assert.throws(()=>generate(ramp,{...p,flute:1}),/Comprimento/);assert.throws(()=>generate(ramp,{...p,feed:NaN}),/positivos/);
const rough=generate(ramp,{...p,operation:'rough'}),finish=generate(ramp,p);assert.equal(rough.paths.length,finish.paths.length*6);for(let i=0;i<rough.paths.length;i++)for(const point of rough.paths[i])assert(point[2]>=-5);
const out=generate(demo(),p);assert(out.paths.length>50);console.log('PASS: ASCII/binary STL, normalization, clipped height envelope, ball/flat cutter clearance along segments, X/Y passes, rough layers, parameter rejection and Mach3 retract order.');
