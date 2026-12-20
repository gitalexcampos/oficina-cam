import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createStock,removeSweep} from '../../../src/simulation/simulation.js';
import {stockRendererChunks} from '../../../src/simulation/stock-renderer.js';

const p={operation:'profile2d',tool:'dovetail',diameter:12,flute:8,dovetailAngle:14,
 neckDiameter:6,neckLength:4,shankDiameter:8,reach:25,resolution:.25,depth:8,top:0,
 marginX:0,marginY:0,bottomMargin:0};
const row=[[21,-8,-8],[21,48,-8]],slope=Math.tan(14*Math.PI/180);
const make=(quality='standard',thickness=13)=>createStock({modelSize:[42,40,thickness],p,paths:[row]},{quality});
const near=(a,b,tolerance=1e-8)=>assert.ok(Math.abs(a-b)<=tolerance,`${a} vs ${b}`);

for(const quality of ['standard','detail','finish']){
 test('dovetail · '+quality+' counts the whole trapezoid once and retains both lips',()=>{
  const stock=make(quality),{nx,ny,dx,heights}=stock;
  removeSweep(stock,...row,p);
  const volume=stock.removed;
  near(volume,40*8*(12-8*slope),40*8*dx*.1);
  const first=nx*Math.floor(ny/2);
  let concealed=0;
  for(let i=0;i<nx;i++){
   const d=Math.abs((i+.5)*dx-21),k=first+i,band=stock.formVoids.get(k);
   const upper=-8+(6-d)/slope;
   if(upper>=0){assert.equal(heights[k],-8);assert.equal(band,undefined);}
   else if(upper>-8+1e-9){
    assert.equal(heights[k],0);near(band[0],-8);near(band[1],upper);concealed++;
   }else{assert.equal(heights[k],0);assert.equal(band,undefined);}
  }
  assert.ok(concealed>=8);
  const rev=stock.revision;
  removeSweep(stock,row[1],row[0],p);
  assert.equal(stock.removed,volume);assert.equal(stock.revision,rev);
  // A later straight cutter opens the roof. Do not count the cavity twice.
  removeSweep(stock,...row,{tool:'flat',diameter:12});
  assert.equal(stock.formVoids.size,0);
  near(stock.removed,40*8*heights.slice(first,first+nx).filter(z=>z===-8).length*dx,1e-5);
 });
}

test('a through-cut has a real opening on the bottom and sloping undersides across tile seams',()=>{
 const s=make('standard',8);
 removeSweep(s,...row,p);
 for(const size of [37,128]){
  let slopes=0,base=0;
  for(const {vertices,indices} of stockRendererChunks(s,size)){
   for(let m=0;m<indices.length;m+=3){
    const a=indices[m]*6,b=indices[m+1]*6,c=indices[m+2]*6;
    const x=(vertices[a]+vertices[b]+vertices[c])/3;
    if([a,b,c].every(k=>vertices[k+2]===-8)){
     assert.ok(Math.abs(x-21)>=6-s.dx,'no sheet across the opening');
     base++;
    }
    if(vertices[a+5]<-.01&&vertices[a+5]>-.99){
     assert.ok(Math.abs(x-21)>4-s.dx&&Math.abs(x-21)<6+s.dx);
     slopes++;
    }
   }
  }
  assert.ok(slopes>200&&base>0);
 }
});

test('overlapping enclosed cuts retain two solid webs until a third pass connects the voids',()=>{
 const slot={tool:'t-slot',diameter:10,flute:2,neckDiameter:4,neckLength:11,shankDiameter:8,reach:24};
 const s=make(),k=Math.floor(s.ny/2)*s.nx+Math.floor(25/s.dx);
 const cut=z=>removeSweep(s,[21,-7,z],[21,47,z],slot);
 cut(-8);cut(-4);
 assert.deepEqual(s.formVoids.get(k),[-8,-6,-4,-2]);
 const v=s.removed;
 cut(-6);
 assert.deepEqual(s.formVoids.get(k),[-8,-2]);
 near(s.removed,v*1.5,1e-6);assert.equal(s.heights[k],0);
});
