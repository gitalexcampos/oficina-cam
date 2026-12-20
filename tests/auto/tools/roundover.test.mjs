import test from 'node:test';
import assert from 'node:assert/strict';
import {cutterLabel,cutterProfile,isMillCompatible,planarCutRadius,specialMillSections,validateTaper} from '../../../src/tools/cutter.js';
import {defaultRoundoverTools,parseToolLibrary,serializeToolLibrary,validateLibraryTool} from '../../../src/tools/tool-library.js';

const [point]=defaultRoundoverTools();
const flat={...point,id:'round-flat',name:'Flat pilot',diameter:10,cornerRadius:3,toolNumber:40};

test('point and flat cutting tips follow the concave quarter-circle, including the tangent endpoints',()=>{
 for(const p of [point,flat]){
  const c=p.cornerRadius,r=p.diameter/2,tip=r-c,profile=cutterProfile(p);
  assert.equal(profile.flatRadius,tip);
  assert.equal(planarCutRadius(p,-3),tip);
  assert.equal(profile.offset(tip),0);
  assert.equal(profile.offset(r),c);
  assert.equal(profile.radiusAtHeight(-1),tip);
  assert.equal(profile.radiusAtHeight(c),r);
  assert.equal(profile.radiusAtHeight(p.flute),r);
  assert.equal(profile.offset(0),0);
  for(let i=0;i<=100;i++){
   const theta=i*Math.PI/200,x=r-c*Math.cos(theta),y=c*Math.sin(theta);
   assert.ok(Math.abs(profile.radiusAtHeight(y)-x)<1e-10);
   assert.ok(Math.abs(profile.offset(x)-y)<1e-10);
  }
  assert.ok(profile.radiusAtHeight(c*.5)<tip+c*.5,'concave rise, not a bull tool');
  const sections=specialMillSections(p);
  assert.deepEqual(sections[0],[0,tip]);
  assert.deepEqual(sections.at(-1),[p.flute,r]);
 }
});

test('roundover has distinct registration, valid dimensions and closed compatibility',()=>{
 assert.equal(cutterLabel(point),'Arredondamento de bordas');
 assert.deepEqual(parseToolLibrary(serializeToolLibrary([point,flat])),[point,flat]);
 assert.throws(()=>validateTaper({...point,tool:'bull'}));
 for(const patch of [{cornerRadius:0},{cornerRadius:-1},{cornerRadius:Infinity},{cornerRadius:4},{flute:2},{cornerRadius:undefined}]){
  assert.throws(()=>validateLibraryTool({...point,...patch}),/raio de arredondamento/);
 }
 for(const op of ['trace','profile2d'])assert.ok(isMillCompatible(point,op));
 for(const op of ['parallel','adaptive2d','adaptive3d','vcarve','photo','contours2d','face','rough','drill','scallop','zContour',null])
  assert.equal(isMillCompatible(flat,op),false);
});
