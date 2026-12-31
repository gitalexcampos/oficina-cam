// @ts-check
// F1 facing-only synchronization. Compare all six canonical control strings and the return value.
// Add --captures to replay the offline measurements. This script does not launch a browser.
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {syncCuttingParameters} from '../../src/tools/feed-per-tooth.js';
import {isSpecialMill,isUndercutTool} from '../../src/tools/cutter.js';
import {nativeOperationDescriptor} from '../../src/application/operation-registry.js';

const baseline='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const root=path.resolve(import.meta.dirname,'../..');
const dir=path.join(root,'artifacts/131/cutting');
const binary=path.join(dir,process.platform==='win32'?'cutting_check.exe':'cutting_check');
const wasm=path.join(dir,'cutting.wasm');
const opts={cwd:root,windowsHide:true};
execFileSync('git',['diff','--quiet',baseline,'--','src/app/app.js','src/application/operation-registry.js',
 'src/tools/feed-per-tooth.js','src/tools/cutter.js','src/tools/profile-ramp-feed.js'],opts);
fs.mkdirSync(dir,{recursive:true});
const rustc=args=>execFileSync('rustc',args,opts).toString().trim();
const flags=['--edition=2021','-Dwarnings','native/examples/cutting.rs'];
rustc([...flags,'-o',binary]);
rustc([...flags,'--target=wasm32-unknown-unknown','--crate-type=cdylib','-o',wasm]);
const tools=nativeOperationDescriptor('face',1).tools;
assert.deepEqual(tools,['flat','bull','tapered-flat','face-mill']);
const keys=['feed','rpm','flutes','tooth','diameter','vc'];
const ids={feed:'feed',rpm:'rpm',flutes:'flutes',tooth:'feedPerTooth',diameter:'diameter',vc:'cuttingSpeed'};
const base={feed:'1800',rpm:'15000',flutes:'2',tooth:'0.06',diameter:'4',vc:'188.495559215'};
const cases=[];
const captures=[];
const counts={};
function add(group,tool,edit,source){
 const fields=Object.fromEntries(keys.map(key=>[key,{value:source[key]}]));
 fields.operation='face';
 fields.tooth.readOnly=false;
 // src/app/app.js:479-485. Facing never takes the flat-drill or tap branch.
 const refresh=(isUndercutTool(tool)||isSpecialMill(tool))&&['rpm','flutes'].includes(edit)&&!source.tooth;
 const valid=syncCuttingParameters(fields,edit==='refresh'||refresh?null:edit);
 const result=Object.fromEntries(keys.map(key=>[key,fields[key].value]));
 const line=[tool,edit,...keys.map(key=>source[key])].join('\t');
 const expected=[valid,...keys.map(key=>result[key])].join('\t');
 counts[group]=(counts[group]??0)+1;
 cases.push({group,line,expected});
 return result;
}

