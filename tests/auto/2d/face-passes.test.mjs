import assert from 'node:assert/strict';
import {generate,gcode,resolveFacePasses,toWork} from '../../../src/cam/engine.js';
import {Simulation,motionPlan,sweptHeight} from '../../../src/simulation/simulation.js';
import {ncMotionRecords,ncDuration} from '../../helpers/nc-test-parser.mjs';

const rect=(x0,y0,x1,y1,z)=>[[x0,y0,z,x1,y0,z,x1,y1,z],[x0,y0,z,x1,y1,z,x0,y1,z]];
const model={size:[20,12,8],triangles:[...rect(0,0,20,12,0),...rect(0,0,20,12,-8)]};
const base={operation:'face',diameter:4,step:2,resolution:.5,feed:1800,plunge:300,rpm:15000,safe:10,depth:.5,flute:2,reach:40,allowance:.4,marginX:1,marginY:2,top:1.5,tool:'flat',direction:'x',faceExtension:2,facePattern:'zigzag',originRef:'stock',originPoint:4,originZ:'stock-top',areaMode:'stock',meshMode:'adaptive',meshTolerance:.1,limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0};
const close=(actual,expected,label)=>assert.ok(Math.abs(actual-expected)<1e-8,`${label??'value'}: ${actual} != ${expected}`);
const sortedZ=result=>[...new Set(result.paths.flat().map(point=>+point[2].toFixed(6)))].sort((a,b)=>b-a);

// External margins extend the tool sweep independently along setup X and Y.
// Direction follows G54 axes, but neither these margins nor the extra layers
// change the setup, origin or nominal stock used by subsequent operations.
for(const direction of ['x','y'])for(const originAxis of ['x+','x-','y+','y-'])for(const facePattern of ['zigzag','oneway']){
 const p={...base,direction,originAxis,facePattern,faceMarginX:3,faceMarginY:.75,faceMultiPass:true,faceExtraPasses:3};
 const input=structuredClone(p),result=generate(model,p),plain=generate(model,{...p,faceMarginX:0,faceMarginY:0,faceMultiPass:false});
 assert.deepEqual(p,input,'calculation leaves caller parameters unchanged');
 assert.deepEqual(result.origin,plain.origin);assert.deepEqual(result.modelSize,model.size);
 assert.deepEqual(sortedZ(result),[1.5,1,.5,0]);assert.equal(result.face.layers,4);assert.equal(result.face.extraPasses,3);close(result.face.removed,1.5);
 const alongX=(direction==='x')!==['y+','y-'].includes(originAxis),along=alongX?0:1,cross=1-along,margin=[4,2.75],points=result.paths.flat();
 close(Math.min(...points.map(p=>p[along])),-margin[along]-base.diameter/2-base.faceExtension-.002);
 close(Math.max(...points.map(p=>p[along])),model.size[along]+margin[along]+base.diameter/2+base.faceExtension+.002);
 close(Math.min(...points.map(p=>p[cross])),-margin[cross]);
 close(Math.max(...points.map(p=>p[cross])),model.size[cross]+margin[cross]);
 assert.equal(result.face.cutPasses,result.face.lanes*4);
 const plan=motionPlan(result),code=gcode(result),nc=ncMotionRecords(code.split('\n'));
 const motions=plan.segments.map(segment=>[segment.kind==='rapid'?'G0':'G1',...toWork(segment.b,result.origin).map(v=>+v.toFixed(3)),segment.feed]);
 assert.deepEqual(motions,nc.moves,'simulation executes the same rounded moves/feeds as NC');
 close(plan.duration,ncDuration(code.split('\n')),'NC and simulation duration');
 assert.match(code,/TOPO DO BLOCO \+ 3 PASSAGENS EXTRAS/);assert.doesNotMatch(code,/SEM DESCIDA/);
 const sim=new Simulation(result);while(!sim.advance(sim.plan.duration,10000,Infinity)){}
 assert.ok(sim.stock.removed>0);assert.ok(sim.stock.heights.every(z=>Math.abs(z-result.face.target)<1e-8),'entire nominal face reaches final plane');
}

// Existing projects with no opt-in keep the exact old top-only toolpath, even
// when the unused count/depth contains stale or invalid draft values.
const legacy=generate(model,base);
for(const invalid of [null,NaN,-10,0,Infinity,1e12]){
 const disabled=generate(model,{...base,faceMultiPass:false,faceExtraPasses:invalid,depth:invalid,faceMarginX:0,faceMarginY:0});
 assert.deepEqual(disabled.paths,legacy.paths);assert.equal(disabled.face.target,base.top);assert.equal(disabled.face.layers,1);
}

