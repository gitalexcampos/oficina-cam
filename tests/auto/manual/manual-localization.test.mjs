import {manualText} from '../../../scripts/build/build-manual.mjs';
import {fieldGuide} from '../../../docs/manual/shared/field-guides.mjs';
import {additionalEditions} from '../../../docs/manual/shared/localization.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import {spawnSync} from 'node:child_process';
import {renderManual} from '../../../scripts/build/build-manual.mjs';
import {manualDiagrams} from '../../../docs/manual/pt/diagrams.mjs';
import {diagramTranslations as enDiagrams} from '../../../docs/manual/en/diagrams.mjs';
import {diagramTranslations as esDiagrams} from '../../../docs/manual/es/diagrams.mjs';
import {CAM_HELP,CAM_COMMAND_HELP,CAM_TAB_HELP} from '../../../src/ui/help-content.js';
import {translateText} from '../../../src/i18n/i18n.js';
import {getPostProcessor} from '../../../src/postprocessors/post-processors.js';
import {readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths} from '../../../src/importers/dxf.js';
import {assistants as installedAssistants} from '../../../src/desktop/agent-chat-session.js';
import {chatMessages} from '../../../src/desktop/agent-chat-messages.js';
import {aiLabels} from '../../../src/desktop/ai-labels.js';
import {clientMessages} from '../../../src/desktop/mcp-clients.js';
import {MCP_TOOLS} from '../../../src/desktop/mcp-schema.js';
import {linkingCaptions} from '../../../docs/manual/shared/linking-copy.mjs';

const root=path.resolve(import.meta.dirname,'../../..');
const languages=['pt','en','es','de','it','fr','tr','pl'];
// A missing localized capture must fail the test, even when the renderer
// can fall back to English. Only these examples still lack Polish captures.
const pendingPolish=new Set(['bore','thread','tap','screw-seat','chamfer','chamfer-sides','fanuc']);
const capture=(id,language)=>{
 const image=locale=>path.join(root,'docs/manual/screenshots',id+'-'+locale+'.jpg');
 const fallback=language==='pl'&&(Object.hasOwn(linkingCaptions,id)||pendingPolish.has(id)&&!fs.existsSync(image('pl')));
 return image(fallback?'en':language);
};
const built=Object.fromEntries(languages.map(language=>[language,renderManual(language)]));
const collect=(source,pattern)=>[...source.matchAll(pattern)].map(match=>match[1]);
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const entities=new Map([['&amp;','&'],['&lt;','<'],['&gt;','>'],['&quot;','"']]);
const plain=html=>manualText(html).replace(/&(?:amp|lt|gt|quot);/g,entity=>entities.get(entity));
const anchors=html=>collect(html,/\bid="([^"]+)"/g).sort();
const articles=html=>[...html.matchAll(/<article\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)];
const expectedShell={
 tr:['Oficina CAM kullanıcı kılavuzu','İçeriğe geç','Kılavuzda ara','Bu sayfada','Alanlar ve komutlar'],
 pl:['Podręcznik użytkownika Oficina CAM','Przejdź do treści','Szukaj w podręczniku','Na tej stronie','Pola i polecenia'],
 de:['Oficina CAM – Handbuch','Zum Inhalt','Im Handbuch suchen','Auf dieser Seite','Felder und Befehle'],
 it:['Manuale di Oficina CAM','Vai al contenuto','Cerca nel manuale','In questa pagina','Riferimento dei campi e dei comandi'],
 fr:['Manuel d’Oficina CAM','Aller au contenu','Rechercher dans le manuel','Sur cette page','Référence des champs et commandes'],
 pt:['Manual do Oficina CAM','Pular para o conteúdo','Encontrar no manual','Nesta página','Referência de campos e comandos'],
 en:['Oficina CAM manual','Skip to content','Find in the manual','On this page','Fields and commands reference'],
 es:['Manual de Oficina CAM','Saltar al contenido','Encontrar en el manual','En esta página','Referencia de campos y comandos']
};
const operationTitles={
 tr:['Yüzey Frezeleme','2B Kaba İşleme','3B Kaba İşleme','2B Kontur','3B Paralel','Delik Delme'],
 pl:['Planowanie','Obróbka zgrubna 2D','Obróbka zgrubna 3D','Kontur 2D','Równoległa 3D','Wiercenie'],
 de:['Planfräsen','2D-Schruppen','3D-Schruppen','2D-Kontur','3D-Parallelfräsen','Bohren'],
 it:['Spianatura','Sgrossatura 2D','Sgrossatura 3D','Contorno 2D','Parallelo 3D','Foratura'],
 fr:['Surfaçage','Ébauche 2D','Ébauche 3D','Contour 2D','Parallèle 3D','Perçage'],
 en:['Face Milling','Layer Roughing (older projects)','3D Roughing','2D Roughing','2D Contour','3D Parallel'],
 es:['Planeado','Desbaste por capas (proyectos anteriores)','Desbaste 3D','Desbaste 2D','Contorno 2D','Paralelo 3D']
};
const modelWorkflow={
 tr:['Modeli içe aktar','SolidCraft','STEP','STL','Güncelleme'],
 pl:['Importuj model','SolidCraft','STEP','STL','ktualizacj'],
 de:['Modell importieren','SolidCraft','STEP','STL','Modell einrichten'],
 it:['Importa modello','SolidCraft','STEP','STL','Configura modello'],
 fr:['Importer un modèle','SolidCraft','STEP','STL','Configurer le modèle'],
 pt:['Importar modelo → Do SolidCraft','Do computador','Configurar modelo','mesmo painel','Orientar peça','Exportar STL','Somente a aba de projeto ativa no CAM sincroniza','Nomes iguais não bastam','Do corpo CAD ao projeto CAM','A versão web não oferece esse integrador'],
 en:['Import model → From SolidCraft','From computer','Configure model','same panel','Orient part','Export STL','Only the active CAM project tab synchronizes','Matching names are insufficient','From CAD body to CAM project','The web version has no connector'],
 es:['Importar modelo → De SolidCraft','Del equipo','Configurar modelo','mismo panel','Orientar pieza','Exportar STL','Solo se sincroniza la pestaña de proyecto activa en CAM','Los nombres iguales no bastan','Del cuerpo CAD al proyecto CAM','La versión web no ofrece este integrador']
};
const mcpWorkflow={
 tr:['MCP','UTF-8','49731','proje'],
 pl:['MCP','UTF-8','49731','projek'],
 de:['MCP','UTF-8','49731','Projekt'],it:['MCP','UTF-8','49731','progetto'],fr:['MCP','UTF-8','49731','projet'],
 pt:['A versão web não inclui esse servidor','somente a aba ativa','UTF-8','não vincula um destino de salvamento automático'],
 en:['The web version does not include this server','active tab only','UTF-8','does not bind an autosave destination'],
 es:['La versión web no incluye este servidor','solo a la pestaña activa','UTF-8','no vincula un destino de guardado automático']
};

