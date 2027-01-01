// @ts-check
// F1 is a search label in the frozen matrix. A route is neither a test verdict nor permission to ship.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const root='docs/migracao-rust/inventario/fe9df17/';
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const hash=data=>createHash('sha256').update(data).digest('hex');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:16*1024**2});
const blobs=new Map();
for(const m of git('ls-tree','-rz',sha).matchAll(/blob (\w+)\t([^\0]+)/g))blobs.set(m[2],m[1]);
const inputs={};

function read(name){
 assert.match(name,/^[A-Za-z0-9_-]+\.(csv|md)$/);
 const data=fs.readFileSync(root+name,'utf8').replace(/^\uFEFF/,'').replaceAll('\r','');
 inputs[name]=hash(data);
 return data;
}

// The two F0 files use one fully quoted record per line. Stop if the dialect changes.
function csv(name){
 const [keys,...data]=read(name).trimEnd().split('\n').map(line=>{
  assert.match(line,/^"(?:[^"]|""|",")*"$/);
  return line.slice(1,-1).split('","').map(v=>v.replaceAll('""','"'));
 });
 return data.map((values,i)=>{
  assert.equal(values.length,keys.length);
  return {csv:i+2,...Object.fromEntries(keys.map((k,j)=>[k,values[j]]))};
 });
}

const sources=new Map();
function matrix(){
 const ids=new Set();
 const found=[];
 const catalogs=read('MATRIZ.md').matchAll(/^\| ([^|]+?) \| [A-Z]+ \| (\d+) \| (.+)/gm);
 for(const [,catalog,total,links] of catalogs){
  let n=0;
  for(const [,page] of links.matchAll(/\]\(([^()]+\.md)\)/g)){
   for(const [i,line] of read(page).split('\n').entries()){
    if(!/^- \[[ x]\] \*\*/.test(line))continue;
    const [,id,phase,priority,ref]=line.match(/^- \[[ x]\] \*\*([^*]+)\*\* · (F\d+) · (P\d+) · (.*)/)??[];
    assert(id&&!ids.has(id),page+' '+(i+1));
    ids.add(id);
    n++;
    if(id.startsWith('ARQ-')){
     const [,file]=ref.split('\x60');
     // The title and content hash are quoted separately.
     const oid=ref.split('\x60')[3];
     assert.equal(blobs.get(file),oid,id);
     sources.set(file,{id,page,row:i+1,file,blob:oid,priority});
    }
    if(phase!=='F1')continue;
    const [,commit,file,at]=ref.match(/\/blob\/([0-9a-f]+)\/([^)]+?)#L(\d+)/)??[];
    assert.equal(commit,sha,id);
    assert(blobs.has(file)&&+at>0,id);
    const name=ref.split('\x60')[1]?.split(' → ')[0];
    const ui=[...new Set(ref.match(/\bUI-[A-F0-9-]+/g))];
    found.push({id,phase,priority,catalog,page,row:i+1,file,line:+at,name,ui});
   }
  }
  assert.equal(n,+total,catalog);
 }
 assert.equal(ids.size,75880);
 assert.equal(found.length,6818);
 assert.equal(sources.size,1898);
 return found;
}

const preferences=['native/tests/preferences.rs','tests/parity/f1-preferences.mjs','tests/parity/f1-preferences-project.cjs'];
const tools=['native/project/tests/tooling.rs','tests/parity/f1-tools.mjs','tests/parity/f1-tools-entry.mjs'];
const program=['native/project/tests/program.rs','tests/parity/f1-program.mjs'];
const drafts=['native/project/tests/drafts.rs','tests/parity/f1-drafts.mjs'];
const selection=['native/ui/tests/command/selection.rs','tests/parity/f1-selection.cjs',
 'tests/parity/f1-selection-check.cjs','tests/parity/f1-selection-web.cjs'];
