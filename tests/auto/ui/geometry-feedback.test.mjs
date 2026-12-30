import {test} from 'node:test';
import assert from 'node:assert/strict';
import {regionCorner,skinEdges,outsideRoughingArea} from '../../../src/ui/geometry-feedback.js';
import {paintPathSegments} from '../../../src/ui/path-renderer.js';

test('XY corners clamp in setup space and ambiguous projections are ignored',()=>{
 assert.deepEqual(regionCorner(([x,y])=>[30+x*2,80-y*2],12,-8,[40,30]),[0,30]);
 assert.equal(regionCorner(([x])=>[x,x],10,10,[40,30]),null);
});

test('vertical STEP walls have no projected roughing area, and no internal diagonal is painted',()=>{
 const triangles=[[0,0,0,0,2,0,0,2,-2],[0,0,0,0,2,-2,0,0,-2]];
 const model={triangles,cadFaceRanges:[{first:0,last:1,id:'wall'}]};
 assert.equal(skinEdges(triangles,[0,1]).length,4);
 assert.ok(outsideRoughingArea(model,'wall','adaptive3d'));
 assert.equal(outsideRoughingArea(model,'wall','zContour'),'');
});

test('path dimming ends with selection',()=>{
 const alpha=[];
 const ctx={beginPath(){},stroke(){alpha.push(this.globalAlpha);}};
 paintPathSegments(ctx,{segments:[]},null,60,60,null,null,.23);
 assert.ok(alpha.every(a=>a<=.23));
 assert.equal(ctx.globalAlpha,1);
});
