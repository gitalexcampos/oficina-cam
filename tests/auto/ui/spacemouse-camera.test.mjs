import assert from 'node:assert/strict';
import {createSpaceMouseCamera,spaceMouseBasis} from '../../../src/ui/spacemouse-camera.js';
import {projectViewDirection} from '../../../src/ui/view-cube.js';

const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]);
function near(actual,expected,message,tolerance=1e-7){assert.equal(actual.length,expected.length,message);actual.forEach((n,i)=>assert.ok(Number.isFinite(n)&&Math.abs(n-expected[i])<=tolerance,message+' ['+i+']: '+n+' != '+expected[i]));}
function projectedBasis(yaw,pitch,roll){const axes=[[1,0,0],[0,1,0],[0,0,1]].map(v=>projectViewDirection(v,yaw,pitch,roll));return {right:axes.map(v=>v[0]),up:axes.map(v=>-v[1]),back:axes.map(v=>v[2])};}
function matrix(b,position){return [...b.right,0,...b.up,0,...b.back,0,...position,1];}
function harness(initial={}){
 const width=1100,height=730,size=[123,57,31],center=[size[0]/2,size[1]/2,0],model=[0,0,-31,123,57,0];
 let view={yaw:-.65,pitch:.8,roll:.23,zoom:2.5,panX:93,panY:-47,...initial},frame=null,changes=0,draws=0;
 const bounds=[];for(const x of [-13,136])for(const y of [-7,64])for(const z of [-35,4])bounds.push([x,y,z]);bounds.push([-13,-7,4],[-13,-7,28],[11,-7,4],[-13,17,4]);
 function redraw(){
  draws++;const projected=bounds.map(v=>projectViewDirection(sub(v,center),view.yaw,view.pitch,view.roll)),xs=projected.map(v=>v[0]),ys=projected.map(v=>v[1]);
  const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  frame={width,height,center:center.slice(),midX:(minX+maxX)/2,midY:(minY+maxY)/2,scale:Math.min((width-80)/(maxX-minX||1),(height-65)/(maxY-minY||1))*view.zoom};
 }
 redraw();const camera=createSpaceMouseCamera({getFrame:()=>frame,getView:()=>({...view}),setView:next=>{view={...view,...next};},getModelExtents:()=>model.slice(),redraw,onChange:()=>changes++});
 const project=point=>{const [x,y]=projectViewDirection(sub(point,center),view.yaw,view.pitch,view.roll);return [width/2+view.panX+(x-frame.midX)*frame.scale,height/2+view.panY+(y-frame.midY)*frame.scale];};
 return {camera,project,view:()=>({...view}),frame:()=>({...frame,center:frame.center.slice()}),changes:()=>changes,draws:()=>draws,model,overrideFrame:next=>{frame={...frame,...next};}};
}

// Both the model projection and the orientation cube share the same handed
// camera basis, including screen-Y inversion and free roll.
for(const yaw of [-3.1,-.65,0,1.7])for(const pitch of [-2.4,-Math.PI/2,-.5,0,.8,Math.PI/2,2.2])for(const roll of [-2.9,-.2,0,1.4]){
 const actual=spaceMouseBasis(yaw,pitch,roll),expected=projectedBasis(yaw,pitch,roll);
 for(const key of ['right','up','back'])near(actual[key],expected[key],'basis agrees with viewport/cube');
 near([dot(actual.right,actual.right),dot(actual.up,actual.up),dot(actual.back,actual.back),dot(actual.right,actual.up),dot(actual.up,actual.back)],[1,1,1,0,0],'orthonormal camera basis');
}

// Driver matrices represent camera-to-world in mm, not view-to-world with a
// baked fit/zoom scale. Compare their inverse projection against real framing.
{
 const h=harness(),m=h.camera.getViewMatrix(),position=m.slice(12,15),right=m.slice(0,3),up=m.slice(4,7),f=h.frame();
 for(const point of [[0,0,0],[123,57,-31],[23.5,12,-11],[400,-90,80]]){
  const delta=sub(point,position);near(h.project(point),[f.width/2+dot(right,delta)*f.scale,f.height/2-dot(up,delta)*f.scale],'camera matrix reproduces viewport pixels');
 }
 const e=h.camera.getViewExtents();near([e[3]-e[0],e[4]-e[1]],[f.width/f.scale,f.height/f.scale],'orthographic extents in mm');
 const original=h.view();assert.equal(h.camera.setViewMatrix(m),true);near(h.camera.getViewMatrix(),m,'self roundtrip matrix');near([h.view().zoom,h.view().panX,h.view().panY],[original.zoom,original.panX,original.panY],'self roundtrip framing');assert.equal(h.changes(),1);
}

// Full orientation roundtrips, including both poles and views below the part.
// Euler angles may choose equivalent representations; compare whole matrices.
for(const yaw of [-3,-.65,0,2.2])for(const pitch of [-Math.PI,-2.4,-Math.PI/2-1e-6,-Math.PI/2,-Math.PI/2+1e-9,-1.1,0,.8,Math.PI/2-1e-9,Math.PI/2,Math.PI/2+1e-6,2.4,Math.PI])for(const roll of [-2.9,0,.3,2.8]){
 const h=harness(),scale=h.frame().scale,target=matrix(projectedBasis(yaw,pitch,roll),[225,-63,180]);
 assert.equal(h.camera.setViewMatrix(target),true);near(h.camera.getViewMatrix(),target,'matrix orientation/position roundtrip',2e-7);near([h.frame().scale],[scale],'rotation keeps mm/pixel scale');
 assert.ok(h.view().zoom>=.25&&h.view().zoom<=20);assert.equal(h.changes(),1);
}

