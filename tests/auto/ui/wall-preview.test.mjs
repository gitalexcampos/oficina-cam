import {test} from 'node:test';
import assert from 'node:assert/strict';
import {wallEligibility,wallCandidate} from '../../../src/ui/wall-preview.js';
import {modelReachFlags} from '../../../src/ui/model-renderer.js';
import {zContourHighlight} from '../../../src/cam/3d/z-contour.js';

test('preview separates display-only blue, selected pink and partially eligible surfaces',()=>{
 const wall=[1,0,0,1,6,0,1,6,-3],top=[1,0,0,3,0,0,3,6,0];
 const model={size:[10,10,5],triangles:[wall,top,top],
  cadFaceRanges:[{first:0,last:1,id:'curve'},{first:2,last:2,id:'flat'}]};
 const p={operation:'zContour',tool:'ball',diameter:4,areaMode:'faces',zSlopeMin:45,zSlopeMax:90};
 const limits={top:0,bottom:-5};
 const input=structuredClone(p);
 const eligible=wallEligibility(model,p,limits);
 assert.deepEqual([...eligible],[0]);
 assert.deepEqual(p,input);
 assert.throws(()=>zContourHighlight(model,p,limits));
 assert.equal(wallCandidate(model,p,limits,'flat').accepted,false);
 const partial=wallCandidate(model,p,limits,'curve');
 assert.ok(partial.accepted);
 assert.match(partial.message,/parte/);
 assert.deepEqual([...modelReachFlags(model,6,new Set([1]),eligible)],[5,5,5,1,1,1]);
 assert.equal(wallCandidate(model,p,{top:-8,bottom:-10},'curve').accepted,false);
 assert.deepEqual([...wallEligibility({...model,cadFaceRanges:undefined},p,limits)],[0]);
});