const jobs=['native/tests/calculation.rs','tests/parity/f1-calculation.mjs','tests/parity/f1-calculation-probe.rs'];
const groups={};
function register(group,consumer,phase,targets=[],later=[]){
 groups[group]={consumer,phase,targets,later};
}
register('P05','Idiomas, medidas e preferências','F1',preferences,['F3','F4','F6','F9']);
register('P18','Ferramentas, materiais e cópia de preset','F1',tools,['F4','F5','F6','F9']);
register('P48','Importação Fusion e vínculo com preset','F1',tools,['F4','F8','F9']);
register('P20','Edição, metadados, revisão e comandos','F1',program,['F3','F4','F5']);
register('RASCUNHO','Estacionar, retomar e descartar por operação','F1',[...drafts,...program],['F3','F4']);
register('MERGULHO','Confirmação limitada à intenção atual','F1',[...drafts,...program],['F5','F6']);
register('ESTADO','Validade dos resultados e dependências','F1',['native/tests/editor.rs',...program],['F3','F4','F5','F6']);
register('FRT-09','Inclusão e destaque independentes','F1',[...selection,...program],['F3','F4','F6']);
register('TAREFA','Propriedade, progresso, limites, ACK e resposta tardia','F1',[...jobs,...program],['F5','F8','F10']);
register('PERMISSAO','Autorização por efeito e vigência','F1',program,['F8','F10']);
register('DESFAZER','Revisão e histórico por sessão','F1',program,['F4','F8','F10']);
register('MEDICAO','Bancada, comparação e medição','F2');
register('FLUXO','Primeiro fluxo integrado','F3');
register('PROJETO','Projetos, configuração, gravação e reabertura','F4');
register('OPERACAO','Parâmetros, geometria e cálculo por família','F5');
register('SAIDA','Sequências, colisões, simulação e NC','F6');
register('CENA','Cena, câmera, gestos e seleção visual','F7');
register('HOST','Ciclo de vida, armazenamento e adaptadores','F8');
register('TELA','Superfície de controles e composição da tela','F9');
register('SERVICO','Serviços, SDK, catálogo e integrações','F10');
register('QUALIFICACAO','Qualificação de edições, distribuição e segurança','F11');
register('CANAL','Decisão de distribuição por canal','F12');

// Inclusive end lines of logical blocks in the frozen app. The ranges are local to this SHA.
const app=[
 [160,'RASCUNHO'],[231,'PROJETO'],[239,'OPERACAO'],[240,'TELA'],[241,'TAREFA'],[273,'PROJETO'],
 [294,'CENA'],[350,'PROJETO'],[431,'OPERACAO'],[478,'FLUXO'],[541,'P18'],[584,'OPERACAO'],
 [594,'ESTADO'],[610,'FLUXO'],[634,'ESTADO'],[646,'OPERACAO'],[672,'P18'],[679,'OPERACAO'],
 [681,'P18'],[735,'OPERACAO'],[736,'P20'],[746,'MERGULHO'],[845,'TAREFA'],[869,'ESTADO'],
 [870,'FRT-09'],[1005,'SAIDA'],[1102,'ESTADO'],[1107,'FRT-09'],[1153,'ESTADO'],[1190,'RASCUNHO'],
 [1244,'P18'],[1248,'TAREFA'],[1306,'P20'],[1314,'RASCUNHO'],[1444,'P20'],[1445,'SAIDA'],
 [1450,'RASCUNHO'],[1451,'SAIDA'],[1452,'P20'],[1960,'OPERACAO'],[1961,'P18'],[2508,'OPERACAO'],
 [2548,'HOST'],[2612,'CENA'],[2623,'ESTADO'],[3074,'SAIDA'],[3168,'CENA'],[3276,'P18'],
 [3354,'OPERACAO'],[3367,'P18'],[3368,'SAIDA'],[3390,'OPERACAO'],[3391,'SAIDA'],[3406,'CENA'],
 [3412,'PERMISSAO'],[3566,'SERVICO'],[3575,'TELA'],
 [3585,'SAIDA'],[3593,'P05'],[3857,'OPERACAO'],[3869,'P05'],[3878,'FLUXO'],[3899,'SAIDA'],
 [3920,'HOST'],[4142,'SERVICO'],[4206,'PROJETO'],[4231,'SAIDA'],[4332,'PROJETO'],[4390,'RASCUNHO'],
 [4500,'PROJETO'],[4506,'RASCUNHO'],[4514,'P18'],[4523,'PROJETO'],[4549,'ESTADO'],[4699,'TAREFA'],
 [4785,'PROJETO'],[5036,'OPERACAO'],[5059,'P18'],[5136,'OPERACAO'],[5286,'PROJETO'],[5367,'SERVICO'],
 [5508,'PROJETO'],[5515,'OPERACAO'],[5517,'PROJETO'],[5519,'P20'],[5525,'PROJETO'],[5527,'CENA'],[5529,'HOST'],
 [5530,'SERVICO'],[5539,'HOST'],[5549,'PROJETO']
];