function measured(origin,name,stage,raw,values,edit,previous){
 const expected=Object.fromEntries(keys.map(key=>[key,values[ids[key]]]));
 const source={...previous,diameter:expected.diameter};
 if(edit==='refresh'){
  source.tooth='';
  source.vc='';
 }
 const fields=add(origin,'flat',edit,source);
 assert.deepEqual(fields,expected,name+' '+stage);
 captures.push({origin,name,stage,raw,edit,fields});
 return fields;
}
const read=file=>JSON.parse(fs.readFileSync(path.join(root,'artifacts/131',file),'utf8'));
if(process.argv.includes('--captures')){
 for(const mode of ['classic','landscape','portrait']){
  const folder='ref-'+mode;
  const snapshots=['03-tool',...[0,1,2,3].flatMap(i=>['04-input-'+i,'05-tab-'+i]),'06-preview'];
  let previous=base;
  for(const name of snapshots){
   const step=read(folder+'/'+name+'.json');
   assert.equal(step.sha,baseline);
   const fields=Object.fromEntries(step.fields.filter(field=>field.id).map(field=>[field.id,field]));
   assert.equal(fields.tool.canonical,'flat');
   const values=Object.fromEntries(Object.values(ids).map(id=>[id,fields[id].canonical]));
   const edit=name==='03-tool'||name==='06-preview'?'refresh':'diameter';
   previous=measured('ref',folder,name,fields.diameter.raw,values,edit,previous);
  }
  for(const key of ['fraction','division','empty','zero','arrows','spinner','paste']){
   const run=read('validity/measured/'+mode+'-'+key+'.json');
   assert.equal(run.sha,baseline);
   assert.equal(run.bundle,'39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
   previous=base;
   for(const [stage,step] of Object.entries(run.steps)){
    const values={...step.values,diameter:step.field.canonical};
    const edit=stage==='focus'||stage==='click'?'refresh':'diameter';
    previous=measured('validity',run.id,stage,step.field.raw,values,edit,previous);
   }
  }
 }
 assert.equal(counts.ref,30);
 assert.equal(counts.validity,96);
}
const numeric=[
 '', ' ', 'NaN', 'Infinity','0','-0','-1','0.','1e-','0.000001','1e-8','1e4','0.00000000000001',
 '0.0500','1','1.5','2','3','12','12.01','13','999999.1234567','1e21','1e-310','1e308','5e-324',
 '240','1800','1234.56789','1000000000005','1.7976931348623157e308'
];
for(const tool of tools){
 for(const field of keys){
  for(const raw of numeric){
   const value={...base,[field]:raw};
   add('direct',tool,field,value);
   add('reload',tool,'refresh',value);
  }
 }
 for(const tooth of ['', '0', 'NaN', '0.060']){
  for(const edit of ['rpm','flutes'])add('special',tool,edit,{...base,tooth});
 }
 // Changes from tests/auto/core/operation-tools.test.mjs:281-301, using a facing tool.
 let previous=add('sequence',tool,'refresh',{...base,rpm:'12000'});
 for(const [key,value] of [
  ['tooth','0.05'],['vc','240'],['rpm','15000'],['diameter','6'],['flutes','3'],['feed','1800'],
  ['vc',''],['vc','0'],['vc','-10'],['vc','Infinity'],['vc','200']
 ]){
  previous=add('sequence',tool,key,{...previous,[key]:value});
 }
}
// Cases where order of operations, decimal ties, source text and invalidation matter.
for(let i=0;i<64;i++){
 const halfway=String(1000000000005+10*i);
 add('precision','flat','feed',{...base,rpm:'1',flutes:'1',feed:halfway});
 add('precision','flat','tooth',{...base,rpm:'1',flutes:'1',tooth:halfway});
}
for(const diameter of ['','0','NaN','0.001','4','6.35','6.5','2000']){
 for(const rpm of ['','0','1','4000.25000','15000','999999.99999']){
  for(const flutes of ['','0','1','2','12','13','1.5']){
   for(const edit of ['diameter','vc','tooth','flutes','rpm','feed']){
    add('cross','flat',edit,{...base,diameter,rpm,flutes,vc:'240.000'});
   }
  }
 }
}

const input=cases.map(c=>c.line+'\n').join('');
const native=execFileSync(binary,[],{...opts,input,encoding:'utf8',maxBuffer:8*1024*1024}).replaceAll('\r','').split('\n');
assert.equal(native.pop(),'');
assert.equal(native.length,cases.length);
const module=await WebAssembly.compile(fs.readFileSync(wasm));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const {exports:api}=await WebAssembly.instantiate(module);
const web=[];
const differences=[];
for(const [index,{line,expected,group}] of cases.entries()){
 api.reset_case();
 for(const byte of Buffer.from(line))api.append_byte(byte);
 const bytes=Buffer.alloc(api.compare_case());
 for(let i=0;i<bytes.length;i++)bytes[i]=api.read_byte(i);
 const result=bytes.toString();
 web.push(result);
 if(result!==expected||native[index]!==expected)differences.push({index,group,line,expected,native:native[index],wasm:result});
}
const hash=data=>createHash('sha256').update(data).digest('hex');
const summary={
 baseline,rust:rustc(['--version']),node:process.version,tools,keys,counts,total:cases.length,
 inputs:hash(input),expected:hash(cases.map(c=>c.expected).join('\n')),native:hash(native.join('\n')),wasm:hash(web.join('\n')),
 scope:'Faceamento XYZ. Seis valores canônicos e retorno booleano, sem tolerância.',
 coverage:[
  'As capturas medem alterações do diâmetro em campos de topo reto. A colagem foi simulada no teste de origem.',
  'Os demais campos editados, sequências e fresas especiais usam o oráculo JavaScript em casos dirigidos.',
  'As etapas de foco e Tab verificam os valores estáveis. Não se infere a sequência de eventos a partir delas.'
 ],
 pending:[
  'Texto visível, foco, validação HTML e teclados. Sem repetição da interface ou dos eventos físicos neste teste.',
  'Outras operações, taxa de rampa de perfil, avanço de furação somente leitura e rosca.',
  'Biblioteca, persistência, autorização de execução, geometria, percurso e NC.'
 ],
 captures,differences
};
fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(summary,null,2)+'\n');
console.log(counts,'total',cases.length,'per target, differences',differences.length);
if(differences.length)console.error(differences.slice(0,6));
assert.equal(differences.length,0);
