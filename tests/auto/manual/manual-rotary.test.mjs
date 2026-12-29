import {manualText} from '../../../scripts/build/build-manual.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {renderManual} from '../../../scripts/build/build-manual.mjs';
import {rotaryEditions,rotaryGroups} from '../../../docs/manual/shared/rotary.mjs';
import {manualLanguages} from '../../../docs/manual/shared/localization.mjs';
import {postProcessors} from '../../../src/postprocessors/post-processors.js';
import {readDXF,prepareDXFDrawing,dxfPaths,dxfStockModel} from '../../../src/importers/dxf.js';
import {generate,rotateModel} from '../../../src/cam/engine.js';
import {requiresToolChange} from '../../../src/postprocessors/program.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {createCylindricalProgram} from '../../../src/cam/rotary/rotary-trace-plan.js';
import {rotaryDemoModel,indexedDefaults,createIndexedGeometry,sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import * as guards from '../../../src/cam/rotary/rotary-guards.js';
import * as collisions from '../../../src/cam/rotary/rotary-collisions.js';

// Check the numbers taught in the G54 exercise against both planners.
const handle=rotaryDemoModel(), length=124;
assert.deepEqual(handle.size,[80,36,36]);
const stock={...indexedDefaults(handle),length};
assert.equal(sweptRadius(stock).toFixed(2),'25.46');
const indexed=createIndexedGeometry(handle,[0,0,0],stock,rotateModel);
for(const angle of [0,90,180,270]){
 const {setup}=indexed.pose(angle);
 assert.equal(setup.originX,40);
 assert.equal(setup.marginX,22);
 assert.equal(setup.originX+setup.marginX,62);
 assert.ok(Math.abs(setup.originY-18)<1e-6&&Math.abs(setup.originZValue+18)<1e-6);
}
const cylinderTrace={diameter:36,length,offsetX:0,angle:0,reverse:false,clearance:3};
const drawing=fs.readFileSync(new URL('../../fixtures/trace.dxf',import.meta.url),'utf8');
const model=dxfStockModel(prepareDXFDrawing(readDXF(drawing),{unit:'mm',thickness:3,name:'trace.dxf'}));
const result=generate(model,{
 operation:'trace',areaMode:'dxf-profile',dxfProfileIds:dxfPaths(model.dxf).map(path=>path.id),
 tool:'vbit',vAngle:60,diameter:6,tipDiameter:0,flute:6,reach:12,shankDiameter:6,
 feed:800,plunge:140,rpm:12000,step:1,depth:.5,safe:6,top:1,resolution:.2,marginX:0,marginY:0,
 bottomMargin:0,originRef:'model',originZ:'stock-top',originPoint:0,allowance:0,direction:'x',
 limitTopRef:'stock-top',limitBottomRef:'stock-bottom',cylinderTrace
});
const rotaryA={side:'x-',minAngle:-360,maxAngle:360,maxFeed:300,acceleration:60};
const program=createCylindricalProgram([{result,toolNumber:7,name:'Manual'}],
 {...defaultMachineProfile(),rotaryA},{...guards,...collisions,sweptRadius},
 {requiresToolChange,cutterProfile,createFixtureCollisionQuery});
const cuts=program.moves.filter(m=>m.kind==='cut');
assert.ok(cuts.length&&cuts.every(m=>m.a[2]===17.5&&m.b[2]===17.5));
assert.ok([...program.lines()].some(line=>line.includes('Z17.500')));
assert.ok(program.safeZ>20);

const ids=['quatro-eixos','zeramento-a','indexado','rotativo'];
const structure=s=>s.match(/<\/?[a-z0-9]+|(?:href|id)="[^"]+"|\{\{[^}]+\}\}/gi);
const answers={tr:['Evet','Hayır'],pl:['Tak','Nie'],pt:['Sim','Não'],en:['Yes','No'],es:['Sí','No'],de:['Ja','Nein'],it:['Sì','No'],fr:['Oui','Non']};
for(const lang of Object.keys(manualLanguages)){
 const chapters=rotaryEditions[lang];
 assert.deepEqual(chapters.map(c=>c.id),ids);
 chapters.forEach((c,i)=>assert.deepEqual(structure(c.html),structure(rotaryEditions.en[i].html),lang+' '+c.id));
 const {html,chapters:built}=renderManual(lang);
 assert.deepEqual(built.filter(c=>c.group===rotaryGroups[lang]).map(c=>c.id),ids);
 assert.ok(html.includes('<p class="nav-label">'+rotaryGroups[lang]+'</p>'));
 const article=id=>html.split('<article class="article" id="'+id+'"')[1].split('</article>')[0];
 assert.ok(article('inicio').includes('href="#zeramento-a"'));
 assert.ok(article('bloco-origem').includes('id="bloco-multimodelo"'));
 assert.ok(article('simulacao').includes('id="simulacao-seguranca"'));
 const zero=article('zeramento-a');
 const axes=article('quatro-eixos');
 for(const value of ['id="quatro-orientacao"','0.98.0','A ∥ X','B ∥ Y','X0 Z0','−X → +Z','Y / Z / B','DDCS 3.1','.ofpost','.cps']){
  assert.ok(axes.includes(value),lang+' mounting '+value);
 }
 for(const page of ['maquinas','gcode','pos-processadores','indexado','zeramento-a','rotativo']){
  assert.ok(article(page).includes('href="#quatro-orientacao"'),lang+' mounting note '+page);
 }
 for(const value of ['B0','Y−62','Y+62','X0 Z0'])assert.ok(zero.includes(value),lang+' B datum '+value);
 for(const value of ['G54','A0','X−62','X+62','Y0 Z0','Z+18','Z+20',lang==='en'?'Z+17.5':'Z+17,5','datum-end-title','datum-side-title']){
  assert.ok(zero.includes(value),lang+' datum '+value);
 }
 for(const key of ['trace','relevo','desbaste','acabamento','regioes','saida'])assert.ok(article('rotativo').includes('id="rotativo-'+key+'"'));
 const post=article('gcode');
 assert.ok(post.includes('id="gcode-idioma"')&&post.includes('id="gcode-trocas-opcoes"'));
 const [yes,no]=answers[lang];
 for(const profile of postProcessors){
  const row=post.split('<tr><td>'+profile.name+'</td>')[1]?.split('</tr>')[0];
  assert.ok(row,lang+' '+profile.name);
  const values=[...row.matchAll(/<td>(.*?)<\/td>/g)].map(m=>manualText(m[1]));
  assert.deepEqual(values.slice(0,4),['.'+profile.extension,yes,profile.indexed?yes:no,profile.inverseTime?yes:no],lang+' '+profile.name);
 }
}
console.log('PASS: rotary manual geometry, cylinder G-code, all language editions and all controller profiles.');