// The driver's orbit about a world anchor must keep that anchor at the same
// pixel while changing orientation; auto-fit dimensions and midpoint move.
for(const angles of [[1.2,-.9,.8],[-2,Math.PI/2,.4],[.5,-Math.PI/2,-2],[2,2.5,1.4]]){
 const h=harness({panX:173,panY:-87}),anchor=[50,12,-6],pixel=h.project(anchor),before=h.camera.getViewMatrix(),offset=sub(before.slice(12,15),anchor),basis=projectedBasis(...angles),old=[before.slice(0,3),before.slice(4,7),before.slice(8,11)],coordinates=old.map(axis=>dot(axis,offset)),position=anchor.map((n,i)=>n+basis.right[i]*coordinates[0]+basis.up[i]*coordinates[1]+basis.back[i]*coordinates[2]),scale=h.frame().scale;
 assert.equal(h.camera.setViewMatrix(matrix(basis,position)),true);near(h.project(anchor),pixel,'orbit anchor remains at same screen point');near([h.frame().scale],[scale],'orbit scale preserved');
}

// Symmetric zoom preserves the world point at the viewport center. Offset
// extents translate that center by their midpoint in the camera plane.
{
 const h=harness(),m=h.camera.getViewMatrix(),oldScale=h.frame().scale,e=h.camera.getViewExtents(),half=e.map((v,i)=>(i===2||i===5)?v:v/2);
 assert.equal(h.camera.setViewExtents(half),true);near(h.camera.getViewMatrix(),m,'zoom preserves camera position and orientation');near([h.frame().scale],[oldScale*2],'half-size extents double scale');near(h.camera.getViewExtents(),half,'zoom extent roundtrip');
 const start=h.camera.getViewMatrix(),beforeScale=h.frame().scale,next=h.camera.getViewExtents().map((v,i)=>v+(i%3===0?3:i%3===1?-2:0));
 assert.equal(h.camera.setViewExtents(next),true);near(h.camera.getViewMatrix().slice(12,15),start.slice(12,15).map((v,i)=>v+start[i]*3-start[i+4]*2),'offset extents shift camera in mm');near([h.frame().scale],[beforeScale],'offset extents preserve zoom');
 const extreme=h.camera.getViewExtents().map((v,i)=>(i===2||i===5)?v:v/1e6);assert.equal(h.camera.setViewExtents(extreme),true);assert.equal(h.view().zoom,20);assert.ok(Object.values(h.view()).every(Number.isFinite));
 const wide=[-1e7,-1e7,-100,1e7,1e7,100];assert.equal(h.camera.setViewExtents(wide),true);assert.equal(h.view().zoom,.25);assert.ok(Object.values(h.view()).every(Number.isFinite));
}

// Invalid external camera data cannot partially change orientation, pan or
// zoom, and must not trigger a project save through onChange.
{
 const h=harness(),original=h.view(),m=h.camera.getViewMatrix();
 for(const bad of [null,[],Array(16).fill(0),m.map((v,i)=>i===0?NaN:v),m.map((v,i)=>i===12?Infinity:v),m.map((v,i)=>i===12?1e300:v),m.map((v,i)=>i===0?v*2:v),m.map((v,i)=>i===15?0:v),m.map((v,i)=>i<3?-v:v),m.map(String)])assert.equal(h.camera.setViewMatrix(bad),false);
 for(const bad of [null,[],[0,0,0,0,1,1],[0,0,0,1,0,1],[0,0,0,1,1,0],[0,0,0,1,1,NaN],[-1e308,-1,0,1e308,1,2]])assert.equal(h.camera.setViewExtents(bad),false);
 assert.deepEqual(h.view(),original);assert.equal(h.changes(),0);
}

// Pivot arrays are private. Reset restores inferred depth/pivot without
// touching framing; Fit resets pan/zoom and retains the chosen orientation.
{
 const h=harness(),initialPivot=h.camera.getPivotPosition(),pivot=[8,9,-10];h.camera.setPivotPosition(pivot);pivot[0]=99;near(h.camera.getPivotPosition(),[8,9,-10],'pivot copy');const result=h.camera.getPivotPosition();result[1]=99;near(h.camera.getViewTarget(),[8,9,-10],'pivot getter copy');h.camera.setPivotPosition([NaN,1,2]);near(h.camera.getPivotPosition(),[8,9,-10],'invalid pivot ignored');
 const moved=h.camera.getViewMatrix();moved[14]+=123;h.camera.setViewMatrix(moved);const before=h.view(),count=h.changes();h.camera.reset();assert.deepEqual(h.view(),before);near(h.camera.getPivotPosition(),initialPivot,'reset default pivot');assert.equal(h.changes(),count);
 h.camera.fit();near([h.view().zoom,h.view().panX,h.view().panY],[1,0,0],'fit framing reset');near([h.view().yaw,h.view().pitch,h.view().roll],[before.yaw,before.pitch,before.roll],'fit preserves orientation');assert.equal(h.changes(),count+1);assert.ok(h.draws()>1);
}
{
 const h=harness();h.overrideFrame({scale:0});assert.throws(()=>h.camera.getViewMatrix(),/Vista 3D/);
 const h2=harness();h2.overrideFrame({scale:Infinity});assert.throws(()=>h2.camera.getViewExtents(),/Vista 3D/);
}
console.log('PASS: SpaceMouse camera matrix/projection parity, poles and roll roundtrips, orbit anchor and scale preservation, orthographic zoom, finite rejection and fit/reset.');
