import assert from 'node:assert/strict';
import {createReliefSession,reliefDimensions,reliefSource} from '../../../src/images/relief-session.js';
import {decodeReliefPNG16} from '../../../src/images/relief-png.js';
import {generate,parseSTL} from '../../../src/cam/engine.js';
import {Simulation} from '../../../src/simulation/simulation.js';
import {saveDownload} from '../../../src/desktop/desktop.js';
import {reliefRecord,reopenRelief,canEditRelief} from '../../../src/images/relief-project.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';

const width=41,height=25,crop={x:0,y:0,w:width,h:height};
const dimensions=reliefDimensions(20.5,3,2,crop);
assert.equal(dimensions.heightMM,12.5);
assert.throws(()=>reliefDimensions(0,3,2,crop));
assert.throws(()=>reliefDimensions(80,3,2,{w:1,h:100}));
const tones=Float32Array.from({length:width*height},(_,i)=>i/(width*height-1));
const reference=new Uint8ClampedArray(4*tones.length).fill(255);
const session=createReliefSession({width,height,tones,reference,crop,invert:false,exact:true});
assert.equal(session.preset,'tones');
const brush={mode:'raise',strength:.5,radius:2};
session.start(20,12,brush,dimensions);
session.drag(29,12);session.finish();
const edited=session.heights.slice();
assert.ok(edited[12*width+20]>.5);
assert.equal(edited[0],0);
assert.equal(session.base[12*width+20],.5);
session.undo();assert.deepEqual(session.heights,tones);
session.redo();assert.deepEqual(session.heights,edited);
session.changePreset('balanced');assert.equal(session.preset,'balanced');
session.undo();assert.equal(session.preset,'tones');assert.deepEqual(session.heights,edited);
session.reset();assert.deepEqual(session.heights,tones);assert.equal(session.canRedo,false);
session.undo();
const png=await decodeReliefPNG16(session.png());
const doc={createElement:()=>({getContext:()=>({drawImage(){},getImageData:()=>({data:reference})})})};
const fromPNG=reliefSource({width,height},crop,false,png,doc);
for(let i=0;i<tones.length;i++)assert.ok(Math.abs(fromPNG.tones[i]-edited[i])<=.5001/65535+1e-7);
const generated=session.model(dimensions,'Escultura.jpg');
assert.equal(generated.mode,'editor');
assert.ok(generated.name.endsWith('.stl'));
assert.deepEqual(generated.model,parseSTL(session.stl(dimensions)));
assert.deepEqual(generated.model.size,[20.5,12.5,5]);
const p={operation:'parallel',meshMode:'adaptive',meshTolerance:.05,tool:'ball',diameter:2,flute:10,step:.8,depth:1,resolution:.3,feed:600,plunge:120,rpm:12000,safe:6,allowance:0,top:0,margin:0,direction:'x',areaMode:'stock'};
const source={key:'relief-test',name:generated.name,lastModified:0,size:generated.buffer.byteLength};
const project={name:'Relevo',modelName:generated.name,originalModel:generated.model,rotation:[0,0,0],setup:{top:0},source,draft:{parameters:p,toolNumber:2},operations:[{id:1,name:'Relevo',parameters:p,toolNumber:2}],tools:[]};
const reopened=parseProject(serializeProject(project));
assert.deepEqual(reopened.originalModel.triangles,generated.model.triangles);
// The editable project carries a full-precision working grid and the input,
 // independently of the STL, source path and the chosen setup orientation.
const old=reopenRelief(reopened.originalModel,reopened.source);
assert.equal(old.recovered,true);assert.equal(old.heights.length,tones.length);
const reliefEditor=reliefRecord(session,dimensions,{width,height},session.png().buffer,'Reference.png');
const editable=serializeProject({...project,rotation:[0,0,90],source:{...source,reliefEditor}});
const saved=parseProject(editable);
assert.equal(JSON.parse(editable).version,21);
const previewRelief={...JSON.parse(editable),version:18};
assert.deepEqual(parseProject(JSON.stringify(previewRelief)),saved);
assert.throws(()=>parseProject(JSON.stringify({...previewRelief,source})));
// The roughing strategy version wraps the editable relief instead of replacing it.
const rough={...p,operation:'adaptive3d',adaptiveEngagement:true,tool:'flat',diameter:4};
const controlled=serializeProject({...saved,operations:[{id:2,name:'Roughing',toolNumber:1,parameters:rough},...saved.operations]});
const envelope=JSON.parse(controlled);
assert.deepEqual([envelope.version,envelope.baseVersion],[18,21]);
const combined=parseProject(controlled);
assert.deepEqual(combined.source.reliefEditor,reliefEditor);
assert.equal(combined.operations[0].parameters.adaptiveEngagement,true);
assert.deepEqual(combined.operations[1],saved.operations[0]);
assert.equal(serializeProject(combined),controlled);
assert.deepEqual(saved.source.reliefEditor,reliefEditor);
assert.deepEqual(saved.rotation,[0,0,90]);
assert.ok(canEditRelief(saved.originalModel,saved.source));
const resume=reopenRelief(saved.originalModel,saved.source);
assert.deepEqual(resume.heights,edited);
assert.deepEqual(new Uint8Array(resume.buffer),session.png());
const reopenedSession=createReliefSession(fromPNG,resume);
assert.equal(reopenedSession.canUndo,false);
reopenedSession.start(12,6,brush,dimensions);reopenedSession.finish();
reopenedSession.undo();assert.deepEqual(reopenedSession.heights,edited);
const corrupt=JSON.parse(editable);
for(const patch of [{field:''},{cols:width-1},{original:'eA=='},{crop:{...crop,w:width+1}},{name:'../outside.png'},{pixelAspect:0}]){
 corrupt.source.reliefEditor={...reliefEditor,...patch};
 assert.throws(()=>parseProject(JSON.stringify(corrupt)));
}
delete corrupt.source.reliefEditor;assert.throws(()=>parseProject(JSON.stringify(corrupt)));
assert.throws(()=>parseProject(JSON.stringify({...JSON.parse(editable),version:2})));
// Verify the editor's two binary downloads against the desktop bridge contract.
for(const [kind,value] of [['png',session.png()],['stl',session.stl(dimensions)]]){
 const name='Relief.'+kind,calls=[];
 const environment={__TAURI__:{core:{async invoke(command,args){
  calls.push(command);
  if(command==='pick_save'){
   assert.equal(args.kind,kind);assert.equal(args.suggestedName,name);
   return {path:'/user/'+name,name};
  }
  assert.equal(command,'write_file');assert.equal(args.path,'/user/'+name);
  assert.equal(Buffer.compare(Buffer.from(args.bytesBase64,'base64'),Buffer.from(value)),0);
 }}}};
 assert.equal(await saveDownload(value,name,{kind,environment}),true);
 assert.deepEqual(calls,['pick_save','write_file']);
}
const result=generate(reopened.originalModel,reopened.operations[0].parameters);
assert.deepEqual(result.paths,generate(generated.model,p).paths);
const sim=new Simulation(result);
while(!sim.advance(sim.plan.duration,100000,Infinity)){}
assert.ok(sim.stock.removed>0);
console.log('PASS: relief history, physical scale, PNG16, edited mesh, desktop save bridge, project round trip, parallel machining and simulation.');
