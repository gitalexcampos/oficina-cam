import assert from 'node:assert/strict';
import {createSurfaceOracle} from '../../../src/cam/3d/surface-resolution.js';
import {generate,toWork,fromWork} from '../../../src/cam/engine.js';
const p={operation:'parallel',tool:'flat',diameter:4,flute:30,taperAngle:7,step:1.6,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,depth:2,allowance:.2,marginX:0,marginY:0,top:1,direction:'x',areaMode:'stock',meshMode:'adaptive',meshTolerance:.1};
function plane(gx,gy){const z=(x,y)=>gx*x+gy*y-(gx+gy)*100;return {size:[100,100,(gx+gy)*100],triangles:[[0,0,z(0,0),100,0,z(100,0),100,100,0],[0,0,z(0,0),100,100,0,0,100,z(0,100)]]};}
function support(tool,g){const r=2;if(tool==='flat')return r*g;if(tool==='ball')return r*(Math.sqrt(1+g*g)-1);const a=7*Math.PI/180,rt=r*Math.cos(a),zt=r*(1-Math.sin(a)),radius=rt+(p.flute-zt)*Math.tan(a);return Math.max(r*(Math.sqrt(1+g*g)-1),g>1/Math.tan(a)?radius*g-p.flute:-Infinity);}
for(const [gx,gy] of [[.07,.11],[7,9]])for(const tool of ['flat','ball','tapered-ball']){
 const model=plane(gx,gy),before=structuredClone(model),oracle=createSurfaceOracle(model,{...p,tool}),expected=(x,y)=>gx*x+gy*y-(gx+gy)*100+support(tool,Math.hypot(gx,gy))+.204;
 for(const [x,y] of [[30,40],[45,65],[60,50]]){const contact=oracle.contact(x,y);assert.ok(Math.abs(contact.height-expected(x,y))<1e-8,tool+' two-gradient contact');assert.ok(contact.witness);assert.ok(Math.abs(contact.witness[2]-(gx*contact.witness[0]+gy*contact.witness[1]-(gx+gy)*100))<1e-8);}
 const a=[40,45,expected(40,45)+.1],b=[60,55,expected(60,55)+.15],violation=oracle.violation(a,b);assert.ok(violation>=-.100001&&violation<-.099,tool+' continuous tilted sweep '+violation);assert.deepEqual(model,before);
}
const wall={size:[20,10,10],triangles:[[10,0,-10,10,10,-10,10,10,0],[10,0,-10,10,10,0,10,0,0]]};
for(const tool of ['flat','ball','tapered-ball']){const oracle=createSurfaceOracle(wall,{...p,tool});assert.ok(oracle.violation([7.9,5,-8],[8.1,5,-8])>6,'narrow capsule overlap on vertical projected-degenerate wall must be found');}
// Y-directed operation in a rotated/fractional G54 frame still certifies the
// rounded path. The analytic plane expectation uses the original XY gradient.
const model=plane(.07,.11),result=generate(model,{...p,flute:30,direction:'y',originRef:'custom',originX:.0005,originY:-.1235,originZ:'custom',originZValue:.0005,originAxis:'x-'});
for(const row of result.paths)for(const point of row){const rounded=fromWork(toWork(point,result.origin).map(v=>+v.toFixed(3)),result.origin);assert.ok(point.every((v,i)=>Math.abs(v-rounded[i])<1e-9));if(rounded[0]>3&&rounded[0]<97&&rounded[1]>3&&rounded[1]<97){const minimum=.07*rounded[0]+.11*rounded[1]-18+2*Math.hypot(.07,.11)+.2;assert.ok(rounded[2]>=minimum-.000001&&rounded[2]<=minimum+.105);}}

// A pass exactly one tool radius outside the model touches a whole source
// edge. Continuous edge certificates must prevent a 0.001 mm sampling blowup.
const ridgeTriangles=[],ridgeHeight=x=>-4+4*Math.max(0,1-Math.abs(x-6)/4);
for(let x=0;x<12;x++){const a=[x,0,ridgeHeight(x)],b=[x+1,0,ridgeHeight(x+1)],c=[x+1,8,ridgeHeight(x+1)],d=[x,8,ridgeHeight(x)];ridgeTriangles.push([...a,...b,...c],[...a,...c,...d]);}
const ridge={size:[12,8,4],triangles:ridgeTriangles};
for(const variant of [{tool:'flat'},{tool:'ball'},{tool:'tapered-ball'},{operation:'rough',tool:'flat'}]){const r=generate(ridge,{...p,diameter:2,flute:20,taperAngle:5,step:1,allowance:.1,marginX:1,marginY:1,...variant});assert.ok(r.paths.reduce((n,row)=>n+row.length,0)<1000,'parallel edge tangency must remain a locally refined curve, not an NC-lattice scan');assert.equal(r.mesh.discontinuityTransitions,0);}
console.log('PASS: exact facet contact and continuous tilted sweeps on two-gradient planes, ball/cone support transition, vertical degenerate wall, source immutability, Y passes and rounded fractional negative G54.');
