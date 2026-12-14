import {depthInputSize,depthReliefRaster} from './dist/depth-relief.js';
import assert from 'node:assert/strict';
import {grayscaleRaster,decodeRasterImage} from './dist/raster-image.js';
import {reliefSettings,reliefMesh} from './dist/heightmap.js';
import {modelFileFormat} from './dist/model-import.js';
import {generate,gcode} from './dist/engine.js';
import {parseProject,serializeProject} from './dist/project.js';
import {Simulation} from './dist/simulation.js';

for(const name of ['a.png','A.JPG','map.JPEG'])assert.equal(modelFileFormat(name),'image');
await assert.rejects(decodeRasterImage(new ArrayBuffer(10)),/PNG ou JPEG/);
const large=Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,1,0,0,0,1,0,0]);
await assert.rejects(decodeRasterImage(large.buffer),/megapixels/);
assert.throws(()=>grayscaleRaster({width:2,height:2,data:[0]}),/Pixels/);
const settings={widthMM:20,baseMM:2,reliefMM:3,samples:65,invert:false};
const rgba=Uint8ClampedArray.from([
 255,255,255,255, 255,0,0,255, 255,255,255,128,
 0,0,0,255,       0,255,0,255, 255,255,255,0
]);
const raster=grayscaleRaster({width:3,height:2,data:rgba});
assert.deepEqual([...raster.tones],[255,54,255,0,182,255]);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
function topAt(model,x,y){return Math.max(...model.triangles.flatMap(t=>[0,3,6].filter(i=>t[i]===x&&t[i+1]===y).map(i=>t[i+2])));}
for(const invert of [false,true]){
 const model=reliefMesh(raster,.6,{...settings,invert});
 assert.deepEqual(model.size,[20,12,5]);
 near(topAt(model,0,12),invert?-3:0);near(topAt(model,0,0),invert?0:-3);
 near(topAt(model,20,0),-3);near(topAt(model,10,12),-3+3*(invert?201:54)/255);
 near(topAt(model,20,12),invert?-3:-3+3*128/255);
 // A closed consistently oriented mesh has exactly two opposing uses of each edge.
 const edges=new Map();
 for(const t of model.triangles){
  const vertices=[0,3,6].map(i=>t.slice(i,i+3).join(','));
  for(let i=0;i<3;i++){
   const a=vertices[i],b=vertices[(i+1)%3],key=[a,b].sort().join('|');
   assert.notEqual(a,b);const edge=edges.get(key)??[];edge.push(a<b?1:-1);edges.set(key,edge);
  }
 }
 for(const uses of edges.values())assert.deepEqual(uses.sort(),[-1,1]);
}
const depthOptions={...settings,invert:true,method:'depth-v2-small',background:20,volume:1};
assert.equal(reliefSettings(depthOptions).invert,false);
for(const changes of [{background:100},{volume:0},{method:'unknown'}])assert.throws(()=>reliefSettings({...depthOptions,...changes}));
assert.deepEqual(depthInputSize({w:960,h:1280}),[518,686]);
const prediction={width:3,height:2,values:Float32Array.of(0,.2,1,.4,.6,.8)};
const reliefRaster=depthReliefRaster(raster,prediction,20,1);
assert.deepEqual([...reliefRaster.tones],[0,0,255,64,128,191]);
assert.equal(reliefRaster.alpha,raster.alpha);
assert.ok(depthReliefRaster(raster,prediction,20,2).tones[3]>reliefRaster.tones[3]);
assert.deepEqual(reliefMesh(reliefRaster,.6,depthOptions).size,[20,12,2+3*128/255]);
// Use a flat predicted foreground, with a photographic mark and an alpha cutout.
const cols=31,rows=13,area=cols*rows;
const face={width:cols,height:rows,tones:new Uint8Array(area).fill(150),alpha:new Uint8Array(area).fill(255)};
const depthMap={width:cols,height:rows,values:new Float32Array(area).fill(.5)};
for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
 const i=y*cols+x;
 if(x<3)depthMap.values[i]=0;
 if(x>27)face.alpha[i]=0;
 if(x===15&&y>=4&&y<=8)face.tones[i]=35;
}
const applyDetail=(photo,level)=>depthReliefRaster(photo,depthMap,0,1,level,30).tones;
const originalDepth=applyDetail(face,0),medium=applyDetail(face,60),strong=applyDetail(face,100);
assert.deepEqual(originalDepth,depthReliefRaster(face,depthMap,0,1).tones);
assert.ok(strong[6*cols+15]<medium[6*cols+15]&&medium[6*cols+15]<originalDepth[6*cols+15]);
assert.ok(strong.every((v,i)=>Math.abs(v-originalDepth[i])<=34));
assert.ok(strong.every((v,i)=>i%cols>=3||v===0));
const hiddenColor=face.tones.map((v,i)=>!face.alpha[i]||!depthMap.values[i]?0:v);
assert.deepEqual(applyDetail({...face,tones:hiddenColor},100),strong);
assert.deepEqual(applyDetail({...face,tones:new Uint8Array(area).fill(115)},100),originalDepth);
assert.equal(reliefSettings({...depthOptions,detail:60}).detail,60);
assert.deepEqual(reliefSettings({...depthOptions,detail:0}),reliefSettings(depthOptions));
for(const detail of [-1,101,NaN,.5])assert.throws(()=>reliefSettings({...depthOptions,detail}),/detalhe/);
const black={...raster,tones:new Uint8Array(6)};
assert.equal(reliefMesh(black,.6,settings).size[2],2);
for(const changes of [{widthMM:0},{widthMM:Infinity},{baseMM:0},{reliefMM:-2},{baseMM:2000},{samples:1000},{invert:1}]){
 assert.throws(()=>reliefSettings({...settings,...changes}));
}
assert.throws(()=>reliefMesh(raster,101,settings),/largura/);
const model=reliefMesh(raster,.6,settings);
const p={operation:'parallel',meshMode:'adaptive',meshTolerance:.05,tool:'ball',diameter:2,flute:10,step:.8,depth:1,resolution:.3,feed:600,plunge:120,rpm:12000,safe:6,allowance:0,top:0,margin:0,direction:'x',areaMode:'stock'};
const result=generate(model,p),zs=result.paths.flat().map(point=>point[2]);
assert.ok(Math.max(...zs)-Math.min(...zs)>1);
assert.match(gcode(result),/G54/);
const sim=new Simulation(result);
while(!sim.advance(sim.plan.duration,100000,Infinity)){}
assert.ok(sim.stock.removed>0);
const source={key:'image-example',name:'example.png',format:'image',relief:settings,lastModified:0,size:123};
const state={name:'Teste relevo',modelName:source.name,originalModel:model,rotation:[0,0,0],setup:{top:0},source,draft:{parameters:p,toolNumber:2},operations:[{id:1,name:'Paralelo relevo',parameters:p,toolNumber:2}],tools:[]};
const raw=serializeProject(state),reopened=parseProject(raw);
assert.equal(JSON.parse(raw).version,12);assert.deepEqual(reopened.source,source);
assert.deepEqual(reopened.originalModel.triangles,model.triangles);
assert.deepEqual(generate(reopened.originalModel,reopened.operations[0].parameters).paths,result.paths);
const bad=JSON.parse(raw);bad.source.relief.reliefMM=0;
assert.throws(()=>parseProject(JSON.stringify(bad)),/dimensões/);
console.log('PASS: image formats, pixel limits, color/alpha, inversion, physical scale and orientation, closed relief mesh, flat input, CAM, simulation and project round trip.');
