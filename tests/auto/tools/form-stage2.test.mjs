import test from 'node:test';
import assert from 'node:assert/strict';
import {formMillProfile,normalizeFormProfile} from '../../../src/tools/form-profile.js';
import {importFormDxf} from '../../../src/tools/form-dxf.js';
import {cutterProfile,validateTaper,specialMillSections,isLateralForm,isUndercutTool,formProfileFromTool,cutterComment} from '../../../src/tools/cutter.js';
import {validateLibraryTool} from '../../../src/tools/tool-library.js';
import {translateText} from '../../../src/i18n/i18n.js';

const close=(x,y,e=1e-9)=>assert.ok(Math.abs(x-y)<e,x+' vs '+y);
const q=Math.tan(Math.PI/8);
const meridian={points:[{r:5,z:0},{r:5,z:2},{r:2,z:2},{r:2,z:4},{r:4,z:6},{r:4,z:8}],
 reference:'tip',allowUndercut:true};
const base={tool:'form',name:'Moldura',toolNumber:30,diameter:10,flute:8,reach:25,shankDiameter:6,
 flutes:2,rpm:9000,plunge:120,feed:700,formProfile:meridian};
const bearing={position:'lower',diameter:6,height:3},neck={diameter:4,height:5};
const mounted={...base,formProfile:{...meridian,neck,bearing,reference:'bearing'}};

test('undercut shoulders and separated lobes retain exact axial intervals',()=>{
 const f=cutterProfile(base);
 assert.equal(f.undercut,true);
 assert.equal(f.lateral,true);
 assert.equal(f.radius,5);
 assert.equal(f.flatRadius,5);
 assert.equal(f.height,8);
 assert.equal(f.radiusAtHeight(2),5);
 assert.equal(f.radiusAtHeight(2+1e-9),2);
 assert.equal(f.minRadiusBetween(2,2),2);
 assert.equal(f.maxRadiusBetween(2,2),5);
 assert.equal(f.minRadiusBetween(4.25,5.75),2.25);
 assert.equal(f.maxRadiusBetween(4.25,5.75),3.75);
 assert.equal(f.maxRadiusBetween(-1,0),5);
 assert.equal(f.maxRadiusBetween(9,10),0);
 assert.deepEqual(f.axialIntervalsAtRadius(2),[[0,8]]);
 assert.deepEqual(f.axialIntervalsAtRadius(3),[[0,2],[5,8]]);
 assert.deepEqual(f.axialIntervalsAtRadius(5),[[0,2]]);
 assert.deepEqual(f.axialIntervalsAtRadius(5.1),[]);
 assert.equal(isLateralForm(base),true);
 assert.equal(isUndercutTool(base),false);
 assert.equal(isLateralForm({tool:'form'}),false);
 assert.equal(isLateralForm({tool:'form',formProfile:{points:[{r:1,z:0},{r:2,z:2}],reference:'tip',allowUndercut:true}}),false);
 assert.deepEqual(formProfileFromTool(base),meridian);
});

test('arc contact is exact on decreasing radii in both directions, including radial reversals within a DXF arc',()=>{
 for(const sign of [1,-1]){
  const edge={allowUndercut:true,reference:'tip',points:[{r:6,z:0,bulge:sign*q},{r:2,z:4}]};
  const f=formMillProfile(edge);
  for(let i=0;i<=100;i++){
   const angle=i*Math.PI/200,r=sign>0?2+4*Math.cos(angle):6-4*Math.sin(angle),z=sign>0?4*Math.sin(angle):4-4*Math.cos(angle);
   close(f.radiusAtHeight(z),r);
   close(f.axialIntervalsAtRadius(r)[0][1],z,1e-7);
   close(formMillProfile({...edge,reference:'point',point:{r,z}}).referenceRadius,r);
  }
  const arch={allowUndercut:true,reference:'max',points:[{r:4,z:0,bulge:sign},{r:4,z:4}]};
  const g=formMillProfile(arch);
  assert.equal(g.undercut,true);
  assert.equal(g.radius,sign===1?6:4);
  assert.equal(g.referenceHeight,sign===1?2:0);
  assert.deepEqual(normalizeFormProfile(arch),arch);
  assert.equal(g.segments.length,2);
  close(g.radiusAtHeight(2),4+2*sign);
  close(g.radiusAtHeight(3),4+sign*Math.sqrt(3));
  for(const [z,r] of g.sections)close(g.radiusAtHeight(z),r,1e-7);
  const pairs=g.axialIntervalsAtRadius(4+sign);
  assert.equal(pairs.length,sign===1?1:2);
  close(sign===1?pairs[0][0]:pairs[0][1],2-Math.sqrt(3));
  close(sign===1?pairs[0][1]:pairs[1][0],2+Math.sqrt(3));
 }
});

