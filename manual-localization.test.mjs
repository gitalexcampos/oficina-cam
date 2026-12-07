import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {renderManual} from './build-manual.mjs';
import {manualDiagrams} from './manual-diagrams.mjs';
import {diagramTranslations as enDiagrams} from './manual-en-diagrams.mjs';
import {diagramTranslations as esDiagrams} from './manual-es-diagrams.mjs';
import {CAM_HELP,CAM_COMMAND_HELP,CAM_TAB_HELP} from './dist/help-content.js';
import {translateText} from './dist/i18n.js';

const root=path.dirname(fileURLToPath(import.meta.url));
const languages=['pt','en','es'];
const built=Object.fromEntries(languages.map(language=>[language,renderManual(language)]));
const collect=(source,pattern)=>[...source.matchAll(pattern)].map(match=>match[1]);
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const plain=html=>html.replace(/<[^>]*>/g,'').replaceAll('&amp;','&').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&quot;','"');
const anchors=html=>collect(html,/\bid="([^"]+)"/g).sort();
const articles=html=>[...html.matchAll(/<article\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)];
const expectedShell={
 pt:['Manual do Oficina CAM','Pular para o conteúdo','Encontrar no manual','Nesta página','Referência de campos e comandos'],
 en:['Oficina CAM manual','Skip to content','Find in the manual','On this page','Fields and commands reference'],
 es:['Manual de Oficina CAM','Saltar al contenido','Encontrar en el manual','En esta página','Referencia de campos y comandos']
};
const operationTitles={
 en:['Face Milling','Layer Roughing','3D Adaptive Clearing','Flat Finishing','2D Contour','3D Parallel'],
 es:['Planeado','Desbaste por capas','Desbaste adaptativo 3D','Acabado plano','Contorno 2D','Paralelo 3D']
};
const modelWorkflow={
 pt:['Importar STL → Do SolidCraft','Do computador','Configurar STL','mesmo painel','Orientar peça','Exportar STL','Somente a aba de projeto ativa no CAM sincroniza','Nomes iguais não bastam','Do corpo CAD ao projeto CAM','A versão web não oferece esse integrador'],
 en:['Import STL → From SolidCraft','From computer','Configure STL','same panel','Orient part','Export STL','Only the active CAM project tab synchronizes','Matching names are insufficient','From CAD body to CAM project','The web version has no connector'],
 es:['Importar STL → De SolidCraft','Del equipo','Configurar STL','mismo panel','Orientar pieza','Exportar STL','Solo se sincroniza la pestaña de proyecto activa en CAM','Los nombres iguales no bastan','Del cuerpo CAD al proyecto CAM','La versión web no ofrece este integrador']
};

