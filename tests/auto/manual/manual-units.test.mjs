import assert from 'node:assert/strict';
import {test} from 'node:test';
import {renderManual} from '../../../scripts/build/build-manual.mjs';
import {manualLanguages} from '../../../docs/manual/shared/localization.mjs';
import {displayMeasure,parseMeasure} from '../../../src/ui/units.js';
import {postProcessors,supportsInchOutput} from '../../../src/postprocessors/post-processors.js';

function verifyExamples(guide){
 const rows=[...guide.matchAll(/<tr><th scope="row">(mm|in)<\/th><td><code>([^<]+)<\/code><\/td><td><code>([^<]+)<\/code><\/td><\/tr>/g)];
 assert.equal(rows.length,9);
 for(const [,unit,entry,expected] of rows.slice(0,7)){
  const kind=entry.includes('/min')?'feed':'length';
  const metric=parseMeasure(entry,kind,unit);
  assert.equal(displayMeasure(metric,kind,unit),Number(expected.split(' ')[0].replace(',','.')),entry);
  assert.equal(expected.split(' ')[1],unit+(kind==='feed'?'/min':''));
 }
 for(const [,unit,mode,move] of rows.slice(7)){
  assert.equal(mode,unit==='mm'?'G21 G90 G94':'G20 G90 G94');
  const [,x,y,f]=move.match(/^G1 X([\d.]+) Y([\d.]+) F([\d.]+)$/);
  assert.deepEqual([parseMeasure(x,'length',unit),parseMeasure(y,'length',unit),parseMeasure(f,'feed',unit)],[25.4,12.7,1270]);
 }
}

for(const lang of Object.keys(manualLanguages)){
 test('Manual · '+lang+' · fractional input, NC examples and post capabilities',()=>{
  const {html}=renderManual(lang);
  const chapter=id=>html.split('<article class="article" id="'+id+'"')[1].split('</article>')[0];
  const guide=chapter('unidades');
  if(lang==='en')verifyExamples(guide.split('<details lang="ru">')[1].split('</details>')[0]);
  verifyExamples(guide.replace(/<details lang="ru">[\s\S]*?<\/details>/,''));
  for(const term of ['.ofcam','STL','20 TPI','DDCS 3.1','Estlcam','G93','{unit}','G710 / G700','.cps'])assert.ok(guide.includes(term),term);
  for(const [id,anchor] of Object.entries({projetos:'projeto',modelo:'importacao',ferramentas:'fracoes',gcode:'saida','pos-processadores':'pos'})){
   assert.ok(chapter(id).includes('href="#unidades-'+anchor+'"'),id);
   assert.ok(guide.includes('id="unidades-'+anchor+'"'),anchor);
  }
  const gcode=chapter('gcode').split('id="gcode-interpretacao"')[1].split('</table>')[0];
  assert.match(gcode,/G20[^<]*<\/td>.*?DDCS 3\.1.*?mm\/min/);
  assert.match(gcode,/G21/);
  const matrix=chapter('pos-codigos');
  for(const p of postProcessors){
   const cell=key=>matrix.split('data-feature="'+key+'"')[1].split('</tr>')[0].split('data-controller="'+p.id+'"')[1].split('</td>')[0].match(/class="post-(ok|no|maybe)"/)[1];
   const inch=supportsInchOutput(p);
   assert.equal(cell('inchOutput'),!inch?'no':['estlcam','ddcs31'].includes(p.id)?'maybe':'ok',p.id);
   assert.equal(cell('inch'),!inch||p.id==='estlcam'?'no':p.id==='ddcs31'?'maybe':'ok',p.id);
   assert.equal(cell('inchFeed'),inch&&!['ddcs31','estlcam'].includes(p.id)?'ok':'no',p.id);
  }
 });
}
