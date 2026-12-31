// Static F0 test ledger. Read frozen Git blobs directly. Never import the application or its tests.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {parse,version} from 'acorn';

const root=path.resolve(import.meta.dirname,'../..');
const dir=path.join(root,'docs/migracao-rust/inventario/fe9df17');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const url='https://github.com/gitalexcampos/oficina-cam/blob/'+sha+'/';
const digest=(s,alg='sha256')=>createHash(alg).update(s).digest('hex');
const id=(prefix,key)=>prefix+'-'+digest(key).slice(0,12).toUpperCase();
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'');
const git=(args,input)=>execFileSync('git',args,{cwd:root,windowsHide:true,input,maxBuffer:128*1024**2});
const tree=git(['ls-tree','-rz',sha]).toString().split('\0').filter(Boolean).map(item=>{
 const [header,file]=item.split('\t');
 return {file,blob:header.split(' ')[2]};
});
const extras=/^scripts\/(?:benchmark-[^/]+|release\/(?:check-manuals|measure-installers))\.mjs$/;
const selected=tree.filter(({file:f})=>f.startsWith('tests/')||f.endsWith('.rs')||extras.test(f)||
 /^benchmarks\/.*\.mjs$/.test(f)||['benchmarks/reference/limits.json','package.json','package-lock.json'].includes(f));
