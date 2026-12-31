// @ts-check
// Exact differential for native/src/length.rs against the frozen UI module.
// No browser access. Pass --captures to replay the observed diameter edits and blur states.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {parseMeasure,displayMeasure,formatMeasure} from '../../src/ui/units.js';

const baseline='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const root=path.resolve(import.meta.dirname,'../..');
const dir=path.join(root,'artifacts/131/length');
const binary=path.join(dir,process.platform==='win32'?'length_check.exe':'length_check');
const opts={cwd:root,windowsHide:true};
execFileSync('git',['diff','--quiet',baseline,'--','src/ui/units.js'],opts);
fs.mkdirSync(dir,{recursive:true});
const rustc=args=>execFileSync('rustc',args,opts).toString().trim();
rustc(['--edition=2021','-Dwarnings','native/examples/length.rs','-o',binary]);
const wasm=path.join(dir,'length.wasm');
if(process.argv.includes('--wasm')){
 rustc(['--edition=2021','-Dwarnings','--target=wasm32-unknown-unknown','--crate-type=cdylib','native/examples/length.rs',
  '-o',wasm]);
}
const cases=[];
const edits=[];
function bits(value){
 if(Number.isNaN(value))return 'NaN';
 const data=Buffer.alloc(8);
 data.writeDoubleBE(value);
 return data.toString('hex');
}
function parse(raw,unit,group){
 const expected=bits(parseMeasure(raw,'length',unit));
 cases.push({line:['parse',unit,Buffer.from(raw,'utf8').toString('hex')].join('\t'),expected,group,raw,unit});
}
function format(metric,unit,group){
 const display=bits(displayMeasure(metric,'length',unit));
 const expected=display+'\t'+formatMeasure(metric,'length',unit);
 const raw=Number.isNaN(metric)?'7ff8000000000000':bits(metric);
 cases.push({line:['format',unit,raw].join('\t'),expected,group,raw,unit});
}
if(process.argv.includes('--captures')){
 const base=path.join(root,'artifacts/131/ref-classic');
 const samples=fs.readdirSync(base).filter(name=>/^0[45]-(input|tab)-\d+\.json$/.test(name)).sort();
 assert.equal(samples.length,8);
 for(const name of samples){
  const snap=JSON.parse(fs.readFileSync(path.join(base,name),'utf8'));
  assert.equal(snap.sha,baseline);
  const {raw,canonical}=snap.fields.find(field=>field.id==='diameter');
  const metric=parseMeasure(raw,'length','mm');
  assert.equal(String(metric),canonical);
  edits.push({name,raw,canonical});
  parse(raw,'mm','edits');
  format(metric,'mm','edits');
 }
}
const inputs=[
 '', ' ', '\uFEFF \n6,5\r ', '\u00851','−0','−6,35 mm','6.5','6,5','1/0','1/4 in','1/4″','1/4"','2 1/2',
 '1-1/8','-1 1/2"', '+3--2/4', '3 - 1 / 8', '1\u00a01/2', '1\u20281 / 8','3/2','0 7/3','1 2/2','- 1','- 1/2',
 '1 1 1/2','/2','2/','1/-3','1/+3','1/0.2',' 001 / 003','0/0004','0 / 0','1\t1/2','1 1/2 mm','1-1/2INCHES',
 '1 inches','1 inch','+.1','+1,', '1.e2','1,2E−3','0,2.2','1.2.3','.','+,','1+2','0x10','1_000','e1','--1','1e','1e+',
 '1e-324','-1e-400','1e400','1.7976931348623157e308','1e308','NaN','Infinity','-Inf','1in mm','3 mm/min','1mm2',
 '3 mm²','3 mm^3','3 ft','3 m','3 kg','3 мм','3 IN/S²','3.175','0.125000012 in','1.012345678912345',
 '1000000000000005','-1000000000000025','1.000000000000005','0.0000000000000000001','0'.repeat(99)+'1',
 '0'.repeat(100)+'1','0'.repeat(97)+'1mm','0'.repeat(98)+'1mm',' '.repeat(123)+'1','0'.repeat(97)+'1😀',
 '9'.repeat(48)+'/'+'9'.repeat(48),'1e'+'9'.repeat(98),'1e-'+'0'.repeat(96)+'1'
];
const formats=[
 0,-0,NaN,Infinity,-Infinity,Number.MIN_VALUE,Number.MAX_VALUE,1e-300,1e-14,5e-15,9.99999999e-7,1e-6,1.25e-7,
 1/128,3/128,1/512,1/1024,1/2048,1/4096,1/8192,1/16384,1/32768,1/65536,
 3.175,6.35,6.5,25.4,0.1,1.012345678912345,1000000000000000128,1e20,1e21,1e22,1000000000000000.25
];
for(const unit of ['mm','in']){
 for(const raw of inputs)parse(raw,unit,'grammar');
 for(const value of formats){
  format(value,unit,'format');
  format(-value,unit,'format');
 }
 // Representable neighbours around each threshold in the reference formatter.
 const data=Buffer.alloc(8);
 for(const exponent of [-16,-15,-14,-13,-12,-11,-10,-9,-8,-7,-6,-5,-4,-3,-2,-1,0,1,14,15,16,19,20,21,22]){
  data.writeDoubleBE(Number('1e'+exponent)*(unit==='in'?25.4:1));
  const point=data.readBigUInt64BE();
  for(let offset=-16n;offset<=16n;offset++){
   data.writeBigUInt64BE(point+offset);
   format(data.readDoubleBE(),unit,'thresholds');
  }
 }
 // Exact binary ties for fixed-place rounding and 15-digit precision.
 for(let i=0;i<64;i++){
  parse(String(1000000000000005+i*10),unit,'ties');
  parse(String(-(1000000000000005+i*10)),unit,'ties');
  format((i*2+1)/128,unit,'ties');
 }
 // Deterministic finite bit patterns, including subnormal and large exponents.
 let seed=0x51a0ec1d;
 const next=()=>seed=(Math.imul(seed,1664525)+1013904223)>>>0;
 for(let i=0;i<2048;i++){
  data.writeUInt32BE(next());
  data.writeUInt32BE(next(),4);
  const value=data.readDoubleBE();
  if(!Number.isFinite(value))continue;
  parse(String(value),unit,'binary');
  format(value,unit,'binary');
 }
}
parse('1mm','ft','unit');
parse('1','MM','unit');
const input=cases.map(c=>c.line+'\n').join('');
const actual=execFileSync(binary,[],{...opts,input,encoding:'utf8',maxBuffer:8*1024*1024}).replaceAll('\r','').split('\n');
assert.equal(actual.pop(),'');
assert.equal(actual.length,cases.length);
const web=[];
if(process.argv.includes('--wasm')){
 const module=await WebAssembly.compile(fs.readFileSync(wasm));
 assert.deepEqual(WebAssembly.Module.imports(module),[]);
 const {exports:api}=await WebAssembly.instantiate(module);
 for(const item of cases){
  api.reset_case();
  for(const byte of Buffer.from(item.line))api.append_byte(byte);
  const n=api.compare_case();
  const output=Buffer.alloc(n);
  for(let i=0;i<n;i++)output[i]=api.read_byte(i);
  web.push(output.toString());
 }
}
const differences=[];
const counts={};
for(const [i,{group,raw,unit,expected,line}] of cases.entries()){
 counts[group]=(counts[group]??0)+1;
 if(actual[i]!==expected||web.length&&web[i]!==expected){
  differences.push({group,raw,unit,action:line.split('\t')[0],expected,actual:actual[i],wasm:web[i]});
 }
}
const hash=data=>createHash('sha256').update(data).digest('hex');
const summary={
 baseline,rust:rustc(['--version']),node:process.version,wasmCases:web.length,
 wasmSha256:web.length?hash(web.join('\n')):undefined,
 edits,counts,total:cases.length,parse:cases.filter(c=>c.line.startsWith('parse')).length,
 inputSha256:hash(input),actualSha256:hash(actual.join('\n')),expectedSha256:hash(cases.map(c=>c.expected).join('\n')),differences
};
fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(summary,null,2)+'\n');
console.log(counts,cases.length,'cases;',differences.length,'differences');
if(differences.length)console.error(differences.slice(0,8));
assert.equal(differences.length,0);
