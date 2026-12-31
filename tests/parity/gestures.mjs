// Compare the three pure JS decisions with the same Rust module on both targets.
// Run from the worktree root with rustc and its wasm32-unknown-unknown target available.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {withinTap,moveViewDrag,anchoredView} from '../../src/ui/touch-gestures.js';

const reference='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const run=(file,args,options={})=>execFileSync(file,args,{windowsHide:true,encoding:'utf8',...options});
run('git',['diff','--exit-code',reference,'--','src/ui/touch-gestures.js']);
const folder=resolve('artifacts/131/gestures');
mkdirSync(folder,{recursive:true});
const binary=resolve(folder,process.platform==='win32'?'gestures.exe':'gestures');
const wasm=resolve(folder,'gestures.wasm');
const flags=['--edition=2021','-O','native/examples/gestures.rs'];
console.log(run('rustc',['--version']).trim(),process.version);
run('rustc',[...flags,'-o',binary]);
run('rustc',[...flags,'--target=wasm32-unknown-unknown','--crate-type=cdylib','-o',wasm]);
const {instance}=await WebAssembly.instantiate(readFileSync(wasm));
const cases=[];
const bits=Buffer.alloc(8);
function hex(value){
 bits.writeDoubleBE(value);
 return bits.toString('hex');
}
function adjacent(x,direction){
 bits.writeDoubleBE(x);
 bits.writeBigUInt64BE(bits.readBigUInt64BE()+BigInt(direction));
 return bits.readDoubleBE();
}
const types=['mouse','pen','touch',''];
for(const [code,pointerType] of types.entries()){
 const threshold=pointerType==='touch'?9:5;
 const offsets=[0,1,threshold-1,adjacent(threshold,-1),threshold,adjacent(threshold,1),threshold+1];
 const points=[[3,4],[4,3],[5.4,7.2],[NaN,0],[Infinity,0]];
 for(const distance of offsets){
  for(const sign of [-1,1]){
   points.push([sign*distance,0],[0,sign*distance]);
  }
 }
 // One ULP either side of the true radius exposes squared-distance shortcuts.
 for(let i=0;i<360;i++){
  const angle=i*Math.PI/180;
  for(const delta of [-1,0,1]){
   const r=adjacent(threshold,delta);
   points.push([Math.cos(angle)*r,Math.sin(angle)*r]);
  }
 }
 for(const start of [[0,0],[10,10],[-4.75,6.125]]){
  for(const [x,y] of points){
   const e={pointerType,clientX:start[0]+x,clientY:start[1]+y};
   cases.push([0,[code,e.clientX,e.clientY,...start],[+withinTap(start,e)]]);
  }
 }
 for(const picking of [false,true]){
  for(const mode of ['pan','rotate']){
   for(const moved of [false,true]){
    for(const start of [[0,0],[10,10],[-4.75,6.125]]){
     const drag={mode,x:start[0],y:start[1],moved};
     let view={yaw:0.75,pitch:-0.23,panX:12.125,panY:-7.5};
     const moves=[[0,0],[2,0],[threshold-1,0],[threshold,0],[0,0],[0,1],[3.25,-4.75],[0,500],[0,-500],[0,0]];
     for(const [x,y] of moves){
      const e={pointerType,clientX:start[0]+x,clientY:start[1]+y};
      const input=[code,e.clientX,e.clientY,...start,+(mode==='pan'),drag.x,drag.y,+drag.moved,
       view.yaw,view.pitch,view.panX,view.panY,+picking];
      const next=moveViewDrag(drag,start,e,view,picking);
      const expected=[+(next!==view),drag.x,drag.y,+drag.moved,next.yaw,next.pitch,next.panX,next.panY];
      cases.push([1,input,expected]);
      view=next;
     }
    }
   }
  }
 }
}
const rects=[[0,0,1440,900],[17.25,-9.875,768,1024],[-1,0,0,0]];
for(const [left,top,width,height] of rects){
 for(const [zoom,panX,panY] of [[1,0,0],[0.25,-15,7.875],[2,10,20],[20,10,0],[0,0,0]]){
  for(const [min,max] of [[0.25,20],[1,4],[0.47,3.2]]){
   for(const [sx,sy,offset] of [[],[1,1,17.5],[2,3,0],[1.25,1.75,-5]]){
    for(const [x,y,dx,dy] of [[0,0,0,0],[left+width/2,top+height/2,5,-5],[122.75,16,0.5,-8.875]]){
     for(const ratio of [0,0.01,0.5,1,1.125,2,20,100]){
      const expected=anchoredView({zoom,panX,panY},{x,y,dx,dy,ratio},{left,top,width,height},min,max,sx,sy,offset);
      const args=[zoom,panX,panY,x,y,dx,dy,ratio,left,top,width,height,min,max,sx??1,sy??1,offset??0];
      cases.push([2,args,[expected.zoom,expected.panX,expected.panY]]);
     }
    }
   }
  }
 }
}
const input=cases.map(([kind,args])=>kind+' '+args.map(hex).join(' ')+'\n').join('');
const lines=run(binary,[],{input,maxBuffer:16*1024*1024}).trimEnd().split(/\r?\n/);
assert.equal(lines.length,cases.length);
const totals=[0,0,0];
for(const [i,[kind,args,expected]] of cases.entries()){
 const raw=Buffer.from(lines[i],'hex');
 assert.equal(raw.length,64);
 args.forEach((v,index)=>instance.exports.put(index,v));
 instance.exports.compute(kind);
 for(const [field,value] of expected.entries()){
  const context='case '+i+' function '+kind+' field '+field+' inputs '+args.join(' ');
  // Strict equality checks signed zero, NaN and every significant bit of finite values.
  assert.equal(raw.readDoubleBE(field*8),value,'native '+context);
  assert.equal(instance.exports.get(field),value,'wasm '+context);
 }
 totals[kind]++;
}
console.log('PASS native and wasm vs',reference,'per target',{withinTap:totals[0],moveViewDrag:totals[1],anchoredView:totals[2]});