const texts=new Map();
const inputs=selected.filter(({file:f})=>!f.startsWith('tests/fixtures/')||f==='tests/fixtures/cam-reference.json');
const batch=git(['cat-file','--batch'],inputs.map(x=>x.blob+'\n').join(''));
let offset=0;
for(const {file,blob} of inputs){
 const end=batch.indexOf(10,offset);
 const [oid,type,size]=batch.subarray(offset,end).toString().split(' ');
 assert.equal(oid,blob);
 assert.equal(type,'blob');
 const buf=batch.subarray(end+1,end+1+Number(size));
 assert.equal(digest(Buffer.concat([Buffer.from('blob '+size+'\0'),buf]),'sha1'),oid);
 texts.set(file,buf.toString('utf8'));
 offset=end+2+Number(size);
}
assert.equal(offset,batch.length);
assert.equal(JSON.parse(texts.get('package-lock.json')).packages['node_modules/acorn'].version,version);
const legacy=new Map(),assertions=new Map(),all=new Set();
for(const name of fs.readdirSync(dir).filter(n=>/^(Testes|Ensaios|Assercoes)-\d+\.md$/.test(n)).sort()){
 for(const line of read(path.join(dir,name)).split(/\r?\n/).filter(l=>l.startsWith('- ['))){
  const m=line.match(/\*\*((?:TST|RUN|AST)-[A-F0-9]+(?:-\d+)?)\*\* · (F\d+) · (P\d+) · L\[\d+\]\(([^)]+)#L(\d+)\)/);
  assert.ok(m&&m[4].startsWith(url),name+' '+line.slice(0,120));
  const ref={id:m[1],phase:m[2],priority:m[3],file:m[4].slice(url.length),line:Number(m[5])};
  assert.ok(!all.has(ref.id),ref.id);
  all.add(ref.id);
  const key=ref.file+':'+ref.line;
  if(ref.id.startsWith('AST-')){
   if(!assertions.has(ref.file))assertions.set(ref.file,[]);
   assertions.get(ref.file).push(ref);
  }else{
   const idx=ref.id.slice(0,3)+':'+key;
   assert.ok(!legacy.has(idx),idx);
   legacy.set(idx,ref);
  }
 }
}
assert.equal(all.size,1555+111+25735);
const rows=[],seen=new Set(),assigned=new Set(),orphans=[];
const smoke=Array.from(texts.get('tests/browser/smoke.mjs').matchAll(/^\s*\['([a-z0-9-]+)'/gm),
 m=>'tests/browser/'+m[1]+'.cjs');
assert.equal(smoke.length,11);
const typeOf=f=>{
 if(f.startsWith('tests/fixtures/'))return 'fixture';
 if(f.endsWith('.rs'))return 'rust';
 if(f.startsWith('tests/helpers/')||/(operation-ui-sample\.cjs|fake-acp\.mjs|qualification\/plugin-(host|machining|worker)\.mjs)$/.test(f))return 'apoio';
 if(f.endsWith('.html'))return 'prévia';
 if(f.endsWith('.ps1'))return 'PowerShell';
 if(f.startsWith('tests/browser/'))return f.endsWith('smoke.mjs')?'orquestrador':'navegador';
 if(f.startsWith('tests/auto/'))return 'auto';
 if(f.startsWith('tests/portable/'))return 'portátil';
 if(f.startsWith('tests/desktop/'))return 'CLI desktop';
 if(f.startsWith('tests/external/'))return 'externo';
 if(f.startsWith('benchmarks/'))return /\/reference\/|\/rotary\//.test(f)?'apoio de medição':'medição';
 if(f.startsWith('scripts/'))return 'CLI de verificação';
 return f.split('/')[1];
};
function target(f,role){
 if(role==='rust')return f.startsWith('cam-core/')?'Rust cam-core · host e fronteira Wasm':'Rust Tauri · desktop por SO e cfg';
 if(role==='auto')return 'Node · '+f.split('/')[2]+' → Rust ou prova de integração aplicável';
 if(role==='navegador')return 'Navegador · '+(smoke.includes(f)?'smoke':'fora de smoke')+' · comparar edição aplicável';
 if(role==='CLI desktop')return 'Desktop · processo real em CI isolada';
 if(role==='PowerShell')return 'Windows · fixtures inertes';
 if(role==='portátil')return 'Node · pacotes HTML e web';
 if(role==='externo')return 'Node · insumo externo a qualificar';
 if(role==='fixture'||role.startsWith('apoio'))return 'Reusar com consumidores e validar dependências';
 return role+' · ambiente original a qualificar';
}
function add(row){
 assert.ok(!seen.has(row.id),row.id);
 seen.add(row.id);
 rows.push(row);
 return row;
}
const clean=s=>s.replace(/\s+/g,' ').trim();
const numbered=(s,n)=>s.slice(0,n).split('\n').length;
const entry=(file,blob,role,line,end,kind,label,ref,parent='')=>({
 id:ref?.id||id('ARQ',file),parent,file,blob,role,line,end,kind,label,phase:ref?.phase||'revisar',
 priority:ref?.priority||'revisar',target:target(file,role),risk:'',count:0,ast:[],newTest:'',proof:'',
 status:'lacuna',gap:'Relacionar entradas, saídas, recusas, estados e retorno antes da aceitação.'
});
const old=(k,f,n)=>legacy.get(k+':'+f+':'+n);
const byFile=new Map();
const loops=/^(ForOfStatement|ForStatement|ForInStatement|DoWhileStatement|WhileStatement)$/;
function js(file,blob,role,src){
 const ast=parse(src,{ecmaVersion:'latest',sourceType:file.endsWith('.mjs')?'module':'script',locations:true});
 const testAPI=ast.body.some(s=>s.type==='ImportDeclaration'&&s.source.value==='node:test'&&s.specifiers.some(a=>a.local.name==='test'));
 const record=add(entry(file,blob,role,1,src.trimEnd().split('\n').length,'arquivo',file,old('RUN',file,1)));
 const cases=[],logs=[],fileChecks=[],guards=new Set();
 const token=n=>src.slice(n.start,n.end);
 const push=(kind,label,n,parent,flags)=>{
  const ln=n.loc.start.line;
  const ref=kind==='grupo'?null:old('TST',file,ln);
  const item=entry(file,blob,role,ln,n.loc.end.line,kind,label,ref,parent.id);
  if(!ref)item.id=id(kind==='grupo'?'GRP':'DEC',file+'\0'+kind+'\0'+label+'\0'+
   cases.filter(c=>c.kind===kind&&c.label===label).length);
  item.risk=flags.join(' / ');
  cases.push(add(item));
  return item;
 };
 function walk(n,anc=[],owner=record){
  if(!n?.type)return;
  const call=n.type==='CallExpression'&&token(n.callee);
  if(testAPI&&(call==='test'||call==='t.test')){
   const [first]=n.arguments;
   const dynamic=first.type!=='Literal';
   const flags=[];
   if(dynamic)flags.push('nome calculado');
   if(anc.some(p=>loops.test(p.type)))flags.push('laço externo');
   if(anc.some(p=>/Function/.test(p.type)))flags.push('função envolvente');
   if(anc.some(p=>p.type==='IfStatement'))flags.push('condicional');
   if(/\bskip\s*:|\.skip\(|\btodo\s*:/.test(token(n)))flags.push('skip possível');
   owner=push(call==='test'?'test':'subteste',dynamic?clean(token(first)):first.value,n,owner,flags);
  }
  if(call==='console.log'&&n.arguments.length){
   const str=clean(token(n.arguments[0]));
   if(/PASS\s*:/i.test(str))logs.push('L'+n.loc.start.line+' '+str.slice(0,450));
  }
  if(loops.test(n.type)){
   if(owner===record)guards.add('laços no arquivo');
   else if(!owner.risk.includes('laço interno'))owner.risk+=(owner.risk?' / ':'')+'laço interno';
  }
  if(call&&/^assert(?:\.\w+)?$/.test(call)){
   owner.count++;
   if(owner===record)fileChecks.push(anc[1]||n);
  }
  for(const v of Object.values(n)){
   if(Array.isArray(v)){for(const child of v)if(child?.type)walk(child,[...anc,n],owner);}
   else if(v?.type)walk(v,[...anc,n],owner);
  }
 }
 walk(ast);
 const named=cases.length;
 record.kind=named?'módulo com declarações':role==='auto'||role==='portátil'||role==='externo'?'script sem test()':'arquivo';
 if(logs.length)record.label=logs.join(' / ');
 if(/process\.(env|argv)/.test(src))guards.add('ambiente/CLI');
 if(!named&&fileChecks.length)guards.add('sem TAP nominal');
 if((role==='auto'||role==='portátil'||role==='externo'||role==='CLI desktop'||role==='navegador')&&!named){
  const counts=new Map();
  for(const stmt of fileChecks)counts.set(stmt,1+(counts.get(stmt)||0));
  for(const [stmt,total] of counts){
   if(!/^(For|If|Block|Try|Switch)/.test(stmt.type))continue;
   const mark=digest(clean(token(stmt))).slice(0,12);
   const subject=stmt.left||stmt.test||stmt.init;
   const line=subject?clean(token(subject)).slice(0,95):'';
   const vector=stmt.right?.type==='ArrayExpression'?' · '+stmt.right.elements.length+' elementos na expressão':'';
   const label=stmt.type+' '+(/file:\/\/|[A-Z]:[\\/]/i.test(line)?'ver fonte':line)+vector+' · '+mark;
   const group=push('grupo',label,stmt,record,['bloco estático, confirmar vetor e ramos']);
   group.count=total;
   record.count-=total;
  }
 }
 record.risk=[...guards].join(' / ');
 for(const check of assertions.get(file)||[]){
  const matches=cases.filter(c=>c.line<=check.line&&c.end>=check.line);
  const scope=matches.length===1?matches[0]:record;
  scope.ast.push(check.id+'@'+check.line);
  if(matches.length>1)scope.risk+=' / asserção sem dono unívoco';
  assigned.add(check.id);
 }
 return record;
}
for(const {file,blob} of selected){
 if(['package.json','package-lock.json','benchmarks/reference/limits.json'].includes(file))continue;
 const role=typeOf(file),src=texts.get(file);
 if(role==='rust'){
  for(const m of src.matchAll(/^\s*?(#\[test\])\s*(?:#\[ignore[^\]]*\]\s*)?(?:async\s+)?fn\s+(\w+)\s*\(/gm)){
   const line=numbered(src,m.index+m[0].indexOf('#'));
   const ref=old('TST',file,line);
   assert.ok(ref,file+':'+line);
   const fnLine=numbered(src,m.index+m[0].lastIndexOf('fn '));
   const r=add(entry(file,blob,role,line,fnLine,'#[test]',m[2],ref));
   r.risk=m[0].includes('#[ignore')?'ignore · '+clean(m[0].match(/#\[ignore[^\]]*\]/)[0]):'cfg e alvo a confirmar';
   r.status='Rust existente';
   r.newTest=file+'::'+m[2];
   r.gap='Reusar o teste no crate original. Validar aplicabilidade ao novo consumidor e repetir no alvo pertinente.';
  }
  continue;
 }
 let r;
 if(role!=='fixture'&&/\.[mc]js$/.test(file))r=js(file,blob,role,src);
 else r=add(entry(file,blob,role,1,role==='fixture'?1:src.trimEnd().split('\n').length,'arquivo',file,old('RUN',file,1)));
 byFile.set(file,r);
 if(['fixture','apoio','apoio de medição','prévia','orquestrador'].includes(role)){
  r.status='suporte';
  r.gap='Reconciliar com os consumidores. Não contar como teste executado.';
 }
 if(role==='PowerShell'){
  src.split('\n').forEach((line,i)=>{
   if(!/^\s*(?:Assert-[\w-]+ |if\s*\(.*\bthrow )/.test(line))return;
   const row=entry(file,blob,role,i+1,i+1,'verificação PS',clean(line),null,r.id);
   row.id=id('PSH',file+'\0'+clean(line)+'\0'+rows.filter(x=>x.parent===r.id&&x.label===row.label).length);
   row.risk='linha candidata · revisar blocos e foreach';
   add(row);
  });
 }
}
for(const ref of legacy.values())if(!seen.has(ref.id)){
 const file=ref.file,ln=ref.line;
 const source=texts.get(file).split('\n')[ln-1];
 const r=add(entry(file,byFile.get(file).blob,typeOf(file),ln,ln,'âncora sem declaração',clean(source).slice(0,130),ref,byFile.get(file).id));
 r.status='revisar âncora';
 r.gap='Confirmar se a referência é um caso ou um falso positivo textual.';
 orphans.push(ref.id);
}
for(const key of all)assert.ok(seen.has(key)||assigned.has(key),key);
assert.equal(assigned.size,25735);
for(const f of smoke)assert.ok(byFile.has(f),f);
const limitsFile='benchmarks/reference/limits.json',limits=texts.get(limitsFile);
const cases=Object.entries(JSON.parse(limits).cases);
assert.deepEqual(cases.map(([key])=>key).sort(),Object.keys(JSON.parse(texts.get('tests/fixtures/cam-reference.json'))).sort());
for(const [key,rule] of cases){
 const start=limits.indexOf('"'+key+'":');
 assert.ok(start>=0);
 const line=numbered(limits,start);
 const r=entry(limitsFile,selected.find(q=>q.file===limitsFile).blob,'medição',line,line,'cenário CAM',key,null,byFile.get('benchmarks/cam-compare.mjs').id);
 r.id=id('CAM',limitsFile+'\0'+key);
 r.target='cam:complete + cam:release'+(rule.quick?' + cam:quick':'');
 r.risk='comparação por caso e operação, sem atualizar a referência';
 add(r);
}
function relate(key,test,doc,gap,status='parcial'){
 const row=key.includes(':')?rows.find(r=>r.file+':'+r.line===key&&r.kind==='test'):byFile.get(key);
 assert.ok(row,key);
 row.newTest=test;
 row.proof=doc;
 row.status=status;
 row.gap=gap;
}
function rust(key,test,gap,status){
 const name='native/tests/editor.rs';
 const actual=read(path.join(root,name));
 assert.ok(actual.includes('fn '+test+'('),test);
 assert.ok(actual.includes(key),key);
 relate(key,name+'::'+test,'ENGENHARIA.md · JS filtrado e Rust Windows',gap,status);
}
rust('tests/auto/ui/operation-state.test.mjs:5','a_calculated_badge_requires_a_current_approved_unmodified_operation','Regra isolada. Falta o indicador no aplicativo e as transições com tarefas reais.','regra pura');
rust('tests/auto/ui/tablet-web.test.mjs:11','tablet_shortcuts_keep_order','Faltam null, objeto e item não textual na fronteira JS/host. Não aprovar preferências ou persistência.');
rust('tests/auto/ui/tablet-web.test.mjs:26','automatic_layout_respects_preferences','A opção unknown corresponde a Auto no teste tipado. Falta provar a conversão da preferência no host.');
rust('tests/auto/ui/touch-gestures.test.mjs:112','finger_jitter_and_returning_drag','Regra de movimento. Faltam toque e caneta físicos e retorno à cena.','regra pura');
function face(key,parts){
 const names=parts.split(' ').map(s=>s.slice(s.indexOf(':')+1));
 const file='native/tests/face.rs';
 for(const n of names)assert.ok(read(path.join(root,file)).includes('fn '+n+'('),n);
 relate('tests/auto/'+key+'.test.mjs',file+' · '+parts,'TESTES-FACE.md · subconjunto Rust Windows',
  'Projeções parciais no pedido resolvido. Falta reconciliar as demais asserções, simulação e NC quando aplicáveis.');
}
face('2d/face','L6–11:face_stock_top_coverage L15:face_rejections L23–25:face_g54_rounding L31–33:face_height_bounds');
face('2d/face-passes','L15–26:passes_external_margins L38–42:passes_disabled L46–51:passes_quantization L54:passes_rejections L55–56:passes_bottom_and_budget');
face('core/heights','L84–88,97:heights_face_limits');
face('core/tolerance-operations','L90–96,119,135,196:tolerance_face_modes');
// Keep the real adaptive3d groups open. The Rust probes consume a preclassified stream.
{
 const script='tests/auto/ui/path-display.test.mjs',file='native/tests/path_preview.rs';
 const original=byFile.get(script);
 const group=rows.find(r=>r.id==='GRP-EB634D8CA613');
 const rustTests=read(path.join(root,file));
 const tests=[
  'crossing_stock_clips_the_middle_and_preserves_its_category',
  'plunge_exterior_rapid_and_descending_finish',
  'zero_length_corner_touch_and_flute_boundary',
  'tiny_budgets_reserve_entry_first_but_emit_in_source_order',
  'sampled_crossings_keep_original_fragments_and_repeated_ordinals'
 ];
 assert.equal(original.id,'ARQ-3D7C49FC54F2');
 assert.equal(group.parent,original.id);
 assert.equal(group.line,88);
 assert.ok(rustTests.includes(original.id)&&rustTests.includes(group.id));
 for(const name of tests)assert.ok(rustTests.includes('fn '+name+'('),name);
 const ids=rustTests.match(/AST-[0-9A-F]{12}(?:-\d+)?/g)??[];
 assert.equal(new Set(ids).size,16);
 for(const key of ids)assert.ok([...original.ast,...group.ast].some(a=>a.startsWith(key+'@')),key);
 const proof='PREVIA-RUST.md · 5 testes Rust no Windows e script JS original';
 relate(script,file+' · L18–23 '+tests[0]+' · L24–30 '+tests[1]+' · bordas adicionais '+tests[2]+
  ' · orçamentos '+tests[3]+' · análogo L83–88 '+tests[4],proof,
  original.gap+' Movimentos já arredondados e classificados. Faltam identificação da rampa, limites JS inválidos e fracionários, adaptive3d, G54 não trivial, programa combinado, simulação e NC. A comparação visual estrita continua bloqueada.');
 group.status='prova relacionada';
 group.newTest=file+'::'+tests[4];
 group.proof='PREVIA-RUST.md · amostragem isolada com 10 movimentos e 26 fragmentos';
 group.gap+=' O teste de três categorias usa limites 8 e 12. Falta o plano adaptive3d original com limite 120 e metadados próprios. O grupo não herda o estado do pai.';
}
relate('tests/auto/ui/project-units.test.mjs:9','tests/parity/length.mjs','NATIVO.md · length','Somente comprimentos. Faltam taxas, grandezas restantes e equivalência integral do caso.','prova relacionada');
relate('tests/auto/tools/tool-library.test.mjs','tests/parity/cutting.mjs','NATIVO.md · cutting','Somente a sincronização dos campos. Não cobre CRUD, migração ou backup da biblioteca.','prova relacionada');
relate('tests/browser/unit-fields.cjs','tests/parity/diameter-state.mjs','VALIDADE-F0.md · L45–50 da origem, fração métrica','Restrito ao estado de diâmetro em Faceamento. Outros campos, entradas e unidades permanecem pendentes.','prova relacionada');
for(const key of ['tests/auto/ui/tablet-web.test.mjs:161','tests/browser/tablet-offline.cjs']){
 relate(key,'tests/parity/wasm-offline.mjs','OFFLINE-WASM.md · WEB-O01','Somente descarte da revisão incompleta e preservação da anterior em loopback com o SW original. Não cobre a PWA final.','prova relacionada');
}
// Match the geometry assertions only. A GRP does not qualify its enclosing script.
{
 const file='native/tests/guides.rs';
 const actual=read(path.join(root,file));
 assert.ok(fs.existsSync(path.join(root,'tests/parity/guides.cjs')));
 assert.ok(actual.includes('fn empty_or_nonfinite_bounds_are_not_a_view('));
 function guide(key,source,line,anchors,name,scope,gap){
  const row=rows.find(r=>r.id===key);
  assert.equal(row.file,source);
  assert.equal(row.line,line);
  assert.ok(actual.includes(key)&&actual.includes('fn '+name+'('),key);
  for(const anchor of anchors)assert.ok(row.ast.includes(anchor),anchor);
  row.newTest=file+'::'+name;
  row.proof='GRADE-RUST.md · Windows · '+scope;
  row.status='parcial';
  row.gap+=' '+gap;
 }
 guide('GRP-42F7F29CD106','tests/auto/core/zero-axes.test.mjs',26,
  ['AST-FAD2AC4E36FD@26'],'right_cross_up_faces_the_camera',
  'L26, orientação da câmera em 15 pares de yaw e pitch',
  'Só a orientação da câmera com roll zero. Sem aceite do script pai, G54, geração de trajetórias, simulação ou G-code.');
 guide('TST-740364FA016C','tests/auto/ui/viewport-layers.test.mjs',30,
  ['AST-06F13E36ED21@34','AST-5AA6B81943C0@35','AST-49B8F59CADA1@36','AST-490C500D6492@37','AST-36B58AAB05C4@42'],
  'grid_and_stock_coordinates','L34–37 e coordenadas da aresta de L42, JS filtrado por grid, stock',
  'Somente geometria da grade e do bloco. Faltam cor da aresta, identidade e invalidação do cache, limites da origem, eixos e fixadores.');
}
// A JS-only reference oracle is still a gap for the Rust project reader/writer.
{
 const source='tests/auto/projects/face-project.test.mjs';
 const row=byFile.get(source);
 assert.equal(row.id,'ARQ-EBEB0D233A69');
 for(const anchor of ['AST-3425B00288B6@9','AST-B6DB020781DD@10','AST-D0B607321CCB@29'])assert.ok(row.ast.includes(anchor),anchor);
 relate(source,'tests/parity/project-oracle.cjs','PROJETO-F0.md · apenas referência JS de versão 2 e ida e volta, L9–10 e L29',
  row.gap+' Outra amostra XYZ. Sem teste de leitura ou gravação Rust, migração legada, múltiplas passadas ou recuperação dos rascunhos da origem.','lacuna');
}
assert.equal(orphans.length,0,'Revisar âncoras antes da publicação');
for(const r of rows){
 if(r.parent)assert.ok(seen.has(r.parent),r.parent);
 if(r.proof){
  assert.ok(fs.existsSync(path.join(dir,r.proof.split(' · ')[0])),r.proof);
  assert.ok(fs.existsSync(path.join(root,r.newTest.split(/::| · /)[0])),r.newTest);
 }
}
const header=['id','id_pai','classe','familia','fase_f0','prioridade_f0','arquivo','linha','linha_fim_ou_fn','nome_ou_expressao','alvo','risco_denominador','assert_chamadas_js','assercoes_f0_id_linha','estado','teste_destino_ou_relacionado','evidencia_destino','lacuna','blob_git','fonte'];
const quote=x=>{
 const s=clean(String(x));
 return '"'+(/^[=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"';
};
const csv=[header,...rows.map(r=>[r.id,r.parent,r.kind,r.role,r.phase,r.priority,r.file,r.line,r.end,r.label,r.target,r.risk,
 /\.[mc]js$/.test(r.file)?r.count:'',r.ast.join(' '),r.status,r.newTest,r.proof,r.gap,r.blob,url+r.file+(r.role==='fixture'?'':'#L'+r.line)])]
 .map(line=>line.map(quote).join(',')).join('\n')+'\n';
const count=fn=>rows.filter(fn).length;
const summary=k=>Object.entries(Object.groupBy(rows,r=>r[k])).map(([k,v])=>[k,v.length]);
const declares=r=>['test','subteste'].includes(r.kind);
const script=r=>!r.parent&&r.role==='auto'&&r.kind==='script sem test()';
const info={classes:summary('kind'),states:summary('status'),orphans,auto:count(r=>!r.parent&&r.role==='auto'),
 unnamed:count(script),legacy:legacy.size,ast:assigned.size,added:count(r=>declares(r)&&r.id.startsWith('DEC-')),
 dynamic:count(r=>declares(r)&&/nome calculado/.test(r.risk)),externalLoops:count(r=>declares(r)&&/laço externo/.test(r.risk)),
 skip:count(r=>declares(r)&&/skip possível/.test(r.risk)),ignore:count(r=>r.risk.startsWith('ignore')),
 rows:rows.length,maxCell:Math.max(...rows.map(r=>r.ast.join(' ').length)),files:byFile.size,
 node:count(declares),rustFiles:new Set(rows.filter(r=>r.role==='rust').map(r=>r.file)).size,
 smoke:smoke.length,fixtures:count(r=>r.role==='fixture'),apps:count(r=>r.role==='navegador'&&!r.parent)};
console.log(JSON.stringify(info));

const tbl=entries=>entries.map(([k,n])=>'| '+k+' | '+n+' |').join('\n');
const detail=', com '+info.externalLoops+' em laço externo e '+info.dynamic+' nomes calculados';
assert.ok(!/(?:file:\/\/|[a-z]:\\\\Users\\\\)/i.test(csv),'Caminho de exemplo requer revisão');
const body=[
 '# #131 · Índice de migração dos testes da referência',
 '',
 '[CSV por ID](TESTES-F0.csv) · [Engenharia](ENGENHARIA.md) · [Recorte de Faceamento](TESTES-FACE.md) · [Controle de cobertura](COBERTURA-F0.md) · [Revisão congelada](https://github.com/gitalexcampos/oficina-cam/tree/'+sha+')',
 '',
 '**Inventário estático, sem aceite geral.** O CSV contém '+info.rows+' linhas de natureza diferente. Módulos, declarações, blocos, entradas CLI, testes Rust, auxiliares e arquivos de dados se sobrepõem por construção. Não somar essas linhas como testes, funções ou cobertura. O gerador não executa suítes, comandos de CI ou código do produto. Os resultados registrados são de evidências dirigidas externas ao gerador.',
 '',
 '## Como conferir',
 '',
 'Na raiz da experimental com Node 24, Git local contendo o SHA e Acorn '+version+' já resolvido conforme package-lock da referência, executar apenas `node tests/parity/test-inventory.mjs`. A verificação compara os dois anexos. `node tests/parity/test-inventory.mjs --write` regenera somente esses anexos. O índice lê os blobs da main com git ls-tree e git cat-file --batch e verifica cada blob de código lido. Não depende de a cópia de trabalho estar na main. Preservar o índice histórico por SHA e reconciliar adições, remoções, renomes e desdobramentos por ID em cada revisão posterior.',
 '',
 'CSV UTF-8 com BOM, vírgula e campos entre aspas. Importar como texto, em especial a coluna de IDs. SHA-256 dos bytes com BOM e LF `'+digest('\uFEFF'+csv)+'`. O blob Git por arquivo e a URL da linha no SHA congelado são a evidência de origem. A coluna de prova de destino só é preenchida quando há vínculo demonstrável. Linha final em Rust indica a assinatura, a primeira linha indica o atributo. Em fixtures a linha 1 é um marcador de arquivo e o link aponta ao blob inteiro.',
 '',
 '## Reconciliação estática',
 '',
 '- '+info.auto+' arquivos de tests/auto incluídos no padrão de npm test. '+(info.auto-info.unnamed)+' contêm declarações de node:test e '+info.unnamed+' são scripts sem test() nominal. Há ainda declarações fora de auto. O glob não executa toda a coleção de browser, desktop, segurança, qualificação, benchmarks ou Rust.',
 '- '+info.node+' chamadas de test() e t.test() em módulos que importam test de node:test'+detail+'. Os dois subconjuntos se sobrepõem. '+info.skip+' declarações têm indícios de skip condicional. Um título da tabela pode ser uma expressão e não seu resultado em tempo de execução. Um laço dentro do teste pode conferir muitas entradas com uma única declaração.',
 '- A reconciliação preservou os 1.555 IDs TST das declarações originais, 111 RUN dos scripts e 25.735 AST das asserções pré-indexadas, inclusive sufixos de colisão. '+info.added+' declarações adicionais receberam DEC. Restam '+orphans.length+' âncoras TST ou RUN sem correspondência. Isso verifica relação estática, sem inferir execução. AST é o prefixo do cadastro anterior de asserções.',
 '- '+count(r=>r.role==='rust')+' funções Rust com #[test] em '+info.rustFiles+' arquivos. '+count(r=>r.role==='rust'&&r.file.startsWith('cam-core/'))+' em cam-core e '+count(r=>r.role==='rust'&&r.file.startsWith('src-tauri/'))+' em src-tauri. '+info.ignore+' têm #[ignore]. Examinar cfg, SO, features, subprocessos e permissões de CI antes de atribuir execução. A busca em todos os .rs rastreados não localizou outros #[test] neste SHA. Preservar crates, testes e dependências originais enquanto as fronteiras forem aplicáveis. Reaproveitar a lógica já em Rust com prova do adaptador, sem transportar vínculos de Tauri para o navegador por inferência.',
 '- 84 arquivos de browser incluem o orquestrador smoke e o auxiliar operation-ui-sample. Entre os '+info.apps+' demais arquivos, apenas '+info.smoke+' são chamados pela lista de smoke deste SHA. O restante exige verificar fixture, argumentos e plataforma individualmente. Os scripts de CLI desktop dependem de CI isolada e binários específicos. Os cenários externos podem exigir dados indisponíveis e não autorizam procurá-los.',
 '- '+info.fixtures+' fixtures são referências de arquivo, sem ler dados binários nem verificar comportamento. Foram reconciliados '+cases.length+' nomes de benchmarks/reference/limits.json com tests/fixtures/cam-reference.json. '+cases.filter(([,r])=>r.quick).length+' deles têm quick. A descoberta dos nomes não valida implementação, parâmetros ou resultados. Não executar atualização de baseline para aceitar mudança.',
 '',
 '| Natureza da linha | Linhas |','|---|---:|',tbl(info.classes),'',
 '| Situação do vínculo | Linhas |','|---|---:|',tbl(info.states),'',
 '## Leitura do CSV e limites',
 '',
 '- TST e RUN vêm de Testes-*.md e Ensaios-*.md, pelo SHA, arquivo e linha. IDs ARQ usam 12 hexadecimais iniciais maiúsculos do SHA-256 do caminho POSIX. DEC, GRP e PSH usam o mesmo resumo sobre caminho, tipo quando aplicável, nome ou expressão normalizada e ordinal de repetição, separados por NUL. CAM identifica a chave da política de medição. IDs são estáveis na base congelada. Conferir alterações de expressão e colisões entre revisões. Uma célula com fase ou prioridade revisar requer classificação, sem herdar aprovação de um grupo.',
 '- O analisador Acorn reconhece as chamadas diretas das formas importadas neste corte e separa subtestes. Não executa funções geradoras. Funções locais chamadas test em roughing-passage-parity, controller-browser e finishing-leads-browser não são declarações de node:test. Os GRP discriminam blocos, condicionais e laços de nível superior com assert direto em scripts sem declarações nominais. Verificações soltas ficam no pai. PASS é texto do código, sem afirmar que o script passou. PowerShell usa triagem de linhas, sem resolução de fluxo.',
 '- assert_chamadas_js conta locais sintáticos de assert e métodos diretos, atribuídos ao teste, grupo ou arquivo, sem multiplicar iterações. A coluna assercoes_f0_id_linha usa AST-…@linha. Atribuição por intervalo de linhas, mantendo colisões de escopo no arquivo. Helpers, callbacks, macros, hooks, asserts indiretos, screenshots, subprocessos, erros esperados e validações por exit code exigem conferência manual. As colunas não são denominadores de cobertura.',
 '- A varredura de arquivos inclui tests/ integral, .rs rastreados, benchmarks em .mjs, scripts/benchmark-*.mjs e os verificadores release/check-manuals e measure-installers. Workflows, guias manuais, verificações internas de produção e serviços externos não são expandidos como casos. Cruzar comandos e condições de .github/workflows e package.json antes de fechar cada grupo. Não executar scripts externos ou dependentes de credenciais por terem uma linha aqui.',
 '',
 '## Vínculos iniciais e aceite',
 '',
 '- [Editor](ENGENHARIA.md). Quatro casos JS filtrados e seus equivalentes em native/tests/editor.rs foram executados no Windows. Apenas estado e limiar de gesto têm correspondência da regra pura. Atalhos e layout continuam parciais por conversões de entradas na fronteira. Isso não valida widgets, interação física ou a PWA.',
 '- [Faceamento](TESTES-FACE.md). Os onze casos Rust exercitam partes de quatro scripts sem test() nominal. Filtrar pelos IDs ARQ do anexo e seus filhos. Conferir separadamente validação completa, fixture, entrada via aplicativo, caminhos, movimentos, simulação e NC. Nenhum GRP herda sucesso do pai.',
 '- [Prévia de trajetórias](PREVIA-RUST.md). Dois vínculos específicos nesta fatia. ARQ-3D7C49FC54F2 é parcial. Os cinco testes em native/tests/path_preview.rs usam movimentos arredondados e categorias fornecidas, com vetores de recorte, fronteiras e limites de amostragem. GRP-EB634D8CA613 tem prova relacionada em vetores isolados. Os 16 IDs AST citados indicam origem ou analogia. Não atestam equivalência de todas as asserções. GRP-E23675AEE053 (NC) e GRP-9E1E7D989DBF (rampa do adaptive3d) continuam como lacunas. As 30 comparações exatas de dados do Faceamento não aprovam o desenho. A comparação visual estrita continua bloqueada por 212 diferenças acumuladas.',
 '- [Grade, bloco e câmera](GRADE-RUST.md). Os três testes Rust em native/tests/guides.rs passaram no Windows. Dois têm vínculos parciais. GRP-42F7F29CD106 cobre somente a orientação da câmera de L26, sem atribuir execução do script zero-axes nem equivalência de G54 ou G-code. Em TST-740364FA016C o caso JS filtrado por grid, stock passou. O recorte Rust compara L34–37 e as coordenadas da aresta de L42. Cor, identidade e invalidação do cache e limites da origem e de fixadores continuam pendentes. O teste de limites vazios ou não finitos é adicional. O comparador tests/parity/guides.cjs não amplia esses vínculos.',
 '- [Projeto de Faceamento](PROJETO-F0.md). ARQ-EBEB0D233A69 permanece como lacuna. O oráculo JS usa outra amostra para conferir a versão 2 e a estabilidade de leitura e regravação relacionadas a L9–10 e L29. Não há novo teste Rust associado nem comprovação dos demais casos de face-project.test.mjs.',
 '- [Unidades e parâmetros](NATIVO.md), [estado do diâmetro](VALIDADE-F0.md) e [falha de instalação](OFFLINE-WASM.md) têm provas relacionadas. A interrupção usou o worker de origem na bancada, com hashes do par JS/Wasm daquele corte. Nova compilação requer repetição. Esses vínculos não substituem os scripts originais.',
 '- Para cada ID registrar o vetor real, pré-condições, entradas, saída esperada, fixture e variante de alvo. Na primeira execução elegível do recorte comparar nomes TAP e subtestes, Cargo por alvo e cfg, assertivas por script, chamadas CLI e skips com os casos registrados. Desdobrar combinações com ID filho e conservar o ID pai. Registrar indisponibilidade e motivo, sem contar o skip como sucesso. Manter evidências por SHA, versão do executável, SO, hardware e resultado de retorno.',
 '- Preservar as suítes antigas. Validar só casos alterados e dependências diretamente afetadas por entrega. Reservar baterias completas para marcos de integração e aceite final. Não fechar um pai sem todos os filhos e variantes aplicáveis. Se houver perda de cobertura ou regressão, bloquear a entrega afetada e manter o caminho anterior. Defeitos históricos permanecem no [backlog separado](BACKLOG.md).',
 ''
].join('\n');
assert.ok(process.argv.slice(2).every(x=>x==='--write'));
for(const [name,expected] of [['TESTES-F0.csv','\uFEFF'+csv],['TESTES-F0.md',body]]){
 const file=path.join(dir,name);
 if(process.argv.includes('--write'))fs.writeFileSync(file,expected);
 assert.equal(fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')===expected,true,name+' diverge da geração');
}
