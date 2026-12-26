import assert from 'node:assert/strict';
import path from 'node:path';
import vm from 'node:vm';
import {readPortableWorkers} from '../../helpers/portable-workers.mjs';
import {spawnSync} from 'node:child_process';
import {generate,gcode} from '../../../src/cam/engine.js';
import {simulationMotionSegments} from '../../../src/simulation/simulation.js';
import {validateFixtures,analyzeFixtureCollisions} from '../../../src/safety/fixtures.js';

const output=process.argv[2]??'portable-output/fixtures-preview';
const build=spawnSync(process.execPath,['scripts/build/portable.mjs',output],{encoding:'utf8'});
assert.equal(build.status,0,build.stderr||build.stdout);
const {html,script,prefix,calculationSource,fixtureSource}=await readPortableWorkers(path.join(output,'Oficina-CAM.html'),{fixtures:true});
assert.ok(html.includes('.fixtures-panel .fixture-actions'),'fixture styles are inline');
assert.ok(!html.includes('href="fixtures.css"'),'portable preview has no external fixture stylesheet');
assert.ok(script.includes('new Worker(fixturesWorkerURL)'),'fixture manager starts the embedded worker');
assert.ok(!script.includes("new Worker('./fixtures-worker.js'"),'portable preview never fetches a fixture worker from disk');
new vm.Script(calculationSource,{filename:'workerURL.js'});
new vm.Script(fixtureSource,{filename:'fixturesWorkerURL.js'});
// Derive the common lines from the delivered scripts, independently of the bundler.
let shared=0;
while(shared<fixtureSource.length&&fixtureSource[shared]===calculationSource[shared])shared++;
const core=fixtureSource.slice(0,fixtureSource.lastIndexOf('\n',shared-1)+1);
assert.ok(core.length>0&&shared<Math.min(calculationSource.length,fixtureSource.length),'shared code and independent worker entry points');
const encoded=JSON.stringify(core).slice(1,-1).replaceAll('</script','<\\/script');
const first=script.indexOf(encoded);
assert.ok(first>=0&&script.indexOf(encoded,first+encoded.length)===-1,'the portable app embeds the common worker code exactly once');
const nodes=new Map();
function element(tag='div'){
 return {tagName:tag.toUpperCase(),children:[],dataset:{},attributes:{},hidden:false,disabled:false,textContent:'',
  get value(){return this._value??'';},set value(value){this._value=String(value);},
  append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;},remove(){},
  setAttribute(key,value){this.attributes[key]=value;},querySelector:selector=>nodes.get(selector.replace(/^#/,'')),
  get innerHTML(){return this.html??'';},set innerHTML(value){this.html=value;for(const match of value.matchAll(/<([a-z][a-z0-9]*)\b([^>]*\bid="([^"]+)"[^>]*)>/g)){const node=element(match[1]);node.id=match[3];node.hidden=/\bhidden(?:\s|$)/.test(match[2]);nodes.set(node.id,node);}}
 };
}
const doc={createElement:element,activeElement:null},previousDocument=globalThis.document;globalThis.document=doc;
class EmbeddedWorker{
 constructor(url){assert.equal(url,'blob:fixture-test');this.worker={postMessage:data=>this.onmessage?.({data})};new Function('self',fixtureSource)(this.worker);}
 postMessage(data){this.worker.onmessage({data});}
 terminate(){}
}
const portable=new Function('document','Worker',prefix+'const fixturesWorkerURL="blob:fixture-test";return {validateFixtures,analyzeFixtureCollisions,createFixtureManager,serializeProject,parseProject,pointOnFixturePlane};')(doc,EmbeddedWorker);
const fixture=validateFixtures([{id:'bolt',name:'Outside clamp',type:'cylinder',x:-4,y:2,z:0,height:5,diameter:3,clearance:.5}])[0];
assert.deepEqual(portable.validateFixtures([fixture]),[fixture]);
assert.deepEqual(portable.pointOnFixturePlane(p=>[p[0]*2,p[1]*3,p[2]],20,30,7),[10,10,7]);
const p={operation:'face',tool:'flat',diameter:4,flute:5,reach:15,shankDiameter:4,holderDiameter:12,holderLength:10,feed:1000,plunge:300,rpm:15000,safe:20,depth:1,step:2,resolution:.5,top:0,marginX:0,marginY:0,allowance:0,direction:'x',faceZRef:'stock-top',faceExtension:2,facePattern:'zigzag',originRef:'stock',originPoint:4,originZ:'stock-top'};
const model={size:[20,12,8],triangles:[]},legacyExpected=generate(model,p),expected=generate(model,p,undefined,{fixtures:[fixture]}),expectedReport=analyzeFixtureCollisions(expected,[fixture],{segments:simulationMotionSegments(expected)});
assert.equal(analyzeFixtureCollisions(legacyExpected,[fixture],{segments:simulationMotionSegments(legacyExpected)}).status,'collision','the original paths crossed the clamp');
assert.equal(expectedReport.status,'clear','generation now excludes the clamp before the independent final check');
const messages=[],calculationWorker={postMessage:message=>messages.push(message)};new Function('self',calculationSource)(calculationWorker);
calculationWorker.onmessage({data:{model,p,fixtures:[fixture]}});
assert.equal(messages.find(message=>message.error),undefined);
const calculated=messages.find(message=>message.result)?.result;assert.ok(calculated);assert.deepEqual(calculated.fixtureReport,expectedReport);assert.equal(calculated.fixtureFingerprint,JSON.stringify([fixture]));assert.equal(gcode(calculated),gcode(expected),'standalone avoidance emits the same NC commands as the module engine');assert(calculated.fixtureAvoidance.omittedLength>0);
messages.length=0;calculationWorker.onmessage({data:{model,p}});const legacy=messages.find(message=>message.result)?.result;assert.deepEqual(legacy,legacyExpected,'no-fixture portable calculation remains equivalent');
const manager=portable.createFixtureManager({getTarget:()=>calculated,getTargetIdentity:()=>calculated,getStock:()=>({min:[0,0,-8],max:[20,12,0]})});
manager.restore([fixture]);assert.deepEqual(manager.getFixtures(),[fixture]);assert.deepEqual(await manager.check(calculated),expectedReport,'actual bundled manager and fixture worker exchange a complete report');
assert.equal((await manager.assertExport(calculated)).status,'clear');
const stale=structuredClone(calculated);delete stale.fixtureAvoidance;await assert.rejects(()=>manager.assertExport(stale),/Recalcule|Recalculate|Recalcule/);
const unsafe={...calculated,paths:legacyExpected.paths};await assert.rejects(()=>manager.assertExport(unsafe),error=>error.code==='FIXTURE_COLLISION','final export guard still rejects an intersecting path with matching fixture metadata');
const far=validateFixtures([{...fixture,x:100}]);manager.restore(far);await assert.rejects(()=>manager.assertExport(calculated),/Recalcule|Recalculate/,'moving a fixture requires recalculation even if the old paths are clear');const farCalculated=generate(model,p,undefined,{fixtures:far});assert.equal((await manager.assertExport(farCalculated)).status,'clear');manager.destroy();
const state={name:'Portable fixtures',modelName:'Part.stl',originalModel:{size:[10,10,4],triangles:[[0,0,-4,10,0,0,0,10,0]]},rotation:[0,0,0],setup:{top:0},fixtures:[fixture],draft:{parameters:p,name:'Face',toolNumber:1,editingId:null,pending:false},operations:[],tools:[]};
assert.deepEqual(portable.parseProject(portable.serializeProject(state)).fixtures,[fixture],'standalone project file contains fixture geometry');
globalThis.document=previousDocument;
console.log('PASS: standalone fixture styles, scoped app modules, calculation worker, collision worker, manager export block, project persistence and legacy NC equivalence.');
