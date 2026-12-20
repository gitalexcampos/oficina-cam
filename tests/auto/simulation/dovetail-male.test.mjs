import assert from 'node:assert/strict';
import {planDovetailMale} from '../../../src/cam/2d/dovetail-male.js';
import {createStock,removeSweep} from '../../../src/simulation/simulation.js';
import {dovetailSection,syncDovetailSection} from '../../../src/simulation/simulation-tool-view.js';

const flat={tool:'flat',diameter:4,flute:12,toolNumber:1,feed:600,plunge:120,rpm:15000,reach:30};
const p={tool:'dovetail',diameter:12,flute:8,neckDiameter:6,neckLength:4,shankDiameter:8,reach:25,
 dovetailAngle:14,top:0,depth:6,resolution:.1,operation:'trace',jointFinishNumber:42,jointType:'male',
 jointRoughing:'full',jointStepdown:3,jointStepover:2,jointRoughTool:flat,jointClearance:.05,jointBand:12};
const modelSize=[48,48,18],channels=[[[0,24],[48,24]]];
const program=mode=>{
 const params={...p,jointRoughing:mode};
 const {section,paths,roughPaths}=planDovetailMale(channels,modelSize,params,-6);
 const finish={p:params,paths,modelSize,dovetailTrace:{section,channels},jointStage:'finish'};
 const rough={p:flat,paths:roughPaths,modelSize,jointStage:'rough'};
 return {p:params,modelSize,operations:[{result:rough},{result:finish}]};
};

// Verify the height field preserves the wide top above the narrower root.
for(const mode of ['full','limited']){
 const result=program(mode),stock=createStock(result,{quality:'detail'});
 for(const {result:stage} of result.operations){
  for(const [a,b] of stage.paths)removeSweep(stock,a,b,stage.p);
 }
 const {nx,ny,dy,heights}=stock;
 const column=Array.from({length:ny},(_,j)=>heights[j*nx+Math.floor(nx/2)]);
 let top=0;
 for(const [i,z] of column.entries()){
  const d=Math.abs((i+.5)*dy-24);
  if(d<=5.95){assert.equal(z,0);top+=dy;}
  else if(mode==='full'||d<5.95+12-.002)assert.equal(z,-6);
  else if(d>5.95+12)assert.equal(z,0);
 }
 assert.ok(Math.abs(top-11.9)<dy+1e-8);
}

const labels=[],strokes=[],blocks=[],fills=[];
let current;
const ctx={clearRect(){labels.length=strokes.length=blocks.length=fills.length=0;},
 fillRect(...rect){blocks.push(rect);},beginPath(){current=[];},
 moveTo(...xy){current.push(xy);},lineTo(...xy){current.push(xy);},
 fill(){fills.push(this.fillStyle);},stroke(){strokes.push(current);},fillText(text){labels.push(text);}};
const title={},note={},panel={querySelector:key=>key==='strong'?title:note},canvas={getContext:()=>ctx};
const doc={documentElement:{lang:'pt-BR'},getElementById:id=>id==='sim-dovetail'?panel:canvas};
const result=program('full'),tail=result.operations[1].result;
const socket={p:{...p,jointType:'female'},paths:[[[0,24,-6],[48,24,-6]]]};
const section=dovetailSection(tail);
assert.equal(section.topWidth,11.9);assert.equal(section.depth,6);
assert.ok(Math.abs(section.rootWidth-8.908064)<.000001);
result.operations.unshift({result:socket});
const sim={result,operationIndex:0};
syncDovetailSection(doc,sim);
assert.equal(title.textContent,'Seção nominal do canal');
assert.match(note.textContent,/volume estimado inclui o corte sob a borda/);
assert.equal(panel.hidden,false);
assert.equal(fills[0],'#162632');
sim.operationIndex=1;syncDovetailSection(doc,sim);
assert.equal(panel.hidden,true); // Previous socket is not a male roughing section.
sim.operationIndex=2;syncDovetailSection(doc,sim);
assert.equal(panel.hidden,false);assert.equal(title.textContent,'Seção nominal do macho');
assert.match(note.textContent,/laterais inclinadas.*volume estimado inclui os rebaixos/);
assert.equal(fills[0],'#9c784b');
assert.deepEqual(labels,['11,9 mm','8,908 mm','6 mm']);
const [,leftFoot,leftTop,rightTop,rightFoot]=strokes[0];
assert.ok(leftFoot[0]>leftTop[0]&&rightFoot[0]<rightTop[0]);
assert.ok(leftTop[1]<leftFoot[1]);assert.equal(leftFoot[1],blocks[0][1]);
doc.documentElement.lang='en';syncDovetailSection(doc,sim);
assert.deepEqual(labels,['11.9 mm','8.908 mm','6 mm']);
syncDovetailSection(doc,{result:socket});
assert.equal(title.textContent,'Seção nominal do canal');
syncDovetailSection(doc,null);assert.equal(panel.hidden,true);
console.log('PASS: male shoulder clearing, wide top, nominal undercut section, tool change visibility and localized dimensions.');