test('lower and upper bearings stay outside the cutting edge and preserve a physical tip datum in assembly sections',()=>{
 for(const position of ['lower','upper']){
  const p={...mounted,formProfile:{...mounted.formProfile,bearing:{...bearing,position}}};
  validateTaper(p);
  const g=cutterProfile(p);
  assert.equal(g.cutLow,position==='lower'?3:0);
  assert.equal(g.cutHigh,g.cutLow+8);
  assert.equal(g.assemblyHeight,16);
  assert.equal(g.assemblyRadius,5);
  assert.equal(g.referenceHeight,position==='lower'?0:8);
  assert.equal(g.referenceRadius,3);
  assert.match(cutterComment(p,'en'),position==='lower'?/Z3\.0000 \/ LOWER BEARING D6 X 3/:/Z8\.0000 \/ UPPER BEARING D6 X 3/);
  assert.match(cutterComment(p,'pt'),/PESCOCO D4 X 5/);
  assert.equal(g.offset(2),0);
  assert.deepEqual(g.sections[0],[0,5]);
  const rings=specialMillSections(p);
  assert.deepEqual(rings.slice(0,3),position==='lower'?[[0,3],[3,3],[3,5]]:[[0,5],[2,5],[2,2]]);
  assert.deepEqual(rings.slice(-4),[[11,2],[16,2],[16,3],[25,3]]);
  if(position==='upper')assert.deepEqual(rings.slice(-6,-4),[[8,3],[11,3]]);
  const restored=JSON.parse(JSON.stringify(validateLibraryTool(p)));
  assert.deepEqual(restored.formProfile,p.formProfile);
  assert.notEqual(restored.formProfile.neck,p.formProfile.neck);
  assert.deepEqual(formProfileFromTool(restored),p.formProfile);
 }
 const smooth={reference:'bearing',points:[{r:1,z:0},{r:2,z:2}],bearing};
 const f=formMillProfile(smooth);
 assert.equal(f.lateral,true);assert.equal(f.undercut,false);
 assert.equal(f.assemblyRadius,3);assert.equal(f.radius,2);
});

test('lateral forms fail closed on incomplete mounts, hidden or reversing edges and invalid components',()=>{
 for(const patch of [{reach:15.9},{reach:null},{shankDiameter:0},{shankDiameter:undefined},{flute:11},{diameter:6}]){
  assert.throws(()=>validateTaper({...mounted,...patch}));
  assert.throws(()=>validateLibraryTool({...mounted,...patch}));
 }
 for(const patch of [{allowUndercut:undefined},{allowUndercut:'true'},{neck:{diameter:13,height:1}},
  {neck:{diameter:2,height:0}},{bearing:{...bearing,height:0}},{bearing:{...bearing,diameter:NaN}},
  {bearing:{...bearing,position:'side'}},{bearing:null},{bearing:undefined},
  {points:[{r:5,z:0},{r:2,z:0},{r:2,z:4}]},
  {points:[{r:0,z:0},{r:4,z:2}]},{points:[{r:5,z:0},{r:2,z:0},{r:3,z:0},{r:3,z:1}]},
  {points:[{r:1,z:0,bulge:-1},{r:1,z:2}]},{points:[{r:2,z:0,bulge:1},{r:5,z:1}]}])
  assert.throws(()=>normalizeFormProfile({...mounted.formProfile,...patch}));
});

test('DXF topology keeps shoulders and reversed circular segments without sorting by radius',()=>{
 const dxf=items=>[0,'SECTION',2,'ENTITIES',...items,0,'ENDSEC',0,'EOF',''].join('\n');
 const line=(x,y,X,Y)=>[0,'LINE',10,x,20,y,11,X,21,Y];
 const shape=dxf([...line(2,18,2,15),0,'ARC',10,2,20,13,40,2,50,0,51,90,...line(4,13,4,12),...line(4,12,5,12),...line(5,12,5,10)]);
 const imported=importFormDxf(shape,'mm',true);
 const f=formMillProfile(imported);
 assert.equal(f.undercut,true);
 assert.equal(f.radius,5);assert.equal(f.height,8);
 assert.deepEqual(f.axialIntervalsAtRadius(4.5),[[0,2]]);
 close(f.radiusAtHeight(4),2+Math.sqrt(3));
 assert.throws(()=>importFormDxf(shape,'mm'));
 assert.throws(()=>importFormDxf(dxf([...line(1,0,2,2),...line(2,2,3,3),...line(2,2,1,4)]),'mm',true));
 assert.throws(()=>importFormDxf(dxf([...line(1,0,2,2),...line(2,2,5,1),...line(5,1,5,6)]),'mm',true));
});

test('assembly controls and lateral safety diagnostics are localized in all interface languages',()=>{
 for(const key of ['Permitir reentrâncias','Rolamento superior','Rolamento inferior','Pescoço sem corte',
   'O arco não pode voltar em Z nem cruzar o eixo da fresa.',
   'O comprimento livre deve cobrir o corte, o pescoço e o rolamento.',
   'Use uma linha reta aberta com entrada pela borda do bloco e uma única passagem em Z.',
   'O rolamento, o pescoço ou a haste atingiria o bloco. Use uma borda externa com folga ou reduza a profundidade.',
   'Saída lateral da fresa não comprovada. Recalcule o percurso antes de exportar.']){
  assert.equal(translateText(key,'pt'),key);
  for(const language of ['en','es','de','it','fr','ru']){
   for(const prefix of ['','Não foi possível calcular: ']){
    const message=translateText(prefix+key,language);
    assert.ok(!message.includes(key),language+' '+message);
    assert.ok(message.endsWith(translateText(key,language)),language+' '+message);
   }
  }
 }
});