function appGroup(line){
 if(line===1445)return ['SAIDA','P20'];
 if(line===5519)return ['P20','RASCUNHO','OPERACAO'];
 if(line===5533||line===5534)return ['HOST','ESTADO'];
 const [,group]=app.find(([last])=>line<=last)??[];
 assert(group,'app.js '+line);
 if(line>=747&&line<=845)return [group,'OPERACAO','ESTADO'];
 if(line>=3995&&line<=4120)return [group,'PERMISSAO','TAREFA'];
 if(line>=4566&&line<=4636)return [group,'OPERACAO'];
 return [group];
}

function htmlGroup(name,line){
 if(name==='app-language'||name==='output-unit')return ['P05'];
 if(name==='file')return ['FLUXO'];
 if(line<=11||line===88)return ['PROJETO'];
 if(/^face(Z|Margin|Multi|Extra|Extension|Pattern)/.test(name))return ['FLUXO','OPERACAO'];
 if(line>=79&&line<=87||name==='tool-number')return ['P18','OPERACAO'];
 if(/^show/.test(name))return ['CENA'];
 if(/^operation-/.test(name))return ['P20'];
 if(line>=89&&line<196)return ['SAIDA'];
 return ['OPERACAO'];
}

// First group is the principal consumer. Other groups identify shared contracts or further checks.
function sourceGroups({file,line,name}){
 if(file==='src/app/app.js')return appGroup(line);
 if(file==='src/index.html')return htmlGroup(name,line);
 if(file.startsWith('src/ui/unit-'))return ['P05'];
 if(file.startsWith('src/tools/fusion-library'))return ['P48','P18'];
 if(file.startsWith('src/tools/preset-library'))return ['P18','P48'];
 if(file.endsWith('/cutter.js')){
  if(line>=420)return ['SAIDA','P18'];
  if((line>=22&&line<63)||(line>=89&&line<102)||(line>=113&&line<125)||(line>=200&&line<365))
   return ['OPERACAO','P18'];
 }
 if(file.endsWith('/form-profile.js')&&line>=197&&line<291)return ['OPERACAO','P18'];
 if(file.endsWith('/thread-mill.js')&&line>=34)return ['OPERACAO','P18'];
 if(file.endsWith('/drill-profile.js')&&(line<9||line>=48))return ['OPERACAO','P18'];
 if(file.startsWith('src/tools/'))return /library|presets/.test(file)?['P18']:['P18','OPERACAO'];
 if(file.endsWith('/plunge-review.js'))return ['MERGULHO'];
 if(file.endsWith('/calculation-jobs.js')){
  if(line>=82&&line<172)return ['OPERACAO','HOST'];
  return ['TAREFA','SERVICO'];
 }
 if(file.endsWith('/project-access.js'))return line>=77?['PERMISSAO','SERVICO']:['SERVICO'];
 if(file.startsWith('src/application/')){
  if(file.endsWith('/project-draft.js'))return ['SERVICO','RASCUNHO'];
  if(file.endsWith('/input-jobs.js'))return ['SERVICO','TAREFA'];
  if(file.endsWith('/input-draft.js'))return ['SERVICO','PERMISSAO'];
  if(/local-output|plate-output/.test(file))return ['SERVICO','SAIDA'];
  return ['SERVICO'];
 }
 if(/app-settings|(?:relief|vector)-(project|session)/.test(file))return ['PROJETO'];
 if(file.endsWith('/startup.js'))return ['FLUXO','PROJETO'];
 if(/\/(boot|web-version)\.js$/.test(file))return ['HOST'];
 if(/\/(brand|workspace)\.js$/.test(file))return ['TELA'];
 if(/plugins|solidcraft/.test(file))return ['SERVICO'];
 if(/-(view|canvas|preview)\.js$/.test(file)&&!file.includes('external-nc'))return ['CENA'];
 if(/\/(simulation|machines|safety)\/|rotary-(machine|external-nc|guards)|assembly-clearance/.test(file))return ['SAIDA'];
 if(/^src\/(assembly|images|cam|ui|importers)\//.test(file))return ['OPERACAO'];
 throw Error('Sem grupo em '+file);
}

// A specific declaration overrides file-level triage. Do not infer tests by matching a translated label.
const exceptions={
 'TST-D5B7F770AF7D':['ESTADO','FRT-09'],
 'TST-50B6D8D0D04B':['TAREFA','ESTADO'],
 'TST-9C9C05655342':['HOST','TAREFA'],
 'TST-FB56ABD13503':['HOST','TAREFA'],
 'TST-07C602F66AE6':['TAREFA','HOST'],
 'TST-83A45C5BF828':['ESTADO','OPERACAO'],
 'TST-92E6BD73F594':['ESTADO','OPERACAO'],
 'TST-0FF59AA2A426':['HOST'],
 'TST-D5C1FA814EC5':['HOST','TAREFA'],
 'TST-B45F2D596BB1':['PERMISSAO','SERVICO'],
 'TST-EB31F3264B86':['PERMISSAO','SERVICO'],
 'TST-203500726521':['PROJETO','SERVICO'],
 'TST-4082F3043B19':['PROJETO','SERVICO'],
 'TST-458CC4C2DA02':['SERVICO','TAREFA'],
 'TST-FB9573E21426':['SERVICO','TAREFA'],
 'TST-19E8796A4DAF':['SERVICO','PERMISSAO']
};

function testGroups(t){
 if(exceptions[t.id])return exceptions[t.id];
 const p=t.arquivo;
 const stem=p.split('/').at(-1).split('.')[0];
 if(/^(browser-language|i18n|language-files|traditional-chinese|turkish|project-units|unit-display|unit-fields)$/.test(stem))
  return ['P05'];
 if(/^(language-browser|unit-reference|russian-browser|turkish-browser)$/.test(stem))return ['P05','TELA'];
 if(stem==='unit-equivalence')return [p.startsWith('tests/browser/')?'FLUXO':'OPERACAO','P05'];
 if(/^nc-units|^unit-(arcs|project)-replay/.test(stem))return ['SAIDA','P05'];
 if(stem==='fusion-library')return ['P48','P18'];
 if(/^(preset-library|operation-presets)/.test(stem))return ['P18','P48'];
 if(/^(tool-(defaults|library|number-reuse)|material-presets)/.test(stem))return ['P18'];
 if(stem==='operation-tools')return ['P18','P20','SAIDA'];
 if(stem==='operation-editing')return ['P20','RASCUNHO','ESTADO'];
 if(stem==='operation-drafts')return ['RASCUNHO','PROJETO'];
 if(stem==='operation-state'||stem==='operation-visibility')return ['ESTADO','FRT-09'];
 if(stem==='operation-needs')return ['P20','OPERACAO'];
 if(stem==='recalculation-navigation')return ['TAREFA','FLUXO'];
 if(stem==='flat-drill-consent')return ['MERGULHO','OPERACAO','SAIDA'];
 if(stem==='profile-vertical'||stem==='flat-drilling')return ['OPERACAO','MERGULHO'];
 if(stem==='calculation-jobs'||stem==='calculation-timeout')return ['TAREFA','HOST','SERVICO'];
 if(stem==='calculation-workers')return ['HOST','TAREFA'];
 if(stem==='future-drill-plans')return ['OPERACAO','ESTADO'];
 if(stem==='project-access')return ['PERMISSAO','SERVICO'];
 if(stem==='agent-chat-undo')return ['DESFAZER','SERVICO'];
 if(stem==='agent-chat'||stem==='agent-chat-ui'||stem==='input-draft')return ['SERVICO','PERMISSAO'];
 if(/^tests\/auto\/tools\//.test(p)){
  if(/persistence/.test(stem))return ['PROJETO','P18'];
  if(stem==='tool-reach')return ['SAIDA','P18'];
  return ['OPERACAO','P18'];
 }
 if(stem==='installer-downloads')return ['CANAL'];
 if(/^benchmarks\/|\/benchmarks\/|benchmark|measurement|surface-performance|cam-comparison/.test(p))return ['MEDICAO'];
 if(/^(scripts|tests\/(security|qualification))\/|\/(release|build)\/|smoke|updater|tablet-offline/.test(p))return ['QUALIFICACAO'];
 if(/mcp|plugin|solidcraft|\/official-catalog\/|agent_chat|\/p01|cps-|setup-sheet|\/manual\/|manual-browser/.test(p))return ['SERVICO'];
 if(/^(src-tauri|tests\/(desktop|portable|auto\/desktop))\/|file-session|cam-core-loader|boot-browser/.test(p))return ['HOST'];
 if(/\/projects\/|project|persistence|setup-(update|session)|app-settings|configuration|recovery/.test(p))return ['PROJETO'];
 if(/\/(simulation|postprocessors|machines|safety)\/|machine-|nc-|gcode|sweep|stock|simulat|fixture\.rs|timing/.test(p))return ['SAIDA'];
 if(/controller|custom-editor|custom-post|ddcs-|estlcam-|safe-retract|tool-files|rotary-output|\/program\.|^cam-core\/src\/nc\./.test(p))
  return ['SAIDA'];
 if(/camera|spacemouse|touch|render|gesture|viewport|playback|path-display/.test(p))return ['CENA'];
 if(/\/ui\/|\/help\.|\/brand\.|\/manual-|tablet-|\/workspace-/.test(p))return ['TELA'];
 if(/\/(core|kernel|2d|3d|adaptive|assembly|rotary|geometry|images|importers|external|fixtures|helpers|browser)\//.test(p))
  return ['OPERACAO'];
 if(p.startsWith('cam-core/'))return ['OPERACAO'];
 throw Error('Teste sem consumidor '+p);
}

function domGroups(name){
 if(/-tpi$/.test(name))return ['P05','P18'];
 if(/^configuration-|^show-startup|^startup-settings/.test(name))return ['PROJETO'];
 if(/^asm-target|^photo/.test(name))return ['OPERACAO'];
 if(/^fixture-|^mm-/.test(name))return ['SAIDA'];
 if(/^plugin-/.test(name))return ['SERVICO'];
 if(name==='workspace-layout')return ['TELA'];
 throw Error('DOM sem consumidor');
}

function count(rows,key){
 const counts={};
 for(const row of rows){
  const k=key(row);
  counts[k]=(counts[k]??0)+1;
 }
 return counts;
}

function route(keys){
 const [group,...related]=keys;
 const {consumer,phase}=groups[group];
 const targets=[...new Set(keys.flatMap(k=>groups[k].targets))];
 return {group,consumer,phase,related,targets};
}

const rows=matrix();
const records=csv('TESTES-F0.csv');
const cases=new Map(records.map(t=>[t.id,t]));
const primary=new Map(rows.map(r=>[r.id,r]));
assert.equal(records.length,3907);
assert.equal(cases.size,records.length);
const tests=records.map(t=>{
 const {id,id_pai:parent,arquivo:file,linha:line,blob_git:blob,fase_f0:original}=t;
 assert.equal(blobs.get(file),blob,id);
 assert.equal(original==='F1',primary.has(id),id);
 // The 25 CAM scenarios point to limits.json and have the comparison runner as parent.
 const parentFile=parent?cases.get(parent)?.arquivo:null;
 if(parent)assert.equal(parentFile,t.classe==='cenário CAM'?'benchmarks/cam-compare.mjs':file,id);
 if(primary.has(id)){
  const row=primary.get(id);
  assert.equal(row.catalog,'Testes',id);
  assert.equal(row.file,file,id);
  assert.equal(row.line,+line,id);
 }
 return {id,parent,parentFile,file,fileId:sources.get(file).id,line:+line,end:+t.linha_fim_ou_fn,blob,
  original,csv:t.csv,kind:t.classe,priority:t.prioridade_f0,
  functionHash:hash(t.nome_ou_expressao),assertions:t.assert_chamadas_js,originState:t.estado,
  rule:exceptions[id]?'id':'arquivo',...route(testGroups(t))};
});
const map=new Map();
const weak=new Set();
for(const f of ['Mapa-campos-01.md','Mapa-campos-02.md']){
 for(const line of read(f).split('\n')){
  if(!line.includes('**MAP-'))continue;
  const [,id,ui]=line.match(/\*\*(MAP-[A-F\d-]+)\*\*.*?\[(UI-[A-F\d-]+)\]/)??[];
  assert.equal(primary.get(ui)?.catalog,'Campos',id);
  map.set('AUD-'+id,ui);
  if(line.includes('testes 0 a localizar'))weak.add(ui);
 }
}
assert.equal(map.size,471);
assert.equal(new Set(map.values()).size,471);
assert.equal(weak.size,164);

const coverage=csv('COBERTURA-F0.csv').map(c=>{
 assert.equal(c.sha,sha);
 assert.equal(c.aceite,'sem aceite de paridade');
 const {referencia:reference,auditoria:audit,csv,estado:state,classe:kind}=c;
 const ui=audit?map.get(audit):reference.startsWith('UI-')?reference:null;
 if(reference.startsWith('UI-'))assert.equal(ui,reference);
 if(!ui)assert(reference.startsWith('DOM-')&&!audit,reference);
 const groups=ui?sourceGroups(primary.get(ui)):domGroups(c.chave_original);
 return {csv,reference,audit,ui,kind,state,origin:c.origem,domLine:c.linha_DOM,searchable:+c.pesquisaveis,
  weak:weak.has(ui),...route(groups)};
});
assert.equal(coverage.length,685);
assert.equal(coverage.filter(c=>c.searchable===0).length,35);
assert.equal(coverage.filter(c=>c.reference===c.ui&&c.weak).length,164);
const fields=new Map();
for(const c of coverage){
 if(!c.ui)continue;
 if(!fields.has(c.ui))fields.set(c.ui,[]);
 fields.get(c.ui).push(c.csv);
}
assert.equal(fields.size,471);

const inventory=rows.map(r=>{
 const {id,catalog,page,row,file,line,priority,phase:original}=r;
 const controls=catalog==='Campos'?[id]:r.ui;
 const coverageRows=controls.flatMap(ui=>{
  assert(fields.has(ui),ui);
  return fields.get(ui);
 });
 const test=catalog==='Testes'?cases.get(id):null;
 const keys=test?testGroups(test):sourceGroups(r);
 const rule=test?'teste':file==='src/app/app.js'?'bloco':file==='src/index.html'?'campo':'modulo';
 return {id,page,row,catalog,original,priority,file,fileId:sources.get(file).id,line,blob:blobs.get(file),controls,coverageRows,
  testRow:test?.csv??null,rule,...route(keys)};
});
assert.equal(inventory.filter(r=>r.testRow!==null).length,577);
const frt=['EVT-13E3E84CBFBF','EST-D57DB6C2C7F9','EST-FFAB0BE897C6','TST-D5B7F770AF7D'];
const routes=read('ROTAS.md');
const face=read('FACE-ROTAS-F0.md').split('\n').find(r=>r.includes('**FRT-09**'));
for(const id of frt){
 assert(face?.includes(id)&&[...inventory,...tests].some(r=>r.id===id&&(r.group==='FRT-09'||r.related.includes('FRT-09'))),id);
}
const states=[...routes.matchAll(/\*\*(ESTADO-[\w-]+)\*\* · F1/g)].map(m=>m[1]);
assert.equal(states.length,8);
for(const key of ['P05','P18','P20','P48'])assert(routes.includes('**'+key+'** · F1'));


// F0 uses different ARQ identifiers for the file and its test record. Join only by path plus verified blob.
const applicability=new Map();
for(const [i,line] of read('ARQUIVOS-F0.md').split('\n').entries()){
 if(!line.startsWith('| ☐ '))continue;
 const [,source,triage]=line.match(/(ARQ-[A-F\d-]+) · (TRI-[A-F\d-]+)/)??[];
 const [,file]=line.match(/\/blob\/[0-9a-f]+\/([^#)]+)/)??[];
 assert.equal(sources.get(file)?.id,source);
 applicability.set(file,{triage,rule:line.split(' | ')[3],line:i+1});
}
assert.equal(applicability.size,549);

const indexed=new Map();
function index(file,...keys){
 const source=sources.get(file);
 assert(source,file);
 if(!indexed.has(file))indexed.set(file,{...source,applicability:applicability.get(file)??null,groups:[]});
 const entry=indexed.get(file);
 entry.groups=[...new Set([...entry.groups,...keys])];
}
for(const row of [...inventory,...tests])index(row.file,row.group,...row.related);
for(const file of sources.keys()){
 if(file.startsWith('src/i18n/')||/^src\/ui\/unit[s-]/.test(file))index(file,'P05');
 if(file.startsWith('src/tools/'))index(file,'P18');
}
index('src/ui/operation-state.js','ESTADO','FRT-09');
index('src/ui/operation-needs.js','P20','OPERACAO');
index('src/ui/draft-tree.js','RASCUNHO');
index('src/ui/operation-draft-state.js','RASCUNHO');
index('src/projects/operation-drafts.js','RASCUNHO','PROJETO');
index('src/postprocessors/program.js','ESTADO','SAIDA');
index('src/desktop/agent-chat-undo.js','DESFAZER','SERVICO');
index('src/desktop/ai-agents.js','PERMISSAO','SERVICO');
index('src/ui/recalculation-navigation.js','TAREFA','FLUXO');
const linked=[...indexed.values()].map(row=>({...row,targets:route(row.groups).targets}));
const testFiles=tests.filter(t=>t.id.startsWith('ARQ-'));
const distinctParents=testFiles.filter(t=>t.id!==t.fileId).length;
assert.equal(distinctParents,730);

// The destinations are related at contract level. Their presence proves only that a file exists.
const destinations=[...new Set(Object.values(groups).flatMap(g=>g.targets))];
const pending=destinations.filter(name=>!fs.existsSync(name));
function summary(data){
 return {total:data.length,byPhase:count(data,r=>r.phase),byGroup:count(data,r=>r.group),
  relatedToF1:data.filter(r=>r.targets.length).length};
}

const files={
 'matriz.jsonl':inventory,
 'testes.jsonl':tests,
 'campos.jsonl':coverage,
 'arquivos.jsonl':linked
};
const report={
 reference:sha,scope:'triagem por consumidor, sem aceite de ocorrência',inputs,groups,frt,states,pending,
 matrix:{...summary(inventory),byCatalog:count(inventory,r=>r.catalog),priority:count(inventory,r=>r.priority),
  sourceFiles:new Set(inventory.map(r=>r.file)).size,controlsJoined:inventory.filter(r=>r.coverageRows.length).length},
 tests:{...summary(tests),original:count(tests,r=>r.original),labeled:summary(tests.filter(t=>t.original==='F1')),
  extra:summary(tests.filter(t=>t.original!=='F1'&&t.targets.length))},
 fields:{...summary(coverage),withoutLiteral:summary(coverage.filter(c=>c.reference===c.ui&&c.weak)),
  contextual:summary(coverage.filter(c=>!c.searchable)),additional:summary(coverage.filter(c=>!c.ui))},
 sourceFiles:{total:linked.length,distinctParents,withApplicability:linked.filter(x=>x.applicability).length,
  relatedToF1:linked.filter(x=>x.targets.length).length},
 hashes:{}
};
const output='artifacts/131';
assert.equal(resolve('tests/parity/f1-inventory.mjs'),fileURLToPath(import.meta.url));
const auditor=fs.readFileSync(fileURLToPath(import.meta.url),'utf8').replaceAll('\r','');
fs.mkdirSync(output,{recursive:true});
const folder=fs.mkdtempSync(output+'/f1-inventory-');
function save(name,data){
 fs.writeFileSync(folder+'/'+name,data,{flag:'wx'});
 return hash(data);
}
for(const [file,rows] of Object.entries(files)){
 report.hashes[file]=save(file,rows.map(row=>JSON.stringify(row)+'\n').join(''));
}
const digest=save('report.json',JSON.stringify({...report,auditor:hash(auditor)},null,2)+'\n');
console.log({folder,digest,pending,rows:inventory.length,tests:tests.length,fields:coverage.length});
