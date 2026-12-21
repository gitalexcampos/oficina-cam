import assert from 'node:assert/strict';
import {workflowChapters as sourceWorkflow} from '../../../docs/manual/pt/workflow.mjs';
import {operationChapters as sourceOperations} from '../../../docs/manual/pt/operations.mjs';
import {toolChapters as sourceTools} from '../../../docs/manual/pt/tools.mjs';
import {workflowChapters} from '../../../docs/manual/es/workflow.mjs';
import {operationChapters} from '../../../docs/manual/es/operations.mjs';
import {toolChapters} from '../../../docs/manual/es/tools.mjs';
import {manualDiagrams} from '../../../docs/manual/pt/diagrams.mjs';
import {diagramTranslations} from '../../../docs/manual/es/diagrams.mjs';

const collect=(html,pattern)=>[...html.matchAll(pattern)].map(match=>match[1]);
let chapters=0,anchors=0,links=0;
for(const [source,translated] of [[sourceWorkflow,workflowChapters],[sourceOperations,operationChapters],[sourceTools,toolChapters]]){
 assert.deepEqual(translated.map(chapter=>chapter.id),source.map(chapter=>chapter.id),'chapter IDs and order remain compatible');
 for(let i=0;i<source.length;i++){
  const a=source[i],b=translated[i];
  for(const key of ['title','group','summary','html'])assert.equal(typeof b[key],'string');
  assert.ok(b.title&&b.group&&b.summary&&b.html);
  assert.notEqual(b.summary,a.summary,'each chapter has a translated summary');
  assert.deepEqual(collect(b.html,/(<\/?[a-z][a-z0-9]*)\b[^>]*>/gi),collect(a.html,/(<\/?[a-z][a-z0-9]*)\b[^>]*>/gi),a.id+': preserve paragraphs, headings, list items and table cells, including the new language paragraph');
  let expectedHtml=a.html;
  if(a.id==='interface'){
   const portugueseBook='href="https://www.oficinacam.com/ebook-pt.html"';
   assert.ok(a.html.includes(portugueseBook),'Portuguese toolbar links to the Portuguese e-book');
   expectedHtml=a.html.replace(portugueseBook,'href="https://www.oficinacam.com/ebook.html"');
  }
  for(const [label,pattern] of [['anchor',/\bid="([^"]+)"/g],['link',/\bhref="([^"]+)"/g],['illustration',/\{\{((?:diagram|screenshot):[^}]+)\}\}/g]])assert.deepEqual(collect(b.html,pattern),collect(expectedHtml,pattern),a.id+': '+label+' references must remain exact');
  assert.ok(b.html.length>a.html.length*.65,a.id+': translated chapter remains complete');
  assert.doesNotMatch(b.html,/<script\b|\bonclick=/i);
  chapters++;anchors+=collect(b.html,/\bid="([^"]+)"/g).length;links+=collect(b.html,/\bhref="([^"]+)"/g).length;
 }
}
assert.equal(chapters,33);assert.ok(toolChapters.some(chapter=>chapter.id==='maquinas'));
const textNodes=new Set(Object.values(manualDiagrams).flatMap(svg=>collect(svg,/<(?:text|title|desc)\b[^>]*>([^<]*)<\/(?:text|title|desc)>/g)));
textNodes.add('Ilustração esquemática. Use a simulação do seu projeto para conferir o percurso calculado.');
for(const value of textNodes){assert.ok(Object.hasOwn(diagramTranslations,value),'missing SVG translation: '+value);assert.ok(typeof diagramTranslations[value]==='string'&&diagramTranslations[value].trim());}
// «Máquina aplicada» is also valid Spanish and must not be treated as Portuguese.
for(const chapter of [...workflowChapters,...operationChapters,...toolChapters])assert.doesNotMatch(chapter.html,/\b(?:sobremetal|ferramentas cadastradas|operação anterior|comprimento livre)\b/i,'untranslated technical paragraph');
assert.match(workflowChapters[0].html,/instalación nueva usa inglés de forma predeterminada/);
assert.match(workflowChapters[0].html,/Mostrar ventana inicial al abrir/);
console.log('PASS: complete Spanish manual; chapter structure, anchors, links and illustrations preserved, including machine documentation, startup preferences and every SVG text node.',{chapters,anchors,links,diagramTexts:textNodes.size});
