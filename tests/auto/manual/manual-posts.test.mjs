import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderManual} from '../../../scripts/build/build-manual.mjs';
import {fanucSteps} from '../../../docs/manual/shared/post-fanuc.mjs';
import {genericProfile,parseProfile,changeProfileOption,validateProfile} from '../../../src/postprocessors/custom-profiles.js';
import {previewCustom} from '../../../src/postprocessors/custom-program.js';
import {postProcessors} from '../../../src/postprocessors/post-processors.js';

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
  assert.equal(op('peck'),'ok');
  assert.equal(code('g93'),p.inverseTime?'maybe':'no');
  assert.equal(op('indexed'),p.indexed?'maybe':'no');
  assert.equal(op('tap'),p.id==='linuxcnc'?'maybe':'no');
  assert.equal(op('dovetail'),p.id==='estlcam'?'maybe':p.id==='masso'?'no':'ok');
  assert.equal(op('undercut'),['estlcam','masso'].includes(p.id)?'no':'ok');
  assert.equal(code('drill'),p.id==='masso'?'maybe':'no');
 }
});
