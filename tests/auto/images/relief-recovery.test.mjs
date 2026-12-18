import assert from 'node:assert/strict';
import {parseSTL,rotateModel} from '../../../src/cam/engine.js';
import {binarySTL,camGrid} from '../../../src/images/relief-core.js';
import {reliefMesh} from '../../../src/images/heightmap.js';
import {recoverReliefGrid} from '../../../src/images/relief-recovery.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';

const source={name:'Relief.stl',size:123,key:'previous-editor',lastModified:0};
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' differs from '+y);
function roundTrip(originalModel,source){
 const draft={parameters:{operation:'parallel',tool:'ball',diameter:2,flute:10,step:.5,depth:1,resolution:.3,feed:600,plunge:120,rpm:12000,safe:6,allowance:0,top:0,margin:0,direction:'x',areaMode:'stock'},toolNumber:2};
 return parseProject(serializeProject({name:'Old relief',modelName:source.name,originalModel,source,rotation:[0,0,90],setup:{top:0},draft,operations:[],tools:[]}));
}
function verifyGrid(model,source,map,width,height,base,range){
 const restored=recoverReliefGrid(model,source);
 assert.ok(restored?.heights instanceof Float32Array);
 assert.deepEqual([restored.width,restored.height],[width,height]);
 assert.deepEqual([restored.widthMM,restored.heightMM],model.size.slice(0,2));
 for(let i=0;i<map.length;i++)close(restored.baseMM+restored.reliefMM*restored.heights[i],base+range*map[i]);
}
for(const [width,height] of [[2,2],[2,9],[17,2],[9,7],[81,49]]){
 const n=width*height,map=Float32Array.from({length:n},(_,i)=>(1+i/(n-1))/3);
 const model=parseSTL(binarySTL(map,width,height,71.385,3,2,44.841));
 const saved=roundTrip(model,source);
 verifyGrid(saved.originalModel,saved.source,map,width,height,2,3);
 const flat=map.fill(.25);
 verifyGrid(parseSTL(binarySTL(flat,width,height,75,3,2)),source,flat,width,height,2,3);
 const raster={width,height,tones:Uint8Array.from(map,(_,i)=>i%252),alpha:new Uint8Array(n).fill(128)};
 const relief={widthMM:17.045,baseMM:1,reliefMM:3,samples:129,invert:true};
 const oldSource={...source,name:'Previous.png',format:'image',relief};
 const old=roundTrip(reliefMesh(raster,.651,relief),oldSource);
 const expected=Array.from(raster.tones,t=>(255-t)*128/65025);
 verifyGrid(old.originalModel,old.source,expected,width,height,1,3);
 assert.equal(recoverReliefGrid(old.originalModel,{...oldSource,relief:{...relief,baseMM:5}}),null);
 assert.equal(recoverReliefGrid(old.originalModel,source),null);
 assert.equal(recoverReliefGrid(model,oldSource),null);
}
const large=camGrid(Float32Array.from({length:1025*769},(_,i)=>(i%255)/254),1025,769);
const reduced=parseSTL(binarySTL(large.values,large.width,large.height,80,3,2,60));
verifyGrid(reduced,source,large.values,large.width,large.height,2,3);
const model=parseSTL(binarySTL(Float32Array.from({length:35},(_,i)=>i/34),7,5,20,3,2));
for(const metadata of [{format:'obj'},{format:'step'},{step:{}},{solidcraft:{}},{solidcraftOrigin:true}]){
 assert.equal(recoverReliefGrid(model,{...source,...metadata}),null);
}
for(const bad of [null,{},rotateModel(model,[0,0,90]),{...model,dxf:{}},{...model,cadFaceRanges:[]}]){
 assert.equal(recoverReliefGrid(bad,source),null);
}
for(const corrupt of [
 t=>t.pop(),
 t=>t.reverse(),
 t=>t.at(-1)[5]+=.001, // bottom centre
 t=>t[0][2]+=.01,      // back wall
 t=>t[38][2]-=.1,     // one inconsistent top sample
 t=>t[49][3]+=.004,   // damaged internal grid
 t=>t[61][5]=NaN,
 t=>t.splice(23,1,null)
]){
 const bad=structuredClone(model);
 corrupt(bad.triangles);
 assert.equal(recoverReliefGrid(bad,source),null);
}
console.log('PASS: recover prior editor STL and image relief grids, project round trip, full topology checks and unrelated model rejection.');
