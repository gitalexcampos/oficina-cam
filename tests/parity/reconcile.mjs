// @ts-check
// Cross-reference frozen IDs, recorded UI states and hashes. A match never closes a requirement.
import fs from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {camBase64} from '../../src/cam/cam-bytes.js';

const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const tree='b247fbc2412982829aac6b6c11b4ecfbd233cd3a';
const inv='docs/migracao-rust/inventario/fe9df17';
const artifacts='artifacts/131';
const get=path=>fs.readFileSync(path,'utf8');
const json=path=>JSON.parse(get(path));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const digest=path=>hash(fs.readFileSync(path));
const documents=name=>get(join(inv,name+'.md'));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',windowsHide:true}).trim();
assert.equal(git('rev-parse',sha+'^{tree}'),tree);
const blobs=git('ls-tree','-r','--name-only',sha).split('\n');
assert.equal(blobs.length,1898);
git('diff','--exit-code',sha,'--','src','cam-core','src-tauri','scripts/build','package-lock.json','package.json');
const pending=documents('PENDENCIAS');
const controls=documents('CONTROLES-F0');
const files=documents('ARQUIVOS-F0');
const reserved=new Set(pending.match(/AUD-MAP-[0-9A-F-]+/g));
const arq=new Set(pending.match(/AUD-ARQ-[0-9A-F-]+/g));
assert.equal(reserved.size,164);
assert.equal(arq.size,114);
for(const id of reserved)assert.ok(controls.includes('['+id+']'),id);
for(const id of arq)assert.ok(files.includes(id),id);
const templates=new Map();
for(const m of controls.matchAll(/^- \[ \] .(AUD-MAP-[0-9A-F-]+)\/(.+).$/gm)){
 const children=templates.get(m[1])??[];
 children.push(m[2]);
 templates.set(m[1],children);
}
assert.equal(templates.size,32);
const wrong=new Set([...controls.matchAll(/^\| (?:55|81|90) \| \[(AUD-MAP-[0-9A-F-]+)\]/gm)].map(m=>m[1]));
assert.equal(wrong.size,3);
const declarations=[];
const allKeys=new Set();
for(const part of ['01','02']){
 const lines=documents('Mapa-campos-'+part).split('\n').filter(s=>s.startsWith('- [ ] **MAP-'));
 for(const line of lines){
  const map='AUD-'+line.split('**')[1];
  const key=line.split('`')[1];
  const ui=line.match(/\[(UI-[A-F0-9-]+)\]/)[1];
  const names=templates.get(map)??[key];
  const ids=wrong.has(map)?[]:names.filter(x=>/^[a-zA-Z][\w-]*$/.test(x));
  for(const id of ids)allKeys.add(id);
  declarations.push({map,ui,key,ids});
 }
}
assert.equal(declarations.length,471);
assert.equal(new Set(declarations.map(d=>d.ui)).size,471);
assert.equal(declarations.filter(d=>reserved.has(d.map)).length,164);
const modes=['classic','landscape','portrait'];
const hosts=['ref','gallery','adaptive','repeat'].flatMap(name=>modes.map(mode=>name+'-'+mode));
hosts.push('boundary-classic','boundary-landscape');
const seen=new Map();
const screenshots=[];
const bundle=digest('portable-output/Oficina-CAM.html');
const wasm=Buffer.from(camBase64,'base64');
assert.ok(WebAssembly.validate(wasm));
const matches=[];
const sem=record=>record.fields.filter(f=>f.visible).map(f=>[
 f.id.replace(/^project-tab-[a-f0-9-]{36}$/,'project-tab-UUID'),f.tag,f.box,f.style,f.disabled,f.readonly,f.overflow
]);
const state=(dir,id)=>json(join(artifacts,dir,id+'.json'));
for(const dir of hosts){
 const report=state(dir,'report');
 assert.equal(report.app,bundle);
 assert.deepEqual(report.errors,[]);
 assert.equal(report.snapshots.length,Object.keys(report.shots).length);
 for(const name of report.snapshots){
  const base=join(artifacts,dir,name);
  const snap=state(dir,name);
  assert.equal(snap.sha,sha);
  assert.equal(snap.dpr,1);
  assert.equal(snap.browser,report.browser);
  assert.equal(snap.state,name);
  assert.equal(digest(base+'.png'),report.shots[name]);
  const id=dir+'/'+name;
  const box=snap.fields.find(f=>f.id==='diameter'&&f.visible)?.box;
  screenshots.push([id,snap.size.join('×'),snap.dpr,snap.layout,snap.dock??'',snap.lang,
   snap.focus.replace(/^project-tab-[a-f0-9-]{36}$/,'project-tab-UUID'),box?.join(',')??'—',report.shots[name],
   digest(base+'.json'),digest(base+'.aria.txt')].join(' | '));
  for(const f of snap.fields){
   if(!f.id||!['input','select','textarea'].includes(f.tag))continue;
   const item=seen.get(f.id)??{mounted:id,visible:'',choices:new Set(),values:new Set(),modes:new Set()};
   if(f.visible){
    item.visible ||=id;
    item.modes.add(snap.layout.includes('tablet')?'T':'C');
    item.values.add(JSON.stringify([f.type,f.canonical,f.checked,f.disabled,f.readonly,f.min,f.max,f.step,f.invalid]));
    for(const o of f.options??[])item.choices.add(JSON.stringify(o));
   }
   seen.set(f.id,item);
  }
  if(dir.startsWith('repeat-')){
   const original=dir.replace('repeat-','ref-');
   const ref=state(original,name);
   assert.deepEqual(snap.size,ref.size);
   matches.push({id,pixelsFileIdentical:report.shots[name]===state(original,'report').shots[name],
    sameBoxesAndStyles:JSON.stringify(sem(snap))===JSON.stringify(sem(ref)),focus:snap.focus===ref.focus});
  }
 }
 if(report.before){
  assert.deepEqual(report.before,report.after);
  assert.deepEqual(report.before,state('ref-classic','report').before);
  assert.equal(report.project,state('ref-classic','report').project);
  assert.equal(report.project,digest(join(artifacts,dir,'demo.ofcam')));
 }
}
const row=(id,key,keys)=>{
 const items=keys.map(x=>seen.get(x)).filter(Boolean);
 const vis=items.filter(x=>x.visible);
 const rendered=vis.length;
 const when=vis[0]?.visible||items[0]?.mounted||'—';
 const modes=[...new Set(vis.flatMap(v=>[...v.modes]))].sort().join('')||'—';
 return '| '+[id,key.replaceAll('|','/'),keys.length,items.length,rendered,modes,when].join(' | ')+' |';
};
const present=d=>d.ids.some(id=>seen.get(id)?.visible);
const missing=[...seen.keys()].filter(k=>!allKeys.has(k)).sort();
const notes=[
 '# F0 · Associação entre declarações e campos da edição portátil',
 '', '[Execução](EXECUCAO.md) · [Fontes e geradores](CONTROLES-F0.md) · [Capturas](CAPTURAS-F0.md)', '',
 'Base '+sha+'. Leitura automática por ID de input, select e textarea. C indica clássico e T indica tablet emulado.',
 'Montado pode estar oculto. A coluna visível indica caixa com área e visibilidade CSS, inclusive fora da rolagem.',
 'Não prova alcance, clique, significado, edição ou paridade. Uma coincidência parcial de um molde não fecha o pai.',
 'Nomes sem ID, rótulos e seletores por atributo exigem inspeção. O identificador da ocorrência leva ao JSON e PNG locais.',
 '', '## Declarações e moldes', '',
 '| ID | Chave | IDs pesquisáveis | Montados | Visíveis | Modo | Primeira pista |',
 '|---|---|---:|---:|---:|---|---|'
];
for(const d of declarations){
 const note=wrong.has(d.map)?' · sem DOM':reserved.has(d.map)?' · '+d.map:'';
 notes.push(row(d.ui+note,d.key,d.ids));
}
notes.push('','## IDs gerados por molde','',
 '| Pai | ID ou seletor | IDs pesquisáveis | Montados | Visíveis | Modo | Primeira pista |',
 '|---|---|---:|---:|---:|---|---|');
