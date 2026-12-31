import {machineGuide} from '../../docs/manual/shared/machine-simulation.mjs';
import {inspectionNote} from '../../docs/manual/shared/collision-inspection.mjs';
import {aiWorkspace,aiCaptions} from '../../docs/manual/shared/ai-workspace.mjs';
import {setupSheetGuide} from '../../docs/manual/shared/setup-sheet.mjs';
import {mcpDraftGuide} from '../../docs/manual/shared/mcp-drafts.mjs';
import {unitChapter,unitNote} from '../../docs/manual/shared/units.mjs';
import {chamferGuide} from '../../docs/manual/shared/chamfer.mjs';
import {rotaryMounting,rotaryMountingNote} from '../../docs/manual/shared/rotary-axis.mjs';
import {fieldGuide,procedures} from '../../docs/manual/shared/field-guides.mjs';
import {postEditorChapter} from '../../docs/manual/shared/post-editor.mjs';
import {postTables,postGroup} from '../../docs/manual/shared/post-compatibility.mjs';
import {fanucChapter} from '../../docs/manual/shared/post-fanuc.mjs';
import {rotaryEditions,rotaryGroups,rotaryDatum} from '../../docs/manual/shared/rotary.mjs';
import {newsChapters} from '../../docs/manual/shared/news.mjs';
import {pictureCaptions,zoomLabels} from '../../docs/manual/shared/pictures.mjs';
import {linkingSections} from '../../docs/manual/shared/linking.mjs';
import {linkingCaptions,linkingCopy} from '../../docs/manual/shared/linking-copy.mjs';
import {additionalEditions,manualLanguages} from '../../docs/manual/shared/localization.mjs';
import {workflowChapters as enWorkflow} from '../../docs/manual/en/workflow.mjs';
import {operationChapters as enOperations} from '../../docs/manual/en/operations.mjs';
import {toolChapters as enTools} from '../../docs/manual/en/tools.mjs';
import {workflowChapters as esWorkflow} from '../../docs/manual/es/workflow.mjs';
import {operationChapters as esOperations} from '../../docs/manual/es/operations.mjs';
import {toolChapters as esTools} from '../../docs/manual/es/tools.mjs';
import {diagramTranslations as enDiagrams} from '../../docs/manual/en/diagrams.mjs';
import {diagramTranslations as esDiagrams} from '../../docs/manual/es/diagrams.mjs';
import {translateText} from '../../src/i18n/i18n.js';
import {localizeManualText,manualLanguageControls,manualLanguageScript} from '../../docs/manual/shared/localization.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {workflowChapters} from '../../docs/manual/pt/workflow.mjs';
import {operationChapters} from '../../docs/manual/pt/operations.mjs';
import {toolChapters} from '../../docs/manual/pt/tools.mjs';
import {manualFigure,manualDiagrams} from '../../docs/manual/pt/diagrams.mjs';
import {manualStyles,manualScript} from '../../docs/manual/shared/ui.mjs';
import {CAM_HELP,CAM_COMMAND_HELP,CAM_TAB_HELP} from '../../src/ui/help-content.js';
import {BRAND_ICON_DATA_URI} from '../../src/app/brand.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const postExample=name=>fs.readFileSync(path.join(root,'examples/postprocessors',name+'.ofpost'));
const fanuc=postExample('fanuc-0i-mf-plus'),siemens=postExample('sinumerik-828d');
const adtech=postExample('adtech-4646'),szgh=postExample('szgh-1000');
const exampleDXF=fs.readFileSync(path.join(root,'docs/manual/examples','Rosette.dxf')).toString('base64');
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const referenceEntries=(language='pt')=>{
 const seen=new Set();return Object.entries({...CAM_COMMAND_HELP,...CAM_TAB_HELP,...CAM_HELP}).filter(([,help])=>{const key=help.title+'|'+help.text;if(seen.has(key))return false;seen.add(key);return true;}).map(([key,help])=>[key,{...help,title:translateText(help.title,language),text:translateText(help.text,language)}]).sort((a,b)=>a[1].title.localeCompare(b[1].title,language));
};
// Extract text from generated inline markup only. Consumers still escape it for HTML.
export function manualText(fragment){
 let result='';
 for(const match of fragment.matchAll(/<[^>]*>|([^<]+)/g))if(match[1])result+=match[1];
 return result;
}
function referenceChapter(language,chapters){
 const labels=new Map(chapters.map(chapter=>[chapter.id,chapter.title]));
 for(const chapter of chapters){
  for(const [,id,heading] of chapter.html.matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g)){
   labels.set(id,manualText(heading));
  }
 }
 const list=referenceEntries(language).map(([key,item])=>{
  const guide=fieldGuide(key,language),target=guide?.target??procedures[key];
  if(target&&!labels.has(target))throw Error('Missing manual procedure: '+target);
  const link=target?'<a href="#'+target+'">'+escape(labels.get(target))+' →</a>':'';
  return '<section><h3 id="campo-'+escape(key)+'">'+escape(item.title)+'</h3><p>'+escape(guide?.text??item.text)+'</p>'+link+'</section>';
 }).join('');
 return {id:'referencia-campos',title:'Referência de campos e comandos',group:'Consulta',summary:'Um índice alfabético das explicações presentes no aplicativo. Use a busca para localizar um campo pelo nome.',html:`<p>Os capítulos anteriores explicam os procedimentos e os exemplos. Esta referência reúne as descrições dos controles do aplicativo para uma consulta pontual.</p><h2 id="referencia-campos-lista">Índice alfabético</h2><div class="reference-list">${list}</div>`};
}
const order=['inicio','novidades','interface','projetos','unidades','modelo','preparacao-imagens','bloco-origem','fixadores','operacoes','geometria','alturas','ferramentas','presets','maquinas','faceamento','desbaste-2d','adaptativo-2d','contorno-externo','adaptativo-3d','paralelo-3d','contorno-3d-z','crista-constante','furacao','entalhe-v','gravacao-linha','photo-vcarve','quatro-eixos','zeramento-a','indexado','rotativo','simulacao','gcode','pos-processadores','pos-fanuc','pos-codigos','pos-operacoes','solidcraft-desktop','mcp-desktop','solucao-problemas','instalacao','glossario','desbaste-camadas','referencia-campos'];
const groups={novidades:'Comece aqui','preparacao-imagens':'Preparação',inicio:'Comece aqui','desbaste-camadas':'Consulta',interface:'Comece aqui',projetos:'Preparação',unidades:'Preparação',modelo:'Preparação','bloco-origem':'Preparação',fixadores:'Preparação',operacoes:'Programação',geometria:'Programação',alturas:'Programação',ferramentas:'Bibliotecas',presets:'Bibliotecas',maquinas:'Bibliotecas',simulacao:'Conferir e executar',gcode:'Conferir e executar','solucao-problemas':'Consulta','solidcraft-desktop':'Integração','mcp-desktop':'Integração',instalacao:'Consulta',glossario:'Consulta','referencia-campos':'Consulta'};
export function renderManual(language='pt'){
 if(!Object.hasOwn(manualLanguages,language))throw Error('Unsupported manual language');
 const edition=additionalEditions[language];
 const localizedChapters=language==='en'?[...enWorkflow,...enOperations,...enTools]:language==='es'?[...esWorkflow,...esOperations,...esTools]:[...workflowChapters,...operationChapters,...toolChapters];
 const version=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')).version.replace(/\.0$/,'');
 const base=edition?.chapters??localizedChapters,links=linkingSections(language,base);
 const source=base.map(chapter=>{
  const chamfer=chapter.id==='contorno-externo'?chamferGuide(language):'';
  let html=chapter.html+chamfer+(links[chapter.id]??'');
  if(chapter.id==='simulacao')html+=machineGuide(language);
  if(chapter.id==='fixadores')html=inspectionNote(language)+html;
  if(chapter.id==='mcp-desktop')html=aiWorkspace(language,html)+mcpDraftGuide(language);
  if(['maquinas','gcode'].includes(chapter.id))html=rotaryMountingNote(language,chapter.id)+html;
  if(chapter.id==='interface'){
   html+=setupSheetGuide(language);
   const row='<tr><td>'+translateText('Ligações',language)+'</td><td><a href="#operacoes-ligacoes">'+linkingCopy[language].guide+'</a> · <a href="#operacoes-entre-passadas">'+translateText('Entre passadas',language)+'</a></td></tr>';
   html=html.replace(/(<h2 id="interface-painel">[\s\S]*?)(<\/tbody>)/,(_,body,end)=>body+row+end);
  }
  return {...chapter,html};
 });
 const rotary=rotaryEditions[language].map(chapter=>({...chapter,html:chapter.id==='quatro-eixos'
  ?chapter.html.replace('<table>',()=>rotaryMounting(language)+'<table>')
  :rotaryMountingNote(language,chapter.id)+chapter.html}));
 const postChapters=[postEditorChapter(language),fanucChapter(language,fanuc.toString('utf8')),...postTables(language)];
 postChapters[0]={...postChapters[0],html:rotaryMountingNote(language,'pos-processadores')+postChapters[0].html};
 const all=[...source,unitChapter(language),...rotary,...postChapters,newsChapters[language],referenceChapter(language,[...source,...rotary,...postChapters])],byId=new Map(all.map(chapter=>[chapter.id,chapter]));
 if(byId.size!==all.length||byId.size!==order.length||order.some(id=>!byId.has(id)))throw Error('Incomplete or repeated manual chapters');
 const expand=html=>html.replaceAll('{{example:adtech}}','data:application/json;base64,'+adtech.toString('base64'))
  .replaceAll('{{example:szgh}}','data:application/json;base64,'+szgh.toString('base64'))
  .replaceAll('{{example:fanuc}}','data:application/json;base64,'+fanuc.toString('base64')).replaceAll('{{example:siemens}}','data:application/json;base64,'+siemens.toString('base64')).replaceAll('{{rotary-zero}}',()=>rotaryDatum(language)).replaceAll('{{example:rosette}}','data:application/dxf;base64,'+exampleDXF).replace(/\{\{diagram:([\w-]+)\}\}/g,(_,id)=>localizeManualText(manualFigure(id),language,edition?.diagrams??(language==='en'?enDiagrams:esDiagrams))).replace(/\{\{screenshot:([\w-]+)\}\}/g,(_,id)=>{
  const caption=id==='ai-workspace'?aiCaptions[language]:(pictureCaptions[id]??linkingCaptions[id])?.[language];
  if(!caption)throw Error('Unknown manual screenshot: '+id+' / '+language);
  // Historical comparisons retain the original captures and measured paths.
  // Polish reuses the English capture where no Polish one has been recorded yet.
  const captureLanguage=(language==='tr'||language==='pl')&&Object.hasOwn(linkingCaptions,id)||language==='pl'&&!fs.existsSync(path.join(root,'docs/manual/screenshots',id+'-pl.jpg'))?'en':language;
  const bytes=fs.readFileSync(path.join(root,'docs/manual/screenshots',id+'-'+captureLanguage+'.jpg'));
  if(bytes[0]!==255||bytes[1]!==216)throw Error('Invalid manual screenshot: '+id);
  return '<figure class="capture"><button type="button" class="enlarge" aria-haspopup="dialog" title="'+escape(zoomLabels[language])+'"><img src="data:image/jpeg;base64,'+bytes.toString('base64')+'" alt="'+escape(caption)+'" loading="lazy"><span aria-hidden="true">⤢</span></button><figcaption>'+escape(caption)+'</figcaption></figure>';
 }).replace(/<table(\s[^>]*)?>[\s\S]*?<\/table>/g,table=>'<div class="table-wrap">'+table+'</div>');
 const chapters=order.map(id=>({...byId.get(id),group:postChapters.includes(byId.get(id))?postGroup(language):rotary.includes(byId.get(id))?rotaryGroups[language]:groups[id]??'Operações',html:expand(unitNote(language,id)+byId.get(id).html)}));
 let lastGroup='';const navigation=chapters.map(chapter=>{const heading=chapter.group!==lastGroup?'<p class="nav-label">'+escape(chapter.group)+'</p>':'';lastGroup=chapter.group;return heading+`<a href="#${chapter.id}" data-chapter="${chapter.id}">${escape(chapter.title)}</a>`;}).join('');
 const description={
  pl:'Ilustrowany podręcznik Oficina CAM. Obróbka w trzech i czterech osiach, CAD, ścieżki narzędzia, reliefy, wiercenie, symulacja i G-code.',
  tr:'Oficina CAM resimli kullanıcı kılavuzu. Üç ve dört eksende işleme, CAD, takım yolları, kabartma, delme, simülasyon ve G kodu.',
  de:'Oficina CAM – Anleitung für CNC-Projekte mit drei oder vier Achsen, Reliefs, V-Gravur, Schruppen, Simulation und G-Code.',
  it:'Manuale di Oficina CAM per progetti CNC a tre e quattro assi, rilievi, incisione a V, sgrossatura, simulazione e G-code.',
  fr:'Manuel d’Oficina CAM pour les projets CNC à trois et quatre axes, le relief, la gravure en V, l’ébauche, la simulation et le G-code.',
  pt:'Manual ilustrado do Oficina CAM para STL, STEP, IGES, OBJ, DXF, SVG, PNG e JPEG. Usinagem em 3 e 4 eixos, zeramento, furação, cálculo CAD, simulação e G-code.',
  en:'Illustrated Oficina CAM manual for STL, STEP, IGES, OBJ, DXF, SVG, PNG and JPEG. Three- and four-axis machining, work offsets, drilling, CAD toolpaths, simulation and G-code.',
  es:'Manual ilustrado de Oficina CAM para STL, STEP, IGES, OBJ, DXF, SVG, PNG y JPEG. Mecanizado de 3 y 4 ejes, puesta a cero, taladrado, cálculo CAD, simulación y código G.',
 }[language];
 const content=chapters.map((chapter,index)=>`<article class="article" id="${chapter.id}" aria-label="${escape(chapter.title)}"><div class="eyebrow">${escape(chapter.group)} · capítulo ${String(index+1).padStart(2,'0')}</div><h1>${escape(chapter.title)}</h1><p class="lead">${escape(chapter.summary)}</p>${chapter.html}<nav class="chapter-footer" aria-label="Capítulos anterior e seguinte">${index?`<a href="#${chapters[index-1].id}"><small>← Anterior</small>${escape(chapters[index-1].title)}</a>`:''}${index+1<chapters.length?`<a href="#${chapters[index+1].id}"><small>Próximo →</small>${escape(chapters[index+1].title)}</a>`:''}</nav></article>`).join('\n');
 let html=`<!doctype html><html lang="${language==='pt'?'pt-BR':language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="application-version" content="${escape(version)}"><meta name="description" content="${escape(description)}"><meta name="theme-color" content="#18384c"><title>Manual do Oficina CAM</title><link rel="icon" href="${BRAND_ICON_DATA_URI}"><style>${manualStyles}.manual-language-label{display:flex;align-items:center;gap:6px;font-size:12px}.manual-language-label select{max-width:115px;padding:6px;border-radius:4px;border:1px solid #b7c9d5;background:#fff;color:#18384c}</style></head><body><a class="skip" href="#main-content">Pular para o conteúdo</a><header class="topbar"><button id="menu-toggle" class="menu-toggle" aria-label="Abrir índice do manual" aria-expanded="false" aria-controls="manual-nav">☰</button><a class="wordmark" href="#inicio"><img src="${BRAND_ICON_DATA_URI}" alt=""><strong>OFICINA CAM</strong><span>MANUAL</span></a><span class="edition">Versão ${escape(version)} · documentação ilustrada</span>${manualLanguageControls(language)}<button id="open-search" aria-controls="search-panel">Buscar <span aria-hidden="true">⌕</span></button><button id="print-manual">Imprimir / PDF</button><a class="open-app" href="https://app.oficinacam.com/">Abrir aplicativo ↗</a></header><nav id="manual-nav" class="sidebar" aria-label="Índice do manual">${navigation}<div class="nav-footer">Desenvolvido por Alex Campos<br><a href="https://github.com/gitalexcampos/oficina-cam" target="_blank" rel="noopener noreferrer">Código-fonte no GitHub ↗</a><p>Manual ${escape(version)}<br>Ilustrações esquemáticas, sem escala.</p></div></nav><div class="layout"><main id="main-content" tabindex="-1"><section id="search-panel" class="search-panel" aria-label="Busca no manual" hidden><h2>Encontrar no manual</h2><label for="manual-search">Função, parâmetro ou dúvida</label><div class="search-input-row"><input id="manual-search" type="search" placeholder="Ex.: hélice, sobremetal, backup…" autocomplete="off"><button id="close-search">Fechar busca</button></div><p id="search-status" class="search-meta" role="status"></p><ul id="search-results" class="search-results"></ul></section>${content}<p class="page-note">Documentação do comportamento implementado no Oficina CAM ${escape(version)}. Os exemplos geométricos explicam os controles; as condições de corte devem corresponder à ferramenta, material e máquina. <a href="https://github.com/gitalexcampos/oficina-cam/issues" target="_blank" rel="noopener noreferrer">Relatar uma dúvida ou correção ↗</a></p></main><aside class="toc" aria-label="Nesta página"><p class="toc-title">Nesta página</p><nav id="chapter-toc" aria-label="Seções do capítulo"></nav></aside></div><script>${localizeManualText(manualScript,language).replace('(() => {','(() => {'+manualLanguageScript).replaceAll('</script','<\\/script')}</script></body></html>`;
 html=localizeManualText(html,language);
 if(edition)html=html.replaceAll('<span>MANUAL</span>','<span>'+({de:'HANDBUCH',it:'MANUALE',fr:'MANUEL',tr:'KILAVUZ',pl:'PODRĘCZNIK'})[language]+'</span>');
 if(/\{\{(?:rotary-zero|(?:diagram|screenshot|example):)/.test(html))throw Error('Unresolved manual figure');
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]),known=new Set(ids);
 if(ids.length!==known.size)throw Error('Duplicate manual IDs: '+ids.filter((id,index)=>ids.indexOf(id)!==index).join(', '));
 for(const [,id] of html.matchAll(/href="#([^"]+)"/g))if(!known.has(id))throw Error('Broken internal manual link: #'+id);
 return {html,chapters:chapters.map(({id,title,group})=>({id,title:localizeManualText(title,language),group:localizeManualText(group,language)})),fields:referenceEntries(language).length,diagrams:[...new Set([...html.matchAll(/aria-labelledby="([\w-]+)-svg-title/g)].map(match=>match[1]))],availableDiagrams:Object.keys(manualDiagrams),version};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const output=path.resolve(process.argv[2]||path.join(root,'site'));fs.mkdirSync(output,{recursive:true});for(const language of Object.keys(manualLanguages)){const result=renderManual(language),file=language==='pt'?'manual.html':'manual-'+language+'.html';fs.writeFileSync(path.join(output,file),result.html);console.log(`Manual ${language} ${result.version}: ${result.chapters.length} chapters · ${path.join(output,file)}`);}
}
