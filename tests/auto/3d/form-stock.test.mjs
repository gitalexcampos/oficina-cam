import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveOrigin,resolveMachiningLimits} from '../../../src/cam/engine.js';
import {planFormPrerough} from '../../../src/cam/3d/form-prerough.js';
import {createRestStock} from '../../../src/cam/3d/rest-stock.js';
import {createProgram} from '../../../src/postprocessors/program.js';

const model={size:[22,20,10]},grid={x0:0,y0:0,nx:110,ny:100,h:.2};
const setup={marginX:0,marginY:0,bottomMargin:0,top:0,safe:5,direction:'x',resolution:.2,allowance:.1};
const tool={tool:'flat',toolNumber:1,diameter:2,flute:8,flutes:2,reach:25,feed:750,plunge:120,rpm:14000};
const base={...setup,operation:'parallel',tool:'form',diameter:8,flute:9,reach:20,shankDiameter:6,flutes:2,
 step:.5,depth:1,feed:1200,plunge:150,rpm:15000,
 formProfile:{reference:'center',points:[{r:0,z:0,bulge:Math.SQRT2-1},{r:4,z:4},{r:4,z:9}]}};
const finisher={p:{...base,zPrecleared:true},origin:resolveOrigin(model.size,base),modelSize:model.size,
 limits:resolveMachiningLimits(model.size,base),paths:[[[5,8,-3],[10,8,-4],[17,8,-4]],[[5,12,-5],[17,12,-5]]]};
const finish={...finisher,formStage:'finish',p:{...base,zPrecleared:false,formRoughTool:tool,formFinishNumber:24,
 formRoughAllowance:.25,formRoughStepdown:1}};
const rough=planFormPrerough(model,finish);
const combined={...createProgram([{result:{...rough,formStage:'rough'},toolNumber:1},{result:finish,toolNumber:24}]),
 formProgram:true,p:finish.p};
const replay=result=>createRestStock(model,setup,[{id:'one',name:'Perfil',result}],grid);

test('form relief and finishing replay with separate footprints under one stock dependency',()=>{
 const actual=replay(combined);
 const expected=createRestStock(model,setup,[{id:'flat',result:rough},{id:'form',result:finisher}],grid);
 assert.deepEqual(actual.sources,[{id:'one',name:'Perfil'}]);
 assert.equal(actual.stats.sourceOperations,1);
 assert.equal(actual.stats.segments,expected.stats.segments+1,'one extra rapid at the tool change');
 // Comparing final heights alone would miss a wrong first tool when the
 // finish sweep encloses the relief. Compare every intermediate cell visit.
 for(const key of ['testedCells','loweredCells','removedVolume','cutSegments','arcSamples'])
  assert.equal(actual.stats[key],expected.stats[key],key);
 assert.deepEqual(actual.heights,expected.heights);
});

test('stock reconstruction rejects mismatched, incomplete and reordered form stages',()=>{
 const missing=structuredClone(combined);
 missing.operations.pop();
 assert.throws(()=>replay(missing),/sequência/);
 const swapped=structuredClone(combined);
 swapped.operations.reverse();
 assert.throws(()=>replay(swapped),/sequência/);
 const changed=structuredClone(combined);
 changed.operations[0].result.p.diameter=6;
 assert.throws(()=>replay(changed),/sequência/);
 const moved=structuredClone(combined);
 moved.operations[1].result.origin.position[0]+=1;
 assert.throws(()=>replay(moved),/incompatível/);
 const untagged=structuredClone(combined);
 delete untagged.formProgram;
 assert.throws(()=>replay(untagged),/sequência/);
});
