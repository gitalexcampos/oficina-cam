import test from 'node:test';
import assert from 'node:assert/strict';
import {formMillProfile} from '../../../src/tools/form-profile.js';
import {formAssemblyExample,formAttachmentBands} from '../../../src/ui/form-assembly.js';
import {nearestFormPoint} from '../../../src/ui/form-editor.js';
import {translateText} from '../../../src/i18n/i18n.js';

test('Profile editor snaps the registration point to the analytic arcs, flats and shoulders',()=>{
 for(const sign of [1,-1]){
  const input={points:[{r:1,z:0,bulge:sign*Math.tan(Math.PI/8)},{r:4,z:3},{r:4,z:3.5},{r:5,z:3.5},{r:5,z:6}],reference:'tip'};
  const f=formMillProfile(input);
  for(const [r,z] of [[.5,.05],[2.1,1.1],[4.1,3.2],[4.4,3.49],[4.9,6],[10,-10]]){
   const point=nearestFormPoint(f,r,z);
   const g=formMillProfile({...input,reference:'point',point});
   assert.equal(g.referenceRadius,point.r);
   assert.equal(g.referenceHeight,point.z);
   for(const [h,x] of f.sections)assert.ok(Math.hypot(r-point.r,z-point.z)<=Math.hypot(r-x,z-h)+1e-8);
  }
  assert.deepEqual(nearestFormPoint(f,4.4,3.49),{r:4.4,z:3.5});
  assert.deepEqual(nearestFormPoint(f,.5,.05),{r:.5,z:0});
 }
});
test('Assembly examples use cutting Z for drawing and physical tip Z for the mounting',()=>{
 const groove=formMillProfile(formAssemblyExample('groove'));
 assert.equal(groove.undercut,true);
 assert.equal(groove.cutLow,0);
 assert.deepEqual(nearestFormPoint(groove,3,2.02),{r:3,z:2});
 for(const position of ['upper','lower']){
  const example=formAssemblyExample(position),f=formMillProfile(example);
  const bands=formAttachmentBands(f),guide=bands.find(part=>part.kind==='bearing');
  assert.equal(f.lateral,true);
  assert.equal(f.referenceRadius,guide.r);
  assert.equal(guide.z+f.cutLow,position==='upper'?f.height:0);
  assert.equal(f.cutLow,position==='lower'?guide.h:0);
  const neck=bands.find(part=>part.kind==='neck');
  assert.equal(neck.z+neck.h+f.cutLow,f.assemblyHeight);
 }
});

test('Snapping follows a returning circular flank as well as a radial step',()=>{
 const profile={points:[{r:2,z:0,bulge:1},{r:2,z:4}],allowUndercut:true,reference:'tip'};
 const f=formMillProfile(profile);
 const point=nearestFormPoint(f,4,3);
 assert.ok(point.r>3.7&&point.z>2);
 assert.ok(Math.abs(Math.hypot(point.r-2,point.z-2)-2)<1e-9);
 const picked=formMillProfile({...profile,reference:'point',point});
 assert.equal(picked.referenceRadius,point.r);
 assert.equal(picked.referenceHeight,point.z);
});

test('The editor and unsafe profile errors use the active UI language',()=>{
 for(const lang of ['en','de','fr','it','es','ru']){
  for(const key of ['O perfil deve subir sem reentrâncias, cruzamentos ou pontos repetidos.',
   'A compensação lateral usa o ponto do perfil. A profundidade é medida na ponta.',
   'Desenhe a aresta de corte em R e Z. Configure o pescoço e o rolamento em Montagem.',
   'Na borda, a compensação automática soma 0,002 mm ao raio do rolamento. Confira a folga real da montagem.',
   'A profundidade não alcança o ponto de compensação do perfil personalizado. Aumente a profundidade ou escolha outro ponto.']){
   assert.notEqual(translateText(key,lang),key,lang);
   assert.equal(translateText(key,'pt'),key);
  }
 }
});