for(const language of languages){
 const {html,chapters,diagrams,fields}=built[language];
 assert.match(html,new RegExp('<html lang="'+(language==='pt'?'pt-BR':language)+'">'));
 assert.equal(chapters.length,23,language+': complete manual, including generated field reference');
 assert.deepEqual(chapters.map(chapter=>chapter.id),built.pt.chapters.map(chapter=>chapter.id));
 assert.deepEqual(anchors(html),anchors(built.pt.html),language+': all chapter, field and SVG deep links remain compatible');
 assert.equal(fields,built.pt.fields);assert.ok(fields>=180);
 assert.deepEqual(diagrams,built.pt.diagrams);assert.equal(diagrams.length,12);
 const model=articles(html).find(([,id])=>id==='modelo')?.[2];assert.ok(model);
 for(const text of modelWorkflow[language])assert.ok(model.includes(text),language+': model source workflow: '+text);
 for(const id of ['modelo-solidcraft','modelo-solidcraft-conectar','modelo-solidcraft-sincronizar','modelo-solidcraft-reconectar'])assert.ok(model.includes('id="'+id+'"'),language+': dedicated SolidCraft section '+id);
 assert.ok(model.includes('aria-labelledby="modelo-solidcraft-fluxo-title"'),language+': accessible embedded SolidCraft diagram');
 assert.doesNotMatch(model,/<strong>SolidCraft<\/strong> (?:na barra superior|button in the desktop toolbar|de la barra superior)/,'no obsolete dedicated header button instructions');
 assert.equal((html.match(/data:image\/jpeg;base64,/g)||[]).length,2,'both screenshots work offline');
 assert.doesNotMatch(html,/\{\{(?:diagram|screenshot):/);
 assert.doesNotMatch(html,/<script[^>]+src=|<link[^>]+rel="stylesheet"/,'manual remains standalone');
 for(const [,source] of html.matchAll(/<img[^>]*\bsrc="([^"]+)"/g))assert.ok(source.startsWith('data:'));
 for(const text of expectedShell[language])assert.ok(html.includes(text),language+': translated manual chrome: '+text);
 assert.match(html,new RegExp('<option value="'+language+'" selected>'),'manual language selector matches document');
 const known=new Set(anchors(html));
 for(const id of collect(html,/href="#([^"]+)"/g))assert.ok(known.has(id),language+': valid internal link #'+id);
 for(const entry of Object.values({...CAM_COMMAND_HELP,...CAM_TAB_HELP,...CAM_HELP})){
  assert.ok(html.includes(escape(translateText(entry.title,language))),language+': field title '+entry.title);
  assert.ok(html.includes(escape(translateText(entry.text,language))),language+': complete help text '+entry.title);
 }
 const translated=articles(html),sourceArticles=articles(built.pt.html);
 for(let index=0;index<22;index++){
  assert.equal(translated[index][1],sourceArticles[index][1]);
  assert.ok(translated[index][2].length>sourceArticles[index][2].length*.65,language+': no summarized chapter '+translated[index][1]);
 }
 if(language!=='pt'){
  for(const text of expectedShell.pt)assert.ok(!html.includes(text),language+': no Portuguese shell text: '+text);
  for(const title of operationTitles[language])assert.ok(chapters.some(chapter=>chapter.title===title),language+': strategy '+title);
  const dictionary=language==='en'?enDiagrams:esDiagrams;
  for(const id of diagrams){
   const figure=[...html.matchAll(/<figure\b[^>]*>[\s\S]*?<\/figure>/g)].map(match=>match[0]).find(value=>value.includes('aria-labelledby="'+id+'-svg-title'));
   assert.ok(figure,language+': SVG figure '+id);
   for(const label of collect(manualDiagrams[id],/<(?:text|title|desc)\b[^>]*>([^<]*)<\/(?:text|title|desc)>/g)){
    assert.ok(Object.hasOwn(dictionary,label),language+': SVG translation exists: '+label);
    assert.ok(figure.includes(dictionary[label]),language+': SVG translation rendered: '+label);
   }
  }
 }
}

// Execute the emitted script, rather than only checking its syntax. This small
// DOM keeps routing, chapter selection, search and language-change events real.
function runNavigation(language){
 const html=built[language].html,script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];assert.ok(script);
 const nodes=new Map(),windowEvents=new Map();
 function node(id=''){
  const listeners=new Map(),attributes=new Map(),classes=new Set();
  const value={id,listeners,attributes,children:[],dataset:{},hidden:false,value:'',textContent:'',
   addEventListener(type,handler){listeners.set(type,handler);},
   setAttribute(key,text){attributes.set(key,text);},removeAttribute(key){attributes.delete(key);},getAttribute(key){return attributes.get(key);},
   append(...children){this.children.push(...children);},replaceChildren(...children){this.children=children;},
   focus(){this.focused=true;},scrollIntoView(){this.scrolled=true;},
   querySelectorAll(){return [];},closest(){return null;},
   classList:{remove(key){classes.delete(key);},toggle(key){if(classes.has(key)){classes.delete(key);return false;}classes.add(key);return true;}}
  };if(id)nodes.set(id,value);return value;
 }
 const all=articles(html).map(([,id,body])=>{
  const article=node(id),headings=[...body.matchAll(/<(h[123])\b([^>]*)>([\s\S]*?)<\/\1>/g)].map(([,tag,attrs,text])=>{
   const heading=node(attrs.match(/\bid="([^"]+)"/)?.[1]||'');heading.tagName=tag.toUpperCase();heading.textContent=plain(text);heading.closest=()=>article;heading.nextElementSibling=null;return heading;
  });
  article.textContent=plain(body);article.closest=()=>article;
  article.querySelector=selector=>selector==='h1'?headings.find(heading=>heading.tagName==='H1'):null;
  article.querySelectorAll=selector=>selector==='h2'?headings.filter(heading=>heading.tagName==='H2'):selector==='h1,h2,h3'?headings:[];
  return article;
 });
 const nav=all.map(article=>{const link=node();link.dataset.chapter=article.id;return link;});
 for(const id of ['manual-language','manual-nav','menu-toggle','chapter-toc','search-panel','manual-search','search-results','search-status','open-search','close-search','print-manual','main-content'])node(id);
 const location={hash:'#paralelo-3d-passadas',href:''};
 // A real anchor from this chapter avoids depending on translated section names.
 const section=all.find(article=>article.id==='paralelo-3d').querySelectorAll('h2')[0];location.hash='#'+section.id;
 const document={title:'',getElementById:id=>nodes.get(id)||null,querySelectorAll:selector=>selector==='.article'?all:selector==='.sidebar a[data-chapter]'?nav:[],createElement:()=>node(),addEventListener(){}};
 let printed=0;
 const window={addEventListener:(type,handler)=>windowEvents.set(type,handler),scrollTo(){},print(){printed++;}};
 new vm.Script(script,{filename:'manual-'+language+'-navigation.js'}).runInNewContext({document,window,location});
 assert.equal(all.filter(article=>!article.hidden).length,1);assert.equal(all.find(article=>!article.hidden).id,'paralelo-3d');
 assert.ok(section.scrolled);assert.ok(document.title.includes(expectedShell[language][0]));
 assert.equal(nav.find(link=>link.dataset.chapter==='paralelo-3d').attributes.get('aria-current'),'page');
 nodes.get('open-search').listeners.get('click')();assert.equal(nodes.get('search-panel').hidden,false);
 const query=built[language].chapters.find(chapter=>chapter.id==='maquinas').title;
 nodes.get('manual-search').value=query;nodes.get('manual-search').listeners.get('input')();
 assert.ok(nodes.get('search-results').children.some(item=>item.children[0].href==='#maquinas'),'machine chapter found in the current language');
 nodes.get('print-manual').listeners.get('click')();assert.equal(printed,1);
 for(const hash of ['#adaptativo-3d','#campo-feed','#bloco-origem','#se%C3%A7%C3%A3o']){
  location.hash=hash;
  for(const target of languages){const picker=nodes.get('manual-language');picker.value=target;picker.listeners.get('change')();assert.equal(location.href,(target==='pt'?'manual.html':'manual-'+target+'.html')+hash,'language switch preserves the original deep-link hash');}
 }
 location.hash='#inicio';windowEvents.get('hashchange')();assert.equal(all.find(article=>!article.hidden).id,'inicio');
}
for(const language of languages)runNavigation(language);

// Exercise the public CLI used by Pages. No generated artifacts enter the source tree.
const tempBase=fs.realpathSync(os.tmpdir()),output=fs.mkdtempSync(path.join(tempBase,'oficina-manual-languages-'));
try{
 const command=spawnSync(process.execPath,['build-manual.mjs',output],{cwd:root,encoding:'utf8'});
 assert.equal(command.status,0,command.stderr||command.stdout);
 assert.deepEqual(fs.readdirSync(output).sort(),['manual-en.html','manual-es.html','manual.html']);
 for(const language of languages){const name=language==='pt'?'manual.html':'manual-'+language+'.html';assert.equal(fs.readFileSync(path.join(output,name),'utf8'),built[language].html,'CLI and rendered '+language+' manual match');}
}finally{
 const relative=path.relative(tempBase,path.resolve(output));
 assert.ok(relative.startsWith('oficina-manual-languages-')&&!relative.includes(path.sep)&&!path.isAbsolute(relative));
 fs.rmSync(output,{recursive:true,force:true});
}
assert.throws(()=>renderManual('de'),/Unsupported manual language/);
console.log('PASS: PT/EN/ES complete standalone manual builds, 23 chapters, all help fields and SVG labels, matching anchors, localized chrome, executable navigation/search and language switches preserving deep links.');