for(const [id,children] of templates){
 for(const child of children)notes.push(row(id,child,/^[a-zA-Z][\w-]*$/.test(child)?[child]:[]));
}
notes.push('','## Outras ocorrências a relacionar com a fonte ou com um alias','',
 '| Ocorrência | ID | IDs pesquisáveis | Montados | Visíveis | Modo | Primeira pista |',
 '|---|---|---:|---:|---:|---|---|');
for(const k of missing)notes.push(row('DOM-'+hash(k).slice(0,12),k,[k]));
const totals={
 declarations:declarations.length,templates:templates.size,falseTags:wrong.size,uiWithVisibleId:declarations.filter(present).length,
 reservedWithVisibleId:declarations.filter(d=>reserved.has(d.map)&&present(d)).length,
 mounted:seen.size,visible:[...seen.values()].filter(v=>v.visible).length,extra:missing.length,shots:screenshots.length,
 repeated:matches.length,identical:matches.filter(m=>m.pixelsFileIdentical).length,
 sameBoxesAndStyles:matches.filter(m=>m.sameBoxesAndStyles).length,sameFocus:matches.filter(m=>m.focus).length
};
const list=[
 '# Manifesto das capturas reais da edição portátil','',
 '[Execução](EXECUCAO.md) · [Associações de campos](DOM-F0.md) · [Web e plugins](PLUGINS-F0.md)','',
 'Referência '+sha+'. Windows, Edge headless '+state('ref-classic','report').browser+'. Escala lógica igual ao DPR registrado.',
 'HTML SHA-256 '+bundle+'. Wasm embarcado SHA-256 '+hash(wasm)+'.',
 'Cada estado é o prefixo de arquivos .png, .json e .aria.txt em artifacts/131/. O JSON inclui a caixa, fonte CSS, foco,',
 'tipo, rótulo, valor exposto e canônico, limites e opções. Perfis descartáveis sem rede. Touch emulado em landscape e portrait.',
 'O campo de diâmetro usa x,y,largura,altura em px CSS. Os hashes identificam os arquivos locais e não aprovam a interface.',
 '', '| Estado | Resolução | DPR | Layout | Painel | Idioma | Foco | Diâmetro | SHA-256 PNG | SHA-256 JSON | SHA-256 ARIA |',
 '|---|---|---|---|---|---|---|---|---|---|---|',
 ...screenshots.map(s=>'| '+s+' |'),'','## Controle contra controle','',
 'Mesma sequência em perfis novos. A igualdade do arquivo PNG é estrita. Uma divergência exige comparação regional.',
 'Caixas incluem estilo, estado de habilitação, somente leitura e overflow. Só a chave UUID da aba é abstraída nessa comparação.',
 '', '| Estado | PNG igual | Caixas e estilos iguais | Foco igual |','|---|---|---|---|',
 ...matches.map(m=>'| '+Object.values(m).join(' | ')+' |')
];
console.log(totals);
if(process.argv.includes('--write')){
 fs.writeFileSync(join(inv,'DOM-F0.md'),notes.join('\n')+'\n');
 fs.writeFileSync(join(inv,'CAPTURAS-F0.md'),list.join('\n')+'\n');
}else{
 assert.equal(documents('DOM-F0'),notes.join('\n')+'\n');
 assert.equal(documents('CAPTURAS-F0'),list.join('\n')+'\n');
}