// Millimetre-quantized steps never exceed the requested maximum or cutting
// edge length, including fractional work zeros and non-grid depth values.
for(const originZValue of [.45678,-3.1234,20.00049])for(const depth of [.3333,.9999,1.00001]){
 const p={...base,originRef:'custom',originX:.1234,originY:-.1234,originZ:'custom',originZValue,depth,flute:depth,faceMultiPass:true,faceExtraPasses:4},r=generate(model,p),levels=r.face.levels;
 assert.equal(levels.length,5);assert.ok(levels[0]>=p.top-1e-10&&levels[0]<p.top+.001);
 for(let i=1;i<levels.length;i++){const delta=levels[i-1]-levels[i];assert.ok(delta>0&&delta<=depth+1e-10&&delta<=p.flute+1e-10);close(toWork([0,0,levels[i]],r.origin)[2],+toWork([0,0,levels[i]],r.origin)[2].toFixed(3));}
 assert.equal(r.face.target,levels.at(-1));assert.ok(r.face.target>=-model.size[2]);
}
assert.doesNotThrow(()=>generate(model,{...base,faceMultiPass:true,faceExtraPasses:8,depth:1,flute:1,reach:40}),'total depth uses mounted reach, not flute length');
assert.throws(()=>generate(model,{...base,faceMultiPass:true,faceExtraPasses:8,depth:1,flute:1,reach:4}),/Comprimento livre insuficiente/);
for(const changes of [{faceMultiPass:null},{faceMarginX:null},{faceMarginY:null},{faceMultiPass:true,faceExtraPasses:null},{faceMarginX:-1},{faceMarginY:NaN},{faceMarginX:10001},{faceMultiPass:'true'},{faceMultiPass:true,faceExtraPasses:0},{faceMultiPass:true,faceExtraPasses:1.5},{faceMultiPass:true,faceExtraPasses:NaN},{faceMultiPass:true,depth:0},{faceMultiPass:true,depth:.0009},{faceMultiPass:true,depth:3},{faceMultiPass:true,faceExtraPasses:20},{faceMultiPass:true,faceExtraPasses:100001}])assert.throws(()=>generate(model,{...base,...changes}));
assert.throws(()=>generate(model,{...base,faceMultiPass:true,faceExtraPasses:2,limitBottomRef:'stock-top',limitBottomOffset:-.5}),/ultrapassam o limite inferior/);
assert.throws(()=>resolveFacePasses([20,12,2000],{...base,faceMultiPass:true,faceExtraPasses:90000,depth:.001}),/350 mil pontos/);

// Face/silhouette/cavity limits keep precedence over the external allowances.
// Disabled margin values must not enlarge intermediate geometry or NC either.
for(const areaMode of ['silhouette','faces'])for(const meshMode of ['fixed','adaptive']){
 const p={...base,areaMode,areaFaces:[0,1],meshMode,faceMultiPass:true,faceExtraPasses:2},a=generate(model,p),b=generate(model,{...p,faceMarginX:10000,faceMarginY:10000});
 assert.deepEqual(a.paths,b.paths);assert.equal(b.face.marginX,0);assert.equal(b.face.marginY,0);assert.deepEqual(sortedZ(a),[1.5,1,.5]);
 for(const row of a.paths)for(const [x,y] of row)assert.ok(x>=base.diameter/2-.001&&y>=base.diameter/2-.001&&x<=20-base.diameter/2+.001&&y<=12-base.diameter/2+.001);
}

// Independently replay the actual enlarged block, including the unknown extra
// stock outside nominal bounds. Local retracts must never rapid through it.
const expanded=generate(model,{...base,faceMarginX:5,faceMarginY:4,faceMultiPass:true,faceExtraPasses:4,facePattern:'oneway'});
const sample=[];for(let y=-6;y<=18;y+=1)for(let x=-6;x<=26;x+=1)sample.push({x,y,z:base.top});
for(const segment of motionPlan(expanded).segments)for(const point of sample){
 const swept=sweptHeight(point.x,point.y,segment.a,segment.b,base.diameter/2,false);
 if(segment.kind==='rapid')assert.ok(swept>=point.z-1e-8,'rapid stays above remaining expanded stock');
 else point.z=Math.min(point.z,swept);
}
assert.ok(sample.every(point=>Math.abs(point.z-expanded.face.target)<1e-8),'all added XY stock is faced');
console.log('PASS: independent facing XY margins, stock-top plus extra layers, legacy opt-in, downward step quantization, tool reach/height checks, strict selections, enlarged-stock rapid safety and exact NC/simulation parity.');
