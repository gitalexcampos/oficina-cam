import {test} from 'node:test';
import assert from 'node:assert/strict';
import {operationNeeds} from '../../../src/ui/operation-needs.js';
import {validateZContour,zContourHighlight} from '../../../src/cam/3d/z-contour.js';

const model={size:[10,10,5],triangles:[[0,0,0,10,0,0,10,10,0]]};
const limits={top:0,bottom:-5};
const p={operation:'zContour',tool:'ball',diameter:4,depth:.4,meshTolerance:.1,areaMode:'cavity',zSlopeMin:45,zSlopeMax:90};

test('list the missing geometry and manual confirmation together, never authorize stock',()=>{
 assert.deepEqual(operationNeeds(p,limits,null).map(x=>x[1]),['pick-cavity','zPrecleared']);
 assert.throws(()=>zContourHighlight(model,p,limits));
 const selected={...p,areaMode:'stock',zRegion:[[1,1],[9,9]],zPrecleared:true};
 assert.equal(zContourHighlight(model,selected,limits).size,0);
 assert.equal(operationNeeds(selected,limits,0)[0][1],'zSlopeMin');
 assert.deepEqual(operationNeeds(selected,limits,2),[]);
 const invalid={...selected,zSlopeMax:2};
 assert.throws(()=>validateZContour(model,invalid,limits));
 assert.equal(operationNeeds(invalid,limits,0)[0][1],'zSlopeMin');
 const flat={top:0,bottom:0};
 assert.throws(()=>validateZContour(model,selected,flat));
 assert.equal(operationNeeds(selected,flat,null)[0][1],'limitTopRef');
 assert.deepEqual(operationNeeds({...p,operation:'parallel',tool:'form',formRoughTool:{}},limits,null),[]);
 assert.deepEqual(operationNeeds({...p,operation:'adaptive3d',areaMode:'stock'},limits,null),[]);
});
