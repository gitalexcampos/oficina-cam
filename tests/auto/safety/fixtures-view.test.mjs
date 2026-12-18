import assert from 'node:assert/strict';
import {fixturePolygons,pointOnFixturePlane,pickFixture} from '../../../src/safety/fixtures-view.js';
import {createFixture} from '../../../src/safety/fixtures.js';
import {projectViewDirection} from '../../../src/ui/view-cube.js';

const box={...createFixture('box'),x:12,y:-4,z:-8,width:10,depth:6,height:12,rotation:35};
const cylinder={...createFixture('cylinder'),id:'cylinder',x:40,y:20,z:-5,diameter:8,height:18};
for(const [yaw,pitch,roll] of [[-.65,.8,0],[1.8,Math.PI/2,.3],[-2.2,-.7,-.5]]){
 const project=p=>{const q=projectViewDirection(p,yaw,pitch,roll);return [200+q[0]*8,300+q[1]*8,q[2]];};
 for(const p of [[12,-4,-8],[0,0,0],[-28,67,21]]){
  const screen=project(p),back=pointOnFixturePlane(project,...screen.slice(0,2),p[2]);
  assert.ok(back.every((n,i)=>Math.abs(n-p[i])<1e-8),'click plane recovers model position including negative Z');
 }
 const b=project([box.x,box.y,box.z+box.height]);assert.equal(pickFixture([box,cylinder],project,b[0],b[1]),box.id);
 const c=project([cylinder.x,cylinder.y,cylinder.z+cylinder.height]);assert.equal(pickFixture([box,cylinder],project,c[0],c[1]),cylinder.id);
 assert.equal(pickFixture([box,cylinder],project,-10000,-10000),null);
}
assert.equal(pointOnFixturePlane(p=>[p[0],p[2],p[1]],0,0,5),null,'edge-on XY projection is rejected instead of jumping to infinity');
const polygons=fixturePolygons(box);assert.equal(polygons.length,6);
assert.ok(polygons[0].every(p=>p[2]===-8));assert.ok(polygons[1].every(p=>p[2]===4));
const sides=fixturePolygons(cylinder);assert.equal(sides.length,42);
assert.ok(sides[0].every(p=>Math.abs(Math.hypot(p[0]-40,p[1]-20)-4)<1e-9));
console.log('PASS: fixture XY picking and plane inversion at rotated/rolled views, box rotation, cylinder shape, negative base Z and edge-on rejection.');
