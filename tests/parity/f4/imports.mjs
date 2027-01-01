// @ts-check
// In-memory oracle. Nothing is written to storage. Node and OCCT are test dependencies only.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readSTLSource,rotateModel} from '../../../src/cam/engine.js';
import {convertCADMesh,convertImportedOBJ,encodeSTEPSource} from '../../../src/importers/model-import.js';
import {dxfPaths,dxfStockModel,prepareDXFDrawing,readDXF} from '../../../src/importers/dxf.js';
import {serializeProject,parseProject} from '../../../src/projects/project.js';
import {sameSTEPGeometry} from '../../../src/importers/step-profiles.js';
import {readSVG} from '../../../src/importers/svg-import.js';
import {parseSvgGeometry} from '../../../src/importers/svg-xml.js';
import {exportBinarySTL} from '../../../src/importers/stl-export.js';

execFileSync('git',['diff','--exit-code','fe9df17bdc9875d3366f924650b79fb10d4da0c5','--','src','tests/fixtures','package-lock.json']);
const require=createRequire(import.meta.url);
const occt=await require('occt-import-js')({print:message=>process.stderr.write(message+'\n')});
const upstream=join(dirname(dirname(require.resolve('occt-import-js'))),'test','testfiles');
const options={linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:0.05,angularDeflection:0.25};
const sha256=data=>createHash('sha256').update(data).digest('hex');
const rows=[];
const parallel={
 operation:'parallel',tool:'ball',diameter:4,flute:12,reach:40,step:2,resolution:1,feed:1000,plunge:300,rpm:15000,safe:5,
 depth:1,allowance:0,top:1,marginX:0,marginY:0,direction:'x',meshMode:'adaptive',meshTolerance:0.1,limitTopRef:'stock-top',
 limitBottomRef:'model-top',limitBottomOffset:-1
};
const profile={
 ...parallel,operation:'profile2d',areaMode:'dxf-profile',dxfProfileIds:[],silhouetteSide:'inside',tool:'flat',top:0,bottomMargin:0,
 profilePassMode:'multiple',profileRampAngle:2,profileWidth:0,profileTabs:false,originRef:'stock',originPoint:0,
 originZ:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0
};
function persisted(name,model,source,parameters){
 const rotation=model.dxf?[0,0,0]:[0,0,90];
 const state={
  name,modelName:name,originalModel:model,rotation,setup:{top:parameters.top},draft:{parameters,toolNumber:1},
  operations:[{id:1,name:'P10–12',toolNumber:1,parameters}],tools:[],source
 };
 const raw=serializeProject(state);
 const reopened=parseProject(raw);
 assert.deepEqual(reopened.originalModel,model);
 if(source)assert.deepEqual(reopened.source,JSON.parse(JSON.stringify(source)));
 const rotated=rotateModel(reopened.originalModel,rotation);
 assert.deepEqual(rotated,rotateModel(model,rotation));
 return raw;
}
function mesh(name,data,format,unit=''){
 const bytes=Uint8Array.from(data);
 const source={key:'probe',name,lastModified:0,size:bytes.length,fingerprint:sha256(bytes)};
 let model,worker;
 if(format==='stl'){
  model=readSTLSource(bytes.buffer).asMillimeters(unit==='in'?25.4:1);
  if(unit==='in')source.stlUnit=unit;
 }else if(format==='obj'){
  model=convertImportedOBJ(bytes.buffer,unit).model;
  source.format=format;
  source.objUnit=unit;
 }else{
  const result=(format==='step'?occt.ReadStepFile:occt.ReadIgesFile)(bytes,options);
  const meshes=result.meshes.map(m=>({
   attributes:{position:{array:Array.from(m.attributes.position.array)}},index:{array:Array.from(m.index.array)},
   ...(format==='step'?{brep_faces:m.brep_faces.map(({first,last})=>({first,last}))}:{})
  }));
  worker={root:result.root,success:result.success,meshes,...(format==='step'?{cadTessellationToleranceMM:0.05}:{})};
  const part=convertCADMesh(worker);
  model=part.model;
  source.format=format;
  if(format==='step')source.step=encodeSTEPSource(bytes.buffer,part.translationMM);
 }
 const raw=persisted(name,model,source,parallel);
 const poses=[[0,0,90],[13,21,37]].map(angles=>{
  const rotated=rotateModel(model,angles);
  const triangleBytes=Buffer.alloc(rotated.triangles.length*72);
  let offset=0;
  for(const triangle of rotated.triangles)for(const value of triangle)offset=triangleBytes.writeDoubleLE(value,offset);
  return {angles,size:rotated.size,data:triangleBytes.toString('base64')};
 });
 const stl=Array.from(new Uint8Array(exportBinarySTL(parseProject(raw).originalModel)));
 rows.push({name,bytes:Array.from(bytes),unit,worker,raw,fingerprint:source.fingerprint,poses,stl});
 return source;
}
const ascii='solid x\nfacet normal 1 2 9\nouter loop\nvertex -1 -1 -1\nvertex 3 0 0\nvertex 0 4 5\nendloop\nendfacet\nendsolid';
mesh('ascii.stl',Buffer.from(ascii),'stl','in');
const binary=Buffer.alloc(134+16);
binary.write('solid part');
binary.writeUInt32LE(1,80);
[1,2,9,-1,-1,-1,3,0,0,0,4,5].forEach((v,i)=>binary.writeFloatLE(v,84+4*i));
mesh('binary.STL',binary,'stl','mm');
const obj=[
 'mtllib ignored.mtl','v 0 0 0','v 2 0 0','v 2 1 0','v 1 .4 0','v 0 1 0','v 0 0 .5','v 2 0 .5','v 2 1 .5','v 1 .4 .5','v 0 1 .5',
 'vn 0 1 0','usemtl ignored','f 5 4 3 2 1','f -5 -4 -3 -2 -1','f 1//1 2//1 7//1 6//1','f 2 3 8 7','f 3 4 9 8','f 4 5 10 9','f 5 1 6 10'
].join('\n');
for(const unit of ['mm','cm','m','in','ft'])mesh(unit+'.obj',Buffer.from(obj),'obj',unit);
mesh('cube.igs',readFileSync(join(upstream,'cube-10x10mm','Cube 10x10.igs')),'iges');
for(const unit of ['mm','in'])mesh(unit+'.stp',readFileSync(join(upstream,'cube-units','cube-'+unit+'.step')),'step');
const sources=[];
for(const name of ['p01','chamfer-plate','closed-profile-hole','closed-profile-hole-edited','closed-profile-hole-removed']){
 const file=name+'.step';
 sources.push(mesh(file,readFileSync(join('tests/fixtures',file)),'step').step);
}
const renamed={...sources[0],data:Buffer.concat([Buffer.from('/* #7 = TEST(1.0); */\n'),Buffer.from(sources[0].data,'base64')])
 .toString('base64')};