const example=fs.readFileSync(path.join(root,'docs/manual/examples','Rosette.dxf'));
const rosette=readDXF(example.toString('utf8'));
assert.equal(rosette.unit,'mm');
assert.deepEqual(rosette.skipped,{});
const drawing=prepareDXFDrawing(rosette,{unit:'mm',thickness:12,name:'Rosette.dxf'});
assert.deepEqual(dxfStockModel(drawing).size,[88,88,12]);
assert.deepEqual(dxfPaths(drawing).map(p=>p.kind),['closed','closed']);
for(const language of languages){
 const {html,chapters,diagrams,fields}=built[language];
 assert.match(html,new RegExp('<html lang="'+(language==='pt'?'pt-BR':language)+'">'));
 assert.equal(chapters.length,44,language+': complete manual, including generated field reference');
 assert.ok(html.includes('download="Rosette.dxf" href="data:application/dxf;base64,'+example.toString('base64')+'"'),language+': exercise drawing available offline');
 assert.doesNotMatch(html,/\{\{example:/);
 const versions=chapters.filter(({id})=>id.startsWith('novidades'));
 assert.deepEqual(versions.map(c=>c.id),['novidades']);
 const guide=articles(html).find(([,id])=>id==='novidades')?.[2];
 const drilling=articles(html).find(([,id])=>id==='furacao')[2];
 for(const [id,label] of [['furacao-fresamento','Fresamento de furos'],['furacao-rosca','Rosqueamento com fresa']]){
  assert.ok(drilling.includes(`<h2 id="${id}">${translateText(label,language)}</h2>`),language+': localized heading for '+id);
 }
 assert.ok(drilling.includes('<h2 id="furacao-simples">'),language+': separate instructions for drilling with a drill bit');
 for(const id of ['gcode-por-ferramenta','gcode-idioma','pos-editor-cps','pos-editor-cps-xyz','pos-editor-retracoes','operacoes-ligacoes','gcode-estlcam']){
  assert.ok(guide.includes(`href="#${id}"`),language+': direct link from the current release tour to '+id);
  assert.ok(html.includes(`id="${id}"`),language+': destination for '+id);
 }
 const holes=drilling.split('id="furacao-escolher"')[1]?.split('<h2')[0];
 assert.ok(holes&&guide.includes('href="#furacao-escolher"'),language+': hole selection guide');
 const fromStart=articles(html).find(([,id])=>id==='inicio')[2];
 for(const [id,name,image] of [
  ['furacao-simples','Furação'],['furacao-fresamento','Fresamento de furos','bore'],
  ['furacao-alojamentos','Alojamentos de parafusos','screw-seat'],['furacao-rosca','Rosqueamento com fresa','thread'],
  ['furacao-macho','Rosqueamento com macho','tap'],['contorno-externo-chanfro','Chanfro 2D','chamfer']
 ]){
  assert.ok(holes.includes('<a href="#'+id+'">'+translateText(name,language)+'</a>'),language+' operation choice '+id);
  if(!image)continue;
  assert.ok(fromStart.includes('href="#'+id+'"'),language+' starting guide '+id);
  const body=html.split('<h2 id="'+id+'">')[1]?.split('<h2')[0];
  const jpeg=fs.readFileSync(capture(image,language));
  assert.ok(body?.includes('data:image/jpeg;base64,'+jpeg.toString('base64')),language+' example beside its instructions '+id);
 }
 for(const [key,target] of Object.entries({
  'machine-apply':'maquinas-cadastro',profilePassMode:'contorno-externo-linhas',
  'post-processor':'pos-operacoes',project:'projetos-configuracoes',
  drill:'furacao-ciclos',tap:'furacao-macho',thread:'furacao-rosca'
 })){
  const item=html.split('id="campo-'+key+'">')[1]?.split('</section>')[0];
  assert.ok(item?.includes('href="#'+target+'"'),language+' field guide '+key);
 }
 assert.ok(html.includes('id="paralelo-3d-pre-desbaste"'));
 if(language==='en'){
  assert.doesNotMatch(html,/Ramping remains mandatory in both modes|Applying a machine updates times only, without invalidating toolpaths/);
 }
 const ncGuide=articles(html).find(([,id])=>id==='gcode')[2];
 const splitGuide=ncGuide.split('id="gcode-por-ferramenta"')[1]?.split('<h2')[0];
 for(const term of ['XYZ','T1 → T2 → T1','ZIP','DDCS 4.1','Mach3','Mach4','M0','M6',translateText('Exportar selecionadas',language)])
  assert.ok(splitGuide?.includes(term),language+': separate NC files, missing '+term);
 for(const term of ['novidades-arquivos','novidades-turco','T1 → T2 → T1','ZIP','Türkçe','Yardım → Kullanım kılavuzu'])
  assert.ok(guide.includes(term),language+': release notes, missing '+term);
 if(language==='tr'){
  for(const term of ['Dosya başına bir takım','T1 → T2 → T1','ZIP','Türkçe arayüzde NC yorumları İngilizce'])assert.ok(ncGuide.includes(term),term);
 }
 for(const id of ['estlcam','masso']){
  const section=ncGuide.split(`<h2 id="gcode-${id}">`)[1]?.split('<h2')[0];
  assert.ok(section,language+': missing controller section for '+id);
  const post=getPostProcessor(id);
  for(const code of ['M7','M8','M9','M10','M11']){
   const managed=id==='estlcam'?code!=='M7':!!post.coolant&&['M7','M8','M9'].includes(code);
   assert.equal(new RegExp('\\b'+code+'\\b').test(section),managed,language+': '+post.name+' output instructions for '+code);
  }
  if(id==='estlcam'){
   for(const word of ['M6 Tn','M6 (Tn)','M5','M00','G43','Keyhole','G1','I/J']){
    assert.ok(section.includes(word),language+': Estlcam compatibility '+word);
   }
  }
 }
 const version=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')).version;
 for(const word of ['v'+version,'3+1','G54 Z0','DDCS Expert','FluidNC','novidades-simulacao'])assert.ok(guide?.includes(word),language+': current news '+word);
 assert.doesNotMatch(html.split('<script>')[0],/novidades-0[0-9]+|0[.,](?:8[0-9]|9[012])\.0\b/,'No stale release chapters or links');
 const updates=articles(html).find(([,id])=>id==='modelo')?.[2];
 assert.ok(updates?.includes('id="modelo-cad"'),language+': CAD guidance lives in the import chapter');
 for(const id of ['region-picker','workspace','simulation','photo','vcarve','trace','scallop','z-contour','roughing2d','roughing3d','vector','relief','rotary-setup','rotary-index','rotary-cut','fanuc']){
  const image=fs.readFileSync(capture(id,language));
  assert.ok(html.includes('data:image/jpeg;base64,'+image.toString('base64')),language+': own screenshot '+id);
 }
 for(const id of ['contorno-externo','desbaste-2d','adaptativo-2d','paralelo-3d','furacao']) {
  assert.ok(updates.includes(`href="#${id}"`),language+': explains CAD behavior for '+id);
 }
 const profile=articles(html).find(([,id])=>id==='contorno-externo')[2];
 const sides=profile.split('<h2 id="contorno-externo-chanfro-lados">')[1]?.split('<h2')[0];
 assert.ok(sides,language+': individual chamfer sides in the contour chapter');
 for(const key of ['Aresta','Cadeia','Contorno fechado','Unir arestas conectadas','Detectar lado automaticamente','Seleção','Lado de corte','Inverter lado','Repor lados']){
  assert.ok(sides.includes('<strong>'+translateText(key,language)+'</strong>'),language+': chamfer control '+key);
 }
 const plates=fs.readFileSync(capture('chamfer-sides',language));
 assert.ok(sides.includes('data:image/jpeg;base64,'+plates.toString('base64')),language+': local two-plate example');
 const spoilboard=profile.split('id="contorno-externo-placa"')[1]?.split('<h2')[0];
 assert.ok(spoilboard,language+': through-cut instructions in 2D Contour');
 for(const key of ['Contorno 2D','Alturas','Referência do limite inferior','Placa de sacrifício','Penetração · mm']){
  assert.ok(spoilboard.includes(translateText(key,language)),language+': matches the app label for '+key);
 }
 const separator=language==='en'?'.':',';
 for(const value of ['0.001 mm','<strong>0.2</strong>','G54 Z−10.200 mm']){
  assert.ok(spoilboard.includes(value.replace('.',separator)),language+': spoilboard depth example '+value);
 }
 for(const section of ['bloco-origem','alturas','solucao-problemas']){
  const chapter=articles(html).find(([,id])=>id===section)[2];
  assert.ok(chapter.includes('href="#contorno-externo-placa"'),language+': through-cut link from '+section);
 }
 const adaptive=articles(html).find(([,id])=>id==='adaptativo-2d')?.[2];
 assert.ok(adaptive?.includes('adaptativo-2d-entrada'),language+': documents validated entry');
 assert.ok(adaptive.includes('DXF')&&adaptive.includes('STEP')&&adaptive.includes('STL'),language+': documents all supported geometry inputs');
 assert.deepEqual(chapters.map(chapter=>chapter.id),built.pt.chapters.map(chapter=>chapter.id));
 assert.deepEqual(anchors(html),anchors(built.pt.html),language+': all chapter, field and SVG deep links remain compatible');
 const chapters096=new Map(articles(html).map(([,id,content])=>[id,content]));
 for(const [id,checks] of Object.entries({
  ferramentas:['T19','T20','T21','T22','href="#furacao-rosca"','href="#furacao-macho"'],
  presets:['href="#furacao"','href="#contorno-externo-chanfro"'],
  'desbaste-2d':['id="desbaste-2d-ordem"','STEP','DXF','SVG'],
  simulacao:['id="simulacao-furos"','MASSO G3','G2/G3','Estlcam','G1'],
  gcode:['id="gcode-masso"','G81/G82','G98','G80'],
  glossario:['<td>.ofpost</td>','href="#pos-processadores"'],
  furacao:['id="furacao-ciclos"','id="furacao-fresamento"','id="furacao-rosca"','id="furacao-macho"','T19','T20','T21','T22']
 })){
  for(const value of checks)assert.ok(chapters096.get(id)?.includes(value),language+' 0.96 '+id+' missing '+value);
 }
 assert.equal(fields,built.pt.fields);assert.ok(fields>=180);
 assert.deepEqual(diagrams,built.pt.diagrams);assert.equal(diagrams.length,12);
 const model=articles(html).find(([,id])=>id==='modelo')?.[2];assert.ok(model);
 const solidcraft=articles(html).find(([,id])=>id==='solidcraft-desktop')?.[2];assert.ok(solidcraft,language+': dedicated SolidCraft chapter');
 assert.ok(html.includes('<p class="nav-label">'+({tr:'Entegrasyon',pl:'Integracja',de:'Integration',it:'Integrazione',fr:'Intégration',pt:'Integração',en:'Integration',es:'Integración'}[language])+'</p>'),language+': dedicated integration navigation group');
 assert.ok(solidcraft.includes('id="solidcraft-desktop-problemas"'),language+': SolidCraft troubleshooting');
 const post=articles(html).find(([,id])=>id==='gcode')?.[2];assert.ok(post);
 for(const term of ['gcode-pos-processador','gcode-grbl','gcode-linuxcnc','Mach3','GRBL 1.1','LinuxCNC','.tap','.nc','.ngc','G49','G91.1','G64 P… Q0','https://github.com/gnea/grbl/blob/master/README.md','https://linuxcnc.org/docs/html/gcode/m-code.html','https://linuxcnc.org/docs/html/gcode/g-code.html#gcode:g64'])assert.ok(post.includes(term),language+': post-processor guide '+term);
 for(const text of modelWorkflow[language])assert.ok((model+solidcraft).includes(text),language+': model source workflow: '+text);
 for(const id of ['modelo-solidcraft','modelo-solidcraft-conectar','modelo-solidcraft-sincronizar','modelo-solidcraft-reconectar'])assert.ok(solidcraft.includes('id="'+id+'"'),language+': dedicated SolidCraft section '+id);
 assert.ok(solidcraft.includes('aria-labelledby="modelo-solidcraft-fluxo-title"'),language+': accessible embedded SolidCraft diagram');
 assert.doesNotMatch(model,/<strong>SolidCraft<\/strong> (?:na barra superior|button in the desktop toolbar|de la barra superior)/,'no obsolete dedicated header button instructions');
 const mcp=articles(html).find(([,id])=>id==='mcp-desktop')?.[2];assert.ok(mcp,language+': dedicated MCP chapter');
 const chat=mcp.split('id="mcp-desktop-chat"')[1]?.split('id="mcp-desktop-ativar"')[0];
 const words=chatMessages[language];
 assert.ok(guide.includes('href="#mcp-desktop-chat"')&&guide.includes(words.toggle),language+' chat news');
 const controls=['toggle','fresh','configure','configureProgram','forget','read','ask','edits','allow','deny','stop','undo'];
 const chatTerms=[...Object.values(installedAssistants),'Ollama','LM Studio','API','8',language==='de'?'G-Code':'G-code'];
 for(const term of [...controls.map(key=>words[key]),...chatTerms]){
  assert.ok(chat?.includes(term),language+' chat guide '+term);
 }
 const {connect,connected,disconnect,manual}=clientMessages[language];
 const assistants=['Codex','Claude Code','Claude Desktop','Cursor','VS Code','Windsurf','Zed','OpenCode',
  'Gemini CLI','GitHub Copilot CLI','Muse Code','AtomCode'];
 for(const term of [...assistants,connect,connected,disconnect,manual]){
  assert.ok(mcp.includes(term),language+' MCP setup '+term);
 }
 const ai=aiLabels(language);
 for(const text of [...mcpWorkflow[language],ai.tab,ai.enable,ai.askTitle,ai.editTitle,ai.fullTitle,ai.compact,ai.add])assert.ok(mcp.includes(text),language+': MCP workflow '+text);
 for(const id of ['ativar','controles','configuracao','projetos','recursos','arquivos','problemas'])assert.ok(mcp.includes('id="mcp-desktop-'+id+'"'),language+': MCP deep link '+id);
 for(const {name} of MCP_TOOLS)assert.ok(mcp.includes('<code>'+name+'</code>'),language+': documents published MCP command '+name);
 for(const name of ['projectId','expectedRevision','jobId','nextOffset','eof','dataBase64','postProcessor','mach3','grbl','linuxcnc','NC_ACCESS_DENIED'])assert.ok(mcp.includes('<code>'+name+'</code>'),language+': exact MCP contract field '+name);
 assert.ok(mcp.includes('aria-labelledby="mcp-desktop-fluxo-title mcp-desktop-fluxo-desc"'),language+': accessible local MCP diagram');
 const mcpConfig=JSON.parse(plain(mcp.match(/<pre><code>([\s\S]*?)<\/code><\/pre>/)?.[1]||'null'));
 assert.deepEqual(mcpConfig,{mcpServers:{'oficina-cam':{type:'http',url:'http://127.0.0.1:49731/mcp'}}},language+': copyable local configuration needs no secret');
 assert.equal((html.match(/data:image\/jpeg;base64,/g)||[]).length,34,'all screenshots work offline');
 const linkingPages=new Map(articles(html).map(([,id,body])=>[id,body]));
 assert.match(linkingPages.get('interface'),/href="#operacoes-ligacoes"/);
 const linkingGuide=linkingPages.get('operacoes');
 for(const operation of ['gravacao-linha','contorno-externo','desbaste-2d','adaptativo-2d','adaptativo-3d','paralelo-3d','contorno-3d-z','crista-constante']){
  const section=operation+'-entrada-saida',body=linkingPages.get(operation);
  assert.ok(linkingGuide.includes('href="#'+section+'"')&&body.includes('id="'+section+'"'),language+' linking '+operation);
  assert.ok(body.includes('href="#operacoes-ligacoes"')&&body.includes(translateText('Personalizar entrada e saída',language)));
 }
 for(const [id,captions] of Object.entries(linkingCaptions)){
  // The Turkish and Polish editions caption the original benchmark paths without restaging their measurements.
  const bytes=fs.readFileSync(path.join(root,'docs/manual/screenshots',id+'-'+(language==='tr'||language==='pl'?'en':language)+'.jpg'));
  assert.ok(html.includes(bytes.toString('base64')+'" alt="'+escape(captions[language])+'"'),language+' linking image '+id);
 }
 for(const label of ['Otimizar transferências','Unir trechos próximos','Raio horizontal · mm','Raio vertical · mm'])assert.ok(linkingGuide.includes(translateText(label,language)));
 assert.ok(linkingPages.get('crista-constante').includes(translateText('Reforçar cobertura',language)));
 assert.ok(linkingPages.get('paralelo-3d').includes('103 → 8'));
 assert.ok(linkingPages.get('crista-constante').includes('03:16 → 04:28'));
 assert.doesNotMatch(html,/\{\{(?:diagram|screenshot):/);
 assert.doesNotMatch(html,/<script[^>]+src=|<link[^>]+rel="stylesheet"/,'manual remains standalone');
 for(const [,source] of html.matchAll(/<img[^>]*\bsrc="([^"]+)"/g))assert.ok(source.startsWith('data:'));
 for(const text of expectedShell[language])assert.ok(html.includes(text),language+': translated manual chrome: '+text);
 assert.match(html,new RegExp('<option value="'+language+'" selected>'),'manual language selector matches document');
 const known=new Set(anchors(html));
 for(const id of collect(html,/href="#([^"]+)"/g))assert.ok(known.has(id),language+': valid internal link #'+id);
 for(const [key,entry] of Object.entries({...CAM_COMMAND_HELP,...CAM_TAB_HELP,...CAM_HELP})){
  assert.ok(html.includes(escape(translateText(entry.title,language))),language+': field title '+entry.title);
  const help=fieldGuide(key,language)?.text??translateText(entry.text,language);
  assert.ok(html.includes(escape(help)),language+': complete help text '+entry.title);
 }
 const translated=articles(html),sourceArticles=articles(built.pt.html);
 for(let index=0;index<sourceArticles.length;index++){
  assert.equal(translated[index][1],sourceArticles[index][1]);
  assert.ok(translated[index][2].length>sourceArticles[index][2].length*.65,language+': no summarized chapter '+translated[index][1]);
 }
 if(language!=='pt'){
  for(const text of expectedShell.pt)assert.ok(!html.includes(text),language+': no Portuguese shell text: '+text);
  for(const title of operationTitles[language])assert.ok(chapters.some(chapter=>chapter.title===title),language+': strategy '+title);
  const dictionary=additionalEditions[language]?.diagrams??(language==='en'?enDiagrams:esDiagrams);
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
 const html=built[language].html,script=html.match(/<script>([\s\S]*?)<\/script>/i)?.[1];assert.ok(script);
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
 location.hash='#mcp-desktop-projetos';windowEvents.get('hashchange')();
 assert.equal(all.find(article=>!article.hidden).id,'mcp-desktop',language+': nested MCP deep link opens its chapter');
 assert.ok(nodes.get('mcp-desktop-projetos').scrolled);
 assert.equal(nav.find(link=>link.dataset.chapter==='mcp-desktop').attributes.get('aria-current'),'page');
 for(const id of ['solidcraft-desktop','modelo-solidcraft','modelo-solidcraft-conectar','modelo-solidcraft-sincronizar','modelo-solidcraft-reconectar','solidcraft-desktop-problemas']){
  location.hash='#'+id;windowEvents.get('hashchange')();
  assert.equal(all.find(article=>!article.hidden).id,'solidcraft-desktop',language+': canonical and legacy SolidCraft links open the independent chapter');
  assert.equal(nav.find(link=>link.dataset.chapter==='solidcraft-desktop').attributes.get('aria-current'),'page');
 }
 for(const hash of ['#adaptativo-3d','#contorno-externo-placa','#furacao-fresamento','#furacao-rosca','#furacao-macho','#simulacao-furos','#gcode-masso','#desbaste-2d-ordem','#campo-feed','#bloco-origem','#se%C3%A7%C3%A3o']){
  location.hash=hash;
  for(const target of languages){const picker=nodes.get('manual-language');picker.value=target;picker.listeners.get('change')();assert.equal(location.href,(target==='pt'?'manual.html':'manual-'+target+'.html')+hash,'language switch preserves the original deep-link hash');}
 }
 location.hash='#inicio';windowEvents.get('hashchange')();assert.equal(all.find(article=>!article.hidden).id,'inicio');
}
for(const language of languages)runNavigation(language);

// Exercise the public CLI used by Pages. No generated artifacts enter the source tree.
const tempBase=fs.realpathSync(os.tmpdir()),output=fs.mkdtempSync(path.join(tempBase,'oficina-manual-languages-'));
try{
 const command=spawnSync(process.execPath,['scripts/build/build-manual.mjs',output],{cwd:root,encoding:'utf8'});
 assert.equal(command.status,0,command.stderr||command.stdout);
 assert.deepEqual(fs.readdirSync(output).sort(),['manual-de.html','manual-en.html','manual-es.html','manual-fr.html','manual-it.html','manual-pl.html','manual-tr.html','manual.html']);
 for(const language of languages){const name=language==='pt'?'manual.html':'manual-'+language+'.html';assert.equal(fs.readFileSync(path.join(output,name),'utf8'),built[language].html,'CLI and rendered '+language+' manual match');}
}finally{
 const relative=path.relative(tempBase,path.resolve(output));
 assert.ok(relative.startsWith('oficina-manual-languages-')&&!relative.includes(path.sep)&&!path.isAbsolute(relative));
 fs.rmSync(output,{recursive:true,force:true});
}
assert.throws(()=>renderManual('ja'),/Unsupported manual language/);
// Keep Turkish finishing and setup instructions aligned with the visible controls.
const turkishText=plain(built.tr.html.split(/<script\b/i,1)[0]);
for(const key of ['Crista Constante','Contorno 3D em Z','Orientação','Bloco e orientação','Aplicar orientação','3D','Contorno 2D','Bloco']){
 assert.ok(turkishText.includes(translateText(key,'tr')),key);
}
assert.match(turkishText,/Post işlemci/);
assert.doesNotMatch(turkishText.toLocaleLowerCase('tr'),/(?<!\p{L})tarak(?!\p{L})|z seviyeli 3b kontur|ham parça|son işlemci|superfície de exemplo|contorno 2d|\(clearance height\)/u);
console.log('PASS: PT/EN/ES/DE/IT/FR/TR/PL complete standalone manual builds, 44 chapters, full MCP command catalog and local configuration, all help fields and SVG labels, matching anchors, localized chrome, executable navigation/search and language switches preserving deep links.');
