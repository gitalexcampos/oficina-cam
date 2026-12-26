import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderManual} from '../../../scripts/build/build-manual.mjs';
import {fanucSteps} from '../../../docs/manual/shared/post-fanuc.mjs';
import {genericProfile,parseProfile,changeProfileOption,validateProfile} from '../../../src/postprocessors/custom-profiles.js';
import {previewCustom} from '../../../src/postprocessors/custom-program.js';
import {postProcessors} from '../../../src/postprocessors/post-processors.js';
import {nativeRetractMethods} from '../../../src/postprocessors/safe-retract.js';
import {cpsEditorText} from '../../../src/postprocessors/cps-editor.js';
import {postEditorChapter} from '../../../docs/manual/shared/post-editor.mjs';
import {retractText} from '../../../src/i18n/retract-text.js';

const example=name=>readFileSync(new URL('../../../examples/postprocessors/'+name+'.ofpost',import.meta.url),'utf8');
const fanuc=parseProfile(example('fanuc-0i-mf-plus'));
const {html,chapters}=renderManual();
const article=id=>html.split('<article class="article" id="'+id+'"')[1].split('</article>')[0];

test('the walkthrough reproduces the reference from New, including the two-tool preview',()=>{
 const page=article('pos-fanuc');
 let draft=genericProfile();
 for(const [tab,fields] of fanucSteps){
  assert.ok(page.includes('id="pos-fanuc-'+tab+'"'));
  for(const token of fields.split(' ')){
   const key=token.replace(/^[@?]/,''),row=page.split('data-field="'+token+'">')[1]?.split('</tr>')[0];
   assert.ok(row,token);
   if(!row.includes('<strong>Preencher</strong>'))continue;
   if(token.startsWith('@')){
    const command=row.match(/<code>([^<]+)<\/code>/)[1];
    draft.templates[key]=command;
   }else draft=changeProfileOption(draft,key,fanuc[key]);
  }
 }
 assert.deepEqual(validateProfile(draft),fanuc);
 for(const [key,kind] of [['linear','linear'],['arcs','arcs'],['toolmode','tools'],['origins','origins'],['programend','tools']]){
  const excerpt=page.split('id="pos-fanuc-amostra-'+key+'"')[1].match(/<pre><code>([^<]+)<\/code>/)[1];
  assert.ok(previewCustom(draft,kind).includes(excerpt));
 }
 assert.match(page,/G49\n\(T2 Finish G54\)\nT2 M06[\s\S]*G00 G43 H2 Z5\.000/);
 for(const name of ['fanuc-0i-mf-plus','sinumerik-828d']){
  const link='download="'+name+'.ofpost" href="data:application/json;base64,'+Buffer.from(example(name)).toString('base64')+'"';
  assert.ok(article('pos-processadores').includes(link),name);
 }
});

test('two independent matrices cover every native post and distinguish command and operation support',()=>{
 const ids=['pos-processadores','pos-fanuc','pos-codigos','pos-operacoes'];
 assert.deepEqual(chapters.filter(c=>c.group==='Pós-processadores').map(c=>c.id),ids);
 const features=new Map();
 for(const id of ids.slice(2)){
  const page=article(id);
  assert.match(page,/data-post-filter/);
  assert.equal((page.match(/class="post-matrix"/g)||[]).length,1);
  for(const [,feature,row] of page.matchAll(/<tr data-feature="([^"]+)">([\s\S]*?)<\/tr>/g)){
   const cells=new Map([...row.matchAll(/<td data-controller="([^"]+)"[^>]*>[\s\S]*?class="post-(ok|maybe|no)"/g)].map(([,key,state])=>[key,state]));
   assert.deepEqual([...cells.keys()].sort(),postProcessors.map(p=>p.id).sort());
   features.set(id+'/'+feature,cells);
  }
 }
 for(const p of postProcessors){
  const code=k=>features.get('pos-codigos/'+k).get(p.id);
  const op=k=>features.get('pos-operacoes/'+k).get(p.id);
  assert.equal(code('noCycle'),'no');
  for(const mode of ['G53','G28'])assert.equal(code(mode.toLowerCase()),nativeRetractMethods(p.id).includes(mode)?'maybe':'no');
  assert.equal(op('peck'),'ok');
  assert.equal(code('g93'),p.inverseTime?'maybe':'no');
  assert.equal(op('indexed'),p.indexed?'maybe':'no');
  assert.equal(op('tap'),p.id==='linuxcnc'?'maybe':'no');
  assert.equal(op('dovetail'),p.id==='estlcam'?'maybe':p.id==='masso'?'no':'ok');
  for(const feature of ['undercut','form'])assert.equal(op(feature),p.id==='estlcam'?'maybe':p.id==='masso'?'no':'ok');
  if(p.id==='estlcam'){
   for(const feature of ['change','coolant','output2','rpmPause','exit'])assert.equal(code(feature),'maybe');
   for(const feature of ['manual','vertical','center','g61','g4','length','wcs'])assert.equal(code(feature),'no');
   assert.equal(code('helix'),'ok');
   assert.equal(op('male'),'maybe');
   for(const feature of ['bore','thread','screwSeat'])assert.equal(op(feature),'ok');
  }
  assert.equal(code('drill'),p.id==='masso'?'maybe':'no');
 }
});

test('CPS import, reference table and safe return instructions use the active UI language',()=>{
 for(const lang of ['pt','en','es','de','it','fr','tr','pl']){
  const {html}=postEditorChapter(lang),c=cpsEditorText(lang);
  for(const id of ['pos-editor-cps','pos-editor-cps-xyz','pos-editor-retracoes']){
   assert.ok(html.includes('href="#'+id+'"')&&html.includes('<h2 id="'+id+'">'),lang+' '+id);
  }
  for(const term of ['QuickJS','512 Ki','44253','M98 P123','G2/G3','I/J',c('dialect'),c('run'),c('review'),c('original'),
    c('estPause'),c('liveReturn'),retractText('title',lang),retractText('unmeasured',lang)])assert.ok(html.includes(term),lang+' '+term);
  const table=html.split('id="pos-editor-cps-xyz">')[1].split('</table>')[0];
  for(const [name,method,limit,mist] of [['Estlcam',null,180,false],['GRBL','G28',180,false],['UCCNC','G53',90,true],['Mach3Mill','G53',180,true]]){
   const row=table.split('<th scope="row">'+name+'</th>')[1].split('</tr>')[0];
   assert.equal(row.includes('(M7)'),mist);
   assert.ok(row.includes('(M8)')&&row.includes('≤ '+limit+'°')&&row.includes(retractText('clearance',lang)));
   for(const word of ['G28','G53'])assert.equal(row.includes(word),word===method);
  }
 }
});
