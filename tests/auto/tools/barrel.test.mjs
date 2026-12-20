import test from 'node:test';
import assert from 'node:assert/strict';
import {cutterLabel,cutterProfile,isMillCompatible,specialMillSections,validateTaper} from '../../../src/tools/cutter.js';
import {defaultBarrelTools,parseToolLibrary,serializeToolLibrary,validateLibraryTool} from '../../../src/tools/tool-library.js';

const [tool]=defaultBarrelTools();
const close=(x,y,tol=1e-9)=>assert.ok(Math.abs(x-y)<tol,x+' vs '+y);

test('Barrel · dimensions of the reference tool, two tangent circles and maximum station',()=>{
 const profile=cutterProfile(tool);
 assert.deepEqual([profile.radius,profile.flatRadius,profile.height,profile.cornerRadius,profile.barrelRadius],[5,2,21,2,50]);
 close(profile.peakHeight,2+Math.sqrt(95));
 close(profile.peakHeight,11.747,.0005);
 close(profile.radiusAtHeight(0),2);
 close(profile.radiusAtHeight(profile.peakHeight),5);
 close(profile.radiusAtHeight(profile.joinHeight),profile.joinRadius);
 close(profile.offset(profile.joinRadius),profile.joinHeight);
 close(profile.offset(5),profile.peakHeight);
 assert.ok(profile.radiusAtHeight(21)<5);
 const sections=specialMillSections({...tool,reach:28});
 assert.ok(sections.some(([z,r])=>z===profile.peakHeight&&r===5));
 assert.deepEqual(sections.at(-1),[28,5]);
 assert.deepEqual(sections.at(-2),[21,5]);
 for(let i=0;i<=1000;i++){
  const z=21*i/1000,r=profile.radiusAtHeight(z);
  if(z<profile.joinHeight)close(Math.hypot(r-2,z-2),2);
  else close(Math.hypot(r+45,z-profile.peakHeight),50);
  if(z<=profile.peakHeight)close(profile.offset(r),z);
  else close(profile.offset(r),2*profile.peakHeight-z);
 }
});

test('Barrel · support plane touches at a tangent to the corner or the flank',()=>{
 for(const p of [tool,{...tool,diameter:8,tipDiameter:0,cornerRadius:1,barrelRadius:30,flute:16}]){
  validateTaper(p);
  const shape=cutterProfile(p);
  for(const slope of [0,.05,1,2,4,6,10,100,1e5]){
   const rho=shape.supportRadius(slope);
   const support=slope*rho-shape.offset(rho);
   const base=slope*shape.flatRadius+p.cornerRadius*(Math.hypot(1,slope)-1);
   const side=slope*(p.diameter/2-p.barrelRadius)+p.barrelRadius*Math.hypot(1,slope)-shape.peakHeight;
   close(support,rho<shape.joinRadius?base:side,1e-7);
   for(let j=0;j<=500;j++){
    const z=p.flute*j/500;
    assert.ok(slope*shape.radiusAtHeight(z)-z<=support+1e-8);
   }
  }
  close(shape.supportRadius(Infinity),p.diameter/2);
 }
});

test('Barrel · registration, library round trip and rejected dimensions',()=>{
 assert.equal(cutterLabel(tool),'Fresa barril');
 assert.deepEqual(parseToolLibrary(serializeToolLibrary([tool])),[tool]);
 for(const patch of [{tipDiameter:-1},{tipDiameter:6},{tipDiameter:Infinity},{tipDiameter:'4'},{barrelRadius:5},{barrelRadius:NaN},{barrelRadius:0},{cornerRadius:0},{cornerRadius:4},{flute:9},{flute:50}]){
  assert.throws(()=>validateLibraryTool({...tool,...patch}),/barril/);
 }
 for(const op of ['parallel','zContour'])assert.ok(isMillCompatible(tool,op));
 for(const op of ['profile2d','trace','adaptive3d','contours2d','vcarve','drill','scallop','face','rough','adaptive2d',null]){
  assert.equal(isMillCompatible(tool,op),false);
 }
});