sources.push(renamed);
const stepComparisons=sources.map(a=>sources.map(b=>sameSTEPGeometry(a,b)));

function sax(node){
 const attributes={};
 for(const key of ['viewBox','preserveAspectRatio','width','height','x','y','x1','x2','y1','y2','cx','cy','r','rx','ry','points','d',
  'transform','style','display','visibility','fill','fill-rule','opacity','fill-opacity','stroke','stroke-width',
  'stroke-dasharray','clip-path','mask','filter','marker-start','marker-mid','marker-end']){
  const value=node.getAttribute(key);
  if(value!==null)attributes[key]=value;
 }
 return {localName:node.localName,namespaceURI:node.namespaceURI,attributes,children:node.children.map(sax)};
}
function drawing(name,bytes,unit='mm'){
 const svg=name.endsWith('.svg');
 const text=bytes.toString('utf8');
 const parsed=svg?readSVG(text):readDXF(text,unit);
 const file=prepareDXFDrawing(parsed,{name,thickness:3,unit});
 const paths=dxfPaths(file).map(p=>({id:p.id,kind:p.kind,segmentIds:p.segmentIds,chains:p.chains,circle:p.circle??p.drillCircle??null}));
 const selected=paths.filter(p=>p.kind==='closed').slice(0,1).map(p=>p.id);
 const raw=persisted(name,dxfStockModel(file),null,{...profile,dxfProfileIds:selected});
 const tree=svg?sax(parseSvgGeometry(text)):undefined;
 rows.push({name,bytes:Array.from(bytes),unit,paths,raw,skipped:parsed.skipped,fingerprint:sha256(bytes),tree});
}
for(const name of ['trace.dxf','vcarve/Letra-O.dxf','vcarve/Logo.dxf','vcarve/Cunha.dxf','vcarve/Duas-regioes.dxf',
 'vectors/Letra-O.svg','vectors/Tracos-abertos.svg']){
 drawing(name.split('/').at(-1),readFileSync(join('tests/fixtures',name)));
}
const extra=(name,entities,blocks=[],unit='mm')=>{
 const text=[0,'SECTION',2,'BLOCKS',...blocks,0,'ENDSEC',0,'SECTION',2,'ENTITIES',...entities,0,'ENDSEC',0,'EOF'].join('\n');
 drawing(name+'.dxf',Buffer.from(text),unit);
};
extra('ring',[0,'POLYLINE',70,1,0,'VERTEX',10,0,20,0,42,1,0,'VERTEX',10,20,20,0,42,1,0,'SEQEND']);
extra('ellipse',[0,'ELLIPSE',10,2,20,2,11,1,21,0,40,0.5,0,'POINT',10,2,20,2],[],'in');
extra('block',[0,'INSERT',2,'plate',10,100,20,50,41,2,42,2,50,90,0,'TEXT',1,'ignored'],[
 0,'BLOCK',2,'PLATE',10,1,20,1,0,'LINE',10,1,20,1,11,11,21,1,0,'CIRCLE',10,6,20,6,40,2,0,'ENDBLK'
]);
extra('spline',[0,'SPLINE',71,3,...[0,0,0,0,1,2,3,3,3,3].flatMap(v=>[40,v]),
 ...[[0,0],[10,30],[25,-10],[40,20],[55,25],[60,0]].flatMap(([x,y])=>[10,x,20,y])]);
process.stdout.write(JSON.stringify({rows,stepComparisons,renamed}));
